// Séance du 29/12, 9 h 47 : « colorant : caramel », « Colour (Caramel) », « caramel color » étaient lus comme du sucre ajouté
// (« Contient du sucre ajouté : caramel. », point retiré à la note). Le caramel cité comme colorant est un additif colorant
// autorisé (règlement (CE) n° 1831/2003), pas un sucre ajouté à la recette. Le caramel seul reste un sucre : on ne devine pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText) => ({
  code: '0000000000000', name: 'Pâtée chien', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, analysis: { protein: 10, fat: 5, fibre: 1, ash: 2, moisture: 80 }, source: 'opff',
});
const lire = (t, profil = { species: 'chien', name: 'Rex' }) => analyze(produit(t), profil);
const notes = (r) => JSON.stringify(r);

test('caramel cité comme colorant : un additif colorant, pas un sucre ajouté', () => {
  for (const t of [
    'Viandes et sous-produits animaux (dont poulet 4 %), céréales, substances minérales, colorant : caramel',
    'Meat and animal derivatives (4% chicken), cereals, minerals, Colour (Caramel)',
    'Meat and animal derivatives (4% chicken), cereals, minerals, Natural Colour (Caramel)',
    'chicken, rice, minerals, caramel color',
    'pollo, arroz, minerales, colorante caramelo',
    'pollo, arroz, minerales, colorantes naturales (caramelo, carmín)',
    'Viandes et sous-produits animaux, céréales, substances minérales. Additifs : colorant : caramel E150a',
  ]) {
    const r = lire(t);
    assert.ok(!notes(r).includes('Contient du sucre ajouté'), t);
    assert.ok(notes(r).includes('Pas de sucre ajouté'), t);
    assert.ok(r.composition.lignes.every((l) => l.id !== 'sucre' && l.reconnu), t);
    assert.ok(r.composition.additifs.some((a) => a.id === 'colorants-nommes'), t);
  }
});

test('le caramel seul, ou caramélisé, reste un sucre', () => {
  for (const t of ['poulet, riz, caramel', 'chicken, rice, caramelised sugar']) {
    assert.ok(notes(lire(t)).includes('Contient du sucre ajouté'), t);
  }
  // Un vrai sucre à côté d'un caramel colorant reste signalé
  assert.ok(notes(lire('chicken, rice, caramel colour, sugar')).includes('Contient du sucre ajouté : sucre.'));
});

test('chien diabétique : le caramel colorant n\'est pas cité comme sucre ajouté', () => {
  const profil = { species: 'chien', name: 'Rex', sante: ['diabete'] };
  assert.ok(notes(lire('poulet, riz, caramel', profil)).includes('est diabétique'));
  assert.ok(!notes(lire('poulet, riz, colorant : caramel', profil)).includes('est diabétique'));
});
