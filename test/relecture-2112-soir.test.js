// Relecture indépendante du 21/12/2026 (18 h 47) : allergies, repères d'un animal au mode de vie inconnu, listes incomplètes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { nomEtMarque } from '../src/data/normalize.js';
import { motsPresents } from '../src/data/recherche.js';
import { pointsFiche, curseurHtml } from '../src/ecrans/fiche-points.js';
import rules from '../src/scoring/rules.js';

const aliment = (name, ingredientsText, plus = {}) => ({ code: '1', source: 'opff', name, brand: 'X', categoriesTags: ['en:dog-food'], ingredientsText, analysis: { protein: 27, fat: 14, moisture: 10 }, ...plus });
const chien = (allergies) => ({ id: 'a', name: 'Rex', species: 'chien', ageMonths: 60, allergies });
const allergie = (p, a) => analyze(p, chien([a])).compatibility.filter((l) => l.sujet === 'allergie');

test('allergie au poisson : les poissons cités par leur nom sont reconnus', () => {
  for (const x of ['Maquereau cru (30 %)', 'lotte 10 %', 'Lieu noir (17 %)', 'merlu entier cru', 'limande', 'sprat', 'huile de goberge', 'corégone déshydraté', 'mackerel', 'sébaste']) {
    const l = allergie(aliment('Croquettes pour chien', `${x}, riz, pois`), 'poisson');
    assert.equal(l[0]?.type, 'alerte', x);
    assert.notEqual(analyze(aliment('Croquettes pour chien', `${x}, riz, pois`), chien(['poisson'])).pourAnimal.verdict, 'ok', x);
  }
  assert.equal(allergie(aliment('Croquettes pour chien', 'poulet, riz. À conserver au lieu de vente'), 'poisson').length, 0);
});

test('allergies : froment et épeautre sont du blé, le veau est du bœuf, le saindoux est du porc', () => {
  for (const [a, x] of [['ble', 'farine de froment'], ['ble', 'épeautre biologique'], ['boeuf', 'peau de bovin'], ['boeuf', 'veau'], ['porc', 'saindoux'], ['lait', 'caséine']]) assert.equal(allergie(aliment('Croquettes pour chien', `canard, ${x}, pois`), a)[0]?.type, 'alerte', x);
});

test('allergie au blé : « gluten de maïs » n’est pas un gluten d’origine inconnue', () => {
  assert.equal(allergie(aliment('Croquettes pour chien', 'canard, gluten de maïs, amidon de pois'), 'ble').length, 0);
  assert.equal(allergie(aliment('Croquettes pour chien', 'canard, gluten, pois'), 'ble')[0]?.type, 'verif');
});

test('mode de vie inconnu : même repère prudent dans l’analyse et sous le curseur', () => {
  const p = aliment('Croquettes pour chat', 'poulet, riz, graisse de poulet', { categoriesTags: ['en:cat-food'], analysis: { protein: 27, fat: 14, moisture: 10 } }); // 30 % hors eau
  const chat = (plus) => analyze(p, { id: 'c', name: 'Minou', species: 'chat', ageMonths: 144, ...plus }).pourAnimal.lignes.find((l) => l.titre === rules.texts.animal.nutrition);
  assert.equal(chat({}).etat, 'verif');
  assert.match(chat({}).texte, /33,3 %/);
  assert.equal(chat({ habitatChat: 'interieur' }).etat, 'verif');
  assert.equal(chat({ habitatChat: 'exterieur' }).etat, 'ok');
  assert.equal(chat({ habitatChat: 'exterieur', neutered: true }).etat, 'verif');
});

test('extrait de raisin : jamais « rien à signaler » pour un chien', () => {
  const r = analyze(aliment('Croquettes pour chien', 'riz, poulet, extraits de thé vert et de raisins'), chien([]));
  const l = r.pourAnimal.lignes.filter((x) => (/doit éviter/.test(x.titre) || x.titre === rules.texts.animal.substancesAVerifier));
  assert.ok(l.some((x) => x.etat === 'verif' && x.titre === rules.texts.animal.substancesAVerifier && /raisin/.test(x.texte)));
  assert.ok(!l.some((x) => x.etat === 'ok'));
});

test('savon ou shampoing sans rien qui lave : pas de note ; saponification ou tensioactif : noté', () => {
  const soin = (name, ingredientsText) => analyze({ code: '2', source: 'releve', name, brand: 'X', species: 'chien', family: 'soins', categories: '', ingredientsText, analysis: {} }, chien([]));
  const r = soin('Shampoing solide', 'Beurre d’olive, Huile de coco, Karité, Huile de ricin');
  assert.equal(r.score, null); assert.deepEqual(r.missing, ['lavant']); assert.notEqual(r.pourAnimal.verdict, 'ok');
  assert.ok(soin('Savon pour chien', 'Huile d’olive, Eau, Soude caustique').score);
  assert.ok(soin('Savon pour chien', 'Huile d’olive saponifiée, Eau, Glycérine').score);
  assert.ok(soin('Baume pour chien', 'Beurre de karité, Huile de coco, Cire d’abeille').score);
});

