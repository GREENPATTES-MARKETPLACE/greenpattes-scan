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

// Substances ajoutées non indiquées : la liste du chat contient un additif (propylène glycol), rien ne peut être affirmé
// (séance du 24/12/2026, terrine Auchan 3596710542116).
const terrine = JSON.parse(readFileSync(new URL('./fixtures/opff-3596710542116.json', import.meta.url))).product;
const croq = (ingredientsText, species) => ({ source: 'opff', code: '3000000000003', name: `Croquettes adulte pour ${species}`, brand: 'X', species, family: 'alimentation', ingredientsText, analysis: { protein: 30, fat: 12, moisture: 8 } });
const substances = (r) => r.pourAnimal.lignes.filter((l) => /doit éviter$/.test(l.titre));

test('additifs non indiqués et liste avec un additif : pas de « vérifié » pour ce qu\'il doit éviter', () => {
  const r = analyze(normalizeOff(terrine, 'opff'), { name: 'Moka', species: 'chat', ageMonths: 48 });
  const [l] = substances(r);
  assert.equal(l.etat, 'inconnu');
  assert.match(l.texte, /ne dit rien des substances ajoutées.*propylène glycol/);
  assert.notEqual(r.pourAnimal.verdict, 'ok');
  const chien = analyze(croq('Poulet 30 %, riz, graisse de poulet, pulpe de betterave', 'chien'), { name: 'Rex', species: 'chien', ageMonths: 48 });
  assert.match(substances(chien)[0].texte, /xylitol/);
});

test('additifs indiqués, ou liste sans additif : « rien de notre liste » reste vérifié', () => {
  const chat = analyze(croq('Poulet 30 %, riz, graisse de poulet, pulpe de betterave. Additifs : vitamine A 15000 UI, vitamine D3 1000 UI', 'chat'), { name: 'Moka', species: 'chat', ageMonths: 48 });
  assert.equal(substances(chat)[0].etat, 'ok');
  const lapin = analyze({ source: 'opff', code: '3000000000004', name: 'Granulés pour lapin', brand: 'X', species: 'lapin', family: 'alimentation', ingredientsText: 'Foin de luzerne 40 %, fibre de blé, son de blé', analysis: { protein: 14, fat: 3, fiber: 20, moisture: 10 } }, { name: 'Pompon', species: 'lapin', ageMonths: 24 });
  for (const l of substances(lapin)) assert.doesNotMatch(l.texte, /substances ajoutées/);
});
