// Stockage local tolérant : l'appli fonctionne même si le navigateur refuse le stockage (navigation privée).
const memoire = new Map();

export function lire(cle, defaut) {
  try {
    const v = localStorage.getItem(cle);
    return v === null ? (memoire.has(cle) ? memoire.get(cle) : defaut) : JSON.parse(v);
  } catch {
    return memoire.has(cle) ? memoire.get(cle) : defaut;
  }
}

export function ecrire(cle, valeur) {
  memoire.set(cle, valeur);
  try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* mémoire seulement */ }
}
