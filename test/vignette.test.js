import { test } from 'node:test';
import assert from 'node:assert/strict';
import { vignetteProduit } from '../src/ui.js';

test('vignette : illustration de l\'espèce toujours présente, photo par-dessus si elle existe', () => {
  const avec = vignetteProduit('https://exemple.test/a.jpg', 'chat');
  assert.match(avec, /class="vignette-vide"/);
  assert.match(avec, /illus-espece/);
  assert.match(avec, /<img src="https:\/\/exemple.test\/a.jpg"/);
  assert.match(avec, /onload="this.parentNode.classList.add\('chargee'\)"/);
  assert.match(avec, /onerror="this.remove\(\)"/);
  const sans = vignetteProduit('', 'lapin');
  assert.doesNotMatch(sans, /<img/);
  assert.match(sans, /illus-espece/);
});

test('vignette : adresse d\'image échappée, taille et classe appliquées', () => {
  const v = vignetteProduit('https://x.test/"><script>', 'chien', { taille: 88, classe: 'produit-image' });
  assert.doesNotMatch(v, /<script>/);
  assert.match(v, /class="vignette produit-image"/);
  assert.match(v, /--vignette:88px/);
});
