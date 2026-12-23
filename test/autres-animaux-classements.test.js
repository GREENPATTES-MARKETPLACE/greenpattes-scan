// Classements des autres animaux (23/12/2026) : fiches de tous les pays, friandises à part.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CATEGORIES, plusScannes, lireMonde, construireClassement } from '../src/data/recherche.js';
import { MENU } from '../src/data/rayons.js';

test('chien et chat : produits vendus en France seulement. Autres animaux : tous les pays', async () => {
  const urls = [];
  const lecteur = async (u) => { urls.push(u); return { products: [] }; };
  await plusScannes('opff', ['en:cat-food'], 1, lecteur, true);
  await plusScannes('opff', ['en:bird-food'], 1, lecteur, true, true);
  assert.match(urls[0], /countries_tags=en:france/);
  assert.doesNotMatch(urls[1], /countries_tags/);
  assert.match(urls[1], /states_tags=en:ingredients-completed/);
  for (const c of CATEGORIES) assert.equal(Boolean(c.monde), lireMonde(c.espece), c.id);
  assert.equal(lireMonde('chien'), false);
  assert.equal(lireMonde('furet'), true);
  assert.equal(lireMonde(null), false);
});

test('chaque sous-rayon classé renvoie à une catégorie existante, friandises des autres animaux comprises', () => {
  const ids = new Set(CATEGORIES.map((c) => c.id));
  const cats = MENU.flatMap((a) => a.rayons.flatMap((r) => r.sous)).filter((s) => s.cat).map((s) => s.cat);
  for (const c of cats) assert.ok(ids.has(c), c);
  for (const c of ['oiseau-friandises', 'cheval-friandises', 'rongeur-friandises', 'lapin-friandises']) assert.ok(cats.includes(c), c);
});

test('friandise pour oiseaux : dans les friandises, pas avec les aliments', () => {
  const kracker = { code: '4008239212345', name: 'Original Kräcker Oeuf & Graines de graminées Canari', brand: 'Trixie', categories: 'Aliments pour oiseaux', categoriesTags: ['en:bird-food'], ingredientsText: 'Céréales, graines (graines de graminées 1,1%), oeufs et produits d\'oeufs 1,8%, substances minérales, sucres', analysis: {} };
  const cat = (id) => CATEGORIES.find((c) => c.id === id);
  const alim = construireClassement(cat('oiseau-alimentation'), [kracker], []);
  const friand = construireClassement(cat('oiseau-friandises'), [kracker], []);
  assert.equal(alim.length, 0);
  assert.equal(friand.length, 1);
  assert.ok(Number.isFinite(friand[0].l.score));
});
