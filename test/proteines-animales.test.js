// Protéines et graisses animales sans nom d'animal : 26/12/2026, méthode 2.37.
// Même logique que « protéines végétales » sans nom de plante (méthode 2.32) : l'étiquette ne dit pas de quel animal
// elles viennent, ce n'est donc pas un nom précis. « Graisse de poulet » ou « farine de saumon » restent précis.
// Variantes relevées sur de vraies fiches (Open Pet Food Facts, 26/12/2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const croq = (x) => analyze({ source: 'opff', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: `Poulet déshydraté 30 %, riz, ${x}, huile de tournesol, pulpe de betterave`, analysis: { protein: 34, fat: 14, moisture: 8 } }, null);
const ligne = (r) => r.composition.lignes[2];
const noms = (r) => r.criteria.find((c) => c.id === 'composition').notes.find((n) => n.cle === 'noms');

const vagues = ['protéines animales', 'protéines animales hydrolysées', 'hydrolysat de protéines animales', 'farines animales', 'graisses animales', 'graisse animale', 'Graisses animale',
  'animal fat', 'animal protein', 'hydrolysed animal protein', 'animal protein hydrolysate', 'Tierfett', 'tierisches Protein (hydrolysiert)', 'grassi animali', 'grasso animale',
  'proteine animali idrolizzate', 'grasas animales', 'proteínas animales', 'dierlijke vetten'];
for (const v of vagues) {
  test(`« ${v} » : nom vague, l'animal n'est pas nommé`, () => {
    const r = croq(v);
    assert.equal(ligne(r).categorie, true, JSON.stringify(ligne(r)));
    assert.equal(noms(r).titre, 'Étiquette floue');
    assert.doesNotMatch(JSON.stringify(r.strengths), /appelés par leur nom/);
  });
}

const precis = ['graisse de poulet', 'graisse de volaille', 'chicken fat', 'farine de saumon', 'protéines de volaille déshydratées', 'Geflügelfett', 'grasso di maiale', 'suif de bœuf'];
for (const p of precis) {
  test(`« ${p} » : l'animal est nommé, le nom reste précis`, () => {
    const r = croq(p);
    assert.equal(ligne(r).reconnu, true, p);
    assert.equal(ligne(r).categorie, false, p);
  });
}

test('L\'animal donné entre parenthèses compte en partie', () => {
  const avec = croq('graisses animales (volaille)');
  const sans = croq('graisses animales');
  assert.equal(ligne(avec).categorie, true);
  assert.ok(avec.criteria.find((c) => c.id === 'composition').points > sans.criteria.find((c) => c.id === 'composition').points);
});

test('Même traitement en français, anglais, allemand et italien', () => {
  const pts = (x) => croq(x).criteria.find((c) => c.id === 'composition').points;
  const fr = pts('graisses animales');
  for (const x of ['animal fat', 'Tierfett', 'grassi animali']) assert.equal(pts(x), fr, x);
});

test('Texte simple, sans allégation, avec sa source', () => {
  const l = ligne(croq('protéines animales'));
  assert.equal(l.nom, 'Protéines animales');
  assert.match(l.quoi, /ne dit pas de quel animal/);
  assert.doesNotMatch(`${l.quoi} ${l.role}`, /bon pour|favorise|soutient|renforce|;/i);
  assert.ok(l.source);
});

test('Un produit pour chien avec « protéines animales » reste signalé à vérifier pour une allergie au poulet', () => {
  const p = { source: 'opff', name: 'Croquettes', brand: 'X', species: 'chien', family: 'alimentation', ingredientsText: 'Riz, protéines animales, graisses animales, pulpe de betterave', analysis: { protein: 24, fat: 12, moisture: 8 } };
  const r = analyze(p, { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['volaille'] });
  assert.match(JSON.stringify(r), /vérifier|verif/i);
});

test('Historique de la méthode : 2.37 décrite une fois', () => {
  assert.equal(changelog.filter((h) => h.version === '2.37-provisoire').length, 1);
  assert.ok(changelog.some((h) => h.version === rules.version), 'la version en cours est décrite');
});
