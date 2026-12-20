// Page « Besoins » sans besoin déclaré : seules les réponses encore vides du profil sont demandées.
import test from 'node:test';
import assert from 'node:assert/strict';
import rules from '../src/scoring/rules.js';
import { champsBesoinsAPreciser, besoinsDuProfil } from '../src/scoring/engine.js';
import { phraseSansBesoin } from '../src/ecrans/besoins.js';

test('chat de 3 ans, rien d\'autre : âge non redemandé', () => {
  const p = { name: 'Minou', species: 'chat', sexe: 'femelle', ageMonths: 36, sante: [] };
  assert.deepEqual(besoinsDuProfil(p), []);
  const { suivis, champs } = champsBesoinsAPreciser(p);
  assert.equal(suivis, true);
  assert.deepEqual(champs, ['sterilise', 'silhouette', 'gestation', 'sante']);
  const phrase = phraseSansBesoin(p);
  assert.ok(!phrase.includes('son âge'));
  assert.match(phrase, /sa stérilisation, sa silhouette, une gestation ou un allaitement ou ses points de santé/);
});

test('mâle, stérilisation répondue : ni gestation ni stérilisation demandées ; profil vide : âge demandé en premier', () => {
  const male = { name: 'Rex', species: 'chien', sexe: 'male', neutered: false, sante: [] };
  assert.ok(!champsBesoinsAPreciser(male).champs.includes('gestation'));
  assert.ok(!champsBesoinsAPreciser(male).champs.includes('sterilise'));
  const vide = { name: 'Rex', species: 'chien', sante: [] };
  assert.equal(champsBesoinsAPreciser(vide).champs[0], 'age');
  assert.ok(champsBesoinsAPreciser(vide).champs.includes('taille'));
});

test('tout est renseigné sans besoin : phrase dédiée, pas de demande', () => {
  const p = { name: 'Plume', species: 'chat', sexe: 'male', ageMonths: 36, neutered: false, silhouette: 'ideale', sante: ['respiration'] };
  assert.deepEqual(besoinsDuProfil(p), []);
  assert.deepEqual(champsBesoinsAPreciser(p).champs, []);
  assert.equal(phraseSansBesoin(p), rules.besoins.rienAPreciser.replace('{name}', 'Plume'));
});

test('espèce sans besoin suivi (poisson) : phrase dédiée', () => {
  const p = { name: 'Bulle', species: 'poisson', sante: [] };
  assert.equal(champsBesoinsAPreciser(p).suivis, false);
  assert.match(phraseSansBesoin(p), /pour Bulle/);
});

test('chaque champ demandé a un libellé dans rules.besoins.champs', () => {
  for (const sp of Object.keys(rules.profil.especes)) {
    for (const k of champsBesoinsAPreciser({ name: 'X', species: sp, sante: [] }).champs) assert.ok(rules.besoins.champs[k], `${sp} : ${k}`);
  }
});
