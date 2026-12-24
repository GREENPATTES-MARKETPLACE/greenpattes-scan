// Catalogue GREENPATTES relu le 24/12/2026 (12 h 47). Fleurs de Bach au nom anglais : la traduction des bois de litière (« aspen » → « tremble », méthode 2.19)
// ne doit pas empêcher de reconnaître la fleur (séance du 24/12/2026, 12 h 47, catalogue GREENPATTES, Velbecia).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

// Texte réel publié sur greenpattes.com (Fleurs de Bach Animal peureux Velbecia)
const velbecia = {
  source: 'greenpattes', code: 'gp11326', name: 'Fleurs de Bach Animal peureux Velbecia sans alcool – 30 ml', brand: 'VELBECIA',
  species: 'chien', family: 'soins', categories: 'Chien, Hygiène et soins, Bien-être et apaisement',
  ingredientsText: "Eau de source dynamisée, Extrait d'arôme de sirop d'érable 0,5 %, Extraits d'essences florales : ASPEN, HEATHER, HOLLY, STAR OF BETHLEHEM, WHITE CHESTNUT, URGENCE",
};
const lignes = (p) => analyze(p, { name: 'Rex', species: 'chien', ageMonths: 48 }).composition.lignes;

test('« aspen » en tête de liste : Tremble (aspen), reconnu', () => {
  const l = lignes(velbecia).find((x) => /aspen/i.test(x.texte));
  assert.equal(l.nom, 'Tremble (aspen)');
  assert.equal(l.id, 's-fleurs');
});

test('toutes les fleurs nommées sont reconnues, « urgence » (mélange sans détail) reste inconnu', () => {
  const l = lignes(velbecia);
  assert.deepEqual(l.filter((x) => !x.reconnu).map((x) => x.nom), ['urgence']);
});

test('« beech » reste le hêtre, fleur de Bach', () => {
  const l = lignes({ ...velbecia, ingredientsText: "Eau, Extraits d'essences florales : BEECH, WALNUT" });
  assert.equal(l.find((x) => /beech/i.test(x.texte)).nom, 'Hêtre (beech)');
});

test('litière en « aspen » : toujours lue comme du bois de tremble', () => {
  const r = analyze({ source: 'opf', code: '3000000000019', name: 'Aspen bedding for small animals', brand: 'X', species: 'rongeur', family: 'litieres', ingredientsText: 'Aspen' }, { name: 'Noisette', species: 'rongeur', ageMonths: 12 });
  assert.ok(r.composition.lignes.some((x) => x.reconnu), JSON.stringify(r.composition.lignes));
});

test('jouet en fibre de coco ou en cataire : fibres de plantes', () => {
  for (const t of ['Coton, Sisal, Fibre de coco', 'Cataire séchée (Nepeta cataria) 100 %']) {
    const r = analyze({ source: 'greenpattes', code: 'gp1', name: 'Jouet pour chat', brand: 'X', species: 'chat', family: 'jouets', ingredientsText: t }, null);
    assert.equal(r.autresMatieres.length, 0, t);
    assert.ok(r.matieres.some((m) => m.id === 'fibres-veg'), t);
  }
});

test('ferment de radis (Phyto\'Dent, greenpattes.com) : reconnu, avec sa source, sans allégation', () => {
  const r = analyze({ source: 'greenpattes', code: 'gp11201', name: 'Dentifrice naturel chien et chat Phyto\'Dent', brand: 'X', species: 'chien', family: 'soins', categories: 'Chien, Hygiène et soins, Dents',
    ingredientsText: 'Eau (Aqua), Hydrolat de menthe verte (Mentha viridis leaf water), Carbonate de calcium, Jus de feuille d\'aloe vera, Sorbitol, Glycérine végétale, Extrait de fucus (Fucus vesiculosus), Ferment de radis (Leuconostoc/Radish root ferment filtrate), Alcool benzylique, Acide déhydroacétique, Gomme xanthane, Carraghénane' }, null);
  const l = r.composition.lignes.find((x) => /radis/i.test(x.nom));
  assert.equal(l.id, 's-ferment-radis');
  assert.match(l.source.url, /cosmileeurope\.eu/);
  assert.ok(r.composition.lignes.every((x) => x.reconnu));
});
