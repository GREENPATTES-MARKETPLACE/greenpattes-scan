// Allergies : mots composés (allemand, néerlandais), étiquettes du nord et de l'est de l'Europe (relecture du 25/12/2026, méthode 2.28).
// Cas tirés de fiches réelles d'Open Pet Food Facts où l'allergie n'était pas vue.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const base = { code: '1', name: 'Hundefutter', categoriesTags: ['en:dry-dog-food'], analysis: { protein: 26, fat: 15, fiber: 3, ash: 7, moisture: 9 } };
const chien = (allergie) => ({ name: 'Rex', species: 'chien', ageMonths: 48, allergies: [allergie] });
const etat = (texte, allergie, nom) => {
  const l = (analyze({ ...base, ...(nom ? { name: nom } : {}), ingredientsText: texte }, chien(allergie)).compatibility || []).filter((c) => c.sujet === 'allergie');
  return l.some((c) => c.type === 'alerte') ? 'alerte' : l.some((c) => c.type === 'verif') ? 'verif' : 'rien';
};

test('mots composés allemands : « Rinderhaut », « Frischhuhn », « Lachsöl », « Sojaöl », « Volleipulver »', () => {
  assert.equal(etat('Hühnerfleisch 60%, Rinderhaut, pflanzliche Nebenerzeugnisse, Mineralstoffe', 'boeuf'), 'alerte');
  assert.equal(etat('Gerste getrocknet, Frischhuhn (4 %), Mais getrocknet, Reis', 'poulet'), 'alerte');
  assert.equal(etat('41% Hühnerfleisch, Süßkartoffeln, Kartoffelmehl, Erbsen, Lachsöl', 'poisson'), 'alerte');
  assert.equal(etat('Reis, Tomaten, Sojaöl, Hefe', 'soja'), 'alerte');
  assert.equal(etat('Erbsen, Kartoffel, Volleipulver (2 %), Rübentrockenschnitzel', 'oeuf'), 'alerte');
  assert.equal(etat('Reis, Schweineleber, Karotten', 'porc'), 'alerte');
});

test('faux amis : pas d\'allergie inventée', () => {
  assert.equal(etat('Reis, Hühnerfleisch, Milchsäurebakterien, Karotten', 'lait'), 'rien');
  assert.equal(etat('Reis, Perlhuhn 40 %, Karotten', 'poulet'), 'rien');
  assert.equal(etat('Reis, Truthuhn 40 %, Karotten', 'poulet'), 'rien');
  assert.equal(etat('Lamm 40 %, Kartoffeln, Kokosmilch', 'lait'), 'rien');
  assert.equal(etat('Lamm 40 %, Kartoffeln, Buchweizen', 'ble'), 'rien');
  assert.equal(etat('Lamb 40%, butternut squash, peas', 'lait'), 'rien');
  assert.equal(etat('Peanuts (97.5%), palm oil', 'lait', 'Peamutt Butter'), 'rien');
  assert.equal(etat('Agneau 40 %, riz, recette maison', 'mais'), 'rien');
});

test('« weizenfrei », « getreidefrei » (sans blé, sans céréales) : jamais compté comme du blé', () => {
  assert.equal(etat('Lamm 40 %, Kartoffeln, Erbsen. Weizenfrei.', 'ble'), 'rien');
});

test('origine non précisée en un seul mot (« Geflügelprotein », « Fleischprotein ») : à vérifier, mot affiché tel qu\'écrit', () => {
  const r = analyze({ ...base, ingredientsText: 'Erbsen, Kartoffel, Geflügelprotein getrocknet (15 %), Rübentrockenschnitzel' }, chien('poulet'));
  const v = r.compatibility.find((c) => c.sujet === 'allergie');
  assert.equal(v.type, 'verif');
  assert.match(v.text, /« Geflügelprotein »/);
  assert.equal(etat('Gerste, Fleischprotein getrocknet, Reis', 'boeuf'), 'verif');
});

test('« Fleisch und tierische Nebenerzeugnisse » ne fait pas soupçonner du poisson (comme « viandes et sous-produits animaux »)', () => {
  assert.equal(etat('Fleisch und tierische Nebenerzeugnisse (4% Huhn), Mineralstoffe', 'poisson'), 'rien');
  assert.equal(etat('Viandes et sous-produits animaux (4 % poulet), substances minérales', 'poisson'), 'rien');
});

test('étiquettes norvégiennes, suédoises, polonaises, tchèques et croates', () => {
  assert.equal(etat('Vann, kylling (30%), tapiokastivelse', 'poulet'), 'alerte');
  assert.equal(etat('Kyckling 71%, Fasan 14%, Buljong 12%', 'poulet'), 'alerte');
  assert.equal(etat('Vann, tunfisk (40%), fiskeolje', 'poisson'), 'alerte');
  assert.equal(etat('Kjøtt og animalske biprodukter (hvorav 4% okse), mineraler', 'boeuf'), 'alerte');
  assert.equal(etat('Wołowina (44%), płatki ziemniaczane, hydrolizowane białko wieprzowe (5 %)', 'porc'), 'alerte');
  assert.equal(etat('maso a výrobky živočišného původu kuřecí 4%, mléko a výrobky mléčného původu', 'lait'), 'alerte');
  assert.equal(etat('Dehidrirana janjetina (40 %), riža (35 %)', 'agneau'), 'alerte');
  assert.equal(etat('Manzo 30%, riso 7%, granturco, polpa di barbabietola', 'mais'), 'alerte');
  assert.equal(etat('Chicken, Ground Whole Grain Corn, Soybean Meal, Dried Beet Pulp', 'soja'), 'alerte');
});
