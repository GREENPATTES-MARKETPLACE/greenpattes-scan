// Couverture des classements et alternatives (plusieurs pages lues en même temps) et stockage local
// qui libère les copies des bases ouvertes plutôt que de perdre une donnée de l'utilisateur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plusScannes } from '../src/data/recherche.js';

test('classements : 3 pages de 100 lues, une page en échec ignorée', async () => {
  const urls = [];
  const lecteur = async (url) => {
    urls.push(url);
    if (url.includes('page=2')) throw new Error('HTTP 429');
    return { products: [{ code: url.match(/page=(\d)/)[1] }] };
  };
  const produits = await plusScannes('opff', ['en:cat-food'], 3, lecteur);
  assert.equal(urls.length, 3);
  assert.ok(urls.every((u) => u.includes('page_size=100') && u.includes('countries_tags=en:france') && u.includes('sort_by=unique_scans_n')));
  assert.deepEqual(produits.map((p) => p.code), ['1', '3']);
});

test('classements d\'aliments : seules les fiches avec composition sont demandées ; les litières ne sont pas filtrées', async () => {
  const urls = [];
  const lecteur = async (url) => { urls.push(url); return { products: [] }; };
  await plusScannes('opff', ['en:cat-food'], 1, lecteur, true);
  await plusScannes('opf', ['en:cat-litter'], 1, lecteur);
  assert.match(urls[0], /&states_tags=en:ingredients-completed&/);
  assert.doesNotMatch(urls[1], /states_tags/);
});

test('classements : aucune page lisible → erreur (la dernière liste connue prend le relais)', async () => {
  await assert.rejects(plusScannes('opff', ['en:dog-food'], 3, async () => { throw new Error('réseau'); }), /réseau/);
});

// Faux localStorage avec une capacité limitée
function fauxStockage(capacite) {
  const m = new Map();
  const taille = () => [...m].reduce((s, [k, v]) => s + k.length + v.length, 0);
  return {
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      const avant = m.get(k);
      m.set(k, String(v));
      if (taille() > capacite) { if (avant === undefined) m.delete(k); else m.set(k, avant); throw new Error('QuotaExceededError'); }
    },
    removeItem: (k) => m.delete(k),
    m,
  };
}

test('stockage plein : les copies des bases ouvertes sont effacées pour enregistrer les données de l\'utilisateur', async () => {
  const ls = fauxStockage(2000);
  globalThis.localStorage = ls;
  const { ecrire, lire } = await import('../src/app/stockage.js');
  ecrire('gp-session', { jeton: 'x' });
  ecrire('gp-alt3-opff-en:cat-food', { t: 1, produits: 'a'.repeat(900) });
  ecrire('gp-classement4-chat-alimentation', { t: 1, liste: 'b'.repeat(800) });
  ecrire('gp-profils', [{ name: 'Mina', notes: 'c'.repeat(600) }]);
  assert.equal(lire('gp-profils', [])[0].name, 'Mina');
  assert.ok(ls.getItem('gp-profils'), 'profil enregistré dans le stockage du téléphone');
  assert.ok(ls.getItem('gp-session'), 'la session n\'est jamais effacée');
  assert.equal(ls.getItem('gp-alt3-opff-en:cat-food'), null);
  delete globalThis.localStorage;
});

test('démarrage : seules les anciennes versions des copies locales sont effacées', async () => {
  const ls = fauxStockage(1e6);
  globalThis.localStorage = ls;
  const { purgerCaches } = await import('../src/app/stockage.js');
  for (const k of ['gp-alt3-opff-x', 'gp-alt4-opff-x', 'gp-classement4-chat', 'gp-classement5-chat', 'gp-classement6-chat', 'gp-classement7-chat', 'gp-alt5-opff-x', 'gp-alt6-opff-x', 'gp-classement8-chat', 'gp-classement9-chat', 'gp-classement10-chat', 'gp-classement11-chat', 'gp-alt7-opff-x', 'gp-alt8-opff-x', 'gp-alt9-opff-x', 'gp-classement12-chat', 'gp-besoin3-chat-urinaire', 'gp-besoin5-chat-urinaire', 'gp-besoin4-chat-urinaire', 'gp-cache-produits-4', 'gp-cache-produits-5', 'gp-besoin-chat-urinaire', 'gp-besoin2-chat-urinaire', 'gp-catalogue', 'gp-favoris', 'gp-historique']) ls.setItem(k, '1');
  // Même expression que dans src/main.js
  const garder = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/purgerCaches\((\/.+\/)\);/)[1];
  purgerCaches(eval(garder)); // eslint-disable-line no-eval
  assert.deepEqual([...ls.m.keys()].sort(), ['gp-alt9-opff-x', 'gp-besoin5-chat-urinaire', 'gp-cache-produits-5', 'gp-catalogue', 'gp-classement12-chat', 'gp-favoris', 'gp-historique']);
  delete globalThis.localStorage;
});

test('les clés des copies locales utilisées par le code sont bien gardées au démarrage', () => {
  const src = ['src/data/recherche.js', 'src/data/products.js'].map((f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n');
  const garder = new RegExp(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8').match(/purgerCaches\(\/(.+)\/\);/)[1]);
  for (const cle of src.match(/gp-(alt\d+|classement\d+|besoin\d*|cache-produits-\d+)/g)) {
    assert.ok(garder.test(cle) || garder.test(`${cle}-x`), `clé ${cle} effacée à chaque démarrage`);
  }
});

test('alternatives : format sec ou humide reconnu (« Tin », humidité déclarée)', async () => {
  const { formatAliment } = await import('../src/data/recherche.js');
  assert.equal(formatAliment({ name: 'Whiskas Lamb Tin', categoriesTags: ['en:cat-food'] }), 'humide');
  assert.equal(formatAliment({ name: 'Menu adulte', categoriesTags: ['en:cat-food'], analysis: { moisture: 80 } }), 'humide');
  assert.equal(formatAliment({ name: 'Menu adulte', categoriesTags: ['en:cat-food'], analysis: { moisture: 9 } }), 'sec');
  assert.equal(formatAliment({ name: 'Menu adulte', categoriesTags: ['en:cat-food'] }), null);
  assert.equal(formatAliment({ name: 'Croquettes en sauce', categoriesTags: [] }), null);
});
