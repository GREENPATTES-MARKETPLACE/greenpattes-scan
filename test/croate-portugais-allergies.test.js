// Séance du 29/12/2026 (soir), méthode 2.65-provisoire :
// - allergies : une catégorie d'étiquetage écrite dans une autre langue est vérifiée comme en français ;
// - sucres : tous les mots de l'entrée « Sucre » du glossaire comptent comme du sucre ajouté ;
// - mots croates, portugais et bulgares courants reconnus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const produit = (ingredientsText, extra = {}) => ({ source: 'opff', code: 'x1', name: 'Dog treat', brand: 'X', species: 'chien', family: 'friandises', ingredientsText, ingredientsLang: 'hr', analysis: {}, ...extra });
const ROX = { name: 'Rox', species: 'chien', ageMonths: 48, allergies: ['poulet', 'boeuf'] };
const allergies = (r) => r.pourAnimal.lignes.filter((l) => l.titre === 'Ses allergies');

test('catégorie croate : allergie « à vérifier », comme la même catégorie en français', () => {
  for (const [texte, langue] of [
    ['meso i proizvodi životinjskog porijekla (Janjetina 4%), derivati biljnog porijekla.', 'hr'],
    ['Nusproizvodi biljnog podrijetla, žitarice, meso i mesne prerađevine, minerali.', 'hr'],
    ['Viandes et sous-produits animaux (agneau 4 %), sous-produits d\'origine végétale.', 'fr'],
  ]) {
    const lignes = allergies(analyze(produit(texte, { ingredientsLang: langue }), ROX));
    assert.equal(lignes.length, 2, texte);
    for (const l of lignes) {
      assert.equal(l.etat, 'verif', `${texte} : ${l.texte}`);
      assert.match(l.texte, /viandes et sous-produits animaux/);
    }
  }
});

test('catégorie croate : jamais « Pas trouvé : du poulet »', () => {
  const r = analyze(produit('meso i proizvodi životinjskog porijekla (Janjetina 4%), derivati biljnog porijekla.'), ROX);
  assert.ok(!allergies(r).some((l) => l.etat === 'ok'), JSON.stringify(allergies(r)));
});

test('viande nommée en croate : l\'allergie au poulet est détectée', () => {
  const r = analyze(produit('Riža, piletina, glukozni sirup, kolagen.'), ROX);
  assert.ok(allergies(r).some((l) => l.etat === 'attention' && /poulet/.test(l.texte)));
});

test('« glukozni sirup » compte comme du sucre ajouté', () => {
  assert.ok(rules.addedSugars.includes('sirup'));
  const r = analyze(produit('Riža, losos, glukozni sirup, lososovo ulje, kolagen, prirodne arome.'), null);
  assert.equal(r.status, 'scored');
  const sucre = r.criteria.find((c) => c.id === 'sucresSel');
  assert.ok(sucre.points < sucre.max, `points sucre : ${sucre.points}/${sucre.max}`);
  assert.ok(!JSON.stringify(sucre).includes('Pas de sucre ajouté'));
});

test('mots croates, portugais et bulgares reconnus, avec le bon sens', () => {
  const attendu = {
    'Piletina': 'viande', 'pileće meso': 'viande', 'Dehidrirana janjetina': 'proteine-animale-seche', 'riža': 'cereale', 'krumpir': 'pomme-terre', 'grašak': 'legumineuse',
    'mrkva': 'legume', 'jetra': 'abats', 'želudac': 'abats', 'losos': 'poisson', 'pileća mast': 'graisse-animale', 'pivski kvasac': 'levure', 'kolagen': 'collagene',
    'goveđa juha': 'bouillon', 'ljuske jaja': 'coquille-oeuf', 'triticale': 'cereale',
    'miúdo de ave': 'abats', 'milheto': 'cereale', 'óleo de soja': 'huile-vegetale', 'grão de linhaça': 'lin', 'feijão': 'legumineuse', 'banha refinada': 'graisse-animale',
    'frutoligossacarídeos': 'fos', 'sulfato de glicosamina': 'glucosamine',
  };
  const r = analyze(produit(Object.keys(attendu).join(', ')), null);
  const lignes = r.composition.lignes;
  for (const [mot, id] of Object.entries(attendu)) {
    const l = lignes.find((x) => x.texte.toLowerCase() === mot.toLowerCase() || x.nom.toLowerCase() === mot.toLowerCase());
    assert.ok(l, `ligne absente : ${mot}`);
    assert.equal(l.id, id, mot);
  }
  const cats = analyze(produit('месо и животински продукти, зърнени култури, минерали, различни захари', { ingredientsLang: 'bg' }), null).composition.lignes;
  assert.deepEqual(cats.map((l) => l.id), ['cat-viandes', 'cat-cereales', 'cat-mineraux', 'cat-sucres']);
  const pt = analyze(produit('frango, vitaminas, minerais, fats and oils', { ingredientsLang: 'pt' }), null).composition.lignes;
  assert.deepEqual(pt.map((l) => l.id), ['viande', 'cat-vitamines', 'cat-mineraux', 'cat-gras']);
});

test('« grasa » (espagnol) reste une graisse, pas des petits pois', () => {
  const l = analyze(produit('grasa de pollo, pollo'), null).composition.lignes[0];
  assert.equal(l.id, 'graisse-animale');
});

test('« meso » seul n\'est pas lu comme une viande nommée (abréviation de catégorie)', () => {
  const r = analyze(produit('Meso i prer. živ. podrijetla (18% piletine).'), null);
  assert.notEqual(r.composition.lignes[0].id, 'viande');
});

test('la méthode 2.65 a son entrée dans l\'historique', () => {
  assert.ok(changelog.some((c) => c.version === '2.65-provisoire'));
});

test('allergènes : formes croates déclinées et mots portugais', () => {
  const cas = [
    ['Dehidrirana janjetina (40 %), riža, pileća mast, pivski kvasac.', 'poulet'],
    ['Žitarice, mesne prerađevine (2% govedine), riblje ulje.', 'boeuf'],
    ['Žitarice, mesne prerađevine (2% govedine), riblje ulje.', 'poisson'],
    ['Arroz, farinha de vísceras de aves, óleo de peixe.', 'poisson'],
    ['Milho, carne bovina, farelo de soja.', 'boeuf'],
  ];
  for (const [texte, allergie] of cas) {
    const r = analyze(produit(texte), { name: 'Rox', species: 'chien', ageMonths: 48, allergies: [allergie] });
    assert.ok(allergies(r).some((l) => l.etat === 'attention'), `${allergie} dans « ${texte} » : ${JSON.stringify(allergies(r))}`);
  }
});
