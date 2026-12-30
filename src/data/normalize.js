// Normalisation d'une fiche Open Pet Food Facts / Open Products Facts vers le format du moteur.
// Fonction pure (testée dans test/normalize.test.js).

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Décode les entités HTML parfois présentes dans les données ouvertes (« &gt; 270% »). */
// Texte UTF-8 lu comme du Latin-1 dans la base (« CrÃ©tins ») : remis en état quand c'est sans ambiguïté
export function reparerEncodage(s) {
  if (!/[ÃÂ][\u0080-\u00BF]/.test(s) || /[^\u0000-\u00FF]/.test(s)) return s;
  try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0))); } catch { return s; }
}
export const decode = (s) => reparerEncodage(String(s ?? '')).replace(/&(#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCharCode(parseInt(e.slice(1), 10)) : ENTITES[e.toLowerCase()] ?? m));
const first = (...vals) => vals.find((v) => v !== undefined && v !== null && v !== '');
const num = (v) => {
  const n = typeof v === 'string' ? parseFloat(v.replace(',', '.')) : v;
  return Number.isFinite(n) ? n : undefined;
};
// Une valeur nulle ou négative pour les protéines ou les graisses est une erreur de saisie : on l'ignore.
const positive = (v) => (Number.isFinite(v) && v > 0 ? v : undefined);
const nonNegative = (v) => (Number.isFinite(v) && v >= 0 ? v : undefined);

/** Nom lisible : coupe les fiches techniques collées au nom (« … (étiquetage conforme…)Composant : … »). */
export function formatQuantite(q) {
  const t = String(q || '').replace(/\s*(℮|\be)\s*$/i, '') // signe « ℮ » (quantité estimée) parfois saisi comme « e »
    .replace(/(\d)\.(\d)/g, '$1,$2').replace(/(\d)\s*(kg|g|l|ml|cl)\b/gi, (m, d, u) => `${d} ${u.toLowerCase()}`)
    .replace(/^0,(\d{1,3}) (kg|l)$/, (m, d, u) => `${Number(d.padEnd(3, '0'))} ${u === 'kg' ? 'g' : 'ml'}`).trim(); // « 0,1 kg » → « 100 g »
  return /^[\d.,\s]+$/.test(t) ? '' : t; // nombre sans unité : pas affiché
}

// Marques dont l'écriture officielle est en capitales : laissées telles quelles
const MARQUES_CAPITALES = new Set(['GREENPATTES', 'IAMS', 'AATU']);

const MARQUES_DEUX_MOTS = ['Royal Canin', 'Edgard & Cooper', 'Edgard Cooper', 'Purina One', 'Purina Pro Plan', 'Hill\'s Science Plan', 'Hill\'s Prescription Diet', 'Perfect Fit', 'Almo Nature', 'Happy Dog', 'Happy Cat', 'Lily\'s Kitchen'];

/** Marque lisible : « edgard cooper » → « Edgard Cooper », « CARREFOUR FRANCE » → « Carrefour France » ; un simple numéro n'est pas une marque. */
export function cleanBrand(b) {
  const t = decode(b).split(',')[0].replace(/\s+/g, ' ').trim();
  if (!t || /^\d+$/.test(t)) return '';
  return t
    // Mots entièrement en minuscules (3 lettres ou plus) : initiale en majuscule (« Royal canin » → « Royal Canin »)
    .replace(/(^|[\s-])([a-zà-ÿ])([a-zà-ÿ]{2,})(?=$|[\s-])/g, (m, s, c, r) => s + c.toUpperCase() + r)
    // Mots entièrement en capitales (4 lettres ou plus, sauf écriture officielle) : « PEDIGREE » → « Pedigree » ; sigles courts gardés
    .replace(/(^|[\s-])([A-ZÀ-Þ])([A-ZÀ-Þ]{3,})(?=$|[\s-])/g, (m, s, c, r) => (MARQUES_CAPITALES.has(c + r) ? m : s + c + r.toLowerCase()));
}

const pli = (s) => String(s || '').normalize('NFC').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Nom et marque à afficher (listes, fiche, comparateur), sans toucher aux données notées :
 * marque répétée en tête du nom retirée (« Whiskas » + « Whiskas Lamb Tin » → « Lamb Tin », marque « Whiskas »),
 * marque masquée quand elle est le nom lui-même, poids en fin de nom retiré (la quantité est affichée à part).
 */
export function nomEtMarque(p, { garderPoids = false } = {}) {
  // Poids ou volume collé en fin de nom (« … en gelée 85G », « … - 1,5KG ») : retiré, sauf si la fiche n'a pas de quantité à afficher à part
  // Âge collé au chiffre (« Kitten 12mois », « 1an et + ») : espace ajoutée pour la lecture
  const brut = String(p?.name || '').normalize('NFC').trim().replace(/(\d)(mois|ans?)(?![a-zà-ÿ])/gi, '$1 $2').replace(/\s*([<>])\s*(\d+(?:[.,]\d+)?)\s?kg\b/gi, ' $1 $2 kg');
  // (« Medium-Maxi >10kg » : c'est le poids du chien, pas celui du paquet, il reste)
  const sansPoids = garderPoids || /[<>+]\s*\d+(?:[.,]\d+)?\s?kg\s*$/i.test(brut) ? brut : brut.replace(/[\s\-–—,(]*\d+(?:[.,]\d+)?\s?(?:kg|g|gr|ml|cl|l|litres?)\)?\s*$/i, '').trim();
  const nom = sansPoids.replace(/[^a-zà-ÿ]/gi, '').length >= 3 ? sansPoids : brut;
  // Marque relevée par nous sur le site du fabricant : gardée telle quelle. Marque en deux mots coupée par la base (« Royal » + « Royal Canin - … ») : complétée
  const lue = p?.source === 'releve' ? p.brand || '' : cleanBrand(p?.brand || '');
  const marque = MARQUES_DEUX_MOTS.find((m) => pli(m).startsWith(`${pli(lue)} `) && pli(nom).startsWith(pli(m))) || lue;
  if (!marque) return { nom, marque: '' };
  if (pli(nom) === pli(marque)) return { nom, marque: '' };
  if (pli(nom).startsWith(pli(marque))) {
    const reste = nom.slice(marque.length);
    const sep = /^[\s\-–—:,.·|/]+/;
    const r = reste.replace(sep, '').trim();
    // Coupure seulement entre deux mots, et s'il reste un vrai nom (au moins 3 lettres)
    if (sep.test(reste) && r.replace(/[^a-zà-ÿ]/gi, '').length >= 3) return { nom: r.charAt(0).toUpperCase() + r.slice(1), marque };
  }
  return { nom, marque };
}

// Mentions de l'étiquette recopiées dans le nom par erreur (emballage, pictogrammes, caution vétérinaire) : ce n'est pas le nom du produit
const MENTIONS_PARASITES = [
  /\bemballage (?:majoritairement )?recyclable\b/gi,
  /\bzip fermeture fra[iî]cheur\b/gi,
  /\b(?:picto )?formule valid[ée]e? par des v[ée]t[ée]rinaires\b/gi,
  /\bveterinary approved\b/gi,
  /[ée]labor[ée]e?s? sous contr[ôo]le v[ée]t[ée]rinaire\b\.?/gi,
];
/** Consigne interne laissée à la place du nom (« NE PAS UTILISER / TRADUIRE CETTE TRAME TEXTE ») ou message d'attente recopié : pas un nom. */
export const nomInutilisable = (n) => /^\s*(?:ne pas utiliser\b.*\btrame\b|caricamento in corso|loading\b)/i.test(String(n || ''));

export function cleanName(n) {
  let t = decode(n).replace(/\s+/g, ' ').trim();
  // Renvois de l'étiquette (« Terrine* *pour chat », « aux légumes ** ») et signes restés seuls à la fin (« Mini < »)
  t = t.replace(/\s*\*[\s*]*/g, ' ').replace(/\s*(?:\([^()]*)?[<>|/]\s*$/, '');
  const sansMentions = MENTIONS_PARASITES.reduce((s, r) => s.replace(r, ' '), t).replace(/\s+/g, ' ').replace(/ ([,.])/g, '$1').trim();
  if (sansMentions.replace(/[^a-zà-ÿ]/gi, '').length >= 3) t = sansMentions;
  // Mots entièrement en majuscules (« LAPINS NAINS ») : remis en minuscules, sauf sigles courts
  t = t.replace(/\b[A-ZÀ-Ý]{4,}\b/g, (m) => m.toLowerCase());
  t = t.charAt(0).toUpperCase() + t.slice(1);
  const coupe = t.search(/\s*(\(|composants?\s*:|composition\s*:|ingr[ée]dients?\s*:)/i);
  if (t.length > 45 && coupe > 12) t = t.slice(0, coupe).trim();
  return t;
}

// Langues des noms de produits les plus fréquentes dans les bases ouvertes (affichage seulement)
export const LANGUES = { en: 'anglais', nl: 'néerlandais', de: 'allemand', es: 'espagnol', it: 'italien', pt: 'portugais', pl: 'polonais', cs: 'tchèque', sv: 'suédois', da: 'danois', nb: 'norvégien', no: 'norvégien', nn: 'norvégien', fi: 'finnois', hu: 'hongrois', ro: 'roumain', el: 'grec', bg: 'bulgare', hr: 'croate', sk: 'slovaque', sl: 'slovène', lt: 'lituanien', lv: 'letton', et: 'estonien', ja: 'japonais', zh: 'chinois', ru: 'russe', tr: 'turc' };

/** Nom nettoyé ; réduit à un seul mot par le nettoyage (« Nutriprotect Emballage… »), il est complété par la dénomination de l'étiquette. */
function nomLisible(name, denomination) {
  if (!name) return '';
  const nom = cleanName(name).replace(/([a-zà-ÿ])\.$/, '$1');
  const den = decode(denomination || '').replace(/\s+/g, ' ').replace(/\.\s*$/, '').trim();
  if (/\s/.test(nom) || !/\s/.test(decode(name).trim()) || !den || den.length > 90) return nom;
  return `${nom}, ${den.charAt(0).toLowerCase()}${den.slice(1)}`;
}

const utileTexte = (v) => v !== undefined && v !== null && v !== ''; // même test que first()

// Ordre de lecture des noms dans d'autres langues (les plus fréquentes dans les bases ouvertes, en Europe)
const AUTRES_LANGUES_NOM = ['de', 'it', 'es', 'nl', 'pt', 'pl'];

export function normalizeOff(raw, source = 'opff') {
  if (!raw) return null;
  const n = raw.nutriments || {};
  const agg = raw.nutrition?.aggregated_set;
  const aggNutrients = agg && agg.per === '100g' ? agg.nutrients || {} : {};
  const pick = (...keys) => first(...keys.map((k) => num(n[`${k}_100g`])), ...keys.map((k) => num(aggNutrients[k]?.value)));
  // Nom : français d'abord ; sinon anglais (plus lisible qu'un nom néerlandais ou allemand) ; sinon le nom d'origine
  const langue = String(raw.lang || '').toLowerCase();
  const utile = (v) => (nomInutilisable(v) ? undefined : v);
  const nomFr = first(utile(raw.product_name_fr), langue === 'fr' ? utile(raw.product_name) : undefined);
  // (langue inconnue : on garde le nom principal, qui peut être français)
  const nomEn = nomFr || !langue ? undefined : first(raw.product_name_en, langue === 'en' ? raw.product_name : undefined);
  const nomPrincipal = first(nomFr, nomEn, utile(raw.product_name), raw.generic_name_fr, raw.generic_name, raw.abbreviated_product_name_fr);
  // Aucun de ces noms : nom saisi dans une autre langue (« whiskas pollo crocchette » en italien), puis nom abrégé
  const autre = nomPrincipal ? null : AUTRES_LANGUES_NOM.find((l) => utile(raw[`product_name_${l}`]));
  const name = first(nomPrincipal, autre ? raw[`product_name_${autre}`] : undefined, utile(raw.abbreviated_product_name));
  // Langue du nom affiché quand elle n'est pas le français (la fiche le signale : « Nom en néerlandais »)
  // La langue enregistrée dans la base est parfois fausse : un nom qui contient ces mots est en français
  const francais = /(^|[^a-zà-ÿ])(shamp(oo|o)ing|chiens?|chats?|chatons?|chiots?|pour|avec|sans|croquettes?|p[âa]t[ée]es?|liti[èe]re|poulet|b(oe|œ)uf|saumon|friandises?)(?=$|[^a-zà-ÿ])/i.test(name || '');
  const nameLang = autre ? (francais ? '' : autre) : nomFr || francais || !name || name === raw.generic_name_fr || name === raw.abbreviated_product_name_fr ? '' : nomEn ? 'en' : (/^[a-z]{2}$/.test(langue) && langue !== 'fr' ? langue : '');
  const ingredientsText = first(raw.ingredients_text_fr, raw.ingredients_text, raw.ingredients_text_en);
  // Langue de la liste d'ingrédients lue (29/12) : la fiche ajoute le nom français d'un ingrédient reconnu écrit dans une autre langue
  // (« Rapsolje (huile végétale) »). Langue inconnue : rien n'est ajouté.
  const ingredientsLang = utileTexte(raw.ingredients_text_fr) ? 'fr'
    : utileTexte(raw.ingredients_text) ? (/^[a-z]{2}$/.test(langue) ? langue : '')
      : utileTexte(raw.ingredients_text_en) ? 'en' : '';
  const analysis = {
    protein: positive(pick('crude-protein', 'proteins')),
    fat: positive(pick('crude-fat', 'fat')),
    fiber: nonNegative(pick('crude-fibre', 'crude-fiber', 'fiber')),
    ash: nonNegative(pick('crude-ash', 'ash')),
    moisture: nonNegative(pick('moisture', 'water')),
    energyKcal: positive(pick('energy-kcal')),
  };
  for (const k of Object.keys(analysis)) if (analysis[k] === undefined) delete analysis[k];
  const manufacturingCountriesTags = (raw.manufacturing_places_tags || [])
    .map((t) => (t.startsWith('en:') ? t : `en:${t.replace(/^[a-z]{2}:/, '')}`));
  return {
    code: String(raw.code || raw._id || ''),
    source,
    name: nomLisible(name, first(raw.generic_name_fr, raw.generic_name)),
    nameLang,
    brand: raw.brands ? cleanBrand(raw.brands) : '',
    quantity: raw.quantity || '',
    image: first(raw.image_front_small_url, raw.image_front_url, raw.image_small_url) || '',
    categories: first(raw.categories, '') || '',
    categoriesTags: raw.categories_tags || [],
    ingredientsText: ingredientsText ? decode(ingredientsText).replace(/_/g, '').trim() : '',
    ingredientsLang,
    additivesTags: raw.additives_tags || [],
    analysis,
    labels: raw.labels || '',
    labelsTags: raw.labels_tags || [],
    packaging: [raw.packaging, raw.packaging_text_fr, raw.packaging_text].filter(Boolean).join(', '),
    packagingTags: raw.packaging_tags || [],
    origins: decode(raw.origins || ''),
    manufacturingPlaces: decode(raw.manufacturing_places || ''),
    manufacturingCountriesTags,
    description: decode(first(raw.generic_name_fr, raw.generic_name, '')),
    url: source === 'opf'
      ? `https://world.openproductsfacts.org/product/${raw.code}`
      : `https://world.openpetfoodfacts.org/product/${raw.code}`,
  };
}

/** Code-barres EAN-8, EAN-13, UPC-A (12) ou GTIN-14 valide (clé de contrôle). */
export function isValidBarcode(code) {
  const c = String(code || '').replace(/\s/g, '');
  if (!/^\d{8}$|^\d{12,14}$/.test(c)) return false;
  if (/^0+$/.test(c)) return false; // 30/12 : que des zéros, ce n'est pas un code de produit
  const digits = c.split('').map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
