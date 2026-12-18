// Stockage local tolérant : l'appli fonctionne même si le navigateur refuse le stockage (navigation privée).
const memoire = new Map();

export function lire(cle, defaut) {
  try {
    const v = localStorage.getItem(cle);
    // Le stockage fonctionne : il fait foi (la mémoire ne sert que s'il est indisponible)
    return v === null ? defaut : JSON.parse(v);
  } catch {
    return memoire.has(cle) ? memoire.get(cle) : defaut;
  }
}

// Copies locales des bases ouvertes, reconstruites au besoin : on peut les effacer pour faire de la place
// (le compte, les animaux, l'historique et les favoris passent toujours avant).
const CACHES = /^gp-(alt\d*|classement\d*|besoin\d*|cache-produits(-\d+)?|catalogue)(-|$)/;

/** Efface les copies locales reconstructibles (toutes, ou seulement les anciennes versions si `garder` est donné). */
export function purgerCaches(garder = null) {
  try {
    const cles = [];
    for (let i = 0; i < localStorage.length; i++) cles.push(localStorage.key(i));
    for (const c of cles) if (c && CACHES.test(c) && !(garder && garder.test(c))) localStorage.removeItem(c);
  } catch { /* stockage indisponible */ }
}

export function ecrire(cle, valeur) {
  memoire.set(cle, valeur);
  const texte = JSON.stringify(valeur);
  try { localStorage.setItem(cle, texte); return; } catch { /* stockage plein ou indisponible */ }
  // Stockage plein : on libère les copies locales des bases ouvertes, puis on réessaie (une donnée de l'utilisateur ne doit jamais être perdue)
  if (CACHES.test(cle)) return; // un cache trop gros reste en mémoire seulement
  purgerCaches();
  try { localStorage.setItem(cle, texte); } catch { /* mémoire seulement */ }
}
