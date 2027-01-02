// Recherche par nom et classements par catégorie, à partir des bases ouvertes.
import { normalizeOff } from './normalize.js';
import { analyze, statutCourt, usageAnnonce, findWords, norm, stadeDeVie, stadeConvient, annonceNac } from '../scoring/engine.js';
import { lireAnalyse } from '../scoring/lecture-analyse.js';
import rules from '../scoring/rules.js';
import { badgesDe } from '../scoring/badges.js';
import { lire, ecrire } from '../app/stockage.js';
import { rechercherGreenpattes, produitsGreenpattes } from './greenpattes.js';
import { produitsReleves } from './releves.js';
import { corrigerRequete, sansAccent, VOCABULAIRE } from './correction.js';
import { produitsEnCache } from './products.js';
import { dansRayon, SOUS_RAYONS } from './rayons.js';

// Relecture du 30/12 : un ingrédient illisible empêche de vérifier les allergies. Le produit n'est jamais proposé comme « sans alerte ».
// Contre-relecture du 30/12 : un « Attention » ou « À vérifier » de l'analyse pour l'animal (protéines trop basses…) écarte aussi le produit.
const allergieIncertaine = (a) => ['attention', 'verif'].includes(a?.pourAnimal?.verdict) || (a?.pourAnimal?.lignes || []).some((l) => /allergies/i.test(l.titre || '') && ['inconnu', 'verif', 'attention'].includes(l.etat));

const BASES = {
  opff: 'https://world.openpetfoodfacts.org',
  opf: 'https://world.openproductsfacts.org',
};
const CHAMPS = 'code,lang,product_name,product_name_fr,product_name_en,generic_name,generic_name_fr,brands,quantity,image_front_small_url,categories,categories_tags,ingredients_text,ingredients_text_fr,additives_tags,nutriments,nutrition,labels,labels_tags,packaging,packaging_tags,origins,manufacturing_places,manufacturing_places_tags';

/** Catégories proposées dans les classements (espèce, famille, base et étiquettes Open Food Facts). */
export const CATEGORIES = [
  { id: 'chat-alimentation', espece: 'chat', famille: 'alimentation', libelle: 'Aliments pour chat', base: 'opff', tags: ['en:cat-food'] },
  { id: 'chien-alimentation', espece: 'chien', famille: 'alimentation', libelle: 'Aliments pour chien', base: 'opff', tags: ['en:dog-food'] },
  { id: 'chat-friandises', espece: 'chat', famille: 'friandises', libelle: 'Friandises pour chat', base: 'opff', tags: ['en:cat-treats', 'en:cat-food'] },
  { id: 'chien-friandises', espece: 'chien', famille: 'friandises', libelle: 'Friandises pour chien', base: 'opff', tags: ['en:dog-food'] },
  { id: 'chat-litieres', espece: 'chat', famille: 'litieres', libelle: 'Litières pour chat', base: 'opf', tags: ['en:cat-litter', 'en:pet-litter'], note: 'Comprend les litières « pour animaux familiers » dont l\'étiquette ne précise pas l\'espèce. Celles annoncées pour une autre espèce sont exclues.' },
  // Autres animaux : très peu de fiches complètes vendues en France dans les bases ouvertes. Les fiches de tous les pays
  // sont donc lues (`monde`), sinon ces rayons restaient vides. Leurs friandises sont triées par le moteur, comme pour le chien.
  { id: 'lapin-alimentation', espece: 'lapin', famille: 'alimentation', libelle: 'Aliments pour lapin', base: 'opff', tags: ['en:rabbit-food'], monde: true },
  { id: 'lapin-friandises', espece: 'lapin', famille: 'friandises', libelle: 'Friandises pour lapin', base: 'opff', tags: ['en:rabbit-food'], monde: true },
  { id: 'rongeur-alimentation', espece: 'rongeur', famille: 'alimentation', libelle: 'Aliments pour rongeurs', base: 'opff', tags: ['en:rodent-food'], monde: true },
  { id: 'rongeur-friandises', espece: 'rongeur', famille: 'friandises', libelle: 'Friandises pour rongeurs', base: 'opff', tags: ['en:rodent-food'], monde: true },
  { id: 'oiseau-alimentation', espece: 'oiseau', famille: 'alimentation', libelle: 'Aliments pour oiseaux', base: 'opff', tags: ['en:bird-food'], monde: true },
  { id: 'oiseau-friandises', espece: 'oiseau', famille: 'friandises', libelle: 'Friandises pour oiseaux', base: 'opff', tags: ['en:bird-food'], monde: true },
  { id: 'poisson-alimentation', espece: 'poisson', famille: 'alimentation', libelle: 'Aliments pour poissons', base: 'opff', tags: ['en:fish-food'], monde: true },
  { id: 'reptile-alimentation', espece: 'reptile', famille: 'alimentation', libelle: 'Aliments pour reptiles', base: 'opff', tags: ['en:reptile-food', 'en:turtle-food'], monde: true },
  { id: 'cheval-alimentation', espece: 'cheval', famille: 'alimentation', libelle: 'Aliments pour chevaux', base: 'opff', tags: ['en:horse-food'], monde: true },
  { id: 'cheval-friandises', espece: 'cheval', famille: 'friandises', libelle: 'Friandises pour chevaux', base: 'opff', tags: ['en:horse-food'], monde: true },
];

/** Fiches de tous les pays pour les animaux autres que le chien et le chat (voir CATEGORIES). */
export const lireMonde = (espece) => Boolean(espece) && !['chien', 'chat'].includes(espece);

