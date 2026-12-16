// État de l'appli conservé sur l'appareil : animal actif, historique des scans.
import { lire, ecrire } from './stockage.js';
import rules from '../scoring/rules.js';

const MAX_HISTORIQUE = 30;

export function profilActif() {
  const profils = lire('gp-profils', []);
  if (profils.length) return profils[0];
  const espece = lire('gp-espece', 'chien');
  const sp = rules.species[espece] ? espece : 'chien';
  return { name: `votre ${rules.species[sp].label.toLowerCase()}`, species: sp, generique: true };
}

export function choisirEspece(espece) { ecrire('gp-espece', espece); }

export function historique() { return lire('gp-historique', []); }

export function ajouterHistorique(entree) {
  const h = historique().filter((e) => e.code !== entree.code);
  h.unshift({ ...entree, t: Date.now() });
  ecrire('gp-historique', h.slice(0, MAX_HISTORIQUE));
}
