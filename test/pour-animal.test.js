// Analyse pour l'animal enregistré, matières des accessoires et fiabilité : ne jamais rassurer sans savoir.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { fiabilite, matieresHtml, environnementHtml, pourAnimalHtml } from '../src/ecrans/fiche-blocs.js';

const croq = (ingredientsText, plus = {}) => ({ source: 'opff', name: 'Croquettes adulte pour chien', brand: 'X', species: 'chien', family: 'alimentation', ingredientsText, analysis: { protein: 24, fat: 12, moisture: 8 }, ...plus });
const RECETTE = 'Poulet déshydraté 30 %, riz, graisse de poulet, pulpe de betterave. Additifs : vitamine A 15000 UI, vitamine D3 1000 UI';
const adulte = { name: 'Rex', species: 'chien', ageMonths: 48 };
const ligne = (r, titre) => r.pourAnimal.lignes.filter((l) => l.titre === rules.texts.animal[titre] || (titre === 'substances' && /^Ce qu'(il|elle) doit éviter$/.test(l.titre)) || (titre === 'substances' && l.titre === rules.texts.animal.substancesAVerifier));

test('verdict : « rien de gênant » seulement quand tout a pu être vérifié', () => {
  assert.equal(analyze(croq(RECETTE), adulte).pourAnimal.verdict, 'ok');
  assert.equal(analyze(croq(RECETTE), { ...adulte, sante: ['reins'] }).pourAnimal.verdict, 'partiel');
  const chiot = analyze(croq(RECETTE, { name: 'Croquettes pour chien' }), { ...adulte, ageMonths: 4 });
  assert.equal(chiot.pourAnimal.verdict, 'partiel');
  assert.match(chiot.pourAnimal.titre, /pas tout vérifier/);
});

test('allergies : une famille floue n’est jamais « pas trouvé »', () => {
  const flou = 'Céréales, viandes et sous-produits animaux (dont poulet 4 %), extraits de protéines végétales, huiles et graisses';
  const r = analyze(croq(flou), { ...adulte, allergies: ['soja', 'ble', 'poisson'] });
  assert.equal(ligne(r, 'allergies').filter((l) => l.etat === 'ok').length, 0);
  assert.equal(ligne(r, 'allergies').filter((l) => l.etat === 'verif').length, 3);
  const clair = analyze(croq(RECETTE), { ...adulte, allergies: ['soja'] });
  assert.deepEqual(ligne(clair, 'allergies').map((l) => l.etat), ['ok']);
});

test('allergène présent dans une autre recette que celle détaillée : la fiche le dit', () => {
  const t = 'Au poulet : Viandes et sous-produits animaux (28 %, dont 4 % de poulet), céréales.\nAu bœuf : Viandes et sous-produits animaux (28 %, dont 4 % de bœuf), céréales';
  const r = analyze(croq(t), { ...adulte, allergies: ['boeuf'] });
  assert.match(ligne(r, 'allergies')[0].texte, /Une des 2 recettes/);
});

test('protéines : repères FEDIAF selon l’âge et l’activité', () => {
  const p = croq(RECETTE, { name: 'Croquettes pour chien', analysis: { protein: 20.5, fat: 12, moisture: 8 } });
  const etat = (profil) => ligne(analyze(p, { ...adulte, ...profil }), 'nutrition')[0];
  assert.equal(etat({ ageMonths: 5 }).etat, 'ok'); // plus de 14 semaines : 20 %
  assert.equal(etat({ ageMonths: 2 }).etat, 'attention'); // moins de 14 semaines : 25 %
  assert.match(etat({}).texte, /5,5 %/); // jamais arrondi à 6 %
});

test('liste de substances : vide ou courte, la fiche le dit au lieu de rassurer', () => {
  const pour = (species, name) => analyze({ ...croq('Farine de poisson, blé, algues'), name, species }, { name: 'Bulle', species });
  assert.equal(ligne(pour('poisson', 'Granulés pour poissons rouges'), 'substances')[0].etat, 'inconnu');
  assert.match(ligne(pour('lapin', 'Granulés pour lapin'), 'substances')[0].texte, /encore courte/);
});

test('soin : la note limitée pour le chat est expliquée au propriétaire d’un chien', () => {
  const r = analyze({ source: 'greenpattes', name: 'Démêlant pour chien et chat', brand: 'X', species: 'chien', family: 'soins', ingredientsText: 'Eau, Huile de coco, Glycérine, Huile essentielle de lavande' }, adulte);
  const s = ligne(r, 'substances');
  assert.ok(s.some((l) => l.etat === 'verif' && /huile essentielle/.test(l.texte) && l.source));
  assert.ok(s.some((l) => /concerne le chat, pas Rex/.test(l.texte)));
  assert.notEqual(r.pourAnimal.verdict, 'ok');
});

test('oxyde de zinc : signalé dans l’analyse de l’animal', () => {
  const r = analyze({ source: 'greenpattes', name: 'Crème pour chien', brand: 'X', species: 'chien', family: 'soins', ingredientsText: 'Eau, Huile de coco, Glycérine, Oxyde de zinc' }, adulte);
  assert.equal(ligne(r, 'substances')[0].etat, 'verif');
});

test('fiche muette sur les substances ajoutées : jamais « Excellent »', () => {
  const muet = analyze(croq('Poulet déshydraté 40 %, riz, graisse de poulet'), null);
  assert.equal(muet.score, rules.additives.plafondInconnu);
  assert.ok(muet.infos.some((n) => /ne sait pas quelles substances ont été ajoutées/.test(n.text)));
  const seul = analyze({ source: 'opff', name: 'Friandise pour chien', brand: 'X', species: 'chien', family: 'friandises', ingredientsText: '100 % viande de bœuf' }, null);
  assert.ok(seul.score > rules.additives.plafondInconnu);
});

test('matières : rien d’inventé, rien de caché', () => {
  const a = (ingredientsText, name = 'Accessoire pour chat') => analyze({ source: 'greenpattes', name, brand: 'X', species: 'chat', family: 'jouets', ingredientsText }, null);
  const ids = (t) => a(t).matieres.map((m) => m.id);
  assert.deepEqual(ids('Fibre de bambou cellulosique 50 %, Polyamide 50 %'), ['viscose', 'nylon']); // pas « bois »
  assert.deepEqual(ids('Bois de hêtre, Fibres végétales issues de l\'huile de ricin'), ['bois', 'ricin']); // pas « fibres naturelles »
  assert.deepEqual(ids('Cuir pleine fleur, Feutrine (verso), Bouclerie en acier nickelé'), ['cuir', 'feutrine', 'metal']);
  const r = a('Chutes de cuir réexploitées, Tissu réexploité, Ruban');
  assert.ok(r.matieres.every((m) => !m.recycle)); // réutilisé n'est pas recyclé
  assert.ok(r.matieres[0].reutilise);
  assert.match(matieresHtml(a('Cuir, Bouclerie en acier nickelé')), /nickel peut donner des allergies/);
  assert.match(matieresHtml(a('Coton, Zblorg')), /Aussi indiqué.*Zblorg/);
  const sansPvc = (t) => a(t).constats.some((n) => /ne cite ni PVC/.test(n.text)); // un constat, jamais « pas de PVC »
  assert.equal(sansPvc('Coton, Bois'), true);
  assert.equal(sansPvc('Cuir, Doublure simili cuir'), false);
  assert.equal(sansPvc('Coton, Zblorg'), false);
  assert.match(environnementHtml(a('Boîtier en plastique, Composants électroniques, Pile bouton')), /déchetterie/);
});

test('tire-tique : un accessoire, pas un médicament', () => {
  const r = analyze({ source: 'greenpattes', name: 'Tire-tiques 3 crochets', brand: 'X', species: 'chien', family: 'soins', categories: 'Antiparasitaires naturels', ingredientsText: 'Crochets en plastique rigide' }, adulte);
  assert.equal(r.family, 'jouets');
  assert.equal(r.status, 'insufficient');
});

test('fiabilité : un mélange non détaillé n’est pas une fiche complète', () => {
  const r = analyze({ source: 'greenpattes', name: 'Nettoyant oreilles chien', brand: 'X', species: 'chien', family: 'soins', ingredientsText: 'Huile d\'amande douce, Base lactée nettoyante' }, null);
  assert.equal(r.score, null);
  assert.equal(fiabilite(r, {}).complet, false);
});

test('contre-vérification : un ingrédient inconnu interdit le verdict vert et le feu vert des allergies', () => {
  const r = analyze(croq('Poulet déshydraté 30 %, riz, pulpe de betterave, zblorgine. Additifs : vitamine A 15000 UI'), { ...adulte, allergies: ['soja'] });
  assert.equal(r.pourAnimal.verdict, 'partiel');
  assert.equal(ligne(r, 'allergies')[0].etat, 'inconnu');
  assert.match(ligne(r, 'allergies')[0].texte, /zblorgine/);
  // « Ceuf » : œuf mal lu
  assert.equal(ligne(analyze(croq('Poulet 30 %, riz, Ceuf en poudre'), { ...adulte, allergies: ['oeuf'] }), 'allergies')[0].etat, 'attention');
  // « profil d'Oslo »
  assert.match(ligne(analyze(croq(RECETTE), { ...adulte, name: 'Oslo', allergies: ['poulet'] }), 'allergies')[0].texte, /profil d'Oslo/);
});

test('soins : mélange non détaillé ou goudron, pas de note même avec un autre ingrédient signalé', () => {
  const s = (t, species = 'chien') => analyze({ source: 'greenpattes', name: 'Lotion', brand: 'X', species, family: 'soins', ingredientsText: t }, null);
  assert.equal(s('Huile de coco, Oxyde de zinc, Émulsifiant d\'origine végétale, Glycérine').score, null);
  assert.equal(s('Eau, Goudron / huile de cade 11,5 %, Acide citrique, Benzoate de sodium', 'oiseau').score, null);
});

test('liste des ingrédients absente : une seule ligne pour les allergies et les substances', () => {
  const sans = croq('', { analysis: {} });
  const mimi = { name: 'Mimi', species: 'chien', sexe: 'femelle', ageMonths: 48, allergies: ['poulet'] };
  const r = analyze(sans, mimi);
  const lignes = r.pourAnimal.lignes;
  assert.equal(lignes.filter((l) => l.titre === rules.texts.animal.allergies).length, 0);
  const une = lignes.filter((l) => l.titre === "Ses allergies, ce qu'elle doit éviter");
  assert.equal(une.length, 1);
  assert.equal(une[0].etat, 'verif');
  assert.match(une[0].texte, /contient du poulet \(allergie de Mimi\) ou une substance à éviter pour les chiens/);
  const deux = analyze(sans, { ...mimi, sexe: 'male', allergies: ['poulet', 'boeuf'] }).pourAnimal.lignes;
  assert.match(deux.find((l) => /^Ses allergies, ce qu'il/.test(l.titre)).texte, /du poulet ou du bœuf \(allergies de Mimi\)/);
  // Liste présente : les deux lignes restent séparées
  const avec = analyze(croq(RECETTE), mimi).pourAnimal.lignes;
  assert.ok(avec.some((l) => l.titre === rules.texts.animal.allergies));
});
