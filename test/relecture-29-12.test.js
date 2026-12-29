// Relecture indépendante du 29/12/2026, 7 h : litière décrite en partie notée 100/100 « Rien à signaler »,
// « Huiles essentielles » inconnues dans un aliment alors que l'encadré du chat les signale, allergie non dite
// quand le produit est fait pour une autre espèce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const litiere = (ingredientsText) => ({
  code: '0000000000000', name: 'Litière végétale', brand: 'Marque', categories: 'litière pour chat', species: 'chat',
  family: 'litieres', ingredientsText, analysis: {}, source: 'opff',
});

test('litière : 88 % de la composition donnée, ni « Rien à signaler » ni « Excellent »', () => {
  const r = analyze(litiere('88% bois résineuxPouvoir absorbant de la litière : 600%'));
  assert.equal(r.score, rules.composition.plafondInconnus);
  const notes = r.criteria.flatMap((c) => c.notes);
  assert.equal(notes.some((n) => n.court === 'Rien à signaler'), false);
  assert.ok(notes.some((n) => /reste de la litière \(12 %\)/.test(n.text)));
});

test('litière : composition complète, la note ne change pas', () => {
  const r = analyze(litiere('100 % bois de hêtre'));
  assert.equal(r.score, 100);
  assert.ok(r.criteria.flatMap((c) => c.notes).some((n) => n.court === 'Rien à signaler'));
});

const aliment = (ingredientsText, species = 'chien') => ({
  code: '0000000000000', name: 'Croquettes adulte', brand: 'Marque', categories: species === 'chien' ? 'dog food' : 'cat food',
  species, family: 'alimentation', ingredientsText, analysis: { protein: 30, fat: 15, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});

test('« Huiles essentielles » sans nom : reconnues comme un nom vague, plus comme un ingrédient inconnu', () => {
  for (const t of ['Huiles essentielles', 'essential oils', 'ätherische Öle']) {
    const r = analyze(aliment(`poulet (30 %), riz (20 %), graisse de poulet, ${t}`), { species: 'chien', name: 'Rex' });
    const l = r.composition.lignes.find((x) => x.id === 'huiles-ess');
    assert.ok(l && l.reconnu, t);
    assert.equal(r.composition.lignes.some((x) => !x.reconnu), false, t);
  }
  // Une huile nommée n'est pas prise pour la catégorie
  const r = analyze(aliment('poulet (30 %), riz (20 %), huile essentielle de romarin'));
  assert.equal(r.composition.lignes.some((x) => x.id === 'huiles-ess'), false);
});

test('« Huiles essentielles » et chat : l\'encadré les signale toujours', () => {
  const r = analyze(aliment('poulet (30 %), riz (20 %), Huiles essentielles', 'chat'), { species: 'chat', name: 'Mimi', allergies: [] });
  assert.ok(r.pourAnimal.lignes.some((l) => /huile essentielle/i.test(l.texte)));
});

test('allergie dite même quand le produit est fait pour une autre espèce, sans ligne rassurante', () => {
  const r = analyze(aliment('poulet (45 %), patate douce (20 %), huile de truite'), { species: 'chat', name: 'Mimi', allergies: ['poulet'] });
  const lignes = r.pourAnimal.lignes;
  assert.ok(lignes.some((l) => l.etat === 'attention' && /destiné au chien/.test(l.texte)));
  assert.ok(lignes.some((l) => l.etat === 'attention' && /poulet/.test(l.texte)));
  const sansAllergene = analyze(aliment('bœuf (45 %), patate douce (20 %)'), { species: 'chat', name: 'Mimi', allergies: ['poulet'] });
  assert.equal(sansAllergene.pourAnimal.lignes.some((l) => /allergie/i.test(l.titre) && l.etat === 'ok'), false);
});

test('point de vigilance : un mot lu dans une autre langue garde son nom français entre parenthèses', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const titre = (t) => pointsFiche(analyze(aliment(`poulet (30 %), riz (20 %), ${t}`), { species: 'chien', name: 'Rex' })).vigilances.find((v) => v.alerte)?.titre;
  assert.equal(titre('tørket løk'), 'Løk (oignon)');
  assert.equal(titre('Zwiebel'), 'Zwiebel (oignon)');
  assert.equal(titre('oignon'), 'Oignon');
});

test('Open Pet Food Facts : un fromage rangé par erreur n\'est pas présenté comme un produit pour animal', () => {
  const p = { code: '8002626020013', name: 'Burrata in foglia', brand: 'Sabelli', categories: 'Cheeses', categoriesTags: ['en:cheeses', 'en:dairies'], ingredientsText: 'mozzarella, crema di latte, sale', analysis: {}, source: 'opff' };
  const r = analyze(p, { species: 'chat', name: 'Mimi' });
  assert.ok(r.missing.includes('notPet'));
  assert.match(r.missingText, /Open Pet Food Facts/);
  // Catégories en néerlandais sans mot anglais, mais nom de produit pour chat : reste un produit pour animal
  const chat = analyze({ ...p, name: 'Perfect fit kitten kip', categoriesTags: ['en:huisdier', 'en:katten'], ingredientsText: 'kip, rijst' });
  assert.equal(chat.missing?.includes('notPet') ?? false, false);
});
