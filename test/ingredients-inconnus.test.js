// Aliment ou friandise dont un ingrédient n'est pas reconnu : jamais « Excellent » (méthode 2.16, séance du 23/12/2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { numerosE, norm } from '../src/scoring/texte.js';
import rules from '../src/scoring/rules.js';

const croq = (ingredientsText) => ({ source: 'greenpattes', code: 'gp1', name: 'Croquettes poulet pour chat adulte', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText, analysis: { protein: 34, fat: 16, fiber: 2.5, ash: 7, moisture: 8 } });
const RECETTE = 'Poulet déshydraté 32 %, riz, graisse de poulet, pulpe de betterave, huile de saumon, levure. Additifs : taurine, vitamine A 15000 UI';

test('la valeur du plafond vit dans rules.js', () => {
  assert.equal(rules.composition.plafondInconnus, 74);
  assert.match(rules.texts.cappedInconnus, /\{cap\}.*\{sum\}/);
});

test('un ingrédient inconnu : note limitée à 74, avec l\'explication', () => {
  const tout = analyze(croq(RECETTE), null);
  assert.equal(tout.status, 'scored');
  assert.ok(tout.score > 74, `recette entièrement reconnue : ${tout.score}`);
  const r = analyze(croq(RECETTE.replace('levure', 'levure, msm')), null);
  assert.equal(r.score, 74);
  assert.equal(r.level.label, 'Bon');
  assert.ok(JSON.stringify(r).includes('nous ne reconnaissons pas tous les ingrédients'), 'raison écrite sur la fiche');
});

test('une liste mal lue qui échappe au contrôle de lisibilité n\'est plus « Excellent »', () => {
  const r = analyze(croq('Protéines do volaille déshydratées, nz, isolat de prctéres végétales, graisses animales, mais, gluten de mais, hydrolysat de animalcs, fibres v6g6talcst pulpe do bottorave, levures, sels minéraux, huile do sqa'), null);
  if (r.status === 'scored') assert.ok(r.score <= 74, `obtenu ${r.score}`);
});

test('soins (méthode 2.17) : un ingrédient inconnu limite aussi la note à 74, avec la raison', async () => {
  assert.ok(rules.composition.plafondInconnusFamilles.includes('soins'));
  const soin = (ing) => ({ source: 'greenpattes', code: 'gp2', name: 'Dentifrice naturel chien et chat', brand: 'X', species: 'chien', family: 'soins', ingredientsText: ing });
  const BASE = 'Eau (Aqua), Hydrolat de menthe verte, Carbonate de calcium, Jus de feuille d\'aloe vera, Sorbitol, Glycérine végétale, Alcool benzylique, Acide déhydroacétique, Gomme xanthane, Carraghénane';
  const tout = analyze(soin(BASE), null);
  assert.equal(tout.status, 'scored');
  assert.ok(tout.score > 74, `liste entièrement reconnue : ${tout.score}`);
  const r = analyze(soin(BASE.replace('Sorbitol', 'Sorbitol, Ferment de radis (Leuconostoc/Radish root ferment filtrate)')), null);
  assert.equal(r.score, 74);
  assert.equal(r.plafond?.cause, 'inconnus');
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const v = pointsFiche(r).vigilances.find((x) => /ne connaissons pas/.test(x.titre));
  assert.ok(v && /ferment de radis/i.test(v.texte), 'raison dans les points de vigilance');
});

test('litières : pas concernées par ce plafond', () => {
  assert.ok(!rules.composition.plafondInconnusFamilles.includes('litieres'));
});

test('« vitamines, E306 » : E306 est un additif à part (tocophérols), pas un ingrédient inconnu', () => {
  assert.deepEqual([...numerosE(norm('levure, vitamines, E306'))], ['e306']);
  assert.deepEqual([...numerosE(norm('vitamine E 300 mg'))], [], 'vitamine E dosée : pas un code E');
  const r = analyze(croq('Poulet déshydraté 32 %, riz, graisse de poulet, pulpe de betterave, huile de saumon, taurine, levure, vitamines, E306'), null);
  assert.ok(!r.composition.lignes.some((l) => !l.reconnu), r.composition.lignes.filter((l) => !l.reconnu).map((l) => l.texte).join(','));
  assert.ok(r.composition.additifsAffiches.some((a) => /Tocophérols/.test(a.nom)));
});

test('mots reconnus en plus : pomegranate, coconut, milet, glucosamina', () => {
  const r = analyze(croq('Poulet déshydraté 32 %, riz, milet 10 %, graisse de poulet, pomegranate (0,3 %), coconut (0,1 %), glucosamina 300 mg/kg. Additifs : taurine'), null);
  const inconnus = r.composition.lignes.filter((l) => !l.reconnu).map((l) => l.texte);
  assert.deepEqual(inconnus, []);
  const huile = analyze(croq('Poulet déshydraté 32 %, riz, coconut oil'), null);
  assert.equal(huile.composition.lignes.find((l) => /coconut/.test(l.texte)).id, 'huile-vegetale', 'l\'huile de coco reste une huile');
});

test('la fiche dit pourquoi la note est limitée, dans les points de vigilance', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const r = analyze(croq(RECETTE.replace('levure', 'levure, msm')), null);
  assert.equal(r.plafond?.cause, 'inconnus');
  const v = pointsFiche(r).vigilances.find((x) => /ne connaissons pas/.test(x.titre));
  assert.ok(v, 'point de vigilance attendu');
  assert.equal(v.court, 'La note est limitée à 74/100');
  assert.match(v.texte, /« msm »/);
  assert.doesNotMatch(v.texte, /;/);
});

test('soin en anglais : « Cleansing Agents, Preservative, Emulsifiers » est un mélange non détaillé, pas de note', () => {
  const r = analyze({ source: 'opf', code: '0045663970062', name: 'Gentle Tearless Dog Shampoo', brand: 'X', species: 'chien', family: 'soins', ingredientsText: 'Soft Water, Cleansing Agents, Rinsing and Conditioning Agents, Lanolin, Preservative, Keratin, Emulsifiers, Fragrance' }, null);
  assert.notEqual(r.status, 'scored');
});
