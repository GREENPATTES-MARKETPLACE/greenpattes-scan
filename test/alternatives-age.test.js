// Alternatives : même stade de vie que le produit scanné quand l'âge de l'animal n'est pas connu
// (pas d'aliment pour chaton à la place d'un aliment pour chat adulte) ; avec l'âge du profil, c'est lui qui compte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOff } from '../src/data/normalize.js';
import { analyze, stadeDeVie, stadeConvient } from '../src/scoring/engine.js';

const bon = { ingredients_text_fr: 'Poulet déshydraté 40 %, riz 20 %, graisse de poulet 10 %, pulpe de betterave 3 %, huile de poisson 2 %', nutriments: { proteins_100g: 34, fat_100g: 16, 'crude-fibre_100g': 3, 'crude-ash_100g': 7, moisture_100g: 8 } };
const off = (code, nom, extra = bon) => ({ code, lang: 'fr', product_name_fr: nom, brands: 'Marque', categories_tags: ['en:cat-food', 'en:dry-cat-food'], ...extra });
const candidats = [
  off('3000000000101', 'Croquettes chaton au poulet'),
  off('3000000000102', 'Croquettes chat senior au poulet'),
  off('3000000000103', 'Croquettes chat au poulet'),
  off('3000000000104', 'Croquettes chat et chaton au poulet'),
  off('3000000000105', 'Croquettes chat adulte au poulet'),
];
const faible = { ingredients_text_fr: 'Céréales, sous-produits animaux, sucre, huiles et graisses', nutriments: { proteins_100g: 26, fat_100g: 9, 'crude-fibre_100g': 3, 'crude-ash_100g': 7, moisture_100g: 8 } };

globalThis.fetch = async (url) => {
  if (String(url).includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [] }), { status: 200 });
  return new Response(JSON.stringify({ products: candidats }), { status: 200 });
};
const { alternatives, classement, agesClassement, CATEGORIES } = await import('../src/data/recherche.js');
const codes = (liste) => liste.map((e) => e.code).sort();

test('stade de vie lu sur l\'étiquette', () => {
  const stade = (nom) => stadeDeVie(normalizeOff(off('1', nom)), 'alimentation');
  assert.equal(stade('Croquettes chaton au poulet'), 'jeune');
  assert.equal(stade('Croquettes chat senior'), 'senior');
  assert.equal(stade('Croquettes chat adulte'), 'adulte');
  assert.equal(stade('Croquettes chat et chaton'), 'tous');
  assert.equal(stade('Croquettes chat'), null);
  assert.equal(stadeDeVie(normalizeOff(off('1', 'Collier junior')), 'jouets'), null);
  assert.ok(stadeConvient(null, 36) && !stadeConvient(null, 6) && stadeConvient('tous', 6) && !stadeConvient('jeune', 36) && !stadeConvient('senior', 36) && stadeConvient('adulte', 120));
});

test('aliment pour chat adulte, sans profil : ni chaton ni senior dans les alternatives', async () => {
  const scanne = normalizeOff(off('3000000000001', 'Croquettes chat adulte premier prix', faible));
  const r = analyze(scanne, null);
  assert.ok(Number.isFinite(r.score));
  const liste = await alternatives(scanne, r, null);
  assert.deepEqual(codes(liste), ['3000000000103', '3000000000104', '3000000000105']);
  assert.equal(liste.memeAge, true);
});

test('aliment sans stade annoncé : traité comme adulte', async () => {
  const scanne = normalizeOff(off('3000000000002', 'Croquettes chat premier prix', faible));
  const liste = await alternatives(scanne, analyze(scanne, null), null);
  assert.deepEqual(codes(liste), ['3000000000103', '3000000000104', '3000000000105']);
});

test('aliment pour chaton : chaton ou « chat et chaton » seulement', async () => {
  const scanne = normalizeOff(off('3000000000003', 'Croquettes chaton premier prix', faible));
  const liste = await alternatives(scanne, analyze(scanne, null), null);
  assert.deepEqual(codes(liste), ['3000000000101', '3000000000104']);
});

test('aliment senior : senior, adulte ou sans stade, jamais chaton', async () => {
  const scanne = normalizeOff(off('3000000000004', 'Croquettes chat senior premier prix', faible));
  const liste = await alternatives(scanne, analyze(scanne, null), null);
  assert.deepEqual(codes(liste), ['3000000000102', '3000000000103', '3000000000104', '3000000000105']);
});

test('aliment « chat et chaton » : aucun tri par âge', async () => {
  const scanne = normalizeOff(off('3000000000005', 'Croquettes chat et chaton premier prix', faible));
  const liste = await alternatives(scanne, analyze(scanne, null), null);
  assert.equal(liste.length, 5);
  assert.equal(liste.memeAge, false);
});

test('profil avec âge : l\'âge de l\'animal compte, pas celui du produit', async () => {
  const scanne = normalizeOff(off('3000000000006', 'Croquettes chat adulte premier prix', faible));
  const minou = { name: 'Minou', species: 'chat', ageMonths: 4 };
  const liste = await alternatives(scanne, analyze(scanne, minou), minou);
  assert.ok(codes(liste).includes('3000000000101'));
  assert.ok(!codes(liste).includes('3000000000105'));
  assert.equal(liste.memeAge, false);
});

test('les notes ne changent pas', () => {
  const p = normalizeOff(candidats[0]);
  assert.equal(analyze(p, null).score, analyze(normalizeOff(candidats[2]), null).score);
});

test('classement : filtre par âge pour chien et chat, pas pour les autres catégories', () => {
  const cat = (id) => CATEGORIES.find((c) => c.id === id);
  assert.deepEqual(agesClassement(cat('chat-alimentation')).map((a) => a.libelle), ['Chaton', 'Adulte', 'Senior']);
  assert.deepEqual(agesClassement(cat('chien-friandises')).map((a) => a.libelle), ['Chiot', 'Adulte', 'Senior']);
  assert.deepEqual(agesClassement(cat('chat-litieres')), []);
  assert.deepEqual(agesClassement(cat('lapin-alimentation')), []);
});

test('classement filtré par âge : étiquette qui annonce cet âge ou tous les âges, ordre par score', async () => {
  const c = (liste) => liste.map((e) => e.code).sort();
  assert.equal((await classement('chat-alimentation')).length, 5);
  assert.deepEqual(c(await classement('chat-alimentation', null, 'jeune')), ['3000000000101', '3000000000104']);
  assert.deepEqual(c(await classement('chat-alimentation', null, 'adulte')), ['3000000000103', '3000000000104', '3000000000105']);
  assert.deepEqual(c(await classement('chat-alimentation', null, 'senior')), ['3000000000102', '3000000000104']);
  assert.equal((await classement('chat-alimentation', null, 'inconnu')).length, 5);
});
