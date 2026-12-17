// Alternatives : produits du catalogue GREENPATTES inclus avec les mêmes règles, sans lien de vente ;
// base ouverte injoignable → dernière liste connue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireProduit } from '../scripts/catalogue.mjs';
import { normalizeOff } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';

const PAGE = `<html><script type="application/ld+json">{"@type":"BreadcrumbList","itemListElement":[{"name":"Accueil"},{"name":"Chien"},{"name":"Alimentation"},{"name":"Croquettes"},{"name":"Croquettes exemple"}]}</script>
<script type="application/ld+json">{"@type":"Product","name":"Croquettes exemple pour chien","brand":{"@type":"Brand","name":"MARQUE"},"image":"https://greenpattes.com/1-home_default/x.jpg","offers":{"price":"36.9","url":"https://greenpattes.com/11214-47-croquettes-exemple.html"}}</script>
<h5 class="uppercase"><strong>Constituants Analytiques</strong></h5><div><table><tbody><tr><td>Protéine brute</td><td><strong>30.0 %</strong></td></tr><tr><td>Matières grasses brutes</td><td><strong>13.0 %</strong></td></tr><tr><td>Matières minérales</td><td><strong>7.5 %</strong></td></tr><tr><td>Cellulose brute</td><td><strong>4.0 %</strong></td></tr><tr><td>Humidité</td><td><strong>10.0 %</strong></td></tr><tr><td>Énergie</td><td><strong>3 550 kcal/kg</strong></td></tr></tbody></table></div>
<div class="spf-grid__field"><span class="spf-grid__label">Composition</span><div class="spf-grid__value spf-grid__value--table"><table class="spf-value-table"><thead><tr><th>Ingrédient</th><th>Origine</th><th>Proportion (%)</th></tr></thead><tbody><tr><td>canard déshydraté</td><td>europe</td><td>28</td></tr><tr><td>riz</td><td>france</td><td>27.9</td></tr><tr><td>poudre d&#039;oeuf</td><td>europe</td><td>3</td></tr></tbody></table></div></div></html>`;

const gp = lireProduit(PAGE, 'https://greenpattes.com/11214-47-croquettes-exemple.html', 'chien');
const scanne = normalizeOff({
  code: '3000000000024', lang: 'fr', product_name_fr: 'Croquettes premier prix', brands: 'Autre', categories_tags: ['en:dog-food', 'en:dry-dog-food'],
  ingredients_text_fr: 'Céréales, sous-produits animaux, sucre, huiles et graisses', nutriments: { proteins_100g: 18, fat_100g: 8, 'crude-fibre_100g': 3, 'crude-ash_100g': 7, moisture_100g: 10 },
});

let ouverteEnPanne = false;
globalThis.fetch = async (url) => {
  if (String(url).includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [gp] }), { status: 200 });
  if (ouverteEnPanne) throw new Error('réseau');
  return new Response(JSON.stringify({ products: [] }), { status: 200 });
};
const { alternatives } = await import('../src/data/recherche.js');

test('alternatives : produit du catalogue GREENPATTES mieux noté proposé, sans lien de vente', async () => {
  const r = analyze(scanne, null);
  const rg = analyze(gp, null);
  assert.ok(Number.isFinite(r.score) && rg.score > r.score, `scores ${r.score} / ${rg.score}`);
  const liste = await alternatives(scanne, r, null);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].code, 'gp11214');
  assert.equal(liste[0].url, undefined);
  assert.ok(!JSON.stringify(liste).includes('greenpattes.com/11214'));
});

test('alternatives : base ouverte injoignable, le catalogue GREENPATTES et la dernière liste connue servent encore', async () => {
  ouverteEnPanne = true;
  const maintenant = Date.now;
  Date.now = () => maintenant() + 3 * 24 * 3600 * 1000; // liste en cache périmée (plus de 24 h)
  try {
    const r = analyze(scanne, null);
    const liste = await alternatives(scanne, r, null);
    assert.equal(liste.length, 1);
  } finally { Date.now = maintenant; }
});
