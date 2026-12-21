// Contrôle du vocabulaire (docs/cadre-juridique.md, tableau « Vocabulaire »).
// Échoue si un mot ou une expression interdite apparaît dans src/, index.html ou public/.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

export const INTERDITS = [
  // Terme légal pour les animaux : « aliment complémentaire » (règlement (CE) n° 767/2009, demande de Chloé du 21/12/2026)
  'complément alimentaire', 'compléments alimentaires', 'un complément', 'les compléments', 'des compléments', 'ce complément', 'complément nutritionnel', 'compléments nutritionnels',
  'score santé',
  'poison', 'poisons', 'poisoning', 'empoisonne', 'empoisonnement',
  'dangereux', 'dangereuse', 'dangereuses',
  'à fuir', 'a fuir',
  'cancérogène', 'cancérogènes', 'cancérigène', 'cancérigènes', 'cancerogene', 'cancerigene',
  'risque élevé', 'risques élevés', 'haut risque',
  'mauvais produit', 'mauvais produits', 'produit dangereux',
  'écologique', 'écologiques', 'ecologique', 'éco-responsable', 'éco-responsables', 'écoresponsable', 'écoresponsables', 'eco-responsable', 'ecoresponsable',
  'bon pour la planète', 'bonne pour la planète', 'respectueux de l\'environnement', 'respectueuse de l\'environnement', 'respectueux de la planète',
  'impact planète', 'impact planete', 'éco-score', 'eco-score', 'ecoscore', 'note environnementale',
  'recommandé par les vétérinaires', 'recommandé par des vétérinaires', 'validé par des vétérinaires', 'validé par les vétérinaires',
  'approuvé par les vétérinaires', 'comité vétérinaire', 'validé par notre comité',
];

// Noms propres ou adresses de sources qui contiennent un mot de la liste sans être une allégation
// (titres exacts de publications scientifiques citées en source, jamais utilisés comme qualificatif d'un produit)
const AUTORISES = ['aspca poison control', 'aspca-poison-control', 'animal poison control', 'animal-poison-control', 'pet poison helpline', 'allium species poisoning in dogs and cats', 'experimental benzoic acid poisoning in the cat', 'aspirin-poisoning-in-cats'];

const RACINES = ['src', 'index.html', 'public'];
const EXTENSIONS = new Set(['.js', '.mjs', '.html', '.css', '.json', '.webmanifest', '.md', '.txt', '.svg']);

const norm = (s) => s.toLowerCase().replace(/[’`]/g, "'");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const motifs = INTERDITS.map((m) => ({ m, re: new RegExp(`(^|[^\\p{L}\\p{N}])${esc(norm(m))}(?=$|[^\\p{L}\\p{N}])`, 'u') }));

function fichiers(chemin) {
  let st;
  try { st = statSync(chemin); } catch { return []; }
  // Étiquettes recopiées des bases ouvertes et rappels officiels : ce ne sont pas des textes de l'appli
  if (/public\/(classements|rappels\.json|greenpattes\.json)/.test(chemin.split('\\').join('/'))) return [];
  if (st.isFile()) return EXTENSIONS.has(extname(chemin)) ? [chemin] : [];
  return readdirSync(chemin).flatMap((f) => fichiers(join(chemin, f)));
}

// Demande de Chloé (21/12/2026) : jamais de point-virgule dans un texte affiché (deux phrases, ou une virgule).
// En français il est précédé d'une espace, ce que le code ne fait jamais. Les commentaires ne sont pas contrôlés.
const LECTURE_INTERNE = /dans \+= ' ; '|filter\(Boolean\)\.join\(' ; '\)/; // composition.js : séparateur interne, remplacé avant l'affichage
export function pointsVirgules(texte) {
  const trouves = [];
  texte.split('\n').forEach((ligne, i) => {
    if (/^\s*(\/\/|\/?\*)/.test(ligne) || LECTURE_INTERNE.test(ligne)) return;
    if (/[ \u00a0\u202f];/.test(ligne.replace(/\s\/\/ .*$/, ''))) trouves.push({ ligne: i + 1 });
  });
  return trouves;
}

export function verifierTexte(texte) {
  const trouves = [];
  texte.split('\n').forEach((ligne, i) => {
    if (/\/\/ lu-etiquette/.test(ligne)) return; // mots reconnus sur les étiquettes, jamais affichés comme texte de l'appli
    let l = norm(ligne);
    for (const a of AUTORISES) l = l.split(a).join(' ');
    for (const { m, re } of motifs) if (re.test(l)) trouves.push({ ligne: i + 1, mot: m });
  });
  return trouves;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let erreurs = 0;
  const liste = RACINES.flatMap(fichiers);
  for (const f of liste) {
    for (const t of verifierTexte(readFileSync(f, 'utf8'))) {
      console.error(`${f}:${t.ligne} — mot interdit : « ${t.mot} »`);
      erreurs++;
    }
    if (/\.(js|html|json|webmanifest)$/.test(f)) for (const t of pointsVirgules(readFileSync(f, 'utf8'))) {
      console.error(`${f}:${t.ligne} — point-virgule dans un texte : faire deux phrases ou mettre une virgule`);
      erreurs++;
    }
  }
  if (erreurs) {
    console.error(`\n${erreurs} occurrence(s) interdite(s). Voir docs/cadre-juridique.md, tableau Vocabulaire.`);
    process.exit(1);
  }
  console.log(`Vocabulaire conforme : ${liste.length} fichiers contrôlés, aucun mot interdit, aucun point-virgule.`);
}
