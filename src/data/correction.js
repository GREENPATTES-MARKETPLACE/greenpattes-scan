// Recherche tolérante aux fautes : correction des mots proches d'une marque ou d'un mot courant.
// Fonctions pures (testées dans test/recherche.test.js). Aucune préférence de marque : la liste sert seulement à corriger l'orthographe.

export const VOCABULAIRE = [
  // Marques fréquentes en France (alimentation, soins, accessoires)
  'whiskas', 'purina', 'royal canin', 'pedigree', 'felix', 'gourmet', 'sheba', 'friskies', 'ultima', 'affinity', 'hills', 'orijen', 'acana',
  'edgard cooper', 'vitakraft', 'versele laga', 'tetra', 'trixie', 'perfect fit', 'brekkies', 'cesar', 'catisfactions', 'dreamies', 'kitekat',
  'frolic', 'canaillou', 'fido', 'proplan', 'eukanuba', 'josera', 'carnilove', 'applaws', 'almo nature', 'schesir', 'animonda', 'wolfsblut',
  'concept for life', 'virbac', 'beaphar', 'vetocanis', 'zolux', 'flamingo', 'kong', 'tropiclean', 'hami form', 'nutrivet', 'dentalife', 'dentastix',
  'monge', 'farmina', 'lily kitchen', 'nature menu', 'wild freedom', 'happy dog', 'happy cat', 'bozita', 'catsan', 'tigerino', 'sanicat',
  // Mots courants
  'croquettes', 'patee', 'terrine', 'friandises', 'litiere', 'shampooing', 'chaton', 'chiot', 'senior', 'sterilise', 'saumon', 'poulet',
  'chat', 'chats', 'chien', 'chiens', 'adulte', 'adult', 'kitten', 'puppy', 'junior', 'mini', 'maxi', 'light', 'sachet', 'sachets', 'pour', 'avec', 'sans', 'cereales',
  'boeuf', 'agneau', 'canard', 'dinde', 'lapin', 'cobaye', 'rongeur', 'oiseau', 'poisson', 'cheval', 'perruche', 'hamster', 'graines', 'foin',
];
// Fautes d'usage (formes correctes mais peu présentes dans les bases)
const SYNONYMES = { shampoing: 'shampooing', shampoings: 'shampooing', litieres: 'litiere', croquette: 'croquettes', friandise: 'friandises', patees: 'patee' };

export const sansAccent = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’-]/g, ' ').replace(/\s+/g, ' ').trim();

/** Distance d'édition (insertion, suppression, substitution, inversion de deux lettres voisines). */
export function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

const tolerance = (n) => (n >= 7 ? 2 : n >= 4 ? 1 : 0);
// Mots simples du vocabulaire (« royal canin » → « royal », « canin ») : correction mot par mot
const MOTS = [...new Set(VOCABULAIRE.flatMap((v) => v.split(' ')))].filter((m) => m.length >= 4);

/** Requête corrigée (ou la même si rien n'est à corriger). */
export function corrigerRequete(texte) {
  return sansAccent(texte).split(' ').map((mot) => {
    if (SYNONYMES[mot]) return SYNONYMES[mot];
    if (mot.length < 4 || MOTS.includes(mot) || /\d/.test(mot)) return mot;
    let meilleur = null, dMin = Infinity;
    for (const v of MOTS) {
      if (Math.abs(v.length - mot.length) > 2) continue;
      const d = distance(mot, v);
      if (d < dMin) { dMin = d; meilleur = v; }
    }
    return meilleur && dMin <= tolerance(mot.length) ? meilleur : mot;
  }).join(' ');
}
