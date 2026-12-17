import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import rules, { sources } from '../src/scoring/rules.js';
import { analyze } from '../src/scoring/engine.js';

// Contrôle juridique (docs/cadre-juridique.md) : base factuelle, mentions, pas de note environnementale

/** Toutes les clés de source citées dans rules.js (champs « source », « *Source », « source.* »). */
function clesSources(o, out = new Set(), cle = '') {
  if (typeof o === 'string') { if (/source/i.test(cle)) out.add(o); return out; }
  if (Array.isArray(o)) { o.forEach((x) => clesSources(x, out, cle)); return out; }
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) clesSources(v, out, /source/i.test(cle) ? cle : k);
  return out;
}

test('chaque source citée par une règle existe, avec un titre et une adresse publique', () => {
  const cles = clesSources(rules);
  assert.ok(cles.size > 20);
  for (const k of cles) {
    assert.ok(sources[k], `source inconnue : ${k}`);
    // « methode » : repères indicatifs de la méthode, jamais utilisés pour baisser une note (vérifié plus bas)
    assert.ok(sources[k].titre && (k === 'methode' || /^https:\/\//.test(sources[k].url)), `source incomplète : ${k}`);
  }
});

test('sur des produits variés, chaque point qui baisse la note et chaque alerte cite sa source', () => {
  const produits = [
    { name: 'Croquettes chat', categoriesTags: ['en:cat-food'], ingredientsText: 'Céréales, viandes et sous-produits animaux, sucres, E320, oignon', analysis: { protein: 20, fat: 6 } },
    { name: 'Friandises chien', categoriesTags: ['en:dog-treats'], ingredientsText: 'Farine de blé, sucre, sel, chocolat, xylitol', analysis: { fat: 30 } },
    { name: 'Shampooing chien', categoriesTags: ['en:pet-shampoos'], ingredientsText: 'Aqua, parfum, huile essentielle d\'arbre à thé, sodium laureth sulfate, méthylisothiazolinone' },
    { name: 'Litière agglomérante parfumée pour lapin', categoriesTags: ['en:pet-litter'], materials: 'bentonite' },
    { name: 'Jouet chien en vinyle avec grelot', categoriesTags: ['en:dog-toys'], materials: 'PVC' },
    { name: 'Granulés pour poissons rouges', categoriesTags: ['en:fish-food'], ingredientsText: 'Poissons et sous-produits de poissons, céréales', analysis: { protein: 10, fat: 30 } },
    { name: 'Aliment pour tortue', categoriesTags: ['en:reptile-food'], ingredientsText: 'Gammares 50 %, crevettes', analysis: { protein: 70, fat: 1 } },
    { name: 'Mélange de graines pour perroquet', categoriesTags: ['en:bird-food'], ingredientsText: 'Graines de tournesol, arachide, maïs', analysis: { protein: 14, fat: 20 } },
  ];
  for (const p of produits) {
    const r = analyze(p, { name: 'Test', species: 'chat', ageMonths: 24, allergies: ['poulet'] });
    for (const n of (r.weaknesses || [])) assert.ok(n.source?.url, `${p.name} : « ${n.text} » sans source`);
    for (const a of r.alerts.filter((x) => ['toxique', 'interdit'].includes(x.type))) assert.ok(a.source?.url, `${p.name} : alerte sans source`);
    assert.match(r.mentions.methode, /Méthode publique et sourcée, version .+ — Ne remplace pas l'avis d'un vétérinaire/);
    assert.match(r.mentions.odbl, /contributeurs Open Pet Food Facts \/ Open Products Facts, licence ODbL/);
    // Informations environnementales : des faits seulement, jamais une note ni une lettre A à E
    for (const f of r.environment) assert.ok(!/\b[A-E]\b\s*$|note|score/i.test(f), f);
  }
});

test('aucune note environnementale dans le code de l\'appli', () => {
  const lire = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? lire(`${d}/${e.name}`) : /\.js$/.test(e.name) ? [`${d}/${e.name}`] : []));
  for (const f of lire('src')) {
    const t = readFileSync(f, 'utf8');
    assert.ok(!/(score|note) (environnemental|planète|carbone)/i.test(t), f);
  }
});
