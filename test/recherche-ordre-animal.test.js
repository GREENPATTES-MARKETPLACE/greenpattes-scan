import test from 'node:test';
import assert from 'node:assert/strict';
import { ordrePourAnimal, filtrerResultats } from '../src/data/recherche.js';

const p = (code, species, score, especes) => ({ code, species, score, ...(especes ? { especes } : {}) });
const liste = () => Object.assign([p('c1', 'chat', 100), p('d1', 'chien', 74), p('x1', null, 70), p('c2', 'chat', 60), p('m1', 'chien', 50, ['chien', 'chat']), p('d2', 'chien', undefined)], { coupee: true, corrigee: null });
const rex = { id: 'a1', name: 'Rex', species: 'chien' };

test('produits pour l\'espèce de l\'animal en premier, puis espèce inconnue, puis autres espèces, ordre par note gardé', () => {
  const r = ordrePourAnimal(liste(), rex, 'croquettes');
  assert.deepEqual(r.map((x) => x.code), ['d1', 'm1', 'd2', 'x1', 'c1', 'c2']);
  assert.equal(r.pourAnimal, true);
  assert.equal(r.coupee, true); // informations de la recherche gardées
  assert.equal(r.find((x) => x.code === 'c1').score, 100); // notes jamais modifiées
});

test('rien ne bouge sans animal, quand la requête nomme une espèce, ou sans produit d\'une autre espèce', () => {
  const l = liste();
  assert.equal(ordrePourAnimal(l, null, 'croquettes'), l);
  assert.equal(ordrePourAnimal(l, rex, 'croquettes chat'), l);
  const chiens = [p('d1', 'chien', 80), p('x1', null, 70)];
  assert.equal(ordrePourAnimal(chiens, rex, 'croquettes'), chiens);
  const chats = [p('c1', 'chat', 80), p('x1', null, 70)];
  assert.equal(ordrePourAnimal(chats, rex, 'croquettes'), chats);
});

test('les filtres gardent ce nouvel ordre', () => {
  const r = ordrePourAnimal(liste(), rex, 'croquettes');
  assert.deepEqual(filtrerResultats(r, { notes: true }).map((x) => x.code), ['d1', 'm1', 'x1', 'c1', 'c2']);
});
