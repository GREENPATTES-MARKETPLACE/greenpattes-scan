// Séance du 30/12, 21 h 47 : un ingrédient qui contient une substance signalée pour l'espèce (ail, oignon, raisin…)
// était présenté dans « Ce qu'il y a dedans » comme un ingrédient ordinaire (« Ail en poudre — Apporte des fibres »).
// La ligne est maintenant marquée et renvoie à l'alerte, sans la fonction habituelle de l'ingrédient.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { compositionHtml } from '../src/ecrans/fiche-blocs.js';

const produit = (ingredientsText, species = 'chien', ingredientsLang = 'fr') => ({
  code: '0000000000001', name: 'Croquettes', brand: 'Marque', categories: species === 'chien' ? 'dog food' : 'cat food', species, family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 28, fat: 14, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});
const signalees = (r) => r.composition.lignes.filter((l) => l.signale).map((l) => l.nom);

test('ail et oignon marqués, en français, en anglais et en italien', () => {
  assert.deepEqual(signalees(analyze(produit('poulet, riz, ail en poudre, oignon'), null)), ['ail en poudre', 'oignon']);
  assert.deepEqual(signalees(analyze(produit('chicken, rice, garlic powder', 'chien', 'en'), null)), ['garlic powder']);
  assert.deepEqual(signalees(analyze(produit('pollo, riso, aglio', 'chien', 'it'), null)), ['aglio']);
  assert.deepEqual(signalees(analyze(produit('poulet, riz, raisins secs'), null)), ['raisins secs']);
});

test('rien de marqué sans substance signalée, ni pour « sans ail »', () => {
  assert.deepEqual(signalees(analyze(produit('poulet, riz, carottes'), null)), []);
  assert.deepEqual(signalees(analyze(produit('poulet, riz, sans ail'), null)), []);
});

test('la fiche affiche la ligne en rouge, avec l\'alerte et sans « À quoi ça sert ? »', () => {
  const r = analyze(produit('poulet, riz, ail en poudre'), null);
  const html = compositionHtml(r);
  const ligne = html.split('<li>').find((x) => x.includes('Ail en poudre'));
  assert.match(ligne, /ing-signale/);
  assert.match(ligne, /Substance signalée pour le chien/);
  assert.match(ligne, /Pourquoi c'est signalé/);
  assert.doesNotMatch(ligne, /À quoi ça sert/);
  assert.doesNotMatch(ligne, /Apporte des fibres/);
  // Les autres lignes ne changent pas
  assert.match(html.split('<li>').find((x) => x.includes('Riz')), /À quoi ça sert/);
});

test('ingrédient non reconnu mais signalé : l\'alerte au lieu de « Nous préférons ne rien en dire »', () => {
  const html = compositionHtml(analyze(produit('chicken, rice, garlic powder', 'chien', 'en'), null));
  const ligne = html.split('<li>').find((x) => x.includes('Garlic powder'));
  assert.match(ligne, /Substance signalée pour le chien/);
  assert.doesNotMatch(ligne, /ne rien en dire/);
});

test('la lecture partagée n\'est pas modifiée (analyse pour une autre espèce)', () => {
  const p = produit('poulet, riz, raisins secs');
  const r = analyze(p, null);
  assert.ok(r.composition.lignes.some((l) => l.signale));
  assert.ok(!(p._lecture?.lignes || []).some((l) => l.signale));
});
