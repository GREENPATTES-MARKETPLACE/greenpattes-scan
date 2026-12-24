// Âge annoncé sur l'étiquette (séance du 24/12/2026, 21 h 47, méthode 2.26-provisoire) :
// fiches réelles d'Open Pet Food Facts relues avec des profils de chiot, chaton, adulte et animal âgé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, stadeDeVie, stadeConvient } from '../src/scoring/engine.js';

const aliment = (name, species, extra = {}) => ({ source: 'opff', code: '3000000000101', name, brand: 'X', species, family: 'alimentation', ingredientsText: 'viande de poulet 40 %, riz, graisse de poulet, minéraux', analysis: { protein: 30, fat: 14, moisture: 9 }, ...extra });
const alertesAge = (r) => (r.compatibility || []).filter((l) => l.sujet === 'age' && l.type === 'alerte');
const ligneAge = (r) => r.pourAnimal.lignes.find((l) => l.titre === 'Son âge');

test('« adult dog puppy », « Adult Cats & Kittens », « Adult/Junior » : jeunes et adultes, aucune alerte d\'âge', () => {
  for (const [nom, espece] of [['Ultra premium direct sensitive adult dog puppy lamb', 'chien'], ['Turkey Sardine & Beef For Adult Cats & Kittens', 'chat'], ['Adult/Junior Regal\'Stick à l\'agneau', 'chien']]) {
    const p = aliment(nom, espece);
    assert.equal(stadeDeVie(p, 'alimentation'), 'jeuneEtAdulte', nom);
    for (const ageMonths of [3, 48, 130]) {
      const r = analyze(p, { name: 'Rex', species: espece, ageMonths });
      assert.equal(alertesAge(r).length, 0, `${nom} ${ageMonths}`);
      assert.equal(ligneAge(r).etat, 'ok');
      assert.match(ligneAge(r).texte, /Prévu pour les jeunes et les adultes/);
    }
  }
});

test('un aliment pour chiot reste signalé pour un chien adulte', () => {
  const r = analyze(aliment('Croquettes chiot au poulet', 'chien'), { name: 'Rex', species: 'chien', ageMonths: 48 });
  assert.equal(alertesAge(r).length, 1);
  assert.match(alertesAge(r)[0].text, /jeunes animaux en croissance/);
});

test('« Mother & Babycat » : la mère et ses chatons, pas « pour adultes » (catégorie mal remplie)', () => {
  const p = aliment('Mother & Babycat', 'chat', { categories: 'Adult cat food, Wet cat food' });
  assert.equal(stadeDeVie(p, 'alimentation'), 'jeuneEtAdulte');
  assert.equal(alertesAge(analyze(p, { name: 'Mimi', species: 'chat', ageMonths: 4 })).length, 0);
});

test('« Royal Canin » dans le nom ne fait plus croire que le produit est pour chien', () => {
  const p = aliment('Royal Canin Mother & Babycat', undefined);
  delete p.species;
  const r = analyze(p, { name: 'Mimi', species: 'chat', ageMonths: 4 });
  assert.equal(r.species, 'chat');
  assert.ok(!(r.compatibility || []).some((l) => /destiné au chien/.test(l.text)));
});

test('« ageing 12+ » se lit comme senior', () => {
  const p = aliment('Mini ageing 12+', 'chien');
  assert.equal(stadeDeVie(p, 'alimentation'), 'senior');
  assert.equal(alertesAge(analyze(p, { name: 'Rex', species: 'chien', ageMonths: 48 })).length, 1);
  assert.equal(alertesAge(analyze(p, { name: 'Papy', species: 'chien', ageMonths: 150 })).length, 0);
});

test('mots des jeunes en d\'autres langues, et « cachorro » prudent (« chien » au Brésil)', () => {
  for (const nom of ['Pienso cachorros', 'Welpen Lamm', 'Sterilized cucciolo', 'Premier Golden Filhote', 'Babydog Milk']) assert.equal(stadeDeVie(aliment(nom, 'chien'), 'alimentation'), 'jeune', nom);
  assert.equal(stadeDeVie(aliment('Ração para cachorro adulto', 'chien'), 'alimentation'), 'adulte');
  assert.equal(stadeDeVie(aliment('Alimento cachorro senior', 'chien'), 'alimentation'), 'senior');
});

test('jeunes et adultes : convient à tous les âges pour les alternatives', () => {
  for (const age of [3, 48, 130]) assert.equal(stadeConvient('jeuneEtAdulte', age), true);
});
