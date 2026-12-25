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
  assert.match(l.texte, /ne dit pas quelles substances ont été ajoutées.*propylène glycol/);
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

// Texte « ingrédients » qui ne contient que les constituants analytiques et les additifs : la liste manque.
// L'analyse pour l'animal ne doit pas dire à la fois « la liste manque » et « une partie n'a pas pu être lue »
// (séance du 24/12/2026, Sheba Délices du jour 4770608247027).
const sheba = JSON.parse(readFileSync(new URL('./fixtures/opff-4770608247027.json', import.meta.url))).product;

test('texte sans liste d\'ingrédients (analyse seule) : une seule ligne « la liste manque », pas de « partie illisible »', () => {
  const avec = analyze(normalizeOff(sheba, 'opff'), { name: 'Moka', species: 'chat', ageMonths: 48, allergies: ['poulet'] });
  assert.ok(avec.missing.includes('ingredients'));
  const t = textes(avec);
  assert.doesNotMatch(t, /Une partie des ingrédients/, t);
  assert.equal(avec.pourAnimal.lignes.filter((l) => /manque/.test(l.texte)).length, 1, t);
  assert.match(t, /La liste des ingrédients manque : impossible de savoir s'il contient du poulet/, t);
  assert.notEqual(avec.pourAnimal.verdict, 'ok');
  const sans = analyze(normalizeOff(sheba, 'opff'), { name: 'Moka', species: 'chat', ageMonths: 48 });
  const [l] = substances(sans);
  assert.equal(l.etat, 'inconnu');
  assert.match(l.texte, /La liste des ingrédients manque : impossible à vérifier/);
});

test('onglet Composition : « 40 kcal » n\'est pas montré comme un ingrédient quand la liste manque, les ajouts restent', async () => {
  const { compositionHtml } = await import('../src/ecrans/fiche-blocs.js');
  const r = analyze(normalizeOff(sheba, 'opff'), { name: 'Moka', species: 'chat', ageMonths: 48 });
  const html = compositionHtml(r);
  assert.doesNotMatch(html, /40 kcal/);
  assert.match(html, /La liste des ingrédients manque\. La fiche indique seulement ce qui a été ajouté à la recette\./);
  assert.match(html, /Ce qui a été ajouté à la recette/);
});

// Recette à 100 % d'un seul ingrédient : rien d'autre n'a pu être ajouté, « ce qu'il doit éviter » reste vérifié
// (séance du 24/12/2026, friandises 4062911020207 « 100% de blanc de poulet » et 4011905427553 « 100% crevettes lyophilisées »).
test('un seul ingrédient à 100 % : pas de renvoi à l\'emballage pour les substances ajoutées', () => {
  const friandise = (ingredientsText) => ({ source: 'opff', code: '3000000000005', name: 'Friandises pour chat', brand: 'X', species: 'chat', family: 'friandises', categoriesTags: ['en:cat-treats'], ingredientsText });
  const seul = analyze(friandise('100% crevettes lyophilisées'), { name: 'Moka', species: 'chat', ageMonths: 48 });
  assert.equal(substances(seul)[0].etat, 'ok', textes(seul));
  // Deux ingrédients, ou un seul sans pourcentage : la fiche peut cacher des substances ajoutées
  for (const t of ['Crevettes lyophilisées', 'Crevettes lyophilisées 90 %, farine de riz']) {
    const r = analyze(friandise(t), { name: 'Moka', species: 'chat', ageMonths: 48 });
    assert.equal(substances(r)[0].etat, 'inconnu', textes(r));
  }
});

test('onglet Composition : un seul ingrédient à 100 % n\'affiche plus « Substances ajoutées non indiquées »', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const seul = analyze({ source: 'opff', code: '3000000000006', name: 'Friandises pour chat', brand: 'X', species: 'chat', family: 'friandises', categoriesTags: ['en:cat-treats'], ingredientsText: '100% de blanc de poulet' }, { name: 'Moka', species: 'chat', ageMonths: 48 });
  const tout = JSON.stringify(pointsFiche(seul));
  assert.doesNotMatch(tout, /Substances ajoutées non indiquées/);
  assert.match(tout, /Un seul ingrédient, à 100 %/);
  const deux = analyze({ source: 'opff', code: '3000000000007', name: 'Friandises pour chat', brand: 'X', species: 'chat', family: 'friandises', categoriesTags: ['en:cat-treats'], ingredientsText: 'Blanc de poulet 90 %, farine de riz' }, { name: 'Moka', species: 'chat', ageMonths: 48 });
  assert.match(JSON.stringify(pointsFiche(deux)), /Substances ajoutées non indiquées/);
});
