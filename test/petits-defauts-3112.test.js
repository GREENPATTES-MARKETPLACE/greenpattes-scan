// Petits défauts relevés par la relecture indépendante du 31/12/2026.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { environnementHtml } from '../src/ecrans/fiche-blocs.js';
import { analyserPourAnimal } from '../src/scoring/pour-animal.js';
import rules, { sources } from '../src/scoring/rules.js';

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

test('antiparasitaire « Chat & Furet » : vaut aussi pour le furet, toujours sans note', () => {
  for (const name of ['Frontline Combo Chat & Furet', 'Spot-on chats et furets']) {
    const r = analyze({ source: 'opff', name, brand: 'Frontline', categoriesTags: ['en:cat-food'] }, null);
    assert.equal(r.species, 'chat');
    assert.deepEqual(r.alsoSpecies, ['furet']);
    assert.ok(!Number.isFinite(r.score));
  }
  const seul = analyze({ source: 'opff', name: 'Frontline Combo Chat', brand: 'Frontline', categoriesTags: ['en:cat-food'] }, null);
  assert.deepEqual(seul.alsoSpecies, []);
});

test('antiparasitaire « Chat & Furet » avec un furet enregistré : l\'espèce convient', () => {
  const prof = { species: 'furet', name: 'Filou' };
  const pour = (name) => analyserPourAnimal(analyze({ source: 'opff', name, brand: 'Frontline', categoriesTags: ['en:cat-food'] }, prof), prof, rules, sources);
  assert.equal(pour('Frontline Combo Chat & Furet').lignes.find((l) => l.titre === 'Son espèce').etat, 'ok');
  assert.equal(pour('Frontline Combo Chat').verdict, 'attention');
});

test('médicament : l\'analyse pour l\'animal dit que la composition n\'est pas analysée, pas que la liste manque', () => {
  const prof = { species: 'chat', name: 'Minou', allergies: [] };
  const a = analyserPourAnimal(analyze({ source: 'opff', name: 'Milbemax chat', brand: 'Elanco', categoriesTags: ['en:cat-food'] }, prof), prof, rules, sources);
  assert.ok(!a.lignes.some((l) => /liste des ingrédients manque/.test(l.texte)));
  assert.ok(a.lignes.some((l) => /nous n'analysons pas la composition/.test(l.texte)));
  assert.notEqual(a.verdict, 'ok'); // jamais « rien de gênant » sur un produit dont on n'analyse pas la composition
});
