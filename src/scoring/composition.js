// Lecture détaillée de la composition : chaque ingrédient et chaque substance ajoutée, avec ce que c'est et à quoi ça sert.
// Aucun texte ni seuil ici : le glossaire vit dans ingredients.js, les réglages dans rules.composition.lecture.
import { norm, splitIngredients, hasWord, cleanIngredientsText, remettreEnListe, numerosE, sansTitreEtranger } from './texte.js';
import { lireAnalyse } from './lecture-analyse.js';
import { glossaire, glossaireSoins, glossaireLitieres, fleursAnglais, additifs, familleAdditif, groupes, lotsAdditifs, caramelColorant } from './ingredients.js';

/** Sépare la composition proprement dite de la liste d'additifs imprimée à la suite (« Additifs : … »). */
export function separerAdditifs(texte, rules) {
  const t = String(texte || '').replace(/\s+/g, ' ').trim();
  const plie = [...t].map((c) => c.normalize('NFD').toLowerCase()[0]).join('');
  const L = rules.composition.lecture;
  // « Additifs » doit être un intitulé (suivi de « : », d'une unité ou d'un sous-titre), pas « sans additifs »
  const avant = L.intituleAdditifsAvant ? `(?:(?:${L.intituleAdditifsAvant})\\s+)?` : '';
  const m = plie.match(new RegExp(`(^|[^a-z])${avant}(?:${L.intituleAdditifs})\\s*(?=[:(/]|nutritionnels|technologiques|sensoriels|par kg|mg)`));
  if (!m || /\b(sans|without|no|ohne)\s*$/.test(plie.slice(0, m.index + m[1].length))) return { composition: t, additifs: '' };
  const debut = m.index + m[1].length;
  const suite = plie.slice(debut + 8).search(new RegExp(`\\b(?:${L.finAdditifs})\\b`));
  const fin = suite > 0 ? debut + 8 + suite : t.length;
  return { composition: `${t.slice(0, debut)} ${t.slice(fin)}`.trim(), additifs: t.slice(debut, fin).trim() };
}

/** Consignes d'emballage recopiées après la recette (mode d'emploi, numéro de lot…) : tout ce qui suit n'est pas un ingrédient.
 * Sauf si des pourcentages suivent : colonnes mélangées à la lecture, la recette continue sans doute plus loin. */
// 27/12 : adresse du fabricant ou de l'importateur après la liste (« manufactured in the USA for… », « importé par… », site web) : rien d'autre ne suit.
// Seulement après au moins deux ingrédients, pour ne jamais couper une étiquette qui commence par « Fabriqué en France ».
const FABRICANT = /(?:^|[.,;]\s*)(?:manufactured|prepared in|contact us|questions or comments|made in|produced (?:for|by)|distributed by|imported by|fabriqu[ée]e?s? (?:en|aux?|par|pour)|distribu[ée]e?s? par|import[ée]e?s? par|hergestellt (?:in|für|von)|vertrieben von|www\.)/i;
const sansConsignes = (t) => {
  let i = t.search(/mode d.{0,3}emploi|(num[ée]ro|n°) de lot|[àa] (utiliser|consommer) de pr[ée]f[ée]rence/i);
  const f = t.search(FABRICANT);
  if (f > 0 && (t.slice(0, f).match(/,/g) || []).length >= 2 && (i < 0 || f < i)) i = f;
  return i > 0 && !/\d\s*%/.test(t.slice(i)) ? t.slice(0, i).replace(/[\s.,;:-]+$/, '') : t;
};

/** Liste d'ingrédients seule : ni constituants analytiques, ni additifs, ni titres de recettes. */
export function listeSeule(texte, rules) {
  const { liste } = remettreEnListe(sansTitreEtranger(texte));
  const sep = separerAdditifs(liste, rules);
  sep.composition = sansConsignes(sep.composition);
  const lue = lireAnalyse(sep.composition, rules);
  return cleanIngredientsText(lue ? lue.avant || lue.apres : sep.composition);
}

/** L'étiquette elle-même cite-t-elle cet additif (nom ou numéro E) ? Sans texte, l'étiquette de la base est retenue. */
export function codeConfirme(p, code) {
  const t = norm(p.ingredientsText);
  if (!t) return code !== 'e460';
  if (numerosE(t).has(code)) return true;
  const a = additifs.find((x) => (x.code || []).includes(code));
  const u = sansNegations(t);
  return Boolean(a?.re && a.re.test(a.sauf ? u.replace(a.sauf, ' ') : u));
}

