// Compléments alimentaires sans note, fleurs nommées en anglais expliquées en français, raisons d'absence de note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, statutCourt } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { fiabilite } from '../src/ecrans/fiche-blocs.js';

const aliment = (name, ingredientsText, plus = {}) => ({ source: 'opff', name, brand: 'X', species: 'chien', family: 'alimentation', categories: 'Chien, Alimentation', ingredientsText, analysis: { protein: 24, fat: 12, moisture: 8 }, ...plus });

test('complément alimentaire : jamais noté, même avec des taux de protéines et de graisses', () => {
  for (const p of [
    aliment('Complément articulation pour chien', 'Ortie, curcuma, glycérine végétale'),
    // Rayon de la boutique renommé avec le terme légal : même résultat
    aliment('Huile de saumon pour chien', 'Huile de saumon 100 %', { source: 'greenpattes', categories: 'Chien, Alimentation, Aliments complémentaires' }),
    aliment('Huile de saumon pour chien', 'Huile de saumon 100 %', { categories: 'Chien, Alimentation, Compléments alimentaires' }),
  ]) {
    const r = analyze(p);
    assert.equal(r.score, null);
    assert.deepEqual(r.missing, ['complement']);
    assert.equal(statutCourt(r), 'Aliment complémentaire, sans note');
    assert.ok(!fiabilite(r, p).lignes.some((l) => l.titre === 'Protéines et graisses'));
  }
});

test('un repas reste noté : « aliment complet », croquettes, pâtée et « aliment complémentaire »', () => {
  const recette = 'Poulet déshydraté 30 %, riz, graisse de poulet, pulpe de betterave. Additifs : vitamine A 15000 UI';
  for (const p of [
    aliment('Croquettes pour chien', recette, { categories: 'Compléments alimentaires' }),
    aliment('Repas du soir pour chien', `Aliment complet. Composition : ${recette}`, { categories: 'Compléments alimentaires' }),
    aliment('Repas au poulet pour chien', `Aliment complémentaire. Composition : ${recette}`),
  ]) assert.equal(analyze(p).status, 'scored', p.name);
});

test('complément : jamais « rien de gênant », et les alertes restent affichées', () => {
  const rex = { name: 'Rex', species: 'chien', ageMonths: 48 };
  const r = analyze(aliment('Complément pour chien adulte', 'Huile de saumon'), rex);
  assert.equal(r.pourAnimal.verdict, 'partiel');
  assert.ok(r.pourAnimal.lignes.some((l) => /vétérinaire/.test(l.texte) && l.titre === rules.texts.animal.complement));
  const ail = analyze(aliment('Complément pour chien', 'Levure de bière, ail en poudre'), rex);
  assert.equal(ail.score, null);
  assert.ok(ail.alerts.some((a) => a.type === 'toxique'));
  assert.equal(ail.pourAnimal.verdict, 'attention');
});

test('fleurs nommées en anglais : nom français, seulement quand l’étiquette annonce des fleurs', () => {
  const soin = (name, ingredientsText) => analyze({ source: 'greenpattes', name, brand: 'X', species: 'chien', family: 'soins', categories: 'Chien, Hygiène et soins', ingredientsText, analysis: {} });
  const r = soin('Fleurs de Bach chien', 'Eau de source, Extraits d\'essences florales : CHERRY PLUM, CHICORY, STAR OF BETHLEHEM, URGENCE');
  assert.deepEqual(r.composition.lignes.map((l) => l.nom).slice(1), ['Prunus (cherry plum)', 'Chicorée (chicory)', 'Dame-d\'onze-heures (star of bethlehem)', 'urgence']);
  assert.equal(r.composition.lignes[4].reconnu, false); // un mélange non nommé reste inconnu
  assert.equal(r.score, null);
  const compris = analyze({ source: 'greenpattes', name: 'Fleurs de Bach chien', species: 'chien', family: 'soins', ingredientsText: 'Eau de source, Extraits d\'essences florales : CHERRY PLUM, CHICORY', analysis: {} }, { name: 'Rex', species: 'chien' });
  assert.equal(compris.pourAnimal.verdict, 'partiel'); // fleurs reconnues, mais jamais « rien de gênant »
  assert.ok(!soin('Baume chien', 'Walnut, Olive').composition.lignes.some((l) => /noyer|olivier/i.test(l.nom)));
});

test('« Vitamines », « huiles » ou « graisses » sans précision : compris, mais comptés comme flous', () => {
  const r = analyze(aliment('Croquettes pour chien', 'Poulet, riz, huiles, graisses, vitamines'));
  assert.deepEqual(r.composition.categories.map((l) => l.nom), ['Huiles et graisses', 'Vitamines']);
  assert.equal(r.composition.partReconnue, 1);
});

test('classement en copie locale : notes recalculées quand la méthode a changé', async () => {
  const { ecrire } = await import('../src/app/stockage.js');
  const { classement } = await import('../src/data/recherche.js');
  const p = { ...aliment('Croquettes pour chien', 'Poulet déshydraté 30 %, riz, graisse de poulet. Additifs : vitamine A 15000 UI'), code: '1234567890123' };
  const complement = { ...aliment('Complément pour chien', 'Huile de saumon'), code: '1234567890124' };
  ecrire('gp-classement12-chien-alimentation', { t: Date.now(), items: [{ l: { code: complement.code, score: 100 }, p: complement }, { l: { code: p.code, score: 12 }, p }] });
  const r = await classement('chien-alimentation');
  assert.deepEqual(r.map((x) => [x.code, x.score]), [[p.code, analyze(p).score]]);
});
