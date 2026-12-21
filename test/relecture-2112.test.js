// Points trouvés par la relecture indépendante du 21/12/2026 (séance de 15 h 47).
import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, origineDe } from '../src/scoring/engine.js';
import { pointsFiche } from '../src/ecrans/fiche-points.js';
import { formatAliment, motsPresents, filtrerResultats, especesResultats } from '../src/data/recherche.js';
import { sourcesHtml } from '../src/ecrans/recherche.js';
import { MENU } from '../src/data/rayons.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 108, weightKg: 30, allergies: ['poulet'], machonneur: 'true' };
const ligne = (r, titre) => r.pourAnimal.lignes.filter((l) => l.titre === titre);

test('un aliment rangé avec des accessoires reste un aliment, sans verdict rassurant', () => {
  const croquettes = analyze({ source: 'opf', name: 'Royal Canin Labrador Junior 1kg', categoriesTags: ['en:animal-feed', 'en:dog-and-cat-food', 'en:dry-food-for-dogs', 'en:live-plant-and-animal-material-and-accessories-and-supplies'] }, rex);
  assert.equal(croquettes.family, 'alimentation');
  assert.notEqual(croquettes.pourAnimal.verdict, 'ok');
  assert.equal(analyze({ source: 'opff', name: 'sport dog', categoriesTags: ['en:large', 'en:toy'], ingredientsText: 'poultry by-product meal, wheat' }).family, 'alimentation');
  assert.equal(analyze({ source: 'opf', name: 'Balle', categoriesTags: ['en:dog-toy-balls'] }).family, 'jouets');
  assert.equal(analyze({ source: 'opf', name: 'Gamelle inox', categoriesTags: ['en:pet-food-bowls'] }).family, 'jouets');
});

test('accessoire : une matière absente ou inconnue interdit « Rien de gênant »', () => {
  const a = (ingredientsText, name = 'Collier pour chien') => analyze({ source: 'greenpattes', name, species: 'chien', family: 'jouets', ingredientsText }, { ...rex, machonneur: null }).pourAnimal.verdict;
  assert.equal(a('Coton'), 'ok');
  assert.equal(a('Coton, Porte et fermetures'), 'partiel');
  assert.equal(a(''), 'partiel');
});

test('jouet et animal qui mâchonne : à vérifier', () => {
  const r = analyze({ source: 'greenpattes', name: 'Balle en caoutchouc', species: 'chien', family: 'jouets', ingredientsText: 'Caoutchouc naturel 100 %' }, rex);
  assert.equal(r.pourAnimal.verdict, 'verif');
});

test('mode d’emploi et numéro de lot : jamais des ingrédients', () => {
  const r = analyze({ source: 'opff', name: 'Croquettes chien', species: 'chien', ingredientsText: 'protéines de volaille déshydratées, maïs, riz. MODE D\'EMPLOI.\' voirtab/eau. Numéro de lot et d\'identifiant usine, à utiliser de préférence avant: voirsur l\'emballage.', analysis: { protein: 30, fat: 11 } });
  assert.deepEqual(r.composition.lignes.map((l) => l.nom), ['protéines de volaille déshydratées', 'maïs', 'riz']);
  // Colonnes mélangées à la lecture : la recette continue après la consigne, rien n'est coupé
  const m = analyze({ source: 'opff', name: 'Croquettes chat', species: 'chat', ingredientsText: 'Viande 36%, riz, à utiliser de préférence avant: petits pois (9%), saumon (5%)', analysis: { protein: 30, fat: 11 } });
  assert.ok(m.composition.lignes.some((l) => /saumon/.test(l.nom)));
});

test('un ingrédient non reconnu n’est pas compté comme « appelé par son nom »', () => {
  const r = analyze({ source: 'opff', name: 'Croquettes chien', species: 'chien', ingredientsText: 'poulet 30 %, maïs, riz, zblorg', analysis: { protein: 30, fat: 15 } });
  const q = pointsFiche(r).qualites.find((x) => /^Étiquette/.test(x.titre));
  assert.equal(q.titre, 'Étiquette plutôt claire'); assert.equal(q.valeur, '3 sur 4');
});

test('litière : « Adjuvants : conformes à la législation » n’est pas un ingrédient', () => {
  const r = analyze({ source: 'opf', name: 'Litière', categoriesTags: ['en:pet-litter'], ingredientsText: 'Gel de silice 100%, Adjuvants : conformes à la législation en vigueur' });
  assert.equal(r.composition.lignes.length, 1);
});

