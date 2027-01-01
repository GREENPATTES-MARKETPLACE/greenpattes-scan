// Couverture du 01/01/2027 (après-midi) : mots de préparation écrits seuls après une virgule, explications fausses
// corrigées (coquilles d'œufs, pépins de raisin, caroube, gomme de caroube), et mots étrangers relevés sur des fiches
// Open Pet Food Facts chien et chat hors de France (Belcando, Leonardo, Dehner, Mjamjam, Orijen, Zignature).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { splitIngredients } from '../src/scoring/texte.js';

const fiche = (species, ingredientsText, profil = null) =>
  analyze({ source: 'opff', name: 'Produit', brand: 'X', species, family: 'alimentation', ingredientsText }, profil);
const lignes = (r) => r.composition?.lignes || [];
const ligne = (r, debut) => lignes(r).find((l) => l.nom.toLowerCase().startsWith(debut.toLowerCase()));
const inconnus = (r) => lignes(r).filter((l) => !l.reconnu).map((l) => l.nom);
const allergie = (r) => (r.pourAnimal?.lignes || []).find((l) => /allerg/i.test(l.titre || ''));

test('un mot de préparation seul reste avec son ingrédient et son pourcentage (Belcando)', () => {
  const r = fiche('chien', 'Viande fraîche de volaille (30%); maïs; protéine de volaille, pauvre en cendres, séchée (15%); riz; gélatine, hydrolysée (2,5%); pulpe de betterave séchée, dessucrée; foie de volaille, hydrolysé; herbes, séchées (total: 0,2%; feuilles d\'ortie, camomille)');
  assert.deepEqual(inconnus(r), []);
  const proteine = ligne(r, 'protéine de volaille');
  assert.equal(proteine.percent, 15);
  assert.equal(proteine.groupe, 'animal');
  // « hydrolysée » n'est plus une ligne à part comptée comme ingrédient animal
  assert.ok(!lignes(r).some((l) => /^hydrolys/i.test(l.nom)));
  assert.equal(ligne(r, 'gélatine').percent, 2.5);
  assert.ok(!lignes(r).some((l) => /^(séchées?|dessucrée)$/i.test(l.nom)));
});

test('découpage : seuls les morceaux faits de mots de préparation sont rattachés', () => {
  const t = (s) => splitIngredients(s).map((x) => x.text);
  assert.deepEqual(t('poulet, séché, riz'), ['poulet, séché', 'riz']);
  assert.deepEqual(t('Lachsprotein, getrocknet (8%), Reis'), ['Lachsprotein, getrocknet (8%)', 'Reis']);
  assert.deepEqual(t('chicken, dried, rice'), ['chicken, dried', 'rice']);
  // Un vrai ingrédient après une virgule reste un ingrédient
  assert.deepEqual(t('poulet, œufs séchés, riz'), ['poulet', 'œufs séchés', 'riz']);
  assert.deepEqual(t('poulet, pommes de terre cuites'), ['poulet', 'pommes de terre cuites']);
  // Premier morceau : rien avant, il reste tel quel
  assert.deepEqual(t('séché, poulet'), ['séché', 'poulet']);
});

test('coquilles d\'œufs : du calcium, pas de l\'œuf « qui apporte des protéines »', () => {
  for (const mot of ['coquilles d\'oeufs séchées', 'getrocknete Eierschalen', 'eggshell', 'ljuske jaja']) {
    const l = lignes(fiche('chat', `poulet 60 %, ${mot}`))[1];
    assert.equal(l.id, 'coquille-oeuf', mot);
    assert.equal(l.groupe, 'mineral', mot);
    assert.match(l.role, /calcium/, mot);
  }
  // Un œuf reste un œuf
  assert.equal(lignes(fiche('chat', 'poulet 60 %, oeufs entiers'))[1].id, 'oeuf');
});

