import { test } from 'node:test';
import assert from 'node:assert/strict';
import { descriptionUtile } from '../src/ecrans/fiche.js';
import { hasGenericClaim } from '../src/scoring/engine.js';

test('Dénomination affichée seulement quand le nom n\'est que la marque', () => {
  const p = { name: 'Wolf of Wilderness', brand: 'Wolf of Wilderness', description: 'Nourriture complète pour chien' };
  assert.equal(descriptionUtile(p), 'Nourriture complète pour chien');
  assert.equal(descriptionUtile({ ...p, name: 'Wild Hills canard', brand: 'Wolf of Wilderness' }), '');
  assert.equal(descriptionUtile({ ...p, description: '' }), '');
  assert.equal(descriptionUtile({ ...p, description: 'wolf of wilderness' }), '');
  assert.ok(descriptionUtile({ ...p, description: 'a'.repeat(120) }).length <= 80);
});

test('Dénomination avec allégation environnementale générique jamais reprise', () => {
  const p = { name: 'Marque', brand: 'Marque' };
  for (const d of ['Croquettes éco-responsables', 'Litière écologique', 'Aliment durable pour chat', 'Sachet green']) {
    assert.ok(hasGenericClaim(d), d);
    assert.equal(descriptionUtile({ ...p, description: d }), '', d);
  }
  assert.equal(hasGenericClaim('Aliment complet pour chat stérilisé'), false);
});
