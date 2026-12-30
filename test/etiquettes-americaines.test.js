// Séance du 27/12, 6 h 49 : étiquettes d'Amérique du Nord (relevé de 1 048 fiches des États-Unis, du Canada, des Pays-Bas,
// de Suède, de Tchéquie, de Hongrie, de Roumanie, du Danemark et de Finlande, Open Pet Food Facts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireComposition } from '../src/scoring/composition.js';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const lire = (texte, famille = 'alimentation', espece = 'chien') => lireComposition({ ingredientsText: texte, name: 'x' }, famille, espece, rules);
const ids = (texte, famille, espece) => Object.fromEntries(lire(texte, famille, espece).lignes.map((l) => [l.nom, l.reconnu ? l.id : null]));
const produit = (ingredientsText, name = 'Adult dog food') => ({ code: '1', name, categoriesTags: ['en:dog-food'], ingredientsText, analysis: { protein: 25, fat: 12, fiber: 3, ash: 7, moisture: 10 } });

test('colorants écrits à l\'américaine : reconnus comme les numéros E', () => {
  const a = analyze(produit('ground yellow corn, soybean meal, salt, red 40, yellow 5, Yellow 6, blue 2, FD&C Blue No. 1'));
  const noms = (a.composition.additifs || []).map((x) => x.nom);
  assert.ok(noms.includes('Rouge allura AC (E129)'), noms.join(', '));
  assert.ok(noms.includes('Tartrazine (E102)'), noms.join(', '));
  assert.ok(noms.includes('Jaune orangé S (E110)'), noms.join(', '));
  assert.ok(noms.includes('Colorant'), noms.join(', '));
  // ce ne sont pas des ingrédients inconnus
  assert.ok(!a.composition.lignes.some((l) => !l.reconnu), a.composition.lignes.map((l) => l.nom).join(', '));
});

test('un pourcentage n\'est pas un colorant (« yellow 5 % »)', () => {
  const a = analyze(produit('chicken, yellow peas, red 40 %'));
  assert.ok(!(a.composition.additifs || []).some((x) => x.nom.includes('E129')));
});

test('ciboule (« scallion ») : alerte ail et oignon pour le chien', () => {
  const a = analyze(produit('water, beef bones, carrots, organic scallion green tops'), { name: 'Rex', species: 'chien', ageMonths: 40 });
  assert.ok(a.alerts.some((x) => /ail, de l'oignon/.test(x.text)), JSON.stringify(a.alerts.map((x) => x.text)));
});

test('« milk thistle » est le chardon-marie : ni du lait, ni une allergie au lait', () => {
  assert.equal(ids('pork, milk thistle, whole milk')['milk thistle'], 'arome-plante');
  assert.equal(ids('pork, milk thistle, whole milk')['whole milk'], 'lait');
  const a = analyze(produit('pork, rice, milk thistle'), { name: 'Rex', species: 'chien', ageMonths: 40, allergies: ['lait'] });
  assert.ok(!a.alerts.some((x) => /lait/.test(x.text)), JSON.stringify(a.alerts.map((x) => x.text)));
});

test('« Sugar free », « Grain free » : pas des ingrédients, et l\'ingrédient collé avant reste lu', () => {
  const r = ids('40% meat and animal derivatives (4% beef), minerals, various sugars\r\nGrain free, Sugar free, Soya free, artificial flavour free');
  const noms = Object.keys(r);
  assert.ok(!noms.some((n) => /free/i.test(n)), noms.join(' | '));
  // 29/12 : « various sugars » est la catégorie « sucres » (méthode 2.62)
  assert.equal(r.Sucres, 'cat-sucres');
  const s = ids('52% meat and animal derivatives, minerals\r\nGrain free');
  assert.ok(Object.values(s).includes('cat-mineraux'), JSON.stringify(s));
});

test('constituants analytiques à l\'américaine et adresse du fabricant écartés', () => {
  const noms = lire('Chicken Breast, Chicken Broth. Crude Protein (min) 14%, Crude Fat (min) 0.1%, Crude Fiber (max) 2%, Moisture (max) 91%.').lignes.map((l) => l.nom);
  assert.deepEqual(noms, ['Chicken Breast', 'Chicken Broth']);
  const n2 = lire('chicken, chicken liver, carrots, eggs, salt, prepared in freshpet kitchens contact us: freshpet, p.o. box 2157, secaucus, nj').lignes.map((l) => l.nom);
  assert.ok(!n2.some((n) => /secaucus|box|freshpet/i.test(n)), n2.join(' | '));
});

test('ingrédients courants en anglais reconnus', () => {
  const r = ids('soybean meal, kale, beets, celery, butternut squash, cherries, strawberries, papaya, ginger, paprika, chamomile, fennel seed, green tea, nori, oyster mushrooms, pacific whiting meal, green lipped mussels, magnesium proteinate, calcium lactate, sodium acid pyrophosphate');
  for (const [nom, id] of Object.entries(r)) assert.ok(id, `${nom} inconnu`);
  assert.equal(r['soybean meal'], 'tourteau'); // méthode 2.70 : un tourteau, pas une graine entière
  assert.equal(r['sodium acid pyrophosphate'], 'phosphates-sodium');
});

test('additifs écrits en anglais rangés avec les additifs, pas inconnus', () => {
  const L = lire('chicken, water, cassia gum, carrageen, L-tryptophan, ascorbic acid, vitamin K1, retinyl palmitate, silicon dioxide, sodium aluminosilicate');
  assert.ok(!L.lignes.some((l) => !l.reconnu), L.lignes.map((l) => l.nom).join(' | '));
});

test('« Kit & Kaboodle », « Kit Cat » : des marques, pas des lots', () => {
  for (const name of ['Kit & Kaboodle Original', 'Kit Cat Purr Puree']) {
    const a = analyze({ code: '1', name, categoriesTags: ['en:cat-food'], ingredientsText: 'chicken, rice' });
    assert.ok(!(a.missing || []).includes('lot'), name);
  }
  const k = analyze({ code: '1', name: 'Kit de toilettage pour chien', categoriesTags: ['en:dog-food'], ingredientsText: 'chicken, rice' });
  assert.ok((k.missing || []).includes('lot'));
});
