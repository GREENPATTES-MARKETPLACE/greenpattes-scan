// Fiche produit : qualités, points de vigilance, environnement (structure de Chloé, 21/12/2026).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { pointsFiche, pointsHtml } from '../src/ecrans/fiche-points.js';
import { pourAnimalHtml, environnementHtml, methodeHtml } from '../src/ecrans/fiche-blocs.js';

const p = (ingredientsText, plus = {}) => ({ source: 'opff', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText, analysis: { protein: 34, fat: 14, moisture: 8 }, ...plus });
const titres = (l) => l.map((x) => x.titre);

test('chaque point qui baisse la note est dans les points de vigilance, avec sa source', () => {
  for (const t of ['Céréales, viandes et sous-produits animaux (dont poulet 4 %), sucre, BHT', 'Poulet 30 %, riz, oignon', 'Maïs, blé, soja']) {
    const r = analyze(p(t), null); const { vigilances } = pointsFiche(r);
    for (const n of r.weaknesses.filter((x) => x.cle !== 'alerte' && x.cle !== 'noms')) assert.ok(vigilances.some((v) => v.texte && (v.texte.startsWith(n.text) || n.text.toLowerCase().endsWith(v.texte.toLowerCase()) || v.titre === n.titre)), n.text);
    assert.ok(vigilances.every((v) => v.titre && v.titre.length < 70));
  }
});

test('substance signalée : premier point de vigilance, dite une seule fois', () => {
  const { vigilances } = pointsFiche(analyze(p('Poulet 30 %, riz, ail'), null));
  assert.equal(vigilances[0].titre, 'Ail'); assert.match(vigilances[0].court, /toxique pour le chat/); assert.ok(vigilances[0].source);
  assert.equal(titres(vigilances).filter((t) => t === 'Ail').length, 1);
  const lavande = pointsFiche(analyze({ source: 'x', name: 'Lotion chat', species: 'chat', family: 'soins', ingredientsText: 'Eau, Glycérine, Decyl glucoside, Huile essentielle de lavande' }, null)).vigilances[0];
  assert.equal(lavande.titre, 'Huile essentielle de lavande');
});

test('fiche muette sur les substances ajoutées : dit dans les points de vigilance', () => {
  const v = pointsFiche(analyze(p('Poulet déshydraté 40 %, riz, graisse de poulet'), null)).vigilances;
  assert.ok(v.some((x) => x.titre === 'Substances ajoutées non indiquées' && /limitée à 74/.test(x.court) && /elle serait de/.test(x.texte)));
});

test('sans animal : pas d’encadré ; environnement : des faits, « Non indiqué » sinon ; ni « Score Santé » ni version', () => {
  const r = analyze(p('Poulet 30 %, riz'), null);
  assert.equal(pourAnimalHtml(r, null), '');
  assert.match(environnementHtml(r), /Fabrication[\s\S]*Non indiqué/);
  assert.match(environnementHtml(analyze(p('Poulet 30 %, riz', { manufacturingCountriesTags: ['en:france'], packaging: 'carton' }), null)), /Fabriqué en France[\s\S]*En carton/);
  assert.doesNotMatch(pointsHtml(r) + methodeHtml(r) + environnementHtml(r), /Score Santé|provisoire/);
});

test('note basse ou point de vigilance : l’encadré ne dit jamais « rien de gênant »', () => {
  const lapin = { name: 'Pompon', species: 'lapin' };
  const r = analyze({ source: 'opff', name: 'Muesli pour lapin', brand: 'X', species: 'lapin', family: 'alimentation', ingredientsText: 'Blé, maïs soufflé, graines de tournesol, mélasse', analysis: { protein: 12, fat: 9, fiber: 8, moisture: 10 } }, lapin);
  assert.notEqual(r.pourAnimal.verdict, 'ok');
  assert.ok(r.pourAnimal.lignes.some((l) => l.etat === 'verif' && /muesli|graisses/i.test(l.texte)));
});

test('rouge réservé à ce qui ne va pas : une simple information est dans « Bon à savoir »', () => {
  const r = analyze({ source: 'x', name: 'Laisse chien', species: 'chien', family: 'jouets', ingredientsText: 'Cuir, Rivets' }, null);
  const x = pointsFiche(r);
  assert.equal(x.vigilances.length, 0); assert.deepEqual(titres(x.infos), ['Petites pièces', 'PVC, phtalates, bisphénol']);
});

test('antiparasitaire jamais noté : la substance signalée est dite quand même', () => {
  const r = analyze({ source: 'greenpattes', name: 'Vinaigre répulsif', species: 'chien', family: 'soins', categories: 'Antiparasitaires naturels', ingredientsText: 'Vinaigre, Ail' }, null);
  assert.equal(r.status, 'medicine'); assert.equal(pointsFiche(r).vigilances[0].titre, 'Ail');
});

test('« céréales (4 % maïs, 4 % blé) » : les 4 % ne sont pas la part des céréales', () => {
  const r = analyze(p('Céréales (4% maïs, 4% blé, 4% riz), poulet 10 %'), null);
  assert.equal(r.composition.premier.percent, undefined);
});

test('graisses au-dessus du minimum : information neutre, jamais une qualité ; dites à un animal en surpoids', () => {
  const r = analyze(p('Poulet 30 %, riz'), { name: 'Mina', species: 'chat', ageMonths: 40, silhouette: 'surpoids' });
  const x = pointsFiche(r);
  assert.ok(!titres(x.qualites).some((t) => /graisses/i.test(t)));
  const g = x.infos.find((i) => i.titre === 'Graisses');
  assert.match(g.texte, /énergie/); assert.ok(g.source.url);
  assert.ok(titres(x.qualites).includes('Assez de protéines'));
  assert.ok(r.pourAnimal.lignes.some((l) => l.etat === 'verif' && /poids en trop/.test(l.texte)));
  const maigre = pointsFiche(analyze(p('Poulet 30 %, riz', { analysis: { protein: 34, fat: 4, moisture: 8 } }), null));
  assert.ok(titres(maigre.vigilances).includes('Graisses')); // sous le minimum : point de vigilance
});
