// Audit du catalogue affiché dans le journal du déploiement : totaux cohérents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditer } from '../scripts/audit-catalogue.mjs';

const base = { source: 'greenpattes', vendu: true, brand: 'MARQUE', packaging: '', labels: '', additivesTags: [], categories: '', species: 'chien' };

test('audit : chaque produit est compté une fois, avec la raison quand il n’est pas noté', () => {
  const a = auditer([
    { ...base, gp: 1, name: 'Croquettes pour chien', family: 'alimentation', ingredientsText: 'canard déshydraté 28 %, riz 27,9 %', analysis: { protein: 30, fat: 13, ash: 7.5, fiber: 4, moisture: 10 } },
    { ...base, gp: 2, name: 'Croquettes pour chien', family: 'alimentation', ingredientsText: '', analysis: {} },
  ]);
  assert.equal(a.total, 2);
  assert.equal(a.notes.length + a.sansNote.length + a.nonNotables.length, 2);
  assert.equal(a.notes[0].p.gp, 1);
  assert.match(a.raisons[0][0], /ingredients/);
  assert.deepEqual(a.familles, [['alimentation / chien', 2, 1]]);
});
