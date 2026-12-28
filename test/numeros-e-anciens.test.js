// Séance du 28/12, 3 h 49 : relevé de 2 841 fiches parmi les plus scannées en France, Allemagne, Royaume-Uni, Italie,
// Espagne, Belgique et Pologne (Open Pet Food Facts). « Vitamine D3 (E671) » et « E562 (sépiolite) » : anciens numéros
// de la directive 70/524/CEE, que l'appli ne connaissait pas. Surtout, un numéro E inconnu n'était dit nulle part :
// la fiche affichait « Rien à signaler parmi celles indiquées » sans le citer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText) => ({
  code: '0000000000000', name: 'Croquettes chat adulte', brand: 'Marque', categories: 'Croquettes pour chat',
  species: 'chat', family: 'alimentation', ingredientsText,
  analysis: { protein: 34, fat: 15, fiber: 3, ash: 7, moisture: 8 }, source: 'opff',
});
const base = 'poulet 40 %, riz 20 %, graisse de poulet, pulpe de betterave, huile de saumon. Additifs nutritionnels : ';

test('anciens numéros CE : vitamines A et D, sépiolite, reconnus', () => {
  const r = analyze(produit(`${base}vitamine A (E672) : 20000 UI, vitamine D3 (E671) : 1500 UI, E670. Additifs technologiques : E562 (sépiolite) : 5 g, E563.`), { species: 'chat', name: 'Mia' });
  assert.deepEqual(r.composition.additifsInconnus, []);
  const noms = r.composition.additifsAffiches.map((a) => a.nom).join(' | ');
  assert.match(noms, /Vitamines : A, D/);
  assert.match(noms, /argiles/i);
});

test('numéro E inconnu : cité, la note est limitée, jamais « rien de gênant »', () => {
  const sans = analyze(produit(`${base}vitamine A, vitamine D3, E306.`), { species: 'chat', name: 'Mia' });
  const avec = analyze(produit(`${base}vitamine A, vitamine D3, E306, E390.`), { species: 'chat', name: 'Mia' });
  assert.deepEqual(avec.composition.additifsInconnus, ['e390']);
  assert.ok(avec.score <= 74, `note ${avec.score}`);
  assert.ok(sans.score > 74, `note témoin ${sans.score}`);
  const textes = avec.criteria.flatMap((c) => c.notes).map((n) => n.text || '').join(' | ');
  assert.match(textes, /Nous ne savons pas ce qu'est : « E390 »/);
  assert.notEqual(avec.pourAnimal.verdict, 'ok');
  assert.match(JSON.stringify(avec.pourAnimal), /E390/);
  assert.ok(avec.composition.additifsAffiches.some((a) => a.nom === 'E390' && /pas dans notre liste/.test(a.role)));
});

test('quantités et vitamine E : pas des numéros E', () => {
  const r = analyze(produit(`${base}vitamine E 300 mg, E 50 mg, E306.`), { species: 'chat', name: 'Mia' });
  assert.deepEqual(r.composition.additifsInconnus, []);
});
