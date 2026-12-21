// Page Aide : questions regroupées, prix repris de la source unique, guillemets jamais coupés en fin de ligne.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pageAide } from '../src/ecrans/pages.js';
import { PRIX } from '../src/app/premium-api.js';

test('la page Aide couvre partage, classements, Premium, résiliation et suppression du compte', () => {
  const { html } = pageAide();
  for (const titre of ['Utiliser l\'appli', 'Notes et alertes', 'Compte et Premium']) assert.ok(html.includes(titre), titre);
  for (const q of ['Comment partager une fiche', 'Comment trouver les produits les mieux notés', 'Que contient Premium', 'Comment résilier Premium', 'Comment supprimer mon compte', 'Pourquoi certains produits n\'ont pas de note']) assert.ok(html.includes(q), q);
  assert.ok(html.includes(PRIX.mensuel.texte) && html.includes(PRIX.annuel.texte));
});

test('aucune espace ordinaire après « ni avant » / ? / : dans les réponses', () => {
  const { html } = pageAide();
  assert.doesNotMatch(html, /« | »| \?/);
});

test('insecables : guillemets, ponctuation haute, rien d\'autre', async () => {
  const { insecables } = await import('../src/util.js');
  assert.equal(insecables('Touchez « Scanner » : ok ? oui ! a ; b'), 'Touchez «\u00a0Scanner\u00a0»\u00a0: ok\u00a0? oui\u00a0! a\u00a0; b');
  assert.equal(insecables('https://exemple.fr 19 h 20'), 'https://exemple.fr 19 h 20');
  assert.equal(insecables('(1,5–5 %)'), '(1,5–\u20605\u00a0%)');
  assert.equal(insecables('1 an et + Medium +10kg'), '1 an et\u00a0+ Medium +10kg');
});

test('apostrophes : typographiques entre deux lettres seulement', async () => {
  const { apostrophes } = await import('../src/util.js');
  assert.equal(apostrophes("L'appli jusqu'à Hill's Œuf d'oie"), 'L\u2019appli jusqu\u2019à Hill\u2019s Œuf d\u2019oie');
  assert.equal(apostrophes("href='#/aide' 'cité' 5' x"), "href='#/aide' 'cité' 5' x");
});
