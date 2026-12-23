// Liste des ingrédients illisible (lecture automatique ratée de l'étiquette) : la fiche invite
// à envoyer des photos, comme quand la liste manque (séance du 23/12/2026, Royal Canin Kitten 3182550702423).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { readFileSync } from 'node:fs';
import { normalizeOff } from '../src/data/normalize.js';

// Fiche réelle enregistrée (données (c) contributeurs Open Pet Food Facts, licence ODbL) : liste mal reconnue
const fiche = JSON.parse(readFileSync(new URL('./fixtures/opff-3182550702423.json', import.meta.url))).product;
const peutCompleter = (r) => (r.missing || []).some((x) => rules.texts.aCompleter?.[x]);

test('liste illisible : sans note, et une photo de l\'étiquette peut compléter la fiche', () => {
  const r = analyze(normalizeOff(fiche, 'opff'), { name: 'Moka', species: 'chien', ageMonths: 36 });
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('unreadable'), r.missing.join(','));
  assert.ok(peutCompleter(r), 'invitation « Compléter avec mes photos » attendue');
});

test('produits volontairement sans note : toujours pas d\'invitation', () => {
  const lot = analyze({ source: 'opf', code: '3000000000001', name: 'Lot de 3 jouets et 2 friandises pour chien', brand: 'X', species: 'chien', family: 'jouets' }, null);
  if (lot.status === 'insufficient') assert.ok(!lot.missing.some((x) => ['sansNote', 'lot', 'notPet'].includes(x)) || !peutCompleter(lot));
  for (const k of ['sansNote', 'lot', 'notPet', 'ambiance', 'complement']) assert.equal(rules.texts.aCompleter[k], undefined, k);
});
