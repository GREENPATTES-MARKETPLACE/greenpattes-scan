// Moteur de notation GREENPATTES Scan.
// Aucune valeur de la méthode ici : tout vient de rules.js (seuils, points, mots, sources, textes).
//
// Entrée : un produit normalisé (voir normalizeProduct) et, facultativement, un profil d'animal.
// Sortie : { status: 'scored' | 'medicine' | 'insufficient', score, level, criteria, alerts, ... }

import defaultRules, { sources as defaultSources } from './rules.js';
import { lireAnalyse, lireHumidite } from './lecture-analyse.js';
import { elider, norm, escapeRe, removeWord, hasWord, findWords, cleanIngredientsText, splitIngredients, remettreEnListe, numerosE } from './texte.js';
import { lireMatieres } from './matieres.js';
import { analyserPourAnimal } from './pour-animal.js';
import { lireComposition, listeSeule, codeConfirme } from './composition.js';
export { norm, removeWord, hasWord, findWords, cleanIngredientsText, splitIngredients };

// ---------- Outils texte (texte.js) ----------
const hasAny = (text, words) => findWords(text, words).length > 0;
/** Mot composé qui commence ou finit par un mot donné (« rinderhaut », « frischhuhn ») ; faux amis exclus. Renvoie le mot trouvé. */
function motCompose(text, debuts = [], fins = [], sauf = [], rules = defaultRules) {
  if (!debuts?.length && !fins?.length) return null;
  const D = debuts.map(norm); const F = (fins || []).map(norm); const S = (sauf || []).map(norm); const sansFin = (rules.allergenComposesSansFin || []).map(norm);
  return String(text).split(/[^\p{L}0-9]+/u).find((t) => t && !S.some((x) => t.startsWith(x) || t.endsWith(x)) && !sansFin.some((x) => t.endsWith(x))
    && (D.some((d) => t.startsWith(d)) || F.some((f) => t.endsWith(f) && t.length > f.length + 2))) || null;
}
/**
 * Retire du texte, avant la recherche des mentions d'origine non précisée, ce qui désigne un animal nommé (relecture du 30/12/2026) :
 * « viande d'agneau », « chicken meat », et le contenu d'une parenthèse qui suit un animal nommé (« porc 30 % (viandes 20 %, rognons 5 %) »).
 */
function sansViandesNommees(text, rules = defaultRules) {
  const animaux = [...new Set([...Object.values(rules.allergens || {}).flatMap((a) => a.words || []), ...(rules.allergenAnimauxNommes || [])].map(norm))]
    .filter((w) => w.length > 2).sort((a, b) => b.length - a.length).map(escapeRe);
  const viandes = (rules.allergenViandeMots || []).map(norm).map(escapeRe);
  if (!animaux.length || !viandes.length) return text;
  const A = `(?:${animaux.join('|')})`; const V = `(?:${viandes.join('|')})`;
  const b = '(?<![\\p{L}0-9])'; const e = '(?![\\p{L}0-9])';
  let t = String(text);
  // Parenthèse après un animal nommé, dans le même ingrédient (pas de virgule entre les deux)
  t = t.replace(new RegExp(`(${b}${A}${e}[^,;(]*)\\([^()]*\\)`, 'gu'), '$1 ');
  // « viande(s) de / d' / du + animal », « animal + meat »
  t = t.replace(new RegExp(`${b}${V}\\s+(?:de\\s+(?:la\\s+)?|d'\\s*|du\\s+|des\\s+|of\\s+|di\\s+|von\\s+)?(?=${A}${e})`, 'gu'), ' ');
  t = t.replace(new RegExp(`(${b}${A})\\s+${V}${e}`, 'gu'), '$1 ');
  return t;
}
/** Le mot tel qu'il est écrit sur l'étiquette (« Geflügelprotein » plutôt que « geflugelprotein »). */
const motOriginal = (texte, motNorm) => String(texte || '').split(/[^\p{L}0-9]+/u).find((t) => norm(t) === motNorm) || motNorm;
/** Liste lisible en français des mots reconnus (sans doublon). */
// « céréales » et « cereales » : un seul mot à l'affichage, le mieux écrit
const fr = (list, rules) => [...new Map([...list].reverse().map((w) => rules.displayFr?.[w] || rules.displayFrSubstances?.[w] || rules.huilesEssentiellesFr?.[w] || w).map((w) => [norm(w), w])).values()].reverse().join(', ');
const fill = (tpl, vars) => elider(String(tpl), vars).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const round = (v) => Math.round(v);

// ---------- Normalisation d'un produit ----------
/**
 * Champs reconnus :
 * code, name, brand, categories (texte), categoriesTags [], ingredientsText, ingredients [] (texte par ingrédient,
 * dans l'ordre, avec pourcentage facultatif { text, percent }), additivesTags ['en:e320'], analysis { protein, fat,
 * fiber, ash, moisture } en % tel quel, labelsTags [], labels (texte), packaging (texte), packagingTags [],
 * manufacturingPlaces (texte), manufacturingCountriesTags (pays de fabrication), materials (texte), description (texte libre), family (forcée),
 * species (forcée), isMedicine (bool).
 */
export function stripNegations(text, rules = defaultRules) {
  let t = text;
  const neg = rules.negations || { before: [], after: [] };
  // « sans » + au plus 2 mots, sans franchir « pour » / « for » ni la ponctuation
  for (const b of neg.before) t = t.replace(new RegExp(`(^|[^a-z0-9])${escapeRe(norm(b))} (?:(?!pour |for |ni )[^ ,;.|()]+ ?){1,2}`, 'g'), '$1 ');
  for (const a of neg.after) t = t.replace(new RegExp(`[a-z0-9]+[ -]${escapeRe(norm(a))}(?=$|[^a-z0-9])`, 'g'), ' ');
  return t;
}

const sansCaramelColorant = (t, rules) => (rules.caramelColorant ? t.replace(new RegExp(rules.caramelColorant, 'g'), ' ') : t);

export function prepare(product, rules = defaultRules) {
  const p = { ...product };
  // Constituants analytiques recopiés dans la composition : lus à part, et jamais pris pour des ingrédients
  const lue = lireAnalyse(p.ingredientsText, rules);
  p._lue = lue?.analysis || null;
  p.ingredients = (p.ingredients && p.ingredients.length)
    ? p.ingredients.map((i) => (typeof i === 'string' ? { text: i } : i))
    : splitIngredients(listeSeule(p.ingredientsText, rules));
  // « sous produits animaux » sans trait d'union : même mot que « sous-produits animaux »
  p._ing = norm(p.ingredientsText || p.ingredients.map((i) => i.text).join(', ')).replace(/\bsous produit/g, 'sous-produit');
  // Texte lu pour les sucres ajoutés : sans le caramel cité comme colorant (« colorant : caramel »), qui est un additif (29/12)
  p._ingSucres = sansCaramelColorant(p._ing, rules);
  p._name = norm([p.name, p.brand].filter(Boolean).join(' '));
  p._cat = norm([p.categories, (p.categoriesTags || []).join(' ')].filter(Boolean).join(' '));
  p._desc = norm(p.description);
  p._all = [p._name, p._cat, p._ing, p._desc, norm(p.labels), norm(p.packaging)].join(' | ');
  // Versions sans mentions négatives, pour les règles qui pénalisent
  p._ingRaw = p._ing;
  p._allRaw = p._all;
  p._prodRaw = [p._name, p._cat, p._ing, p._desc, norm(p.materials)].join(' | '); // sans l'emballage
  p._ing = stripNegations(p._ing, rules);
  p._all = stripNegations(p._all, rules);
  p._nameS = stripNegations(p._name, rules);
  p._descS = stripNegations(p._desc, rules);
  p.analysis = p.analysis || {};
  return p;
}

// ---------- Détection ----------
export function detectSpecies(p, rules = defaultRules) {
  if (p.species && rules.species[p.species]) return p.species;
  const tags = new Set(p.categoriesTags || []);
  for (const [id, sp] of Object.entries(rules.species)) if ((sp.tags || []).some((t) => tags.has(t))) return especeContredite(p, id, rules) || id;
  // Sans la marque : « Royal Canin » ne désigne pas une espèce (canin)
  let text = `${norm(p.name)} ${p._cat} ${p._desc}`;
  for (const m of rules.marquesDansLeNom || []) text = removeWord(text, norm(m));
  let best = null, bestScore = 0, bestMots = [];
  for (const [id, sp] of Object.entries(rules.species)) {
    let s = 0; const mots = [];
    for (const w of [...sp.words, ...(sp.pourSeulement || [])]) {
      const nw = norm(w);
      const seulApresPour = (sp.pourSeulement || []).includes(w);
      if (new RegExp(`(pour|for|special|spécial|per|para|dla) (les |le |la |l'|votre |vos |jeunes |petits |o |os |el |los |i )?${escapeRe(nw)}(?=$|[^a-z0-9])`).test(text)) s += 3;
      else if (seulApresPour) s += 0;
      else if (new RegExp(`(au|aux|a la|avec|with|saveur|gout) ${escapeRe(nw)}(?=$|[^a-z0-9])`).test(text)) s += 0; // saveur, pas espèce
      else if ((sp.ambigus || []).includes(w)) s += 0; // aussi un ingrédient (« Chicken & Ocean Fish ») : compte seulement après « pour »
      else if (p.source === 'opf' && (rules.motsEspeceFaibles || []).includes(w)) s += 0; // base de tous les produits : « Bref mon beau lapin », « Les Lapins Crétins »
      else if (hasWord(text, nw)) { s += 1; mots.push(w); }
    }
    // Mot composé qui commence par l'espèce (« kattenhalsband ») : compté une fois, comme le nom de l'espèce
    const prefixes = (rules.prefixesEspece || {})[id] || [];
    const sauf = rules.prefixesEspeceSauf || [];
    const compose = text.split(/[^a-z0-9]+/).find((t) => prefixes.some((pre) => t.startsWith(pre) && t.length >= pre.length + 3) && !sauf.some((x) => t.startsWith(x)) && !sp.words.some((w) => norm(w) === t));
    if (compose && !mots.length) { s += 1; mots.push(compose); }
    if (s > bestScore) { best = id; bestScore = s; bestMots = mots; }
  }
  // Nom seul, sans « pour » : une gamme d'une seule espèce l'emporte (« Pedigree Lapin Carottes » est un aliment pour chien, saveur lapin)
  // Seulement quand le mot trouvé est aussi une saveur ou un mot courant (« lapin ») : « Cesar gato » reste pour chat
  if (best && bestScore < 3 && bestMots.every((w) => (rules.motsEspeceFaibles || []).includes(w))) {
    const gammes = Object.entries(rules.gammesEspece || {}).filter(([, noms]) => hasAny(p._name || '', noms)).map(([k]) => k);
    if (gammes.length === 1 && gammes[0] !== best) return gammes[0];
  }
  return best || especeAnnexe(p, rules);
}

/**
 * Catégorie de la base contredite par l'étiquette : « Aliment complet pour grandes perruches » rangé dans « Nourriture pour chats ».
 * Seulement si le nom ou la dénomination annonce une autre espèce (une seule) et ne parle jamais de celle de la catégorie.
 */
function especeContredite(p, id, rules) {
  const text = `${norm(p.name)} | ${p._desc}`;
  if (hasAny(text, rules.species[id].words)) return null;
  const autres = Object.entries(rules.species).filter(([, sp]) => sp.words.some((w) => new RegExp(`(^|[^a-z])(pour|for) ([a-z]+ ){0,2}${escapeRe(norm(w))}(?=$|[^a-z0-9])`).test(text))).map(([k]) => k);
  return autres.length === 1 ? autres[0] : null;
}

/** Espèce lue ailleurs quand catégories, nom et dénomination ne la disent pas : « aliment complet pour chats » dans le texte, puis gamme d'une seule espèce. */
function especeAnnexe(p, rules) {
  if (p.source === 'opf') return null; // base de tous les produits : trop incertain
  const annoncees = Object.entries(rules.species).filter(([, sp]) => [...sp.words, ...(sp.pourSeulement || [])].some((w) => new RegExp(`(^|[^a-z])(pour|for|fur|voor|per|para|dla) (les |jeunes |adult |los |os |i )?${escapeRe(norm(w))}(?=$|[^a-z0-9])`).test(p._ing || ''))).map(([id]) => id);
  if (annoncees.length) return annoncees.length === 1 ? annoncees[0] : null;
  const gammes = Object.entries(rules.gammesEspece || {}).filter(([, noms]) => hasAny(p._name || '', noms)).map(([id]) => id);
  return gammes.length === 1 ? gammes[0] : null;
}

/** Espèces supplémentaires annoncées par le produit (« pour chien et chat »), hors espèce principale. */
export function detectAlsoSpecies(p, target, rules = defaultRules) {
  if (!target) return [];
  const tags = new Set(p.categoriesTags || []);
  const text = `${norm(p.name)} ${p._cat} ${p._desc}`;
  const also = new Set((p.especes || []).filter((e) => e !== target && rules.species[e]));
  for (const m of rules.multiSpecies || []) {
    if (!m.species.includes(target)) continue;
    if (hasAny(text, m.words) || (m.tagsAll && m.tagsAll.every((t) => tags.has(t)))) m.species.filter((s) => s !== target).forEach((s) => also.add(s));
  }
  // Lapins et rongeurs : une fiche rangée à la fois dans « lapin » et « rongeurs » (foin, paille) vaut pour les deux,
  // sauf si l'étiquette annonce une seule autre espèce sans jamais nommer celle-ci (« pour tous les rongeurs »).
  const groupe = rules.especesTagsCommuns || [];
  if (groupe.includes(target)) {
    for (const s of groupe) {
      if (s === target || also.has(s) || !(rules.species[s].tags || []).some((t) => tags.has(t))) continue;
      const contredite = especeContredite(p, s, rules);
      if (!contredite || contredite === s) also.add(s);
    }
  }
  return [...also];
}

/** Fiche Open Products Facts sans aucune catégorie liée aux animaux (savon, livre…). */
export function notPetProduct(p, target, rules = defaultRules) {
  const tags = p.categoriesTags || [];
  if (!['opf', 'opff'].includes(p.source) || target) return false;
  const nom = `${norm(p.name)} ${p._desc}`; // sans la marque (« Fer à Cheval » n'est pas un cheval)
  // « Shampooing », « Baume » ou « Jouet » seuls ne suffisent pas : cette base contient surtout des produits pour humains
  const faibles = rules.motsEspeceFaibles || [];
  const motsAnimaux = [...Object.values(rules.species).flatMap((s) => s.words).filter((w) => !faibles.includes(w)), ...rules.familyWords.litieres.filter((w) => !(rules.motsLitiereFaibles || []).includes(w)), ...rules.motsAnimauxSurs];
  const tagAnimal = tags.some((t) => (rules.notPetTagHints || []).some((h) => t.includes(h)));
  // Open Pet Food Facts contient aussi des produits pour humains rangés par erreur (« Burrata », catégories fromages) :
  // seulement si toutes les catégories sont des catégories humaines et que rien dans le nom n'évoque un animal (relecture du 29/12/2026)
  if (p.source === 'opff') return tags.length > 0 && !tagAnimal && !hasAny(nom, motsAnimaux) && !hasAny(nom, rules.antiparasiteWords || []);
  if (tags.length) return !tagAnimal;
  // Sans catégorie : rien dans le nom n'évoque un animal ni une famille de produits pour animaux
  return Boolean(norm(p.name)) && !hasAny(nom, motsAnimaux) && !hasAny(nom, rules.antiparasiteWords || []);
}

