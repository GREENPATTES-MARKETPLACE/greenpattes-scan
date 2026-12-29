// Séance du 29/12, 9 h 47 : une liste d'ingrédients écrite dans une autre langue affichait « Rapsolje » ou « Chicken broth »
// sans dire ce que c'est. Le nom français de l'entrée reconnue est maintenant montré à côté (« Rapsolje (huile végétale) »),
// seulement quand la base dit que la liste n'est pas en français. Ce relevé a aussi montré des lignes mal reconnues :
// « chicken broth » et « bouillon de poulet » (viande), « vegetable glycerin » (légume), « lososovo ulje » (cartilage),
// « Fleisch und tierische Nebenprodukte » (viande au lieu de la catégorie), « May also contain… » et « davon » (des ingrédients).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { normalizeOff } from '../src/data/normalize.js';
import { compositionHtml } from '../src/ecrans/fiche-blocs.js';

const produit = (ingredientsText, ingredientsLang = '') => ({
  code: '0000000000000', name: 'Pâtée chien', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 10, fat: 5, fibre: 1, ash: 2, moisture: 80 }, source: 'opff',
});
const lignes = (t, lang) => analyze(produit(t, lang), { species: 'chien', name: 'Rex' }).composition.lignes;
const ligne = (t, lang, nom) => lignes(t, lang).find((l) => l.nom.toLowerCase() === nom.toLowerCase());

test('langue de la liste lue dans la base', () => {
  assert.equal(normalizeOff({ code: '1', lang: 'nb', ingredients_text: 'kylling, ris' }).ingredientsLang, 'nb');
  assert.equal(normalizeOff({ code: '1', lang: 'nb', ingredients_text_fr: 'poulet, riz', ingredients_text: 'kylling, ris' }).ingredientsLang, 'fr');
  assert.equal(normalizeOff({ code: '1', ingredients_text: 'poulet, riz' }).ingredientsLang, '');
  assert.equal(normalizeOff({ code: '1', lang: 'fr', ingredients_text_en: 'chicken, rice' }).ingredientsLang, 'en');
  assert.equal(normalizeOff({ code: '1', lang: 'de' }).ingredientsLang, '');
});

test('liste dans une autre langue : nom français de l\'entrée reconnue à côté du mot lu', () => {
  const l = ligne('kylling (30 %), ris, rapsolje', 'nb', 'rapsolje');
  assert.equal(l.nomFr, 'huile végétale');
  assert.equal(l.langue, 'nb');
  const html = compositionHtml(analyze(produit('kylling (30 %), ris, rapsolje', 'nb'), null));
  assert.match(html, /<span lang="nb">Rapsolje<\/span> <span class="ing-fr">\(huile végétale\)<\/span>/);
});

test('rien n\'est ajouté pour une liste française, de langue inconnue, ou déjà en partie française', () => {
  assert.equal(ligne('poulet (30 %), riz, huile de colza', 'fr', 'huile de colza').nomFr, '');
  assert.equal(ligne('kylling (30 %), ris, rapsolje', '', 'rapsolje').nomFr, '');
  assert.equal(ligne('Huhn (30 %), Reis, huile de colza', 'de', 'huile de colza').nomFr, '');
  // Ingrédient inconnu, ou catégorie déjà traduite : rien
  assert.ok(lignes('kylling (30 %), xyzine', 'nb').filter((l) => !l.reconnu).every((l) => !l.nomFr));
  assert.ok(lignes('Fleisch und tierische Nebenerzeugnisse, Reis', 'de').filter((l) => l.categorie).every((l) => !l.nomFr));
});

test('bouillon, glycérine et huile de poisson bien reconnus', () => {
  assert.equal(ligne('bouillon de poulet, poulet 20 %, riz', 'fr', 'bouillon de poulet').id, 'bouillon');
  assert.equal(ligne('chicken broth, chicken 20%, rice', 'en', 'chicken broth').id, 'bouillon');
  assert.equal(ligne('chicken, rice, vegetable glycerin', 'en', 'vegetable glycerin').id, 'glycerine');
  assert.equal(ligne('janjetina, riža, lososovo ulje', 'hr', 'lososovo ulje').id, 'huile-poisson');
  // Le poulet suivi d'une précision sur le bouillon reste de la viande
  assert.equal(ligne('poulet (dont bouillon 5 %), riz', 'fr', 'poulet').id, 'viande');
  // Un vrai légume en anglais reste un légume
  assert.equal(ligne('chicken, carrots, vegetable glycerin', 'en', 'carrots').id, 'legume');
});

test('catégorie allemande « Fleisch und tierische Nebenprodukte » lue comme une catégorie', () => {
  const l = lignes('Fleisch und tierische Nebenprodukte (u.a. 26% Huhn), Gemüse', 'de')[0];
  assert.equal(l.id, 'cat-viandes');
  assert.equal(l.categorie, true);
});

test('« May also contain… » et « davon … » ne sont pas des ingrédients', () => {
  assert.deepEqual(lignes('chicken, rice, may also contain nuts and milk', 'en').map((l) => l.id), ['viande', 'cereale']);
  assert.deepEqual(lignes('Fleisch, davon 4% Ente, Reis', 'de').map((l) => l.id), ['viande', 'cereale']);
});

test('nom français sans sa parenthèse, et rien si le mot lu est déjà dans ce nom', () => {
  assert.equal(ligne('chicken, rice, inulin', 'en', 'inulin').nomFr, '');
  assert.equal(ligne('chicken, rice, fructo-oligosaccharides', 'en', 'fructo-oligosaccharides').nomFr, 'fibres spéciales');
});

test('« Oils », « Öle », « aceites » seuls : la catégorie « huiles et graisses », comme « huiles » seul', () => {
  for (const [t, lang] of [['chicken, rice, oils', 'en'], ['Huhn, Reis, Öle', 'de'], ['pollo, arroz, aceites', 'es'], ['poulet, riz, huiles', 'fr']]) {
    assert.equal(lignes(t, lang)[2].id, 'cat-gras', t);
  }
  // Une huile nommée garde son nom
  assert.equal(lignes('chicken, rice, sunflower oil', 'en')[2].id, 'huile-vegetale');
});

test('renvoi « *Chunk typically 40% of product » et titre « acids (…) » : pas des ingrédients', () => {
  const t = 'meat and animal derivatives (30%, including 4% chicken in the chunk*), cereals, minerals. *Chunk typically 40% of product.';
  assert.ok(lignes(t, 'en').every((l) => l.reconnu));
  assert.deepEqual(lignes('chicken, rice, acids (citric acid, lactic acid)', 'en').map((l) => l.id), ['viande', 'cereale']);
});

test('« Various sugars » : la catégorie « sucres », notée comme « sucres » en français', () => {
  const en = analyze(produit('Cereals, Vegetable protein extracts, Glycerol, Various sugars, Meat and animal derivatives (4%), Oils and fats, Minerals', 'en'), null);
  const fr = analyze(produit('Céréales, extraits de protéines végétales, glycérol, sucres, viandes et sous-produits animaux (4 %), huiles et graisses, substances minérales', 'fr'), null);
  assert.equal(en.composition.lignes[3].id, 'cat-sucres');
  assert.equal(en.score, fr.score);
});