/**
 * Classement d'une famille pour l'espèce de l'animal actif (accueil) : celui de son espèce, sinon rien.
 * Sans animal renseigné : celui du chien (comme la page Classements), sinon le premier de la famille. Jamais une autre espèce que la sienne.
 */
export function categorieFamille(famille, espece) {
  if (espece) return CATEGORIES.find((c) => c.famille === famille && c.espece === espece) || null;
  return CATEGORIES.find((c) => c.famille === famille && c.espece === 'chien') || CATEGORIES.find((c) => c.famille === famille) || null;
}

// Nombre de pages de 100 produits lues pour un classement ou des alternatives (3 requêtes, sous la limite de 10 recherches par minute des bases ouvertes)
const PAGES_CATEGORIE = 3;
// Familles jamais notées sans composition (rules.minimumData)
const FAMILLES_COMPOSITION = Object.entries(rules.minimumData).filter(([, m]) => m.ingredients).map(([f]) => f);

async function lireJson(url, delai = 12000) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), delai);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    // 01/01 (soir) : la base a répondu, mais par un refus ou une page d'erreur. Le téléphone est donc connecté :
    // on ne lui dira pas « Hors connexion » (`repondu`).
    if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { repondu: true });
    try { return await r.json(); } catch { throw Object.assign(new Error('reponse-illisible'), { repondu: true }); }
  } finally { clearTimeout(minuteur); }
}

/**
 * Produits les plus scannés en France pour des étiquettes de catégorie : plusieurs pages de 100 lues en même temps
 * (l'API limite une page à 100 produits, et seule une fiche sur six environ est assez complète pour être notée).
 * `avecComposition` : seulement les fiches dont la composition est renseignée (deux fois plus de produits notés pour autant de requêtes).
 * Échoue seulement si aucune page n'a pu être lue ; une page en échec (limite de requêtes) est simplement ignorée.
 */
export async function plusScannes(base, tags, pages = PAGES_CATEGORIE, lecteur = lireJson, avecComposition = false, monde = false) {
  // Aliments et friandises : sans composition, pas de note ; on ne demande donc que les fiches qui en ont une
  const filtre = (avecComposition ? '&states_tags=en:ingredients-completed' : '') + (monde ? '' : '&countries_tags=en:france');
  const appels = Array.from({ length: pages }, (_, i) => lecteur(`${BASES[base]}/api/v2/search?categories_tags=${tags.join('|')}${filtre}&sort_by=unique_scans_n&page_size=100&page=${i + 1}&fields=${CHAMPS}`));
  const res = await Promise.allSettled(appels);
  const ok = res.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw res[0].reason;
  return ok.flatMap((r) => r.value?.products || []);
}

/**
 * Ajoute à une ligne la compatibilité avec l'animal actif (« Ne convient pas à … » / « À vérifier pour … »),
 * calculée avec exactement les mêmes règles que la fiche. Le score reste celui calculé sans profil.
 */
export function avecCompat(ligne, produit, profil) {
  if (!profil) return ligne;
  // Mêmes badges que l'encadré de la fiche (badgesDe), pas seulement la compatibilité (relecture du 30/12)
  try { return { ...ligne, ...badgesDe(analyze(produit, profil)), profil: profil.name }; } catch { return ligne; }
}
/**
 * Clé de doublon : même marque et même nom (accents et majuscules ignorés). Pour les litières, la composition compte
 * aussi : deux « Litière pour animaux familiers » de la même marque mais de matières différentes (argile, silice,
 * bentonite) restent deux produits distincts, et la matière est affichée dans la liste pour les distinguer.
 */
export function cleDoublon(p, famille = null) {
  if (famille !== 'litieres') return `${sansAccent(p.brand || '')}|${sansAccent(p.name || '')}`;
  const compo = sansAccent(p.ingredientsText || '').replace(/^(composants?|composition|ingredients?)\s*:?/, '').replace(/[^a-z0-9]/g, '').slice(0, 60);
  return `${sansAccent(p.brand || '')}|${sansAccent(p.name || '')}|${compo}`;
}
const cleDe = (x) => x.cle ?? cleDoublon(x);

/** Matières d'une litière lues dans sa composition, dans l'ordre (« argile », « silice »…), pour distinguer des noms identiques. */
export function matieresLitiere(p) {
  const t = norm(p.ingredientsText || '');
  return findWords(t, rules.litter.materials).sort((a, b) => t.search(norm(a)) - t.search(norm(b))).slice(0, 2).join(', ');
}

function noterProduit(produit, r = analyze(produit, null)) {
  return {
    detail: r.family === 'litieres' ? matieresLitiere(produit) : (r.matieres || []).map((m) => m.nom).slice(0, 3).join(', '),
    cle: cleDoublon(produit, r.family), especes: r.species ? [r.species, ...(r.alsoSpecies || [])] : [], code: produit.code, name: produit.name, brand: produit.brand, image: produit.image, species: r.species,
    score: r.score, color: r.level?.color, statut: statutCourt(r),
    source: produit.source, revendeur: !!produit.revendeur, famille: r.family, ...(r.additifLitiere ? { additifLitiere: true } : {}), horsAnimal: !!r.missing?.includes('notPet'), stade: stadeDeVie(produit, r.family),
  };
}

// Marques en plusieurs mots (« royal canin », « happy cat ») : leurs mots ne désignent pas l'espèce cherchée
const MARQUES_COMPOSEES = VOCABULAIRE.filter((m) => m.includes(' '));

/** Produit annoncé pour cette espèce, seule ou avec d'autres (« chien et chat »). */
const estPour = (p, espece) => (p.especes || [p.species]).includes(espece);

