// Relecture indépendante du 30/12/2026 (méthode 2.67-provisoire)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, ingredientsIllisibles } from '../src/scoring/engine.js';
import { pointsFiche } from '../src/ecrans/fiche-points.js';
import { changelog } from '../src/scoring/versions.js';

const aliment = (ingredientsText, extra = {}) => ({ source: 'opff', code: 'r30', name: 'Pâtée', brand: 'X', species: 'chien', family: 'alimentation', ingredientsText, ingredientsLang: 'fr', analysis: { protein: 10, fat: 6, fiber: 0.5, ash: 2, moisture: 78 }, ...extra });
const REX = { name: 'Rex', species: 'chien', ageMonths: 36, allergies: ['boeuf', 'ble'] };
const MINOU = { name: 'Minou', species: 'chat', ageMonths: 48, allergies: ['poulet'] };
const allergie = (r, mot) => r.pourAnimal.lignes.filter((l) => /allergies/i.test(l.titre) && new RegExp(mot).test(l.texte));

test('« porc (viandes 20 %) » et « viande d\'agneau » : pas de viande d\'origine inconnue', () => {
  for (const t of ['agneau 30% (foies 20%, lobes 10%), porc 30% (viandes 20%, rognons 5%), courgette 6%, minéraux.', 'riz (45 %), viande d\'agneau (hydrolysée, 10 %), protéines de riz, huile de tournesol.']) {
    const r = analyze(aliment(t), REX);
    assert.ok(allergie(r, 'bœuf').every((l) => l.etat === 'ok'), JSON.stringify(allergie(r, 'bœuf')));
  }
});

test('foie et « huiles et graisses » sans animal nommé : allergie à vérifier', () => {
  assert.equal(allergie(analyze(aliment('riz, agneau, hydrolysat de foie, minéraux.'), REX), 'bœuf')[0].etat, 'verif');
  assert.equal(allergie(analyze(aliment('lait et produits de laiterie, sous-produits d\'origine végétale, huiles et graisses.', { species: 'chat', family: 'friandises' }), MINOU), 'poulet')[0].etat, 'verif');
  // « foie de volaille » reste à vérifier pour le poulet, mais pas pour le bœuf
  const r = analyze(aliment('viande de poulet 26%, pommes de terre, hydrolysat de foie de volaille 2%, minéraux.'), REX);
  assert.equal(allergie(r, 'bœuf')[0].etat, 'ok');
});

test('buffle et allergie au bœuf : à vérifier, sans parler d\'allergie croisée', () => {
  const [l] = allergie(analyze(aliment('Maquereau cru (30%), buffle déshydraté (18%), petits pois.'), REX), 'buffle');
  assert.equal(l.etat, 'verif');
  assert.match(l.texte, /bovin/);
  assert.doesNotMatch(l.texte, /croisée/);
});

test('deux parenthèses jamais refermées : liste illisible, pas de note', () => {
  const t = 'Saumon (14%) dont tete, Mais, Gluten de blé, Substances cranberry (0,344%, équivalent à 5% de cranber Additifs: Vit A: 37000, Sulfate manganeux (M 3 Constituants analytiques: Protéine: 37,0%';
  assert.equal(ingredientsIllisibles({ ingredientsText: t }), true);
  assert.equal(ingredientsIllisibles({ ingredientsText: 'Poulet (30 %, dont foie 5 %), riz (20 %), minéraux.' }), false);
  assert.equal(analyze(aliment(t, { species: 'chat', analysis: { protein: 37, fat: 13, fiber: 2, ash: 7, moisture: 8 } }), null).score ?? null, null);
});

test('« Conservateurs et antioxygènes : tocophérol, romarin » : pas de « ne dit pas lesquels »', () => {
  const r = analyze(aliment('Poulet (40 %), riz, minéraux. Conservateurs et antioxygènes : extrait naturel de tocophérol, extrait de romarin.'), null);
  assert.ok(!r.composition.additifs.some((a) => a.id === 'conservateurs' || a.id === 'antioxydants'), r.composition.additifs.map((a) => a.id).join());
});

test('soin : ingrédients inconnus dits une seule fois quand la note est limitée', () => {
  const r = analyze({ code: 's30', source: 'releve', name: 'Mousse pour chat', brand: 'X', species: 'chat', family: 'soins', categories: '', ingredientsText: 'Aqua, Zorglubium, Blablaïne, Glycerin', analysis: {} }, null);
  const f = pointsFiche(r);
  assert.ok([...f.infos, ...f.vigilances].filter((x) => /ne connaissons pas/.test(x.titre)).length <= 1);
});

test('la méthode 2.67 a son entrée dans l\'historique', async () => {
  const { default: rules } = await import('../src/scoring/rules.js');
  assert.ok(changelog.some((c) => c.version === '2.67-provisoire'));
});

test('code-barres fait seulement de zéros : refusé', async () => {
  const { isValidBarcode } = await import('../src/data/normalize.js');
  assert.equal(isValidBarcode('0000000000000'), false);
  assert.equal(isValidBarcode('3760260843812'), true);
});

test('« inuline (prébiotique) » : la fonction annoncée par la marque n\'est pas reprise', () => {
  const r = analyze(aliment('agneau 30%, courgette 6%, minéraux, inuline (prébiotique), huile de lin 0,2%.'), null);
  const l = r.composition.lignes.find((x) => /inuline/i.test(x.nom));
  assert.ok(l && !/prébiotique/i.test(l.detail || ''), JSON.stringify(l));
});

test('« Il manque » ne cite que ce qui manque vraiment', async () => {
  const { texteACompleter } = await import('../src/data/completer.js');
  const { default: rules } = await import('../src/scoring/rules.js');
  assert.equal(texteACompleter('alimentation', rules, ['analysis']), 'photos de l\'étiquette et les constituants analytiques');
});

test('badges de l\'historique : « Attention » de l\'analyse pour l\'animal compte aussi', async () => {
  const { badgesDe } = await import('../src/app/compat-liste.js');
  assert.deepEqual(badgesDe({ compatibility: [], pourAnimal: { verdict: 'attention', lignes: [] } }), { attention: true, verif: false });
  assert.deepEqual(badgesDe({ compatibility: [], pourAnimal: { verdict: 'partiel', lignes: [{ titre: 'Ses allergies', etat: 'inconnu' }] } }), { attention: false, verif: true });
  assert.deepEqual(badgesDe({ compatibility: [], pourAnimal: { verdict: 'ok', lignes: [] } }), { attention: false, verif: false });
});
