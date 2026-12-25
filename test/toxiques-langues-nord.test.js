// Substances signalées : raisin en allemand, italien, espagnol, néerlandais ; oignon et ail en norvégien, suédois, danois (25/12/2026, méthode 2.29).
// Cas tirés de fiches réelles d'Open Pet Food Facts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const alertes = (name, ingredientsText) => (analyze({ code: '1', name, categoriesTags: ['en:dog-treats'], ingredientsText }, rex).alerts || []).map((a) => a.text || a).join(' ');

test('« Weintraube » (raisin en allemand) : alerte pour le chien', () => {
  assert.match(alertes('Wuffis Fruchtgummi Hunde', 'Glukosesirup, Zucker, Fruchtsaftkonzentrate (Apfel, Banane, Pfirsich, Weintraube)'), /raisin/);
  assert.match(alertes('Biscotti per cani', 'Farina di frumento, uvetta 5 %, zucchero'), /raisin/);
});

test('« Traubenzucker » (glucose) et « Traubenkernextrakt » ne sont pas du raisin', () => {
  assert.doesNotMatch(alertes('Hundekekse', 'Weizenmehl, Traubenzucker, Traubenkernextrakt, Rinderfett'), /raisin/);
});

test('« tørket løk » (oignon séché en norvégien) : alerte pour le chien', () => {
  assert.match(alertes('Green Dogs', 'vann, rapsolje, erte - og potetprotein, aroma, tørket løk, krydder'), /oignon/);
});
