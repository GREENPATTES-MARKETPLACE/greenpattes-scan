// Fiche sans nom principal, ni nom français ou anglais : le nom saisi dans une autre langue est repris (26/12/2026).
// Cas relevés parmi les fiches les plus scannées en France (Open Pet Food Facts, (c) contributeurs, licence ODbL).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOff, nomEtMarque } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';

test('nom en italien seulement : repris, langue signalée, espèce lue', () => {
  const p = normalizeOff({ code: '5998749144237', lang: 'fr', product_name: '', product_name_it: 'whiskas pollo crocchette' });
  assert.equal(p.name, 'Whiskas pollo crocchette');
  assert.equal(p.nameLang, 'it');
  assert.equal(analyze(p, null).species, 'chat');
});

test('nom en espagnol seulement : « cat » lu comme l’espèce', () => {
  const p = normalizeOff({ code: '3700260418252', lang: 'en', product_name_es: 'última cat esterilizado salmón' });
  assert.equal(p.nameLang, 'es');
  assert.equal(analyze(p, null).species, 'chat');
});

test('nom en polonais seulement : repris, langue signalée', () => {
  const p = normalizeOff({ code: '0064992182120', lang: 'en', brands: 'Orijen', product_name_pl: 'orijen oryginalny 11,4kg' });
  assert.equal(p.nameLang, 'pl');
  assert.ok(nomEtMarque(p).nom.length > 0);
});

test('nom abrégé seulement : repris, en français', () => {
  const p = normalizeOff({ code: '3250390176367', lang: 'fr', brands: 'Canaillou', abbreviated_product_name: 'Chat barquette terrinne lapin petits pois' });
  assert.equal(p.name, 'Chat barquette terrinne lapin petits pois');
  assert.equal(p.nameLang, '');
});

test('un nom principal ou français reste prioritaire sur les autres langues', () => {
  assert.equal(normalizeOff({ code: '1', lang: 'fr', product_name: 'Croquettes chat', product_name_it: 'Crocchette gatto' }).name, 'Croquettes chat');
  const en = normalizeOff({ code: '1', lang: 'de', product_name_en: 'Cat food', product_name_de: 'Katzenfutter' });
  assert.equal(en.name, 'Cat food');
  assert.equal(normalizeOff({ code: '1', lang: 'fr', product_name_it: 'Caricamento in corso…' }).name, '');
});

test('nom dans une autre langue mais en fait français : pas de mention de langue', () => {
  const p = normalizeOff({ code: '1', lang: 'fr', product_name_de: 'Croquettes pour chat' });
  assert.equal(p.nameLang, '');
});