/** Antiparasitaire (médicament vétérinaire ou biocide) : jamais noté. */
export function isAntiparasite(p, rules = defaultRules) {
  if (hasAny(p._name, rules.outils || [])) return false;
  const tags = new Set(p.categoriesTags || []);
  if ((rules.antiparasiteTags || []).some((t) => tags.has(t))) return true;
  const text = `${p._name} ${p._cat} ${p._desc}`;
  return hasAny(text, rules.antiparasiteWords || []) || hasAny(p._name, rules.medicineBrands || []);
}

/** Énergie déclarée trop faible pour les protéines et graisses annoncées (coefficients d'Atwater modifiés). */
export function energyIncoherent(analysis = {}, rules = defaultRules) {
  const I = rules.nutrition.implausible;
  const e = analysis.energyKcal;
  if (!I || !Number.isFinite(e) || e <= 0) return false;
  const mini = (analysis.protein || 0) * I.atwater.protein + (analysis.fat || 0) * I.atwater.fat;
  return mini > e * I.energyTolerance;
}

/**
 * Humidité connue avec assez de certitude pour juger l'analyse : déclarée, ou aliment sec annoncé par son nom
 * (et pas aussi un mot d'aliment humide). Sinon null.
 */
export function knownMoisture(p, rules = defaultRules) {
  if (Number.isFinite(p.analysis?.moisture)) return p.analysis.moisture;
  const text = `${p._name || ''} ${p._cat || ''}`;
  if (hasAny(text, rules.nutrition.dryWords || []) && !hasAny(text, rules.nutrition.wetWords)) return rules.nutrition.defaultMoisture.sec;
  return null;
}

/**
 * Analyse nutritionnelle impossible (erreur d'unité ou de saisie).
 * `moisture` (facultatif) : humidité connue (voir knownMoisture) ; avec elle, une énergie incohérente est ignorée
 * si l'analyse ramenée à la matière sèche reste possible.
 */
export function analysisImplausible(analysis = {}, rules = defaultRules, moisture = null) {
  const I = rules.nutrition.implausible;
  if (!I) return false;
  const keys = ['protein', 'fat', 'fiber', 'ash', 'moisture'];
  const vals = keys.map((k) => analysis[k]).filter(Number.isFinite);
  if (vals.some((v) => v > 100)) return true;
  if (vals.reduce((s, v) => s + v, 0) > I.sumMax) return true;
  if (energyIncoherent(analysis, rules)) return !energyIgnorable(analysis, rules, moisture);
  return false;
}

/** Énergie incohérente mais analyse possible en matière sèche, format connu : c'est l'énergie qui est fausse. */
function energyIgnorable(analysis, rules, moisture) {
  if (!Number.isFinite(moisture) || moisture >= 100) return false;
  const dry = ['protein', 'fat', 'fiber', 'ash'].reduce((s, k) => s + (Number.isFinite(analysis[k]) ? analysis[k] : 0), 0);
  return (dry / (100 - moisture)) * 100 <= rules.nutrition.implausible.sumMax;
}

/** Analyse déclarée absente, incomplète ou invraisemblable pour l'espèce. */
function analyseADefaut(p, species, rules) {
  const a = p.analysis;
  if (!Number.isFinite(a.protein) || !Number.isFinite(a.fat) || analysisImplausible(a, rules, knownMoisture(p, rules))) return true;
  return proteinesInvraisemblables(p, species, rules);
}

function proteinesInvraisemblables(p, species, rules) {
  const ref = rules.nutrition.bySpecies[species];
  return Boolean(ref?.protein) && (p.analysis.protein / (100 - moistureOf(p, rules).value)) * 100 < ref.protein[0] * rules.nutrition.implausibleFactor;
}

/**
 * Analyse à retenir : celle des cases de la base si elle est utilisable, sinon celle lue dans le texte de l'étiquette.
 * Quand les deux disent la même chose, la lecture complète seulement les constituants manquants.
 * Renvoie les constituants lus et utilisés (pour le signaler sur la fiche), ou null.
 */
function retenirAnalyse(p, species, rules) {
  const lue = p._lue;
  const R = rules.lectureAnalyse;
  if (!lue || !['alimentation', 'friandises'].includes(p.family)) return null;
  if (!analyseADefaut(p, species, rules)) {
    const pareil = ['protein', 'fat'].every((k) => Math.abs(p.analysis[k] - lue[k]) <= R.tolerance);
    if (!pareil) {
      // Cases de la base et étiquette recopiée en désaccord (cases remplies au hasard, valeurs par portion…) :
      // l'étiquette fait foi si sa lecture est vraisemblable, sinon les cases restent
      if (!R.etiquetteFaitFoi || !lectureVraisemblable(p, lue, species, rules)) return null;
      p.analysis = { ...lue };
      p._desaccordAnalyse = true;
      return lue;
    }
    const ajout = Object.fromEntries(Object.entries(lue).filter(([k]) => !Number.isFinite(p.analysis[k])));
    if (!Object.keys(ajout).length) return null;
    p.analysis = { ...p.analysis, ...ajout };
    return ajout;
  }
  if (!lectureVraisemblable(p, lue, species, rules)) return null;
  p.analysis = { ...lue };
  return lue;
}

/** Analyse lue dans le texte assez sûre pour être retenue (humidité connue ou probable, total possible, protéines plausibles). */
function lectureVraisemblable(p, lue, species, rules) {
  const R = rules.lectureAnalyse;
  const essai = { ...p, analysis: lue };
  const { value, assumed } = moistureOf(essai, rules);
  const humide = value === rules.nutrition.defaultMoisture.humide;
  if (assumed && !humide && knownMoisture(essai, rules) === null && R.especesHumidite.includes(species) && lue.protein < R.proteinesMinSansHumidite) return false;
  const seche = ['protein', 'fat', 'fiber', 'ash'].reduce((s, k) => s + (lue[k] || 0), 0);
  return !((seche / (100 - value)) * 100 > R.sommeMax || analyseADefaut(essai, species, rules));
}

/** Le premier élément de la « composition » est en fait une analyse (« Glucides 17,25 % ») : composition inutilisable. */
export function compositionEstUneAnalyse(p, rules = defaultRules) {
  const premier = norm(p.ingredients?.[0]?.text || '');
  return Boolean(premier) && hasAny(premier, rules.analyseAuLieuIngredients || []);
}

/** Bac à litière, sacs, pelle, tapis : un accessoire. Vrai si le nom, une fois ces mots retirés, ne parle plus de litière. */
export function accessoireLitiere(p, rules = defaultRules) {
  const A = rules.accessoiresLitiere;
  if (!A) return false;
  const nom = norm(p.name || ''); // sans la marque (« World's Best Cat Litter »)
  const parNom = hasAny(nom, A.words);
  const parTag = (p.categoriesTags || []).some((t) => A.tagParts.some((x) => t.includes(x)));
  if (!parNom && !parTag) return false;
  const reste = A.words.reduce((t, w) => removeWord(t, w), nom);
  return !hasAny(reste, rules.familyWords.litieres);
}

export function detectFamily(p, rules = defaultRules) {
  if (hasAny(p._name, rules.outils || [])) return 'jouets';
  if (p.family && rules.families[p.family]) return p.family;
  if (accessoireLitiere(p, rules)) return 'jouets';
  const tags = new Set(p.categoriesTags || []);
  for (const [fam, list] of Object.entries(rules.familyTags)) if (list.some((t) => tags.has(t))) return fam;
  // Rangé avec des aliments (« dry-food-for-dogs »), ou fiche de la base des aliments : une étiquette vague (« accessories-and-supplies »,
  // « toy » pour les petites races) n'en fait pas un accessoire
  const deBase = p.source === 'opff' || [...tags].some((t) => /(^|[-:])(foods?|feed)(-|$)/.test(t) && !rules.familyTagParts.jouets.some((x) => t.includes(x)));
  for (const [fam, parts] of Object.entries(rules.familyTagParts || {})) {
    if (fam === 'jouets' && deBase) continue;
    if ([...tags].some((t) => !/food|feed(?!ers?(-|$))/.test(t) && parts.some((part) => t.includes(part)))) return fam; // « feeders » (mangeoires) n'est pas un aliment
  }
  const text = `${p._name} ${p._cat} ${p._desc}`;
  // Un produit qui déclare ses protéines et ses matières grasses est un aliment, même s'il parle de pelage
  const aliment = (Number.isFinite(p.analysis?.protein) && Number.isFinite(p.analysis?.fat)) || Boolean(p._lue)
    // « Peau et pelage » dans la base des aliments : une gamme de croquettes, pas un soin
    || (p.source === 'opff' && findWords(text, rules.familyWords.soins).every((w) => w === 'pelage'));
  const L = rules.friandisesLanieres;
  if (L && hasAny(p._name, L.words) && !hasAny(`${p._name} ${p._cat}`, [...L.sauf, ...rules.nutrition.wetWords])) return 'friandises';
  const T = rules.jouetsTaille;
  const repas = aliment || (T && hasAny(p._name, [...T.repas, ...rules.nutrition.dryWords, ...rules.nutrition.wetWords]));
  for (const fam of ['litieres', 'soins', 'jouets', 'friandises']) {
    if (aliment && fam === 'soins') continue;
    const mots = findWords(fam === 'jouets' && deBase ? `${p._name} ${p._desc}` : text, rules.familyWords[fam]);
    // « Toy » seul sur un repas : taille de race, pas un jouet
    if (fam === 'jouets' && repas && T && mots.every((w) => T.mots.includes(w))) continue;
    if (mots.length) return fam;
  }
  return 'alimentation';
}

export function isMedicine(p, rules = defaultRules) {
  if (p.isMedicine) return true;
  const tags = new Set(p.categoriesTags || []);
  if (rules.medicineTags.some((t) => tags.has(t))) return true;
  return hasAny(p._all, rules.medicineWords);
}

function additiveCodes(p, rules) {
  const codes = new Set();
  // Étiquettes de la base ouverte : retenues seulement si le texte de l'étiquette cite l'additif (elles sont parfois déduites à tort)
  for (const t of p.additivesTags || []) { const c = String(t).replace(/^[a-z]{2}:/, '').toLowerCase(); if (codeConfirme(p, c)) codes.add(c); }
  for (const c of numerosE(p._ing)) codes.add(c);
  for (const [alias, code] of Object.entries(rules.additives.textAliases)) if (hasWord(p._ing, alias)) codes.add(code);
  return [...codes];
}

function src(rules, sources, key) {
  const s = sources[key];
  return s ? { key, titre: s.titre, court: s.court || s.titre, url: s.url } : null;
}

// Source de nutrition empruntée à une autre espèce (31/12) : phrase ajoutée au texte, vide si la source porte sur cet animal
function emprunt(rules, key, speciesId) {
  const especes = rules.especesDesReperes?.[key];
  if (!especes || especes.includes(speciesId)) return '';
  const noms = especes.map((e) => rules.species[e]?.article || e);
  const liste = noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}` : noms[0];
  return ` Cette source porte sur ${liste} : nous n'en avons pas trouvé pour ${rules.species[speciesId]?.article || 'cet animal'}.`;
}
function sourceSucre(rules, speciesId) {
  const c = rules.composition;
  return rules.sucreSourceParEspece?.[speciesId] || c.noSugarByDiet?.[rules.species[speciesId]?.diet] || c.source.noSugar;
}
function sourcePremier(rules, speciesId, diet) {
  return rules.firstIngredientSourceParEspece?.[speciesId] || rules.firstIngredientSource[diet] || rules.composition.source.firstIngredient;
}

// ---------- Règles de sécurité ----------
export function findToxics(p, speciesId, rules = defaultRules, sources = defaultSources) {
  const list = rules.toxics[speciesId] || [];
  const text = `${p._ing} ${p._descS} ${p._nameS}`;
  const found = [];
  for (const t of list) {
    if (t.familles && p.family && !t.familles.includes(p.family)) continue; // règle propre aux aliments
    const cleaned = (t.except || []).reduce((acc, e) => removeWord(acc, e), text);
    const trouve = findWords(cleaned, t.words);
    // Vu seulement dans le nom ou la description : on ne peut pas affirmer que le produit en contient
    const dansIngredients = findWords((t.except || []).reduce((acc, e) => removeWord(acc, e), p._ing || ''), t.words).length > 0;
    if (!trouve.length) continue;
    // Plusieurs huiles essentielles : « des huiles essentielles d'eucalyptus et de citron », et non « de l'huile essentielle d'eucalyptus, huile essentielle de citron »
    const noms = fr(trouve, rules).split(', ');
    const pluriel = noms.length > 1 && t.textPlusieurs && t.prefixePlusieurs && noms.every((n) => n.startsWith(t.prefixePlusieurs));
    const liste = pluriel ? noms.map((n) => n.slice(t.prefixePlusieurs.length)) : [];
    found.push({ ...t, ...(pluriel ? { text: t.textPlusieurs, trouveTexte: `${liste.slice(0, -1).join(', ')} et ${liste.at(-1)}` } : {}), nb: noms.length, trouve: noms.join(', '), source: src(rules, sources, t.source), parNom: !dansIngredients, sansListe: !(p.ingredients || []).length });
  }
  return found;
}

/** Points de vigilance propres à l'espèce : information sourcée, sans effet sur le score. */
function vigilances(p, speciesId, rules, sources) {
  return (rules.vigilance?.[speciesId] || []).filter((v) => hasAny((v.except || []).reduce((acc, e) => removeWord(acc, e), `${p._ing} ${p._descS} ${p._nameS}`), v.words)).map((v) => {
    const s = src(rules, sources, v.source);
    return { type: 'info', text: fill(v.text, { source: s.court }), source: s };
  });
}

/**
 * Carnivores : premier élément de la liste absent des ingrédients connus, adaptés ou non (« Clementes conservantes… », langue non couverte).
 * L'ingrédient principal est alors inconnu : ni reproche ni point fort possible, donc pas de note.
 */
function premierIngredientInconnu(p, speciesId, rules, lecture) {
  if (!/^carnivore/.test(rules.species[speciesId]?.diet || '')) return false;
  // Premier ingrédient reconnu par la lecture (« Geflügelfleisch ») : on sait l'évaluer, comme dans la grille
  if (lecture?.premier?.groupe === 'animal') return false;
  // Premier ingrédient reconnu dans un autre groupe précis (« harina de trigo » : céréale) : la grille sait le juger (27/12)
  if (lecture?.premier?.reconnu && lecture.premier.groupe && lecture.premier.groupe !== 'autre') return false;
  const fi = firstIngredientCheck(p, speciesId, rules);
  return Boolean(fi.first) && !fi.ok && !hasAny(fi.first, rules.firstIngredientAutres || []);
}

