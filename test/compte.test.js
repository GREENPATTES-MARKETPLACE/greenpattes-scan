// API de compte simulée (même contrat que le module PrestaShop) et synchronisation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/app/compte-api.js';
import { synchroniserApresConnexion, effacerDonneesLocales } from '../src/app/synchro.js';
import { lire, ecrire } from '../src/app/stockage.js';

const base = { prenom: 'Léa', nom: "D'Arc-Martin", email: 'lea@exemple.fr', motDePasse: 'chaton2026', cgu: true };
const erreur = async (p, code) => { await assert.rejects(p, (e) => e instanceof api.ErreurCompte && e.code === code); };

test('mode démonstration tant que l\'adresse du module n\'est pas réglée', () => {
  assert.equal(api.API_COMPTE, '');
  assert.equal(api.estDemo(), true);
});

test('inscription : CGU obligatoires, champs vérifiés, accord offres facultatif et non coché par défaut', async () => {
  await erreur(api.inscrire({ ...base, email: 'a@exemple.fr', cgu: false }), 'cgu');
  await erreur(api.inscrire({ ...base, email: 'pas-un-email' }), 'email');
  await erreur(api.inscrire({ ...base, email: 'b@exemple.fr', prenom: 'L3a' }), 'nom');
  await erreur(api.inscrire({ ...base, email: 'c@exemple.fr', motDePasse: 'court1' }), 'mot-de-passe-faible');
  await erreur(api.inscrire({ ...base, email: 'd@exemple.fr', motDePasse: 'seulementdeslettres' }), 'mot-de-passe-faible');
  const s = await api.inscrire(base);
  assert.ok(s.jeton);
  assert.deepEqual(s.client, { prenom: 'Léa', nom: "D'Arc-Martin", email: 'lea@exemple.fr', offres: false });
  assert.equal(api.estConnecte(), true);
  // le mot de passe n'est jamais gardé en clair
  assert.ok(!JSON.stringify(lire('gp-demo-comptes', [])).includes('chaton2026'));
  await erreur(api.inscrire({ ...base, email: 'LEA@exemple.fr ' }), 'compte-existant');
});

test('connexion, réponse identique pour e-mail inconnu et mauvais mot de passe, limitation à 5 essais', async () => {
  api.deconnecter();
  assert.equal(api.estConnecte(), false);
  await erreur(api.connecter({ email: 'inconnu@exemple.fr', motDePasse: 'x' }), 'identifiants');
  await erreur(api.connecter({ email: base.email, motDePasse: 'mauvais123' }), 'identifiants');
  const s = await api.connecter({ email: base.email, motDePasse: base.motDePasse });
  assert.equal(s.client.prenom, 'Léa');
  for (let i = 0; i < 5; i += 1) await api.connecter({ email: 'bloque@exemple.fr', motDePasse: 'x' }).catch(() => {});
  await erreur(api.connecter({ email: 'bloque@exemple.fr', motDePasse: 'x' }), 'trop-de-tentatives');
});

test('accord pour les offres modifiable, mot de passe oublié en démonstration', async () => {
  assert.equal((await api.changerOffres(true)).offres, true);
  assert.equal(api.sessionActuelle().client.offres, true);
  assert.equal((await api.changerOffres(false)).offres, false);
  const o = await api.lienOubli();
  assert.equal(o.demo, true);
});

test('synchronisation des profils et favoris avec le compte', async () => {
  ecrire('gp-profils', [{ id: 'a1', name: 'Moka', species: 'chat' }]);
  ecrire('gp-favoris', [{ code: '3596710185412' }]);
  await synchroniserApresConnexion();
  // nouvelle session sur un autre « téléphone » : les données reviennent du compte
  api.deconnecter();
  effacerDonneesLocales();
  await api.connecter({ email: base.email, motDePasse: base.motDePasse });
  const r = await synchroniserApresConnexion();
  assert.deepEqual(r.profils.map((p) => p.name), ['Moka']);
  assert.deepEqual(lire('gp-favoris', []).map((f) => f.code), ['3596710185412']);
});

test('suppression du compte : mot de passe redemandé, compte effacé, session fermée', async () => {
  await erreur(api.supprimerCompte('mauvais123'), 'mot-de-passe');
  assert.equal(api.estConnecte(), true);
  await api.supprimerCompte(base.motDePasse);
  assert.equal(api.estConnecte(), false);
  assert.equal(lire('gp-demo-comptes', []).some((c) => c.email === base.email), false);
  await erreur(api.connecter({ email: base.email, motDePasse: base.motDePasse }), 'identifiants');
});

test('jeton invalide : session expirée et déconnexion', async () => {
  ecrire('gp-session', { jeton: 'demo.faux', client: {} });
  await erreur(api.moi(), 'session');
  assert.equal(api.estConnecte(), false);
});

test('démonstration : nouveau mot de passe pour un compte du téléphone', async () => {
  await api.inscrire({ ...base, email: 'oubli@exemple.fr' });
  api.deconnecter();
  await erreur(api.reinitialiserDemo('personne@exemple.fr', 'nouveau2027'), 'compte-inconnu');
  await erreur(api.reinitialiserDemo('oubli@exemple.fr', 'court'), 'mot-de-passe-faible');
  await api.reinitialiserDemo('oubli@exemple.fr', 'nouveau2027');
  await erreur(api.connecter({ email: 'oubli@exemple.fr', motDePasse: base.motDePasse }), 'identifiants');
  assert.ok((await api.connecter({ email: 'oubli@exemple.fr', motDePasse: 'nouveau2027' })).jeton);
});

test('Mon compte : résumé des données sans « 0 animal »', async () => {
  const { resumeDonnees } = await import('../src/util.js');
  assert.equal(resumeDonnees(0, 0), "Aucun animal ni favori enregistré avec votre compte pour l'instant.");
  assert.equal(resumeDonnees(1, 0), '1 animal et aucun favori enregistrés avec votre compte.');
  assert.equal(resumeDonnees(0, 3), 'Aucun animal et 3 favoris enregistrés avec votre compte.');
  assert.equal(resumeDonnees(2, 1), '2 animaux et 1 favori enregistrés avec votre compte.');
});
