// Couverture du 01/01/2027 (soir) : constituants analytiques en espagnol et en croate lus comme une analyse
// (plus comme des ingrédients), et ingrédients anglais relevés sur des fiches Open Pet Food Facts
// (Feral, Zen Treats, Earthborn, Frosty Paws, Lakes, Hagen).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { lireAnalyse } from '../src/scoring/lecture-analyse.js';
import rules from '../src/scoring/rules.js';

const fiche = (species, ingredientsText, family = 'alimentation') =>
  analyze({ source: 'opff', name: 'Produit', brand: 'X', species, family, ingredientsText }, null);
const lignes = (r) => r.composition?.lignes || [];
const ligne = (r, debut) => lignes(r).find((l) => l.nom.toLowerCase().startsWith(debut.toLowerCase()));
const inconnus = (r) => lignes(r).filter((l) => !l.reconnu).map((l) => l.nom);

test('constituants analytiques en espagnol : pluriels et « materia inorgánica » lus', () => {
  const a = lireAnalyse('arroz, atún. COMPONENTES ANALÍTICOS Proteína 32%, aceites y grasas brutos 22%, humedad 10%, materia inorgánica 7%, fibras brutas 3,5%, calcio 1.1%', rules);
  assert.deepEqual(a.analysis, { protein: 32, fat: 22, moisture: 10, ash: 7, fiber: 3.5 });
});

test('constituants analytiques en croate lus, et plus pris pour des ingrédients', () => {
  const t = 'Meso i prerađevine životinjskog podrijetla (95% piletina), prerađevine biljnog podrijetla Analitički sastav sir. bjelančevine 53,0%, sir. masti 4%, sir. vlaknina 1%, sir. pepeo 4%, udio vode 16%.';
  assert.deepEqual(lireAnalyse(t, rules).analysis, { protein: 53, fat: 4, fiber: 1, ash: 4, moisture: 16 });
  const r = fiche('chien', t);
  assert.ok(!lignes(r).some((l) => /pepeo|vlaknina|udio vode|masti/i.test(l.nom)));
});

test('une source de protéines nommée dans la liste espagnole reste un ingrédient', () => {
  // Sans intitulé, il faut plusieurs constituants chiffrés à la suite : « proteínas vegetales 10 % » reste un ingrédient
  assert.equal(lireAnalyse('pollo 40%, proteínas vegetales 10%, arroz', rules), null);
});

test('nucléotides, DHA et polydextrose reconnus, sans effet annoncé', () => {
  const r = fiche('chien', 'Duck 40%, Chicken 24%, Sweet Potato 13%, Nucleotides 1%, Docosahexaenoic Acid, Polydextrose');
  assert.deepEqual(inconnus(r), []);
  for (const l of [ligne(r, 'Nucleotides'), ligne(r, 'Docosahexaenoic'), ligne(r, 'Polydextrose')]) {
    assert.ok(l.reconnu);
    assert.doesNotMatch(`${l.quoi} ${l.role}`, /prévien|traite|soulage|guéri|protège|renforce/i);
  }
  assert.equal(ligne(r, 'Polydextrose').groupe, 'fibre');
});

test('mono- et diglycérides (E471) : un additif de texture, écrit de plusieurs façons', () => {
  for (const t of ['Water, Sugar, Coconut Oil, Mono - And Diglycerides of Fatty Acids, Guar Gum', 'water, whey, coconut oil, monoglycerides, guar gum', 'eau, sucre, mono- et diglycérides d\'acides gras']) {
    const r = fiche('chien', t, 'friandises');
    assert.deepEqual(inconnus(r), [], t);
    assert.ok((r.composition?.additifs || []).some((a) => a.id === 'mono-diglycerides' && a.famille === 'texture'), t);
  }
});

test('baies de genièvre et racine de réglisse : des plantes', () => {
  const r = fiche('chien', 'chicken, barley, juniper berry extract, licorice root, turmeric');
  assert.deepEqual(inconnus(r), []);
  assert.equal(ligne(r, 'juniper').id, 'arome-plante');
  assert.equal(ligne(r, 'licorice').id, 'arome-plante');
});
