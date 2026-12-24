// Séance du 24/12/2026, 9 h 47 : « Kattenhalsband » (collier pour chat, en néerlandais, Open Products Facts 5400585130409)
// était affiché « L'étiquette ne dit pas pour quel animal il est fait ». Les mots composés allemands et néerlandais
// qui commencent par l'espèce comptent maintenant comme son nom.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const espece = (name) => analyze({ source: 'opf', name, categoriesTags: ['en:pet-supplies'] }, null).species;

test('mots composés qui commencent par l\'espèce', () => {
  assert.equal(espece('Kattenhalsband'), 'chat');
  assert.equal(espece('Katzenhalsband'), 'chat');
  assert.equal(espece('Kattenbak'), 'chat');
  assert.equal(espece('Hundehalsband'), 'chien');
  assert.equal(espece('Hondenhalsband'), 'chien');
});

test('faux amis : pas une espèce', () => {
  assert.equal(espece('Hundert Prozent Pflege'), null);
  assert.equal(espece('Hunderasse Poster'), null);
  assert.equal(espece('Katzenzungen'), null);
  assert.equal(espece('Katzenauge Reflektor'), null);
});

test('le mot composé ne l\'emporte pas sur « pour » une autre espèce', () => {
  assert.equal(analyze({ source: 'opff', name: 'Hundekuchen pour chats', categoriesTags: [] }, null).species, 'chat');
});
