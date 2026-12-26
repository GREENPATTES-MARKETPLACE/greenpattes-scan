// Séance du 27/12, 0 h 47 : relevé des shampoings d'Open Products Facts.
// Le refus du dioxyde de titane (règlement (UE) 2021/2090) vise l'alimentation des animaux, pas un shampoing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { normalizeOff } from '../src/data/normalize.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 60 };
const hartz = normalizeOff({
  code: '0032700950682', product_name: 'hartz dog shampoo', categories_tags: [], additives_tags: ['en:e171'],
  ingredients_text: 'ingredients (ingrédients): water (eau), sodium laureth sulfate, cocamidopropyl betaine, fragrance (parfum), tetrasodium edta, mica, titanium dioxide, panthenol, dmdm hydantoin, methylchloroisothiazolinone, methylisothiazolinone',
}, 'opf');

test('shampoing avec dioxyde de titane : pas d\'alerte « refusé dans l\'alimentation », pas de plafond à 24', () => {
  const r = analyze(hartz, rex);
  assert.equal(r.family, 'soins');
  assert.ok(!r.alerts.some((a) => a.type === 'interdit'));
  assert.notEqual(r.plafond?.cause, 'interdit');
  assert.ok(!r.pourAnimal.lignes.some((l) => /refusé/.test(l.titre)));
  // Les vrais points de vigilance des soins restent
  assert.ok(r.weaknesses.some((w) => /isothiazolinones/.test(w.titre)));
  assert.ok(r.weaknesses.some((w) => /Formaldéhyde/.test(w.titre)));
});

test('friandise avec dioxyde de titane : toujours plafonnée à 24', () => {
  const p = normalizeOff({ code: '1', product_name: 'Biscuits pour chien', categories_tags: ['en:dog-treats'], ingredients_text: 'farine de blé, poulet 20 %, sucre, dioxyde de titane' }, 'opff');
  const r = analyze(p, rex);
  assert.ok(r.alerts.some((a) => a.type === 'interdit'));
  if (r.score != null) assert.ok(r.score <= 24);
});

test('dioxyde de titane écrit en anglais ou en allemand dans un aliment : refusé, plafonné à 24', () => {
  for (const t of ['chicken 30 %, rice, glycerin, titanium dioxide', 'Huhn 30 %, Reis, Glycerin, Titandioxid']) {
    const r = analyze(normalizeOff({ code: '3', product_name: 'Dog treats', categories_tags: ['en:dog-treats'], ingredients_text: t }, 'opff'), rex);
    assert.ok(r.alerts.some((a) => a.type === 'interdit'), t);
    if (r.score != null) assert.ok(r.score <= 24, t);
  }
});

test('« Hundeshampoo » : un soin, pas un aliment', () => {
  for (const nom of ['Hundeshampoo', 'Katzenshampoo Aloe', 'Champú para perros']) {
    const r = analyze(normalizeOff({ code: '2', product_name: nom }, 'opf'), rex);
    assert.equal(r.family, 'soins', nom);
  }
});

test('couleurs des shampoings reconnues dans la composition', () => {
  const p = normalizeOff({ code: '4', product_name: 'dog shampoo', ingredients_text: 'water, sodium laureth sulfate, mica, titanium dioxide, CI 77891, red 33, violet 2' }, 'opf');
  const noms = analyze(p, rex).composition.lignes.map((l) => [l.texte, l.fonction]);
  for (const [texte, fonction] of noms.slice(2)) assert.match(fonction, /^Colorant/, texte);
});

test('shampoing : titre bilingue et adresse du fabricant retirés, ingrédients courants reconnus', () => {
  const p = normalizeOff({ code: '5', product_name: 'dog shampoo', ingredients_text: 'ingredients (ingrédients): water (eau), acrylates copolymer, sodium laureth carboxylate, guar hydroxypropyltrimonium chloride, peg 80 sorbitan laurate, amidopropyl amine oxide, peg-12 dimethicone, euterpe oleracea (acai) extract, tetrasodium edta, dmdm hydantoin. manufactured in the usa for/fabriqué aux etats-unis pour the hartz mountain corporation, secaucus, nj 07094 usa, st. thomas, ontario n5p 3w7, canada. 574874 www.hartz.com' }, 'opf');
  const l = analyze(p, rex).composition.lignes;
  assert.equal(l.length, 10, l.map((x) => x.texte).join(' | '));
  assert.equal(l[0].texte.replace(/\s*\(eau\)/, ''), 'water');
  assert.ok(l.every((x) => x.reconnu), l.filter((x) => !x.reconnu).map((x) => x.texte).join(' | '));
  const f = Object.fromEntries(l.map((x) => [x.texte, x.fonction]));
  assert.equal(f['peg-12 dimethicone'], 'Silicone');
  assert.equal(f['dmdm hydantoin'], 'Conservateur');
  assert.equal(f['tetrasodium edta'], 'Stabilisant');
});

test('« Fabriqué en France » au début de la liste ne coupe rien', () => {
  const p = normalizeOff({ code: '6', product_name: 'Shampoing chien', ingredients_text: 'Fabriqué en France. Ingrédients : eau, coco-glucoside, glycérine, parfum' }, 'opf');
  assert.equal(analyze(p, rex).composition.lignes.length, 4);
});
