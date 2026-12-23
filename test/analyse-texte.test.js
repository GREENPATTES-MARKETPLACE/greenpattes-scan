// Analyse imprimée dans le texte de l'étiquette, espèce lue ailleurs que dans les catégories, noms nettoyés (textes réels des bases ouvertes)
import test from 'node:test';
import assert from 'node:assert/strict';
import rules from '../src/scoring/rules.js';
import { analyze, prepare } from '../src/scoring/engine.js';
import { lireAnalyse } from '../src/scoring/lecture-analyse.js';
import { cleanName, nomEtMarque, normalizeOff } from '../src/data/normalize.js';

const lire = (t) => lireAnalyse(t, rules)?.analysis ?? null;
const COMPO = 'Viandes et sous-produits animaux (dont poulet 4%), céréales, substances minérales.';

test('constituants analytiques lus dans la composition', () => {
  assert.deepEqual(lire(`${COMPO} Constituants analytiques : Protéine brute : 9%, Matières grasses brutes : 4,5%, Cellulose brute : 0,3%, Cendres brutes : 1,9%, Humidité : 81% Additifs (/kg) : Vitamine D3 : 160 UI`),
    { protein: 9, fat: 4.5, fiber: 0.3, ash: 1.9, moisture: 81 });
  assert.deepEqual(lire('Céréales. Constituants analytiques (%): protéine: 8.2; teneur en matières grasses: 1.0; matière inorganique: 1.6 cellulose brute: 0.75, humidité: 88.5.'),
    { protein: 8.2, fat: 1, fiber: 0.75, ash: 1.6, moisture: 88.5 });
  assert.equal(lire('Chicken. Analytical constituents: Crude protein 36,00%; Crude fat 17,00%').protein, 36);
});

test('sans intitulé : seulement si quatre constituants se suivent', () => {
  assert.deepEqual(lire('extraits de protéines végétales protéines 22℅ matières grasses 22℅ matière inorganique 9℅ cellulose brute 2 ℅'), { protein: 22, fat: 22, fiber: 2, ash: 9 });
  assert.equal(lire('protéines de poulet (18 %), graisse de poulet 6 %, protéines hydrolysées 4 %, matières grasses 3 %'), null);
  assert.equal(lire('lait et produits de laiterie (dont protéine de lait 0,5 %)'), null);
});

test('valeur douteuse : rien n\'est lu', () => {
  assert.equal(lire('CONSTITUANTS ANALYTIQUES : Protéine : 26 0% - Matières grasses brutes : 17 %'), null, 'chiffre coupé');
  assert.equal(lire('Constituants analytiques : Protéine 28 % - Matières grasses brutes 13 % - Cendres 4,9 % - Cellulose brute 42 % - Humidité 20 %'), null, 'total impossible');
  assert.equal(lire('Constituants analytiques : Protéine brute 90 g/kg, Matières grasses brutes 50 g/kg'), null, 'autre unité');
  assert.equal(lire('Constituants analytiques : Protéine : 35%, Teneur 9%'), null, 'matières grasses absentes');
  assert.equal(lire(''), null);
});

const pour = (extra) => ({ code: '1', name: 'Terrine pour chat', categoriesTags: ['en:cat-food'], ingredientsText: `${COMPO} Constituants analytiques : Protéine brute : 10%, Matières grasses brutes : 5%, Cellulose brute : 0,4%, Cendres brutes : 2%, Humidité : 81%.`, analysis: {}, ...extra });

