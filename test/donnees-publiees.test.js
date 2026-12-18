// Garde-fous des données publiées chaque nuit : une lecture ratée ne remplace jamais la liste publiée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { lireAvecReessais, lirePrecedent, nouvelleListeAcceptable } from '../scripts/donnees-publiees.mjs';

const reponse = (status) => ({ ok: status >= 200 && status < 300, status });
const sansAttente = { attenteMs: 0, delaiMs: 1000 };

test('réseau : erreur passagère puis succès → la lecture aboutit au 2e essai', async () => {
  let appels = 0;
  const fetchFn = async () => { appels += 1; if (appels === 1) throw new Error('fetch failed'); return reponse(200); };
  const r = await lireAvecReessais('https://exemple.test/a', {}, { ...sansAttente, fetchFn });
  assert.equal(r.status, 200);
  assert.equal(appels, 2);
});

test('réseau : serveur occupé (503) 3 fois → échec après 3 essais', async () => {
  let appels = 0;
  const fetchFn = async () => { appels += 1; return reponse(503); };
  await assert.rejects(lireAvecReessais('https://exemple.test/b', {}, { ...sansAttente, fetchFn }), /503/);
  assert.equal(appels, 3);
});

test('réseau : page absente (404) → pas de nouvel essai inutile', async () => {
  let appels = 0;
  const fetchFn = async () => { appels += 1; return reponse(404); };
  await assert.rejects(lireAvecReessais('https://exemple.test/c', {}, { ...sansAttente, fetchFn }), /404/);
  assert.equal(appels, 1);
});

test('liste nouvelle : refusée si elle compte moins de la moitié de la liste publiée', () => {
  assert.equal(nouvelleListeAcceptable(0, 0), true); // premier déploiement
  assert.equal(nouvelleListeAcceptable(null, 12), true);
  assert.equal(nouvelleListeAcceptable(92, 90), true); // un rappel ancien sorti de la fenêtre de 3 ans
  assert.equal(nouvelleListeAcceptable(92, 46), true);
  assert.equal(nouvelleListeAcceptable(92, 45), false);
  assert.equal(nouvelleListeAcceptable(462, 0), false); // boutique injoignable : catalogue vide refusé
});

test('fichier précédent : lu s’il est valide, ignoré s’il est absent ou tronqué', () => {
  const dossier = mkdtempSync(join(tmpdir(), 'gp-'));
  const ok = join(dossier, 'ok.json');
  const tronque = join(dossier, 'tronque.json');
  writeFileSync(ok, JSON.stringify({ maj: '2026-12-18', rappels: { 3000000000017: {} } }));
  writeFileSync(tronque, '{"maj":"2026-12-18","rap');
  assert.deepEqual(Object.keys(lirePrecedent(ok).rappels), ['3000000000017']);
  assert.equal(lirePrecedent(tronque), null);
  assert.equal(lirePrecedent(join(dossier, 'absent.json')), null);
});

test('appli : une liste de rappels vide faute de mise à jour ne remplace pas la liste datée du téléphone', async () => {
  const { choisirListe } = await import('../src/app/rappels.js');
  const locale = { maj: '2026-12-17', rappels: { 3000000000017: { titre: 'Croquettes' } } };
  assert.equal(choisirListe({ maj: null, rappels: {} }, locale), locale);
  assert.equal(choisirListe(null, locale), locale);
  const neuve = { maj: '2026-12-18', rappels: {} };
  assert.equal(choisirListe(neuve, locale), neuve); // liste à jour, même vide : elle fait foi
  assert.deepEqual(choisirListe({ maj: null, rappels: {} }, { rappels: {} }), { maj: null, rappels: {} });
});
