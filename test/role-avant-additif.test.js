// Séance du 28/12, 12 h 49 : le rôle d'un additif écrit avant son nom (« konserveringsmiddel (kaliumsorbat) »,
// « Aditivo Acidificante (Ácido Fosfórico) », « acidity regulator (citric acid) ») était compté comme un ingrédient
// inconnu (note limitée à 74/100) ou affiché comme un ingrédient (« emulsifier »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const base = { code: '1', name: 'Croquettes chien adulte', categoriesTags: ['en:dry-dog-food'], analysis: { protein: 26, fat: 15, fiber: 3, ash: 7, moisture: 9 } };
const lire = (t, allergies = []) => analyze({ ...base, ingredientsText: t }, { name: 'Rex', species: 'chien', ageMonths: 48, allergies });

test('rôle suivi d\'un additif connu : pas un ingrédient, l\'additif est affiché', () => {
  const cas = {
    'konserveringsmiddel (kaliumsorbat)': 'sorbate', 'Aditivo Acidificante (Ácido Fosfórico)': 'phosphorique',
    'acidity regulator (citric acid)': 'citrique', 'Säuerungsmittel (Zitronensäure)': 'citrique', 'emulsifier (soy lecithin)': 'lecithine',
    'antioksidant (tokoferoler)': 'tocopherols', 'stabiliser (guar gum)': 'gommes', 'antioxydant (extrait de romarin)': 'romarin-add',
  };
  for (const [t, id] of Object.entries(cas)) {
    const c = lire(`agneau, riz, ${t}`).composition;
    assert.deepEqual(c.lignes.map((l) => l.nom), ['agneau', 'riz'], t);
    assert.ok(c.additifs.some((a) => a.id === id), t);
  }
});

test('rôle seul ou nom inconnu : la ligne reste un ingrédient inconnu', () => {
  for (const t of ['aditivo acidificante', 'acidifier (xyzine)']) {
    const c = lire(`agneau, riz, ${t}`).composition;
    assert.equal(c.lignes.filter((l) => !l.reconnu).length, 1, t);
  }
});

test('l\'allergie au soja reste signalée quand la lécithine de soja suit son rôle', () => {
  const r = lire('agneau, riz, emulsifier (soy lecithin)', ['soja']);
  assert.ok((r.compatibility || []).some((c) => c.type === 'alerte'));
});

test('un ingrédient entre parenthèses après un vrai ingrédient n\'est pas retiré', () => {
  const c = lire('viandes et sous-produits animaux (poulet 4 %), riz, huile (tournesol)').composition;
  assert.equal(c.lignes.length, 3);
});

test('un seul nom inconnu entre parenthèses : la ligne reste, aucun nom ne disparaît', () => {
  const c = lire('agneau, riz, thickener (methylcellulose, carrageenan)').composition;
  assert.equal(c.lignes.length, 3);
  const c2 = lire('agneau, riz, preservatives (potassium sorbate and citric acid)').composition;
  assert.equal(c2.lignes.length, 2);
});
