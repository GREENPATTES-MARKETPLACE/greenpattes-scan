// Corrections de la relecture indépendante du 18/12 (matin)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, ingredientsIllisibles } from '../src/scoring/engine.js';

const minou = { name: 'Minou', species: 'chat', ageMonths: 36, allergies: ['poulet'] };
const base = { code: '4000000000000', categoriesTags: ['en:cat-food'], categories: 'Aliments pour chat', additivesTags: [] };

test('allergène écrit en allemand, néerlandais ou italien reconnu', () => {
  for (const ing of ['30 % Rind (Lunge, Herz), 29 % Huhn (Leber, Magen), Calciumcarbonat', 'Kip 40 %, rijst, mineralen', 'Carne di manzo 30 %, pollo 25 %, minerali']) {
    const r = analyze({ ...base, name: 'Adult Multi', ingredientsText: ing, analysis: { protein: 11, fat: 6, fiber: 0.5, ash: 2, moisture: 79 } }, minou);
    assert.ok(r.compatibility.some((c) => c.type === 'alerte' && /poulet/.test(c.text)), ing);
  }
});

test('viande nommée en allemand : premier ingrédient adapté au chat', () => {
  const r = analyze({ ...base, name: 'Adult Multi', ingredientsText: '30 % Rind (Lunge, Herz), 29 % Huhn (Leber, Magen), Calciumcarbonat', analysis: { protein: 11.5, fat: 6.5, fiber: 0.5, ash: 1.8, moisture: 79 } }, null);
  const compo = r.criteria.find((c) => /Composition/.test(c.label));
  assert.ok(!compo.notes.some((n) => /Premier ingrédient peu adapté/.test(n.text)));
});

test('texte court à casse mêlée (« éQuilibre BIO ainstinct ») : liste illisible, pas de score', () => {
  assert.equal(ingredientsIllisibles({ ingredientsText: 'éQuilibre BIO ainstinct' }), true);
  assert.equal(ingredientsIllisibles({ ingredientsText: 'Trachées de bœuf' }), false);
  assert.equal(ingredientsIllisibles({ ingredientsText: '100 % poumon de bœuf' }), false);
  const r = analyze({ ...base, name: 'Pâtée à la volaille pour chat', ingredientsText: 'éQuilibre BIO ainstinct', analysis: { protein: 10, fat: 5, fiber: 5 } }, minou);
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('unreadable'));
});

test('boîte « Tin » sans humidité déclarée : humidité d\'un aliment humide retenue', () => {
  const r = analyze({ ...base, name: 'Whiskas Lamb Tin', ingredientsText: 'Viandes et sous-produits animaux (57 %, dont agneau 4 %), céréales, substances minérales', analysis: { protein: 10, fat: 4 } }, null);
  const nut = r.criteria.find((c) => /nutritionnelle/.test(c.label));
  assert.ok(nut.notes.some((n) => /78 % retenus par défaut/.test(n.text)));
  assert.ok(nut.points > 25);
});

test('classements : alerte de compatibilité avec l\'animal actif, rang et score inchangés', async () => {
  const m = new Map();
  globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i], get length() { return m.size; } };
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [] }), { status: 200 });
    return new Response(JSON.stringify({ products: [{
      code: '3000000000048', lang: 'fr', product_name_fr: 'Croquettes au poulet pour chien', brands: 'Exemple', categories_tags: ['en:dog-food', 'en:dry-dog-food'],
      ingredients_text_fr: 'Poulet déshydraté 30 %, riz, maïs, graisse de poulet, minéraux', nutriments: { proteins_100g: 26, fat_100g: 14, 'crude-fibre_100g': 2.5, 'crude-ash_100g': 7, moisture_100g: 9 },
    }] }), { status: 200 });
  };
  const { classement } = await import('../src/data/recherche.js');
  const sans = await classement('chien-alimentation');
  const avec = await classement('chien-alimentation', { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['poulet'] });
  assert.equal(sans.length, 1);
  assert.equal(avec[0].score, sans[0].score);
  assert.equal(avec[0].attention, true);
  assert.equal(sans[0].gp, undefined);
  delete globalThis.localStorage;
});

test('trachées de bœuf rangées dans les friandises, pas dans les aliments', () => {
  const r = analyze({ code: '1', categoriesTags: ['en:dog-food'], categories: '', additivesTags: [], name: 'Trachées de boeuf', ingredientsText: 'Trachée de bœuf 100 %', analysis: { protein: 60, fat: 10 } }, null);
  assert.equal(r.family, 'friandises');
});

test('poids maximal plausible défini pour chaque espèce qui a un champ Poids', async () => {
  const { default: rules } = await import('../src/scoring/rules.js');
  for (const [esp, E] of Object.entries(rules.profil.especes)) {
    if (E.gabarit.includes('poids')) assert.ok(rules.profil.poidsMaxKg[esp] > 0, esp);
  }
});

test('espèce reconnue dans un nom allemand, néerlandais, italien ou espagnol', () => {
  for (const [nom, esp] of [['Trockenfutter 1+ Huhn für Katzen', 'chat'], ['Katzenfutter Rind', 'chat'], ['Crocchette per gatti', 'chat'], ['Hundefutter Lamm', 'chien'], ['Pienso para perros', 'chien']]) {
    const r = analyze({ code: '1', categoriesTags: [], categories: '', additivesTags: [], name: nom, ingredientsText: 'Viande 40 %, riz', analysis: { protein: 30, fat: 12 } }, null);
    assert.equal(r.species, esp, nom);
  }
});
