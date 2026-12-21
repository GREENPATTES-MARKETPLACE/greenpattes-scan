// Hors connexion : fiches déjà consultées sur ce téléphone (copie locale), même anciennes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ecrire } from '../src/app/stockage.js';
import { chercherProduit, produitsEnCache } from '../src/data/products.js';
import { produitsLocaux, rechercher } from '../src/data/recherche.js';

const CLE = 'gp-cache-produits-5';
const croquettes = { code: '1234567890123', name: 'Croquettes Saumon Adulte', brand: 'Marque Exemple', species: 'chat', family: 'alimentation', ingredientsText: 'saumon 30 %, riz' };
const vieux = Date.now() - 30 * 24 * 3600 * 1000;

test('hors connexion : la fiche enregistrée il y a un mois est rendue, avec sa date', async () => {
  ecrire(CLE, { [croquettes.code]: { t: vieux, p: croquettes } });
  const avant = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  try {
    const r = await chercherProduit(croquettes.code);
    assert.equal(r.depuis, 'cache-ancien');
    assert.equal(r.le, vieux);
    assert.equal(r.produit.name, croquettes.name);
    await assert.rejects(() => chercherProduit('9999999999999'), /hors-ligne/);
  } finally { globalThis.fetch = avant; }
});

test('copie locale : recherche tolérante aux accents, tous les mots exigés', () => {
  const copies = [{ produit: croquettes, t: vieux }, { produit: { code: '2', name: 'Litière végétale', brand: 'Autre' }, t: vieux }];
  assert.deepEqual(produitsLocaux('marque saumon', copies).map((p) => p.code), [croquettes.code]);
  assert.deepEqual(produitsLocaux('litiere', copies).map((p) => p.code), ['2']);
  assert.deepEqual(produitsLocaux('saumon poulet', copies), []);
  assert.deepEqual(produitsLocaux('a', copies), []);
});

test('recherche hors connexion : fiches locales proposées et signalées', async () => {
  ecrire(CLE, { [croquettes.code]: { t: vieux, p: croquettes } });
  assert.equal(produitsEnCache().length, 1);
  const avant = globalThis.fetch;
  globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
  try {
    const liste = await rechercher('saumon');
    assert.equal(liste.horsLigne, true);
    assert.deepEqual(liste.map((p) => p.code), [croquettes.code]);
    await assert.rejects(() => rechercher('introuvable'), /hors-ligne/);
  } finally { globalThis.fetch = avant; }
});
