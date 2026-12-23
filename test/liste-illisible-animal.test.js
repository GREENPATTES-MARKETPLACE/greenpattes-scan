// Liste des ingrédients présente mais illisible : l'analyse pour l'animal ne doit pas dire qu'elle « manque »
// (séance du 24/12/2026, Royal Canin Kitten 3182550702423, consigne de Chloé du 21/12 : ne rien affirmer sans être sûr).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze } from '../src/scoring/engine.js';
import { normalizeOff } from '../src/data/normalize.js';

// Fiche réelle enregistrée (données (c) contributeurs Open Pet Food Facts, licence ODbL)
const fiche = JSON.parse(readFileSync(new URL('./fixtures/opff-3182550702423.json', import.meta.url))).product;
const textes = (r) => r.pourAnimal.lignes.map((l) => l.texte).join(' | ');

test('liste illisible : « n\'a pas pu être lue », jamais « manque »', () => {
  for (const profil of [
    { name: 'Moka', species: 'chat', ageMonths: 6, allergies: ['poulet'] },
    { name: 'Moka', species: 'chat', ageMonths: 6 },
    { name: 'Mina', species: 'chat', sexe: 'femelle', ageMonths: 36, allergies: ['poulet', 'boeuf'] },
  ]) {
    const r = analyze(normalizeOff(fiche, 'opff'), profil);
    assert.ok(r.missing.includes('unreadable'));
    const t = textes(r);
    assert.match(t, /La liste des ingrédients n'a pas pu être lue/, t);
    assert.doesNotMatch(t, /manque/, t);
  }
});

test('liste vraiment absente : « manque » reste écrit', () => {
  const r = analyze({ source: 'opff', code: '3000000000002', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation', analysis: { protein: 30, fat: 12, moisture: 8 } }, { name: 'Moka', species: 'chat', ageMonths: 48, allergies: ['poulet'] });
  const t = textes(r);
  assert.match(t, /La liste des ingrédients manque/, t);
  assert.doesNotMatch(t, /n'a pas pu être lue/, t);
});