/** Espèce nommée dans la requête (« croquettes chien » → chien ; « royal canin » → aucune), ou null. */
export function especeDeRequete(texte) {
  let t = ` ${sansAccent(texte)} `;
  for (const m of MARQUES_COMPOSEES) t = t.split(` ${m} `).join('  ');
  for (const [id, sp] of Object.entries(rules.species)) {
    if (sp.words.some((w) => t.includes(` ${sansAccent(w)} `))) return id;
  }
  return null;
}

/** Fiches enregistrées sur ce téléphone dont la marque et le nom contiennent tous les mots de la requête. */
export function produitsLocaux(texte, copies = produitsEnCache()) {
  const mots = sansAccent(texte).split(/[^a-z0-9]+/).filter((m) => m.length > 1);
  if (!mots.length) return [];
  return copies.map((c) => c.produit)
    .filter((p) => p?.code && p.name && mots.every((m) => sansAccent(`${p.brand || ''} ${p.name}`).includes(m)));
}

/**
 * Recherche plein texte dans les deux bases (accents et majuscules ignorés par les bases), tolérante aux fautes :
 * la requête corrigée (« wiskas » → « whiskas ») est cherchée en même temps que la requête tapée.
 * Renvoie un tableau ; `corrigee` indique la requête corrigée quand elle diffère.
 */
const PAGE_RECHERCHE = 24;
// Mots de l'utilisateur et étiquettes anglaises des bases ouvertes
const SYNONYMES = { chien: ['dog'], chiens: ['dog'], chat: ['cat'], chats: ['cat'], croquette: ['dry'], croquettes: ['dry', 'croquette'], patee: ['wet'], patees: ['wet', 'patee'], litiere: ['litter'], litieres: ['litter', 'litiere'], friandise: ['treat'], friandises: ['treat', 'friandise'], shampoing: ['shampooing', 'shampoo'], shampooing: ['shampoing', 'shampoo'], shampoings: ['shampoing', 'shampooing', 'shampoo'], shampooings: ['shampoing', 'shampooing', 'shampoo'] };
const VIDES = new Set(['pour', 'au', 'aux', 'de', 'la', 'le', 'les', 'des', 'du', 'et', 'avec']);
/** Tous les mots de la requête sont-ils dans ce texte ? Mot entier ou début de mot (« chat » ne trouve pas « achat »). */
export function motsPresents(requete, texte) {
  const t = ` ${sansAccent(texte).replace(/[^a-z0-9]+/g, ' ')}`;
  const mots = sansAccent(requete).split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !VIDES.has(m));
  return mots.length > 0 && mots.every((m) => [m, ...(SYNONYMES[m] || [])].some((x) => t.includes(` ${x}`)));
}

/** Nombre de pages des bases ouvertes qu'on peut demander avec « Voir plus de résultats ». */
export const PAGES_MAX = 4;

export async function rechercher(texte, profil = null, pages = 1) {
  const taille = PAGE_RECHERCHE * Math.min(Math.max(1, Math.floor(pages) || 1), PAGES_MAX);
  const corrigee = corrigerRequete(texte);
  const requetes = [...new Set([texte.trim(), corrigee])];
  let coupee = false; // une base a rempli sa page : il y a sans doute d'autres produits
  const appels = requetes.flatMap((q) => Object.entries(BASES).map(async ([base, url]) => {
    const d = await lireJson(`${url}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=${taille}&fields=${CHAMPS}`);
    const lignes = (d.products || []).filter((p) => p.code && (p.product_name || p.product_name_fr))
      .map((p) => { const prod = normalizeOff(p, base); return avecCompat(noterProduit(prod), prod, profil); });
    // La suite des résultats n'intéresse que si cette page parle surtout d'animaux (« brosse » : surtout des brosses à dents)
    if (Number(d.count) > taille && lignes.filter((l) => !l.horsAnimal).length >= taille / 2) coupee = true;
    return lignes;
  }));
  const resultats = await Promise.allSettled(appels);
  const ok = resultats.filter((r) => r.status === 'fulfilled');
  const gp = (await Promise.all(requetes.map((q) => rechercherGreenpattes(q).catch(() => [])))).flat().map((p) => avecCompat(noterProduit(p), p, profil));
  // Hors connexion (aucune base ouverte jointe) : on cherche aussi parmi les fiches déjà consultées sur ce téléphone
  const horsLigne = !ok.length;
  // Aucune base jointe, mais au moins une a répondu (refus, page d'erreur) : le téléphone est connecté, ce sont les bases qui ne répondent pas
  const basesRefusent = horsLigne && resultats.some((r) => r.reason?.repondu);
  const locaux = horsLigne ? requetes.flatMap((q) => produitsLocaux(q)).map((p) => avecCompat(noterProduit(p), p, profil)) : [];
  if (horsLigne && !gp.length && !locaux.length) throw new Error(basesRefusent ? 'base-injoignable' : 'hors-ligne');
  const releves = (await produitsReleves()).filter((p) => requetes.some((q) => motsPresents(q, `${p.brand} ${p.name} ${p.categories} ${(p.especes || []).join(' ')}`))).map((p) => avecCompat(noterProduit(p), p, profil));
  // Produits notés des classements, déjà préparés : les bases ouvertes n'envoient qu'une page de résultats
  const classes = (await Promise.all(CATEGORIES.map((c) => listePreparee(c.id)))).flatMap((l) => l || []).map(({ p }) => p)
    .filter((p) => requetes.some((q) => motsPresents(q, `${p.brand || ''} ${p.name} ${p.categories || ''} ${(p.categoriesTags || []).join(' ')}`))).map((p) => avecCompat(noterProduit(p), p, profil));
  const vusCode = new Set(), vusNom = new Set();
  // Espèce demandée (« croquettes chien ») : seuls les produits de cette espèce, ou d'espèce inconnue
  const espece = especeDeRequete(corrigee);
  // Ordre neutre : tous les résultats ensemble, par score (les non notés à la fin), sans priorité pour le catalogue GREENPATTES
  const liste = [...ok.flatMap((r) => r.value), ...gp, ...classes, ...releves, ...locaux]
    .filter((p) => (vusCode.has(p.code) ? false : vusCode.add(p.code)))
    .filter((p) => { const k = cleDe(p); return vusNom.has(k) ? false : vusNom.add(k); })
    .filter((p) => !p.horsAnimal) // savon, livre… : pas un produit pour animal
    .filter((p) => !espece || !p.species || estPour(p, espece))
    .sort((a, b) => (Number.isFinite(b.score) ? b.score : -1) - (Number.isFinite(a.score) ? a.score : -1));
  return Object.assign(liste, { corrigee: corrigee !== sansAccent(texte) ? corrigee : null, horsLigne: horsLigne && !basesRefusent, basesRefusent, coupee });
}

