// Un aliment humide sans humidité déclarée ne doit jamais être jugé comme un aliment sec.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const compo = 'Viandes et sous-produits animaux (dont dinde 4 %), légumes 4 %, céréales';
const p = (name, ingredientsText = compo, analysis = { protein: 8.5, fat: 4.5 }) => analyze({ name, ingredientsText, analysis });
const sousMinimum = (r) => r.weaknesses.some((n) => /Protéines .* sous le minimum/.test(n.text));

test('humidité écrite dans le texte de la composition : utilisée', () => {
  const r = p('Menu pour chien', `${compo}. Teneur en humidité : 82%`);
  assert.equal(r.status, 'scored');
  assert.ok(!sousMinimum(r));
  assert.ok(!r.infos.some((n) => /Humidité non déclarée/.test(n.text)));
});

test('« Bouchées », « Pâté » avec peu de protéines : aliment humide', () => {
  for (const nom of ['Bouchées à la volaille pour chien', 'Pâté au dindon pour chien']) {
    const r = p(nom);
    assert.equal(r.status, 'scored', nom);
    assert.ok(!sousMinimum(r), nom);
    assert.ok(r.infos.some((n) => /Humidité non déclarée : 78 %/.test(n.text)));
  }
});

test('aucun indice de format et peu de protéines : pas de note', () => {
  const r = p('Cold River pour chat', 'Poulet 55 %, colin 43 %', { protein: 10.5, fat: 6.1 });
  assert.deepEqual(r.missing, ['moisture']);
  assert.equal(r.score, null);
});

test('aliment sec annoncé, ou bouchées riches en protéines : référentiel sec inchangé', () => {
  assert.ok(sousMinimum(p('Croquettes pour chien')));
  const r = p('Bouchées croquantes pour chien', compo, { protein: 24, fat: 12 });
  assert.ok(r.infos.some((n) => /Humidité non déclarée : 10 %/.test(n.text)));
});
