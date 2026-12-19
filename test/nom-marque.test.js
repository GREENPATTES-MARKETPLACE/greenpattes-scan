import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanBrand, nomEtMarque, normalizeOff } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';
import { ligneProduit } from '../src/ecrans/favoris.js';

test('Marque en capitales remise en forme, sigles et écritures officielles gardés', () => {
  assert.equal(cleanBrand('CARREFOUR FRANCE'), 'Carrefour France');
  assert.equal(cleanBrand('PEDIGREE'), 'Pedigree');
  assert.equal(cleanBrand('ÉLÉGANCE'), 'Élégance');
  assert.equal(cleanBrand('N&D'), 'N&D');
  assert.equal(cleanBrand('HPM'), 'HPM');
  assert.equal(cleanBrand('IAMS'), 'IAMS');
  assert.equal(cleanBrand('GREENPATTES'), 'GREENPATTES');
  assert.equal(cleanBrand('edgard cooper'), 'Edgard Cooper');
  assert.equal(cleanBrand('Royal Canin, Mars'), 'Royal Canin');
});

test('Marque répétée en tête du nom retirée à l\'affichage seulement', () => {
  assert.deepEqual(nomEtMarque({ name: 'Whiskas Lamb Tin', brand: 'Whiskas' }), { nom: 'Lamb Tin', marque: 'Whiskas' });
  assert.deepEqual(nomEtMarque({ name: 'Royal Canin - Chat Adulte Stérilisé', brand: 'Royal Canin' }), { nom: 'Chat Adulte Stérilisé', marque: 'Royal Canin' });
  assert.deepEqual(nomEtMarque({ name: 'Royal Canin, Neutered satiety balance', brand: 'Royal Canin' }), { nom: 'Neutered satiety balance', marque: 'Royal Canin' });
  assert.deepEqual(nomEtMarque({ name: 'whiskas junior', brand: 'WHISKAS' }), { nom: 'Junior', marque: 'Whiskas' });
  // Nom qui n'est que la marque : marque masquée, nom gardé
  assert.deepEqual(nomEtMarque({ name: 'Wolf of Wilderness', brand: 'Wolf of Wilderness' }), { nom: 'Wolf of Wilderness', marque: '' });
  // Pas de coupure au milieu d'un mot, ni s'il ne reste qu'un chiffre ou un sigle
  assert.equal(nomEtMarque({ name: 'Whiskasdelight', brand: 'Whiskas' }).nom, 'Whiskasdelight');
  assert.equal(nomEtMarque({ name: 'Felix 4', brand: 'Felix' }).nom, 'Felix 4');
  assert.equal(nomEtMarque({ name: 'Friandises Dentastix', brand: 'Dentastix' }).nom, 'Friandises Dentastix');
  assert.deepEqual(nomEtMarque({ name: 'Croquettes', brand: '' }), { nom: 'Croquettes', marque: '' });
});

test('Poids collé en fin de nom retiré à l\'affichage (la quantité est affichée à part)', () => {
  assert.equal(nomEtMarque({ name: 'Royal Canin - Chat Adulte Stérilisé, Émincé en gelée 85G', brand: 'Royal Canin' }).nom, 'Chat Adulte Stérilisé, Émincé en gelée');
  assert.equal(nomEtMarque({ name: 'Ultima - Croquettes Pour Chat - 1,5KG', brand: 'Affinity' }).nom, 'Ultima - Croquettes Pour Chat');
  assert.equal(nomEtMarque({ name: 'Pro Plan Sterilised Dinde 400G', brand: 'Purina' }).nom, 'Pro Plan Sterilised Dinde');
  assert.equal(nomEtMarque({ name: 'Litière silice (5 l)', brand: '' }).nom, 'Litière silice');
  assert.equal(nomEtMarque({ name: 'Litiere silice 5 litres', brand: 'Auchan' }).nom, 'Litiere silice');
  // Fiche sans quantité déclarée : le poids du nom est la seule indication, il reste
  assert.equal(nomEtMarque({ name: 'Croquettes poulet 4 kg', brand: '' }, { garderPoids: true }).nom, 'Croquettes poulet 4 kg');
  // Nombre sans unité, ou nom réduit à rien : gardé
  assert.equal(nomEtMarque({ name: 'Regular Fit 32', brand: 'Royal Canin' }).nom, 'Regular Fit 32');
  assert.equal(nomEtMarque({ name: '500 g', brand: '' }).nom, '500 g');
  assert.equal(nomEtMarque({ name: 'Bentonite 100%', brand: '' }).nom, 'Bentonite 100%');
});

test('Le nom noté par le moteur garde la marque (espèce lue dans le nom inchangée)', () => {
  const p = normalizeOff({ code: '1', product_name: "Cat's Best Original", brands: "Cat's Best", categories_tags: ['en:pet-litter'], ingredients_text: 'Fibres végétales' }, 'opf');
  assert.equal(p.name, "Cat's Best Original");
  assert.equal(nomEtMarque(p).nom, 'Original');
  assert.equal(analyze(p, null).species, analyze({ ...p }, null).species);
});

test('Ligne de liste : nom sans la marque répétée, marque lisible en dessous', () => {
  const html = ligneProduit({ code: '4008429957116', name: 'Whiskas Lamb Tin', brand: 'WHISKAS', score: 84, species: 'chat' });
  assert.match(html, /<strong>Lamb Tin<\/strong>/);
  assert.match(html, /<small>Whiskas<\/small>/);
});

test('âge collé au chiffre : espace ajoutée (« 12mois » → « 12 mois »), mots voisins intacts', async () => {
  const { nomEtMarque } = await import('../src/data/normalize.js');
  assert.equal(nomEtMarque({ name: 'Kitten 12mois', brand: 'Royal Canin' }).nom, 'Kitten 12 mois');
  assert.equal(nomEtMarque({ name: 'Sec stérilisé 1an et +', brand: 'Whiskas' }).nom, 'Sec stérilisé 1 an et +');
  assert.equal(nomEtMarque({ name: 'Junior 2 mois', brand: 'X' }).nom, 'Junior 2 mois');
  assert.equal(nomEtMarque({ name: 'Recette 3ansonia', brand: 'X' }).nom, 'Recette 3ansonia');
});