/** Classement d'une catégorie : produits notés, du meilleur score au moins bon (cache d'une journée). */
/**
 * Classement d'une catégorie (score seul). Avec un profil, chaque ligne indique aussi « Ne convient pas à … » /
 * « À vérifier pour … » (mêmes règles que la fiche) ; le rang et le score ne changent pas.
 */
/** Âges proposés en filtre d'un classement (chien, chat, furet ; aliments et friandises), ou []. */
export function agesClassement(cat) {
  const L = rules.lifeStages;
  if (!cat || !L?.filtres || !L.species.includes(cat.espece) || !L.families.includes(cat.famille)) return [];
  return Object.entries(L.filtres).map(([id, f]) => ({ id, libelle: f.libelle[cat.espece] || f.libelle.defaut }));
}

/** Le produit est-il annoncé pour cet âge ? (filtre de classement : stade écrit sur l'étiquette) */
export function stadeDuFiltre(stade, age) {
  const f = rules.lifeStages?.filtres?.[age];
  return !f || f.stades.includes(stade ?? 'aucun');
}

/** Produits notés d'une catégorie, triés par score, sans doublon : [{ l (ligne affichée), p (produit) }]. */
export function construireClassement(cat, produits, catalogue) {
  const vus = new Set();
  return produits.map((p) => ({ l: noterProduit(p), p }))
    .filter(({ l }) => Number.isFinite(l.score) && l.famille === cat.famille && !l.additifLitiere && (!l.species || l.species === cat.espece))
    .concat(catalogue.filter((p) => p.species === cat.espece && p.family === cat.famille && p.ingredientsText)
      .map((p) => ({ l: { ...noterProduit(p), gp: true }, p })).filter(({ l }) => Number.isFinite(l.score)))
    .filter(({ l }) => { const k = cleDe(l); return vus.has(k) ? false : vus.add(k); })
    // Score seulement ; à égalité, ordre alphabétique (aucune préférence pour les produits vendus sur GREENPATTES)
    .sort(parScore);
}