// ---------- Grilles ----------
function nutrientScore(value, [min, lo, hi, max], curve) {
  if (value < min) return curve.belowMin;
  if (value < lo) return curve.atMin + (1 - curve.atMin) * ((value - min) / Math.max(lo - min, 1e-9));
  if (value <= hi) return 1;
  if (value <= max) return 1 - (1 - curve.atMin) * ((value - hi) / Math.max(max - hi, 1e-9));
  return curve.aboveMax;
}

/** Protéines trop basses pour un aliment sec, sans humidité déclarée ni format annoncé : l'aliment est sans doute humide. */
function humiditeDouteuse(p, rules) {
  const v = p.analysis.protein;
  return p.family === 'alimentation' && Number.isFinite(v) && v < rules.lectureAnalyse.proteinesMinSansHumidite && knownMoisture(p, rules) === null;
}

function moistureOf(p, rules) {
  if (Number.isFinite(p.analysis.moisture)) return { value: p.analysis.moisture, assumed: false };
  const texte = `${p._name} ${p._cat}`;
  const wet = hasAny(texte, rules.nutrition.wetWords) || (humiditeDouteuse(p, rules) && hasAny(texte, rules.nutrition.wetHints || []));
  return { value: wet ? rules.nutrition.defaultMoisture.humide : rules.nutrition.defaultMoisture.sec, assumed: true };
}

const fmtKcal = (e) => String(e >= 10 ? Math.round(e) : Math.round(e * 10) / 10).replace('.', ',');

/** Curseur d'une fiche chien ou chat : la valeur placée entre des zones publiées. N'entre jamais dans la note. */
function curseurDe(k, brut, ref, speciesId, croissance, rules) {
  const valeur = Number(brut.toFixed(6)); // 14,000000000000002 % reste 14 %
  const C = rules.nutrition.curseurs[k]; const T = rules.texts.curseur;
  if (!C || !ref.infos) return undefined;
  const [min, calme] = ref[k];
  const zones = k === 'protein'
    ? [{ a: min, nom: T.basProt, ton: 'bas' }, ...(calme > min ? [{ a: calme, nom: T.juste, ton: 'moyen' }] : []), { a: C.bout, nom: T.assez, ton: 'bon' }]
    // Jeune animal : le repère des graisses ne vaut que pour un adulte
    : croissance ? [{ a: min, nom: T.bas, ton: 'bas' }, { a: C.bout, nom: T.assez, ton: 'bon' }]
      : [{ a: min, nom: T.bas, ton: 'bas' }, { a: C.repere[speciesId], nom: T.modere, ton: 'bon' }, { a: C.bout, nom: T.gras, ton: 'moyen' }];
  const zone = Math.max(0, zones.findIndex((z, i) => i === zones.length - 1 || (i === 0 || k === 'protein' ? valeur < z.a : valeur <= z.a)));
  return { valeur, bout: C.bout, zones, zone };
}

function scoreNutrition(p, speciesId, max, rules, sources, ctx) {
  const base = rules.nutrition.bySpecies[speciesId];
  // Aliment annoncé pour un jeune animal ou pour tous les âges : minimums de croissance
  const croissance = base?.jeune && ['jeune', 'jeuneEtAdulte', 'tous'].includes(stadeDeVie(p, p.family, rules));
  const ref = croissance ? { ...base, ...base.jeune } : base;
  const notes = [];
  if (!ref) return { evalue: false, points: null, notes: [{ type: 'info', text: 'Pas de repère publié pour cette espèce : cela ne compte pas dans la note.' }] };
  const moist = moistureOf(p, rules);
  const dm = (v) => (v / (100 - moist.value)) * 100;
  const values = {};
  for (const k of ['protein', 'fat', 'fiber', 'ash']) if (Number.isFinite(p.analysis[k])) values[k] = dm(p.analysis[k]);
  if ((ref.carbs || ref.infos?.includes('carbs')) && ['protein', 'fat', 'fiber', 'ash'].every((k) => values[k] !== undefined)) {
    values.carbs = Math.max(0, 100 - values.protein - values.fat - values.fiber - values.ash);
  }
  const keys = Object.keys(ref).filter((k) => Array.isArray(ref[k]) && values[k] !== undefined);
  if (!keys.length) return null;
  let sum = 0, belowMin = false;
  const fr = (n) => String(n).replace('.', ',');
  // Repères sans source publique (choix de la méthode) : donnés à titre indicatif, sans pénalité (cadre juridique : base factuelle)
  // Oiseaux : la source ne porte que sur les perroquets et les perruches
  const indicatif = !sources[ref.source]?.url || (ref.psittacides && !hasAny(`${p._name} ${p._cat}`, rules.psittacides));
  // Chien et chat : bornes FEDIAF. Autres espèces : seul le minimum fait baisser la note, le reste des plages n'est pas un repère publié
  const minimumSeul = !base.jeune;
  for (const k of keys) {
    if (indicatif) {
      sum += 1;
      // 01/01/2027 : eau non déclarée et aucun repère pour l'espèce : pas de calcul « hors eau » sur une quantité d'eau supposée
      // (des souris congelées ne contiennent pas 10 % d'eau). On donne la valeur de l'étiquette, qui est sûre.
      const sansCalcul = moist.assumed;
      if (sansCalcul && !Number.isFinite(p.analysis[k])) continue;
      notes.push({ type: 'info', text: `${rules.nutrition.nutrientLabels[k]} : ${sansCalcul ? `${fr(p.analysis[k])} % d'après l'étiquette` : `${values[k].toFixed(0)} % hors eau`}. Il n'existe pas de repère public reconnu pour cette espèce : cela ne compte pas dans la note.` });
      continue;
    }
    let s = nutrientScore(values[k], ref[k], rules.nutrition.curve);
    if (minimumSeul && values[k] >= ref[k][0]) {
      sum += 1;
      const haut = values[k] > ref[k][3];
      notes.push({ type: haut || k === 'fat' ? 'info' : 'plus', titre: rules.nutrition.nutrientLabels[k], valeur: `${fr(Math.round(values[k] * 10) / 10)} %`, court: haut ? 'C\'est beaucoup pour cette espèce' : `Minimum retenu : ${fr(ref[k][0])} %`, text: `${rules.nutrition.nutrientLabels[k]} : ${fr(Math.round(values[k] * 10) / 10)} % hors eau. ${haut ? 'C\'est beaucoup pour cette espèce. Nous n\'avons pas de maximum publié assez sûr, donc cela ne change pas la note.' : `Le minimum que nous retenons est couvert (${fr(ref[k][0])} %).`}`, source: src(rules, sources, ref.source) });
      continue;
    }
    // Les références valent pour un aliment complet : un aliment complémentaire n'est pas pénalisé
    if (ctx.complementary && s < 1) { sum += 1; notes.push({ type: 'info', text: `${rules.nutrition.nutrientLabels[k]} : ${values[k].toFixed(0)} % hors eau. Cela ne compte pas : ce produit se donne en plus d'un aliment complet.` }); continue; }
    if (values[k] < ref[k][0]) belowMin = true;
    sum += s;
    const label = rules.nutrition.nutrientLabels[k];
    const v = fr(Math.round(values[k] * 10) / 10);
    const age = croissance ? ' pour un jeune animal' : '';
    const curseur = ctx.complementary ? undefined : curseurDe(k, values[k], ref, speciesId, croissance, rules);
    if (curseur) curseur.etiquette = p.analysis[k];
    const ligne = { titre: label, valeur: `${v} %`, curseur };
    const repere = k === 'fat' && !croissance ? rules.nutrition.curseurs.fat.repere[speciesId] : null;
    const zone = repere ? fill(Number(values[k].toFixed(6)) > repere ? rules.texts.graissesGras : rules.texts.graissesModere, { repere: fr(repere), article: speciesId === 'chien' ? 'un chien' : 'un chat' }) : '';
    // Graisses : le minimum est couvert, mais plus il y en a, plus l'aliment est riche en énergie. Ce n'est donc pas une « qualité »
    // (remarque de Chloé, 21/12/2026) : information neutre, sans effet sur la note faute de maximum publié.
    if (s >= 1 && k === 'fat' && ref[k][2] >= 100) notes.push({ type: 'info', ...ligne, court: repere && Number(values[k].toFixed(6)) > repere ? 'À surveiller s\'il grossit facilement' : repere ? 'Quantité modérée' : `Le minimum conseillé est couvert (${fr(ref[k][1])} %)`, text: fill(rules.texts.graisses, { v, min: fr(ref[k][1]), zone }).replace('  ', ' '), source: src(rules, sources, repere ? 'tollObesite' : 'nrc2006') });
    else if (s >= 1) notes.push({ type: 'plus', ...ligne, ...(ref[k][2] >= 100 ? { titre: `Assez de ${label.toLowerCase()}` } : {}), court: ref[k][2] >= 100 ? `Minimum conseillé${croissance && ref[k][0] !== ref[k][1] ? ' pour un très jeune animal' : ''} : ${fr(ref[k][1])} %` : 'Dans les repères conseillés', text: ref[k][2] >= 100 ? `${label} : ${v} % hors eau. C'est au-dessus du minimum conseillé${age} (${fr(ref[k][1])} %)${ref[k][0] !== ref[k][1] ? `, même pour ${croissance ? 'un très jeune animal' : 'un animal calme, qui mange moins'}` : ''}.` : `${label} : ${v} % hors eau. C'est dans les repères conseillés (${fr(ref[k][1])} à ${fr(ref[k][2])} %).`, source: src(rules, sources, ref.source) });
    else {
      const ecart = values[k] < ref[k][0] ? `C'est en dessous du minimum conseillé${age} (${fr(ref[k][0])} %).`
        : values[k] < ref[k][1] ? (ref[k][2] >= 100 ? `C'est assez pour ${croissance ? 'un jeune déjà bien grandi' : 'un animal actif'} (${fr(ref[k][0])} %), mais sous le minimum conseillé pour ${croissance ? 'un très jeune animal' : 'un animal calme, qui mange moins'} (${fr(ref[k][1])} %).` : `C'est un peu en dessous des repères conseillés (${fr(ref[k][1])} à ${fr(ref[k][2])} %).`)
          : `C'est au-dessus des repères conseillés (${fr(ref[k][1])} à ${fr(ref[k][2])} %).`;
      const court = values[k] < ref[k][0] ? 'En dessous du minimum conseillé' : values[k] < ref[k][1] ? (ref[k][2] >= 100 ? `Un peu juste pour ${croissance ? 'un très jeune animal' : 'un animal calme'}` : 'Un peu en dessous des repères') : 'Au-dessus des repères conseillés';
      notes.push({ type: 'moins', cle: 'nutrition', leger: values[k] >= ref[k][0], ...ligne, court, text: `${label} : ${v} % hors eau. ${ecart}`, source: src(rules, sources, ref.source) });
    }
  }
  const infos = (ref.infos || []).filter((k) => values[k] !== undefined).map((k) => `${rules.nutrition.nutrientLabels[k].toLowerCase()} ${values[k].toFixed(0)} %`);
  const sansHorsEau = indicatif && moist.assumed;
  if (infos.length && !sansHorsEau) notes.push({ type: 'info', text: `On trouve aussi, hors eau : ${infos.join(', ')}. Cela ne compte pas dans la note, car nos références ne fixent pas de limite.`, source: ref.noteGlucides && values.carbs !== undefined ? src(rules, sources, ref.noteGlucides) : undefined });
  if (!sansHorsEau) notes.push({ type: 'info', text: rules.texts.horsEau });
  if (moist.assumed && !sansHorsEau) notes.push({ type: 'info', text: `La quantité d'eau n'est pas indiquée. Nous avons compté ${moist.value} %, une valeur courante pour ce type d'aliment.` });
  if (ctx.complementary) notes.push({ type: 'info', text: rules.texts.complementary });
  if (energyIncoherent(p.analysis, rules)) notes.push({ type: 'info', text: fill(rules.texts.energyIgnored, { kcal: fmtKcal(p.analysis.energyKcal) }) });
  if (indicatif) return { evalue: false, points: null, notes };
  let points = (sum / keys.length) * max;
  const capFactor = Math.min(belowMin ? rules.nutrition.belowMinCap : 1, ctx.nutritionCap ?? 1);
  points = Math.min(points, capFactor * max);
  return { points: round(points), notes, belowMin };
}

function firstIngredientCheck(p, speciesId, rules) {
  const diet = rules.species[speciesId]?.diet;
  const good = rules.firstIngredientGood[diet] || [];
  const first = norm(p.ingredients[0]?.text || '');
  if (!good.length) return { ok: true, neutral: true, first };
  return { ok: hasAny(first, good), first, diet };
}

const good0 = (rules, diet) => rules.firstIngredientGood[diet] || [];

