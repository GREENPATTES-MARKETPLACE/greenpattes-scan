import { test } from 'node:test';
import assert from 'node:assert/strict';
import { especesResultats, filtrerResultats } from '../src/data/recherche.js';

const liste = [
  { code: '1', species: 'chat', score: 90 },
  { code: '2', species: 'chien', score: 70 },
  { code: '3', species: 'chat', score: null },
  { code: '4', species: null, score: 60 },
  { code: '5', species: 'chat', score: 40 },
];

test('espèces des résultats : de la plus fréquente à la moins fréquente, espèce inconnue ignorée', () => {
  assert.deepEqual(especesResultats(liste), [{ id: 'chat', libelle: 'Chat', n: 3 }, { id: 'chien', libelle: 'Chien', n: 1 }]);
  assert.deepEqual(especesResultats([{ species: 'licorne' }]), []);
});

test('filtre espèce : seulement les produits de cette espèce, ordre conservé', () => {
  assert.deepEqual(filtrerResultats(liste, { espece: 'chat' }).map((p) => p.code), ['1', '3', '5']);
});

test('filtre « Notés » : seulement les produits notés, combinable avec l’espèce', () => {
  assert.deepEqual(filtrerResultats(liste, { notes: true }).map((p) => p.code), ['1', '2', '4', '5']);
  assert.deepEqual(filtrerResultats(liste, { espece: 'chat', notes: true }).map((p) => p.code), ['1', '5']);
});

test('sans filtre : la liste est inchangée et les scores ne sont jamais modifiés', () => {
  const copie = structuredClone(liste);
  assert.deepEqual(filtrerResultats(liste), copie);
  filtrerResultats(liste, { espece: 'chien', notes: true });
  assert.deepEqual(liste, copie);
});
