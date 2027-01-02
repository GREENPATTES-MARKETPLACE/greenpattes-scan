// Séance du 26/12, 9 h 47 : un mot sur la préparation entre parenthèses n'est pas une précision (méthode 2.38-provisoire).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const ligne = (ing) => {
  const r = analyze({ source: 'opff', name: 'Croquettes pour chien', categoriesTags: ['en:dog-food'], ingredientsText: ing }, null);
  return r.composition.lignes[0];
};
const precision = (ing) => analyze({ source: 'opff', name: 'Croquettes pour chien', categoriesTags: ['en:dog-food'], ingredientsText: ing }, null).composition.precision;

test('« tierisches Protein (hydrolysiert) », « graisses animales (séchées) », « céréales (moulues) » : la parenthèse ne précise rien', () => {
  for (const ing of ['tierisches Protein (hydrolysiert), Reis', 'graisses animales (séchées), riz', 'céréales (séchées et moulues), poulet', 'animal fat (hydrolysed), rice', 'grassi animali (essiccati), riso', 'grasas animales (deshidratadas), arroz', 'dierlijke vetten (gedroogd), rijst', 'viandes et sous-produits animaux (fraîches, 4 %), riz']) {
    const l = ligne(ing);
    assert.ok(l.categorie, `${ing} : famille`);
    assert.equal(l.detailPrecis, false, ing);
  }
});

test('un nom entre parenthèses compte toujours en partie', () => {
  for (const ing of ['graisses animales (volaille), riz', 'viandes et sous-produits animaux (poulet 4 %), riz', 'tierisches Protein (Geflügel, hydrolysiert), Reis']) {
    assert.equal(ligne(ing).detailPrecis, true, ing);
  }
});

test('la précision de l\'étiquette baisse quand la parenthèse ne contient qu\'un mot de préparation', () => {
  const avecNom = precision('graisses animales (volaille), riz, maïs');
  const sansNom = precision('graisses animales (séchées), riz, maïs');
  assert.ok(sansNom < avecNom, `${sansNom} < ${avecNom}`);
});

test('Historique de la méthode : 2.38 décrite une fois', () => {
  assert.equal(changelog.filter((h) => h.version === '2.38-provisoire').length, 1);
  assert.ok(changelog.some((h) => h.version === rules.version));
});

test('protéines de plantes sans nom de plante, en allemand, italien, espagnol et néerlandais : reconnues, nom vague', () => {
  for (const nom of ['Pflanzenproteinisolat', 'pflanzliches Protein', 'proteine vegetali', 'proteínas vegetales', 'plantaardige eiwitten']) {
    const r = analyze({ source: 'opff', name: 'Croquettes pour chien', categoriesTags: ['en:dog-food'], ingredientsText: `Reis, ${nom}, Mais` }, null);
    const l = r.composition.lignes[1];
    assert.equal(l.id, 'cat-protplantes', nom);
    assert.ok(l.categorie, nom);
  }
  // une plante nommée reste un nom précis
  const r = analyze({ source: 'opff', name: 'Croquettes pour chien', categoriesTags: ['en:dog-food'], ingredientsText: 'Reis, Erbsenprotein' }, null);
  assert.ok(!r.composition.lignes[1].categorie);
});
