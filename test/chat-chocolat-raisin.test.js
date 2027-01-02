// Chat : chocolat signalé, raisin en point de vigilance (26/12/2026, méthode 2.36).
// Source : Merck Veterinary Manual (Hayes, 2024). Chocolat : « many species are susceptible », sans dose pour le chat.
// Raisin : chez le chat, « anecdotal reports » seulement, « no published case reports ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const mimi = { name: 'Mimi', species: 'chat', ageMonths: 48, allergies: [] };
const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const fiche = (texte, cat = 'en:cat-treats') => ({ code: '1', name: 'Test', categoriesTags: [cat], ingredientsText: texte });
const tout = (r) => JSON.stringify(r);

test('Chocolat pour le chat : alerte sourcée, note limitée à 49 et non à 10', () => {
  const r = analyze(fiche('Poulet 60 %, riz, cacao maigre en poudre'), mimi);
  assert.match(tout(r), /beaucoup d'espèces y sont sensibles/);
  assert.match(tout(r), /Merck Veterinary Manual/);
  assert.ok(r.score === null || r.score <= rules.caps.doseInconnue, String(r.score));
});

test('Chocolat en allemand et en anglais : reconnu pour le chat', () => {
  for (const t of ['Huhn, Reis, Kakao', 'chicken, rice, chocolate']) assert.match(tout(analyze(fiche(t), mimi)), /beaucoup d'espèces/, t);
});

test('Beurre de cacao : pas d\'alerte pour le chat', () => {
  assert.doesNotMatch(tout(analyze(fiche('Poulet, riz, beurre de cacao'), mimi)), /beaucoup d'espèces/);
});

test('Chien : toujours la règle d\'origine (EFSA, plafond 10)', () => {
  const r = analyze(fiche('Poulet 60 %, riz, chocolat', 'en:dog-treats'), rex);
  assert.match(tout(r), /EFSA \(2008\)/);
  assert.ok(r.score === null || r.score <= rules.caps.toxic);
});

test('Raisin pour le chat : point de vigilance sans effet sur le score', () => {
  const avec = analyze(fiche('Poulet 60 %, riz, raisins secs'), mimi);
  const sans = analyze(fiche('Poulet 60 %, riz'), mimi);
  assert.match(tout(avec), /cas rapportés sans publication/);
  assert.doesNotMatch(tout(avec), /signalé comme toxique pour le chat/);
  assert.equal(avec.score, analyze(fiche('Poulet 60 %, riz, raisins secs'), null).score);
  assert.ok(sans);
});

test('Extrait ou pépins de raisin : pas de point de vigilance pour le chat', () => {
  for (const t of ['Poulet, riz, extrait de raisin', 'Poulet, riz, pépins de raisin', 'chicken, rice, grape seed']) {
    assert.doesNotMatch(tout(analyze(fiche(t), mimi)), /cas rapportés sans publication/, t);
  }
});

test('Méthode 2.36 dans l\'historique, une seule fois, et version à jour', () => {
  assert.equal(changelog.filter((h) => h.version === '2.36-provisoire').length, 1);
  assert.ok(rules.version >= '2.36-provisoire');
});

test('Carte « points de vigilance » : n\'écrit pas « toxique pour le chat » pour le cacao', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const v = pointsFiche(analyze(fiche('Poulet 60 %, riz, cacao'), mimi)).vigilances.find((x) => /cacao/i.test(x.titre));
  assert.ok(v);
  assert.doesNotMatch(v.court, /toxique pour le chat/);
  assert.match(v.court, /dose inconnue/);
});
