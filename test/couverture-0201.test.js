// Couverture du 02/01/2027 (matin) : ingrédients italiens, allemands et espagnols relevés sur 1 400 fiches Open Pet Food Facts
// modifiées récemment (France, Italie, Allemagne, Espagne). Ils entrent dans des entrées existantes, sans changer les règles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const fiche = (species, ingredientsText, family = 'alimentation', profil = null) =>
  analyze({ source: 'opff', name: 'Produit', brand: 'X', species, family, ingredientsText }, profil);
const lignes = (r) => r.composition?.lignes || [];
const inconnus = (r) => lignes(r).filter((l) => !l.reconnu).map((l) => l.nom);
const idDe = (texte, species = 'chien') => lignes(fiche(species, `poulet 40%, ${texte}, riz`)).find((l) => l.nom !== 'poulet' && l.nom !== 'riz')?.id ?? null;

test('« olio », « grassi », « Fette », « grasas », « fats » seuls : la catégorie « huiles et graisses »', () => {
  for (const mot of ['olio', 'oli', 'grassi', 'Fette', 'grasas', 'fats', 'vetten', 'olej', 'oleje', 'tłuszcze']) {
    assert.equal(idDe(mot, 'chat'), 'cat-gras', mot);
  }
  // Les noms précis restent précis, et les constituants analytiques courts ne sont pas pris pour la catégorie
  assert.equal(idDe('olio di pesce', 'chat'), 'huile-poisson');
  assert.notEqual(idDe('Fett', 'chat'), 'cat-gras');
  assert.notEqual(idDe('fat', 'chat'), 'cat-gras');
});

test('fiche italienne « olio, grassi » : plus d\'ingrédient inconnu', () => {
  const r = fiche('chat', 'Cereali, carne 28%, salmone 4%, tonno 4%, proteine vegetali, olio, grassi, sottoprodotti di origine vegetale, piselli essiccati 4%, minerali, lieviti 0,06%');
  assert.deepEqual(inconnus(r), []);
});

test('ingrédients allemands, italiens et espagnols rangés dans la bonne entrée', () => {
  const attendu = {
    Karotte: 'legume', pomodori: 'legume', Wildlachs: 'poisson', 'Baccalà': 'poisson', Amarant: 'cereale', Ei: 'oeuf',
    Bohne: 'legumineuse', Bohnenmehl: 'legumineuse', Flohsamen: 'psyllium', 'Flohsamen-Wegerich': 'psyllium',
    'getrocknete schwarze Johannisbeeren': 'fruit', 'extracto de granada': 'fruit', 'Fibra di pisello': 'fibre-pois', 'cáscara de guisante': 'fibre-pois',
    'dente di leone essiccato': 'arome-plante', 'foglie di lampone essiccate': 'arome-plante', 'extracto de té verde': 'arome-plante',
    'olio di cartamo': 'huile-vegetale', 'aceite de nabina': 'huile-vegetale', rumine: 'abats', Euter: 'abats',
    'körniger Frischkäse': 'lait', dextrosa: 'sucre', 'sal yodada': 'sel',
  };
  for (const [mot, id] of Object.entries(attendu)) assert.equal(idDe(mot), id, mot);
});

test('des feuilles de framboisier ne sont pas comptées comme un fruit', () => {
  assert.equal(idDe('foglie di lampone essiccate', 'chat'), 'arome-plante');
});

test('« Ei » et « baccalà » comptent pour les allergies à l\'œuf et au poisson', () => {
  const profil = (allergie) => ({ name: 'Milo', species: 'chien', ageMonths: 48, allergies: [allergie] });
  const alerte = (r) => (r.compatibility || []).some((c) => c.type === 'alerte');
  const base = { code: '1', name: 'Croquettes chien adulte', categoriesTags: ['en:dry-dog-food'], analysis: { protein: 26, fat: 15, fiber: 3, ash: 7, moisture: 9 } };
  assert.ok(alerte(analyze({ ...base, ingredientsText: 'Wildlachs 36,5%, Geflügel 24%, Kartoffelstärke, Ei (getrocknet), Mineralstoffe' }, profil('oeuf'))), 'œuf');
  assert.ok(alerte(analyze({ ...base, ingredientsText: 'Baccalà 92%, fecola di patate 3,7%, sale 0,2%' }, profil('poisson'))), 'poisson');
  // Sans l'allergène : pas d'alerte
  assert.ok(!alerte(analyze({ ...base, ingredientsText: 'Rind 60%, Kartoffelstärke, Mineralstoffe' }, profil('oeuf'))));
});

test('textes des nouveaux ingrédients : ce qu\'ils sont, sans effet annoncé', () => {
  const r = fiche('chien', 'Wildlachs 40%, Amarant, Flohsamen, dente di leone, extracto de té verde, Ei');
  for (const l of lignes(r)) assert.doesNotMatch(`${l.quoi} ${l.role}`, /prévien|traite|soulage|guéri|protège|renforce|favorise|soutient/i, l.nom);
});
