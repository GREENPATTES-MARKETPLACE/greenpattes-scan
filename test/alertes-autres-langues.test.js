// Séance du 27/12, 15 h 47 : relevé de 1 058 fiches d'Espagne, du Portugal, de Pologne, d'Autriche, de Croatie…
// L'ail écrit « ajo » (espagnol), « alho » (portugais) ou « czosnek » (polonais) et le xylitol écrit « xilitol »,
// « ksylitol » ou « Xylit » ne donnaient aucune alerte. « Burro di cacao » (beurre de cacao) en donnait une à tort.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { changelog } from '../src/scoring/versions.js';

const produit = (ingredientsText, espece = 'chien') => ({
  code: '0000000000000', name: 'Prueba', brand: 'Marca', categories: espece === 'chat' ? 'cat food' : 'dog food',
  species: [espece], family: 'alimentation', ingredientsText, analysis: {}, source: 'opff',
});
const toxiques = (texte, espece = 'chien') => (analyze(produit(texte, espece), { species: espece, name: 'Rex' }).alerts || []).filter((a) => a.type === 'toxique');

test('ail et oignon en espagnol, portugais, italien, polonais, tchèque et croate : alerte chien et chat', () => {
  for (const t of ['pollo, arroz, ajo en polvo', 'frango, arroz, alho', 'frango, cebola desidratada', 'pollo, riso, porro', 'kurczak, ryż, czosnek', 'kurczak, cebula', 'kuře, česnek', 'piletina, češnjak', 'pollo, puerro']) {
    assert.equal(toxiques(t).length, 1, `chien : ${t}`);
    assert.equal(toxiques(t, 'chat').length, 1, `chat : ${t}`);
  }
});

test('xylitol dans d\'autres langues : alerte chien', () => {
  for (const t of ['pollo, xilitol', 'kurczak, ksylitol', 'Huhn, Xylit', 'pollo, xilitolo']) assert.equal(toxiques(t).length, 1, t);
});

test('raisin et chocolat dans d\'autres langues : alerte chien', () => {
  for (const t of ['frango, passas', 'kurczak, rodzynki', 'pollo, uva', 'frango, cacau', 'kurczak, czekolada', 'kip, chocolade']) assert.equal(toxiques(t).length, 1, t);
});

test('pas d\'alerte pour le beurre de cacao, les pépins de raisin ni la busserole (« uva ursi »)', () => {
  for (const t of ['biscotti, burro di cacao', 'galletas, manteca de cacao', 'frango, manteiga de cacau', 'pollo, uva ursi', 'pollo, extracto de semilla de uva', 'frango, extrato de semente de uva', 'pollo, estratto di semi d\'uva', 'kurczak, olej z pestek winogron']) assert.equal(toxiques(t).length, 0, t);
});

test('mots proches qui ne sont pas de l\'ail : pas d\'alerte (« bajo », « ajoute », « porridge »)', () => {
  for (const t of ['pollo, arroz, bajo en grasa', 'poulet, riz, ajouté', 'oat porridge, chicken']) assert.equal(toxiques(t).length, 0, t);
});

test('arbre à thé en allemand et en espagnol : alerte chat', () => {
  for (const t of ['Teebaumöl', 'aceite de árbol del té']) {
    const r = analyze({ ...produit(t, 'chat'), family: 'soins', categories: 'shampoing pour chat' }, { species: 'chat', name: 'Mina' });
    assert.ok((r.alerts || []).some((a) => a.type === 'toxique'), t);
  }
});

test('page Méthode : versions affichées de la plus récente à la plus ancienne', async () => {
  const { versionsRecentes } = await import('../src/ecrans/methode.js');
  const { default: rules } = await import('../src/scoring/rules.js');
  const v = versionsRecentes(changelog);
  assert.equal(v[0].version, rules.version);
  assert.equal(v.at(-1).version, '1.0-provisoire');
  assert.deepEqual(versionsRecentes([{ version: '2.40-provisoire', date: '2026-12-26' }, { version: '2.47-provisoire', date: '2026-12-27' }, { version: '2.5-provisoire', date: '2026-12-27' }]).map((c) => c.version), ['2.47-provisoire', '2.5-provisoire', '2.40-provisoire']);
});

test('premier ingrédient céréale reconnu dans une autre langue (« harina de trigo ») : on sait l\'évaluer', () => {
  for (const espece of ['chien', 'chat']) {
    const r = analyze(produit('harina de trigo, pollo deshidratado (15 %), grasa de ave, sal', espece), { species: espece, name: 'Rex' });
    assert.ok(!(r.missing || []).includes('mainIngredient'), `${espece} : ${r.missingText}`);
  }
});
