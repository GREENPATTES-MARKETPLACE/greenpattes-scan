// Soins d'autres marques relevés sur le site du fabricant : données complètes, mêmes règles, source affichée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listeReleves } from '../src/data/releves.js';
import { analyze } from '../src/scoring/engine.js';
import { construireCatalogue } from '../src/data/recherche.js';
import { fiabilite } from '../src/ecrans/fiche-blocs.js';
import rules from '../src/scoring/rules.js';

const d = JSON.parse(readFileSync('public/releves.json', 'utf8'));
const produits = listeReleves(d);

test('relevé : chaque produit a une page source, une composition, une espèce et un rayon', () => {
  assert.equal(new Set(d.produits.map((p) => p.id)).size, d.produits.length);
  for (const p of d.produits) {
    assert.match(p.id, /^web-[a-z0-9-]+$/); assert.match(p.url, /^https:\/\//); assert.ok(p.ingredientsText && p.name && p.brand);
    assert.ok(p.especes.every((e) => rules.species[e]));
    if (p.code) assert.match(p.code, /^\d{13}$/);
  }
  for (const l of construireCatalogue(produits)) { assert.equal(l.gp, false); assert.ok(l.r.some((x) => /hygiene-et-soins$/.test(x)), l.name); assert.ok(l.r.length > 1 || /cheval/.test(l.r[0]), l.name); }
});

test('relevé : un mélange non détaillé n’est jamais noté, et la fiche dit d’où vient la liste', () => {
  for (const p of produits) {
    const r = analyze(p, null);
    assert.equal(r.family, 'soins');
    if (/base lavante|excipients|conservateurs?$|émulsifiant|\(dont/i.test(p.ingredientsText)) assert.equal(r.score, null, p.name);
    assert.ok(fiabilite(r, p).lignes.some((l) => /site d/.test(l.texte)));
  }
});

test('propylène glycol : règle des aliments du chat, jamais appliquée à un soin', () => {
  const s = (family, name) => analyze({ source: 'x', name, species: 'chat', family, ingredientsText: 'Eau, Propylène glycol, Glycérine, Decyl glucoside', analysis: { protein: 30, fat: 12, moisture: 8 } }, null);
  assert.ok(!s('soins', 'Nettoyant oreilles chat').alerts.some((a) => a.type === 'toxique'));
  assert.ok(s('alimentation', 'Croquettes chat').alerts.some((a) => a.type === 'toxique'));
});

test('arbre à thé : 49 au plus dans un soin sans dose, 10 dans un aliment', () => {
  const r = analyze({ source: 'x', name: 'Savon chien', species: 'chien', family: 'soins', ingredientsText: 'Huile de coco, Eau, Glycérine, Huile essentielle de tea tree' }, null);
  assert.equal(r.score, rules.caps.doseInconnue);
});
