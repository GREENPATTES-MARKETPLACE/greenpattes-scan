// Rappels de produits officiels (RappelConso, DGCCRF — licence Ouverte Etalab) pour les produits pour animaux.
// Lancé par GitHub Actions avant chaque build (et chaque nuit) : écrit public/rappels.json
// { maj, source, rappels: { "<code-barres>": { titre, marque, motif, risques, date, lien } } }.
// L'appli compare ensuite les favoris et l'historique à ce fichier, sur le téléphone : aucun code n'est envoyé.
// En cas d'échec (site injoignable après 3 essais, format changé, liste anormalement courte), le fichier
// précédent (repris du dernier déploiement par le workflow) est gardé ; à défaut un fichier vide : le build continue.
import { writeFileSync, mkdirSync } from 'node:fs';
import { lireAvecReessais, lirePrecedent, nouvelleListeAcceptable } from './donnees-publiees.mjs';

const SORTIE = 'public/rappels.json';
const JEU = 'https://www.data.gouv.fr/api/1/datasets/rappelconso-v2-produits-tries-par-gtin/';
const DIAGNOSTIC = process.argv.includes('--diagnostic');
const ANIMAUX = /animal|animaux|animalerie|chien|chat|pet ?food/i;
const DUREE = 3 * 365 * 24 * 3600 * 1000; // rappels publiés depuis moins de 3 ans

const trouver = (cles, motif, sauf) => cles.find((k) => motif.test(k) && !(sauf && sauf.test(k)));

/** Associe les colonnes du jeu de données (noms détectés, pour résister aux évolutions du format). */
export function colonnes(exemple) {
  const cles = Object.keys(exemple);
  // Noms du jeu « rappelconso-v2-gtin-trie » (vérifiés le 17/12/2026), avec repli par motif si le format évolue
  const exact = (nom, motif, sauf) => (cles.includes(nom) ? nom : trouver(cles, motif, sauf));
  return {
    gtin: exact('gtin', /gtin|code.?barre/i),
    titre: exact('libelle', /libelle|titre/i, /categorie/i),
    modeles: exact('modeles_ou_references', /modeles/i),
    marque: exact('marque_produit', /marque/i, /salubrite/i),
    categorie: exact('categorie_produit', /^categorie/i, /sous/i),
    sousCategorie: exact('sous_categorie_produit', /sous.?categorie/i),
    motif: exact('motif_rappel', /motif/i),
    risques: exact('risques_encourus', /risque/i, /conduite|description/i),
    date: exact('date_publication', /date.*publication/i),
    lien: exact('lien_vers_la_fiche_rappel', /lien.*fiche/i, /image|affichette|liste/i),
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
    if (date && !Number.isNaN(date.getTime()) && maintenant - date.getTime() > DUREE) continue;
    const r = {
      titre: String(l[c.titre] || l[c.modeles] || '').slice(0, 160),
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
  const jeu = await (await lireAvecReessais(JEU, { headers: { Accept: 'application/json' } })).json();
  const ressources = jeu.resources || [];
  if (DIAGNOSTIC) console.log('Ressources :', ressources.map((r) => `${r.format} ${r.title} ${r.url}`).join('\n  '));
  const res = ressources.find((r) => /csv/i.test(r.format)) || ressources.find((r) => /json/i.test(r.format));
  if (!res) throw new Error('Aucune ressource CSV ou JSON');
  const texte = await (await lireAvecReessais(res.url, {}, { delaiMs: 180000 })).text();
  const lignes = /json/i.test(res.format) ? JSON.parse(texte) : lireCsv(texte);
  console.log(`RappelConso : ${lignes.length} lignes (${res.format}, ${res.url})`);
  console.log('Colonnes :', Object.keys(lignes[0] || {}).join(' | '));
  console.log('Correspondance :', JSON.stringify(colonnes(lignes[0] || {})));
  if (DIAGNOSTIC) {
    console.log('Exemple :', JSON.stringify(lignes[0]).slice(0, 2000));
    const c = colonnes(lignes[0]);
    const cats = {};
    for (const l of lignes) { const k = `${l[c.categorie]} > ${l[c.sousCategorie]}`; cats[k] = (cats[k] || 0) + 1; }
    const anim = lignes.filter((l) => ANIMAUX.test(`${l[c.categorie]} ${l[c.sousCategorie]}`));
    console.log(`Lignes pour animaux : ${anim.length} ; dates :`, JSON.stringify(anim.slice(0, 8).map((l) => [l[c.date], l[c.titre]])));
    console.log('Catégories :', JSON.stringify(Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 60)));
  }
  const index = indexer(lignes);
  const nb = Object.keys(index).length;
  console.log(`Produits pour animaux rappelés (3 ans) : ${nb} codes-barres`);
  const nbAncien = Object.keys(lirePrecedent(SORTIE)?.rappels || {}).length;
  if (!nouvelleListeAcceptable(nbAncien, nb)) throw new Error(`liste anormalement courte (${nb} codes contre ${nbAncien} publiés) : liste précédente gardée`);
  mkdirSync('public', { recursive: true });
  writeFileSync(SORTIE, JSON.stringify({ maj: new Date().toISOString().slice(0, 10), source: 'RappelConso (DGCCRF), licence Ouverte Etalab', rappels: index }));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  principal().catch((e) => {
    console.log(`::warning::Rappels RappelConso non mis à jour : ${e.message}`);
    if (!lirePrecedent(SORTIE)) { mkdirSync('public', { recursive: true }); writeFileSync(SORTIE, JSON.stringify({ maj: null, source: 'RappelConso (DGCCRF), licence Ouverte Etalab', rappels: {} })); } else console.log(`Liste précédente gardée (${SORTIE}).`);
  });
}
