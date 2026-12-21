// Rayons des classements : mêmes animaux, mêmes titres et même ordre que le menu de greenpattes.com (lu le 21/12/2026).
// - `cat` : classement par score (bases ouvertes + catalogue), `format` : croquettes ou pâtées seulement ;
// - sans `cat` : produits du catalogue greenpattes.com rangés dans ce rayon (accessoires, soins, compléments).
// Le menu n'a pas de sous-rayon pour cheval, rongeurs, oiseaux, poissons et reptiles : on y sépare aliments, soins et accessoires.
import { sansAccent } from './correction.js';

const slug = (s) => sansAccent(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const R = (libelle, sous) => ({ libelle, sous });
const TOILETTE = ['Brosses et peignes', 'Shampoings et soins du pelage', 'Dents', 'Oreilles', 'Yeux', 'Peau'];
const aliments = (e) => R('Alimentation', [
  { libelle: 'Croquettes', cat: `${e}-alimentation`, format: 'sec' },
  { libelle: 'Pâtées et nourriture humide', cat: `${e}-alimentation`, format: 'humide' },
  { libelle: 'Friandises', cat: `${e}-friandises` },
  'Compléments alimentaires', 'Gamelles et accessoires repas',
  { libelle: 'Tous les aliments', id: `${e}-alimentation`, cat: `${e}-alimentation` },
]);
const simple = (e, autres = []) => [
  R('Alimentation', [{ libelle: 'Aliments', id: `${e}-alimentation`, cat: `${e}-alimentation` }, ...autres]),
  R('Soins et accessoires', [{ libelle: 'Hygiène et soins', famille: 'soins' }, { libelle: 'Accessoires', famille: 'jouets' }]),
];

const MENU_BRUT = [
  { id: 'chien', libelle: 'Chien', rayons: [
    aliments('chien'),
    R('Hygiène et soins', [...TOILETTE, 'Pattes', 'Antiparasitaires naturels', 'Bien-être et apaisement']),
    R('Promenade', ['Harnais', 'Colliers et bandanas', 'Médailles d’identification', 'Laisses et longes', 'Muselières', 'Sacs à friandises', 'Sacs à déjections', 'Sécurité et visibilité']),
    R('Voyage et transport', ['Sacs et caisses de transport', 'Accessoires de voyage']),
    R('Jouets et mastication', ['Jouets d’occupation', 'Peluches', 'Balles', 'Cordes', 'Mastication naturelle']),
    R('Couchage', ['Couchage']),
  ] },
  { id: 'chat', libelle: 'Chat', rayons: [
    aliments('chat'),
    R('Hygiène et soins', [...TOILETTE, 'Antiparasitaires naturels', { libelle: 'Litières', id: 'chat-litieres', cat: 'chat-litieres' }, 'Bien-être et apaisement']),
    R('Sorties', ['Harnais', 'Colliers et bandanas', 'Médailles d’identification', 'Laisses et longes', 'Sécurité et visibilité']),
    R('Voyage et transport', ['Sacs et caisses de transport', 'Accessoires de voyage']),
    R('Jeux et jouets', ['Jouets d’occupation', 'Cannes à pêche', 'Balles', 'Peluches', 'Herbe à chat']),
    R('Habitat', ['Couchage', 'Griffoirs', 'Bac à litière', 'Arbres à chat', 'Enrichissement de l’habitat']),
  ] },
  { id: 'cheval', libelle: 'Cheval', rayons: simple('cheval', ['Compléments alimentaires']) },
  { id: 'rongeur', libelle: 'Rongeurs', aussi: ['lapin', 'cobaye', 'chinchilla'], rayons: simple('rongeur', [{ libelle: 'Aliments pour lapin', id: 'lapin-alimentation', cat: 'lapin-alimentation' }]) },
  { id: 'oiseau', libelle: 'Oiseaux', rayons: simple('oiseau') },
  { id: 'poisson', libelle: 'Poissons', rayons: simple('poisson') },
  { id: 'reptile', libelle: 'Reptiles', rayons: simple('reptile') },
];

export const MENU = MENU_BRUT.map((a) => ({
  ...a,
  rayons: a.rayons.map((r) => {
    const sous = r.sous.map((s) => (typeof s === 'string' ? { libelle: s } : s)).map((s) => ({ ...s, id: s.id || `${a.id}-${slug(s.libelle)}`, espece: a.id, animal: a.libelle, rayon: r.libelle }));
    // « Tout voir » : seulement pour les rayons du catalogue qui ont plusieurs sous-rayons
    const duCatalogue = sous.filter((s) => !s.cat && !s.famille);
    if (duCatalogue.length > 1 && r.libelle !== 'Alimentation') sous.push({ libelle: 'Tout voir', id: `${a.id}-${slug(r.libelle)}`, espece: a.id, animal: a.libelle, rayon: r.libelle, tous: duCatalogue.map((s) => s.libelle) });
    return { libelle: r.libelle, sous };
  }),
}));

export const RAYONS = MENU.flatMap((a) => a.rayons.flatMap((r) => r.sous));
export const rayonParId = (id) => RAYONS.find((r) => r.id === id) || null;
/** Animal du menu pour une espèce de profil (lapin, cobaye… → Rongeurs). */
export const animalDuMenu = (espece) => MENU.find((a) => a.id === espece || a.aussi?.includes(espece)) || null;

/** Le produit du catalogue est-il rangé dans ce rayon ? `especes` : toutes les espèces annoncées par le produit. */
export function dansRayon(produit, rayon, especes = [produit.species]) {
  if (!especes.includes(rayon.espece)) return false;
  if (rayon.famille) return produit.family === rayon.famille;
  if (rayon.cat) return false;
  const fil = String(produit.categories || '').split(', ').map(slug);
  const titres = rayon.tous ? [rayon.rayon, ...rayon.tous] : [rayon.libelle];
  return titres.some((t) => fil.includes(slug(t)));
}
