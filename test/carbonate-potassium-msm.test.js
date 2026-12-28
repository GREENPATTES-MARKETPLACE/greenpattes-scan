// Séance du 29/12, 0 h 49 : « carbonate de potassium » et « MSM » étaient des ingrédients inconnus (note limitée à
// 74/100). Les deux sont au catalogue européen des matières premières (règlement (UE) n° 68/2013, partie C,
// 11.5.3 et 13.9.1, lu sur legislation.gov.uk).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { pointsFiche } from '../src/ecrans/fiche-points.js';

const produit = (ingredientsText) => ({
  code: '0000000000000', name: 'Croquettes chien adulte', brand: 'Marque', categories: 'dog food',
  species: ['chien'], family: 'alimentation', ingredientsText, analysis: { protein: 26, fat: 15, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});
const lire = (t) => analyze(produit(t), { species: 'chien', name: 'Rex' });

test('carbonate de potassium : un sel de potassium, dans plusieurs langues', () => {
  for (const t of ['carbonate de potassium', 'potassium carbonate', 'Kaliumcarbonat', 'carbonato de potasio']) {
    const c = lire(`poulet (30 %), riz, ${t}`).composition;
    assert.equal(c.lignes.some((l) => !l.reconnu), false, t);
    assert.ok(c.lignes.some((l) => l.id === 'carbonate-potassium'), t);
  }
  // le bicarbonate garde son entrée, le carbonate de calcium aussi
  assert.ok(lire('poulet (30 %), riz, carbonate de calcium').composition.lignes.some((l) => l.id === 'calcium'));
});

test('MSM : reconnu, sans effet annoncé repris', () => {
  for (const t of ['MSM', 'méthylsulfonylméthane', 'methylsulfonylmethane', 'methyl sulphonyl methane']) {
    const r = lire(`poulet (30 %), riz, ${t} (0,1 %)`);
    assert.equal(r.composition.lignes.some((l) => !l.reconnu), false, t);
    assert.ok(r.composition.lignes.some((l) => l.id === 'msm'), t);
    assert.equal(pointsFiche(r).vigilances.some((v) => /ne connaissons pas/.test(v.titre)), false, t);
  }
  // pas de faux positif dans un mot plus long
  assert.ok(!lire('poulet (30 %), riz, msmx').composition.lignes.some((l) => l.id === 'msm'));
});
