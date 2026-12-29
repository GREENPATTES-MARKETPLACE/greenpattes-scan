import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const croq = (espece) => analyze({ source: 'opff', name: `Croquettes pour ${espece}`, categoriesTags: [espece === 'chat' ? 'en:cat-food' : 'en:dog-food'], ingredientsText: 'Poulet déshydraté 32 %, riz, graisse de poulet. Additifs nutritionnels : taurine 1000 mg, vitamine A 15000 UI' }, { name: 'Test', species: espece, ageMonths: 36 });
const taurine = (r) => JSON.stringify(r).match(/"nom":"Taurine"[^}]*"role":"([^"]*)"/)?.[1];

test('taurine sur une fiche chien : pas de phrase sur le chat, source du règlement 2018/249', () => {
  const r = croq('chien');
  const role = taurine(r);
  assert.ok(role, 'taurine affichée');
  assert.doesNotMatch(role, /chat/i);
  assert.match(role, /acide aminé/);
  assert.match(JSON.stringify(r), /2018\/249/);
});

test('taurine sur une fiche chat : toujours indispensable au chat', () => {
  assert.match(taurine(croq('chat')), /Le chat en a besoin/);
});

test('le rôle général de la taurine n\'est pas modifié par une fiche chat', () => {
  croq('chat');
  assert.doesNotMatch(taurine(croq('chien')), /chat/i);
});
