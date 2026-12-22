// Classements par rayon (menu de greenpattes.com) et rappels officiels ouverts à tous.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MENU, RAYONS, SOUS_RAYONS, trouverRayon, animalDuMenu, dansRayon } from '../src/data/rayons.js';
const rayonParId = (id) => trouverRayon(id)?.sous;
import { CATEGORIES, construireCatalogue } from '../src/data/recherche.js';
import { derniersRappels } from '../src/app/rappels.js';
import { familleDepuis } from '../scripts/catalogue.mjs';
import rules from '../src/scoring/rules.js';

test('menu : mêmes animaux que greenpattes.com, identifiants uniques, classements existants', () => {
  assert.deepEqual(MENU.map((a) => a.libelle), ['Chien', 'Chat', 'Cheval', 'Lapins et rongeurs', 'Oiseaux', 'Poissons', 'Reptiles']);
  assert.equal(new Set(SOUS_RAYONS.map((r) => r.id)).size, SOUS_RAYONS.length);
  assert.ok(MENU.every((a) => a.rayons.length <= 6)); // tout tient sur un écran
  for (const r of SOUS_RAYONS) { assert.ok(rules.species[r.espece]); if (r.cat) assert.ok(CATEGORIES.some((c) => c.id === r.cat), r.cat); }
  // Les anciens liens « ?c=chat-litieres » marchent toujours
  for (const c of CATEGORIES.filter((x) => !/friandises/.test(x.id))) assert.ok(rayonParId(c.id), c.id);
  assert.ok(rayonParId('chat-friandises'));
  assert.equal(animalDuMenu('lapin').id, 'rongeur');
});

test('un produit du catalogue tombe dans son rayon, et dans celui de l’autre animal s’il est fait pour les deux', () => {
  const p = { species: 'chien', family: 'soins', categories: 'Chien, Hygiène et soins, Toilettage, Shampoings et soins du pelage' };
  assert.equal(dansRayon(p, rayonParId('chien-shampoings-et-soins-du-pelage')), true);
  assert.equal(dansRayon(p, rayonParId('chien-hygiene-et-soins')), true);
  assert.equal(dansRayon(p, rayonParId('chien-promenade')), false);
  assert.equal(dansRayon(p, rayonParId('chat-shampoings-et-soins-du-pelage')), false);
  assert.equal(dansRayon(p, rayonParId('chat-shampoings-et-soins-du-pelage'), ['chien', 'chat']), true);
  // Apostrophe droite ou courbe
  assert.equal(dansRayon({ species: 'chien', categories: "Chien, Jouets et mastication, Jouets d'occupation" }, rayonParId('chien-jouets-d-occupation')), true);
});

test('catalogue : les versions d’un même article (couleurs) tiennent sur une seule ligne', () => {
  const p = (gp, name, ingredientsText = 'Nylon') => ({ code: `gp${gp}`, gp, source: 'greenpattes', name, brand: 'X', species: 'chien', family: 'jouets', categories: 'Chien, Promenade, Harnais', ingredientsText });
  const l = construireCatalogue([p(1, 'Harnais baudrier pour chien – Rouge'), p(2, 'Harnais baudrier pour chien – Bleu et gris'), p(3, 'Harnais baudrier pour chien – Vert', 'Cuir'), p(4, 'Sacs – 15 rouleaux')]);
  assert.deepEqual(l.map((x) => [x.name, x.versions]), [['Harnais baudrier pour chien', 2], ['Harnais baudrier pour chien – Vert', undefined], ['Sacs – 15 rouleaux', undefined]]);
  assert.ok(l[0].r.includes('chien-harnais') && l[0].r.includes('chien-promenade'));
});

test('catalogue : gamelle et sac à friandises sont des accessoires, mastication naturelle se mange', () => {
  assert.equal(familleDepuis(['Chien', 'Alimentation', 'Gamelles et accessoires repas'], 'Gamelle inox'), 'jouets');
  assert.equal(familleDepuis(['Chien', 'Promenade', 'Accessoires de promenade', 'Sacs à friandises'], 'Sac'), 'jouets');
  assert.equal(familleDepuis(['Chien', 'Jouets et mastication', 'Mastication naturelle'], 'Oreille de porc'), 'friandises');
});

test('rappels officiels : ouverts à tous, jamais présentés comme un avantage Premium', () => {
  for (const f of ['src/ecrans/rappels.js', 'src/ecrans/premium.js']) assert.doesNotMatch(readFileSync(f, 'utf8'), /Alertes de rappel de produits|font partie de Premium/);
  const cgv = readFileSync('src/ecrans/legal.js', 'utf8');
  assert.doesNotMatch(cgv, /<li>les alertes de rappel/);
  const d = { rappels: { 1: { titre: 'A', lien: 'x', date: '2026-01-01' }, 2: { titre: 'A', lien: 'x', date: '2026-01-01' }, 3: { titre: 'B', lien: 'y', date: '2026-06-01' } } };
  assert.deepEqual(derniersRappels(d).map((r) => r.titre), ['B', 'A']); // une ligne par fiche, la plus récente d'abord
  assert.deepEqual(derniersRappels(null), []);
});

test('« NAC » : à vérifier pour un lapin ou un furet, jamais « ne convient pas »', async () => {
  const { analyze } = await import('../src/scoring/engine.js');
  const p = { source: 'greenpattes', name: 'Mousse lavante sans rinçage rongeurs et NAC', brand: 'X', species: 'rongeur', family: 'soins', ingredientsText: 'Eau, Decyl glucoside, Glycérine, Acide citrique' };
  for (const species of ['lapin', 'furet']) assert.deepEqual(analyze(p, { name: 'Pan', species }).compatibility.map((c) => c.type), ['verif']);
  assert.equal(analyze(p, { name: 'Rex', species: 'chien' }).compatibility[0].type, 'alerte');
  assert.ok(analyze({ ...p, name: 'Brosse chien, chat et rongeur', species: 'chien', family: 'jouets' }, null).alsoSpecies.includes('rongeur'));
});

test('rappels : tous les produits scannés sont suivis, même au-delà des 30 affichés en gratuit', async () => {
  const etat = await import('../src/app/etat.js');
  const { rappelVu, marquerRappelVu } = await import('../src/app/rappels.js');
  for (let i = 0; i < 35; i += 1) etat.ajouterHistorique({ code: `30000000000${10 + i}`, name: `P${i}` });
  assert.equal(etat.historique().length, 30);
  assert.ok(etat.produitsSuivis().some((p) => p.code === '3000000000010'));
  marquerRappelVu('3000000000010', { lien: 'https://a' });
  assert.equal(rappelVu('3000000000010', { lien: 'https://a' }), true);
  assert.equal(rappelVu('3000000000010', { lien: 'https://b' }), false); // nouveau rappel du même produit
  etat.effacerHistorique();
  assert.equal(etat.produitsSuivis().length, 0);
});

test('rayon « Aliments complémentaires » : terme légal, avec l’ancien ou le nouveau titre de la boutique', () => {
  const sous = rayonParId('chien-aliments-complementaires');
  for (const t of ['Compléments alimentaires', 'Aliments complémentaires']) assert.equal(dansRayon({ species: 'chien', categories: `Chien, Alimentation, ${t}` }, sous), true);
  assert.ok(!MENU.some((a) => a.rayons.some((r) => r.sous.some((s) => /^Compléments/.test(s.libelle)))));
});
