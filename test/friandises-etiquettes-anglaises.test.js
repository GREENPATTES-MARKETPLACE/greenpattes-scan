// Séance du 25/12/2026, 0 h 47 : 1 133 fiches réelles de friandises (Open Pet Food Facts) relues avec un chien, un chat
// allergique au poulet et un chiot.
// - « sucrose » (Schmackos 9310022129001) n'était pas compté comme sucre ajouté.
// - « Meat & meat by-products », « vegetable protein », « cereal protein » comptaient comme des ingrédients nommés.
// - Ingrédients des étiquettes anglaises non reconnus (riboflavin, folic acid, ferrous sulfate, guar gum, colours…).
// - « Additifs technologiques : Aubygel TPF 43, Protain Na 107 » (3770024115017) : noms commerciaux ignorés en silence.
//   Une fois le reste de la liste reconnu, la fiche serait passée à 100/100 et « Rien de gênant ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const moka = { name: 'Moka', species: 'chat', ageMonths: 48, allergies: [] };
const friandise = (ingredientsText, extra = {}) => ({ source: 'opff', name: 'Dog treats', categoriesTags: ['en:dog-treats'], ingredientsText, ...extra });
const inconnus = (r) => r.composition.lignes.filter((l) => !l.reconnu).map((l) => l.nom);
const crit = (r, id) => r.criteria.find((c) => c.id === id);

test('« sucrose » compte comme sucre ajouté', () => {
  const r = analyze(friandise('Meat & meat by-product (beef &/or sheep, &/or pork), vegetable protein, sucrose, cereal protein &/or tapioca starch, humectant, salt, preservatives, antioxidants, colours.'), rex);
  assert.deepEqual(inconnus(r), []);
  assert.equal(r.status, 'scored');
  const sucre = crit(r, 'sucresSel').notes.find((n) => n.titre === 'Sucre ajouté');
  assert.ok(sucre && /saccharose/.test(sucre.text));
});

test('noms vagues en anglais : « Étiquette floue », comme en français', () => {
  const r = analyze(friandise('Meat & meat by-product, vegetable protein, sucrose, cereal protein, salt'), rex);
  const flou = crit(r, 'composition').notes.find((n) => n.titre === 'Étiquette floue');
  assert.ok(flou, 'étiquette floue');
  assert.match(flou.text, /viandes et sous-produits animaux/);
  assert.match(flou.text, /protéines de plantes/);
  const r2 = analyze(friandise('Meat by-product & Meat (including Poultry, Beef &/or Sheep), Cereals, Beef Fat, Salt'), rex);
  assert.ok(crit(r2, 'composition').notes.some((n) => n.titre === 'Étiquette floue'));
});

test('ingrédients et additifs courants des étiquettes anglaises reconnus', () => {
  for (const txt of [
    'chicken meal, brewers rice, phosphoric acid, calcium carbonate, riboflavin supplement, folic acid, ferrous sulfate, potassium iodide',
    'water, cheese, maltodextrin, guar gum, locust bean gum, xanthan gum, calcium sulfate, sodium caseinate, natural flavor',
    'pork, oatmeal, rye, canola oil, soybean oil, bacon, bacon fat, sorbic acid, vinegar, cinnamon',
    'meat by-product, cereals, palatants, amino acid, colour, added color, fruit juice color',
  ]) assert.deepEqual(inconnus(analyze(friandise(txt), rex)), [], txt);
});

test('nom commercial d\'additif : dit inconnu, jamais « Excellent » ni « Rien de gênant »', () => {
  const txt = 'Pulpe de saumon (48,2%), Farine de noix de coco (17,1%), Farine de patates douces (16,6%), Glycérine, Facteurs d\'appétence, Huile de colza, Vinaigre de cidre de pomme en poudre, Gingembre (0,20%). Additifs technologiques : Aubygel TPF 43, Protain Na 107';
  const r = analyze({ source: 'opff', name: 'Friandises pour chat', categoriesTags: ['en:cat-treats'], ingredientsText: txt }, moka);
  assert.deepEqual(r.composition.additifsCommerciaux, ['Aubygel TPF 43', 'Protain Na 107']);
  assert.equal(r.status, 'scored');
  assert.ok(r.score <= 74, `note ${r.score}`);
  assert.notEqual(r.pourAnimal.verdict, 'ok');
  assert.ok(crit(r, 'additifs').notes.some((n) => /Aubygel TPF 43/.test(n.text)));
  assert.ok(r.composition.additifsAffiches.some((a) => a.nom === 'Aubygel TPF 43' && /nom commercial/.test(a.role)));
});

test('constituants analytiques et vitamines chiffrées ne sont pas pris pour des noms commerciaux', () => {
  const r = analyze(friandise('Carne, cereali. Additivi: vitamina A 1000, umidita 18, Conservanti. Componenti analitici: proteina 39'), rex);
  assert.deepEqual(r.composition.additifsCommerciaux, []);
});

test('point de vigilance : il nomme les substances ajoutées inconnues', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const r = analyze({ source: 'opff', name: 'Friandises pour chat', categoriesTags: ['en:cat-treats'], ingredientsText: 'Saumon (48%), glycérine. Additifs technologiques : Aubygel TPF 43, Protain Na 107' }, moka);
  const v = pointsFiche(r).vigilances.find((x) => /substances? ajoutées? que nous ne connaissons pas/i.test(x.titre));
  assert.ok(v && /Aubygel TPF 43/.test(v.texte));
});