test('allergie à l\'œuf : les coquilles sont lues en français, en allemand et en anglais', () => {
  for (const t of ['agneau 60 %, riz, coquilles d\'oeufs', 'Lamm 60 %, Reis, getrocknete Eierschalen', 'lamb 60 %, rice, eggshell']) {
    assert.equal(allergie(fiche('chien', t, { species: 'chien', allergies: ['oeuf'] }))?.etat, 'attention', t);
  }
  assert.equal(allergie(fiche('chien', 'Lamm 60 %, Reis', { species: 'chien', allergies: ['oeuf'] }))?.etat, 'ok');
});

test('pépins de raisin : pas le fruit, et toujours pas d\'alerte raisin pour le chien', () => {
  for (const mot of ['expeller de pépins de raisin', 'Traubenkernexpeller', 'grape seed extract']) {
    const r = fiche('chien', `poulet 60 %, riz, ${mot}`);
    const l = lignes(r)[2];
    assert.equal(l.id, 'pepins-raisin', mot);
    assert.doesNotMatch(l.quoi, /fruit frais/, mot);
    assert.ok(!r.alerts.some((a) => /raisin/i.test(a.text || '')), mot);
  }
  // Le fruit reste signalé
  assert.ok(fiche('chien', 'poulet 60 %, riz, raisins secs').alerts.some((a) => /raisin/i.test(a.text || '')));
});

test('caroube : la gousse d\'un arbre, et sa gomme (E410) reste un additif de texture', () => {
  for (const mot of ['caroube concassée', 'Johannisbrotschrot getrocknet', 'carob']) {
    assert.equal(lignes(fiche('chien', `poulet 60 %, riz, ${mot}`))[2].id, 'caroube', mot);
  }
  for (const mot of ['gomme de caroube', 'farine de graines de caroube', 'locust bean gum', 'Johannisbrotkernmehl']) {
    const r = fiche('chien', `poulet 60 %, riz, ${mot}`);
    assert.equal(lignes(r).length, 2, mot);
    assert.ok(r.composition.additifs.some((a) => a.id === 'gommes'), mot);
  }
  // « locust » seul reste un insecte (criquet)
  assert.equal(lignes(fiche('reptile', 'locusts'))[0].id, 'insectes');
});

test('mots allemands, anglais, italiens et espagnols reconnus dans des entrées existantes', () => {
  const attendu = {
    Bohnenmehl: 'legumineuse', Muskelmagen: 'abats', Seealgenmehl: 'algues', algae: 'algues', Insekten: 'insectes',
    Flussbarsch: 'poisson', catfish: 'poisson', 'raw whole hake': 'poisson', merlu: 'poisson', 'pflanzliche Fasern': 'fibre-vegetale',
    Dicalciumphosphat: 'phosphate-calcium', 'fresh turnip greens': 'legume', 'whole saskatoon berries': 'fruit',
    'cloruro di sodio': 'sel', 'cloruro sódico': 'sel', 'cloruro potásico': 'chlorure-potassium', 'fosfato monosodico': 'phosphates-sodium',
    'solfato di calcio diidrato': 'mineral', farro: 'cereale', 'bucce e semi di psillio': 'psyllium', 'harina de mandioca': 'amidon',
  };
  for (const [mot, id] of Object.entries(attendu)) assert.equal(lignes(fiche('chien', `poulet 60 %, ${mot}`))[1]?.id, id, mot);
  assert.equal(lignes(fiche('chien', 'poulet 60 %, semi'))[1].id, 'cat-graines');
  assert.equal(lignes(fiche('chien', 'chicken 60 %, whole grain'))[1].id, 'cat-cereales');
  assert.ok(fiche('chien', 'pollo 60 %, fruttoligosaccaridi').composition.lignes.every((l) => l.reconnu));
  // Le farro est un blé pour les allergies (règlement (UE) n° 1169/2011)
  assert.equal(allergie(fiche('chien', 'agneau 60 %, farro', { species: 'chien', allergies: ['ble'] }))?.etat, 'attention');
});
