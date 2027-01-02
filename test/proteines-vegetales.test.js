// Protéines de plantes sans nom de plante : 25/12/2026, méthode 2.32.
// Cas relevé sur une vraie fiche (Royal Canin Sterilised, 3182550737593) : « isolat de protéine végétales » comptait comme
// un nom précis (« Étiquette claire, tous les ingrédients sont appelés par leur nom »), alors que « vegetable protein »
// était déjà compté comme vague en anglais (méthode 2.27).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const croq = (x) => analyze({ source: 'opff', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: `Poulet déshydraté 30 %, riz, ${x}, graisse de poulet, pulpe de betterave`, analysis: { protein: 34, fat: 14, moisture: 8 } }, null);
const noms = (r) => r.criteria.find((c) => c.id === 'composition').notes.find((n) => n.cle === 'noms');

for (const vague of ['protéines végétales', 'isolat de protéines végétales', 'isolat de protéine végétales*', 'protéines végétales hydrolysées', 'concentré de protéines végétales', 'protéines de céréales']) {
  test(`« ${vague} » : nom vague, comme en anglais`, () => {
    const r = croq(vague);
    assert.equal(noms(r).titre, 'Étiquette floue');
    assert.equal(r.composition.lignes[2].categorie, true);
    assert.doesNotMatch(JSON.stringify(r.strengths), /appelés par leur nom/);
  });
}

for (const precis of ['protéines de pois', 'isolat de protéines de soja', 'protéines végétales de pois', 'protéine de pomme de terre']) {
  test(`« ${precis} » : la plante est nommée, le nom reste précis`, () => {
    const r = croq(precis);
    assert.equal(noms(r).titre, 'Étiquette claire');
    assert.equal(r.composition.lignes[2].categorie, false);
  });
}

test('Même traitement en français et en anglais', () => {
  const fr = croq('protéines végétales');
  const en = croq('vegetable protein');
  assert.equal(fr.criteria.find((c) => c.id === 'composition').points, en.criteria.find((c) => c.id === 'composition').points);
});

test('La plante donnée entre parenthèses compte en partie', () => {
  const r = croq('protéines végétales (pois)');
  assert.equal(r.composition.lignes[2].categorie, true);
  assert.ok(r.criteria.find((c) => c.id === 'composition').points > croq('protéines végétales').criteria.find((c) => c.id === 'composition').points);
});

test('Historique de la méthode : 2.30, 2.31 et 2.32 décrits chacun une fois', () => {
  for (const v of ['2.30-provisoire', '2.31-provisoire', '2.32-provisoire']) assert.equal(changelog.filter((h) => h.version === v).length, 1, v);
  assert.match(changelog.find((h) => h.version === '2.31-provisoire').note, /familles?/);
  assert.match(changelog.find((h) => h.version === '2.30-provisoire').note, /Huiles essentielles/);
});
