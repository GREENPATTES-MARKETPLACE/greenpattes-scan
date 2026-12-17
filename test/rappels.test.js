// Rappels RappelConso : lecture du CSV officiel et index des produits pour animaux par code-barres.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireCsv, indexer, colonnes } from '../scripts/rappels.mjs';

// En-tête réel du jeu rappelconso-v2-gtin-trie (relevé le 17/12/2026), lignes fictives
const ENTETE = 'gtin;numero_fiche;categorie_produit;sous_categorie_produit;marque_produit;modeles_ou_references;motif_rappel;risques_encourus;liens_vers_les_images;lien_vers_la_liste_des_produits;lien_vers_la_fiche_rappel;date_publication;libelle;id';
const csv = [
  ENTETE,
  '3000000000017 3000000000024;2026-12-0001;alimentation;aliments pour animaux domestiques;Marque A;"Croquettes ""chien"" 2 kg";présence de salmonelles;salmonella;https://img;https://liste;https://rappel.conso.gouv.fr/fiche-rappel/1/Interne;2026-11-02;Croquettes chien;1',
  '3000000000031;2026-12-0002;alimentation;viandes;Marque B;Jambon;listeria;listeria;;;https://rappel.conso.gouv.fr/fiche-rappel/2/Interne;2026-11-03;Jambon;2',
  '3000000000048;2020-01-0003;alimentation;aliments pour animaux domestiques;Marque C;Pâtée;moisissures;;;;https://rappel.conso.gouv.fr/fiche-rappel/3/Interne;2020-01-10;Pâtée chat;3',
].join('\n');

test('CSV officiel : séparateur, guillemets, colonnes reconnues', () => {
  const lignes = lireCsv(csv);
  assert.equal(lignes.length, 3);
  assert.equal(lignes[0].modeles_ou_references, 'Croquettes "chien" 2 kg');
  const c = colonnes(lignes[0]);
  assert.equal(c.lien, 'lien_vers_la_fiche_rappel');
  assert.equal(c.titre, 'libelle');
  assert.equal(c.date, 'date_publication');
});

test('index : produits pour animaux récents seulement, chaque code-barres de la fiche', () => {
  const index = indexer(lireCsv(csv), Date.parse('2026-12-17'));
  assert.deepEqual(Object.keys(index).sort(), ['3000000000017', '3000000000024']);
  assert.equal(index['3000000000017'].motif, 'présence de salmonelles');
  assert.equal(index['3000000000017'].lien, 'https://rappel.conso.gouv.fr/fiche-rappel/1/Interne');
  assert.equal(index['3000000000017'].date, '2026-11-02');
});
