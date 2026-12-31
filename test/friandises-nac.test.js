// Bâtonnets, Kräcker et drops pour rongeurs, lapins et oiseaux : rangés en friandises (18/12, soir)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const base = { code: '4000000000001', categories: '', additivesTags: [] };

test('bâtonnets et bonbons pour NAC rangés dans les friandises et notés sur leur composition', () => {
  for (const [nom, tags] of [
    ['Original Kräcker Fruits des bois', ['en:rabbit-food']],
    ['Baguettes pour oiseaux Graines vivifiantes', ['en:bird-food']],
    ['Drops + Carotte', ['en:rodent-food']],
    ['Knabberstangen Honig', ['en:bird-food']],
  ]) {
    const r = analyze({ ...base, categoriesTags: tags, name: nom, ingredientsText: 'Céréales, graines, fruits 4 %, sucres, minéraux' }, null);
    assert.equal(r.family, 'friandises', nom);
    assert.equal(r.status, 'scored', nom);
  }
});

test('bâtonnets au chocolat pour rongeurs : alerte et score plafonné', () => {
  const r = analyze({ ...base, categoriesTags: ['en:rodent-food'], name: 'Baguettes pour rongeurs Pop Corn & Céréales chocolatées', ingredientsText: 'Céréales (maïs soufflé 4 %, céréales soufflées au chocolat 2 %), graines, sucres' }, { name: 'Noisette', species: 'rongeur' });
  assert.equal(r.family, 'friandises');
  assert.ok(r.alerts.some((a) => a.type === 'toxique'));
  // 31/12 : source Merck (« beaucoup d'espèces y sont sensibles »), dose inconnue → plafond 49 comme pour le chat
  assert.ok(r.score <= 49);
  assert.match(r.alerts.find((a) => a.type === 'toxique').text, /beaucoup d'espèces/);
});

test('aliment complet pour lapin sans ces mots : reste dans les aliments', () => {
  const r = analyze({ ...base, categoriesTags: ['en:rabbit-food'], name: 'Complete Cuni Adult', ingredientsText: 'Fibres de fléole, luzerne' }, null);
  assert.equal(r.family, 'alimentation');
});