test('fiche sans analyse saisie : notée avec l\'étiquette, et la fiche le dit', () => {
  const r = analyze(pour());
  assert.equal(r.status, 'scored');
  assert.match(r.infos.map((i) => i.text).join(' '), /lus sur l'étiquette, produit tel quel : protéines 10 %, graisses 5 %/);
  // Même note que si les cases avaient été remplies
  const saisi = analyze(pour({ analysis: { protein: 10, fat: 5, fiber: 0.4, ash: 2, moisture: 81 } }));
  assert.equal(saisi.score, r.score);
  assert.ok(!saisi.infos.some((i) => /lus dans/.test(i.text)));
});

test('analyse saisie différente de l\'étiquette recopiée : l\'étiquette fait foi, et la fiche le dit', () => {
  const differente = analyze(pour({ analysis: { protein: 12, fat: 4, moisture: 80 } }));
  const infos = differente.infos.map((i) => i.text).join(' ');
  assert.match(infos, /lus sur l'étiquette, produit tel quel : protéines 10 %, graisses 5 %/);
  assert.match(infos, /La base indiquait d'autres chiffres à part\. Nous gardons ceux de l'étiquette\./);
  assert.equal(differente.score, analyze(pour({ analysis: { protein: 10, fat: 5, fiber: 0.4, ash: 2, moisture: 81 } })).score);
  // Cas réel (Carrefour, lapins nains) : toutes les cases à 10, étiquette à 13 % de protéines et 3,5 % de matières grasses
  const lapin = analyze({ code: '3608141629738', name: 'Lapins nains Avec un mélange de graines et céréales', categoriesTags: ['en:rabbit-food'],
    ingredientsText: 'Sous-produits d\'origine végétale, céréales 29% (dont blé 8%), graines 4.2%, fruits, légumes, substances minérales, extraits de protéines végétales, sucres, huiles et graisses. _Constituants analytiques :_ Protéine brute : 13%, Matières grasses brutes : 3,5%, cellulose brute : 14%, Cendres brutes : 6,5%, humidité : 12%, Calcium 0,9%, Phosphore 0,5%. _Additifs :_ conservateurs, antioxygènes.',
    analysis: { protein: 10, fat: 10, moisture: 10 } });
  assert.ok(Math.abs(lapin.nutriments.fat - 3.98) < 0.01, `graisses en matière sèche : ${lapin.nutriments.fat}`);
  // Lecture invraisemblable : les cases restent
  assert.doesNotMatch(analyze(pour({ ingredientsText: `${COMPO} Constituants analytiques : Protéine brute : 20%, Matières grasses brutes : 10%.`, analysis: { protein: 10, fat: 5, moisture: 81 } })).infos.map((i) => i.text).join(' '), /Nous gardons/);
});

test('analyse saisie pareille à l\'étiquette : la lecture ne fait que la compléter', () => {
  const pareille = analyze(pour({ analysis: { protein: 10, fat: 5 } }));
  assert.match(pareille.infos.map((i) => i.text).join(' '), /humidité 81 %/);
  // Cases impossibles (portion au lieu de 100 g) : l'étiquette les remplace
  assert.equal(analyze(pour({ analysis: { protein: 0.9, fat: 0.5, energyKcal: 8 } })).status, 'scored');
});

test('humidité absente d\'un aliment sans doute humide : pas de note', () => {
  const r = analyze({ code: '2', name: 'Menu au bœuf', categoriesTags: ['en:dog-food'], ingredientsText: `${COMPO} Constituants analytiques : protéine 9,6 %, matières grasses 6 %`, analysis: {} });
  assert.equal(r.status, 'insufficient');
});

test('les constituants ne comptent pas comme des ingrédients', () => {
  const p = prepare({ ingredientsText: 'Céréales, viandes. Constituants analytiques : Protéine brute : 17 %, Matières grasses brutes : 2,5 %' });
  assert.equal(p.ingredients.length, 2);
  assert.ok(!p.ingredients.some((i) => Number.isFinite(i.percent)));
});

test('composition coupée ou remplacée par un tableau de rations : pas de note', () => {
  const suite = 'Constituants analytiques : Protéine brute : 25 %, Matières grasses brutes : 13 %, Humidité : 8 %';
  assert.deepEqual(analyze(pour({ ingredientsText: `rolised); minerals. ${suite}` })).missing, ['unreadable']);
  assert.deepEqual(analyze(pour({ ingredientsText: `Délices du Jour Quantités journalières recommandées 3 kg 4 kg ${suite}` })).missing, ['ingredients']);
});

test('espèce : gamme d\'une seule espèce, texte « pour chats », catégorie contredite par l\'étiquette', () => {
  const espece = (p) => analyze({ code: '3', ingredientsText: 'Céréales, graines', ...p }).species;
  assert.equal(espece({ name: 'Délices du jour', brand: 'Sheba', categoriesTags: ['en:pet-food'] }), 'chat');
  assert.equal(espece({ name: 'Creamy', ingredientsText: 'Complementary feed for cats. Chicken' }), 'chat');
  assert.equal(espece({ name: 'Menu', ingredientsText: 'Aliment pour chiens et pour chats. Poulet' }), null);
  assert.equal(espece({ name: 'Grandes perruches', description: 'Aliment complet pour grandes perruches et perroquets.', categoriesTags: ['en:cat-food'] }), 'oiseau');
  assert.equal(espece({ name: 'Mousse au lapin', description: 'Aliment complet', categoriesTags: ['en:cat-food'] }), 'chat');
  assert.equal(espece({ name: 'Chicken & Ocean Fish', categoriesTags: ['en:pet-food'] }), null, 'poisson : ingrédient, pas espèce');
  assert.equal(espece({ name: 'Goldfish flocons', description: 'Aliment complet pour poissons rouges' }), 'poisson');
  assert.equal(espece({ name: 'Cesar', brand: 'Cesar', source: 'opf' }), null);
});

test('noms : renvois, mentions d\'emballage et consignes internes retirés', () => {
  assert.equal(cleanName('Simpl Terrine* *pour chat'), 'Simpl Terrine pour chat');
  assert.equal(cleanName('Chaton - Multicroquettes au poulet*, aux carottes ** et au lait ***'), 'Chaton - Multicroquettes au poulet, aux carottes et au lait');
  assert.equal(cleanName('picto formule validé par des vétérinaires Companino EXPERT Sensitive'), 'Companino expert Sensitive');
  assert.equal(cleanName('Companino Naturally Mini <'), 'Companino Naturally Mini');
  assert.equal(cleanName('Croquettes mini <10kg'), 'Croquettes mini <10kg');
  assert.equal(nomEtMarque({ name: 'Companino Naturally Medium-Maxi>10kg', brand: 'Carrefour' }).nom, 'Companino Naturally Medium-Maxi > 10 kg');
  const f = (o) => normalizeOff({ code: '4', lang: 'fr', ...o }).name;
  assert.equal(f({ product_name_fr: 'NE PAS UTILISER / TRADUIRE CETTE TRAME TEXTE - etiquette 17821', generic_name_fr: 'Aliment complet pour chat.' }), 'Aliment complet pour chat');
  assert.equal(f({ product_name_fr: 'Nutriprotect Emballage majoritairement recyclable ZIP FERMETURE FRAÎCHEUR', generic_name_fr: 'Aliment complet pour chats adultes' }), 'Nutriprotect, aliment complet pour chats adultes');
  assert.equal(f({ product_name_fr: 'Dentastix', generic_name_fr: 'Friandise pour chien' }), 'Dentastix');
});
