import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeOff, isValidBarcode, decode } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';

// Fiches réelles enregistrées (données (c) contributeurs Open Pet Food Facts / Open Products Facts, licence ODbL)
const fiche = (f) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url))).product;

test('normalisation : croquettes chien (Open Pet Food Facts)', () => {
  const p = normalizeOff(fiche('opff-4260358511474.json'), 'opff');
  assert.equal(p.code, '4260358511474');
  assert.equal(p.brand, 'Wolf of Wilderness');
  assert.equal(p.analysis.protein, 27);
  assert.equal(p.analysis.fat, 16);
  assert.equal(p.analysis.fiber, 2.5);
  assert.equal(p.analysis.ash, 7.5);
  assert.match(p.ingredientsText, /^viande fraiche de poulet/);
  const r = analyze(p, { name: 'Rex', species: 'chien' });
  assert.equal(r.status, 'scored');
  assert.equal(r.species, 'chien');
  assert.equal(r.family, 'alimentation');
  assert.ok(r.environment.includes('Fabriqué en Allemagne'), JSON.stringify(r.environment));
  assert.ok(r.environment.includes('Emballage en plastique'));
});

test('normalisation : pâtée sans analyse → « En cours d\'analyse »', () => {
  const p = normalizeOff(fiche('opff-3596710542116.json'), 'opff');
  const r = analyze(p);
  assert.equal(r.species, 'chat');
  assert.equal(r.status, 'insufficient');
});

test('normalisation : litière (Open Products Facts), entités HTML décodées', () => {
  const p = normalizeOff(fiche('opf-3596710185412.json'), 'opf');
  assert.doesNotMatch(p.name, /&gt;|&lt;/);
  assert.match(p.url, /openproductsfacts/);
  const r = analyze(p);
  assert.equal(r.family, 'litieres');
  assert.equal(r.species, 'chat');
  assert.equal(r.status, 'scored');
});

test('valeurs aberrantes ignorées (protéines à 0)', () => {
  const p = normalizeOff({ code: '1', product_name: 'x', nutriments: { proteins_100g: 0, fat_100g: 6.5 } });
  assert.equal(p.analysis.protein, undefined);
  assert.equal(p.analysis.fat, 6.5);
});

test('codes-barres : clé de contrôle', () => {
  assert.ok(isValidBarcode('4260358511474'));
  assert.ok(isValidBarcode('3596710185412'));
  assert.ok(isValidBarcode('20014056'));
  assert.ok(!isValidBarcode('4260358511475'));
  assert.ok(!isValidBarcode('abc'));
  assert.equal(decode('a &gt; b &amp; c'), 'a > b & c');
});

test('nom de produit nettoyé', async () => {
  const { cleanName } = await import('../src/data/normalize.js');
  assert.equal(cleanName('Litière pour animaux familiers (étiquetage conforme à la norme AFNOR V 19-001)Composant : Bentonite 100%'), 'Litière pour animaux familiers');
  assert.equal(cleanName('Six Fish (chat)'), 'Six Fish (chat)');
});

test('nom : français, sinon anglais, sinon nom d\'origine avec sa langue', () => {
  assert.equal(normalizeOff({ code: '1', lang: 'nl', product_name: 'Kattenhalsband', product_name_fr: 'Collier pour chat' }).name, 'Collier pour chat');
  assert.equal(normalizeOff({ code: '1', lang: 'nl', product_name: 'Kattenhalsband', product_name_fr: 'Collier pour chat' }).nameLang, '');
  const en = normalizeOff({ code: '1', lang: 'nl', product_name: 'Kattenhalsband', product_name_en: 'Cat collar' });
  assert.equal(en.name, 'Cat collar'); assert.equal(en.nameLang, 'en');
  const nl = normalizeOff({ code: '1', lang: 'nl', product_name: 'Kattenhalsband' });
  assert.equal(nl.name, 'Kattenhalsband'); assert.equal(nl.nameLang, 'nl');
  const fr = normalizeOff({ code: '1', lang: 'fr', product_name: 'Croquettes chat' });
  assert.equal(fr.nameLang, '');
  // Langue inconnue : on ne signale rien
  assert.equal(normalizeOff({ code: '1', product_name: 'Hundefutter' }).nameLang, '');
});

test('nom : langue inconnue, le nom principal reste prioritaire', () => {
  assert.equal(normalizeOff({ code: '1', product_name: 'Croquettes', product_name_en: 'Dry food' }).name, 'Croquettes');
});
