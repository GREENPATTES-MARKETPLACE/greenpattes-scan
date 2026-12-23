// Séance du 23/12, 3 h 47 : étiquettes en italien, espagnol, portugais et polonais (produits les plus scannés dans ces pays).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, detectSpecies, prepare, notPetProduct } from '../src/scoring/engine.js';
import { listeSeule } from '../src/scoring/composition.js';
import rules from '../src/scoring/rules.js';

const espece = (p) => detectSpecies(prepare(p));

test('espèce lue en portugais, italien, espagnol et polonais', () => {
  assert.equal(espece({ source: 'opff', name: 'Al. Cães Vitta Natural 15kg' }), 'chien');
  assert.equal(espece({ source: 'opff', name: 'Ração seca para cães' }), 'chien');
  assert.equal(espece({ source: 'opff', name: 'Cibo per cane' }), 'chien');
  assert.equal(espece({ source: 'opff', name: 'Crocchette', categories: 'Crocchette per cani' }), 'chien');
  assert.equal(espece({ source: 'opff', name: 'Brit', categories: 'Jedzenie dla psa' }), 'chien');
  assert.equal(espece({ source: 'opff', name: 'Purina ONE junior', categories: 'Karma dla kociąt' }), 'chat');
  assert.equal(espece({ source: 'opff', name: 'Sucha karma dla kota' }), 'chat');
});

test('mots ambigus : « cane » et « kot » ne suffisent pas seuls', () => {
  assert.equal(espece({ source: 'opff', name: 'Cane sugar treats' }), null);
  assert.equal(espece({ source: 'opff', name: 'Kot Beutel' }), null);
  // Base de tous les produits : « Cane sugar » n'est pas un produit pour animal
  const sucre = prepare({ source: 'opf', name: 'Cane sugar' });
  assert.equal(notPetProduct(sucre, detectSpecies(sucre)), true);
});

test('titre italien de la liste retiré : le premier ingrédient est la viande, pas la phrase d\'emballage', () => {
  const texte = 'Alimento umido completo per gatti adulti. con manzo. Composizione: carni e derivati (40%, di cui 4% di manzo nei bocconcini*), sottoprodotti di origine vegetale, sostanze minerali, estratti di proteine vegetali, oli e grassi, zuccheri. *Bocconcini di solito il 43% del prodotto. con agnello. Composizione: carni e derivati (40%, di cui 4% di agnello nei bocconcini*), sottoprodotti di origine vegetale, sostanze minerali, estratti di proteine vegetali, oli e grassi, zuccheri.';
  assert.match(listeSeule(texte, rules), /^carni e derivati/i);
  const r = analyze({ source: 'opff', name: 'Whiskas pranzetti', categoriesTags: ['it:cibo-per-gatti'], ingredientsText: texte, analysis: { protein: 7.5, fat: 4.6, fiber: 0.2, ash: 1.6, moisture: 84.5 } }, { name: 'Mimi', species: 'chat', sexe: 'femelle', ageMonths: 60 });
  assert.equal(r.status, 'scored');
  assert.ok(!r.missing?.includes('mainIngredient'));
  // La note de bas d'étiquette et le titre de la seconde recette ne sont pas des ingrédients inconnus
  assert.ok(r.composition.lignes.every((l) => l.reconnu), r.composition.lignes.map((l) => l.nom).join(' | '));
});

test('étiquette en plusieurs langues : un titre néerlandais au milieu ne fait rien perdre', () => {
  const texte = 'Viandes et sous-produits animaux (dont bœuf 4%), Extraits de protéines végétales, Poissons et sous-produits de poissons, Substances minérales, Sucres, Sous-produits d\'origine végétale, Levures. Additifs: arômes Samenstelling: Vlees en dierlijke bijproducten (waarvan rund 4%), Plantaardige eiwitextracten';
  assert.match(listeSeule(texte, rules), /^Viandes et sous-produits animaux/);
});

test('premier ingrédient en italien, espagnol, polonais : reconnu comme animal ou non', () => {
  const chien = (t) => analyze({ source: 'opff', name: 'Croquettes pour chien', ingredientsText: t, analysis: { protein: 26, fat: 14 } });
  for (const t of ['Carni e derivati, cereali', 'Buey, cereales', 'Wołowina (44%), tłuszcz wołowy', 'Mięso i produkty pochodzenia zwierzęcego (41%), warzywa', 'zboża, produkty pochodzenia roślinnego']) {
    assert.ok(!chien(t).missing?.includes('mainIngredient'), t);
  }
});
