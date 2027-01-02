// Notes de bas de liste et arguments de marque : 26/12/2026, méthode 2.39.
// Relevé sur 1 141 fiches réelles (Open Pet Food Facts, France surtout) : « * Ingrédients issus de l'agriculture biologique »,
// « 1° Contenu total dans le produit : 1,6 % de bœuf », « Composition type : 80 % de croquettes en forme de cube »,
// « Action cliniquement prouvée », « recommandée par les vétérinaires » étaient lus comme des ingrédients.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const lignes = (texte) => analyze({ source: 'opff', name: 'Pâtée', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: texte, analysis: { protein: 10, fat: 5, moisture: 80 } }, null).composition.lignes;
const ids = (texte) => lignes(texte).map((l) => l.id);

test('Renvoi bio en bas de liste : pas un ingrédient (six langues)', () => {
  for (const note of ["* Ingrédients issus de l'agriculture biologique.", '*issus de l’agriculture biologique', '* Organic ingredients', '* aus kontrolliert biologischem Anbau', '* da agricoltura biologica', '* de agricultura ecológica', '* van biologische oorsprong']) {
    const l = lignes(`Viandes et sous-produits animaux* (dont volaille* 18,7%), carottes*, substances minérales. ${note}`);
    assert.deepEqual(l.map((x) => x.id), ['cat-viandes', 'legume', 'cat-mineraux'], note);
  }
});

test('Un ingrédient bio nommé reste un ingrédient', () => {
  assert.deepEqual(ids('poulet issu de l\'agriculture biologique, riz'), ['viande', 'cereale']);
});

test('Répartition du paquet (Friskies) : rien n\'est ajouté à la liste', () => {
  const texte = 'Céréales, Viandes et sous-produits animaux (20%, dont boeuf 2% et poulet 2% dans les croquettes en forme de cube 1°), Substances minérales, Légumes (0,6% de légumes séchés, équivalent à 4% de légumes réhydratés dans les croquettes rondes 2°) \n1° Contenu total dans le produit: 1,6% de bœuf et 1,6% de poulet.\n2° Contenu total dans le produit: 0,6% de légumes réhydratés.\nComposition type: 80% de croquettes en forme de cube; 20% de croquettes rondes.';
  const l = lignes(texte);
  assert.deepEqual(l.map((x) => x.id), ['cat-cereales', 'cat-viandes', 'cat-mineraux', 'cat-legumes']);
  assert.ok(l.every((x) => x.reconnu));
});

test('Argument de la marque : jamais repris comme ingrédient', () => {
  const l = lignes('Action cliniquement prouvée, recommandée par les vétérinaires, à l\'intérieur comme à l\'extérieur, poulet, riz');
  assert.deepEqual(l.map((x) => x.id), ['viande', 'cereale']);
  assert.ok(!l.some((x) => /cliniquement|v[ée]t[ée]rinaire/i.test(x.nom)));
});

test('« Sous-produits d\'origine végétale » mal lu par la photo : la famille légale (nom vague)', () => {
  for (const t of ["Sous-produits d'ange végétale", 'sous - végétale']) {
    const l = lignes(`${t}, poulet`)[0];
    assert.equal(l.id, 'cat-sousveg', t);
    assert.equal(l.categorie, true);
  }
});

test('« Latte e derivati », « leche y productos lácteos » : la famille du lait', () => {
  assert.equal(ids('latte e derivati, riso')[0], 'cat-lait');
  assert.equal(ids('leche y productos lácteos, arroz')[0], 'cat-lait');
});

test('Méthode 2.39 dans l\'historique, une seule fois', () => {
  assert.equal(changelog.filter((h) => h.version === '2.39-provisoire').length, 1);
});
