// Écorce de saule : reconnue, signalée « à vérifier » pour le chat (VCA), sans effet sur le score.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const croquettesChat = (fin) => ({ name: 'Croquettes pour chat adulte', ingredientsText: `Poulet déshydraté 35 %, riz, graisse de volaille, pulpe de betterave${fin}`, analysis: { protein: 34, fat: 15, fiber: 2.5, ash: 7, moisture: 8 } });
const mina = { name: 'Mina', species: 'chat', ageMonths: 48 };

test('écorce de saule chez le chat : information sourcée, score inchangé, jamais « rien de gênant »', () => {
  const sans = analyze(croquettesChat(''), mina);
  const avec = analyze(croquettesChat(', écorce de saule'), mina);
  assert.equal(avec.score, sans.score);
  assert.ok(!avec.alerts.some((a) => a.type === 'toxique'));
  const info = avec.alerts.find((a) => a.type === 'info' && /écorce de saule/.test(a.text));
  assert.ok(info, 'information affichée');
  assert.match(info.text, /aspirine/);
  assert.match(info.source.url, /aspirin-poisoning-in-cats/);
  assert.notEqual(avec.pourAnimal.verdict, 'ok');
  const l = avec.pourAnimal.lignes.find((x) => /saule/.test(x.texte));
  assert.equal(l.titre, rules.texts.animal.substancesAVerifier); // pas « Ce qu'il doit éviter » pour une simple vérification
  assert.doesNotMatch(info.text, /;/);
});

test('écorce de saule : ingrédient reconnu, plus « inconnu »', () => {
  const r = analyze(croquettesChat(', extrait d\'écorce de saule blanc'), mina);
  const l = r.composition?.lignes?.find((x) => /saule/i.test(x.nom || ''));
  assert.ok(l, 'ligne de composition « Écorce de saule »');
  assert.match(l.quoi, /aspirine/);
});

test('produit pour chien : pas de point « à vérifier » sur le saule', () => {
  const r = analyze({ name: 'Croquettes pour chien', ingredientsText: 'Poulet 30 %, riz, écorce de saule', analysis: { protein: 26, fat: 14, fiber: 2.5, ash: 6 } });
  assert.ok(!r.alerts.some((a) => /saule/.test(a.text)));
});