// Listes calculées à l'avance à chaque mise en ligne et chaque nuit (scripts/classements.mjs), avec le même code et les
// mêmes règles : le téléphone n'a plus qu'à les afficher. Sans elles (panne, développement), le calcul se fait sur place.
const listes = new Map();
function listePreparee(nom) {
  if (!listes.has(nom)) {
    listes.set(nom, fetch(`./classements/${nom}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d?.v === rules.version && Array.isArray(d.items) ? d.items : null))
      .catch(() => null)
      .then((d) => { if (!d) listes.delete(nom); return d; }));
  }
  return listes.get(nom);
}
/** Prépare la liste avant l'appui (au survol du menu) : elle s'affiche aussitôt. */
export const precharger = (nom) => { listePreparee(nom); };
/** Classement préparé et vide ? (faux si on ne le sait pas) */
export const classementVide = async (nom) => (await listePreparee(nom))?.length === 0;

export async function classement(categorieId, profil = null, age = null, format = null) {
  const cat = CATEGORIES.find((c) => c.id === categorieId) || CATEGORIES[0];
  const filtre = agesClassement(cat).some((a) => a.id === age) ? age : null;
  const lignes = (items) => items.filter(({ l, p }) => (!filtre || stadeDuFiltre(l.stade, filtre)) && (!format || formatAliment(p) === format)).slice(0, 30).map(({ l, p }) => avecCompat(l, p, profil));
  const prete = await listePreparee(cat.id);
  if (prete) return lignes(prete);
  const cle = `gp-classement12-${cat.id}${cat.monde ? '-monde' : ''}`; // -12 : croquettes et pâtées séparées (21/12)
  const cache = lire(cle, null);
  // La méthode a changé depuis cette copie : notes recalculées, pour ne jamais afficher deux notes différentes d'un même produit
  if (cache?.items && cache.v !== rules.version) {
    cache.items = cache.items.map(({ l, p }) => ({ l: { ...noterProduit(p), ...(l.gp ? { gp: true } : {}) }, p })).filter(({ l }) => Number.isFinite(l.score)).sort(parScore);
  }
  if (cache?.items && Date.now() - cache.t < 24 * 3600 * 1000) return lignes(cache.items);
  let produits;
  try {
    produits = await plusScannes(cat.base, cat.tags, PAGES_CATEGORIE, lireJson, FAMILLES_COMPOSITION.includes(cat.famille), Boolean(cat.monde));
  } catch (e) {
    // Base ouverte lente ou injoignable : dernier classement connu, même ancien, plutôt qu'un écran d'erreur
    if (cache?.items?.length) return lignes(cache.items);
    throw e;
  }
  const tous = construireClassement(cat, produits.filter((p) => p.code && (p.product_name || p.product_name_fr)).map((raw) => normalizeOff(raw, cat.base)), await produitsGreenpattes().catch(() => []));
  // Copie locale : les 30 premiers de la liste complète et de chaque filtre par âge (pas toute la catégorie)
  const garder = new Set();
  for (const f of cat.famille === 'alimentation' ? [null, 'sec', 'humide'] : [null]) {
    const duFormat = f ? tous.filter(({ p }) => formatAliment(p) === f) : tous;
    for (const a of [{ id: null }, ...agesClassement(cat)]) for (const it of duFormat.filter(({ l }) => stadeDuFiltre(l.stade, a.id)).slice(0, 30)) garder.add(it);
  }
  const items = tous.filter((it) => garder.has(it));
  ecrire(cle, { t: Date.now(), v: rules.version, items });
  return lignes(items);
}

// « – Rouge », « – Bleu et gris » : même article en plusieurs versions, une seule ligne (la page serait illisible sinon)
const sansVersion = (nom) => String(nom).replace(/\s+[–—-]\s+[^–—\d]{2,32}$/, '');

/** Catalogue greenpattes.com prêt à afficher : une ligne par article, avec les sous-rayons où il se range (`r`). */
export function construireCatalogue(produits) {
  const vus = new Map();
  for (const p of produits.filter((x) => x.name)) {
    const r = analyze(p, null);
    const l = { ...noterProduit(p, r), gp: p.source === 'greenpattes' };
    const especes = [p.species, ...(r.alsoSpecies || []), ...rules.nac.species.filter((e) => annonceNac(p, e))];
    l.r = SOUS_RAYONS.filter((s) => dansRayon(p, s, especes)).map((s) => s.id);
    // Même marque, même nom hors version, mêmes matières, même note, mêmes rayons
    const cle = [cleDoublon({ brand: p.brand, name: sansVersion(p.name) }), l.detail, l.score, l.statut, l.r.join()].join('|');
    const deja = vus.get(cle);
    if (deja) deja.versions += 1; else vus.set(cle, Object.assign(l, { versions: 1 }));
  }
  const alpha = (a, b) => String(a.name).localeCompare(String(b.name), 'fr');
  return [...vus.values()].map(({ versions, cle, ...l }) => (versions > 1 ? { ...l, name: sansVersion(l.name), versions } : l))
    .sort((a, b) => (Number.isFinite(b.score) ? b.score : -1) - (Number.isFinite(a.score) ? a.score : -1) || alpha(a, b));
}

let catalogueCalcule = null;
/** Toutes les lignes du catalogue : notées par score, puis sans note par ordre alphabétique (aucun ordre de préférence). */
export async function lignesCatalogue() {
  const prete = await listePreparee('catalogue');
  if (prete) return prete;
  if (!catalogueCalcule) catalogueCalcule = Promise.all([produitsGreenpattes(), produitsReleves()]).then(([p, rv]) => { if (!p.length) catalogueCalcule = null; return construireCatalogue([...p, ...rv]); });
  return catalogueCalcule;
}

/** Produits d'un sous-rayon : { notes, sansNote }, sans l'animal (voir compatDuCatalogue). */
export async function produitsDuRayon(sous) {
  const lignes = (await lignesCatalogue()).filter((l) => (l.r || []).includes(sous.id));
  return { notes: lignes.filter((l) => Number.isFinite(l.score)), sansNote: lignes.filter((l) => !Number.isFinite(l.score)) };
}

/** Ajoute aux lignes affichées ce qui concerne l'animal actif (mêmes règles que la fiche). */
export async function compatDuCatalogue(lignes, profil) {
  if (!profil || !lignes.length) return lignes;
  const codes = new Set(lignes.map((l) => l.code));
  const tous = [...await produitsGreenpattes((p) => codes.has(p.code || `gp${p.gp}`)).catch(() => []), ...(await produitsReleves()).filter((p) => codes.has(p.code))];
  const produits = new Map(tous.map((p) => [p.code, p]));
  return lignes.map((l) => (produits.has(l.code) ? avecCompat(l, produits.get(l.code), profil) : l));
}

const parScore = (a, b) => b.l.score - a.l.score || String(a.l.name).localeCompare(String(b.l.name), 'fr');

/**
 * « Selon ses besoins » : produits dont l'étiquette annonce l'usage du besoin, pour l'espèce du profil,
 * sans incompatibilité avec le profil, triés uniquement par score (cache d'une journée).
 */
export async function produitsPourBesoin(profil, besoinId) {
  const B = rules.besoins;
  const b = B.liste[besoinId];
  if (!b || !profil) return [];
  const cle = `gp-besoin5-${profil.species}-${besoinId}`;
  const cache = lire(cle, null);
  const brut = cache && Date.now() - cache.t < 24 * 3600 * 1000 ? cache.produits : null;
  let produits = brut;
  if (!produits) {
    const espece = B.motsEspece[profil.species] || '';
    const bases = b.familles.some((f) => ['soins', 'jouets'].includes(f)) ? ['opff', 'opf'] : ['opff'];
    const requetes = bases.flatMap((base) => b.recherche.map((terme) => ({ base, q: `${terme} ${espece}`.trim() })));
    const res = await Promise.allSettled(requetes.map(async ({ base, q }) => {
      const d = await lireJson(`${BASES[base]}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=60&fields=${CHAMPS}`);
      return (d.products || []).filter((p) => p.code && (p.product_name || p.product_name_fr)).map((p) => normalizeOff(p, base));
    }));
    const ok = res.filter((r) => r.status === 'fulfilled');
    if (!ok.length) throw new Error(res.some((r) => r.reason?.repondu) ? 'base-injoignable' : 'hors-ligne');
    const vus = new Set();
    produits = ok.flatMap((r) => r.value).filter((p) => (vus.has(p.code) ? false : vus.add(p.code)));
    // On ne garde en cache que les produits de l'espèce qui annoncent l'usage (le profil peut changer).
    produits = produits.filter((p) => usageAnnonce(p, besoinId).length && analyze(p, null).species === profil.species);
    ecrire(cle, { t: Date.now(), produits });
  }
  // Produits notés de greenpattes.com et relevés chez les autres marques : mêmes règles et même tri que ceux des bases ouvertes
  const autres = [...await produitsGreenpattes().catch(() => []), ...await produitsReleves()].filter((p) => usageAnnonce(p, besoinId).length)
    .filter((p) => { const a = analyze(p, null); return Number.isFinite(a.score) && [a.species, ...(a.alsoSpecies || [])].includes(profil.species); });
  const vusNoms = new Set();
  const tous = produits.concat(autres)
    .map((p) => {
      const r = analyze(p, profil);
      const incompatible = (r.compatibility || []).some((c) => c.type === 'alerte' || c.type === 'verif') || allergieIncertaine(r);
      return { ...noterProduit(p, r), incompatible, mots: usageAnnonce(p, besoinId) };
    })
    .filter((p) => !['Médicament', 'Antiparasitaire'].includes(p.statut))
    .filter((p) => { const k = cleDe(p); return vusNoms.has(k) ? false : vusNoms.add(k); });
  const liste = tous.filter((p) => !p.incompatible)
    // Notés d'abord, du meilleur score au moins bon ; puis les produits aux informations manquantes (non notés)
    .sort((a, b2) => (Number.isFinite(b2.score) ? b2.score : -1) - (Number.isFinite(a.score) ? a.score : -1))
    .slice(0, 30);
  return Object.assign(liste, { ecartes: tous.filter((p) => p.incompatible).length });
}

// ---------- Alternatives mieux notées ----------
// « Même catégorie » = même espèce, même famille et, pour les aliments, même format (sec ou humide) quand il est connu.
const { sec: SEC, humide: HUMIDE } = rules.formatParMots;
const contientMot = (texte, mots) => mots.some((m) => new RegExp(`(^|[^a-z])${sansAccent(m)}(?=$|[^a-z])`).test(texte));

/** 'sec' ou 'humide' d'après les catégories puis le nom seulement, sinon null. */
function formatAnnonce(produit) {
  const tags = (produit.categoriesTags || []).join(' ');
  if (/dry-/.test(tags)) return 'sec';
  if (/wet-/.test(tags)) return 'humide';
  const t = sansAccent(`${produit.name || ''} ${produit.categories || ''}`);
  const sec = contientMot(t, SEC);
  const hum = contientMot(t, HUMIDE);
  return sec !== hum ? (sec ? 'sec' : 'humide') : null;
}

/** 'sec', 'humide' ou null, d'après les catégories puis le nom. */
export function formatAliment(produit) {
  const parMots = formatAnnonce(produit);
  if (parMots) return parMots;
  const tags = (produit.categoriesTags || []).join(' ');
  // Ni le nom ni les catégories ne tranchent : humidité déclarée (aliment sec ≤ 14 %, humide ≥ 60 %)
  const h = produit.analysis?.moisture ?? lireAnalyse(produit.ingredientsText, rules)?.analysis.moisture;
  if (Number.isFinite(h)) return h <= 14 ? 'sec' : h >= 60 ? 'humide' : null;
  // Dernier recours pour le chien et le chat : taux de protéines (croquettes : 20 % et plus, pâtées : 13 % au plus)
  const pr = produit.analysis?.protein; const F = rules.formatParProteines;
  if (Number.isFinite(pr) && /(dog|cat)-food/.test(tags) && !/treat/.test(tags)) return pr >= F.secMin ? 'sec' : pr <= F.humideMax ? 'humide' : null;
  return null;
}

/** Vrai si tous les ingrédients sont reconnus et qu'aucun n'est d'origine animale (ou d'origine incertaine). Sert seulement à comparer. */
export function recetteVegetale(a) {
  const R = rules.alternatives.recetteVegetale;
  const lignes = a?.composition?.lignes || [];
  return lignes.length >= R.lignesMin && lignes.every((l) => l.reconnu && !R.groupesAnimaux.includes(l.groupe) && !R.idsAnimauxOuIncertains.includes(l.id));
}

const TAGS_ALTERNATIVES = {
  alimentation: (sp, format) => {
    const anglais = { chien: 'dog', chat: 'cat' }[sp];
    const base = rules.species[sp]?.tags?.filter((t) => /food|feed/.test(t) && !/treat|litter/.test(t)).slice(0, 1) || [];
    return anglais && format ? [`en:${format === 'sec' ? 'dry' : 'wet'}-${anglais}-food`, ...base] : base;
  },
  // Open Pet Food Facts n'a presque pas de catégorie « friandises pour chien » : on part des aliments pour chien,
  // puis la famille reconnue par le moteur trie (friandises seulement).
  friandises: (sp) => ({ chien: ['en:dog-food'], chat: ['en:cat-treats', 'en:cat-food'] }[sp] || rules.species[sp]?.tags?.slice(0, 1) || []),
  litieres: (sp) => (sp === 'chat' ? ['en:cat-litter', 'en:pet-litter'] : []),
};

/**
 * Alternatives mieux notées : même catégorie, même espèce, triées uniquement par score.
 * Les produits signalés comme ne convenant pas au profil sont écartés. Jamais de lien de vente ici.
 */
export async function alternatives(produit, r, profilActif) {
  if (r?.family === 'soins' && r.status !== 'medicine' && r.species) return alternativesSoins(produit, r, profilActif);
  // Litière « pour animaux familiers » : comparée aux litières pour chat, comme dans le classement
  const sansEspece = r?.family === 'litieres' && !r.species;
  if (sansEspece) r = { ...r, species: 'chat' };
  if (!r || r.status === 'medicine' || !r.species || !TAGS_ALTERNATIVES[r.family]) return [];
  // Produit annoncé aussi pour l'espèce de l'animal (« chien et chat ») : alternatives pour cette espèce
  if (profilActif && (r.alsoSpecies || []).includes(profilActif.species)) r = { ...r, species: profilActif.species };
  // Le profil ne sert que s'il est de la même espèce que le produit
  const profil = profilActif && profilActif.species === r.species ? profilActif : null;
  // Produit qui ne convient pas à l'animal : les meilleurs produits qui lui conviennent, même moins bien notés
  const incompatible = !!profil && (r.compatibility || []).some((c) => c.type === 'alerte' || c.type === 'verif');
  // Ni note, ni liste d'ingrédients, ni nom ou catégorie qui dise ce qu'est le produit (croquettes, pâtée, friandise…) :
  // « la même catégorie » est inconnue, on ne propose rien plutôt que des repas à la place d'une friandise (Markies, 23/12)
  if (r.family === 'alimentation' && !Number.isFinite(r.score) && !String(produit.ingredientsText || '').trim() && !r.complement
    && !formatAnnonce(produit) && !contientMot(sansAccent(`${produit.name || ''} ${produit.categories || ''}`), rules.completeWords)) return [];
  // (humidité non déclarée et protéines trop basses pour un aliment sec : aliment humide)
  const format = r.family === 'alimentation' ? formatAliment(produit) ?? (r.missing?.includes('moisture') ? 'humide' : null) : null;
  const tags = TAGS_ALTERNATIVES[r.family](r.species, format);
  if (!tags.length) return [];
  const base = r.family === 'litieres' ? 'opf' : 'opff';
  const seuil = Number.isFinite(r.score) && !incompatible ? r.score : rules.alternatives.noteMin - 1;
  const L = rules.lifeStages;
  // Même stade de vie : sans âge connu de l'animal, pas d'aliment pour chaton proposé à la place d'un aliment
  // pour chat adulte (et inversement). Avec l'âge du profil, la compatibilité fait déjà ce tri.
  let ageCible = null;
  if (L?.ageTypique && L.species.includes(r.species) && L.families.includes(r.family) && !Number.isFinite(profil?.ageMonths)) {
    const stade = stadeDeVie(produit, r.family);
    if (stade !== 'tous' && stade !== 'jeuneEtAdulte') ageCible = L.ageTypique[stade || 'aucun'];
  }
  const RV = rules.alternatives.recetteVegetale;
  const vegetale = RV.especes.includes(r.species) && RV.familles.includes(r.family) && recetteVegetale(r);
  const vus = new Set([cleDoublon(produit, r.family)]);
  const convient = (p, a) => (a.species === r.species || (r.family === 'litieres' && !a.species)) && a.family === r.family && memeType(a, r) && a.score > seuil
    && (!format || formatAliment(p) === format)
    && (ageCible === null || stadeConvient(stadeDeVie(p, a.family), ageCible))
    && !(a.compatibility || []).some((c) => c.type === 'alerte' || c.type === 'verif') && !allergieIncertaine(a)
    && (!vegetale || recetteVegetale(a));
  // 30/12 : croquettes ou pâtée inconnu (ni le nom, ni les catégories, ni l'humidité ne le disent) : la fiche le dit
  const formatInconnu = r.family === 'alimentation' && !format;
  const rendre = (liste) => Object.assign(liste, { profil, incompatible, memeAge: ageCible !== null, sansEspece, vegetale, formatInconnu });
  // Liste déjà notée et triée : on s'arrête dès que cinq produits conviennent
  const catListe = CATEGORIES.find((c) => c.espece === r.species && c.famille === r.family);
  const prete = catListe ? await listePreparee(catListe.id) : null;
  if (prete) {
    const choix = [];
    for (const { l, p } of prete) {
      if (choix.length >= 5 || l.score <= seuil) break;
      if (p.code === produit.code || vus.has(cleDe(l)) || (format && formatAliment(p) !== format)) continue;
      const a = analyze(p, profil);
      if (convient(p, a)) { vus.add(cleDe(l)); choix.push(noterProduit(p, a)); }
    }
    return rendre(choix);
  }
  const monde = base === 'opff' && lireMonde(r.species);
  const cle = `gp-alt9-${base}-${tags[0]}${monde ? '-monde' : ''}`; // -9 : fiches avec composition seulement (21/12)
  const cache = lire(cle, null);
  let candidats = cache && Date.now() - cache.t < 24 * 3600 * 1000 ? cache.produits : null;
  let panne = null;
  if (!candidats) {
    try {
      candidats = (await plusScannes(base, tags, PAGES_CATEGORIE, lireJson, FAMILLES_COMPOSITION.includes(r.family), monde)).filter((p) => p.code && (p.product_name || p.product_name_fr)).map((p) => normalizeOff(p, base))
        .filter((p) => Number.isFinite(analyze(p, null).score));
      ecrire(cle, { t: Date.now(), produits: candidats });
    } catch (e) {
      // Base ouverte lente ou injoignable : on reprend la dernière liste connue, même ancienne, plutôt que rien
      candidats = cache?.produits || null;
      if (!candidats) panne = e;
    }
  }
  // Produits du catalogue GREENPATTES dont la composition est publiée : mêmes règles, même tri par score,
  // jamais de lien de vente dans les alternatives (comme pour les classements)
  const catalogue = base === 'opff'
    ? await produitsGreenpattes((p) => p.species === r.species && p.family === r.family && p.ingredientsText).catch(() => [])
    : [];
  if (panne && !catalogue.length) throw panne;
  candidats = (candidats || []).concat(catalogue);
  const liste = candidats
    .filter((p) => p.code !== produit.code)
    .map((p) => ({ p, a: analyze(p, profil) }))
    .filter(({ p, a }) => convient(p, a))
    .map(({ p, a }) => noterProduit(p, a))
    .filter((e) => { const k = cleDe(e); return vus.has(k) ? false : vus.add(k); })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  return rendre(liste);
}

/**
 * Même type de produit. Friandises : presque toutes sont des « aliments complémentaires » au sens de la loi, et
 * seules certaines étiquettes l'écrivent. On ne sépare donc que les vrais aliments complémentaires (levure,
 * huile, plantes, sans note) des friandises (relecture du 30/12 : une friandise à 49 ne voyait pas celles à 51).
 */
const vraiComplement = (x) => (x.missing || []).includes('complement');
const memeType = (a, r) => (r.family === 'friandises' ? vraiComplement(a) === vraiComplement(r) : Boolean(a.complement) === Boolean(r.complement))
  && Boolean(a.additifLitiere) === Boolean(r.additifLitiere); // désodorisant pour litière : comparé aux désodorisants seulement

/** Soins mieux notés du même sous-rayon (shampoings avec shampoings, yeux avec yeux), toutes marques confondues. */
async function alternativesSoins(produit, r, profilActif) {
  const especes = [r.species, ...(r.alsoSpecies || [])];
  const profil = profilActif && especes.includes(profilActif.species) ? profilActif : null;
  const incompatible = !!profil && (r.compatibility || []).some((c) => c.type === 'alerte' || c.type === 'verif');
  const seuil = Number.isFinite(r.score) && !incompatible ? r.score : rules.alternatives.noteMin - 1;
  const espece = profil?.species || r.species;
  const rayons = new Set(SOUS_RAYONS.filter((s) => s.espece === espece && !s.titres && !s.famille && dansRayon(produit, s, especes)).map((s) => s.id));
  const lignes = (await lignesCatalogue()).filter((l) => l.code !== produit.code && l.score > seuil && (l.r || []).some((x) => rayons.has(x)));
  const choix = (await compatDuCatalogue(lignes, profil)).filter((l) => !l.attention && !l.verif).slice(0, 5);
  return Object.assign(choix, { profil, incompatible, memeAge: false });
}

// ---------- Filtres de la recherche (dans l'appli, sur les résultats déjà reçus) ----------
/** Espèces reconnues dans les résultats, de la plus fréquente à la moins fréquente : [{ id, libelle, n }]. */
export function especesResultats(liste) {
  const n = new Map();
  for (const p of liste) for (const e of p.especes || [p.species]) if (rules.species[e]) n.set(e, (n.get(e) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'fr'))
    .map(([id, k]) => ({ id, libelle: rules.species[id].label, n: k }));
}
/**
 * Avec un animal enregistré (et une requête qui ne nomme pas d'espèce) : les produits annoncés pour son espèce d'abord,
 * puis ceux dont l'espèce n'est pas lue sur l'étiquette, puis ceux des autres espèces. Chaque groupe garde l'ordre par note.
 * Même règle pour toutes les marques. Renvoie la liste telle quelle (même objet) s'il n'y a rien à déplacer.
 */
export function ordrePourAnimal(liste, profil, requete = '') {
  const sp = profil?.species;
  if (!sp || !rules.species[sp] || especeDeRequete(requete)) return liste;
  const groupe = (p) => (estPour(p, sp) ? 0 : (p.species ? 2 : 1));
  if (!liste.some((p) => groupe(p) === 0) || !liste.some((p) => groupe(p) === 2)) return liste;
  const ordonnee = liste.map((p, i) => [p, i]).sort((a, b) => groupe(a[0]) - groupe(b[0]) || a[1] - b[1]).map(([p]) => p);
  if (ordonnee.every((p, i) => p === liste[i])) return liste;
  return Object.assign(ordonnee, { corrigee: liste.corrigee, horsLigne: liste.horsLigne, basesRefusent: liste.basesRefusent, coupee: liste.coupee, pourAnimal: true });
}
/**
 * Filtre choisi par l'utilisateur : espèce reconnue sur l'étiquette (les produits d'espèce inconnue restent sous « Toutes »)
 * et/ou seulement les produits notés. L'ordre (par score) et les notes ne changent jamais.
 */
export function filtrerResultats(liste, { espece = null, notes = false } = {}) {
  return liste.filter((p) => (!espece || estPour(p, espece)) && (!notes || Number.isFinite(p.score)));
}
