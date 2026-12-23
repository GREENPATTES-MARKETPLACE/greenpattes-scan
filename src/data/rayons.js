// Rayons des classements : mêmes animaux, mêmes titres et même ordre que le menu de greenpattes.com (lu le 21/12/2026).
// Un rayon s'ouvre sur « Tout » (« Tous les repas » pour les aliments : friandises et repas n'ont pas la même grille), puis on affine avec ses sous-rayons, sans changer de page.
// - `cat` : classement par score (bases ouvertes + catalogue), `format` : croquettes ou pâtées seulement ;
// - sans `cat` : produits du catalogue greenpattes.com rangés dans ce rayon (accessoires, soins, aliments complémentaires).
// Le menu n'a pas de sous-rayon pour cheval, rongeurs, oiseaux, poissons et reptiles : on y sépare aliments, soins et accessoires.
import { sansAccent } from './correction.js';

const slug = (s) => sansAccent(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const R = (libelle, icone, sous, resume) => ({ libelle, icone, sous, resume });
const TOILETTE = ['Brosses et peignes', 'Shampoings et soins du pelage', 'Dents', 'Oreilles', 'Yeux', 'Peau'];
// Terme légal pour les animaux (règlement (CE) n° 767/2009) : « aliment complémentaire ». `anciens` : titre du menu de la boutique au 21/12/2026.
const COMPLEMENTAIRES = { libelle: 'Aliments complémentaires', anciens: ['Compléments alimentaires'] }; // lu-etiquette
const aliments = (e) => R('Alimentation', 'alimentation', [
  { libelle: 'Tous les repas', id: `${e}-alimentation`, cat: `${e}-alimentation` },
  { libelle: 'Croquettes', cat: `${e}-alimentation`, format: 'sec' },
  { libelle: 'Pâtées et nourriture humide', cat: `${e}-alimentation`, format: 'humide' },
  { libelle: 'Friandises', cat: `${e}-friandises` },
  COMPLEMENTAIRES, 'Gamelles et accessoires repas',
], 'Croquettes, pâtées, friandises');
// `friandises` : sous-rayon des friandises (classement par score), pour les animaux dont les bases ouvertes en ont de notées
const FRIANDISES = (e, libelle = 'Friandises') => ({ libelle, id: `${e}-friandises`, cat: `${e}-friandises` });
const simple = (e, autres = []) => [
  R('Alimentation', 'alimentation', [{ libelle: e === 'rongeur' ? 'Rongeurs' : 'Aliments', id: `${e}-alimentation`, cat: `${e}-alimentation` }, ...autres], autres.some((s) => s.cat?.endsWith('-friandises')) ? 'Aliments, friandises' : 'Aliments'),
  R('Hygiène et soins', 'soins', [{ libelle: 'Tout', id: `${e}-hygiene-et-soins`, famille: 'soins' }], 'Shampoings, soins'),
  R('Accessoires', 'jouets', [{ libelle: 'Tout', id: `${e}-accessoires`, famille: 'jouets' }], 'Accessoires et jouets'),
];

const MENU_BRUT = [
  { id: 'chien', libelle: 'Chien', rayons: [
    aliments('chien'),
    R('Hygiène et soins', 'soins', [...TOILETTE, 'Pattes', 'Antiparasitaires naturels', 'Bien-être et apaisement'], 'Shampoings, brosses, dents, oreilles'),
    R('Promenade', 'promenade', ['Harnais', 'Colliers et bandanas', 'Médailles d’identification', 'Laisses et longes', 'Muselières', 'Sacs à friandises', 'Sacs à déjections', 'Sécurité et visibilité'], 'Harnais, colliers, laisses'),
    R('Voyage et transport', 'voyage', ['Sacs et caisses de transport', 'Accessoires de voyage'], 'Sacs et caisses de transport'),
    R('Jouets et mastication', 'jouets', ['Jouets d’occupation', 'Peluches', 'Balles', 'Cordes', 'Mastication naturelle'], 'Balles, peluches, cordes'),
    R('Couchage', 'couchage', ['Couchage'], 'Paniers, coussins, tapis'),
  ] },
  { id: 'chat', libelle: 'Chat', rayons: [
    aliments('chat'),
    R('Hygiène et soins', 'soins', [...TOILETTE, 'Antiparasitaires naturels', { libelle: 'Litières', id: 'chat-litieres', cat: 'chat-litieres' }, 'Bien-être et apaisement'], 'Litières, shampoings, brosses'),
    R('Sorties', 'promenade', ['Harnais', 'Colliers et bandanas', 'Médailles d’identification', 'Laisses et longes', 'Sécurité et visibilité'], 'Colliers, harnais, laisses'),
    R('Voyage et transport', 'voyage', ['Sacs et caisses de transport', 'Accessoires de voyage'], 'Sacs et caisses de transport'),
    R('Jeux et jouets', 'jouets', ['Jouets d’occupation', 'Cannes à pêche', 'Balles', 'Peluches', 'Herbe à chat'], 'Balles, peluches, herbe à chat'),
    R('Habitat', 'couchage', ['Couchage', 'Griffoirs', 'Bac à litière', 'Arbres à chat', 'Enrichissement de l’habitat'], 'Couchage, griffoirs, bacs à litière'),
  ] },
  { id: 'cheval', libelle: 'Cheval', rayons: simple('cheval', [FRIANDISES('cheval'), COMPLEMENTAIRES]) },
  { id: 'rongeur', libelle: 'Lapins et rongeurs', aussi: ['lapin', 'cobaye', 'chinchilla'], rayons: simple('rongeur', [{ libelle: 'Lapin', id: 'lapin-alimentation', cat: 'lapin-alimentation' }, FRIANDISES('rongeur', 'Friandises rongeurs'), FRIANDISES('lapin', 'Friandises lapin')]) },
  { id: 'oiseau', libelle: 'Oiseaux', rayons: simple('oiseau', [FRIANDISES('oiseau')]) },
  { id: 'poisson', libelle: 'Poissons', rayons: simple('poisson') },
  { id: 'reptile', libelle: 'Reptiles', rayons: simple('reptile') },
];

export const MENU = MENU_BRUT.map((a) => ({
  ...a,
  rayons: a.rayons.map((r) => {
    const id = `${a.id}-${slug(r.libelle)}`;
    const sous = r.sous.map((s) => (typeof s === 'string' ? { libelle: s } : s)).map((s) => ({ ...s, id: s.id || `${a.id}-${slug(s.libelle)}`, espece: a.id }));
    // « Tout » pour les rayons du catalogue : le rayon entier et chacun de ses sous-rayons
    if (sous[0].libelle !== 'Tout' && !sous[0].cat && sous.length > 1) sous.unshift({ libelle: 'Tout', id, espece: a.id, titres: [r.libelle, ...sous.filter((s) => !s.cat).flatMap((s) => [s.libelle, ...(s.anciens || [])])] });
    return { ...r, id, espece: a.id, animal: a.libelle, sous };
  }),
}));

export const RAYONS = MENU.flatMap((a) => a.rayons);
export const SOUS_RAYONS = RAYONS.flatMap((r) => r.sous);
/** { rayon, sous } pour l'identifiant d'un rayon ou d'un sous-rayon, ou null. */
export function trouverRayon(id) {
  for (const rayon of RAYONS) { const sous = rayon.sous.find((s) => s.id === id); if (sous) return { rayon, sous }; }
  const rayon = RAYONS.find((r) => r.id === id);
  return rayon ? { rayon, sous: rayon.sous[0] } : null;
}
/** Animal du menu pour une espèce de profil (lapin, cobaye… → Rongeurs). */
export const animalDuMenu = (espece) => MENU.find((a) => a.id === espece || a.aussi?.includes(espece)) || null;

/** Le produit du catalogue est-il rangé dans ce sous-rayon ? `especes` : toutes les espèces annoncées par le produit. */
export function dansRayon(produit, sous, especes = [produit.species]) {
  if (!sous || sous.cat || !especes.includes(sous.espece)) return false;
  if (sous.famille) return produit.family === sous.famille;
  const fil = String(produit.categories || '').split(', ').map(slug);
  return (sous.titres || [sous.libelle, ...(sous.anciens || [])]).some((t) => fil.includes(slug(t)));
}
