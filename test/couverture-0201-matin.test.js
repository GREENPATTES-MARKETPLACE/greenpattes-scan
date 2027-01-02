// Couverture du 02/01/2027 (9 h 49) : 1 491 fiches Open Pet Food Facts modifiées récemment (Royaume-Uni, Belgique,
// Pays-Bas, Pologne, Portugal). Émulsifiants non nommés rangés avec les substances ajoutées, quelques ingrédients reconnus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { changelog } from '../src/scoring/versions.js';
import rules from '../src/scoring/rules.js';

const fiche = (texte, species = 'chien') => analyze({ source: 'opff', name: 'Produit', brand: 'X', species, family: 'alimentation', ingredientsText: texte }, null);
const additifs = (r) => r.composition.additifs.map((a) => a.id);
const inconnus = (r) => r.composition.lignes.filter((l) => !l.reconnu).map((l) => l.nom);
const idDe = (mot) => fiche(`poulet 40%, ${mot}, riz`).composition.lignes.find((l) => l.nom !== 'poulet' && l.nom !== 'riz')?.id ?? null;

test('émulsifiants sans nom : une substance ajoutée non détaillée, pas un ingrédient inconnu', () => {
  for (const mot of ['émulsifiants', 'emulsifiers', 'Emulgatoren', 'emulsionantes', 'emulsionanti']) {
    const r = fiche(`poulet 40%, riz, ${mot}`);
    assert.deepEqual(inconnus(r), [], mot);
    const a = r.composition.additifs.find((x) => x.id === 'emulsifiants');
    assert.ok(a, mot);
    assert.equal(a.anonyme, true);
    assert.match(a.role, /ne dit pas lesquels/);
  }
});

test('émulsifiant nommé : seul le nom précis reste', () => {
  for (const t of ['poulet 40%, riz. Emulsifiants: lécithine de soja', 'poulet 40%, riz, lécithine (émulsifiant)']) {
    const r = fiche(t);
    assert.ok(additifs(r).includes('lecithine'), t);
    assert.ok(!additifs(r).includes('emulsifiants'), t);
  }
});

test('ingrédients reconnus dans des entrées existantes', () => {
  const attendu = {
    herbs: 'cat-herbes', 'mixed herbs': 'cat-herbes', 'getrocknete Chicoréwurzel': 'chicoree', 'raíz de achicoria seca': 'chicoree',
    'albahaca seca': 'arome-plante', 'ortiga seca': 'arome-plante', 'polvo de rosa mosqueta': 'fruit', Maisschrot: 'cereale', Maaisschrot: 'cereale',
  };
  for (const [mot, id] of Object.entries(attendu)) assert.equal(idDe(mot), id, mot);
});

test('« Natural ingredients » reste inconnu : trop vague pour dire ce que c\'est', () => {
  assert.deepEqual(inconnus(fiche('Chicken, Salmon 7.5%, Pork, Minerals, Yeast, Natural ingredients')), ['Natural ingredients']);
});

test('aucun effet annoncé dans les nouveaux textes, version 2.83 dans l\'historique', () => {
  const r = fiche('poulet 40%, riz, émulsifiants');
  const role = r.composition.additifs.find((x) => x.id === 'emulsifiants').role;
  assert.doesNotMatch(role, /prévien|trait|soulag|guéri|santé|;/i);
  assert.equal(rules.version, '2.83-provisoire');
  assert.ok(changelog.some((v) => v.version === rules.version && v.date === rules.date));
});
