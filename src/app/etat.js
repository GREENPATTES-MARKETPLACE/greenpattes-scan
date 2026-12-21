// État de l'appli conservé sur l'appareil : profils d'animaux, historique des scans.
import { lire, ecrire } from './stockage.js';
import { signalerChangement } from './synchro.js';

import { estPremium } from './premium-api.js';

export const MAX_HISTORIQUE_GRATUIT = 30;
const MAX_HISTORIQUE_PREMIUM = 1000;
export const MAX_PROFILS_GRATUIT = 1;
/** Nombre d'animaux possible : 1 en gratuit, illimité en Premium. */
export const maxProfils = () => (estPremium() ? Infinity : MAX_PROFILS_GRATUIT);
export const maxHistorique = () => (estPremium() ? MAX_HISTORIQUE_PREMIUM : MAX_HISTORIQUE_GRATUIT);

export function profils() { return lire('gp-profils', []); }

/** Profil de l'animal actif, ou null si aucun animal n'est enregistré. */
export function profilActif() {
  const liste = profils();
  if (!liste.length) return null;
  const id = lire('gp-profil-actif', liste[0].id);
  return liste.find((p) => p.id === id) || liste[0];
}

export function profilParId(id) { return profils().find((p) => p.id === id) || null; }

export function enregistrerProfil(profil) {
  const liste = profils();
  const i = liste.findIndex((p) => p.id === profil.id);
  const actif = profilActif()?.id;
  if (i >= 0) liste[i] = profil;
  else {
    if (liste.length >= maxProfils()) throw new Error('limite');
    profil.id = profil.id || `a${Date.now().toString(36)}`;
    liste.push(profil);
  }
  ecrire('gp-profils', liste);
  // Un nouvel animal devient l'animal actif. Modifier un profil ne change pas l'animal choisi.
  ecrire('gp-profil-actif', i >= 0 && actif ? actif : profil.id);
  signalerChangement();
  return profil;
}

/** Choisit l'animal pour lequel les fiches, les listes et le comparateur sont analysés. */
export function choisirProfil(id) { if (profilParId(id)) ecrire('gp-profil-actif', id); return profilActif(); }

export function supprimerProfil(id) {
  ecrire('gp-profils', profils().filter((p) => p.id !== id));
  signalerChangement();
}

export function historique() { return lire('gp-historique', []); }

// Produits scannés, gardés seulement sur ce téléphone pour vérifier les rappels officiels : même liste en gratuit et en
// Premium (l'historique affiché, lui, est limité à 30 en gratuit). Effacée avec l'historique.
const MAX_SCANNES = 1000;
const scannes = () => lire('gp-scannes', []);
/** Favoris, historique et produits scannés : tout ce qui est comparé aux rappels officiels. */
export const produitsSuivis = () => [...favoris(), ...historique(), ...scannes()];

export function effacerHistorique() { ecrire('gp-historique', []); ecrire('gp-scannes', []); signalerChangement(); }

export function ajouterHistorique(entree) {
  const h = historique().filter((e) => e.code !== entree.code);
  h.unshift({ ...entree, t: Date.now() });
  ecrire('gp-scannes', [{ code: entree.code, name: entree.name || '' }, ...scannes().filter((e) => e.code !== entree.code)].slice(0, MAX_SCANNES));
  ecrire('gp-historique', h.slice(0, maxHistorique()));
  signalerChangement();
}

/** « 4 ans », « 7 mois », « 1 an » */
export function ageTexte(mois) {
  if (!Number.isFinite(mois)) return '';
  if (mois < 24 && mois % 12 !== 0) return `${mois} mois`;
  const ans = Math.floor(mois / 12);
  return `${ans} an${ans > 1 ? 's' : ''}`;
}

// Favoris (sur l'appareil, synchronisés avec le compte)
export function favoris() { return lire('gp-favoris', []); }
export function estFavori(code) { return favoris().some((f) => f.code === code); }
export function basculerFavori(entree) {
  const f = favoris();
  const i = f.findIndex((e) => e.code === entree.code);
  if (i >= 0) f.splice(i, 1); else f.unshift({ ...entree, t: Date.now() });
  ecrire('gp-favoris', f);
  signalerChangement();
  return i < 0;
}
export function introVue() { return lire('gp-intro-vue', false); }
export function marquerIntroVue() { ecrire('gp-intro-vue', true); }

// Comparateur (Premium) : jusqu'à 3 produits, gardés sur le téléphone
export const MAX_COMPARAISON = 3;
export function comparaison() { return lire('gp-comparer', []); }
export function dansComparaison(code) { return comparaison().includes(code); }
/** Ajoute un produit ; renvoie false si le comparateur est déjà plein. */
export function ajouterComparaison(code) {
  const c = comparaison();
  if (c.includes(code)) return true;
  if (c.length >= MAX_COMPARAISON) return false;
  ecrire('gp-comparer', [...c, code]);
  return true;
}
export function retirerComparaison(code) { ecrire('gp-comparer', comparaison().filter((c) => c !== code)); }
export function definirComparaison(codes) { ecrire('gp-comparer', [...new Set(codes)].slice(0, MAX_COMPARAISON)); }