test('soin : un ingrédient inconnu est dit, sans retirer de points', () => {
  const r = analyze({ code: '2', source: 'releve', name: 'Baume pour chien', brand: 'X', species: 'chien', family: 'soins', categories: '', ingredientsText: 'Beurre de karité, Huile de coco, Zorglubium, Cire d’abeille', analysis: {} }, null);
  // 30/12 : quand la note est limitée pour cette raison, il est dit une seule fois, dans les points de vigilance
  const f = pointsFiche(r);
  const lignes = [...f.infos, ...f.vigilances].filter((x) => /ne connaissons pas/.test(x.titre));
  assert.equal(lignes.length, 1);
  assert.match(lignes[0].texte, /Zorglubium/);
});

test('bâtonnets à mâcher et crèmes à lécher : friandises', () => {
  assert.equal(analyze(aliment('Dentalife mini', 'Céréales, glycérol, substances minérales'), null).family, 'friandises');
});

test('litière : fiche technique collée à la matière', () => {
  const l = analyze({ code: '3', source: 'opf', name: 'Litière végétale pour chat', categories: 'Litière', categoriesTags: ['en:pet-litter'], ingredientsText: '88% bois résineuxPouvoir absorbant de la litière : 600% Granulométrie : mini 90%', analysis: {} }, { id: 'c', name: 'Minou', species: 'chat', ageMonths: 40 });
  assert.deepEqual(l.composition.lignes.map((x) => x.nom), ['bois résineux']);
  assert.ok(l.pourAnimal.lignes.some((x) => /12 %/.test(x.texte)));
});

test('chat : aucun ingrédient animal, dit clairement', () => {
  const r = analyze(aliment('Croquettes pour chat', 'gluten de maïs, maïs, protéines de riz, petits pois', { categoriesTags: ['en:cat-food'], analysis: { protein: 33, fat: 14, moisture: 8 } }), null);
  assert.ok(r.weaknesses.some((n) => n.titre === 'Aucun ingrédient animal'));
  const s = analyze(aliment('Croquettes pour chat', 'maïs, poulet, petits pois', { categoriesTags: ['en:cat-food'], analysis: { protein: 33, fat: 14, moisture: 8 } }), null);
  assert.ok(!s.weaknesses.some((n) => n.titre === 'Aucun ingrédient animal'));
});

test('curseur : le chiffre du paquet est rappelé', () => {
  const r = analyze(aliment('Croquettes pour chien', 'poulet, riz, graisse de poulet'), null);
  const p = [...pointsFiche(r).qualites, ...pointsFiche(r).infos].find((x) => /protéines/i.test(x.titre));
  assert.match(curseurHtml(p.curseur, p.titre), /Sur l'étiquette : 27 %/);
});

test('marque en deux mots coupée par la base, marque relevée gardée telle quelle, recherche « shampoing chat »', () => {
  assert.deepEqual(nomEtMarque({ name: 'Royal Canin - Croquettes Cavalier', brand: 'Royal' }), { nom: 'Croquettes Cavalier', marque: 'Royal Canin' });
  assert.equal(nomEtMarque({ source: 'releve', name: 'Ouaf, shampoing', brand: 'La Savonnerie des Flandres' }).marque, 'La Savonnerie des Flandres');
  assert.ok(motsPresents('shampoing chat', 'Shampooing pour chats, mousse'));
});

test('allergies : « jambon de poulet », blé noir et lait de coco ne sont pas du porc, du blé ni du lait', () => {
  for (const [a, x] of [['porc', 'jambon de poulet'], ['ble', 'sarrasin (blé noir)'], ['lait', 'lait de coco'], ['lait', 'beurre de karité']]) assert.equal(allergie(aliment('Croquettes pour chien', `canard, ${x}, pois`), a).filter((l) => l.type === 'alerte').length, 0, x);
  assert.equal(allergie(aliment('Poulet et jambon de poulet', 'poulet, riz'), 'porc').length, 0);
  assert.equal(allergie(aliment('Croquettes pour chien', 'canard, jambon, pois'), 'porc')[0]?.type, 'alerte');
  assert.equal(allergie(aliment('Croquettes pour chien', 'canard, lactose, pois'), 'lait')[0]?.type, 'alerte');
});
