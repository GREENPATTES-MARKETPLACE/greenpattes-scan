// Séance du 29/12, 0 h 49 : quand Open Pet Food Facts ne répondait pas (erreur ou délai dépassé) mais qu'Open Products
// Facts répondait « absent », la fiche affirmait « Le code n'est ni dans Open Pet Food Facts ni dans Open Products
// Facts ». On n'en sait rien : la fiche dit maintenant qu'une base ne répond pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ecrire } from '../src/app/stockage.js';
import { chercherProduit } from '../src/data/products.js';

const reponse = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => corps });

async function avecFetch(faux, fn) {
  const avant = globalThis.fetch;
  globalThis.fetch = faux;
  try { return await fn(); } finally { globalThis.fetch = avant; }
}

test('Open Pet Food Facts en panne, Open Products Facts « absent » : pas de « produit introuvable »', async () => {
  ecrire('gp-cache-produits-5', {});
  await avecFetch(async (url) => {
    const u = String(url);
    if (u.includes('openpetfoodfacts')) return reponse(503, {});
    if (u.includes('openproductsfacts')) return reponse(404, { status: 0 });
    throw new TypeError('Failed to fetch');
  }, async () => {
    await assert.rejects(() => chercherProduit('6091008211299'), /base-injoignable/);
  });
});

test('les deux bases répondent « absent » : produit introuvable', async () => {
  ecrire('gp-cache-produits-5', {});
  await avecFetch(async (url) => {
    const u = String(url);
    if (/openpetfoodfacts|openproductsfacts/.test(u)) return reponse(404, { status: 0 });
    throw new TypeError('Failed to fetch');
  }, async () => {
    const r = await chercherProduit('6091008211298');
    assert.equal(r.produit, null);
  });
});

test('Open Pet Food Facts en panne, Open Products Facts a le produit : la fiche s\'affiche', async () => {
  ecrire('gp-cache-produits-5', {});
  await avecFetch(async (url) => {
    const u = String(url);
    if (u.includes('openpetfoodfacts')) return reponse(503, {});
    if (u.includes('openproductsfacts')) return reponse(200, { status: 1, product: { code: '6091008211297', product_name: 'Laisse en nylon', categories_tags: ['en:dog-leashes'] } });
    throw new TypeError('Failed to fetch');
  }, async () => {
    const r = await chercherProduit('6091008211297');
    assert.equal(r.depuis, 'opf');
  });
});
