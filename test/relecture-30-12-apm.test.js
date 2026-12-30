// Relecture indépendante du 30/12 après-midi : badges des listes identiques à la fiche,
// alternatives des friandises et des soins des animaux sans sous-rayon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyze } from '../src/scoring/engine.js';
import { badgesDe } from '../src/scoring/badges.js';

const { medica, oiseaux } = JSON.parse(fs.readFileSync(new URL('./fixtures/relecture-30-12-apm.json', import.meta.url)));
const items = oiseaux.map((p) => ({ l: { name: p.name, brand: p.brand, code: p.code, score: analyze(p, null).score }, p }));
const rules = (await import('../src/scoring/rules.js')).default;
globalThis.fetch = async (url) => {
  if (String(url).includes('classements/oiseau-friandises.json')) return new Response(JSON.stringify({ v: rules.version, items }), { status: 200 });
  return new Response(JSON.stringify({ products: [], produits: [] }), { status: 200 });
};
const { avecCompat, alternatives } = await import('../src/data/recherche.js');

test('classements : un produit « À vérifier » sur sa fiche a le même badge dans la liste', () => {
  const profil = { name: 'Minou', species: 'chat', ageMonths: 48, silhouette: 'surpoids', allergies: [] };
  const fiche = badgesDe(analyze(medica, profil));
  const ligne = avecCompat({ code: medica.code, name: medica.name }, medica, profil);
  assert.deepEqual({ attention: ligne.attention, verif: ligne.verif }, fiche);
  assert.ok(fiche.attention || fiche.verif, 'la fiche signale un point pour un chat en surpoids');
});

test('friandises : « aliment complémentaire » écrit ou non sur l\'étiquette ne sépare pas les friandises', async () => {
  const cora = oiseaux.find((p) => /Baguettes/.test(p.name));
  const r = analyze(cora, null);
  assert.equal(r.complement, true);
  const liste = await alternatives(cora, r, null);
  assert.ok(liste.length >= 1, 'les Kräcker mieux notés sont proposés');
  assert.ok(liste.every((e) => e.score > r.score));
});
