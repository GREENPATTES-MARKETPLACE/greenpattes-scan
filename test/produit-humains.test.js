// Code inconnu des bases pour animaux mais présent dans Open Food Facts ou Open Beauty Facts (23/12) :
// la fiche dit clairement que c'est un produit pour les humains, sans l'analyser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import rules from '../src/scoring/rules.js';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 };
const { produitPourHumains } = await import('../src/data/products.js');

const reponses = (table) => async (url) => {
  const cle = Object.keys(table).find((k) => url.includes(k));
  const corps = cle ? table[cle] : null;
  return { ok: !!corps, status: corps ? 200 : 404, json: async () => corps };
};

test('aliment pour humains trouvé dans Open Food Facts', async () => {
  globalThis.fetch = reponses({ openfoodfacts: { status: 1, product: { product_name_fr: 'Pâte à tartiner', brands: 'Exemple, Autre', categories_tags: ['en:spreads', 'en:animal-fats'] } } });
  const h = await produitPourHumains('3017620422003');
  assert.equal(h.base, 'off');
  assert.equal(h.genre, 'aliment');
  assert.equal(h.nom, 'Pâte à tartiner');
  assert.equal(h.marque, 'Exemple');
  assert.equal(h.pourAnimal, false, '« animal-fats » ne fait pas un produit pour animal');
  assert.match(h.url, /openfoodfacts\.org\/product\/3017620422003$/);
});

test('soin pour humains trouvé dans Open Beauty Facts', async () => {
  globalThis.fetch = reponses({ openbeautyfacts: { status: 1, product: { product_name: 'Shampooing doux', brands: 'Marque' } } });
  const h = await produitPourHumains('3600000000001');
  assert.equal(h.genre, 'cosmetique');
  assert.equal(h.nomBase, 'Open Beauty Facts');
});

test('ancienne fiche d\'aliment pour animaux restée dans Open Food Facts : reconnue comme telle', async () => {
  globalThis.fetch = reponses({ openfoodfacts: { status: 1, product: { product_name: 'Croquettes', categories_tags: ['en:pet-food', 'en:dog-food'] } } });
  assert.equal((await produitPourHumains('3000000000002')).pourAnimal, true);
});

test('rien trouvé, erreur réseau ou code invalide : null, jamais bloquant', async () => {
  globalThis.fetch = reponses({});
  assert.equal(await produitPourHumains('3000000000003'), null);
  globalThis.fetch = async () => { throw new Error('hors ligne'); };
  assert.equal(await produitPourHumains('3000000000003'), null);
  assert.equal(await produitPourHumains('gp12'), null);
});

test('la fiche affiche le message et la mention ODbL de la base utilisée', () => {
  const src = readFileSync(new URL('../src/ecrans/fiche.js', import.meta.url), 'utf8');
  assert.match(src, /if \(humain\) return pourHumainsHtml\(code, humain\)/);
  assert.match(src, /GREENPATTES Scan analyse seulement les produits pour animaux/);
  assert.match(src, /mentionsHumains\(humain\)/);
  assert.match(rules.mentions.odblHumains, /licence ODbL/);
});
