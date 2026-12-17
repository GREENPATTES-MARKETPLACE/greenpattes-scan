// Comptes GREENPATTES Scan : client de l'API du module PrestaShop « greenpattesscan ».
//
// Contrat (identique à controllers/front/api.php du module, complété des actions prévues en phase B) :
//   action=inscription  POST {email, motDePasse, prenom, nom, cgu: true, offres: bool} → 201 {jeton, client}
//   action=connexion    POST {email, motDePasse}                                     → 200 {jeton, client}
//   action=oubli        GET                                                          → 200 {url}
//   action=moi          GET  (Authorization: Bearer …)                               → 200 {client, profils, favoris, historique}
//   action=donnees      PUT  (Bearer) {profils?, favoris?, historique?}               → 200 {ok}
//   action=consentement PUT  (Bearer) {offres: bool}                                 → 200 {client}
//   action=suppression  POST (Bearer) {motDePasse}                                   → 200 {ok}
//   client = {prenom, nom, email, offres}
//   Erreurs : {erreur: 'cgu' | 'email' | 'nom' | 'mot-de-passe-faible' | 'compte-existant' | 'identifiants'
//              | 'trop-de-tentatives' | 'session' | 'reseau' | …}
//
// Tant que le module n'est pas installé (phase B), API_COMPTE est vide : les mêmes appels sont servis par
// une simulation enregistrée sur ce téléphone (bandeau « Version de démonstration »). La bascule vers le
// vrai module se fait par un seul réglage : la variable VITE_API_COMPTE (adresse de l'API du module).
import { lire, ecrire } from './stockage.js';

export const API_COMPTE = (import.meta.env && import.meta.env.VITE_API_COMPTE) || '';
export const estDemo = () => !API_COMPTE;

export const MESSAGES = {
  cgu: 'Acceptez les conditions d\'utilisation pour créer votre compte.',
  email: 'Adresse e-mail non valide.',
  nom: 'Indiquez votre prénom et votre nom.',
  'mot-de-passe-faible': 'Mot de passe trop simple : 8 caractères au moins, avec des lettres et des chiffres.',
  'compte-existant': 'Un compte existe déjà avec cette adresse e-mail. Connectez-vous.',
  identifiants: 'E-mail ou mot de passe incorrect.',
  'mot-de-passe': 'Mot de passe incorrect.',
  'trop-de-tentatives': 'Trop de tentatives. Réessayez dans un quart d\'heure.',
  session: 'Votre session a expiré. Reconnectez-vous.',
  'compte-inconnu': 'Aucun compte n\'est enregistré sur ce téléphone avec cette adresse e-mail.',
  reseau: 'Connexion impossible. Vérifiez votre accès à internet puis réessayez.',
};
export const message = (code) => MESSAGES[code] || 'Une erreur est survenue. Réessayez.';

export class ErreurCompte extends Error {
  constructor(code, statut) { super(message(code)); this.code = code; this.statut = statut; }
}

