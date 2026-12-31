// Relecture du 31/12 : une source de nutrition est celle de l'espèce, ou dite empruntée à une autre espèce
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const base = { code: '4000000000001', categories: '', additivesTags: [] };
const notes = (r) => [...(r.notes || []), ...Object.values(r.criteria || r.criteres || {}).flatMap((c) => c?.notes || [])];
function toutesNotes(r) {
  const out = [];
  const voir = (o) => { if (Array.isArray(o)) o.forEach(voir); else if (o && typeof o === 'object') { if (o.titre && 'text' in o) out.push(o); Object.values(o).forEach(voir); } };
  voir(r); return out;
}

test('friandises pour cheval : sucre et premier ingrédient sourcés par le NRC du cheval, pas par un livre sur le lapin', () => {
  const r = analyze({ ...base, categoriesTags: ['en:horse-food'], name: 'Friandises pour cheval à la pomme', ingredientsText: 'Maïs, orge, pomme 5 %, sucre, mélasse' }, null);
  const ns = toutesNotes(r).filter((n) => n.titre === 'Sucre ajouté' || n.titre === 'Pas de fibres longues en premier');
  assert.ok(ns.length >= 1);
  for (const n of ns) { assert.equal(n.source?.key, 'nrc2007', n.titre); assert.doesNotMatch(n.text, /Cette source porte sur/); }
});

test('friandises pour rongeur : la source chien et chat du sucre est dite empruntée', () => {
  const r = analyze({ ...base, categoriesTags: ['en:rodent-food'], name: 'Drops au miel', ingredientsText: 'Céréales, graines, sucre, minéraux' }, null);
  const n = toutesNotes(r).find((x) => x.titre === 'Sucre ajouté');
  assert.ok(n);
  assert.equal(n.source?.key, 'glucides2024');
  assert.match(n.text, /Cette source porte sur le chien et le chat : nous n'en avons pas trouvé pour le rongeur\./);
});

test('friandises pour lapin : source du lapin, sans phrase d\'emprunt', () => {
  const r = analyze({ ...base, categoriesTags: ['en:rabbit-food'], name: 'Kräcker au miel', ingredientsText: 'Céréales, graines, sucre, minéraux' }, null);
  const n = toutesNotes(r).find((x) => x.titre === 'Sucre ajouté');
  assert.ok(n);
  assert.equal(n.source?.key, 'lapinNutrition');
  assert.doesNotMatch(n.text, /Cette source porte sur/);
});

test('chat : le sucre reste sourcé par Kayser et al., sans phrase d\'emprunt', () => {
  const r = analyze({ ...base, categoriesTags: ['en:cat-treats'], name: 'Friandises pour chat', ingredientsText: 'Poulet 40 %, céréales, sucre' }, null);
  const n = toutesNotes(r).find((x) => x.titre === 'Sucre ajouté');
  assert.ok(n);
  assert.equal(n.source?.key, 'glucides2024');
  assert.doesNotMatch(n.text, /Cette source porte sur/);
});

test('vitamines ajoutées dans un aliment pour poisson : pas de source FEDIAF (chien et chat seulement)', () => {
  const r = analyze({ ...base, categoriesTags: ['en:fish-food'], name: 'Flocons pour poissons', ingredientsText: 'Poissons et sous-produits de poissons, céréales, vitamines (vitamine A, vitamine D3), minéraux' }, null);
  const txt = JSON.stringify(r);
  assert.doesNotMatch(txt, /"key":"fediaf"/);
});

test('vitamines ajoutées pour le chien : la FEDIAF reste citée', () => {
  const r = analyze({ ...base, categoriesTags: ['en:dog-food'], name: 'Croquettes pour chien', ingredientsText: 'Poulet 30 %, riz, vitamines (vitamine A, vitamine D3), minéraux' }, null);
  assert.match(JSON.stringify(r), /"key":"fediaf"/);
});
