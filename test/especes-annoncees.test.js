// Constats de l'audit du catalogue (21/12) : produits « chien et chat », compositions non détaillées, accessoires, lots.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { familleDepuis, revoir } from '../scripts/catalogue.mjs';

const chat = { name: 'Minou', species: 'chat' };
const chien = { name: 'Rex', species: 'chien' };
const soin = (name, ingredientsText) => ({ source: 'opff', brand: 'X', categoriesTags: [], name, family: 'soins', ingredientsText });
const alerte = (r) => r.compatibility.filter((c) => c.type === 'alerte').map((c) => c.text).join(' ');

test('« chien et chat » : une substance signalée pour le chat compte et alerte, quel que soit le profil', () => {
  const p = soin('Shampooing pour chien et chat', "Eau, Huile essentielle d'eucalyptus, Glycérine, Miel");
  const r = analyze(p, null);
  assert.ok(r.score <= rules.caps.toxic);
  const t = r.alerts.find((a) => a.type === 'toxique');
  assert.match(t.text, /huile essentielle d'eucalyptus/);
  assert.match(t.text, /chat/);
  assert.ok(t.source.url);
  assert.match(alerte(analyze(p, chat)), /Pour Minou : contient/);
  assert.equal(analyze(p, chat).score, r.score); // le score ne dépend jamais du profil
  // Même produit annoncé pour le chien seul : pas de plafond
  assert.ok(analyze(soin('Shampooing pour chien', p.ingredientsText), null).score > rules.caps.toxic);
});

test('substance signalée pour les deux espèces : une seule alerte qui les nomme', () => {
  const r = analyze(soin('Lotion pour chien et chat', 'Eau, Huile essentielle de tea tree, Glycérine'), chien);
  const t = r.alerts.filter((a) => a.type === 'toxique');
  assert.equal(t.length, 1);
  assert.match(t[0].text, /le chien et le chat/);
  assert.match(alerte(r), /Rex/); // jamais « Aucune incompatibilité » à côté d'une alerte
});

test('soins : une composition non détaillée n’est pas « complète »', () => {
  const c = (txt) => analyze(soin('Shampooing pour chien', txt), null).criteria.find((x) => x.id === 'transparence');
  const vague = c("Base lavante douce, Glycérine, Extrait de lavande");
  assert.equal(vague.points, rules.care.partialList);
  assert.match(vague.notes[0].text, /base lavante douce/);
  assert.ok(vague.notes[0].source);
  assert.equal(c('Eau, Decyl glucoside, Glycérine, Acide citrique').points, rules.care.fullList);
});

test('accessoires : pas de note, couture jamais signalée, fil libre signalé, simili cuir non lu comme du cuir', () => {
  const a = (txt) => analyze({ source: 'opff', brand: 'X', name: 'Collier pour chien', species: 'chien', family: 'jouets', ingredientsText: txt }, null);
  const moins = (r) => r.constats.filter((n) => n.type === 'moins').length;
  assert.equal(a('Cuir pleine fleur, Rivets / fil de couture').score, null);
  assert.equal(moins(a('Cuir pleine fleur, Bouclerie en acier, Rivets / fil de couture')), 0);
  assert.equal(moins(a('Coton, Plumes, Fil')), 1);
  assert.match(a('Simili cuir, Bouclerie et rivets en métal').constats[0].text, /trop généraux/);
  assert.match(a('Simili cuir, Doublure en coton').constats[0].text, /coton/);
});

test('lot de plusieurs produits : pas de note ; « kitten » n’est pas un kit', () => {
  const r = analyze(soin('Kit pelage pour chien', 'Huile de saumon 200 ml, Complément 200 ml, Brosse en hêtre'), null);
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('lot'));
  assert.equal(analyze(soin('Kitten shampoo for cats', 'Eau, Glycérine, Miel'), null).status, 'scored');
});

test('insectifuge : jamais noté', () => {
  assert.equal(analyze({ source: 'greenpattes', name: 'Pipettes insectifuges rongeurs et NAC', species: 'rongeur', family: 'soins', ingredientsText: 'Eau, Géraniol 8 %, Margousier' }, null).status, 'medicine');
});

test('catalogue : famille lue dans le nom quand le rayon ne dit que l’espèce ; bac à litière = accessoire', () => {
  assert.equal(familleDepuis(['Cheval'], 'Shampoing doux cheval et poney'), 'soins');
  assert.equal(familleDepuis(['Cheval'], 'Huile sabots cheval au laurier'), 'soins');
  assert.equal(familleDepuis(['Oiseaux'], 'Spray O’Calme oiseaux'), 'soins');
  assert.equal(familleDepuis(['Rongeurs'], 'Tunnel en bois'), 'jouets');
  assert.equal(familleDepuis(['Chat', 'Habitat', 'Bac à litière'], 'Pelle à litière'), 'jouets');
  assert.equal(familleDepuis(['Chat', 'Hygiène et soins', 'Litières'], 'Litière végétale granulés de bois'), 'litieres');
  const r = revoir([{ gp: 1, categories: 'Oiseaux', name: 'Lotion anti-picage poules', family: 'jouets' }, { gp: 1, categories: 'Oiseaux', name: 'Lotion anti-picage poules', family: 'jouets' }, { gp: 2, categories: 'Chien, Jouets d&#039;occupation', name: 'Balle', family: 'jouets' }]);
  assert.equal(r.length, 2);
  assert.equal(r[0].family, 'soins');
  assert.equal(r[1].categories, "Chien, Jouets d'occupation");
});
