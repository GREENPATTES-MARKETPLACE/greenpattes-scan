// Allergies : présence nommée, origine non précisée, composition illisible ou absente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, ingredientsIllisibles } from '../src/scoring/engine.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['poulet'] };
const base = { code: '1', name: 'Croquettes chien adulte', categoriesTags: ['en:dry-dog-food'], analysis: { protein: 26, fat: 15, fiber: 3, ash: 7, moisture: 9 } };
const types = (r) => (r.compatibility || []).map((c) => c.type);

test('allergène nommé : alerte', () => {
  const r = analyze({ ...base, ingredientsText: 'Poulet déshydraté 30 %, riz, maïs, graisse animale' }, rex);
  assert.ok(types(r).includes('alerte'));
});

test('origine non précisée (« viandes et sous-produits animaux ») : à vérifier, jamais « rien à signaler »', () => {
  const r = analyze({ ...base, ingredientsText: 'Céréales, viandes et sous-produits animaux 4 %, sucres, substances minérales' }, rex);
  assert.ok(!types(r).includes('alerte'));
  const v = r.compatibility.find((c) => c.type === 'verif');
  assert.match(v.text, /impossible d'exclure du poulet/);
});

test('origine nommée sans l\'allergène : rien à vérifier', () => {
  const r = analyze({ ...base, ingredientsText: 'Agneau déshydraté 30 %, riz, pois, huile de saumon' }, rex);
  assert.deepEqual(types(r).filter((t) => t === 'alerte' || t === 'verif'), []);
});

test('lecture automatique ratée : pas de score et allergie à vérifier', () => {
  const texte = 'rnaîs, bé, graiss hy&dygt gbh raïs, #éirB, prt vgt, cllls brt';
  assert.equal(ingredientsIllisibles({ ingredientsText: texte }), true);
  const r = analyze({ ...base, ingredientsText: texte }, rex);
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('unreadable'));
  assert.ok(types(r).includes('verif'));
});

test('listes réelles lisibles : pas de faux positif', () => {
  for (const t of [
    'Viande fraîche de poulet (41 %), morceaux de pommes de terre (déshydratés), protéine de saumon (10 %), graines de lin, levure de bière, phosphate monocalcique',
    'Céréales, Glycérol, Viandes et sous-produits animaux 1.1 %, Sucres, Minéraux',
    'Sardines entières crues (28%), merlu (7%). Additifs nutritionnels : vitamine D3 : 500 UI, 3b606 (Zinc : 105 mg). Enterococcus faecium 1x10^9 CFU.',
    '_Composition :_ foin de fléole (35 %), luzerne, son de blé = 0,2 % de bêta-glucanes',
  ]) assert.equal(ingredientsIllisibles({ ingredientsText: t }), false, t);
});

test('allergène annoncé dans le nom du produit : alerte, même si la composition est mal lue', () => {
  const r = analyze({ ...base, name: 'Training Treats Chicken & Beef', ingredientsText: 'Céréales, légumes, minéraux, extraits de protéines végétales' }, rex);
  assert.ok(types(r).includes('alerte'));
  const r2 = analyze({ ...base, name: 'Croquettes sans poulet', ingredientsText: 'Agneau, riz, pois' }, rex);
  assert.ok(!types(r2).includes('alerte'));
});
