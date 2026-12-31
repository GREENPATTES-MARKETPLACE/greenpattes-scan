// Petits défauts relevés par la relecture indépendante du 31/12/2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { environnementHtml } from '../src/ecrans/fiche-blocs.js';

test('chocolat écrit en plusieurs langues : nommé une seule fois, en français', () => {
  const p = { source: 'opff', name: 'Baguettes', brand: 'X', species: 'rongeur', family: 'friandises', ingredientsText: 'Céréales, chocolat, chocolate, cocoa, Schokolade' };
  const t = analyze(p, { species: 'rongeur' }).alerts.find((a) => a.type === 'toxique');
  assert.deepEqual(t.nom.split(', ').sort(), ['cacao', 'chocolat']);
  assert.doesNotMatch(t.text, /chocolate|cocoa|schokolade/i);
});

test('fiche qui ne dit rien de l\'environnement : une seule ligne « Non indiqué »', () => {
  const html = environnementHtml(analyze({ source: 'opff', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: 'Poulet 30 %, riz' }, null));
  assert.equal((html.match(/Non indiqué/g) || []).length, 1);
  assert.match(html, /Fabrication, origine, emballage/);
});

test('fiche qui donne un fait : les autres restent « Non indiqué » un par un', () => {
  const html = environnementHtml(analyze({ source: 'opff', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: 'Poulet 30 %, riz', manufacturingCountriesTags: ['en:france'] }, null));
  assert.equal((html.match(/Non indiqué/g) || []).length, 2);
});

test('« cocoa butter » dans un soin reste du beurre de cacao, sans alerte', () => {
  const r = analyze({ source: 'opf', name: 'Baume pour coussinets', brand: 'X', species: 'chien', family: 'soins', ingredientsText: 'Cocoa butter, beeswax, sunflower oil' }, { species: 'chien' });
  assert.ok(!r.alerts.some((a) => a.type === 'toxique'));
  assert.ok(!r.composition?.lignes.some((l) => /signal/i.test(JSON.stringify(l))));
});
