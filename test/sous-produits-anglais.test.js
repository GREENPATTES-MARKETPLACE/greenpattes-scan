// Séance du 29/12, 15 h 47 : « chicken by-product meal », « poultry by-products », « meat by-products » étaient lus comme de la viande
// (nom précis). On sait de quel animal ils viennent, mais pas quels morceaux : ils comptent comme un nom flou (méthode 2.64-provisoire).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const lire = (ingredientsText, ingredientsLang = 'en') => analyze({
  code: '0000000000000', name: 'Dry dog food', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 24, fat: 12, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
}, { species: 'chien', name: 'Rex' });
const lignes = (t, l) => lire(t, l).composition.lignes;

test('sous-produits d\'un animal nommé : nom flou, mot de l\'étiquette gardé', () => {
  const [l] = lignes('Chicken by-product meal, corn, rice, chicken fat');
  assert.equal(l.id, 'sous-produits');
  assert.equal(l.categorie, true);
  assert.equal(l.nom, 'Chicken by-product meal');
  assert.equal(l.nomFr, 'sous-produits animaux');
  assert.equal(lignes('poultry by-products, rice')[0].id, 'sous-produits');
  assert.equal(lignes('Chicken and poultry co-products (Chicken 35%), wheat')[0].id, 'sous-produits');
  // Liste française : pas de nom français ajouté
  const fr = lignes('farine de sous-produits de poulet, maïs', 'fr')[0];
  assert.equal(fr.id, 'sous-produits');
  assert.equal(fr.nomFr, '');
});

test('sous-produits sans animal nommé : catégorie « viandes et sous-produits animaux »', () => {
  for (const t of ['Meat by-products, water', 'Dried Meat By-Products, rice', 'Meat by-product & Meat (including Poultry), cereals', 'Meats & Meat Co-products, rice']) {
    assert.equal(lignes(t)[0].id, 'cat-viandes', t);
  }
  assert.equal(lignes('fish by-products, rice')[0].id, 'cat-poissons');
});

test('la viande nommée reste de la viande, « by-products » seul reste inconnu', () => {
  assert.equal(lignes('chicken, rice')[0].id, 'viande');
  assert.equal(lignes('salmon, by-products, rice')[1].reconnu, false);
});

test('un sous-produit en premier ingrédient donne une note plus basse que la viande nommée', () => {
  // Liste réelle d'une croquette pour chiot (Open Pet Food Facts, 0030111493255) : 92/100 avant, quand le sous-produit était lu comme du poulet
  const suite = 'brewers rice, chicken fat, wheat gluten, corn, dried plain beet pulp, natural flavors, corn gluten meal, monocalcium phosphate, pea fiber, vegetable oil, calcium carbonate, potassium chloride, fish oil, taurine, salt, choline chloride, DL-methionine, vitamins, trace minerals, rosemary extract, preserved with mixed tocopherols and citric acid';
  const p = (premier) => analyze({ code: '0', name: 'Puppy Food', brand: 'M', categories: 'dry dog food', species: 'chien', family: 'alimentation',
    ingredientsText: `${premier}, ${suite}`, ingredientsLang: 'en', analysis: { protein: 29, fat: 18, fibre: 3.9, moisture: 10.5 }, source: 'opff' }, null);
  const a = p('Chicken meal'); const b = p('Chicken by-product meal');
  assert.ok(a.score > b.score, `${a.score} > ${b.score}`);
  assert.ok(b.composition.categories.length >= 1);
});

test('lucerne et capsicum reconnus', () => {
  assert.equal(lignes('chicken, lucerne')[1].id, 'foin');
  assert.equal(lignes('chicken, capsicum')[1].id, 'legume');
});

test('la méthode est passée en 2.64 avec son entrée dans l\'historique', () => {
  assert.equal(rules.version, '2.64-provisoire');
  assert.ok(rules.changelog.some((c) => c.version === '2.64-provisoire'));
});

test('graisse ou huile de volaille : graisse animale, pas de la viande', () => {
  for (const t of ['poultry fat', 'Poultry Oil', 'poultry tallow', 'beef tallow', 'duck fat', 'turkey fat', 'huile de volaille']) {
    assert.equal(lignes(`rice, ${t}`)[1].id, 'graisse-animale', t);
  }
  assert.equal(lignes('rice, chicken')[1].id, 'viande');
});

test('« Colour (non-artificial) » : un colorant, pas un ingrédient inconnu', () => {
  const r = lire('Meat (Poultry and Lamb); Plant Protein; Thickeners; Poultry Oil; Colour (non-artificial); Yeast');
  assert.ok(!r.composition.lignes.some((l) => /colour/i.test(l.nom)));
  assert.ok(r.composition.additifsAffiches.some((a) => a.nom === 'Colorants'));
});
