// Séance du 30/12, 6 h 49 : « vinaigre de cidre de pomme » était lu comme un fruit, et l'entrée « Vinaigre »
// citait le catalogue européen (règlement (UE) n° 68/2013), qui ne cite pas le vinaigre (méthode 2.68-provisoire).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { glossaire } from '../src/scoring/ingredients.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const lire = (ingredientsText, ingredientsLang = 'fr') => analyze({
  code: '0000000000000', name: 'Croquettes', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 26, fat: 14, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
}, null);

test('vinaigre de cidre de pomme : du vinaigre, pas un fruit', () => {
  const l = lire('Poulet 60 %, riz, vinaigre de cidre de pomme 1 %, huile de saumon').composition.lignes;
  assert.equal(l[2].id, 'vinaigre');
});

test('apple cider vinegar et rice vinegar : du vinaigre', () => {
  const l = lire('Chicken, rice, apple cider vinegar, rice vinegar', 'en').composition.lignes;
  assert.equal(l[2].id, 'vinaigre');
  assert.equal(l[3].id, 'vinaigre');
});

test('le vinaigre ne change pas la note par rapport à un fruit', () => {
  assert.equal(lire('Poulet 60 %, riz, vinaigre de cidre de pomme 1 %, huile de saumon').score,
    lire('Poulet 60 %, riz, pomme 1 %, huile de saumon').score);
});

test('l\'entrée « Vinaigre » ne cite pas le catalogue européen', () => {
  assert.equal(glossaire.find((g) => g.id === 'vinaigre').source, undefined);
});

test('la méthode 2.68 a son entrée dans l\'historique', () => {
  assert.ok(changelog.some((c) => c.version === '2.68-provisoire'));
});

test('mots espagnols et allemands reconnus (méthode 2.69)', () => {
  const l = lire('Pollo, jarabe de glucosa, gelatina, aromas, pectina', 'es').composition.lignes;
  assert.equal(l.find((x) => /glucosa/i.test(x.texte || x.nom)).id, 'sucre');
  assert.equal(l.find((x) => /gelatina/i.test(x.texte || x.nom)).id, 'gelatine');
  assert.equal(l.find((x) => /aromas/i.test(x.texte || x.nom)).id, 'arome');
  assert.ok(!l.some((x) => /pectina/i.test(x.texte || x.nom) && !x.reconnu));
  assert.ok(changelog.some((c) => c.version === '2.69-provisoire'));
});
