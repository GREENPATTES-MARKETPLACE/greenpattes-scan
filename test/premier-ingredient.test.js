// Aucun reproche sans base factuelle : extrait de raisin distinct du fruit, ingrédient principal inconnu → pas de note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const chien = (ingredientsText, plus = {}) => analyze({ name: 'Croquettes pour chien', ingredientsText, analysis: { protein: 26, fat: 14, fiber: 2.5, ash: 6 }, ...plus });

test('extrait de raisin : information sourcée, score ni plafonné ni diminué', () => {
  const sans = chien('Protéines de volaille déshydratées, maïs, riz, extrait de rose d\'inde (source de lutéine)');
  for (const extrait of ['extraits de thé vert et de raisins (sources de polyphénols)', 'extrait de raisin', 'grape extract']) {
    const r = chien(`Protéines de volaille déshydratées, maïs, riz, ${extrait}`);
    assert.equal(r.score, sans.score, extrait);
    assert.ok(!r.alerts.some((a) => a.type === 'toxique'));
    const info = r.alerts.find((a) => a.type === 'info' && /extrait de raisin/.test(a.text));
    assert.match(info.text, /EFSA \(2016\)/);
    assert.match(info.source.titre, /2017\/307/);
  }
  assert.ok(!sans.alerts.some((a) => /raisin/.test(a.text)));
});

test('le fruit reste signalé et plafonné, même à côté d\'un extrait', () => {
  for (const t of ['Poulet 30 %, riz, raisins secs', 'Poulet 30 %, raisin, extrait de raisin', 'Poulet 30 %, pommes, raisins et extraits de plantes']) {
    const r = chien(t);
    assert.equal(r.score, 10, t);
    assert.ok(r.alerts.some((a) => a.type === 'toxique'));
  }
});

test('extrait de raisin dans un aliment pour chat : rien à signaler', () => {
  const r = analyze({ name: 'Croquettes pour chat', ingredientsText: 'Poulet 30 %, riz, extrait de raisin', analysis: { protein: 34, fat: 15 } });
  assert.equal(r.alerts.length, 0);
});

test('premier ingrédient non reconnu : pas de note plutôt qu\'un reproche', () => {
  for (const t of ['Clementes conservantes Utilizar prefer antes, derivat vegetall one, umidita', 'Skin and muscles healthv, strong teeth']) {
    const r = chien(t);
    assert.equal(r.status, 'insufficient', t);
    assert.deepEqual(r.missing, ['mainIngredient']);
    assert.equal(r.score, null);
  }
});

test('premier ingrédient en croate reconnu, mais liste trop peu comprise : pas de note (23/12)', () => {
  // (26/12 : « povrće » et la catégorie entière sont lus depuis la 2.40 ; le test garde des mots croates encore inconnus)
  const r = chien('Meso 85%, kukuruz, pšenica, repa');
  assert.equal(r.status, 'insufficient');
  assert.deepEqual(r.missing, ['lecture']);
});

test('premier ingrédient reconnu : céréales « pas d\'origine animale », viandes dans d\'autres langues « adapté »', () => {
  assert.ok(chien('Céréales, viandes et sous-produits animaux').infos.some((n) => /n'est pas d'origine animale/.test(n.text)));
  for (const t of ['Kipfilet (37%), rijst', 'Fresh anchovies 26%, peas', 'Peau de bovin, sel']) {
    assert.ok(chien(t).infos.some((n) => /vient d'un animal/.test(n.text)), t);
  }
});

test('mêmes catégories vagues, même note, quelle que soit la langue de l\'étiquette', () => {
  const fr = chien('Viandes et sous-produits animaux (poulet 4 %), céréales, sous-produits d\'origine végétale, substances minérales, huiles et graisses, sucres');
  for (const t of [
    'Meat and animal derivatives (chicken 4 %), cereals, derivatives of vegetable origin, minerals, oils and fats, sugars',
    'Fleisch und tierische Nebenerzeugnisse (Huhn 4 %), Getreide, pflanzliche Nebenerzeugnisse, Mineralstoffe, Öle und Fette, Zucker',
    'Vlees en dierlijke bijproducten (kip 4 %), granen, plantaardige bijproducten, mineralen, oliën en vetten, suikers',
    'Carni e derivati (pollo 4 %), cereali, sottoprodotti di origine vegetale, sostanze minerali, oli e grassi, zuccheri',
  ]) {
    const r = chien(t);
    assert.equal(r.score, fr.score, t);
    const vague = r.weaknesses.find((n) => /reste floue/.test(n.text)).text;
    for (const mot of ['viandes et sous-produits animaux', 'céréales', 'substances minérales']) assert.ok(vague.includes(mot), `${mot} : ${t}`);
  }
});

test('« sous produits » sans trait d\'union : même note', () => {
  const compo = 'Céréales, viandes et sous-produits animaux, sous-produits d\'origine végétale, sucres';
  assert.equal(chien(compo.replace(/sous-/g, 'sous ')).score, chien(compo).score);
});
