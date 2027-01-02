// Séance du 30/12, 9 h 47 : tourteaux de soja, de colza et de tournesol (méthode 2.70-provisoire).
// Avant, « tourteau de colza » ou « sunflower meal » étaient présentés comme une graine riche en huile.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { glossaire } from '../src/scoring/ingredients.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const lire = (ingredientsText, ingredientsLang = 'fr', profil = null) => analyze({
  code: '0000000000000', name: 'Croquettes', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 26, fat: 14, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
}, profil);

test('tourteaux en français : soja, colza, tournesol', () => {
  const l = lire('Poulet 40 %, riz, tourteau de soja, tourteau d\'extraction de tournesol, tourteau de colza').composition.lignes;
  assert.deepEqual(l.slice(2).map((x) => x.id), ['tourteau', 'tourteau', 'tourteau']);
});

test('meal, expeller, Schrot, torta : des tourteaux', () => {
  assert.deepEqual(lire('Chicken, rice, soybean meal, canola meal, sunflower meal, rapeseed expeller', 'en').composition.lignes.slice(2).map((x) => x.id),
    ['tourteau', 'tourteau', 'tourteau', 'tourteau']);
  assert.deepEqual(lire('Huhn, Reis, Sojaextraktionsschrot, Rapskuchen', 'de').composition.lignes.slice(2).map((x) => x.id), ['tourteau', 'tourteau']);
  assert.equal(lire('Pollo, arroz, torta de soja', 'es').composition.lignes[2].id, 'tourteau');
});

test('les autres « meal » et les huiles ne sont pas des tourteaux', () => {
  const l = lire('Chicken meal, corn gluten meal, soybean oil, linseed meal, huile de colza', 'en').composition.lignes;
  assert.ok(l.every((x) => x.id !== 'tourteau'));
});

test('un tourteau de soja garde l\'alerte d\'allergie au soja', () => {
  const r = lire('Poulet 40 %, riz, tourteau de soja', 'fr', { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['soja'] });
  assert.ok(r.compatibility.some((c) => c.allergene === 'soja' && c.type === 'alerte'));
});

test('le tourteau ne change pas la note par rapport à la lecture précédente', () => {
  assert.equal(lire('Poulet 40 %, riz, tourteau de soja').score, lire('Poulet 40 %, riz, soja').score);
});

test('texte de l\'entrée : protéines, source, aucune allégation', () => {
  const g = glossaire.find((x) => x.id === 'tourteau');
  assert.equal(g.source, 'reg68');
  assert.match(g.role, /protéines/);
  assert.doesNotMatch(`${g.quoi} ${g.role}`, /prévien|trait|soulag|guéri|santé/i);
  assert.ok(changelog.some((c) => c.version === '2.70-provisoire'));
});
