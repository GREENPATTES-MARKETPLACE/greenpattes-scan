// Reconnaissance tolérante de la race saisie librement dans le questionnaire de l'animal :
// « labrador », « berger allemend », « MAINE COON » → nom de la liste de rules.js,
// pour préremplir les caractéristiques. Saisie non reconnue : gardée telle quelle.
import rules from '../scoring/rules.js';
import { sansAccent, distance } from '../data/correction.js';

const norm = (s) => sansAccent(s).replace(/[().,;:!?]/g, ' ').replace(/\s+/g, ' ').trim();
const colle = (s) => s.replace(/\s/g, '');

/** Nom de race de la liste correspondant à la saisie, ou null si rien de sûr. */
export function trouverRace(espece, saisie) {
  const races = rules.profil.races[espece];
  const n = norm(saisie);
  if (!races || n.length < 2) return null;
  const noms = Object.keys(races);
  const formes = noms.map((nom) => ({ nom, n: norm(nom) }));

  // 1. Nom exact (sans accents, majuscules ni espaces) ou nom courant connu
  const exact = formes.find((f) => f.n === n || colle(f.n) === colle(n));
  if (exact) return exact.nom;
  const courants = rules.profil.racesNomsCourants?.[espece] || {};
  const courant = courants[n] || courants[colle(n)];
  if (courant && races[courant]) return courant;

  const unique = (liste) => (new Set(liste).size === 1 ? liste[0] : null);
  if (n.length >= 4) {
    // 2. Début du nom (« golden ret ») ou groupe de mots entiers contenu dans le nom (« pyrenees »)
    const debut = unique(formes.filter((f) => f.n.startsWith(n)).map((f) => f.nom));
    if (debut) return debut;
    const mots = unique(formes.filter((f) => ` ${f.n} `.includes(` ${n} `)).map((f) => f.nom));
    if (mots) return mots;
  }
  if (n.length >= 5) {
    // 3. Faute de frappe : une lettre (deux au-delà de 8 lettres) sur le nom ou un nom courant
    const tol = n.length >= 9 ? 2 : 1;
    const proches = [
      ...formes.filter((f) => distance(n, f.n) <= tol).map((f) => f.nom),
      ...Object.entries(courants).filter(([c, nom]) => races[nom] && c.length >= 5 && distance(n, c) <= tol).map(([, nom]) => nom),
    ];
    const proche = unique(proches);
    if (proche) return proche;
  }
  return null;
}
