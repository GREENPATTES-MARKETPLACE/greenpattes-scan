// Huiles essentielles écrites avec leur nom latin (liste INCI) ou dans une autre langue (25/12/2026, méthode 2.30).
// Formes relevées sur de vraies fiches d'Open Products Facts (« Eucalyptus Globulus (Blue Gum) Leaf Oil », « Citrus Aurantium Peel Oil »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const mimi = { name: 'Mimi', species: 'chat', ageMonths: 48, allergies: [] };
const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const soin = (ingredientsText, profil = mimi) => analyze({ code: '1', name: profil === mimi ? 'Shampooing pour chat' : 'Shampooing pour chien', brand: 'X', categoriesTags: ['en:pet-shampoos'], ingredientsText }, profil);
const alertes = (r) => (r.alerts || []).map((a) => a.text || a).join(' ');

test('Nom latin d\'une huile de la liste du PDSA : alerte pour le chat et note limitée à 49', () => {
  const cas = {
    'Eucalyptus Globulus Leaf Oil': 'eucalyptus',
    'Eucalyptus Globulus (Blue Gum) Leaf Oil': 'eucalyptus',
    'Eucalyptus Globulus Leaf/Twig Oil': 'eucalyptus',
    'Citrus Limon (Lemon) Peel Oil': 'citron',
    'Citrus Aurantium Peel Oil': 'orange',
    'Cinnamomum Zeylanicum Bark Oil': 'cannelle',
    'Cananga Odorata Flower Oil': 'ylang',
    'Lavender Oil': 'lavande',
  };
  for (const [inci, plante] of Object.entries(cas)) {
    const r = soin(`Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, ${inci}, Citric Acid, Sodium Benzoate`);
    assert.match(alertes(r), new RegExp(`huile essentielle d.{1,3}${plante}.*PDSA`), inci);
    assert.ok(r.score <= 49, `${inci} : ${r.score}`);
  }
});

test('Huile essentielle en latin : rangée comme huile essentielle, et non comme huile grasse', () => {
  const r = soin('Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, Eucalyptus Globulus (Eucalyptus) Leaf Oil, Citric Acid, Sodium Benzoate', rex);
  assert.match(JSON.stringify(r), /"fonction":"Huile essentielle","texte":"Eucalyptus Globulus/);
  assert.match(JSON.stringify(r.weaknesses), /Huile essentielle/);
});

test('Huile grasse ou extrait de la même plante : pas d\'alerte', () => {
  for (const t of ['Citrus Paradisi Seed Oil', 'Citrus Limon Fruit Extract', 'Eucalyptus Globulus Leaf Extract']) {
    assert.doesNotMatch(alertes(soin(`Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, ${t}, Citric Acid`)), /huile essentielle/, t);
  }
});

test('« Huile essentielle » en allemand, italien, espagnol, néerlandais : signalée pour le chat', () => {
  for (const t of ['ätherisches Öl (Lavendel)', 'olio essenziale di eucalipto', 'aceite esencial de lavanda', 'etherische olie']) {
    const r = soin(`Wasser, Glycerin, Coco-Glucoside, ${t}`);
    assert.match(JSON.stringify(r), /La plupart sont toxiques pour le chat/, t);
  }
});

test('« Mandarin Orange Peel Oil » : huile essentielle de mandarine, pas d\'orange', () => {
  const r = soin('Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, Citrus Reticulata (Mandarin Orange) Peel Oil, Mandarin Orange Peel Oil, Citric Acid');
  assert.match(alertes(r), /huile essentielle de mandarine/);
  assert.doesNotMatch(alertes(r), /orange/);
});

test('Deux huiles de la liste du PDSA : une phrase au pluriel, pas de « une autre huile essentielle » en trop', () => {
  for (const t of ['Eucalyptus Globulus (Blue Gum) Leaf Oil, Citrus Limon (Lemon) Peel Oil', 'huile essentielle de lavande, huile essentielle de citron']) {
    const r = soin(`Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, ${t}, Citric Acid, Sodium Benzoate`);
    assert.match(alertes(r), /Contient des huiles essentielles d.{1,3}[a-z]+ et d.{1,3}[a-z]+, signalées comme toxiques pour le chat/, t);
    assert.match(alertes(r), /citron/, t);
    const animal = JSON.stringify(r.compatibility);
    assert.match(animal, /contient des huiles essentielles/, t);
    assert.doesNotMatch(animal, /une autre huile essentielle/, t);
  }
});

test('Une huile de la liste du PDSA et une autre huile essentielle : la seconde reste signalée', () => {
  const r = soin('Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, Lavandula Angustifolia Oil, Rosmarinus Officinalis Leaf Oil, Citric Acid');
  assert.match(alertes(r), /Contient de l.huile essentielle de lavande, signalée/);
  assert.match(JSON.stringify(r.compatibility), /une autre huile essentielle/);
});

test('Fiche : pas de carte « Autres huiles essentielles » quand toutes les huiles sont déjà nommées', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const titresDe = (t) => pointsFiche(soin(`Aqua, Sodium Laureth Sulfate, Coco-Glucoside, Glycerin, ${t}, Citric Acid`)).vigilances.map((v) => v.titre);
  assert.ok(!titresDe('Eucalyptus Globulus Leaf Oil, Citrus Limon Peel Oil').includes('Autres huiles essentielles'));
  assert.ok(titresDe('Lavandula Angustifolia Oil, Rosmarinus Officinalis Leaf Oil').includes('Autres huiles essentielles'));
});
