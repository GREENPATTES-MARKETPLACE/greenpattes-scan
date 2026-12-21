// Produits d'autres marques relevés un par un sur le site du fabricant (public/releves.json) : adresse de la page et date gardées.
// Les bases ouvertes n'ont presque pas de soins pour animaux. Mêmes règles que tous les autres produits, jamais de lien de vente.
// La composition est recopiée telle quelle : une liste incomplète reste incomplète, et le produit n'a alors pas de note.
const FIL = { Shampoings: 'Toilettage, Shampoings et soins du pelage' };
const ANIMAL = { chien: 'Chien', chat: 'Chat', cheval: 'Cheval' };

/** Ligne du fichier → produit au format du moteur de notation. */
export function depuisReleve(p, maj) {
  return {
    code: p.code || p.id, releve: p.id, source: 'releve', releveLe: maj, revendeur: !!p.revendeur, name: p.name, brand: p.brand, quantity: p.quantity || '',
    species: p.especes[0], especes: p.especes, family: 'soins',
    categories: `${ANIMAL[p.especes[0]]}, Hygiène et soins, ${FIL[p.rayon] || `Soins et hygiène, ${p.rayon}`}`,
    ingredientsText: p.ingredientsText, melange: p.melange || '', analysis: {}, manufacturingPlaces: p.pays || '', url: p.url, image: '', additivesTags: [], labels: '', packaging: '',
  };
}
export const listeReleves = (d) => (d?.produits || []).map((p) => depuisReleve(p, d.maj));

let charge = null;
export function produitsReleves() {
  if (!charge) {
    charge = fetch('./releves.json').then((r) => (r.ok ? r.json() : null)).then(listeReleves).catch(() => []).then((l) => { if (!l.length) charge = null; return l; });
  }
  return charge;
}
export const produitReleve = async (id) => (await produitsReleves()).find((p) => p.code === id || p.releve === id) || null;
