// Rappels de produits officiels (RappelConso, DGCCRF — licence Ouverte Etalab) pour les produits pour animaux.
// Lancé par GitHub Actions avant chaque build (et chaque nuit) : écrit public/rappels.json
// { maj, source, rappels: { "<code-barres>": { titre, marque, motif, risques, date, lien } } }.
// L'appli compare ensuite les favoris et l'historique à ce fichier, sur le téléphone : aucun code n'est envoyé.
// En cas d'échec (site injoignable, format changé), le fichier précédent ou un fichier vide est gardé : le build continue.
import { writeFileSync, existsSync, readFileSync, mkdirSync } from 'node:fs';

const SORTIE = 'public/rappels.json';
const JEU = 'https://www.data.gouv.fr/api/1/datasets/rappelconso-v2-produits-tries-par-gtin/';
const DIAGNOSTIC = process.argv.includes('--diagnostic');
const ANIMAUX = /animal|animaux|animalerie|chien|chat|pet ?food/i;
const DEUX_ANS = 2 * 365 * 24 * 3600 * 1000;

const trouver = (cles, motif, sauf) => cles.find((k) => motif.test(k) && !(sauf && sauf.test(k)));

/** Associe les colonnes du jeu de données (noms détectés, pour résister aux évolutions du format). */
export function colonnes(exemple) {
  const cles = Object.keys(exemple);
  return {
    gtin: trouver(cles, /gtin|code.?barre/i),
    titre: trouver(cles, /^libelle$|titre|libelle|nom_.*produit|modeles/i, /categorie/i),
    marque: trouver(cles, /marque/i),
    categorie: trouver(cles, /^categorie/i, /sous/i),
    sousCategorie: trouver(cles, /sous.?categorie/i),
    motif: trouver(cles, /motif/i),
    risques: trouver(cles, /risque/i, /conduite|description/i),
    date: trouver(cles, /date.*publication|publication.*date|date_de_publication/i),
    lien: trouver(cles, /lien.*fiche|fiche.*lien|lien_vers/i, /image|affichette/i),
  };
}

const codes = (v) => String(v ?? '').split(/[^0-9]+/).filter((c) => c.length >= 8 && c.length <= 14);

/** Garde les rappels de produits pour animaux des deux dernières années, indexés par code-barres. */
export function indexer(lignes, maintenant = Date.now()) {
  if (!lignes.length) return {};
  const c = colonnes(lignes[0]);
  if (!c.gtin || !c.lien) throw new Error(`Colonnes introuvables : ${JSON.stringify(c)}`);
  const index = {};
  for (const l of lignes) {
    const cat = `${l[c.categorie] ?? ''} ${l[c.sousCategorie] ?? ''}`;
    if (!ANIMAUX.test(cat)) continue;
    const date = l[c.date] ? new Date(l[c.date]) : null;
    if (date && !Number.isNaN(date.getTime()) && maintenant - date.getTime() > DEUX_ANS) continue;
    const r = {
      titre: String(l[c.titre] ?? '').slice(0, 160),
      marque: String(l[c.marque] ?? '').slice(0, 80),
      motif: String(l[c.motif] ?? '').slice(0, 400),
      risques: String(l[c.risques] ?? '').slice(0, 200),
      date: date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : '',
      lien: String(l[c.lien] ?? ''),
    };
    if (!/^https:\/\//.test(r.lien)) continue;
    for (const g of codes(l[c.gtin])) {
      const deja = index[g];
      if (!deja || r.date > deja.date) index[g] = r;
    }
  }
  return index;
}

/** Lecture d'un CSV (séparateur ; ou ,) avec champs entre guillemets. */
export function lireCsv(texte) {
  const premiere = texte.slice(0, texte.indexOf('\n'));
  const sep = (premiere.match(/;/g) || []).length > (premiere.match(/,/g) || []).length ? ';' : ',';
  const lignes = [];
  let champ = '';
  let ligne = [];
  let guillemets = false;
  for (let i = 0; i < texte.length; i += 1) {
    const ch = texte[i];
    if (guillemets) {
      if (ch === '"' && texte[i + 1] === '"') { champ += '"'; i += 1; } else if (ch === '"') guillemets = false; else champ += ch;
    } else if (ch === '"') guillemets = true;
    else if (ch === sep) { ligne.push(champ); champ = ''; } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && texte[i + 1] === '\n') i += 1;
      ligne.push(champ); champ = '';
      if (ligne.length > 1 || ligne[0]) lignes.push(ligne);
      ligne = [];
    } else champ += ch;
  }
  if (champ || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  const [tete, ...corps] = lignes;
  const noms = tete.map((t) => t.replace(/^\uFEFF/, '').trim());
  return corps.map((l) => Object.fromEntries(noms.map((n, i) => [n, l[i] ?? ''])));
}

async function principal() {
  const jeu = await (await fetch(JEU, { headers: { Accept: 'application/json' } })).json();
  const ressources = jeu.resources || [];
  if (DIAGNOSTIC) console.log('Ressources :', ressources.map((r) => `${r.format} ${r.title} ${r.url}`).join('\n  '));
  const res = ressources.find((r) => /csv/i.test(r.format)) || ressources.find((r) => /json/i.test(r.format));
  if (!res) throw new Error('Aucune ressource CSV ou JSON');
  const texte = await (await fetch(res.url)).text();
  const lignes = /json/i.test(res.format) ? JSON.parse(texte) : lireCsv(texte);
  console.log(`RappelConso : ${lignes.length} lignes (${res.format}, ${res.url})`);
  console.log('Colonnes :', Object.keys(lignes[0] || {}).join(' | '));
  console.log('Correspondance :', JSON.stringify(colonnes(lignes[0] || {})));
  if (DIAGNOSTIC) {
    console.log('Exemple :', JSON.stringify(lignes[0]).slice(0, 2000));
    const c = colonnes(lignes[0]);
    const cats = {};
    for (const l of lignes) { const k = `${l[c.categorie]} > ${l[c.sousCategorie]}`; cats[k] = (cats[k] || 0) + 1; }
    console.log('Catégories :', JSON.stringify(Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 60)));
  }
  const index = indexer(lignes);
  console.log(`Produits pour animaux rappelés (2 ans) : ${Object.keys(index).length} codes-barres`);
  mkdirSync('public', { recursive: true });
  writeFileSync(SORTIE, JSON.stringify({ maj: new Date().toISOString().slice(0, 10), source: 'RappelConso (DGCCRF), licence Ouverte Etalab', rappels: index }));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  principal().catch((e) => {
    console.log(`::warning::Rappels RappelConso non mis à jour : ${e.message}`);
    if (!existsSync(SORTIE)) { mkdirSync('public', { recursive: true }); writeFileSync(SORTIE, JSON.stringify({ maj: null, source: 'RappelConso (DGCCRF), licence Ouverte Etalab', rappels: {} })); } else readFileSync(SORTIE);
  });
}