function scoreComposition(p, speciesId, max, grid, rules, sources, ctx) {
  let pts = 0;
  const notes = [];
  const c = rules.composition;
  const L = ctx.lecture;
  // 1. Premier ingrédient : le plus présent en poids
  const fi = firstIngredientCheck(p, speciesId, rules);
  const premier = L?.premier?.nom || p.ingredients[0]?.text || 'non déclaré';
  if (fi.ok || (/^carnivore/.test(fi.diet || '') && L?.premier?.groupe === 'animal')) {
    pts += grid.firstIngredient;
    // Chien : un ingrédient animal en premier n'est ni exigé ni récompensé, c'est donc une information et non une qualité
    // Premier ingrédient flou (« viandes et sous-produits animaux ») : information, pas une qualité (il est compté flou plus bas). Points inchangés.
    if (!fi.neutral) notes.push({ type: c.firstIngredientPart?.[speciesId] === 1 || L?.premier?.categorie ? 'info' : 'plus', titre: fi.diet === 'herbivore' ? 'Des fibres longues en premier' : 'Un ingrédient animal en premier', court: premier, text: fi.diet === 'herbivore' ? `Le premier ingrédient est une source de fibres longues : ${premier}` : `Le premier ingrédient, donc le plus présent, vient d'un animal : ${premier}` });
  } else {
    pts += grid.firstIngredient * (c.firstIngredientPart?.[speciesId] || 0);
    // Chien : aucune source ne fixe un premier ingrédient animal ; c'est une information, pas un reproche
    if (c.firstIngredientPart?.[speciesId] === 1) notes.push({ type: 'info', text: `Le premier ingrédient, donc le plus présent, n'est pas d'origine animale : ${premier}. Information sans effet sur la note du chien.` });
    // Carnivore strict, liste entièrement lue et rien d'animal dedans : dit clairement
    else if (fi.diet === 'carnivore' && L?.lignes.length && L.partReconnue === 1 && !L.lignes.some((l) => l.groupe === 'animal') && !hasAny(p._ing, [...good0(rules, fi.diet), 'animal', 'animale', 'animales', 'animaux'])) notes.push({ type: 'moins', titre: 'Aucun ingrédient animal', court: 'Dans la liste, tout vient de plantes ou de minéraux', text: `Nous n'avons trouvé aucun ingrédient d'origine animale dans la liste. ${speciesId === 'chat' ? 'Le chat' : 'Cet animal'} est un carnivore strict : parlez-en à votre vétérinaire avant de choisir cet aliment.${emprunt(rules, sourcePremier(rules, speciesId, fi.diet), speciesId)}`, source: src(rules, sources, sourcePremier(rules, speciesId, fi.diet)) });
    else notes.push({ type: 'moins', titre: fi.diet === 'herbivore' ? 'Pas de fibres longues en premier' : 'Pas d\'ingrédient animal en premier', court: premier, text: `${fi.diet === 'herbivore' ? `Le premier ingrédient, donc le plus présent, n'est pas une source de fibres longues : ${premier}` : `Le premier ingrédient, donc le plus présent, n'est pas d'origine animale : ${premier}`}.${emprunt(rules, sourcePremier(rules, speciesId, fi.diet), speciesId)}`, source: src(rules, sources, sourcePremier(rules, speciesId, fi.diet)) });
  }
  // 2. Précision des noms : part des ingrédients nommés, les premiers de la liste comptant davantage
  const precision = L ? L.precision : 0;
  pts += grid.named * precision;
  const vagues = [...new Set((L?.categories || []).map((l) => l.nom.toLowerCase()))];
  const total = L?.lignes.length || 0; const flous = L?.categories.length || 0;
  const clairs = { cle: 'noms', valeur: `${total - flous} sur ${total}`, court: 'ingrédients appelés par leur nom' };
  if (vagues.length) notes.push({ type: 'moins', cle: 'noms', valeur: `${flous} sur ${total}`, clairs: `${total - flous} sur ${total}`, court: 'ingrédients donnés sans dire lesquels', titre: 'Étiquette floue', text: `L'étiquette reste floue sur ${vagues.length > 1 ? `${vagues.length} ingrédients` : 'un ingrédient'} : ${vagues.join(', ')}. C'est permis, mais on ne sait pas exactement ce qu'il y a dedans.`, source: src(rules, sources, c.source.named) });
  else {
    // Un ingrédient que l'appli ne reconnaît pas n'est jamais compté comme « appelé par son nom »
    const inconnus = (L?.lignes || []).filter((l) => !l.reconnu).length;
    notes.push(inconnus
      ? { type: 'plus', ...clairs, valeur: `${total - inconnus} sur ${total}`, titre: 'Étiquette plutôt claire', text: `L'étiquette appelle les ingrédients par leur nom. L'appli n'a pas reconnu ${inconnus > 1 ? `${inconnus} d'entre eux` : 'l\'un d\'entre eux'}.` }
      : { type: 'plus', ...clairs, titre: 'Étiquette claire', text: 'Tous les ingrédients sont appelés par leur nom' });
  }
  // 3. Quantités déclarées
  if (Number.isFinite(L?.premier?.percent)) { pts += grid.percentages; notes.push({ type: 'plus', titre: 'Quantité indiquée', valeur: `${String(L.premier.percent).replace('.', ',')} %`, court: 'pour le premier ingrédient', text: `L'étiquette donne la quantité du premier ingrédient : ${String(L.premier.percent).replace('.', ',')} %` }); }
  else if (p.ingredients.some((i) => Number.isFinite(i.percent))) { pts += grid.percentages * c.pourcentagePartiel; notes.push({ type: 'moins', titre: 'Quantités en partie indiquées', court: 'Pas celle du premier ingrédient', text: 'L\'étiquette donne quelques quantités, mais pas celle du premier ingrédient', source: src(rules, sources, c.source.percentages) }); }
  else notes.push({ type: 'moins', titre: 'Quantités non indiquées', court: 'On ne sait pas combien il y en a', text: 'L\'étiquette ne donne aucune quantité', source: src(rules, sources, c.source.percentages) });
  // 4. Sucres ajoutés (alimentation seulement : les friandises ont leur propre critère)
  if (grid.noSugar) {
    const sugars = findWords(p._ingSucres ?? p._ing, rules.addedSugars);
    if (!sugars.length) { pts += grid.noSugar; notes.push({ type: 'plus', titre: 'Pas de sucre ajouté', court: 'Aucun dans la liste', text: 'Pas de sucre ajouté dans la liste' }); }
    else notes.push({ type: 'moins', titre: 'Sucre ajouté', court: fr(sugars, rules), text: `Contient du sucre ajouté : ${fr(sugars, rules)}.${['chien', 'chat', 'furet'].includes(speciesId) ? ' Le chien et le chat n\'ont pas besoin de sucre dans leur repas.' : ''}${emprunt(rules, sourceSucre(rules, speciesId), speciesId)}`, source: src(rules, sources, sourceSucre(rules, speciesId)) });
  }
  // 5. Règles propres à l'espèce ou au régime
  const diet = rules.species[speciesId]?.diet;
  for (const r of rules.speciesRules) {
    if (r.species && !r.species.includes(speciesId)) continue;
    if (r.diets && !r.diets.includes(diet)) continue;
    if (r.psittacides && !hasAny(`${p._name} ${p._cat}`, rules.psittacides)) continue;
    if (r.completeOnly && !ctx.complete) continue;
    let hit = false;
    // `ignorer` : expressions retirées avant la recherche (« huile de tournesol » n'est pas une graine de tournesol)
    if (r.words) { const t = (r.ignorer || []).reduce((x, w) => removeWord(x, w), p._all); hit = hasAny(t, r.words) && !(r.unless && hasAny(p._all, r.unless)); }
    // `composants` : des granulés donnés comme un ingrédient parmi d'autres, c'est un mélange (« Granulés (…), blé, maïs »)
    if (!hit && r.composants && p.ingredients.length > 1) hit = p.ingredients.some((i) => r.composants.some((c) => norm(i.text || '').startsWith(norm(c))));
    if (r.requireAny) hit = !hasAny(p._all, r.requireAny);
    if (r.firstWords) hit = hasAny(norm(p.ingredients[0]?.text || ''), r.firstWords);
    if (hit) { if (r.capNutrition) ctx.nutritionCap = rules.nutrition.belowMinCap; pts -= r.penalty; notes.push({ type: r.penalty ? 'moins' : 'info', cle: 'espece', text: r.text, source: src(rules, sources, r.source) }); }
  }
  // Jamais le maximum quand un point faible est relevé
  return { points: clamp(notes.some((n) => n.type === 'moins') ? Math.min(round(pts), max - 1) : round(pts), 0, max), notes };
}

function scoreAdditives(p, speciesId, max, rules, sources, ctx) {
  const codes = additiveCodes(p, rules);
  const A = rules.additives;
  const L = ctx.lecture;
  // La fiche ne dit rien des additifs : ni reproche ni point fort possible
  if (!codes.length && !L?.additifsConnus) return { evalue: false, points: null, notes: [{ type: 'info', text: rules.texts.additifsInconnus }] };
  let pts = max;
  const notes = [];
  for (const code of codes) {
    const b = A.bannedEU[code];
    if (b) { pts = 0; notes.push({ type: 'moins', titre: `${b.name} (${code.toUpperCase()})`, court: 'Refusé en Europe dans l\'alimentation des animaux', text: `${b.name} (${code.toUpperCase()}) : substance refusée en Europe dans l'alimentation des animaux`, source: src(rules, sources, b.source) }); }
  }
  for (const code of codes) {
    const a = A.list[code];
    if (!a || (a.especes && !a.especes.includes(speciesId))) continue;
    const cl = A.classes[a.classe];
    const avis = a.texte?.[speciesId] || cl.label;
    pts -= cl.penalty;
    notes.push(cl.penalty > 0
      ? { type: 'moins', titre: `${a.name} (${code.toUpperCase()})`, court: avis.replace(/^./, (x) => x.toUpperCase()), text: `${a.name} (${code.toUpperCase()}) : ${avis}`, source: src(rules, sources, a.source) }
      : { type: 'info', text: fill(rules.texts.additifEvalue, { name: a.name, code: code.toUpperCase(), avis }), source: src(rules, sources, a.sources?.[speciesId] || a.source) });
  }
  const anonymes = (L?.additifs || []).filter((a) => a.anonyme && a.id !== 'aromes');
  const commerciaux = L?.additifsCommerciaux || [];
  // Seules des familles sont citées (« colorant, conservateur ») : on ne sait pas lesquels, donc ni qualité ni points (méthode 2.31)
  const nommes = (L?.additifs || []).filter((a) => !a.anonyme && a.id !== 'aromes');
  if (!codes.length && anonymes.length && !nommes.length && !commerciaux.length && !(L?.additifsInconnus || []).length) {
    return { evalue: false, points: null, notes: [{ type: 'info', anonymes: true, text: fill(rules.texts.additifsAnonymes, { liste: anonymes.map((a) => a.nom.toLowerCase()).join(', '), cap: rules.additives.plafondInconnu }), source: src(rules, sources, 'reg767') }] };
  }
  if (anonymes.length) notes.push({ type: 'info', text: `${anonymes.map((a) => a.nom).join(', ')} : l'étiquette ne dit pas lesquels. C'est permis, et vous pouvez le demander au fabricant.`, source: src(rules, sources, 'reg767') });
  if (commerciaux.length) notes.push({ type: 'info', text: fill(rules.texts.additifsCommerciaux, { liste: commerciaux.map((n) => `« ${n} »`).join(', ') }) });
  // Numéro E absent de notre liste, ou mal lu (méthode 2.51) : on le dit, sans rien affirmer
  const codesInconnus = (L?.additifsInconnus || []).map((c) => c.toUpperCase());
  if (codesInconnus.length) notes.push({ type: 'info', text: fill(rules.texts.additifsCodesInconnus, { liste: codesInconnus.map((n) => `« ${n} »`).join(', ') }) });
  if (!notes.some((n) => n.type === 'moins')) notes.unshift({ type: 'plus', titre: 'Substances ajoutées', court: commerciaux.length || codesInconnus.length ? 'Rien à signaler parmi celles que nous connaissons' : anonymes.length ? 'Rien à signaler parmi celles qui sont nommées' : 'Rien à signaler parmi celles indiquées', text: commerciaux.length || codesInconnus.length ? 'Rien à signaler parmi les additifs que nous connaissons' : 'Rien à signaler parmi les additifs indiqués' });
  return { points: clamp(round(pts), 0, max), notes, codes };
}

function scoreTreatNutrients(p, speciesId, max, rules, sources) {
  const T = rules.treats;
  let pts = max;
  const notes = [];
  const sugars = findWords(p._ingSucres ?? p._ing, rules.addedSugars);
  if (sugars.length) { pts -= T.sugarPenalty; notes.push({ type: 'moins', titre: 'Sucre ajouté', court: fr(sugars, rules), text: `Contient du sucre ajouté : ${fr(sugars, rules)}.${['chien', 'chat', 'furet'].includes(speciesId) ? ' Le chien et le chat n\'ont pas besoin de sucre dans leur repas.' : ''}${emprunt(rules, sourceSucre(rules, speciesId), speciesId)}`, source: src(rules, sources, sourceSucre(rules, speciesId)) }); }
  if (!sugars.length) notes.push({ type: 'plus', titre: 'Pas de sucre ajouté', court: 'Aucun dans la liste', text: 'Pas de sucre ajouté dans la liste' });
  // Sel : aucune source ne montre un problème chez l'animal en bonne santé → information
  const salt = findWords(p._ing, rules.saltWords);
  if (salt.length) notes.push({ type: 'info', text: rules.texts.sel + emprunt(rules, T.source.salt, speciesId), source: src(rules, sources, T.source.salt) });
  if (energyIncoherent(p.analysis, rules)) notes.push({ type: 'info', text: fill(rules.texts.energyIgnored, { kcal: fmtKcal(p.analysis.energyKcal) }) });
  return { points: clamp(round(pts), 0, max), notes };
}

/** Ingrédients à surveiller d'un soin (rules.careRisks), avec leur source. */
const risquesDuSoin = (p, rules, sources) => rules.careRisks.filter((r) => hasAny(p._ing, r.words))
  .map((r) => ({ type: 'moins', titre: r.label, court: r.court || r.d.split('. ')[0].replace(/\.$/, ''), text: `${r.label} : ${r.d}`, source: src(rules, sources, r.source), retrait: r.penalty }));

function scoreCare(p, speciesId, family, rules, sources) {
  const crit = rules.families[family].criteria;
  const out = {};
  // Ingrédients à risque
  const n1 = risquesDuSoin(p, rules, sources);
  const pts = crit[0].max - n1.reduce((s, n) => s + n.retrait, 0);
  // Ce que l'appli ne connaît pas est dit, sans enlever de points au produit
  const inconnus = (p._lecture?.lignes || []).filter((l) => !l.reconnu).map((l) => `« ${l.nom} »`);
  if (!n1.length) n1.push({ type: 'plus', titre: 'Ingrédients', court: 'Aucun de notre liste à surveiller', text: 'Aucun ingrédient de notre liste à surveiller' });
  if (inconnus.length) n1.push({ type: 'info', titre: inconnus.length > 1 ? `${inconnus.length} ingrédients que nous ne connaissons pas` : 'Un ingrédient que nous ne connaissons pas', court: 'La note ne dit rien sur ce point', text: fill(rules.texts.ingredientInconnu, { liste: inconnus.join(', ') }) });
  out.risques = { points: clamp(pts, 0, crit[0].max), notes: n1 };
  // Adaptation
  const C = rules.care;
  out.adaptation = speciesId
    ? { points: C.speciesDeclared, notes: [{ type: 'plus', titre: 'Animal indiqué', court: [speciesId, ...(p._also || [])].map((s) => rules.species[s].label).join(', '), text: `L'étiquette dit pour quel animal il est fait : ${[speciesId, ...(p._also || [])].map((s) => rules.species[s].label.toLowerCase()).join(', ')}` }] }
    : { points: C.speciesMissing, notes: [{ type: 'moins', titre: 'Animal non indiqué', court: 'L\'étiquette ne le dit pas', text: 'L\'étiquette ne dit pas pour quel animal il est fait', source: src(rules, sources, C.source.adaptation) }] };
  // Transparence
  const n = p.ingredients.length;
  // Une « base lavante » ou des « agents nettoyants » ne disent pas ce qu'ils contiennent : la liste n'est pas complète
  const vagues = findWords(p._ing, C.vagues || []);
  const tp = n >= C.fullListMinItems && !vagues.length ? C.fullList : n > 0 ? C.partialList : C.noList;
  out.transparence = { points: tp, notes: [tp === C.fullList ? { type: 'plus', titre: 'Liste détaillée', court: `${n} ingrédients indiqués`, text: 'La liste des ingrédients est détaillée' } : { type: 'moins', titre: 'Liste incomplète', court: vagues.length ? 'Un mélange n\'est pas détaillé' : 'Il semble manquer des ingrédients', text: vagues.length ? `« ${fr(vagues, rules)} » : l'étiquette ne dit pas ce qu'il y a dedans` : 'La liste des ingrédients semble incomplète', source: src(rules, sources, C.source.transparence) }] };
  return out;
}

// « 88% bois résineuxPouvoir absorbant… » : texte collé, le mot est cherché aussi à l'intérieur
const a_resineux = (text, L) => hasAny(text, L.softwood) || (L.softwoodStems || []).some((m) => norm(text).includes(m));
/** Désodorisant ou perles à ajouter à la litière : noté avec les règles des litières, mais ce n'est pas une litière. */
const estAdditifLitiere = (p, rules) => hasAny(p._name, rules.litter.additifWords || []);
function scoreLitter(p, speciesId, family, rules, sources) {
  const L = rules.litter;
  const crit = rules.families[family].criteria;
  const text = p._all;
  const out = {};
  let r = crit[0].max; const n1 = [];
  const quoi = estAdditifLitiere(p, rules) ? 'Produit parfumé' : 'Litière parfumée';
  if (hasAny(text, L.perfume)) { r -= L.perfumePenalty; n1.push({ type: 'moins', titre: quoi, court: 'À éviter pour un chat sensible des bronches', text: `${quoi}. Les parfums sont à éviter pour un chat sensible des bronches.`, source: src(rules, sources, L.perfumeSource) }); }
  if (hasAny(text, L.dusty) && !hasAny(p._allRaw, L.dustFree)) { r -= L.dustPenalty; n1.push({ type: 'moins', titre: 'Poussière possible', court: 'Matière minérale, sans la mention « sans poussière »', text: 'Matière minérale, sans la mention « sans poussière ». La poussière de litière fait partie des causes possibles d\'asthme du chat.', source: src(rules, sources, L.dustSource) }); }
  if (!n1.length) n1.push({ type: 'plus', titre: 'Parfum et poussière', court: 'Rien à signaler', text: 'Pas de parfum indiqué. Cette matière n\'est pas dans notre liste des litières poussiéreuses.' });
  out.respiratoire = { points: clamp(r, 0, crit[0].max), notes: n1 };
  let a = crit[1].max; const n2 = [];
  if (speciesId && L.smallAnimals.includes(speciesId) && hasAny(text, L.clumping)) { a -= L.clumpingSmallPenalty; n2.push({ type: 'moins', titre: 'Litière qui forme des blocs', court: 'Déconseillée aux petits animaux', text: `Cette litière forme des blocs. Si un lapin en avale, elle peut bloquer son intestin.${speciesId === 'lapin' ? '' : ' Par prudence, évitez-la aussi pour les autres petits animaux.'}`, source: src(rules, sources, L.clumpingSource) }); }
  if (speciesId && L.rodents.includes(speciesId) && a_resineux(text, L) && !hasAny(text, L.softwoodTreated)) { a -= L.softwoodPenalty; n2.push({ type: 'moins', titre: 'Bois résineux', court: 'Pin, sapin ou cèdre', text: `Bois résineux (pin, sapin, cèdre). Chez le rat et la souris, les odeurs de ces bois modifient le travail du foie.${speciesId === 'lapin' ? ' Nous n\'avons pas trouvé d\'étude sur le lapin : c\'est une précaution.' : ''} L'étiquette ne dit pas s'il a été traité`, source: src(rules, sources, L.softwoodSource) }); }
  // Bois sans essence nommée, ou résineux absent de notre source : on ne peut pas dire qu'elle convient (note limitée, voir plus bas)
  let essenceInconnue = false;
  if (speciesId && L.rodents.includes(speciesId) && !a_resineux(text, L)) {
    const sansSource = findWords(text, L.boisNonEtudies || []);
    const generique = !sansSource.length && hasAny(text, L.boisGenerique || []) && !hasAny(text, L.boisNommes || []);
    if (sansSource.length || generique) {
      essenceInconnue = true;
      n2.push({ type: 'moins', cle: 'essence', titre: sansSource.length ? 'Bois résineux peu étudié' : 'Bois non précisé', court: sansSource.length ? `${fr(sansSource, rules)} : nous n'avons pas de source` : 'L\'étiquette ne dit pas de quel bois il s\'agit', text: fill(sansSource.length ? rules.texts.essenceNonEtudiee : rules.texts.essenceInconnue, { essence: fr(sansSource, rules), pluriel: rules.pluriels[speciesId] }), source: src(rules, sources, L.softwoodSource) });
    }
  }
  if (!n2.length) n2.push({ type: speciesId ? 'plus' : 'info', ...(speciesId ? { titre: `Pour ${rules.species[speciesId].article}` } : {}), court: 'Rien dans notre liste ne la déconseille', text: speciesId ? `Rien dans notre liste ne la déconseille pour ${rules.species[speciesId].article}` : 'Rien dans notre liste ne la déconseille' });
  out.adaptation = { points: clamp(a, 0, crit[1].max), notes: n2, essenceInconnue };
  const mats = findWords(p._prodRaw, L.materials);
  out.transparence = mats.length
    ? { points: L.transparence.declared, notes: [{ type: 'plus', titre: 'Matière indiquée', court: fr(mats, rules), text: `Matière indiquée : ${fr(mats, rules)}` }] }
    : { points: L.transparence.missing, notes: [{ type: 'moins', titre: 'Matière non indiquée', court: 'L\'étiquette ne le dit pas', text: 'Matière non déclarée', source: src(rules, sources, rules.care.source.transparence) }] };
  return out;
}

/** Matériaux reconnus d'un jouet ou accessoire ; « simili cuir » n'est pas du cuir : la matière réelle n'est pas dite. */
function materiauxJouet(p, rules) {
  const T = rules.toys;
  return findWords((T.materialsExcept || []).reduce((acc, e) => removeWord(acc, e), p._prodRaw), T.materials);
}

/** Jouets et accessoires : constats sans note (matériaux déclarés, liste de vigilance, petites pièces). */
function constatsJouet(p, rules, sources) {
  const T = rules.toys;
  const cleaned = T.freeClaims.reduce((acc, e) => removeWord(acc, e), p._all);
  const textePhysique = (T.physicalExcept || []).reduce((acc, e) => removeWord(acc, e), p._all);
  const notes = [];
  const mats = materiauxJouet(p, rules);
  const pieces = findWords(textePhysique, T.piecesCitees);
  const risques = [...T.badMaterials.filter((b) => hasAny(cleaned, b.words)), ...T.physicalRisks.filter((r) => hasAny(textePhysique, r.words))];
  for (const r of risques) notes.push({ type: 'moins', titre: r.label, court: r.d.split('. ')[0].replace(/\.$/, ''), text: `${r.label} : ${r.d}`, source: src(rules, sources, r.source) });
  if (hasAny(p._allRaw, T.freeClaims)) notes.push({ type: 'plus', titre: 'Sans phtalates ou sans bisphénol', court: 'Selon le vendeur', text: 'Le vendeur indique : sans phtalates ou sans bisphénol' });
  if (pieces.length) notes.push({ type: 'info', cle: 'pieces', titre: 'Petites pièces', court: fr(pieces, rules), text: `Petites pièces indiquées : ${fr(pieces, rules)}. Vérifiez souvent qu'elles tiennent bien.` });
  if (mats.length && !hasAny(p._prodRaw, T.flou) && (({ liste, autres }) => !autres.length && !liste.some((m) => m.type === 'inconnue'))(lireMatieres([p.ingredientsText, p.materials].filter(Boolean).join(', '), sources)) && !T.badMaterials.some((b) => hasAny(cleaned, b.words))) notes.push({ type: 'plus', titre: 'Matières indiquées', court: lireMatieres([p.ingredientsText, p.materials].filter(Boolean).join(', '), sources).liste.map((m) => m.nom).join(', '), text: 'Les matières sont indiquées' }, { type: 'info', titre: 'PVC, phtalates, bisphénol', court: 'La fiche n\'en cite pas', text: rules.texts.pvcNonCite });
  return notes;
}

// ---------- Informations environnementales (faits uniquement) ----------
// Allégation environnementale générique (directive UE 2024/825) : un texte du vendeur qui en contient n'est jamais repris
export function hasGenericClaim(text, rules = defaultRules) {
  const E = rules.environment;
  const t = norm(String(text || ''));
  return (E.packagingClaimStems || []).some((r) => t.includes(r)) || hasAny(t, E.packagingClaimWords || []);
}
/** Origine déclarée : lieu de fabrication, origine des ingrédients. `connue` est faux quand rien n'est indiqué. */
export function origineDe(p, rules = defaultRules) {
  const fabrication = environmentFacts(p, rules).find((f) => f.startsWith('Fabriqué en') || f.startsWith('Lieu de fabrication')) || null;
  const propre = String(p.origins || '').replace(/\b[a-z]{2}:/g, '').split(',').map((x) => paysFr(x, rules) || x.trim()).filter(Boolean).join(', ');
  const ingredients = propre && !/^(unknown|inconnue?|non .*)$/i.test(propre) && !hasGenericClaim(propre, rules) ? propre.slice(0, 160) : null;
  const details = (p.originesIngredients || []).filter((x) => x.nom && x.origine).slice(0, 30);
  return { fabrication, ingredients, details, connue: Boolean(fabrication || ingredients || details.length) };
}

/** « United States » ou « france » → nom français du pays, ou undefined. */
function paysFr(texte, rules) {
  const t = norm(texte).trim();
  return Object.entries(rules.environment.countries).find(([k, c]) => norm(c) === t || k.replace('en:', '').replace(/-/g, ' ') === t)?.[1];
}

export function environmentFacts(p, rules = defaultRules) {
  const E = rules.environment;
  const facts = [];
  const pack = norm([p.packaging, (p.packagingTags || []).join(' ')].join(' ').replace(/en:|fr:|-/g, ' '));
  for (const f of E.packaging) if (hasAny(pack, f.words) && !facts.includes(f.fact)) facts.push(f.fact);
  const libre = String(p.packaging || '').replace(/\s*,\s*/g, ', ').replace(/\s+/g, ' ').trim();
  const allegation = hasGenericClaim(libre, rules);
  if (!facts.length && libre && !allegation && !/(^|,)\s*(en|fr):/.test(libre) && E.texts.packagingDeclared) {
    const max = E.packagingDeclaredMax || 80;
    facts.push(fill(E.texts.packagingDeclared, { text: libre.length > max ? `${libre.slice(0, max - 1).trim()}…` : libre }));
  }
  const labels = new Set();
  for (const t of p.labelsTags || []) if (E.labels[t]) labels.add(E.labels[t]);
  const ltext = norm(p.labels);
  for (const [w, l] of Object.entries(E.labelWords)) if (hasWord(ltext, w)) labels.add(l);
  facts.push(...labels);
  const made = (p.manufacturingCountriesTags || []).map((t) => E.countries[t]).filter(Boolean);
  if (/^\s*(inconnue?s?|unknown|non .*)\s*$/i.test(p.manufacturingPlaces || '')) p = { ...p, manufacturingPlaces: '' };
  if (!made.length && p.manufacturingPlaces) {
    const known = paysFr(p.manufacturingPlaces, rules);
    if (known) made.push(known);
  }
  if (made.length) facts.push(fill(E.texts.made, { country: made.join(', ') }));
  else if (p.manufacturingPlaces) {
    const lieu = String(p.manufacturingPlaces).replace(/\s*,\s*/g, ', ').trim().replace(/\bEU\b/g, 'UE');
    facts.push(fill(E.texts.madePlace, { place: lieu.charAt(0).toUpperCase() + lieu.slice(1) }));
  }
  const ren = findWords(norm(`${p.materials || ''} ${p._desc} ${p.labels || ''}`), E.renewable);
  if (ren.length && p.family !== 'alimentation') facts.push(fill(E.texts.renewable, { list: ren.join(', ') }));
  return facts;
}

/**
 * Liste d'ingrédients issue d'une lecture automatique ratée (« rnaîs, bé, graiss hy&dygt gbh… ») :
 * symboles parasites, ou trop de fragments de mots très courts ou sans voyelle.
 */
export function ingredientsIllisibles(p, rules = defaultRules) {
  const brut = String(p.ingredientsText || (p.ingredients || []).map((i) => i.text).join(', '));
  if (!brut.trim()) return false;
  const R = rules.lisibilite;
  if (/[#@{}|\\¤§]/.test(brut) || /[a-zà-ÿ]&[a-zà-ÿ]/i.test(brut)) return true;
  // Début de la liste coupé (« rolised); minerals ») : l'ingrédient principal est inconnu
  if (/^[^(]*[a-zà-ÿ]{3,}[^(]*\)/i.test(brut)) return true;
  // Parenthèses ouvertes et jamais refermées : morceaux de texte coupés (relecture du 30/12)
  if (R.parenthesesOuvertes && (brut.match(/\(/g) || []).length - (brut.match(/\)/g) || []).length >= R.parenthesesOuvertes) return true;
  const mots = brut.toLowerCase().split(/[^a-zà-ÿœæµ]+/i).filter(Boolean);
  // Texte court sans vraie liste (un seul élément) avec un mot à casse mêlée (« éQuilibre BIO ainstinct ») : lecture ratée
  if (mots.length < R.motsMin) {
    const unSeulElement = !/[,;(%:]/.test(brut);
    return Boolean(R.casseMelee && unSeulElement && /(^|[^a-zà-ÿ])[a-zà-ÿ]+[A-ZÀ-Ý][a-zà-ÿ]/.test(brut));
  }
  const courts = new Set(R.motsCourts);
  const fragments = mots.filter((m) => !courts.has(m) && (m.length <= 2 || !/[aeiouyàâäéèêëîïôöùûüÿœæ]/.test(m)));
  return fragments.length / mots.length > R.partFragments;
}

// ---------- Profil ----------
function minAgeMonths(p, rules) {
  if (rules.lifeStages?.families && !rules.lifeStages.families.includes(p.family)) return null;
  const text = `${p._name} ${p._cat} ${p._desc}`;
  for (const pat of rules.ageRules.patterns) {
    const re = new RegExp(escapeRe(norm(pat)).replace('\\{n\\}', '(\\d{1,2})'));
    const m = text.match(re);
    if (m) return parseInt(m[1], 10);
  }
  for (const pat of rules.ageRules.yearPatterns) {
    const re = new RegExp(escapeRe(norm(pat)).replace('\\{n\\}', '(\\d{1,2})'));
    const m = text.match(re);
    if (m) return parseInt(m[1], 10) * 12;
  }
  return null;
}

/** Le nom dit « NAC » : l'espèce est peut-être visée, l'étiquette ne la nomme pas. */
export const annonceNac = (p, espece, rules = defaultRules) => rules.nac.species.includes(espece) && hasAny(norm(p.name), rules.nac.words);

/**
 * Produit pour « les rongeurs » sans autre précision, et animal qui est un rongeur à part (cobaye, chinchilla) :
 * on ne sait pas s'il lui convient. Si l'étiquette nomme un rongeur précis (hamster, rat…), l'alerte d'espèce reste.
 */
function rongeursEnGeneral(p, target, espece, rules) {
  const R = rules.rongeursEnGeneral;
  if (!R?.profils.includes(espece) || ![target, ...(p._also || [])].includes('rongeur')) return false;
  const precis = rules.species.rongeur.words.filter((w) => !R.mots.includes(w));
  return !hasAny(`${norm(p.name)} ${p._desc}`, precis);
}

function compatibility(p, profile, targetSpecies, rules, sources, { verdict = true } = {}) {
  if (!profile) return [];
  const lines = [];
  const name = profile.name || rules.species[profile.species]?.label || 'votre animal';
  // Produit annoncé aussi pour l'espèce du profil (« chien et chat ») : traité comme destiné à cette espèce
  if (targetSpecies && profile.species && (p._also || []).includes(profile.species)) targetSpecies = profile.species;
  if (targetSpecies && profile.species && targetSpecies !== profile.species && annonceNac(p, profile.species, rules)) {
    lines.push({ sujet: 'espece', type: 'verif', text: fill(rules.texts.nac, { name }) });
  } else if (targetSpecies && profile.species && targetSpecies !== profile.species && rongeursEnGeneral(p, targetSpecies, profile.species, rules)) {
    lines.push({ sujet: 'espece', type: 'verif', text: fill(rules.texts.rongeursEnGeneral, { name }) });
  } else if (targetSpecies && profile.species && targetSpecies !== profile.species) {
    lines.push({ sujet: 'espece', type: 'alerte', text: fill(rules.texts.notForSpecies, { name, target: rules.species[targetSpecies].dative }) });
  }
  // Contre-indications propres à l'espèce du profil (litières), sans changer le score
  // Aussi quand la litière est faite pour son espèce : l'analyse pour l'animal ne dit jamais « rien à signaler » sur ce point (séance du 24/12/2026)
  if (p.family === 'litieres' && profile.species) {
    const concerns = scoreLitter(p, profile.species, 'litieres', rules, sources).adaptation.notes.filter((n) => n.type === 'moins');
    for (const c of concerns) lines.push({ sujet: 'substance', type: 'verif', text: fill(rules.texts.speciesConcern, { name, text: c.text.replace(/\.$/, '') }), source: c.source });
  }
  // Substance signalée pour l'espèce de l'animal : toujours dite, même si le produit est annoncé pour cette espèce
  if (profile.species) {
    for (const t of findToxics(p, profile.species, rules, sources)) {
      const texte = t.text ? fill(rules.texts.speciesConcern, { name, text: fill(t.text, { trouve: t.trouveTexte ?? t.trouve, source: t.source.court, article: rules.species[profile.species].article }).replace(/^./, (c) => c.toLowerCase()).replace(/\.$/, '') })
        : fill(t.parNom ? (t.sansListe ? rules.texts.toxicProfileNom : rules.texts.toxicProfileNomAbsent) : rules.texts.toxicProfile, { name, substance: t.label, article: rules.species[profile.species].article, source: t.source.court });
      lines.push({ sujet: 'substance', type: 'alerte', text: texte, source: t.source, nb: t.nb });
    }
  }
  // Point de vigilance de l'espèce (extrait de raisin et chien) : jamais « rien à signaler » non plus
  if (profile.species) for (const x of vigilances(p, profile.species, rules, sources)) lines.push({ sujet: 'substance', type: 'verif', text: x.text, source: x.source });
  // Huiles essentielles et chat : jamais « rien à signaler »
  const V = rules.verifEspece?.[profile.species];
  const nommee = V && lines.some((l) => l.source?.key === V.source);
  const huiles = (p._lecture?.lignes || []).filter((l) => ['s-ess', 'huiles-ess'].includes(l.id)).length;
  // Huiles déjà nommées dans « Ce qu'il doit éviter » : « une autre huile essentielle » seulement s'il en reste une qui ne l'est pas
  const nommees = nommee ? lines.filter((l) => l.source?.key === V.source).reduce((n, l) => n + (l.nb || 1), 0) : 0;
  if (V && (!nommee || huiles > nommees) && hasAny(p._ing, V.words)) lines.push({ sujet: 'substance', type: 'verif', text: fill(nommee ? V.autres : huiles > 1 ? V.plusieurs : V.text, { name, source: src(rules, sources, V.source).court }), source: src(rules, sources, V.source) });
  // Allergies : présence nommée → alerte ; origine non précisée ou composition inconnue → à vérifier
  const lisible = p._ingRaw && !ingredientsIllisibles(p);
  const autreEspece = targetSpecies && profile.species && targetSpecies !== profile.species; // déjà « Non adapté » : pas de « à vérifier » en plus
  for (const a of profile.allergies || []) {
    const al = rules.allergens[norm(a)] || rules.allergens[a];
    if (!al) continue;
    const sauf = rules.allergensExcept?.[norm(a)] || [];
    const propre = (t) => sauf.reduce((x, m) => removeWord(x, m), t);
    // Le nom compte aussi (« Training Treats Chicken & Beef ») ; « sans poulet » est ignoré
    if ((lisible && (hasAny(propre(p._ing), al.words) || motCompose(propre(p._ing), al.debuts, al.fins, al.composesSauf, rules))) || hasAny(propre(p._nameS || ''), al.words)) {
      const recettes = p._lecture?.recettes || 0;
      const visible = (p._lecture?.lignes || []).some((l) => { const t = propre(norm(`${l.nom} ${l.detail}`)); return hasAny(t, al.words) || motCompose(t, al.debuts, al.fins, al.composesSauf, rules); });
      lines.push({ sujet: 'allergie', allergene: a, type: 'alerte', text: recettes > 1 && !visible ? fill(rules.texts.allergenRecette, { allergen: al.label, name, n: recettes }) : fill(rules.texts.allergen, { allergen: al.label, name }) }); continue;
    }
    if (autreEspece) continue;
    if (!lisible) {
      if (['alimentation', 'friandises'].includes(p.family)) lines.push({ sujet: 'allergie', allergene: a, type: 'verif', text: fill(rules.texts.allergenUnknown, { allergen: al.label, name }) });
      continue;
    }
    const proche = rules.allergenProches?.[norm(a)];
    const proches = proche ? findWords(propre(p._ing), proche.words) : [];
    if (proches.length) { lines.push({ sujet: 'allergie', allergene: a, type: 'verif', text: fill(proche.texte, { words: proches.map((w) => (/^[aeiouéè]/.test(w) ? `de l'${w}` : `du ${w}`)).join(', '), name }) }); continue; }
    const texteVague = sansViandesNommees((rules.allergenVagueSauf || []).reduce((t, m) => removeWord(t, m), p._ing), rules);
    const vagues = al.vague ? findWords(texteVague, rules.allergenVague?.[al.vague] || []) : [];
    // Mot composé d'origine non précisée (« Geflügelprotein ») : affiché tel qu'écrit sur l'étiquette
    const vagueCompose = al.vague && !vagues.length ? motCompose(texteVague, rules.allergenVagueDebuts?.[al.vague], [], [], rules) : null;
    if (vagueCompose) vagues.push(motOriginal(p.ingredientsText, vagueCompose));
    // Catégorie reconnue dans une autre langue (« meso i proizvodi životinjskog porijekla ») : même vérification que la catégorie en français (29/12)
    if (al.vague && !vagues.length) {
      for (const l of p._lecture?.lignes || []) {
        const f = String(l.fonction || '').toLowerCase();
        if (l.categorie && f && !vagues.includes(f) && findWords(norm(f), rules.allergenVague?.[al.vague] || []).length) vagues.push(f);
      }
    }
    if (vagues.length) lines.push({ sujet: 'allergie', allergene: a, type: 'verif', text: fill(rules.texts.allergenVague, { words: fr(vagues, rules), allergen: al.label, name }) });
  }
  const min = minAgeMonths(p, rules);
  if (min !== null && Number.isFinite(profile.ageMonths) && profile.ageMonths < min) {
    lines.push({ sujet: 'age', type: 'alerte', text: fill(rules.texts.tooYoung, { min: duree(min), name, age: duree(profile.ageMonths) }) });
  }
  const plage = poidsAnnonce(p, rules);
  const W = rules.poidsEtiquette;
  if (plage && Number.isFinite(profile.weightKg) && profile.weightKg > 0 && W.species.includes(profile.species)
    && (!targetSpecies || targetSpecies === profile.species) && W.families.includes(p.family)
    && ((plage.min !== null && profile.weightKg < plage.min * (1 - W.marge)) || (plage.max !== null && profile.weightKg > plage.max * (1 + W.marge)))) {
    lines.push({ sujet: 'poids', type: 'verif', text: fill(rules.texts.weightRange, { plage: plage.texte, name, poids: String(profile.weightKg).replace('.', ',') }) });
  }
  // Questionnaire : santé, sensibilités, réponses propres à l'espèce
  const P = rules.profil;
  if (P) {
    const flags = new Set([...(profile.sante || []), ...(profile.sensibilites || [])]);
    for (const q of Object.keys(P.questions)) if (profile[q] !== undefined && profile[q] !== null) flags.add(`${q}:${profile[q]}`);
    // compatibilité avec les anciens profils
    if (profile.silhouette === 'surpoids') flags.add('silhouette:surpoids');
    // Produit fait pour une autre espèce : l'alerte d'espèce suffit, pas de conseil de quantité ou de santé
    const autreEspece = targetSpecies && profile.species && targetSpecies !== profile.species;
    for (const r of P.regles) {
      if (autreEspece || !flags.has(r.si) || !r.familles.includes(p.family)) continue;
      if (r.ageMaxMois && !(Number.isFinite(profile.ageMonths) && profile.ageMonths <= r.ageMaxMois)) continue;
      if (r.absents && hasAny(p._allRaw, r.absents)) continue;
      let trouve = [];
      if (r.mots) {
        const texte = r.sauf && hasAny(p._allRaw, r.sauf) ? '' : sansCaramelColorant(`${p._ing} ${p._all}`, rules);
        trouve = findWords(texte, r.mots);
        if (!trouve.length) continue;
      }
      if (r.premier) {
        trouve = findWords(norm(p.ingredients[0]?.text || ''), r.premier);
        if (!trouve.length) continue;
      }
      lines.push({ type: r.type || 'alerte', text: fill(r.texte, { name, trouve: fr(trouve, rules) }), source: r.source ? src(rules, sources, r.source) : undefined });
    }
  }
  const L = rules.lifeStages;
  if (L && Number.isFinite(profile.ageMonths) && L.species.includes(profile.species) && (!targetSpecies || targetSpecies === profile.species)) {
    // Même lecture du stade que la fiche, les classements et les alternatives (stadeDeVie)
    const stade = stadeDeVie(p, p.family, rules);
    const age = duree(profile.ageMonths);
    if (stade === 'jeune' && profile.ageMonths > L.young.maxMonths) lines.push({ sujet: 'age', type: 'alerte', text: fill(rules.texts.lifeYoung, { name, age }) });
    else if (stade === 'senior' && profile.ageMonths < L.senior.minMonths) lines.push({ sujet: 'age', type: 'alerte', text: fill(rules.texts.lifeSenior, { name, age }) });
    else if (stade === 'adulte' && profile.ageMonths < L.adult.minMonths) lines.push({ sujet: 'age', type: 'alerte', text: fill(rules.texts.lifeAdult, { name, age }) });
  }
  if (!lines.length && verdict) lines.push({ type: 'ok', text: `Aucune incompatibilité relevée avec le profil de ${name}.` });
  return lines;
}

/**
 * Stade de vie annoncé sur l'étiquette (chien, chat, furet ; aliments et friandises) :
 * 'tous', 'jeuneEtAdulte', 'jeune', 'senior', 'adulte' ou null. Mêmes mots et même ordre que la compatibilité avec le profil.
 */
export function stadeDeVie(product, family, rules = defaultRules) {
  const L = rules.lifeStages;
  if (!L || (L.families && !L.families.includes(family))) return null;
  const p = product._name !== undefined ? product : prepare(product, rules);
  const t = `${p._name} ${p._cat} ${p._desc}`;
  if (hasAny(t, L.allAges || [])) return 'tous';
  const tNom = `${p._name} ${p._desc}`;
  if (hasAny(tNom, L.jeuneEtAdulteMots || [])) return 'jeuneEtAdulte';
  if (L.jeuneEtAdulte && hasAny(tNom, L.young.words) && hasAny(tNom, L.adult.words)) return 'jeuneEtAdulte';
  if (hasAny(t, L.young.words)) return 'jeune';
  if (hasAny(t, L.young.ambigus || []) && !hasAny(t, L.adult.words) && !hasAny(t, L.senior.words)) return 'jeune';
  if (hasAny(t, L.senior.words)) return 'senior';
  if (hasAny(t, L.adult.words)) return 'adulte';
  return null;
}

/**
 * Un aliment de ce stade convient-il à un animal de cet âge ? (mêmes repères FEDIAF que la compatibilité)
 * Sert au choix des alternatives : pour un jeune en croissance, seuls les aliments annoncés pour lui (ou pour
 * tous les âges) sont proposés ; un aliment sans stade annoncé est un aliment d'entretien.
 */
export function stadeConvient(stade, ageMonths, rules = defaultRules) {
  const L = rules.lifeStages;
  if (!L || stade === 'tous' || stade === 'jeuneEtAdulte' || !Number.isFinite(ageMonths)) return true;
  if (!stade) return ageMonths > L.young.maxMonths;
  if (stade === 'jeune') return ageMonths <= L.young.maxMonths;
  if (stade === 'senior') return ageMonths >= L.senior.minMonths;
  return ageMonths >= L.adult.minMonths;
}

/** Plage de poids d'animal annoncée dans le nom ou la dénomination : { min, max, texte } ou null. */
export function poidsAnnonce(product, rules = defaultRules) {
  const W = rules.poidsEtiquette;
  if (!W) return null;
  const p = product._name !== undefined ? product : prepare(product, rules);
  const t = ` ${[p._name, p._desc].join(' | ').replace(/(\d),(\d)/g, '$1.$2').replace(/\s*[–—]\s*/g, '-').replace(/(\d)\s*-\s*(\d)/g, '$1-$2').replace(/(\d)\s*kgs?\b/g, '$1 kg').replace(/\s+/g, ' ')} `;
  const N = '(\\d+(?:\\.\\d+)?)';
  const re = (motif) => new RegExp(`(?:^|[^a-z0-9.])${escapeRe(motif).replace('\\{a\\}', N).replace('\\{b\\}', N)}(?=$|[^a-z0-9])`);
  const ok = (x) => Number.isFinite(x) && x > 0 && x <= W.maxKg;
  const fmt = (x) => String(x).replace('.', ',');
  for (const m of W.plage) {
    const r = t.match(re(m));
    if (r) { const a = +r[1], b = +r[2]; if (ok(a) && ok(b) && a < b) return { min: a, max: b, texte: fill(W.textes.plage, { a: fmt(a), b: fmt(b) }) }; }
  }
  for (const m of W.jusqua) {
    const r = t.match(re(m));
    if (r && ok(+r[1])) return { min: null, max: +r[1], texte: fill(W.textes.max, { b: fmt(+r[1]) }) };
  }
  for (const m of W.plusDe) {
    const r = t.match(re(m));
    if (r && ok(+r[1])) return { min: +r[1], max: null, texte: fill(W.textes.min, { a: fmt(+r[1]) }) };
  }
  return null;
}

const duree = (m) => (m >= 12 && m % 12 === 0 ? `${m / 12} an${m >= 24 ? 's' : ''}` : `${m} mois`);

// ---------- Analyse complète ----------
export function levelFor(score, rules = defaultRules) {
  return rules.levels.find((l) => score >= l.min) || rules.levels[rules.levels.length - 1];
}

export function analyze(product, profile = null, rules = defaultRules, sources = defaultSources) {
  const r = analyser(product, profile, rules, sources);
  const animaux = [...new Set((r.alerts || []).flatMap((a) => a.especes || []))];
  if (profile?.species && animaux.length && !animaux.includes(profile.species)) r.alerteAutre = animaux.map((s) => rules.species[s].article).join(' et ');
  return { ...r, pourAnimal: analyserPourAnimal(r, profile, rules, sources) };
}

/** Aliment complémentaire donné en petite quantité (huile de saumon, levure, plantes), et non une pâtée complémentaire. */
function estComplement(p, family, rules) {
  const C = rules.complements;
  return C.families.includes(family) && (hasAny(`${p._name} | ${p._cat}`, C.words) || (p.source === 'greenpattes' && hasAny(p._cat, C.rayons)))
    && !hasAny(p._all, rules.completeWords) && !hasAny(p._name, [...rules.nutrition.dryWords, ...rules.nutrition.wetHints]);
}

/** Pourquoi un produit n'a pas de note, en deux ou trois mots, pour les listes. Vide si le produit est noté. */
export function statutCourt(r) {
  if (r.status === 'medicine') return r.familyLabel === defaultRules.antiparasiteLabel ? 'Antiparasitaire' : 'Médicament';
  if (r.status !== 'insufficient') return '';
  const m = r.missing || [];
  if (m.includes('sansNote')) return 'Accessoire, sans note';
  if (m.includes('lot')) return 'Lot, non noté';
  if (m.includes('complement')) return 'Aliment complémentaire, sans note';
  if (m.includes('ambiance') || (m.length === 1 && ['soin', 'lavant'].includes(m[0]))) return 'Soin, sans note';
  return 'Infos manquantes';
}

/** Mélanges que l'étiquette d'un soin ne détaille pas (« base lavante », « conservateur »), chacun cité une fois. */
function melangesDe(p, lecture, rules) {
  const vus = [...new Set([...findWords(p._ing, rules.care.vagues), ...(p.melange ? [p.melange] : [])])];
  for (const l of lecture.categories) { const n = l.nom.toLowerCase(); if (!vus.some((v) => norm(n).includes(norm(v)) || norm(v).includes(norm(n)))) vus.push(n); }
  return vus;
}

/** Savon ou shampoing dont la liste ne cite rien qui lave : il manque sans doute des ingrédients. */
function lavantAbsent(p, lecture, rules) {
  const L = rules.care.lavant; const nom = norm(p.name);
  return hasAny(nom, L.noms) && !hasAny(nom, L.sauf) && !hasAny(p._ing, L.mots) && !lecture.lignes.some((l) => L.ids.includes(l.id) || !l.reconnu);
}

function analyser(product, profile, rules, sources) {
  const p = prepare(product, rules);
  const family = detectFamily(p, rules);
  p.family = family;
  const target = detectSpecies(p, rules);
  p._also = detectAlsoSpecies(p, target, rules);
  const lus = retenirAnalyse(p, target, rules);
  // Humidité écrite seule dans le texte de l'étiquette (« Teneur en humidité : 82 % ») alors que la case est vide
  if (family === 'alimentation' && !Number.isFinite(p.analysis.moisture)) {
    const h = lireHumidite(p.ingredientsText, rules);
    if (h !== undefined && !analysisImplausible({ ...p.analysis, moisture: h }, rules)) p.analysis = { ...p.analysis, moisture: h };
  }
  const lecture = lireComposition(p, family, target, rules, sources);
  p._lecture = lecture;
  const speciesForRules = target || null; // le score ne dépend jamais du profil
  const base = {
    code: p.code,
    name: p.name,
    brand: p.brand,
    family,
    familyLabel: rules.families[family].label,
    species: target,
    speciesLabel: target ? [target, ...p._also].map((s, i) => (i ? rules.species[s].label.toLowerCase() : rules.species[s].label)).join(', ').replace(/, ([^,]+)$/, ' et $1') : null,
    alsoSpecies: p._also,
    methodVersion: rules.version,
    mentions: { methode: fill(rules.mentions.methode, { version: rules.version }), odbl: rules.mentions.odbl },
    environment: environmentFacts(p, rules),
    composition: lecture,
    melanges: family === 'soins' ? melangesDe(p, lecture, rules) : [],
    risquesSoin: family === 'soins' ? rules.careRisks.filter((x) => x.animal && hasAny(p._ing, x.words)).map((x) => ({ quoi: x.animaux && lecture.lignes.filter((l) => ['s-ess', 'huiles-ess'].includes(l.id)).length > 1 ? x.animaux : x.animal, d: x.d, source: src(rules, sources, x.source) })) : [],
    origine: origineDe(p, rules),
    stade: stadeDeVie(p, family, rules),
    complementaire: hasAny(p._all, rules.complementaryWords),
    supplement: estComplement(p, family, rules),
    complement: estComplement(p, family, rules) || hasAny(p._all, rules.complementaryWords) || hasAny(p._name, rules.complementaryNames),
    aMacher: family === 'jouets' && hasAny(`${p._name} ${p._cat}`, rules.toys.aMacher),
    additifLitiere: family === 'litieres' && estAdditifLitiere(p, rules),
    tailleUtile: family === 'jouets' && hasAny(`${p._name} ${p._cat}`, rules.toys.tailles),
  };

  // Alertes de sécurité (calculées même si les données sont insuffisantes, et pour les produits jamais notés)
  const alerts = [];
  let toxicHit = false; let capSubstance = null; // plafond le plus strict parmi les substances signalées
  // Produit annoncé pour deux espèces (« chien et chat ») : les substances signalées pour l'une ou l'autre comptent
  const destinees = target ? [target, ...p._also] : [];
  const parSubstance = new Map();
  for (const sp of destinees) {
    for (const t of findToxics(p, sp, rules, sources)) {
      const cle = `${t.label}|${t.source.key}`;
      if (parSubstance.has(cle)) parSubstance.get(cle).especes.push(sp); else parSubstance.set(cle, { t, especes: [sp] });
    }
  }
  for (const { t, especes } of parSubstance.values()) {
    toxicHit = true;
    capSubstance = Math.min(capSubstance ?? 100, rules.caps[(family === 'soins' && p.ingredients.length > 1 && t.capSoins) || t.cap || 'toxic']);
    alerts.push({ type: 'toxique', parNom: Boolean(t.parNom && !t.text), especes, ...(t.court ? { court: t.court } : {}), nom: /\{trouve\}/.test(t.text || '') ? t.trouve : t.label, substance: t.label, text: fill(t.text || (t.parNom ? (t.sansListe ? rules.texts.toxicNom : rules.texts.toxicNomAbsent) : rules.texts.toxic), { substance: t.label, trouve: t.trouveTexte ?? t.trouve, article: especes.map((sp) => rules.species[sp].article).join(' et '), source: t.source.court }), source: t.source });
  }
  // Ligne de la composition qui contient une substance signalée (30/12) : la fiche ne la présente plus comme un ingrédient ordinaire
  // (« Ail en poudre — Apporte des fibres »), elle renvoie à l'alerte. Copie des lignes : la lecture peut servir à une autre espèce.
  if (parSubstance.size && lecture?.lignes?.length) {
    const marquees = lecture.lignes.map((l) => {
      for (const { t, especes } of parSubstance.values()) {
        if (t.parNom) continue;
        const alerte = alerts.find((a) => a.type === 'toxique' && a.substance === t.label && a.source === t.source);
        const texte = (t.except || []).reduce((acc, e) => removeWord(acc, e), norm(`${l.nom} ${l.detail || ''}`));
        if (findWords(texte, t.words).length) return { ...l, signale: { substance: t.label, texte: alerte?.text || '', article: especes.map((sp) => rules.species[sp].article).join(' et '), source: t.source } };
      }
      return l;
    });
    if (marquees.some((l) => l.signale)) base.composition = { ...lecture, lignes: marquees };
  }

  if (isMedicine(p, rules)) {
    return { ...base, family: 'medicament', familyLabel: rules.medicineLabel, status: 'medicine', score: null, level: null, criteria: [], alerts: [...alerts, { type: 'info', text: rules.texts.medicine, source: src(rules, sources, 'anmv') }], compatibility: compatibility(p, profile, target, rules, sources, { verdict: false }) };
  }
  if (isAntiparasite(p, rules)) {
    return { ...base, family: 'medicament', familyLabel: rules.antiparasiteLabel, status: 'medicine', score: null, level: null, criteria: [], alerts: [...alerts, { type: 'info', text: rules.texts.antiparasite, source: src(rules, sources, 'anmv') }], compatibility: compatibility(p, profile, target, rules, sources, { verdict: false }) };
  }

  if (notPetProduct(p, target, rules)) {
    return { ...base, familyLabel: rules.notPetLabel, status: 'insufficient', missing: ['notPet'], missingText: fill(rules.texts.notPet, { base: p.source === 'opff' ? 'Open Pet Food Facts' : 'Open Products Facts' }), score: null, level: null, criteria: [], alerts: [], compatibility: [] };
  }

  for (const v of destinees.flatMap((sp) => vigilances(p, sp, rules, sources))) if (!alerts.some((a) => a.text === v.text)) alerts.push(v);
  const codes = additiveCodes(p, rules);
  const banned = (rules.additives.bannedEUFamilies || []).includes(family) ? codes.filter((c) => rules.additives.bannedEU[c]) : [];
  for (const c of banned) {
    const b = rules.additives.bannedEU[c];
    const s = src(rules, sources, b.source);
    const vals = { label: `${c.toUpperCase()} ${b.name}`, source: s.court, cap: rules.caps.banned };
    // textSansNote : même alerte quand la fiche n'a pas de note (pas de « Score plafonné » sans score)
    alerts.push({ type: 'interdit', label: vals.label, text: fill(rules.texts.banned, vals), textSansNote: fill(rules.texts.bannedSansNote, vals), source: s });
  }
  if (family === 'soins' && hasAny(p._all, rules.biocideWords)) alerts.push({ type: 'info', text: rules.texts.biocide, source: src(rules, sources, rules.biocideSource) });
  const compat = compatibility(p, profile, target, rules, sources, { verdict: false });
  const compatScored = () => compatibility(p, profile, target, rules, sources);

  // Jouets et accessoires : matériaux et points à vérifier, sans note
  if (rules.families[family].sansNote) {
    return { ...base, status: 'insufficient', missing: ['sansNote'], missingText: rules.texts.sansNote, score: null, level: null, criteria: [], constats: constatsJouet(p, rules, sources), sourcesMatieres: Object.fromEntries(['bacJaune', 'directiveVerte', 'chrome6'].map((k) => [k, src(rules, sources, k)])), ...(({ liste, autres }) => ({ matieres: liste, autresMatieres: autres }))(lireMatieres([p.ingredientsText, p.materials].filter(Boolean).join(', ') || p._desc || norm(p.name), sources, Boolean(p.ingredientsText || p.materials))), matieresDuNom: !(p.ingredientsText || p.materials || p._desc), alerts, compatibility: compat };
  }

  // Données suffisantes ?
  const need = rules.minimumData[family];
  const missing = [];
  if (need.ingredients && !p.ingredients.length) missing.push('ingredients');
  else if (p.ingredients.length && compositionEstUneAnalyse(p, rules)) missing.push('ingredients');
  else if (p.ingredients.length && (ingredientsIllisibles(p) || (['alimentation', 'friandises'].includes(family) && !lecture.lignes.length))) missing.push('unreadable');
  else if (need.ingredients && target && ['alimentation', 'friandises'].includes(family) && premierIngredientInconnu(p, target, rules, lecture)) missing.push('mainIngredient');
  if (need.analysis && !need.analysis.every((k) => Number.isFinite(p.analysis[k]))) missing.push('analysis');
  if (need.material) {
    const connus = family === 'litieres' ? findWords(p._prodRaw, rules.litter.materials) : materiauxJouet(p, rules);
    if (!connus.length) missing.push('material');
  }
  if (!speciesForRules && (family === 'alimentation' || family === 'friandises')) missing.push('species');
  if (family === 'alimentation' && target && !missing.includes('analysis') && rules.lectureAnalyse.especesHumidite.includes(target)
    && humiditeDouteuse(p, rules) && moistureOf(p, rules).value !== rules.nutrition.defaultMoisture.humide && !analysisImplausible(p.analysis, rules) && !proteinesInvraisemblables(p, target, rules)) missing.push('moisture');
  // Moins de la moitié des ingrédients compris : la note ne serait pas fiable
  if (['alimentation', 'friandises'].includes(family) && !missing.length && lecture.partReconnue < rules.composition.lecture.partFiable) missing.push('lecture');
  if (family === 'soins' && p.ingredients.length && !missing.length) {
    const evaluables = lecture.lignes.filter((l) => l.reconnu && !rules.care.nonEvaluables.includes(l.id)).length;
    // Une substance signalée ou à risque connu se dit toujours, même si le reste n'est pas évaluable
    const melange = p.melange || (rules.care.vagues && hasAny(p._ing, rules.care.vagues)) || lecture.categories.length || hasAny(p._ing, rules.care.nonNotables);
    if (!toxicHit && melange) missing.push('soin');
    else if (!toxicHit && !rules.careRisks.some((x) => hasAny(p._ing, x.words)) && evaluables / Math.max(lecture.lignes.length, 1) < rules.care.partEvaluableMin) missing.push('soin');
    else if (!toxicHit && lavantAbsent(p, lecture, rules)) missing.push('lavant');
  }
  // Parfum pour la pièce : ni appliqué sur l'animal, ni avalé, la grille des soins ne s'y applique pas
  if (family === 'soins' && hasAny(`${p._name} ${p._desc}`, rules.care.ambiance)) missing.splice(0, missing.length, 'ambiance');
  // Aliment complémentaire en petite quantité : aucune grille ne s'applique, quelles que soient les informations présentes
  if (estComplement(p, family, rules)) missing.splice(0, missing.length, 'complement');
  // « Kit & Kaboodle », « Kit Cat » : marques, pas des lots (rules.lots.sauf)
  const nomLot = (rules.lots?.sauf || []).reduce((t, m) => removeWord(t, norm(m)), p._name);
  if (hasAny(nomLot, rules.lots?.words || []) && rules.lots.families.includes(family)) missing.unshift('lot');
  if (missing.includes('analysis')) { /* analyse incomplète : pas de jugement de vraisemblance */ }
  else if (['alimentation', 'friandises'].includes(family) && analysisImplausible(p.analysis, rules, knownMoisture(p, rules))) missing.push('implausible');
  else if (family === 'alimentation' && speciesForRules && Number.isFinite(p.analysis.protein) && proteinesInvraisemblables(p, speciesForRules, rules)) missing.push('implausible');
  if (missing.length) {
    const detail = fill(rules.texts.insufficientDetail, { list: missing.map((m) => rules.texts.missing[m]).join(', ') });
    // Soin sans note : les ingrédients à surveiller se disent quand même
    const constats = family === 'soins' && p.ingredients.length && !missing.includes('unreadable') ? risquesDuSoin(p, rules, sources) : undefined;
    return { ...base, status: 'insufficient', missing, missingText: detail, score: null, level: null, criteria: [], ...(constats ? { constats } : {}), alerts: [...alerts.map((a) => (a.textSansNote ? { ...a, text: a.textSansNote } : a)), { type: 'info', text: rules.texts.insufficient }], compatibility: compat };
  }

  // Grille
  const ctx = {
    complete: hasAny(p._all, rules.completeWords),
    complementary: hasAny(p._all, rules.complementaryWords),
    lecture,
  };
  const crit = rules.families[family].criteria;
  let results = {};
  // Produit annoncé pour plusieurs espèces : chaque critère est jugé pour chacune, et le résultat le plus bas compte (l'ordre des mots ne change donc rien)
  const jugees = [...new Set([speciesForRules, ...(target ? p._also : [])])];
  const pire = (noter) => jugees.map((sp) => noter(sp, { ...ctx })).reduce((a, b) => (!b || (b.points ?? Infinity) >= (a?.points ?? Infinity) ? a ?? b : b));
  if (family === 'alimentation') {
    const parEspece = new Map(jugees.map((sp) => { const c = { ...ctx }; const composition = scoreComposition(p, sp, crit[1].max, rules.composition.alimentation, rules, sources, c); return [sp, { composition, nutrition: scoreNutrition(p, sp, crit[0].max, rules, sources, c) }]; }));
    results.composition = pire((sp) => parEspece.get(sp).composition);
    results.nutrition = pire((sp) => parEspece.get(sp).nutrition);
    results.additifs = pire((sp, c) => scoreAdditives(p, sp, crit[2].max, rules, sources, c));
  } else if (family === 'friandises') {
    results.composition = pire((sp, c) => scoreComposition(p, sp, crit[0].max, rules.composition.friandises, rules, sources, c));
    results.sucresSel = scoreTreatNutrients(p, speciesForRules, crit[1].max, rules, sources);
    results.additifs = pire((sp, c) => scoreAdditives(p, sp, crit[2].max, rules, sources, c));
  } else if (family === 'soins') results = scoreCare(p, target, family, rules, sources);
  else if (family === 'litieres') results = scoreLitter(p, speciesForRules, family, rules, sources);

  // Une substance toxique est aussi signalée dans le premier critère (pas de point fort contradictoire)
  if (toxicHit) {
    const first = results[crit[family === 'alimentation' ? 1 : 0].id];
    for (const a of alerts.filter((x) => x.type === 'toxique')) first.notes.unshift({ type: 'moins', cle: 'alerte', text: fill(a.parNom ? rules.texts.toxicNoteNom : rules.texts.toxicNote, { substance: a.substance }), source: a.source });
    first.notes = first.notes.filter((n) => !(n.type === 'plus' && /^Aucun/.test(n.text)));
  }
  // L'analyse vient du texte de l'étiquette et non des cases de la base : la fiche le dit
  const critAnalyse = results.nutrition || results.sucresSel;
  if (lus && critAnalyse) {
    const list = Object.entries(lus).map(([k, v]) => `${k === 'moisture' ? 'humidité' : rules.nutrition.nutrientLabels[k].toLowerCase()} ${String(v).replace('.', ',')} %`).join(', ');
    critAnalyse.notes.push({ type: 'info', text: fill(rules.texts.analyseLue, { list }) + (p._desaccordAnalyse ? ` ${rules.texts.analyseLueDesaccord}` : '') });
  }
  // Litière dont la fiche ne donne qu'une partie de la composition (« 88 % bois résineux ») : on ne peut pas dire
  // « Rien à signaler » pour le parfum, ni « Excellent » (relecture du 29/12/2026)
  const LR = rules.litter.partConnueMin;
  const resteLitiere = family === 'litieres' && Number.isFinite(LR) && (lecture.lignes || []).length > 0 && lecture.pourcentages === lecture.lignes.length && lecture.partDeclaree < LR
    ? Math.round(100 - lecture.partDeclaree) : null;
  if (resteLitiere !== null && results.respiratoire) {
    results.respiratoire.notes = results.respiratoire.notes.filter((n) => n.type !== 'plus');
    if (!results.respiratoire.notes.length) results.respiratoire.notes.push({ type: 'info', titre: 'Parfum et poussière', court: `Le reste (${resteLitiere} %) n'est pas décrit`, text: fill(rules.texts.litiereReste, { reste: resteLitiere }) });
  }
  const eau = moistureOf(p, rules).value;
  if (family === 'alimentation' && Number.isFinite(p.analysis.protein) && Number.isFinite(p.analysis.fat)) base.nutriments = { protein: (p.analysis.protein / (100 - eau)) * 100, fat: (p.analysis.fat / (100 - eau)) * 100, eauSupposee: !Number.isFinite(p.analysis.moisture) };
  const criteria = crit.map((c) => ({ id: c.id, label: c.label, question: c.question || '', max: c.max, evalue: results[c.id]?.evalue !== false, points: results[c.id]?.evalue === false ? null : results[c.id]?.points ?? 0, notes: results[c.id]?.notes ?? [] }));
  // Un critère sans information n'est pas compté : la note est ramenée sur 100 avec les autres
  const comptes = criteria.filter((c) => c.evalue);
  const rawTotal = round((comptes.reduce((s, c) => s + c.points, 0) / comptes.reduce((s, c) => s + c.max, 0)) * 100);
  let score = rawTotal;
  const capsApplied = [];
  const PI = rules.composition.plafondImprecis;
  const imprecis = ['alimentation', 'friandises'].includes(family) && lecture.precisionReconnue < PI.sous && score > PI.max;
  if (imprecis) score = PI.max;
  // Ingrédient de la recette non reconnu : la note ne peut pas dire « Excellent »
  const PII = rules.composition.plafondInconnus;
  const inconnus = (rules.composition.plafondInconnusFamilles || []).includes(family) && Number.isFinite(PII) && ((lecture.lignes || []).some((l) => !l.reconnu) || (lecture.additifsCommerciaux || []).length > 0 || (lecture.additifsInconnus || []).length > 0) && score > PII;
  if (inconnus) score = PII;
  // Litière en bois sans essence nommée pour un rongeur ou un lapin (méthode 2.19)
  const PE = rules.litter.plafondEssence;
  const essence = family === 'litieres' && Boolean(results.adaptation?.essenceInconnue) && Number.isFinite(PE) && score > PE;
  if (essence) score = PE;
  const reste = resteLitiere !== null && Number.isFinite(PII) && score > PII;
  if (reste) score = PII;
  const sousMinimum = Boolean(results.nutrition?.belowMin) && score > rules.caps.sousMinimum;
  if (sousMinimum) score = rules.caps.sousMinimum;
  if (banned.length && score > rules.caps.banned) { score = rules.caps.banned; capsApplied.push('banned'); }
  // Fiche muette sur les substances ajoutées : jamais « Excellent », sauf produit fait d'un seul ingrédient à 100 %
  const PA = rules.additives.plafondInconnu;
  const muette = criteria.some((c) => c.id === 'additifs' && !c.evalue) && !(lecture.premier?.percent >= 100) && rawTotal > PA;
  if (muette && score > PA) score = PA;
  if (toxicHit && score > capSubstance) { score = capSubstance; capsApplied.push(capSubstance === rules.caps.toxic ? 'toxic' : 'doseInconnue'); }
  score = clamp(round(score), 0, 100);
  const level = levelFor(score, rules);
  const notes = criteria.flatMap((c) => c.notes);
  if (imprecis && !capsApplied.length) notes.unshift({ type: 'info', text: fill(rules.texts.cappedImprecis, { cap: score, sum: rawTotal }), source: src(rules, sources, 'reg767') });
  if (inconnus && !imprecis && score === PII && !capsApplied.length) notes.unshift({ type: 'info', text: fill(rules.texts.cappedInconnus, { cap: score, sum: rawTotal }) });
  if (reste && !essence && score === PII && !capsApplied.length) notes.unshift({ type: 'info', text: fill(rules.texts.cappedReste, { cap: score, sum: rawTotal, reste: resteLitiere }) });
  if (essence && score === PE && !capsApplied.length) notes.unshift({ type: 'info', text: fill(rules.texts.cappedEssence, { cap: score, sum: rawTotal }) });
  if (sousMinimum && !imprecis && !inconnus && !capsApplied.length) notes.unshift({ type: 'info', text: fill(rules.texts.cappedMinimum, { cap: score, sum: rawTotal }), source: src(rules, sources, rules.nutrition.bySpecies[speciesForRules]?.source) });
  if (muette && score === PA && !imprecis && !inconnus && !sousMinimum && !capsApplied.length) notes.unshift({ type: 'info', text: fill(rules.texts.cappedAdditifs, { cap: score, sum: rawTotal }) });
  if (capsApplied.length) {
    const vises = [...new Set(alerts.filter((a) => a.type === 'toxique').flatMap((a) => a.especes))].map((sp) => rules.species[sp].article).join(' et ');
    notes.unshift({ type: 'info', text: fill(capsApplied.includes('doseInconnue') ? rules.texts.cappedDose : rules.texts.capped, { cap: score, sum: rawTotal, article: vises }) });
  }
  return {
    ...base,
    status: 'scored',
    score,
    level: { label: level.label, color: level.color, tint: level.tint, ink: level.ink },
    criteria,
    strengths: notes.filter((n) => n.type === 'plus'),
    weaknesses: notes.filter((n) => n.type === 'moins'),
    infos: notes.filter((n) => n.type === 'info'),
    alerts,
    capsApplied,
    // Ce qui limite la note, pour le dire à côté du point concerné
    plafond: score < rawTotal ? { score, sans: rawTotal, cause: capsApplied.includes('toxic') || capsApplied.includes('doseInconnue') ? 'substance' : capsApplied.includes('banned') ? 'interdit' : muette && score === PA ? 'additifs' : essence && score === PE ? 'essence' : inconnus && score === PII && !imprecis ? 'inconnus' : 'noms' } : null,
    rawTotal,
    compatibility: compatScored(),
  };
}

export default analyze;

// ---------- Besoins déclarés (« Selon ses besoins ») ----------
// Aucune efficacité n'est évaluée : on lit seulement l'usage annoncé sur l'étiquette (nom, catégories, labels).

/** Besoins qui découlent du profil, dans l'ordre de rules.besoins.liste. */
export function besoinsDuProfil(profile, rules = defaultRules) {
  if (!profile || !rules.besoins) return [];
  const sante = new Set(profile.sante || []);
  const vrai = (v) => v === true || v === 'true';
  return Object.entries(rules.besoins.liste).filter(([, b]) => {
    if (b.especes && !b.especes.includes(profile.species)) return false;
    const si = b.si || {};
    if (si.sante) return sante.has(si.sante);
    if (si.neutered) return vrai(profile.neutered);
    if (si.gestation) return vrai(profile.gestation) && profile.sexe !== 'male';
    if (si.silhouette) return profile.silhouette === si.silhouette;
    if (si.taille) return si.taille.includes(profile.taille);
    if (si.ageMaxMois) return Number.isFinite(profile.ageMonths) && profile.ageMonths <= si.ageMaxMois;
    if (si.ageMinMois) return Number.isFinite(profile.ageMonths) && profile.ageMonths >= si.ageMinMois;
    return false;
  }).map(([id]) => id);
}

/**
 * Réponses du profil encore vides qui pourraient faire apparaître un besoin suivi pour l'espèce.
 * Renvoie { suivis, champs } : suivis = au moins un besoin possible pour l'espèce ;
 * champs = clés de rules.besoins.champs, dans l'ordre du questionnaire.
 */
export function champsBesoinsAPreciser(profile, rules = defaultRules) {
  const E = rules.profil?.especes?.[profile?.species];
  if (!E || !rules.besoins) return { suivis: false, champs: [] };
  const questions = new Set([...E.identite, ...E.gabarit, ...E.vie]);
  const vide = (v) => v === undefined || v === null || v === '';
  const champs = new Set();
  let suivis = false;
  for (const b of Object.values(rules.besoins.liste)) {
    if (b.especes && !b.especes.includes(profile.species)) continue;
    const si = b.si || {};
    let champ = null; let posable = false; let manquant = false;
    if (si.sante) { champ = 'sante'; posable = E.sante.includes(si.sante); manquant = !(profile.sante || []).length; }
    else if (si.neutered) { champ = 'sterilise'; posable = questions.has('sterilise'); manquant = vide(profile.neutered) && vide(profile.sterilise); }
    else if (si.gestation) {
      champ = 'gestation';
      posable = questions.has('gestation') && profile.sexe !== 'male' && profile.neutered !== true && String(profile.sterilise) !== 'true';
      manquant = vide(profile.gestation);
    }
    else if (si.silhouette) { champ = 'silhouette'; posable = questions.has('silhouette'); manquant = vide(profile.silhouette); }
    else if (si.taille) { champ = 'taille'; posable = questions.has('taille'); manquant = vide(profile.taille); }
    else if (si.ageMaxMois || si.ageMinMois) { champ = 'age'; posable = questions.has('age'); manquant = !Number.isFinite(profile.ageMonths); }
    if (!posable) continue;
    suivis = true;
    if (manquant) champs.add(champ);
  }
  const ordre = Object.keys(rules.besoins.champs || {});
  return { suivis, champs: ordre.filter((k) => champs.has(k)) };
}

/**
 * Mots de l'étiquette qui annoncent l'usage du besoin (tableau vide si aucun).
 * Le produit doit aussi appartenir à une famille prévue pour ce besoin.
 */
export function usageAnnonce(product, besoinId, rules = defaultRules) {
  const b = rules.besoins?.liste?.[besoinId];
  if (!b) return [];
  const p = prepare(product, rules);
  const family = product.family || detectFamily(p, rules);
  if (b.familles && !b.familles.includes(family)) return [];
  const texte = stripNegations([p._name, p._cat, norm(p.labels), p._desc].join(' | '), rules);
  return findWords(texte, b.mots);
}
