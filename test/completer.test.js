import { test } from 'node:test';
import assert from 'node:assert/strict';
import rules from '../src/scoring/rules.js';
import { texteACompleter } from '../src/data/completer.js';

test('fiche à compléter : on ne demande que ce qui sert à noter la famille', () => {
  assert.equal(texteACompleter('alimentation', rules), 'photos de l\'étiquette, la liste des ingrédients et les constituants analytiques');
  assert.equal(texteACompleter('friandises', rules), 'photos de l\'étiquette et la liste des ingrédients');
  assert.equal(texteACompleter('soins', rules), 'photos de l\'étiquette et la liste des ingrédients');
  assert.equal(texteACompleter('jouets', rules), 'photos de l\'étiquette et la matière ou les matériaux');
  assert.equal(texteACompleter('litieres', rules), 'photos de l\'étiquette et la matière ou les matériaux');
  assert.equal(texteACompleter(undefined, rules), 'photos de l\'étiquette et la liste des ingrédients');
});
