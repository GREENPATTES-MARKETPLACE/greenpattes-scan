import { test } from 'node:test';
import assert from 'node:assert/strict';
import rules from '../src/scoring/rules.js';
import { fill } from '../src/util.js';
import { mentionHtml } from '../src/ui.js';

test('mention obligatoire : même texte, seconde moitié d\'un seul tenant', () => {
  const texte = fill(rules.mentions.methode, { version: rules.version });
  const html = mentionHtml(texte);
  assert.match(html, /<span class="insecable">Ne remplace pas l&#39;avis d&#39;un vétérinaire<\/span>$/);
  const lu = html.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'");
  assert.equal(lu, texte);
});

test('mention sans tiret : texte échappé tel quel', () => {
  assert.equal(mentionHtml('a < b'), 'a &lt; b');
});
