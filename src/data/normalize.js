// Normalisation d'une fiche Open Pet Food Facts / Open Products Facts vers le format du moteur.
// Fonction pure (testée dans test/normalize.test.js).

const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
/** Décode les entités HTML parfois présentes dans les données ouvertes (« &gt; 270% »). */
export const decode = (s) => String(s ?? '').replace(/&(#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCharCode(parseInt(e.slice(1), 10)) : ENTITES[e.toLowerCase()] ?? m));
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
    .replace(/(\d)\.(\d)/g, '$1,$2').replace(/(\d)\s*(kg|g|l|ml|cl)\b/gi, (m, d, u) => `${d} ${u.toLowerCase()}`).trim();
  return /^[\d.,\s]+$/.test(t) ? '' : t; // nombre sans unité : pas affiché
}

// Marques dont l'écriture officielle est en capitales : laissées telles quelles
const MARQUES_CAPITALES = new Set(['GREENPATTES', 'IAMS', 'AATU']);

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
  const brut = String(p?.name || '').normalize('NFC').trim().replace(/(\d)(mois|ans?)(?![a-zà-ÿ])/gi, '$1 $2');
  const sansPoids = garderPoids ? brut : brut.replace(/[\s\-–—,(]*\d+(?:[.,]\d+)?\s?(?:kg|g|gr|ml|cl|l|litres?)\)?\s*$/i, '').trim();
  const nom = sansPoids.replace(/[^a-zà-ÿ]/gi, '').length >= 3 ? sansPoids : brut;
  const marque = cleanBrand(p?.brand || '');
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

export function cleanName(n) {
  let t = decode(n).replace(/\s+/g, ' ').trim();
  // Mots entièrement en majuscules (« LAPINS NAINS ») : remis en minuscules, sauf sigles courts
  t = t.replace(/\b[A-ZÀ-Ý]{4,}\b/g, (m) => m.toLowerCase());
  t = t.charAt(0).toUpperCase() + t.slice(1);
  const coupe = t.search(/\s*(\(|composants?\s*:|composition\s*:|ingr[ée]dients?\s*:)/i);
  if (t.length > 45 && coupe > 12) t = t.slice(0, coupe).trim();
  return t;
}

// Langues des noms de produits les plus fréquentes dans les bases ouvertes (affichage seulement)
export const LANGUES = { en: 'anglais', nl: 'néerlandais', de: 'allemand', es: 'espagnol', it: 'italien', pt: 'portugais', pl: 'polonais', cs: 'tchèque', sv: 'suédois', da: 'danois', fi: 'finnois', hu: 'hongrois', ro: 'roumain', el: 'grec', bg: 'bulgare', hr: 'croate', sk: 'slovaque', sl: 'slovène', lt: 'lituanien', lv: 'letton', et: 'estonien', ja: 'japonais', zh: 'chinois', ru: 'russe', tr: 'turc' };

export function normalizeOff(raw, source = 'opff') {
  if (!raw) return null;
  const n = raw.nutriments || {};
  const agg = raw.nutrition?.aggregated_set;
  const aggNutrients = agg && agg.per === '100g' ? agg.nutrients || {} : {};
  const pick = (...keys) => first(...keys.map((k) => num(n[`${k}_100g`])), ...keys.map((k) => num(aggNutrients[k]?.value)));
  // Nom : français d'abord ; sinon anglais (plus lisible qu'un nom néerlandais ou allemand) ; sinon le nom d'origine
  const langue = String(raw.lang || '').toLowerCase();
  const nomFr = first(raw.product_name_fr, langue === 'fr' ? raw.product_name : undefined);
  // (langue inconnue : on garde le nom principal, qui peut être français)
  const nomEn = nomFr || !langue ? undefined : first(raw.product_name_en, langue === 'en' ? raw.product_name : undefined);
  const name = first(nomFr, nomEn, raw.product_name, raw.generic_name_fr, raw.generic_name, raw.abbreviated_product_name_fr);
  // Langue du nom affiché quand elle n'est pas le français (la fiche le signale : « Nom en néerlandais »)
  const nameLang = nomFr || !name || name === raw.generic_name_fr || name === raw.abbreviated_product_name_fr ? '' : nomEn ? 'en' : (/^[a-z]{2}$/.test(langue) && langue !== 'fr' ? langue : '');
  const ingredientsText = first(raw.ingredients_text_fr, raw.ingredients_text, raw.ingredients_text_en);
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
    name: name ? cleanName(name) : '',
    nameLang,
    brand: raw.brands ? cleanBrand(raw.brands) : '',
    quantity: raw.quantity || '',
    image: first(raw.image_front_small_url, raw.image_front_url, raw.image_small_url) || '',
    categories: first(raw.categories, '') || '',
    categoriesTags: raw.categories_tags || [],
    ingredientsText: ingredientsText ? decode(ingredientsText).replace(/_/g, '').trim() : '',
    additivesTags: raw.additives_tags || [],
    analysis,
    labels: raw.labels || '',
    labelsTags: raw.labels_tags || [],
    packaging: [raw.packaging, raw.packaging_text_fr, raw.packaging_text].filter(Boolean).join(', '),
    packagingTags: raw.packaging_tags || [],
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
  const digits = c.split('').map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}
