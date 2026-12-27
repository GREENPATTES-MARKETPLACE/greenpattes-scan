// Séance du 27/12, 9 h 47 : relevé de 1 900 fiches parmi les plus scannées en France, Belgique, Suisse,
// Royaume-Uni, Italie et Allemagne (Open Pet Food Facts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireComposition } from '../src/scoring/composition.js';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const lire = (texte, famille = 'alimentation', espece = 'chat') => lireComposition({ ingredientsText: texte, name: 'x' }, famille, espece, rules);
const parNom = (texte) => Object.fromEntries(lire(texte).lignes.map((l) => [l.nom, l.reconnu ? l.id : null]));

test('« NUTRITIONAL ADDITIVES (per kg) : » est un titre, pas un ingrédient', () => {
  const c = lire('Chicken 54%, Chicken Broth, Minerals, Vegetable Oil. NUTRITIONAL ADDITIVES (per kg): Taurine 2000 mg, Vitamin A 20200 IU');
  assert.deepEqual(c.lignes.map((l) => l.nom.toLowerCase()), ['chicken', 'chicken broth', 'substances minérales', 'vegetable oil']);
  assert.ok(c.additifs.some((a) => /taurine/i.test(a.nom)));
});

test('même titre en allemand (« ernährungsphysiologische Zusatzstoffe »)', () => {
  const c = lire('Geflügelfleisch, Reis, Fischöl. Ernährungsphysiologische Zusatzstoffe: Vitamin D3 500 IE');
  assert.ok(!c.lignes.some((l) => /ern[aä]hrung/i.test(l.nom)), c.lignes.map((l) => l.nom).join(', '));
});

test('« sans additifs nutritionnels » ne coupe pas la liste', () => {
  const c = lire('poulet, riz, sans additifs nutritionnels ajoutés, carottes');
  assert.ok(c.lignes.some((l) => /carottes/i.test(l.nom)));
});

test('huile d\'algue : une huile, pas une algue séchée', () => {
  const n = parNom('viande de poulet, huile d\'algue (DHA), algal oil, algues marines');
  assert.equal(n['huile d\'algue'], 'huile-algue');
  assert.equal(n['algal oil'], 'huile-algue');
  assert.equal(n['algues marines'], 'algues');
});

test('crevettes (« prawn »), cretons (« Grieben »), chicorée et menthe dans d\'autres langues', () => {
  const n = parNom('Tuna fillet 55%, Prawn 20%, Grieben, radice di cicoria disidratata, mint, Aromen');
  assert.equal(n.Prawn, 'poisson');
  assert.equal(n.Grieben, 'cretons');
  assert.equal(n['radice di cicoria disidratata'], 'chicoree');
  assert.equal(n.mint, 'arome-plante');
  assert.equal(n.Aromen, 'arome');
});

test('catégories italiennes « derivati vegetali » et « molluschi e crostacei » : noms vagues', () => {
  const c = lire('carni e derivati, derivati vegetali, molluschi e crostacei');
  assert.deepEqual(c.lignes.map((l) => l.categorie), [true, true, true]);
  assert.ok(c.lignes.some((l) => l.nom === 'Sous-produits d\'origine végétale'));
});

test('aucune note ne change pour ces mots : Applaws thon et crevettes reste lu en entier', () => {
  const a = analyze({ code: '1', name: 'Applaws cat tuna', categoriesTags: ['en:cat-food'], ingredientsText: 'Tuna fillet 55%, Fish broth, Prawn 20%, Rice' });
  assert.ok(a.composition.lignes.every((l) => l.reconnu), a.composition.lignes.map((l) => l.nom).join(', '));
});