// ---------- Règles communes (mêmes que le module) ----------
export const emailValide = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()) && String(e).length <= 255;
export const nomValide = (n) => /^[^0-9!<>,;?=+()@#"°{}_$%:¤|]{1,50}$/u.test(String(n || '').trim()) && String(n).trim() !== '';
/** 8 à 72 caractères, avec au moins une lettre et un chiffre. */
export const motDePasseValide = (m) => typeof m === 'string' && m.length >= 8 && m.length <= 72 && /\p{L}/u.test(m) && /\d/.test(m);

// ---------- Simulation locale (démonstration) ----------
const CLE_COMPTES = 'gp-demo-comptes';
const CLE_TENTATIVES = 'gp-demo-tentatives';
const QUART_HEURE = 15 * 60 * 1000;
const MAX_TENTATIVES = 5;

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const aleatoire = (n = 16) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function empreinte(mdp, sel) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${sel}:${mdp}`));
  return hex(d);
}
const comptes = () => lire(CLE_COMPTES, []);
const sauver = (liste) => ecrire(CLE_COMPTES, liste);
const clientPublic = (c) => ({ prenom: c.prenom, nom: c.nom, email: c.email, offres: !!c.offres });

function tenter(cle) {
  const t = lire(CLE_TENTATIVES, {});
  const maintenant = Date.now();
  const recentes = (t[cle] || []).filter((x) => maintenant - x < QUART_HEURE);
  if (recentes.length >= MAX_TENTATIVES) { t[cle] = recentes; ecrire(CLE_TENTATIVES, t); return false; }
  recentes.push(maintenant);
  t[cle] = recentes;
  ecrire(CLE_TENTATIVES, t);
  return true;
}
function effacerTentatives(cle) { const t = lire(CLE_TENTATIVES, {}); delete t[cle]; ecrire(CLE_TENTATIVES, t); }

function parJeton(jeton) {
  if (!jeton) return null;
  return comptes().find((c) => (c.jetons || []).includes(jeton)) || null;
}

async function session(c) {
  const jeton = `demo.${aleatoire(24)}`;
  const liste = comptes();
  const i = liste.findIndex((x) => x.id === c.id);
  liste[i] = { ...liste[i], jetons: [...(liste[i].jetons || []).slice(-4), jeton] };
  sauver(liste);
  return { jeton, client: clientPublic(liste[i]) };
}

/** Réponses de la simulation, au format [statut, corps] comme le module. */
async function simuler(action, methode, corps = {}, jeton = null) {
  const email = String(corps.email || '').trim().toLowerCase();
  switch (`${action}:${methode}`) {
    case 'inscription:POST': {
      if (!tenter(`inscription:${email}`)) return [429, { erreur: 'trop-de-tentatives' }];
      if (corps.cgu !== true) return [400, { erreur: 'cgu' }];
      if (!emailValide(email)) return [400, { erreur: 'email' }];
      if (!nomValide(corps.prenom) || !nomValide(corps.nom)) return [400, { erreur: 'nom' }];
      if (!motDePasseValide(corps.motDePasse)) return [400, { erreur: 'mot-de-passe-faible' }];
      if (comptes().some((c) => c.email === email)) return [409, { erreur: 'compte-existant' }];
      const sel = aleatoire(16);
      const maintenant = new Date().toISOString();
      const c = {
        id: `c${aleatoire(6)}`, email, prenom: String(corps.prenom).trim(), nom: String(corps.nom).trim(),
        sel, hash: await empreinte(corps.motDePasse, sel), cgu: maintenant,
        offres: corps.offres === true, offresDate: corps.offres === true ? maintenant : null,
        profils: [], favoris: [], historique: [], jetons: [],
      };
      sauver([...comptes(), c]);
      return [201, await session(c)];
    }
    case 'connexion:POST': {
      if (!tenter(`email:${email}`)) return [429, { erreur: 'trop-de-tentatives' }];
      const c = comptes().find((x) => x.email === email);
      if (!c || typeof corps.motDePasse !== 'string' || (await empreinte(corps.motDePasse, c.sel)) !== c.hash) return [401, { erreur: 'identifiants' }];
      effacerTentatives(`email:${email}`);
      return [200, await session(c)];
    }
    case 'oubli:GET':
      return [200, { url: null, demo: true }];
    case 'moi:GET': {
      const c = parJeton(jeton);
      if (!c) return [401, { erreur: 'session' }];
      return [200, { client: clientPublic(c), profils: c.profils || [], favoris: c.favoris || [], historique: c.historique || [] }];
    }
    case 'donnees:PUT': {
      const c = parJeton(jeton);
      if (!c) return [401, { erreur: 'session' }];
      const liste = comptes();
      const i = liste.findIndex((x) => x.id === c.id);
      for (const cle of ['profils', 'favoris', 'historique']) {
        if (cle in corps) {
          if (!Array.isArray(corps[cle])) return [400, { erreur: cle }];
          liste[i][cle] = corps[cle];
        }
      }
      sauver(liste);
      return [200, { ok: true }];
    }
    case 'consentement:PUT': {
      const c = parJeton(jeton);
      if (!c) return [401, { erreur: 'session' }];
      const liste = comptes();
      const i = liste.findIndex((x) => x.id === c.id);
      liste[i].offres = corps.offres === true;
      liste[i].offresDate = new Date().toISOString();
      sauver(liste);
      return [200, { client: clientPublic(liste[i]) }];
    }
    case 'suppression:POST': {
      const c = parJeton(jeton);
      if (!c) return [401, { erreur: 'session' }];
      if (!tenter(`suppression:${c.id}`)) return [429, { erreur: 'trop-de-tentatives' }];
      if (typeof corps.motDePasse !== 'string' || (await empreinte(corps.motDePasse, c.sel)) !== c.hash) return [403, { erreur: 'mot-de-passe' }];
      sauver(comptes().filter((x) => x.id !== c.id));
      for (const cle of [`suppression:${c.id}`, `email:${c.email}`, `inscription:${c.email}`]) effacerTentatives(cle);
      return [200, { ok: true }];
    }
    default:
      return [404, { erreur: 'action' }];
  }
}

/**
 * Démonstration uniquement (n'existe pas dans le module : la boutique envoie un lien par e-mail) :
 * choisir un nouveau mot de passe pour un compte enregistré sur ce téléphone.
 */
export async function reinitialiserDemo(emailSaisi, motDePasse) {
  if (!estDemo()) throw new ErreurCompte('action', 404);
  const email = String(emailSaisi || '').trim().toLowerCase();
  if (!emailValide(email)) throw new ErreurCompte('email', 400);
  if (!motDePasseValide(motDePasse)) throw new ErreurCompte('mot-de-passe-faible', 400);
  const liste = comptes();
  const i = liste.findIndex((x) => x.email === email);
  if (i < 0) throw new ErreurCompte('compte-inconnu', 404);
  const sel = aleatoire(16);
  liste[i] = { ...liste[i], sel, hash: await empreinte(motDePasse, sel), jetons: [] };
  sauver(liste);
  effacerTentatives(`email:${email}`);
  return { ok: true };
}

/** Appel brut à l'API (module réel ou simulation). Lève ErreurCompte en cas d'erreur. */
export async function appeler(action, methode = 'GET', corps = null, jeton = null) {
  let statut;
  let donnees;
  if (estDemo()) {
    [statut, donnees] = await simuler(action, methode, corps || {}, jeton);
  } else {
    try {
      const url = `${API_COMPTE}${API_COMPTE.includes('?') ? '&' : '?'}action=${encodeURIComponent(action)}`;
      const entetes = { Accept: 'application/json' };
      if (corps) entetes['Content-Type'] = 'application/json';
      if (jeton) entetes.Authorization = `Bearer ${jeton}`;
      const r = await fetch(url, { method: methode, headers: entetes, body: corps ? JSON.stringify(corps) : undefined, credentials: 'omit' });
      statut = r.status;
      donnees = r.status === 204 ? null : await r.json().catch(() => ({}));
    } catch {
      throw new ErreurCompte('reseau', 0);
    }
  }
  if (statut >= 400) throw new ErreurCompte(donnees?.erreur || 'inconnue', statut);
  return donnees;
}

// ---------- Session sur ce téléphone ----------
const CLE_SESSION = 'gp-session';
export const sessionActuelle = () => lire(CLE_SESSION, null);
export const estConnecte = () => !!sessionActuelle()?.jeton;
function garder(s) { ecrire(CLE_SESSION, s); return s; }
export function deconnecter() { ecrire(CLE_SESSION, null); }

export async function inscrire({ email, motDePasse, prenom, nom, cgu, offres }) {
  return garder(await appeler('inscription', 'POST', { email: String(email).trim(), motDePasse, prenom: String(prenom).trim(), nom: String(nom).trim(), cgu: cgu === true, offres: offres === true }));
}
export async function connecter({ email, motDePasse }) {
  return garder(await appeler('connexion', 'POST', { email: String(email).trim(), motDePasse }));
}
export const lienOubli = () => appeler('oubli', 'GET');

async function avecSession(action, methode, corps) {
  const s = sessionActuelle();
  try {
    return await appeler(action, methode, corps, s?.jeton);
  } catch (e) {
    if (e.code === 'session') deconnecter();
    throw e;
  }
}
export async function moi() {
  const r = await avecSession('moi', 'GET');
  garder({ ...sessionActuelle(), client: r.client });
  return r;
}
export const envoyerDonnees = (d) => avecSession('donnees', 'PUT', d);
export async function changerOffres(offres) {
  const r = await avecSession('consentement', 'PUT', { offres: offres === true });
  garder({ ...sessionActuelle(), client: r.client });
  return r.client;
}
export async function supprimerCompte(motDePasse) {
  const r = await avecSession('suppression', 'POST', { motDePasse });
  deconnecter();
  return r;
}
