import { test } from 'node:test';
import assert from 'node:assert/strict';
import rules from '../src/scoring/rules.js';
import { trouverRace } from '../src/app/races.js';

test('race : nom exact sans accents ni majuscules', () => {
  assert.equal(trouverRace('chien', 'BERGER ALLEMAND'), 'Berger allemand');
  assert.equal(trouverRace('chien', 'epagneul breton'), 'Épagneul breton');
  assert.equal(trouverRace('chien', 'saint bernard'), 'Saint-bernard');
  assert.equal(trouverRace('chat', 'mainecoon'), 'Maine coon');
});

test('race : noms courants et début du nom', () => {
  assert.equal(trouverRace('chien', 'labrador'), 'Labrador retriever');
  assert.equal(trouverRace('chien', 'Golden'), 'Golden retriever');
  assert.equal(trouverRace('chien', 'york'), 'Yorkshire terrier');
  assert.equal(trouverRace('chien', 'golden ret'), 'Golden retriever');
  assert.equal(trouverRace('chien', 'pyrenees'), 'Montagne des Pyrénées');
  assert.equal(trouverRace('chat', 'birman'), 'Sacré de Birmanie');
});

test('race : faute de frappe corrigée', () => {
  assert.equal(trouverRace('chien', 'labradro'), 'Labrador retriever');
  assert.equal(trouverRace('chien', 'berger allemend'), 'Berger allemand');
  assert.equal(trouverRace('chien', 'rotweiler'), 'Rottweiler');
});

test('race : rien de sûr → null (la saisie reste libre)', () => {
  assert.equal(trouverRace('chien', 'caniche'), null); // nain/toy ou moyen/royal : ambigu
  assert.equal(trouverRace('chien', 'berger'), null); // plusieurs bergers
  assert.equal(trouverRace('chien', 'Akita inu'), null); // race absente de la liste
  assert.equal(trouverRace('chien', 'b'), null);
  assert.equal(trouverRace('chien', ''), null);
  assert.equal(trouverRace('inconnue', 'labrador'), null);
});

test('race : chaque nom courant renvoie une race de la liste de la même espèce', () => {
  for (const [espece, noms] of Object.entries(rules.profil.racesNomsCourants)) {
    for (const [courant, nom] of Object.entries(noms)) {
      assert.ok(rules.profil.races[espece]?.[nom], `${espece} : « ${courant} » → « ${nom} » absent de la liste`);
      assert.equal(trouverRace(espece, courant), nom, `${espece} : « ${courant} »`);
    }
  }
});
