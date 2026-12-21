// Lecture des constituants analytiques imprimés dans le texte de composition d'une fiche
// (« … Constituants analytiques : Protéine brute : 9 %, Matières grasses brutes : 5 % … »).
// Beaucoup de fiches des bases ouvertes recopient toute l'étiquette au même endroit sans remplir les cases de l'analyse.
// Lecture prudente : au moindre doute (chiffre coupé, unité par kilo, total impossible), rien n'est lu.
// Aucune valeur ici : mots, bornes et longueurs viennent de rules.lectureAnalyse.

/** Minuscules sans accents, lettre pour lettre : les positions restent celles du texte d'origine. */
const plier = (t) => [...t].map((c) => {
  const s = c.normalize('NFD').toLowerCase();
  return s[0] === 'œ' ? 'o' : s[0].padEnd(c.length, ' ');
}).join('');

// (\b et non une assertion arrière : les iPhone d'avant iOS 16.4 ne la connaissent pas)
const autour = (motif) => new RegExp(`\\b(?:${motif})\\b`, 'g');

/** Valeur qui suit un libellé, ou undefined si elle est absente ou douteuse. */
function valeur(segment, id, R) {
  for (const m of segment.matchAll(autour(R.libelles[id]))) {
    const suite = segment.slice(m.index + m[0].length);
    const v = suite.match(/^([^\d,;%]*)(\d{1,2}(?:[.,]\d{1,2})?)(?!\d)\s*(%|℅)?/);
    if (!v || v[1].length > R.ecartMax) continue;
    // Un autre libellé ou une origine entre les deux : la valeur ne concerne pas ce constituant (« protéines végétales … »)
    if (autour(R.origines).test(v[1]) || Object.values(R.libelles).some((l) => autour(l).test(v[1]))) continue;
    const reste = suite.slice(v[0].length);
    // « 26 0% », « 7. 5% », « 8 - 10 % », « 40 kcal », « 90 g/kg » : chiffre coupé, fourchette ou autre unité
    if (!v[3] && (/^\s*[.,–-]?\s*\d/.test(reste) || /^\s*(?:m?g|µg|ui|iu|k)/.test(reste))) continue;
    const n = parseFloat(v[2].replace(',', '.'));
    const [min, max] = R.bornes[id];
    if (n >= min && n <= max) return n;
  }
  return undefined;
}

function lireSegment(segment, R) {
  const analysis = {};
  for (const id of Object.keys(R.libelles)) {
    const v = valeur(segment, id, R);
    if (v !== undefined) analysis[id] = v;
  }
  if (analysis.protein === undefined || analysis.fat === undefined) return null;
  return Object.values(analysis).reduce((s, v) => s + v, 0) > R.sommeMax ? null : analysis;
}

/**
 * Renvoie { analysis, avant, apres } (texte avant et après le passage lu) ou null.
 * Avec un intitulé (« Constituants analytiques »), protéines et matières grasses suffisent ;
 * sans intitulé, il faut au moins `libellesSansIntitule` constituants chiffrés à la suite.
 */
export function lireAnalyse(texte, rules) {
  const R = rules.lectureAnalyse;
  if (!R || !texte) return null;
  const t = String(texte).normalize('NFC').replace(/\s+/g, ' ');
  const p = plier(t);
  const couper = (debut, depuis) => {
    const f = p.slice(depuis, debut + R.longueurMax).search(autour(R.fin));
    return f >= 0 ? depuis + f : Math.min(p.length, debut + R.longueurMax);
  };
  const rendre = (debut, fin, analysis) => ({ analysis, avant: t.slice(0, debut).trim(), apres: t.slice(fin).trim() });
  for (const m of p.matchAll(autour(R.intitules))) {
    const fin = couper(m.index, m.index + m[0].length);
    const a = lireSegment(p.slice(m.index + m[0].length, fin), R);
    if (a) return rendre(m.index, fin, a);
  }
  for (const m of p.matchAll(autour(R.libelles.protein))) {
    // « extraits de protéines végétales, protéines 22 % » : la première est un ingrédient
    if (new RegExp(`^\\s*(?:${R.origines})\\b`).test(p.slice(m.index + m[0].length))) continue;
    const fin = couper(m.index, m.index + m[0].length);
    const a = lireSegment(p.slice(m.index, fin), R);
    if (a && Object.keys(a).length >= R.libellesSansIntitule) return rendre(m.index, fin, a);
  }
  return null;
}

/** Humidité seule (« Teneur en humidité : 82 % ») lue dans le texte, ou undefined. Le signe % est exigé. */
export function lireHumidite(texte, rules) {
  const R = rules.lectureAnalyse;
  if (!R || !texte) return undefined;
  const p = plier(String(texte).normalize('NFC').replace(/\s+/g, ' '));
  const m = p.match(new RegExp(`\\b(?:${R.libelles.moisture})\\b[^\\d,;%]{0,4}(\\d{1,2}(?:[.,]\\d{1,2})?)\\s*%`));
  const n = m ? parseFloat(m[1].replace(',', '.')) : NaN;
  const [min, max] = R.bornes.moisture;
  return n >= min && n <= max ? n : undefined;
}
