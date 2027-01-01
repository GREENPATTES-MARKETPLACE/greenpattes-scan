// Couverture du 01/01/2027 (midi) : vrais ingrédients encore inconnus, relevés sur les 505 produits des classements
// (Open Pet Food Facts), et pas de calcul « hors eau » sur une eau supposée quand l'espèce n'a pas de repère publié.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const fiche = (species, ingredientsText, analysis = {}, profil = null) =>
  analyze({ source: 'opff', name: 'Produit', brand: 'X', species, family: 'alimentation', ingredientsText, analysis }, profil);
const lignes = (r) => (r.composition?.lignes || []).map((l) => ({ nom: l.nom, reconnu: l.reconnu, groupe: l.groupe }));
const inconnus = (r) => lignes(r).filter((l) => !l.reconnu).map((l) => l.nom);
const groupe = (r, nom) => lignes(r).find((l) => l.nom === nom)?.groupe;
const allergie = (r) => (r.pourAnimal?.lignes || []).find((l) => /allerg/i.test(l.titre || ''));

test('chitosane, malt, baobab : reconnus (Tonivet, fish4dogs, Yarrah)', () => {
  const r = fiche('chat', 'poulet 40 %, chitosan, extrait de malt, baobab, poudre de baobab');
  assert.deepEqual(inconnus(r), []);
  assert.equal(groupe(r, 'chitosan'), 'autre');
  assert.equal(groupe(r, 'extrait de malt'), 'cereale');
  assert.equal(groupe(r, 'baobab'), 'vegetal');
  // Le vinaigre de malt reste du vinaigre, la maltodextrine reste de la maltodextrine
  const v = fiche('chien', 'agneau 50 %, vinaigre de malt, maltodextrine');
  assert.equal(groupe(v, 'vinaigre de malt'), 'autre');
  assert.equal(groupe(v, 'maltodextrine'), 'cereale');
});

test('extrait de malt et allergie au blé : « à vérifier », jamais « pas trouvé »', () => {
  const l = allergie(fiche('chien', 'agneau 60 %, riz, extrait de malt', {}, { species: 'chien', allergies: ['ble'] }));
  assert.equal(l?.etat, 'verif');
  assert.equal(allergie(fiche('chien', 'agneau 60 %, riz', {}, { species: 'chien', allergies: ['ble'] }))?.etat, 'ok');
});

test('proies entières (reptiles) : reconnues, et un poussin est du poulet pour les allergies', () => {
  assert.deepEqual(inconnus(fiche('reptile', 'Souris adultes.')), []);
  assert.equal(groupe(fiche('reptile', 'Souris adultes.'), 'Souris adultes'), 'animal');
  assert.deepEqual(inconnus(fiche('reptile', 'Poussins')), []);
  assert.equal(allergie(fiche('chien', 'poussins 90 %, eau', {}, { species: 'chien', allergies: ['poulet'] }))?.etat, 'attention');
});

test('insectes pour reptiles nommés : grillons, criquets, vers de farine', () => {
  const r = fiche('reptile', 'Grillons, criquets, vers de farine, mealworms');
  assert.deepEqual(inconnus(r), []);
  assert.ok(lignes(r).every((l) => l.groupe === 'animal'));
});

test('oiseaux : grit, et mots allemands « Saaten » et « Früchte »', () => {
  const r = fiche('oiseau', 'Nüsse, Saaten, Getreide, Früchte, grit silex insoluble');
  assert.deepEqual(inconnus(r), []);
  assert.equal(groupe(r, 'grit silex insoluble'), 'mineral');
});

test('« vit b1 » : une vitamine B ; « huiles graisses » : la catégorie « Huiles et graisses »', () => {
  const r = fiche('chat', 'thon 40 %, huiles graisses, huiles de graisses, vit b1, sulfate de manganèse');
  assert.deepEqual(inconnus(r), []);
  assert.ok((r.composition.additifsAffiches || []).some((a) => /Vitamines/.test(a.nom) && /B/.test(a.nom)));
});

test('espèce sans repère et eau non déclarée : valeur de l\'étiquette, pas de calcul sur une eau supposée', () => {
  const notes = (r) => r.criteria.find((c) => c.id === 'nutrition').notes.map((n) => n.text).join(' / ');
  const sans = notes(fiche('reptile', 'Souris adultes.', { protein: 19.9, fat: 8.4 }));
  assert.match(sans, /Protéines : 19,9 % d'après l'étiquette/);
  assert.doesNotMatch(sans, /hors eau|Nous avons compté/);
  // Eau déclarée : le calcul hors eau est sûr, il reste
  assert.match(notes(fiche('oiseau', 'Graines, fruits', { protein: 14, fat: 6, moisture: 10 })), /16 % hors eau/);
  // Chien et chat (repères publiés) : inchangé, l'eau supposée reste annoncée
  assert.match(notes(fiche('chien', 'Poulet 40 %, riz', { protein: 26, fat: 15 })), /Nous avons compté/);
});