test('soins : polysorbate, sel et oxyde de zinc bien expliqués', () => {
  const l = analyze({ source: 'releve', name: 'Mousse chat', species: 'chat', family: 'soins', ingredientsText: 'Aqua, Polysorbate 20, Sodium Chloride, Potassium Sorbate, Zinc Oxide' }).composition.lignes;
  assert.deepEqual(l.map((x) => x.id), ['s-eau', 's-tensio', 's-sel', 's-conserv', 's-zinc']);
});

test('soin au mélange non détaillé : pas de « rien à signaler », et les ingrédients à surveiller restent dits', () => {
  const b = analyze({ source: 'releve', name: 'Baume chien', species: 'chien', family: 'soins', ingredientsText: 'Cera alba, Tocopherol, Calendula', melange: 'huiles végétales' }, rex);
  assert.equal(ligne(b, 'Ce qu\'il doit éviter')[0].etat, 'inconnu');
  const z = analyze({ source: 'greenpattes', name: 'Crème solaire chien', species: 'chien', family: 'soins', ingredientsText: 'Base lavante douce, Oxyde de zinc' });
  assert.equal(z.score, null); assert.ok(pointsFiche(z).vigilances.some((v) => v.titre === 'Oxyde de zinc'));
});

test('parfum d’ambiance : pas un soin, pas de note', () => {
  const r = analyze({ source: 'greenpattes', name: 'Spray oiseaux – parfum d’ambiance', species: 'oiseau', family: 'soins', ingredientsText: 'Eau, Alcool dénaturé, Huile essentielle de lavandin, Huile essentielle de citron, Limonène' });
  assert.equal(r.score, null); assert.deepEqual(r.missing, ['ambiance']);
});

test('recherche : un shampoing pour humains n’est pas un produit pour animal', () => {
  const m = (o) => analyze({ source: 'opf', ...o }).missing || [];
  assert.ok(m({ name: 'Shampooing Antipelliculaire', brand: 'X' }).includes('notPet'));
  assert.ok(!m({ name: 'Shampooing chien', brand: 'Biogance' }).includes('notPet'));
  assert.ok(!m({ name: 'Litière végétale' }).includes('notPet'));
  assert.ok(!m({ name: 'Gamelle inox' }).includes('notPet'));
});

test('format : croquettes ou pâtée d’après les protéines quand la fiche ne dit rien', () => {
  const f = (protein, extra = {}) => formatAliment({ name: 'Poulet', categoriesTags: ['en:dog-food'], analysis: { protein, ...extra } });
  assert.equal(f(27), 'sec'); assert.equal(f(8.5), 'humide'); assert.equal(f(16), null);
  assert.equal(f(7, { moisture: 14.5 }), null); // friandise sèche : l'humidité déclarée prime
  assert.equal(formatAliment({ name: 'Granulés', categoriesTags: ['en:rabbit-food'], analysis: { protein: 13 } }), 'sec');
});

test('recherche : seules les sources des fiches affichées sont citées', () => {
  assert.doesNotMatch(sourcesHtml([{ source: 'releve' }]), /Open Pet Food Facts|greenpattes/);
  assert.match(sourcesHtml([{ source: 'opff' }, { source: 'greenpattes' }]), /ODbL.*greenpattes\.com/);
});

test('rayon « Alimentation » : la première liste ne prétend pas tout contenir', () => {
  for (const r of MENU.flatMap((a) => a.rayons)) if (r.sous[0].cat) assert.notEqual(r.sous[0].libelle, 'Tout');
});

test('chien : un ingrédient animal en premier est une information, pas une qualité ; chat : une qualité', () => {
  const q = (species) => pointsFiche(analyze({ source: 'opff', name: 'Croquettes', species, ingredientsText: 'poulet 40 %, riz, maïs', analysis: { protein: 30, fat: 15 } })).qualites.some((x) => /ingrédient animal/.test(x.titre));
  assert.equal(q('chien'), false); assert.equal(q('chat'), true);
});

test('recherche : tous les mots, sans confondre « chat » et « achat », avec les étiquettes anglaises', () => {
  assert.ok(motsPresents('croquettes chat', 'Purizon en:dry-cat-food'));
  assert.ok(!motsPresents('chat', 'Bon d’achat'));
  assert.ok(!motsPresents('', 'tout'));
});

test('filtre d’espèce : un produit « chien et chat » est trouvé pour les deux', () => {
  const liste = [{ species: 'chien', especes: ['chien', 'chat'] }, { species: 'chien', especes: ['chien'] }];
  assert.equal(filtrerResultats(liste, { espece: 'chat' }).length, 1);
  assert.deepEqual(especesResultats(liste).map((e) => e.n), [2, 1]);
});

test('pays écrit en anglais : nom français', () => {
  assert.equal(origineDe({ origins: 'United States' }).ingredients, 'États-Unis');
});
