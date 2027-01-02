// Ciboulette et échalote lues comme l'ail et l'oignon (26/12/2026, méthode 2.35).
// Source : Salgado et al. (2011), qui nomment oignon, ail, poireau et ciboulette, et rangent l'échalote dans le même genre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const mimi = { name: 'Mimi', species: 'chat', ageMonths: 48, allergies: [] };
const lapin = { name: 'Pompon', species: 'lapin', ageMonths: 24, allergies: [] };
const fiche = (texte, cat = 'en:dog-treats') => ({ code: '1', name: 'Test', categoriesTags: [cat], ingredientsText: texte });
const alertes = (r) => (r.alerts || []).map((a) => a.text || a).join(' ');

test('« ciboulette » et « échalote » : alerte et plafond pour le chien', () => {
  const r = analyze(fiche('Poulet 60 %, riz, ciboulette, échalote'), rex);
  assert.match(alertes(r), /plante proche \(lu sur l'étiquette : ciboulette, échalote\)/);
  assert.ok(r.score <= rules.caps.toxic);
});

test('« Schnittlauch » (allemand) : alerte pour le chat, plus de 74/100', () => {
  const r = analyze(fiche('Huhn, Reis, Schnittlauch', 'en:cat-treats'), mimi);
  assert.match(alertes(r), /schnittlauch/i);
  assert.match(alertes(r), /Salgado/);
  assert.ok(r.score <= rules.caps.toxic);
});

test('Autres langues : chives, shallots, erba cipollina, cebollino, bieslook', () => {
  for (const t of ['chicken, rice, chives', 'beef, shallots', 'pollo, riso, erba cipollina', 'pollo, arroz, cebollino', 'kip, rijst, bieslook', 'Rind, Schalotten']) {
    assert.match(alertes(analyze(fiche(t), rex)), /plante proche/, t);
  }
});

test('Pas d\'alerte pour une espèce que la source ne vise pas', () => {
  assert.doesNotMatch(alertes(analyze(fiche('foin, ciboulette', 'en:rabbit-food'), lapin)), /plante proche/);
});

test('La ciboulette est un ingrédient reconnu (plus « non reconnu »)', () => {
  const r = analyze(fiche('Poulet 60 %, riz, ciboulette'), null);
  assert.doesNotMatch(JSON.stringify(r), /ciboulette[^}]*non reconnu/i);
});

test('Méthode 2.35 dans l\'historique, une seule fois, et version à jour', () => {
  assert.equal(changelog.filter((h) => h.version === '2.35-provisoire').length, 1);
  assert.ok(rules.version >= '2.35-provisoire');
});
