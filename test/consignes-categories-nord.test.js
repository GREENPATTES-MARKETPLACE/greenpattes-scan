// Consignes d'emballage et catégories d'étiquetage du nord et de l'est de l'Europe : 26/12/2026 après-midi, méthode 2.40.
// Relevé sur 2 400 fiches réelles (Open Pet Food Facts, 11 pays) : « Trocken lagern », « feed up to 2 chews per week »,
// « Alimento completo per gatti adulti », « car ils réduisent la formation du tartre » étaient lus comme des ingrédients,
// et « Kjøtt og animalske biprodukter », « mięso i produkty pochodzenia zwierzęcego », « Korn » restaient inconnus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const lignes = (texte, family = 'alimentation') => analyze({ source: 'opff', name: 'Pâtée', brand: 'X', species: 'chat', family, ingredientsText: texte, analysis: { protein: 10, fat: 5, moisture: 80 } }, null).composition.lignes;
const ids = (texte) => lignes(texte).map((l) => l.id);

test('Consignes de conservation et de service : jamais des ingrédients (allemand, anglais, italien, espagnol)', () => {
  for (const c of ['Trocken lagern und vor Wärme schützen', 'Bitte kühl und trocken lagern', 'Stets ausreichend Trinkwasser bereitstellen', 'Als Belohnung zwischen den üblichen Mahlzeiten',
    'feed up to 2 chews per week', 'use each sachet within 7 days of opening', 'keep bags away from babies', 'Wash hands and clean tools', 'Not to be used as a replacement for their normal diet',
    'Servire a temperatura ambiente', 'Lasciare sempre a disposizione acqua pulita', 'Puedes darlo troceado', 'Ein Extranapf mit frischem Trinkwasser sollte immer bereitstehen', 'Mindesthaltbarkeitsdatum', 'Bezugsnummer der Partie', 'Siehe Vorderseite', 'Best before see base', 'Sobrepeso Costillas no prominentes']) {
    assert.deepEqual(ids(`poulet, riz, ${c}`), ['viande', 'cereale'], c);
  }
});

test('Type d\'aliment recopié dans la liste : pas un ingrédient', () => {
  for (const c of ['complementary pet food for adult dogs', 'Alimento completo per gatti adulti', 'Ergänzungsfuttermittel für Katzen', 'eine ausgewogene Vollnahrung']) {
    assert.deepEqual(ids(`poulet, riz, ${c}`), ['viande', 'cereale'], c);
  }
});

test('Effet annoncé par la marque : jamais repris (règlement (CE) n° 767/2009, art. 13)', () => {
  for (const c of ['car ils réduisent la formation du tartre et de la plaque', 'Has nothing in it that would cause a allergic reaction', 'glossy coat']) {
    const l = lignes(`poulet, riz, ${c}`);
    assert.deepEqual(l.map((x) => x.id), ['viande', 'cereale'], c);
    assert.ok(!l.some((x) => /tartre|allergic|glossy/i.test(x.nom)), c);
  }
});

test('Un vrai ingrédient proche de ces mots reste lu', () => {
  assert.deepEqual(ids('poulet, eau, riz'), ['viande', 'eau', 'cereale']);
  assert.equal(lignes('Huhn, Trinkwasser, Reis')[1].reconnu, true, 'Trinkwasser (eau) reste un ingrédient');
  assert.equal(lignes('chicken, fresh water, rice').length, 3, 'fresh water reste dans la liste');
});

test('Catégories d\'étiquetage en norvégien, polonais, portugais et croate : la famille légale (nom vague)', () => {
  const cas = {
    'Kjøtt og animalske biprodukter': 'cat-viandes', 'mięso i produkty pochodzenia zwierzęcego': 'cat-viandes', 'meso i prerađevine životinjskog podrijetla': 'cat-viandes',
    'vegetabilske biprodukter': 'cat-sousveg', 'produkty pochodzenia roślinnego': 'cat-sousveg', 'subprodutos de origem vegetal': 'cat-sousveg',
    'fisk og fiskeprodukter': 'cat-poissons', 'oleje i tłuszcze': 'cat-gras', 'oljer & fett': 'cat-gras',
    'zboża': 'cat-cereales', 'Korn': 'cat-cereales', 'cereais': 'cat-cereales', 'mineraler': 'cat-mineraux', 'substancias minerais': 'cat-mineraux',
  };
  for (const [t, id] of Object.entries(cas)) {
    const l = lignes(`${t}, riz`)[0];
    assert.ok(l.reconnu, t);
    assert.equal(l.id, id, `${t} → ${l.id}`);
    assert.ok(l.categorie, `${t} : famille légale, donc nom vague`);
  }
});

test('« Korn » n\'est traduit que lorsqu\'il forme toute la ligne', () => {
  assert.equal(rules.displayFrMotSeul.korn, 'céréales');
  assert.equal(rules.displayFrMotSeul.zucker, 'sucres');
  assert.notEqual(lignes('Kornblume, riz')[0].id, 'cat-cereales');
});

test('Pedigree Tasty Minis et « przysmaki » : des friandises, pas un aliment complet', () => {
  const r = analyze({ source: 'opff', name: 'Tasty minis', brand: 'Pedigree', categoriesTags: ['en:dog-food'], categories: 'Karma dla psów', ingredientsText: 'zboża, mięso i produkty pochodzenia zwierzęcego, cukry', analysis: { protein: 15, fat: 4 } }, null);
  assert.equal(r.family, 'friandises');
  const r2 = analyze({ source: 'opff', name: 'Przysmaki dla psa', brand: 'X', categoriesTags: ['en:dog-food'], ingredientsText: 'mięso i produkty pochodzenia zwierzęcego, zboża', analysis: {} }, null);
  assert.equal(r2.family, 'friandises');
});

test('Sucres écrits en polonais, norvégien, portugais ou croate : jamais « Pas de sucre ajouté »', () => {
  for (const t of ['cukry', 'sukker', 'açúcares', 'šećer']) {
    const r = analyze({ source: 'opff', name: 'Przysmaki', brand: 'X', species: 'chien', family: 'friandises', ingredientsText: `mięso i produkty pochodzenia zwierzęcego, zboża, ${t}`, analysis: {} }, null);
    assert.ok(!r.strengths?.some?.((s) => /sucre/i.test(s.text || s.titre || '')), t);
    const sucre = (r.criteria || []).find((c) => /sucre/i.test(c.label));
    if (t === 'šećer' && r.status !== 'scored') continue; // liste croate encore trop peu comprise : pas de note du tout
    assert.ok(sucre && sucre.points < sucre.max, `${t} : ${JSON.stringify(sucre)}`);
  }
});
