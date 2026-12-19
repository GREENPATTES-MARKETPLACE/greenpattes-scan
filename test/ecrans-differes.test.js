// Écrans rarement ouverts chargés à la demande (premier lancement plus léger)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
const DIFFERES = ['premium', 'comparateur', 'rappels', 'ajout', 'validation', 'legal'];

test('les écrans différés ne sont pas importés au lancement', () => {
  for (const nom of DIFFERES) {
    assert.ok(!new RegExp(`^import .*'\\./ecrans/${nom}\\.js'`, 'm').test(main), `${nom} importé directement`);
    assert.ok(main.includes(`import('./ecrans/${nom}.js')`), `${nom} non chargé à la demande`);
  }
});

test('aucun écran du lancement n\'importe un écran différé', () => {
  for (const f of ['accueil', 'scan', 'fiche', 'animaux', 'intro', 'favoris', 'classements', 'recherche', 'besoins', 'compte', 'pages']) {
    const src = readFileSync(new URL(`../src/ecrans/${f}.js`, import.meta.url), 'utf8');
    for (const nom of DIFFERES) assert.ok(!src.includes(`from './${nom}.js'`), `${f}.js importe ${nom}.js`);
  }
});

test('chaque page différée appelée existe dans son module', async () => {
  for (const [, mod, nom] of main.matchAll(/differe\('(\w+)', '(\w+)'/g)) {
    const src = readFileSync(new URL(`../src/ecrans/${mod}.js`, import.meta.url), 'utf8');
    assert.match(src, new RegExp(`export (async )?function ${nom}\\b`), `${nom} absent de ${mod}.js`);
  }
});

test('dateLongue : date en toutes lettres, 1er du mois', async () => {
  const { dateLongue } = await import('../src/util.js');
  assert.equal(dateLongue('2027-01-01T12:00:00Z'), '1er janvier 2027');
  assert.equal(dateLongue('2026-12-31T12:00:00Z'), '31 décembre 2026');
  assert.equal(dateLongue(null), '');
});
