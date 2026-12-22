// Séance du 22/12, 9 h 47 : substance signalée vue seulement dans le nom du produit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const rex = { name: 'Rex', species: 'chien', sexe: 'male' };

test('nom « Chocolat » sans liste des ingrédients : alerte qui ne dit pas « contient »', () => {
  const r = analyze({ source: 'opff', brand: 'Trixie', name: 'Chocolat Mini-schoko Pour Petit Chien', categoriesTags: ['en:dog-food'] }, rex);
  const a = r.alerts.find((x) => x.type === 'toxique');
  assert.ok(a, 'alerte gardée');
  assert.match(a.text, /^Le nom du produit annonce du chocolat/);
  assert.match(a.text, /impossible de savoir/);
  assert.doesNotMatch(a.text, /^Contient/);
  const l = r.pourAnimal.lignes.find((x) => x.etat === 'attention' && /chocolat/.test(x.texte));
  assert.ok(l);
  assert.doesNotMatch(l.texte, /contient du chocolat/);
});

test('chocolat dans la liste des ingrédients : « Contient » reste', () => {
  const r = analyze({ source: 'opff', brand: 'X', name: 'Biscuits pour chien', ingredientsText: 'farine de blé, sucre, cacao maigre en poudre 5 %', categoriesTags: ['en:dog-food'] }, rex);
  assert.match(r.alerts.find((x) => x.type === 'toxique').text, /^Contient du chocolat/);
});

test('nom « chocolat » mais liste sans cacao : le texte le dit, sans affirmer', () => {
  const r = analyze({ source: 'opff', brand: 'X', name: 'Friandise chocolat pour chien', ingredientsText: 'farine de riz, caroube 10 %, lait en poudre', categoriesTags: ['en:dog-food'] }, rex);
  const a = r.alerts.find((x) => x.type === 'toxique');
  assert.match(a.text, /n'en parle pas/);
});