// « sans colorants ni conservateurs ajoutés », « no artificial colours or preservatives » : rien n'est ajouté
const sansNegations = (t) => t.replace(/(^|[^a-z])(sans|without|no|ohne|zero|0 ?%|aucune?)\s[^.;:(]{0,70}?(colorant|conservateur|arome|antioxy|antiox|additif|preservative|colou?r|flavou?r)[a-z]*((,| ni| et| or| and| nor)[^.;:(,]{0,40}(colorant|conservateur|arome|antioxy|antiox|additif|preservative|colou?r|flavou?r)[a-z]*)*/g, ' ');

/** Parenthèses de premier niveau, même imbriquées : { hors, dans }. */
function parentheses(t) {
  let n = 0, hors = '', dans = '';
  for (const c of t) {
    if ('([{'.includes(c)) { if (n) dans += c; n += 1; continue; }
    if (')]}'.includes(c)) { n = Math.max(0, n - 1); if (n) dans += c; else dans += ' ; '; continue; }
    if (n) dans += c; else hors += c;
  }
  return { hors: hors.replace(/\s+/g, ' ').trim(), dans: dans.replace(/(\s*;\s*)+$/, '').replace(/^\s*;\s*/, '').replace(/\s+/g, ' ').trim() };
}
const couper = (t, max) => (t.length > max ? `${t.slice(0, max).replace(/\s+\S*$/, '')}…` : t);
const PC = /(\d+(?:[.,]\d+)?)\s*[%℅]/;
// « min 55 % », « au total 95 % » : la quantité totale de l'ingrédient, annoncée avec un mot devant
const PRE_PC = '(?:(?:min(?:imum)?\\.?|au total|total|env(?:iron)?\\.?)\\s*)?';
const nb = (x) => parseFloat(String(x).replace(',', '.'));
// Phrases d'emballage, constituants et répartitions du paquet : jamais des ingrédients (25/12 : consignes et constituants néerlandais)
// 27/12 soir : « varav 14 % lever » (suédois, « dont 14 % de foie ») précise l'ingrédient d'avant, ce n'est pas un ingrédient de plus
const PAS_INGREDIENT = /^(varav|hvorav|heraf|herav|davon)\b|^(www\.|servir |biologique$|\d?peche durable|mode d.{0,3}emploi)|^(ruwe? (eiwit|vet|as|celstof)|(eiwit|vet|vetgehalte|vocht|vezels?|as)\b[^a-z]*(\d|$)|analytische|koel en droog|(zorg|let op|houd|geef|gebruik|bewaren|bewaar|opdienen|verwijder|waarschuwing|tenminste houdbaar|ten minste houdbaar)\b|niet geschikt|(volledig|aanvullend) (nat |droog )?diervoeder|een (kat|hond) van \d|.*\b(diervoeder|koelkast|kuipjes?|onze website|gebalanceerd dieet)\b|natuurlijke ingredienten|(koper|jodaat|ijzer|mangaan|zink|seleen)\b[^a-z]*\d)|^((contains?|contient) )?(no |sans |without |ohne |aucun)|^(proteines?( brutes?)? ?:? ?\d|(protein|fettgehalt|roh(asche|faser|fett|protein)|feuchtigkeit|calcium|phosphor)\b[^a-z]*\d|(taux d')?humidite|vitamines? ui|matieres? (grasses|inorganiques?|minerales? ?:? ?\d)|cendres|glucides?( totaux)?\b[^a-z]*\d|sucres? totaux|(cellulose|fibres?) brutes?|teneur|conformes? a la|adjuvants?$|constituants?|masse volumique|energie|omega|a (utiliser|consommer|conserver)|conserver|voir |peut contenir|kann spuren|kann auch spuren|may contain|may also contain|can contain|ration|pour un |poids|par kg|lot\b|fabrique|tableau \d|granulometrie|consultez|recommandees? ?:|additi[a-z]* ?-|bouchees representant|\d[\d ]*([.,]\d+)? ?(u\.? ?i\.?|mg|iu)\b|sulfate de man|(minimum|maximum)$|^(crude|maximum|minimum)\b|^moisture\b|\(?(i|mn|zn|se|cu|fe|co) ?: ?\d|ingredients? (naturel|d'origine)|(sech|deshydrat|entier|frais|fraiche)[a-z]*$|mg\/kg|pauvre en|(de |des )?(biscuits|croquettes|coeurs|carres|poissons|batonnets|morceaux|etoiles?)( [a-z]+)? (au |aux |a la |a l')|des (biscuits|croquettes)|aliment (complet|complementaire)|bocconcini (di solito|rappresent)|con [a-z]+( [a-z]+)?$)/; // 23/12 : note et titre de recette italiens (« Bocconcini di solito il 43 % », « con agnello »)

/** Texte d'un ingrédient ramené au français pour les catégories d'étiquetage étrangères, orthographe unifiée. */
function preparer(texte, rules) {
  let t = norm(texte).replace(/\*/g, '').replace(/sous ?-? ?produit/g, 'sous-produit').replace(/^[\s.,;:·•–-]+|[\s.;:]+$/g, '');
  // « Zucker » (la catégorie « sucres » s'écrit au singulier en allemand), « Korn » (céréales) : seulement quand le mot forme toute la ligne
  if (rules.displayFrMotSeul?.[t]) return norm(rules.displayFrMotSeul[t]);
  for (const [mot, traduit] of Object.entries(rules.displayFr || {})) {
    const w = norm(mot);
    if (w.length > 4 && t.includes(w) && hasWord(t, w)) t = t.replace(w, norm(traduit));
  }
  // Huile essentielle écrite en latin ou en anglais : une longue liste, parcourue seulement si le texte contient « oil »
  if (/\boil\b/.test(t)) {
    for (const [mot, traduit] of Object.entries(rules.huilesEssentiellesFr || {})) {
      if (t.includes(mot) && hasWord(t, mot)) { t = t.replace(mot, norm(traduit)); break; }
    }
  }
  return t;
}

const sansDetail = (t) => t.replace(/[([].*$/, '').replace(/\d+(?:[.,]\d+)?\s*%.*$/, '').trim();

/** Première entrée du glossaire reconnue dans l'ingrédient (nom seul d'abord, sans la parenthèse). */
function reconnaitre(texte, liste) {
  const court = sansDetail(texte);
  // 29/12 : nom inconnu suivi d'une parenthèse (« British & Irish Farmed (Beef 23 %, Kidney 5 %) ») : le premier élément de la parenthèse
  // d'abord, sinon un abat cité en dernier passait avant la viande citée en premier
  const premier = court && court !== texte ? sansDetail(texte.slice(court.length).replace(/^[\s([]+/, '').split(/[,)\]]/)[0] || '') : '';
  return liste.find((g) => court && g.re.test(court)) || liste.find((g) => premier && g.re.test(premier)) || liste.find((g) => g.re.test(texte)) || null;
}

function lireAdditifs(p, texteAdditifs, texteCompo) {
  const codes = new Set((p.additivesTags || []).map((x) => String(x).replace(/^[a-z]{2}:/, '').toLowerCase()).filter((c) => codeConfirme(p, c)));
  const t = norm(`${texteAdditifs} | ${texteCompo}`);
  for (const c of numerosE(t)) codes.add(c);
  const propre = sansNegations(t);
  const trouves = additifs.filter((a) => (a.code || []).some((c) => codes.has(c)) || (a.re && a.re.test(a.sauf ? propre.replace(a.sauf, ' ') : propre)));
  const ids = new Set(trouves.map((a) => a.id));
  // Un nom précis remplace la mention générale (« antioxydants : tocophérols »)
  const nommes = (f, id) => trouves.some((a) => a.famille === f && !a.anonyme && a.id !== id);
  const liste = trouves.filter((a) => !(a.anonyme && ((a.id === 'antioxydants' && ['bha', 'bht', 'gallate', 'tocopherols', 'romarin-add', 'ascorbique'].some((x) => ids.has(x)))
    || (a.id === 'conservateurs' && ['sorbate', 'benzoate', 'nitrite'].some((x) => ids.has(x)))
    // 02/01/2027 : « Émulsifiants : lécithine de soja » ou « lécithine (émulsifiant) » : l'étiquette dit lequel
    || (a.id === 'emulsifiants' && ['lecithine', 'mono-diglycerides'].some((x) => ids.has(x)))
    // 30/12 : titre suivi de noms (« Conservateurs et antioxygènes : extrait de tocophérol, extrait de romarin ») : l'étiquette dit lesquels
    || (['conservateurs', 'antioxydants'].includes(a.id) && TITRE_CONSERVATION.test(propre) && nommes('conservation', a.id))
    || (a.id === 'colorants' && ['dioxyde-titane', 'tartrazine', 'e110', 'e124', 'e129', 'oxydes-fer', 'colorants-nommes'].some((x) => ids.has(x)) && nommes('sensoriel', a.id)))));
  return { liste, inconnus: [...codes].filter((c) => /^e\d/.test(c) && !additifs.some((a) => (a.code || []).includes(c))) };
}

const TITRE_CONSERVATION = /(conservateurs?|antioxygenes?|antioxydants?|preservatives?|antioxidants?)( (et|and) (conservateurs?|antioxygenes?|antioxydants?|preservatives?|antioxidants?))? ?:/;
// 26/12 : renvoi en bas de liste (« * Ingrédients issus de l'agriculture biologique »), en six langues : jamais un ingrédient
const NOTE_BIO = /^(\d+ ?° ?)?((les )?ingredients? |produits? )?(issus?|provenant|obtenus?|produits?) (de l'|d'une )?agriculture biologique|^(\d+ ?° ?)?(certified )?organic(ally)? (produced |grown )?ingredients?$|^(ingredients? )?(from|of) (certified )?organic (farming|agriculture|origin)|^(zutaten )?aus (kontrolliert )?(biologischem|okologischem) (anbau|landbau)|^(zutaten )?aus (kontrolliert )?(biologischer|okologischer) (landwirtschaft|erzeugung)|^(ingredienti )?(da|provenienti da) agricoltura biologica|^(ingredientes )?(procedentes )?de (la )?agricultura ecologica|^(ingredienten )?(van|uit) (de )?biologische (landbouw|oorsprong)/;
// 26/12 : répartition du paquet (« 1° Contenu total dans le produit : 1,6 % de bœuf », « Composition type : 80 % de croquettes en forme de cube ») : rien n'est un ingrédient de plus
const REPARTITION = /^(\d+ ?° ?)?((contenu|teneur|quantite) totale?|composition type|repartition)\b/;
const FONCTION_ANNONCEE = /^(source de )?(prebiotiques?|probiotiques?|prebiotics?|probiotics?|prebiotisch\w*|prebiotic[oi]s?|prebiotici?)$/;
const ARGUMENT = /\b(cliniquement|scientifiquement|prouvee?s?|recommandee?s? par|veterinaires?|favorise(nt)?|contribue(nt)? a|assimilation|a l'interieur comme|clinically|scientifically|proven|recommended by|klinisch|wissenschaftlich|clinicamente|scientificamente)\b/;
// 26/12 (après-midi) : consignes de l'emballage, type d'aliment et arguments de vente recopiés dans la liste,
// en anglais, allemand, italien, espagnol et français (« Trocken lagern », « feed up to 2 chews per week »,
// « Alimento completo per gatti adulti », « car ils réduisent la formation du tartre »). Jamais un ingrédient,
// et l'appli ne reprend pas un effet annoncé par la marque (règlement (CE) n° 767/2009, art. 13).
const CONSIGNE = new RegExp([
  // conservation et service
  '\\b(trocken|kuhl) (und trocken )?lagern\\b', '\\bvor (warme|hitze|sonne)', '\\bnach dem offnen\\b', '\\bverbrauchen\\b', '\\bsollte immer\\b', '\\bmindesthaltbar', '\\bbezugsnummer\\b', '^siehe (vorderseite|ruckseite|packung|boden|deckel)\\b',
  '^(best before|see (front|back|base|lid)|a consommer de preference|voir (face|dessous|couvercle))\\b',
  '^(bitte|futtern sie|reduzieren sie|reduzierung der|stets |als belohnung|tun sie|sie erfullt|es sind \\d)',
  '\\b(store|keep) (in|out|away|bags?|cool|dry)\\b', '\\bcool and dry\\b', '\\bwithin \\d+ days?\\b', '^(feed|use each|wash hands|serve|not to be used|not suitable)\\b',
  // 29/12 : renvoi sur la part des morceaux (« *Chunk typically 40% of product »)
  '\\btypically\\b[^a-z]*(of )?(the )?product\\b', '^chunks? typically\\b',
  '\\b(fresh|clean) drinking water\\b', '\\bas a (treat|reward)\\b', '\\bnormal diet\\b',
  '^(servire|lasciare|conservare|somministrare)\\b', '\\bacqua (fresca|pulita)\\b', '\\bridott[ao] di conseguenza\\b',
  '^(conservar|puedes|mantiene|son (el|ideales))\\b', '\\b(costillas|sobrepeso|silueta|condiciones climatologicas)\\b',
  // type d'aliment (déjà donné ailleurs sur la fiche)
  '\\b(complementary|complete) (pet )?(feed|food)\\b', '^(alimento|aliments?) (completo|complementar[a-z]*|complet[a-z]*)\\b',
  '\\b(allein|erganzungs|einzel)futtermittel\\b', '\\bvoll ?- ?nahrung\\b', '\\bvollnahrung\\b',
  // arguments de vente et effets annoncés
  // 27/12 : allégations à l'anglaise (« ZERO artificial preservatives », « are the first four ingredients »)
  '^(zero|no) (artificial|added)\\b', '\\bthe first (two|three|four|five) ingredients\\b', '^(additives?|fillers?|synthetic ingredients?)( or [a-z ]+)?$',
  '\\breduisent\\b', '\\btartre\\b', '\\ballergic reaction\\b', '\\bglossy coat\\b', '\\bdental societ', '\\bernahrungsphysiologisch', '\\bfrescor\\b', '\\bapetitosidad\\b', '\\bsecreto de\\b',
].join('|'));
// 27/12 : allégation « sans » à l'anglaise (« Grain free », « artificial flavour free », « soy-free »), parfois collée au dernier
// ingrédient quand la ligne n'est pas coupée (« minerals Grain free », « various sugars Grain free ») : retirée, l'ingrédient reste
const SANS_ANGLAIS = /(?:^|\s)(?:it is |and )?(?:artificial |added )?(?:grain|cereal|sugar|gluten|soya?|gmo|wheat|corn|dairy|preservatives?|colou?rs?|colou?ring|flavou?rs?|additives?)\s?[-‐]?\s?free\b\.?/gi;
const FORME_CROQUETTES =/^croquettes?( (en forme d[a-z' ]+|rondes?|carrees?|fourrees?|croquantes?))?$/;

const propre = (s) => String(s).replace(/\*/g, '').replace(/\s+/g, ' ').replace(/^[\s.,;:·•–-]+|[\s.,;:]+$/g, '').trim();

/**
 * Lecture complète.
 * p : produit préparé par le moteur (prepare) ; famille : famille reconnue ; espece : espèce de destination.
 */
export function lireComposition(p, famille, espece, rules, sources = {}) {
  const L = rules.composition.lecture;
  // 31/12 : la FEDIAF ne parle que du chien et du chat. Pour les autres animaux, les vitamines et minéraux ajoutés renvoient au règlement des additifs.
  const horsFediaf = espece && !['chien', 'chat'].includes(espece);
  const src = (k0) => { const k = horsFediaf && k0 === 'fediaf' ? 'reg1831' : k0; return sources[k] ? { key: k, titre: sources[k].titre, court: sources[k].court || sources[k].titre, url: sources[k].url } : null; };
  const soin = famille === 'soins';
  const litiere = famille === 'litieres';
  const brut = String(p.ingredientsText || (p.ingredients || []).map((i) => i.text || i).join(', '));
  const { liste, suite, recettes } = remettreEnListe(brut);
  // Litière : la fiche technique est parfois collée à la matière (« 88% bois résineuxPouvoir absorbant… »)
  const technique = litiere ? brut.search(/pouvoir absorbant|masse volumique|granulom[ée]trie|poids net|(?<![a-z])pH ?:/i) : -1;
  const sep = separerAdditifs(liste, rules);
  const compo = listeSeule(technique > 0 ? brut.slice(0, technique) : brut, rules).replace(/\s\*[^,;]{3,80}$/g, '').replace(/[\s.*]*ingr[ée]dients? (d['’]origine|naturels?).*$/i, '');
  const annonceFleurs = soin && fleursAnglais.annonce.test(norm(`${p.name || ''} ${brut}`));
  const vus = new Set();
  const anonymesNommes = new Set();
  const lignes = [];
  let rang = 0;
  for (const i of splitIngredients(compo).flatMap((x) => (/\. [A-ZÀ-Ý]/.test(x.text) ? splitIngredients(x.text.replace(/\. (?=[A-ZÀ-Ý])/g, ', ')) : [x]))) {
    let texte = propre(i.text);
    // Renvoi collé à l'ingrédient d'avant quand la ligne n'est pas coupée (« Légumes (…) 1° Contenu total dans le produit : … »)
    const renvoi = texte.search(/\s\d+ ?°\s*(contenu|teneur|quantit[ée]) totale?/i);
    if (renvoi > 0) texte = texte.slice(0, renvoi);
    texte = propre(texte.replace(SANS_ANGLAIS, ' '));
    // 28/12 (soir) : trait d'union détaché par la lecture de la photo (« solsikke - (4 %) », « erte - og potetprotein »)
    texte = texte.replace(/\s+-\s*(?=\(|$)/g, '').replace(/([a-zà-ÿœ])\s+-\s+(?=(?:og|och|und|en|and|et|e|y|oder|or|ou)\s)/gi, '$1- ');
    if (REPARTITION.test(norm(texte))) continue;
    // 29/12 : caramel cité comme colorant (« Colour (Caramel) », « colorant : caramel ») : un additif, affiché avec les substances ajoutées, pas un sucre
    // « colorantes (caramelo, dióxido de titanio) » : un titre de colorants suivi de leurs noms, tous lus avec les substances ajoutées
    if (!soin && !litiere && caramelColorant.test(norm(texte))) {
      const reste = norm(texte).replace(new RegExp(caramelColorant.source, 'g'), ' ');
      const titre = sansDetail(norm(texte)).replace(/[\s:.-]+$/, '');
      if (!/[a-z]{3}/.test(reste) || (titre.split(/\s+/).length <= 3 && additifs.some((a) => a.id === 'colorants' && a.re.test(titre)))) continue;
    }
    const r = soin ? null : texte.match(/^([^:(]{3,60}):\s*(.+)$/);
    if (r) texte = propre(r[2]);
    // « 25 % de viande fraîche de sanglier » → « viande fraîche de sanglier (25 %) »
    const tete = texte.match(/^(\d+(?:[.,]\d+)?)\s*[%℅]\s*(?:de la |de l['’]|du |des |de |d['’])?(.+)$/i);
    if (tete) texte = tete[2];
    if (!texte || texte.length < 2 || /^\d+([.,]\d+)?\s*(%|mg|g)?$/.test(texte) || PAS_INGREDIENT.test(norm(texte)) || NOTE_BIO.test(norm(texte)) || FORME_CROQUETTES.test(norm(texte))) continue;
    // 29/12 : rôle d'additif suivi d'un simple mot sur son origine (« Colour (non-artificial) ») : ce n'est pas un nom, le rôle seul est lu
    const qualif = !soin && !litiere && L.titreFonctionAdditif ? texte.match(/^(.*?)\s*\(\s*(?:non[- ]?artificial|natural|naturels?|naturelles?)\s*\)\s*$/i) : null;
    if (qualif && new RegExp(L.titreFonctionAdditif).test(norm(qualif[1]).replace(/[\s.:-]+$/, ''))) texte = qualif[1];
    const { hors, dans } = parentheses(texte);
    // Phrase d'emballage (consigne, argument de la marque) : ni un ingrédient, ni un texte que l'appli reprend
    if (hors.split(/\s+/).length > L.motsMax || /\b(nous|vous|votre|surveillez|veillez|always|your)\b/i.test(hors)) continue;
    // 26/12 : argument de la marque recopié dans la liste (« Action cliniquement prouvée », « recommandée par les vétérinaires ») : l'appli ne le reprend jamais
    if (ARGUMENT.test(norm(hors)) || CONSIGNE.test(norm(hors))) continue;
    // Rôle d'un additif suivi de son nom (« acidity regulator (citric acid) ») : l'additif est lu et affiché à part, avec sa source.
    // Seulement si chaque nom entre parenthèses est connu : sinon un nom inconnu disparaîtrait de la fiche.
    // 28/12 (soir) : le rôle est suivi de noms, donc l'étiquette dit lesquels. La mention générale (« L'étiquette ne dit pas lesquels ») est retirée.
    const roleNomme = !soin && !litiere && /[a-zà-ÿœ]/i.test(dans) && L.titreFonctionAdditif && new RegExp(L.titreFonctionAdditif).test(norm(hors).replace(/[\s.:-]+$/, ''));
    if (roleNomme) for (const a of additifs) if (a.anonyme && a.re && a.re.test(norm(hors))) anonymesNommes.add(a.id);
    if (roleNomme && norm(dans).split(/\s*[,;/]\s*|\s+(?:et|and|und|e|y|og|och|ou|or)\s+/).filter(Boolean).every((x) => additifs.some((a) => a.re && a.re.test(x)) || [...numerosE(x)].some((c) => additifs.some((a) => (a.code || []).includes(c))))) continue;
    const n = preparer(texte, rules);
    // Fleur nommée en anglais : son nom français d'abord, le nom de l'étiquette entre parenthèses
    // Nom anglais lu sur le texte de l'étiquette, avant les traductions de `displayFr` (« aspen » y devient « tremble » pour les litières)
    const nomFleur = norm(texte).replace(/\*/g, '').replace(/[\s.;:]+$/g, '').replace(fleursAnglais.prefixe, '');
    const fleur = annonceFleurs ? fleursAnglais.noms[nomFleur] : null;
    // Rôle suivi d'un nom inconnu (« fortykningsmiddel (…, konjacgum) ») : on ne sait pas ce que c'est, la ligne reste inconnue
    const g = roleNomme ? null : fleur ? glossaireSoins.find((x) => x.id === 's-fleurs') : reconnaitre(n, soin ? glossaireSoins : litiere ? glossaireLitieres : glossaire);
    if (litiere && !g && /\d/.test(hors)) continue; // pH, granulométrie, contenance
    // Une substance ajoutée citée au milieu de la liste (« taurine », « vitamines ») : rangée avec les additifs
    if (!soin && !litiere && !roleNomme && (!g || g.id === 'mineral') && additifs.some((x) => (x.re && x.re.test(sansDetail(n) || n)) || x.code?.includes((sansDetail(n) || n).replace(/[\s-]/g, '')))) continue;
    // Quantité de l'ingrédient lui-même : « poulet 30 % », « viandes (57 %, dont agneau 4 %) », « viandes (agneau 56 %, jambon 10 %) »
    const avantDont = hors.split(/\bdont\b/i)[0];
    const apresDont = (hors.match(/\bdont\b.*$/i) || [''])[0];
    let percent = tete ? nb(tete[1]) : undefined;
    let precision = [apresDont, dans].filter(Boolean).join(' ; ');
    const seul = dans.match(new RegExp(`^${PRE_PC}(\\d+(?:[.,]\\d+)?)\\s*[%℅](.*)$`, 'i'));
    if (percent === undefined && PC.test(avantDont)) percent = nb(avantDont.match(PC)[1]);
    if (percent === undefined && seul && /^\s*($|[,;(]|dont|min|max|incl|env)/i.test(seul[2])) { percent = nb(seul[1]); precision = propre(seul[2]); }
    // « pommes de terre (séchées, 39 %) » : un mot sur la préparation, puis la quantité de l'ingrédient lui-même
    const etat = dans.match(new RegExp(`^(${L.etatsIngredient})\\s*,\\s*(\\d+(?:[.,]\\d+)?)\\s*[%℅]\\s*$`, 'i'));
    if (percent === undefined && etat) { percent = nb(etat[2]); precision = propre(etat[1]); }
    // « poulet (dont dos et coffre)(20 %) » : une parenthèse à part qui ne contient que la quantité
    const aPart = dans.split(/\s*;\s*/).slice(1).find((x) => new RegExp(`^${PRE_PC}\\d+(?:[.,]\\d+)?\\s*[%℅]$`, 'i').test(x));
    if (percent === undefined && aPart) { percent = nb(aPart.match(PC)[1]); precision = propre(dans.split(/\s*;\s*/).filter((x) => x !== aPart).join(', ')); }
    const parts = [...precision.matchAll(new RegExp(PC.source, 'g'))].map((m) => nb(m[1]));
    const somme = parts.reduce((x, y) => x + y, 0);
    if (percent === undefined && !g?.categorie && parts.length > 1 && !/\b(dont|incl|davon|min)|[ée]quival/i.test(precision) && somme <= 100) percent = Math.round(somme * 10) / 10;
    if (percent > 100) percent = undefined;
    // 30/12 : une fonction annoncée par la marque (« inuline (prébiotique) ») n'est pas reprise (règl. 767/2009, art. 13)
    const nomme = precision && !/^[\d.,\s%]*$/.test(precision) && !FONCTION_ANNONCEE.test(norm(precision)) ? precision : '';
    // « tierisches Protein (hydrolysiert) », « viandes (fraîches) » : un mot sur la préparation ne dit pas de quel animal ou de quelle plante il s'agit
    const detailPrecis = Boolean(nomme) && /[a-zà-ÿœ]/i.test(nomme.replace(new RegExp(`(?<![a-zà-ÿœ])(${L.etatsIngredient}|et|and|und|e|y|en|ou|or)(?![a-zà-ÿœ])|\\d+(?:[.,]\\d+)?\\s*[%℅]|[\\s,;.:/+-]`, 'gi'), ''));
    // Catégorie d'étiquetage : toujours son nom français, quelle que soit la langue de l'étiquette
    const nomLu = propre(avantDont.replace(new RegExp(PC.source, 'g'), '').replace(/\s+[-–]\s*$/, '')).replace(/^(de la |de l['’]|du |des |de |d['’])(?=[a-zà-ÿœ])/i, '');
    const nom = fleur ? `${fleur.charAt(0).toUpperCase()}${fleur.slice(1)} (${nomFleur})` : (g?.categorie && !soin && !g.garderNom) ? g.nom : couper(nomLu || g?.nom || texte, L.longueurNom);
    // Même ingrédient répété dans plusieurs recettes : une seule ligne
    const cle = `${g?.id || ''}|${norm(nom)}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    rang += 1;
    // 29/12 : liste écrite dans une autre langue (langue donnée par la base) : nom français de l'entrée reconnue, montré à côté du mot lu
    // (« Rapsolje (huile végétale) »). Rien si le mot lu partage déjà un mot avec ce nom (liste en partie française).
    const motsNom = g && (!g.categorie || g.garderNom) && !fleur && p.ingredientsLang && p.ingredientsLang !== 'fr' ? norm(g.nom).replace(/\([^)]*\)/g, ' ').split(/[^a-z0-9]+/).filter(Boolean) : [];
    // 30/12 : un nom français d'un seul mot court (« Sel », « Riz ») compte aussi (« Salt » restait sans traduction)
    const motsFr = motsNom.length === 1 && motsNom[0].length === 3 ? motsNom : motsNom.filter((m) => m.length >= 4);
    // Nom français sans sa parenthèse (« fibres spéciales », pas « fibres spéciales (inuline, FOS, MOS) »). Rien non plus si le mot lu est dans ce nom (« Inulin »).
    const nomFrCourt = g ? g.nom.replace(/\s*\([^)]*\)/g, '').trim() : '';
    const lu = norm(nom);
    // 30/12 : un mot en commun ne suffit plus quand le mot lu n'a rien de français (« Potassium chloride » → « chlorure de potassium »).
    // Il suffit toujours si le mot lu est écrit en français (« huile de colza » dans une liste allemande) ou s'il contient tous les mots du nom français.
    const luFrancais = /(^| )(de|du|des|d|et|la|le|les|au|aux)( |$)|[éèêàùç]/.test(nom.toLowerCase().replace(/['’]/g, ' '));
    const enCommun = motsFr.filter((m) => lu.includes(m)).length;
    const dejaDit = enCommun > 0 && (luFrancais || enCommun === motsFr.length);
    const nomFr = motsFr.length && !dejaDit && !(lu.length >= 4 && norm(g.nom).includes(lu)) ? (/^.[a-zà-ÿ]/.test(nomFrCourt) ? nomFrCourt.charAt(0).toLowerCase() + nomFrCourt.slice(1) : nomFrCourt) : '';
    const l = {
      rang, nom: nom.length > 3 && nom === nom.toUpperCase() ? nom.toLowerCase() : nom, nomFr, langue: nomFr ? p.ingredientsLang : '', fonction: g?.nom || '', texte, percent, detail: couper(nomme.replace(/\s*;\s*/g, ', '), L.longueurDetail), detailPrecis,
      id: g?.id || null, groupe: g?.groupe || null, categorie: !!g?.categorie, reconnu: !!g, partNommee: Math.max(0, ...parts),
      quoi: g?.quoi || '', role: g?.role || '', source: g?.source ? src(g.source) : null,
    };
    const note = g?.note;
    if (note && (!note.especes || note.especes.includes(espece)) && (!note.rangMax || rang <= note.rangMax) && !(note.pctMin && percent < note.pctMin)) l.note = { texte: note.texte, source: src(note.source) };
    lignes.push(l);
  }
  const lus = soin || litiere ? { liste: [], inconnus: [] } : lireAdditifs(p, `${sep.additifs} | ${suite}`, sep.composition);
  lus.liste = lus.liste.filter((a) => !anonymesNommes.has(a.id));
  // Substance ajoutée citée par un nom commercial (« Aubygel TPF 43 ») : on ne sait pas ce que c'est, et on le dit (méthode 2.27)
  const commerciaux = [];
  if (!soin && !litiere && sep.additifs && L.nomCommercialAdditif) {
    const motif = new RegExp(L.nomCommercialAdditif);
    for (const morceau of sep.additifs.split(/[,;:()[\]]/)) {
      const t = norm(morceau).trim();
      if (!motif.test(t) || (L.nomCommercialSauf || []).some((m) => t.startsWith(m))) continue;
      if (additifs.some((a) => a.re && a.re.test(t)) || glossaire.some((g) => g.re.test(t))) continue;
      const nom = propre(morceau);
      if (!commerciaux.includes(nom)) commerciaux.push(nom);
    }
  }
  // Rôle propre à l'espèce (taurine : indispensable au chat, simple additif autorisé pour les autres), sinon le rôle général
  lus.liste = lus.liste.map((a) => (a.parEspece?.[espece] ? { ...a, ...a.parEspece[espece] } : a));
  const affiches = [];
  for (const a of lus.liste) {
    if (!a.lot) { affiches.push({ nom: a.nom, familleLabel: familleAdditif[a.famille], role: a.role, source: src(a.source) }); continue; }
    const L2 = lotsAdditifs[a.lot];
    let x = affiches.find((y) => y.lot === a.lot);
    if (!x) { x = { lot: a.lot, noms: [], familleLabel: familleAdditif[a.famille], role: L2.role, source: src(L2.source) }; affiches.push(x); }
    x.noms.push(a.nom.replace(/^Vitamines? /, ''));
    x.nom = `${L2.nom} : ${x.noms.join(', ')}`;
    if (a.lot === 'oligo') x.nom = `${L2.nom} : ${x.noms.join(', ').toLowerCase()}`;
  }
  for (const nom of commerciaux) affiches.push({ nom, familleLabel: familleAdditif.autre, role: rules.texts?.composition?.additifNomCommercial || '', source: null });
  for (const c of lus.inconnus) affiches.push({ nom: c.toUpperCase(), familleLabel: familleAdditif.autre, role: rules.texts?.composition?.additifCodeInconnu || '', source: null });
  for (const x of affiches) if (x.lot && lotsAdditifs[x.lot].roleSansAD && (horsFediaf || !x.noms.some((n) => /^[AD]/.test(n)))) x.role = lotsAdditifs[x.lot].roleSansAD;
  const ajoutes = lus.liste.map((a) => ({ id: a.id, nom: a.nom, famille: a.famille, familleLabel: familleAdditif[a.famille], role: a.role, precision: a.precision || '', anonyme: !!a.anonyme, code: a.code || [], source: src(a.source) }));
  const reconnus = lignes.filter((l) => l.reconnu);
  // Précision des noms, pondérée par la place dans la liste : les premiers ingrédients sont les plus présents (règlement 767/2009, art. 17)
  let poids = 0; let precis = 0;
  for (const l of lignes) {
    const w = 1 / l.rang;
    poids += w;
    precis += w * (l.categorie ? (l.detail && l.detailPrecis !== false ? (l.partNommee >= L.partBienPrecisee ? L.categorieBienPrecisee : L.categoriePrecisee) : 0) : 1);
  }
  const compte = {};
  for (const l of lignes) if (l.groupe) compte[l.groupe] = (compte[l.groupe] || 0) + 1;
  const pcLignes = lignes.filter((l) => Number.isFinite(l.percent));
  return {
    lignes, additifs: ajoutes, additifsAffiches: affiches, additifsInconnus: lus.inconnus, additifsCommerciaux: commerciaux, recettes,
    additifsConnus: ajoutes.length > 0 || lus.inconnus.length > 0 || commerciaux.length > 0 || !!sep.additifs || !!suite || /\bsans (additifs?|conservateurs?|colorants?)/.test(norm(brut)),
    groupes: Object.entries(compte).sort((a, b) => b[1] - a[1]).map(([id, nb]) => ({ id, nb, label: groupes[id].singulier || groupes[id].label.toLowerCase(), pluriel: groupes[id].pluriel })),
    categories: lignes.filter((l) => l.categorie),
    partReconnue: lignes.length ? reconnus.length / lignes.length : 0,
    precision: poids ? precis / poids : 0,
    // Même calcul sans les ingrédients non reconnus (lignes mal lues) : sert au plafond « étiquette presque sans nom »
    precisionReconnue: (() => { const k = lignes.filter((l) => l.reconnu); const w = k.reduce((x, l) => x + 1 / l.rang, 0); return w ? k.reduce((x, l) => x + (l.categorie ? (l.detail && l.detailPrecis !== false ? (l.partNommee >= L.partBienPrecisee ? L.categorieBienPrecisee : L.categoriePrecisee) : 0) : 1) / l.rang, 0) / w : 1; })(),
    premier: lignes[0] || null,
    pourcentages: pcLignes.length,
    partDeclaree: pcLignes.reduce((s, l) => s + l.percent, 0),
  };
}
