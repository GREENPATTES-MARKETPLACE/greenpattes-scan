// 01/01/2027 (soir) : une base de produits qui refuse la recherche (page d'erreur, refus) alors que le téléphone
// est connecté. L'appli ne doit pas dire « Hors connexion » ni « Vérifiez votre connexion » : ce serait faux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ecrire } from '../src/app/stockage.js';
import { rechercher } from '../src/data/recherche.js';
import { messageEchec } from '../src/ui.js';

const CLE = 'gp-cache-produits-5';
const croquettes = { code: '1234567890123', name: 'Croquettes Saumon Adulte', brand: 'Marque Exemple', species: 'chat', family: 'alimentation', ingredientsText: 'saumon 30 %, riz' };

async function avecFetch(faux, fn) {
  const avant = globalThis.fetch;
  globalThis.fetch = faux;
  try { return await fn(); } finally { globalThis.fetch = avant; }
}
const pageErreur = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token <'); } });
const refus = async () => ({ ok: false, status: 403, json: async () => ({}) });

test('bases qui répondent par une page d\'erreur : pas « Hors connexion », message juste', async () => {
  ecrire(CLE, { [croquettes.code]: { t: Date.now(), p: croquettes } });
  await avecFetch(pageErreur, async () => {
    const liste = await rechercher('saumon');
    assert.equal(liste.horsLigne, false);
    assert.equal(liste.basesRefusent, true);
    assert.deepEqual(liste.map((p) => p.code), [croquettes.code]);
    await assert.rejects(() => rechercher('introuvable'), /base-injoignable/);
  });
});

test('bases qui refusent (403) : « Base de produits indisponible », jamais « Vérifiez votre connexion »', async () => {
  ecrire(CLE, {});
  await avecFetch(refus, async () => {
    const e = await rechercher('introuvable').catch((x) => x);
    assert.equal(e.message, 'base-injoignable');
    assert.match(messageEchec(e), /Base de produits indisponible/);
    assert.doesNotMatch(messageEchec(e), /connexion/i);
  });
});

test('vraie coupure réseau : toujours « Hors connexion » et « Connexion impossible »', async () => {
  ecrire(CLE, { [croquettes.code]: { t: Date.now(), p: croquettes } });
  await avecFetch(async () => { throw new TypeError('Failed to fetch'); }, async () => {
    const liste = await rechercher('saumon');
    assert.equal(liste.horsLigne, true);
    assert.equal(liste.basesRefusent, false);
    const e = await rechercher('introuvable').catch((x) => x);
    assert.equal(e.message, 'hors-ligne');
    assert.match(messageEchec(e), /Connexion impossible/);
  });
});

