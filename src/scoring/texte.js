// Outils de texte partagés par le moteur de notation et la lecture de la composition (aucune valeur de la méthode ici).
// ---------- Outils texte ----------
export function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’`]/g, "'")
    // Césure invisible et espaces sans largeur (« miné\u00ADrales » copié d'une mise en page) : retirées, sinon le mot n'est pas reconnu (01/01/2027)
    .replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Mots de préparation écrits seuls après une virgule (« séchée », « dessucrée », « getrocknet », « dried »). Outil de lecture du
// texte, pas une valeur de la méthode : rien n'est noté ici.
const MOT_PREPARATION = '(?:sech(?:e|ee|es|ees)|deshydrate(?:e|s|es)?|hydrolyse(?:e|s|es)?|dessucre(?:e|s|es)?|concasse(?:e|s|es)?|broye(?:e|s|es)?|moulue?s?|cuite?s?|entiere?s?|pauvres? en cendres|en poudre|getrocknet\\w*|hydrolysiert\\w*|gemahlen\\w*|dried|dehydrated|hydroly[sz]ed|ground|essiccat[aoie]|idrolizzat[aoie]|desidratat[aoie]|secad[oa]s?|deshidratad[oa]s?|hidrolizad[oa]s?|gedroogd|gehydrolyseerd)';
export const QUALIFICATIF = new RegExp(`^${MOT_PREPARATION}(?:(?:\\s*,\\s*|\\s+(?:et|and|und|e|y|en)\\s+|\\s+)${MOT_PREPARATION})*$`);

export const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Mots des règles normalisés une seule fois : ils sont cherchés des milliers de fois (gain de vitesse sur téléphone)
const normCache = new Map();
const normMot = (mot) => { let w = normCache.get(mot); if (w === undefined) { w = norm(mot); normCache.set(mot, w); } return w; };
const reCache = new Map();
function wordRe(w) {
  let r = reCache.get(w);
  if (!r) { r = new RegExp(`(^|[^a-z0-9])${escapeRe(w)}(?:s|x|es)?(?=$|[^a-z0-9])`); reCache.set(w, r); }
  return r;
}
const reCacheG = new Map();
/** Retire toutes les occurrences d'un mot entier. */
export function removeWord(text, word) {
  const w = normMot(word);
  if (!text.includes(w)) return text;
  if (!reCacheG.has(w)) reCacheG.set(w, new RegExp(`(^|[^a-z0-9])${escapeRe(w)}(?:s|x|es)?(?=$|[^a-z0-9])`, 'g'));
  return text.replace(reCacheG.get(w), '$1 ');
}
/** Vrai si le mot (ou l'expression) apparaît comme mot entier dans le texte normalisé. */
export function hasWord(text, word) { const w = normMot(word); return String(text).includes(w) && wordRe(w).test(text); }
export function findWords(text, words = []) {
  const found = words.filter((w) => hasWord(text, w));
  // Retire les mots déjà contenus dans une expression plus longue trouvée (« sous-produits animaux » dans « viandes et sous-produits animaux »)
  return found.filter((w) => !found.some((o) => o !== w && normMot(o).length > normMot(w).length && hasWord(normMot(o), w)));
}
/** Retire les mentions parasites avant la liste (« Composition : », « Ingrédients : ») et les astérisques. */
export function cleanIngredientsText(text) {
  let t = String(text || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
  // « Ingredients (ingrédients) : », « Ingredients/Ingrédients : » (étiquettes en deux langues, 27/12)
  const m = t.match(/^(.{0,120}?)(composition|ingr[ée]dients?|ingredients|zusammensetzung)(?:\s*\([^)]{0,30}\)|\s*\/\s*[a-zà-ÿ]{3,20})?\s*:\s*/i);
  if (m) t = t.slice(m[0].length);
  return t;
}

/**
 * Titre de la liste en italien, espagnol, portugais, néerlandais, polonais ou croate (23/12), retiré du texte brut de l'étiquette :
 * seulement après une phrase sans virgule (« Alimento umido completo per gatti adulti. Composizione : »),
 * jamais après des ingrédients écrits dans une autre langue (étiquette en plusieurs langues).
 */
export function sansTitreEtranger(text) {
  const t = String(text || '');
  const m = t.match(/^([^,]{0,120}?)(composizione|composici[óo]n|composi[çc][ãa]o|ingredientes|ingredienti|samenstelling|sk[łl]ad|sastav)\s*:\s*/i);
  return m ? t.slice(m[0].length) : t;
}

export function splitIngredients(text) {
  if (!text) return [];
  text = cleanIngredientsText(text);
  const out = [];
  let depth = 0, cur = '';
  const str = String(text);
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    const decimal = ch === ',' && /\d/.test(str[i - 1] || '') && /\d/.test(str[i + 1] || '');
    if ((ch === ',' || ch === ';') && depth === 0 && !decimal) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  // « protéine de volaille, pauvre en cendres, séchée (15%) », « pulpe de betterave séchée, dessucrée » (01/01/2027) :
  // un morceau fait seulement d'un mot de préparation décrit l'ingrédient d'avant. Il lui est rattaché, avec son pourcentage,
  // au lieu de devenir un faux ingrédient (« séchée » inconnu, « hydrolysée » compté comme ingrédient animal).
  const morceaux = [];
  for (const s of out.map((x) => x.trim().replace(/\.$/, '')).filter(Boolean)) {
    if (morceaux.length && QUALIFICATIF.test(norm(s).replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/[\d.,%℅:]+/g, ' ').trim())) morceaux[morceaux.length - 1] += `, ${s}`;
    else morceaux.push(s);
  }
  return morceaux.map((t) => {
    const m = t.match(/(\d+(?:[.,]\d+)?)\s*%/);
    return { text: t, percent: m ? parseFloat(m[1].replace(',', '.')) : undefined };
  });
}


const DEBUT_RECETTE = "(?:au|aux|à la|à l[’']|a la|[ée]minc[ée]s?|effil[ée]s?|bouch[ée]es|terrine|mousse|en gel[ée]e|en sauce)(?=[ ’'a-zà-ÿ])";
/**
 * Texte d'étiquette remis en liste : un ingrédient par ligne, points utilisés comme virgules, titres de recettes
 * (« Émincés en sauce au bœuf : ») retirés, additifs collés au dernier ingrédient (« huile de lin 3a671 vitamine D3 ») coupés.
 * Renvoie { liste, suite, recettes } ; `suite` est ce qui a été coupé (additifs).
 */
export function remettreEnListe(texte) {
  let t = String(texte || '').normalize('NFC').replace(/_/g, '').replace(/\r/g, '\n').replace(/\n[ \t]*\n+/g, '\n');
  const lignes = t.split('\n').map((l) => l.trim()).filter(Boolean);
  const titre = new RegExp(`^${DEBUT_RECETTE}[^,:%(]{0,70}$`, 'i');
  if (lignes.length >= 5 && lignes.filter((l) => !/,(?!\d)/.test(l)).length / lignes.length >= 0.6 && !lignes.some((l) => titre.test(l))) t = lignes.map((l) => l.replace(/[.,;]$/, '')).join(', ');
  else t = lignes.map((l) => (titre.test(l) ? `. ${l} : ` : l)).join(lignes.length > 1 ? ' \u2028' : ' ');
  let recettes = 0;
  t = t.replace(new RegExp(`(^|[.;\\u2028]\\s*)\\s*${DEBUT_RECETTE}[^:%(]{0,110}:\\s*`, 'gi'), (m, avant) => { recettes += 1; return avant ? ', ' : ''; }).replace(/\u2028/g, ' ');
  // « céréales. huiles et graisses. » : le point sépare
  t = t.replace(/(^|[\s,(])(incl|env|min|max|ca|dont|n|no|vit)\.\s/gi, '$1$2 ').replace(/([^\d\s.])\s*\.\s+(?=[a-zà-ÿœ\d*])/g, '$1, ').replace(/%(?=[A-ZÀ-Ý][a-zà-ÿ])/g, '%, ');
  const coupe = t.search(/[\s,.;(]+(?:\d[a-e]\d{3}[a-z]*\b|vit(?:amin[ea]?s?)?\.? ?[abcdek]\d{0,2}\s*(?:\([^)]*\)\s*)?:?\s*\d[\d\s.,]*\s*(?:ui|u\.i|iu|mg|g\b|µg))/i);
  let suite = '';
  if (coupe > 0 && !/additi/i.test(t.slice(0, coupe))) { suite = t.slice(coupe); t = t.slice(0, coupe); }
  return { liste: t.replace(/\s+/g, ' ').trim(), suite, recettes };
}

/** « profil de Oslo » → « profil d'Oslo » dans un texte à trous. */
export const elider = (texte, v) => texte.replace(/\bde \{(name|nom)\}/g, (m, k) => (/^[aeiouyhàâéèêëîïôûœ]/i.test(String(v[k] || '')) ? `d'{${k}}` : m));

/** Numéros E écrits sur l'étiquette. « Vitamine E 300 mg » n'est pas l'additif E300. */
export function numerosE(texteNormalise) {
  const codes = new Set();
  for (const m of String(texteNormalise).matchAll(/(^|[^a-z0-9])e( ?|-)(\d{3,4}[a-z]?)(?=$|[^a-z0-9])/g)) {
    const avant = texteNormalise.slice(Math.max(0, m.index - 14), m.index + m[1].length);
    const apres = texteNormalise.slice(m.index + m[0].length, m.index + m[0].length + 6);
    if (/vit(amin[ea]?s?)?\.?[\s:]*$/.test(avant)) continue; // « vitamine E 300 » (mais « vitamines, E306 » est un autre ingrédient)
    if (m[2] && /^\s*(mg|ui|u\.i|iu|g\b|µg|ppm|%)/.test(apres)) continue;
    codes.add(`e${m[3]}`);
  }
  return codes;
}
