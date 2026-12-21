// Catalogue greenpattes.com : lecture des pages publiques (HTML d'exemple reprenant la structure du site).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireRayon, lireProduit } from '../scripts/catalogue.mjs';
import { analyze } from '../src/scoring/engine.js';

const PAGE = `<html><script type="application/ld+json">{"@type":"BreadcrumbList","itemListElement":[{"name":"Accueil"},{"name":"Chien"},{"name":"Alimentation"},{"name":"Croquettes"},{"name":"Croquettes exemple"}]}</script>
<script type="application/ld+json">{"@type":"Product","name":"Croquettes exemple pour chien","brand":{"@type":"Brand","name":"MARQUE"},"gtin13":"3000000000017","image":"https://greenpattes.com/1-home_default/x.jpg","offers":{"price":"36.9","url":"https://greenpattes.com/11214-47-croquettes-exemple.html#/27-conditionnement-3_kg"}}</script>
<h5 class="uppercase"><strong>Constituants Analytiques</strong></h5><div><table><tbody><tr>
<td>Protéine brute</td>
<td><strong>30.0 %</strong></td>
</tr><tr>
<td>Matières grasses brutes</td>
<td><strong>13.0 %</strong></td>
</tr><tr><td>Matières minérales</td><td><strong>7.5 %</strong></td></tr><tr><td>Cellulose brute</td><td><strong>4.0 %</strong></td></tr><tr><td>Humidité</td><td><strong>10.0 %</strong></td></tr><tr><td>Énergie</td><td><strong>3 550 kcal/kg</strong></td></tr></tbody></table></div>
<div class="spf-grid__field"><span class="spf-grid__label">Composition</span>
<div class="spf-grid__value spf-grid__value--table"><table class="spf-value-table"><thead><tr><th>Ingrédient</th><th>Origine</th><th>Proportion (%)</th></tr></thead><tbody><tr><td>canard déshydraté</td><td>europe</td><td>28</td></tr><tr><td>riz</td><td>france</td><td>27.9</td></tr><tr><td>poudre d&#039;oeuf</td><td>europe</td><td>3</td></tr></tbody></table></div></div>
<div class="spf-grid__field"><span class="spf-grid__label">Composition de l’emballage</span><div class="spf-grid__value">sac triple PE</div></div>
<div class="spf-grid__field"><span class="spf-grid__label">Emballage recyclable ?</span><div class="spf-grid__value">Non</div></div></html>`;

test('page de rayon : liens produits et total annoncé', () => {
  const r = lireRayon('<a href="https://greenpattes.com/11214-47-croquettes-exemple.html#/x">a</a><a href="https://greenpattes.com/11214-47-croquettes-exemple.html">b</a> Affichage 1-30 de 361');
  assert.deepEqual(r.liens, ['https://greenpattes.com/11214-47-croquettes-exemple.html']);
  assert.equal(r.total, 361);
});

test('page produit : code-barres, marque, prix, espèce, famille, constituants et composition', () => {
  const p = lireProduit(PAGE, 'https://greenpattes.com/11214-47-croquettes-exemple.html', 'chien');
  assert.equal(p.code, '3000000000017');
  assert.equal(p.gp, 11214);
  assert.equal(p.brand, 'MARQUE');
  assert.equal(p.prix, 36.9);
  assert.equal(p.url, 'https://greenpattes.com/11214-47-croquettes-exemple.html');
  assert.equal(p.family, 'alimentation');
  assert.deepEqual(p.analysis, { protein: 30, fat: 13, ash: 7.5, fiber: 4, moisture: 10 });
  assert.equal(p.ingredientsText, "canard déshydraté 28 %, riz 27,9 %, poudre d'oeuf 3 %");
  assert.equal(p.packaging, 'sac triple PE');
  const r = analyze(p, null);
  assert.equal(r.status, 'scored'); // noté avec les mêmes règles que tous les produits
  assert.equal(r.species, 'chien');
});

test('lecture de rattrapage : la boutique n\'est pas relue si le catalogue publié date d\'aujourd\'hui', async () => {
  const { dejaLuAujourdhui } = await import('../scripts/donnees-publiees.mjs');
  const nuit = new Date('2026-12-22T03:40:00Z');
  assert.equal(dejaLuAujourdhui('2026-12-22', nuit), true);
  assert.equal(dejaLuAujourdhui('2026-12-21', nuit), false);
  assert.equal(dejaLuAujourdhui(null, nuit), false);
  assert.equal(dejaLuAujourdhui(undefined, nuit), false);
});
