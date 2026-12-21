// Audit du catalogue greenpattes.com (public/greenpattes.json) avec le moteur de notation de l'appli :
// combien de produits sont notés, lesquels passent sans note et pourquoi, lesquels ont une note basse ou une alerte.
// Lecture seule, affiché dans le journal du déploiement. Données déjà publiques (pages produits du site).
// Usage : node scripts/audit-catalogue.mjs [--detail]
import { pathToFileURL } from 'node:url';
import { analyze } from '../src/scoring/engine.js';
import { lirePrecedent } from './donnees-publiees.mjs';

const compter = (liste, cle) => {
  const n = {};
  for (const x of liste) { const k = cle(x); n[k] = (n[k] || 0) + 1; }
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
};

/** Résultats de l'audit : totaux, produits par famille, raisons d'absence de note. */
export function auditer(produits) {
  const lignes = produits.map((p) => ({ p, r: analyze(p, null) }));
  const notes = lignes.filter((l) => l.r.status === 'scored');
  const sansNote = lignes.filter((l) => l.r.status === 'insufficient');
  return {
    total: lignes.length,
    notes,
    sansNote,
    nonNotables: lignes.filter((l) => l.r.status === 'medicine'),
    familles: compter(lignes, (l) => `${l.r.family} / ${l.r.species || 'espèce ?'}`)
      .map(([k, n]) => [k, n, notes.filter((l) => `${l.r.family} / ${l.r.species || 'espèce ?'}` === k).length]),
    raisons: compter(sansNote, (l) => l.r.missing.join('+')),
    niveaux: compter(notes, (l) => l.r.level.label),
  };
}

const court = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n)}…` : t; };
const ligne = ({ p, r }) => `gp${p.gp} | ${r.family}/${r.species || '?'} | ${r.score ?? r.missing?.join('+') ?? r.status} | ${p.brand} | ${court(p.name, 90)}`;
const details = ({ p }) => `    [${p.categories}] ${JSON.stringify(p.analysis)} :: ${court(p.ingredientsText, 420)}`;

function principal() {
  const d = lirePrecedent('public/greenpattes.json');
  if (!d?.produits?.length) { console.log('Audit du catalogue : aucun produit à lire.'); return; }
  const a = auditer(d.produits);
  const detail = process.argv.includes('--detail');
  console.log(`Audit du catalogue du ${d.maj} : ${a.notes.length} produits notés sur ${a.total}, ${a.sansNote.length} sans note, ${a.nonNotables.length} non notables (médicaments, antiparasitaires)`);
  console.log('Niveaux :', a.niveaux.map(([k, n]) => `${k} ${n}`).join(', '));
  console.log('Raisons sans note :', a.raisons.map(([k, n]) => `${k} ${n}`).join(', '));
  for (const [k, n, s] of a.familles) console.log(`  ${k} : ${s}/${n} notés`);
  const montrer = (titre, liste) => {
    console.log(`--- ${titre} (${liste.length})`);
    for (const l of liste) {
      console.log(ligne(l));
      if (!detail) continue;
      console.log(details(l));
      for (const x of [...(l.r.alerts || []).filter((y) => y.type !== 'info'), ...(l.r.weaknesses || [])]) console.log(`      - ${court(x.text, 170)}`);
    }
  };
  montrer('Sans note', a.sansNote);
  montrer('Non notables', a.nonNotables);
  montrer('Notes sous 50 ou avec alerte', a.notes.filter((l) => l.r.score < 50 || l.r.alerts.some((x) => x.type !== 'info')));
  if (detail) montrer('Autres notes', a.notes.filter((l) => l.r.score >= 50 && !l.r.alerts.some((x) => x.type !== 'info')));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal();
