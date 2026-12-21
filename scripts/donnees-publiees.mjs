// Garde-fous des données publiées chaque nuit avec l'appli (rappels RappelConso, catalogue GREENPATTES).
// Une lecture ratée ou incomplète (site injoignable, page bloquée) ne doit jamais remplacer
// la dernière liste publiée par une liste vide ou tronquée : l'appli garderait des alertes manquantes.
import { existsSync, readFileSync } from 'node:fs';

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch avec délai maximal et nouvelles tentatives espacées (erreur réseau, 429, 5xx). */
export async function lireAvecReessais(url, options = {}, { essais = 3, delaiMs = 60000, attenteMs = 15000, fetchFn = fetch } = {}) {
  let derniere;
  for (let essai = 1; essai <= essais; essai += 1) {
    try {
      const r = await fetchFn(url, { ...options, signal: AbortSignal.timeout(delaiMs) });
      if (r.ok) return r;
      derniere = new Error(`${r.status} ${url}`);
      if (r.status !== 429 && r.status < 500) throw derniere;
    } catch (e) {
      derniere = e;
      if (/^4\d\d /.test(e.message) && !/^429 /.test(e.message)) throw e;
    }
    if (essai < essais) {
      console.log(`  essai ${essai} échoué (${derniere.message}), nouvel essai…`);
      await pause(attenteMs * essai);
    }
  }
  throw derniere;
}

/** Lit le fichier déjà présent (repris du dernier déploiement), ou null. */
export function lirePrecedent(chemin) {
  if (!existsSync(chemin)) return null;
  try { return JSON.parse(readFileSync(chemin, 'utf8')); } catch { return null; }
}

/**
 * Faut-il publier la nouvelle liste ? Non si elle compte moins de `part` (50 % par défaut)
 * des éléments de la liste précédente : lecture probablement incomplète, on garde l'ancienne.
 */
export function nouvelleListeAcceptable(nbAncien, nbNouveau, part = 0.5) {
  if (!nbAncien) return true;
  return nbNouveau >= Math.ceil(nbAncien * part);
}

/**
 * Le fichier publié a-t-il déjà été lu aujourd'hui (date UTC) ? Sert aux lectures de rattrapage de la nuit :
 * si la première lecture a abouti, la boutique n'est pas parcourue une seconde fois.
 */
export function dejaLuAujourdhui(maj, maintenant = new Date()) {
  return typeof maj === 'string' && maj === maintenant.toISOString().slice(0, 10);
}
