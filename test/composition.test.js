// Composition expliquée : ingrédients, substances ajoutées, sources, et aucune allégation de santé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules, { sources } from '../src/scoring/rules.js';
import { glossaire, glossaireSoins, additifs, groupes } from '../src/scoring/ingredients.js';
import { compositionHtml } from '../src/ecrans/fiche.js';

const an = (ingredientsText, plus = {}) => analyze({ source: 'opff', name: 'Croquettes pour chat', brand: 'X', categoriesTags: ['en:cat-food'], analysis: { protein: 38, fat: 15, fiber: 3, ash: 7, moisture: 8 }, ingredientsText, ...plus }, null);
const compo = (t, plus) => an(t, plus).composition;

test('glossaire : chaque texte est complet et chaque source existe', () => {
  for (const g of [...glossaire, ...glossaireSoins]) {
    assert.ok(g.nom && g.quoi && g.role, g.id);
    if (g.source) assert.ok(sources[g.source]?.url, `${g.id} : source ${g.source}`);
    if (g.groupe) assert.ok(groupes[g.groupe], g.id);
    if (g.note) assert.ok(sources[g.note.source]?.url, g.id);
  }
  for (const a of additifs) assert.ok(a.nom && a.role && sources[a.source]?.url, a.id);
  const ids = [...glossaire, ...glossaireSoins].map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('allégations : aucun bénéfice santé, aucune prévention ni traitement (règlement 767/2009, articles 11 et 13)', () => {
  const interdits = /soign|gu[ée]ri|pr[ée]vien|pr[ée]vention|\btraite|th[ée]rapeu|m[ée]dicin|immunit|anti-?inflamm|bon pour|b[ée]n[ée]fi|favoris|am[ée]lior|soutien|apais|renforc\w+ (les|la|le) (d[ée]fens|sant)|(peau|pelage|poil) (sain|brillant|[ée]clatant)|\bsant[ée]|vitalit|d[ée]tox/i;
  for (const x of [...glossaire, ...glossaireSoins, ...additifs]) assert.doesNotMatch([x.nom, x.quoi, x.role, x.precision].join(' '), interdits, x.id);
  assert.match(rules.texts.composition.avertissement, /ni une allégation de santé ni un conseil vétérinaire/);
});

test('ingrédients : ordre, quantité, catégorie, détail', () => {
  const c = compo('Viandes et sous-produits animaux (dont poulet 4 %), poulet déshydraté 32 %, maïs, pulpe de betterave, graisse de volaille, substances minérales');
  assert.deepEqual(c.lignes.map((l) => l.id), ['cat-viandes', 'proteine-animale-seche', 'cereale', 'betterave', 'graisse-animale', 'cat-mineraux']);
  assert.equal(c.lignes[0].categorie, true);
  assert.equal(c.lignes[0].percent, undefined); // 4 % : le poulet seulement, pas toute la catégorie
  assert.match(c.lignes[0].detail, /poulet 4 %/);
  assert.equal(c.lignes[1].percent, 32);
  assert.equal(c.categories.length, 2);
});

test('précision : une catégorie en tête de liste pèse plus qu’en fin de liste', () => {
  const debut = compo('Viandes et sous-produits animaux, riz, maïs, pois, carottes').precision;
  const fin = compo('Poulet, riz, maïs, pois, substances minérales').precision;
  assert.ok(fin > debut + 0.2, `${fin} / ${debut}`);
});

test('étiquette presque sans nom d’ingrédient : jamais « Excellent », et la fiche dit pourquoi', () => {
  const r = an('Viandes et sous-produits animaux, céréales, substances minérales, E102');
  assert.ok(r.score <= rules.composition.plafondImprecis.max);
  assert.notEqual(r.level.label, 'Excellent');
});

test('substances ajoutées : lues après « Additifs », avec leur fonction ; jamais prises pour des ingrédients', () => {
  const c = compo('Poulet 30 %, riz. Additifs (/kg) : Additifs nutritionnels : Vitamine A : 32120 UI, Vitamine E : 80 mg, sulfate de cuivre : 18,8 mg, oxyde de zinc : 68 mg, taurine 1000 mg. Antioxydants');
  assert.deepEqual(c.lignes.map((l) => l.id), ['viande', 'cereale']);
  const ids = c.additifs.map((a) => a.id);
  for (const x of ['vit-a', 'vit-e', 'cuivre', 'zinc', 'taurine', 'antioxydants']) assert.ok(ids.includes(x), x);
  assert.ok(c.additifs.every((a) => a.role && a.source?.url));
});

test('« sans colorants ni conservateurs » : rien n’est annoncé comme ajouté', () => {
  const c = compo('Poulet 30 %, riz. Sans colorants ni conservateurs ajoutés');
  assert.deepEqual(c.additifs, []);
});

test('additifs non renseignés : critère non compté, ni bonus ni malus', () => {
  const r = an('Poulet 30 %, riz, graisse de poulet');
  const c = r.criteria.find((x) => x.id === 'additifs');
  assert.equal(c.evalue, false);
  assert.equal(c.points, null);
  assert.ok(Number.isFinite(r.score) && r.score <= 100);
});

test('avis EFSA pour les animaux : colorants évalués sans pénalité, dioxyde de titane refusé dans l’UE', () => {
  const t = an('Poulet 30 %, riz, tartrazine', { additivesTags: ['en:e102'] });
  assert.equal(t.criteria.find((x) => x.id === 'additifs').points, 20);
  const d = an('Poulet 30 %, riz, colorant E171', { additivesTags: ['en:e171'] });
  assert.ok(d.score <= rules.caps.banned);
  assert.ok(d.alerts.some((a) => a.type === 'interdit' && /2021\/2090/.test(a.text)));
});

test('nutrition chien et chat : seuls les minimums publiés comptent, croissance comprise', () => {
  const pts = (analysis, name = 'Croquettes pour chat') => an('Poulet 30 %, riz', { analysis, name }).criteria.find((c) => c.id === 'nutrition');
  const riche = pts({ protein: 38, fat: 15, fiber: 9, ash: 11, moisture: 8 });
  assert.equal(riche.points, 30); // fibres et cendres : affichées, sans effet
  assert.ok(riche.notes.some((n) => n.type === 'info' && /Sans effet sur la note/.test(n.text)));
  assert.ok(pts({ protein: 25, fat: 15, moisture: 8 }, 'Croquettes pour chaton').points < pts({ protein: 25, fat: 15, moisture: 8 }).points);
});

test('soins : sans ingrédient évaluable, pas de note ; une substance signalée reste toujours signalée', () => {
  const s = (ingredientsText, name = 'Lotion pour chien') => analyze({ source: 'greenpattes', name, brand: 'X', species: 'chien', family: 'soins', ingredientsText }, null);
  const fleurs = s('Eau de source, Extrait d\'arôme de sirop d\'érable, Extraits d\'essences florales');
  assert.equal(fleurs.score, null);
  assert.deepEqual(fleurs.missing, ['soin']);
  assert.ok(s('Eau, Decyl glucoside, Glycérine, Benzoate de sodium').score > 0);
  assert.equal(s('Perméthrine, solvant, eau', 'Lotion pour chien et chat').score, 10);
});

test('relecture du 21/12 : bœuf n’est pas de l’œuf, vitamine E 300 mg n’est pas E300, étiquettes difficiles', () => {
  const ids = (t, plus) => compo(t, plus).lignes.map((l) => l.id);
  assert.deepEqual(ids('Bœuf frais 20 %, foie de bœuf, peau de bœuf, œuf en poudre'), ['viande', 'abats', 'peau-os', 'oeuf']);
  const v = an('Poulet 30 %, riz. Additifs : Vitamine E 320 mg, vitamine E 171 mg, antioxygènes', { additivesTags: ['en:e320'] });
  assert.ok(!v.alerts.some((a) => a.type === 'interdit'));
  assert.ok(!v.composition.additifs.some((a) => ['bha', 'dioxyde-titane'].includes(a.id)));
  assert.ok(v.composition.additifs.some((a) => a.id === 'antioxydants'));
  // Un ingrédient par ligne ; point utilisé comme virgule ; titre de recette ; additif collé
  assert.equal(compo('Poulet frais 26%\r\nAmidon de pomme de terre\r\nGraisse de volaille 3%\r\nGraine de lin 2%\r\nLevure de bière\r\nChlorure de sodium').lignes.length, 6);
  assert.equal(compo('céréales. huiles et graisses. sous produits d\'origine végétale').premier.id, 'cat-cereales');
  const r = compo('Au bœuf, à la tomate et au romarin : Viandes et sous-produits animaux (28%, dont 4% de bœuf), céréales.\nÀ la dinde : Viandes et sous-produits animaux (28%, dont 4% de dinde), céréales');
  assert.equal(r.premier.id, 'cat-viandes');
  assert.equal(r.premier.percent, 28);
  assert.equal(r.recettes, 2);
  assert.equal(r.lignes.length, 2);
  assert.deepEqual(ids('Agneau 56%, huile de lin 3a671 vitamine D3 200 U.I.'), ['viande', 'huile-vegetale']);
  assert.equal(compo('25 % de viande fraîche de sanglier, riz').lignes[0].nom, 'viande fraîche de sanglier');
  assert.equal(compo('Protéines végétales hydrolysées 4 %, levure hydrolysée').groupes.some((g) => g.id === 'animal'), false);
  // Contre-vérification : rien n'est annoncé qui ne soit cité, rien de cité n'est perdu
  assert.deepEqual(compo('Poulet 30 %, riz. Additifs : vitamine D3 200 UI, sélénométhionine 0,1 mg').additifs.map((a) => a.id).sort(), ['vit-d']);
  assert.deepEqual(ids('Céréales, légumes, levures. *38,5 % de croquettes au poulet dans le mélange final de ce produit pour chat'), ['cat-cereales', 'cat-legumes', 'levure']);
  assert.deepEqual(ids('Poulet, riz, contains no artificial flavours'), ['viande', 'cereale']);
  assert.ok(compo('Poulet 30 %, riz. Additifs : vitamine E (alpha-tocophérol) 80 mg, antioxygènes').additifs.some((a) => a.id === 'antioxydants'));
  assert.deepEqual(compo('Chicken 30 %, rice. No artificial colours or preservatives').additifs, []);
});

test('huile essentielle et profil chat : à vérifier, jamais « rien à signaler »', () => {
  const r = analyze({ source: 'opff', name: 'Baume pour chien, chat et cheval', brand: 'X', family: 'soins', species: 'chien', ingredientsText: 'Huile de coco, Cire d\'abeille, Glycérine, Huile essentielle de lavande' }, { name: 'Minou', species: 'chat' });
  assert.ok(r.compatibility.some((c) => c.type === 'verif' && /huile essentielle/.test(c.text) && c.source));
});

test('fiche : récapitulatif lisible, textes échappés, rien pour un accessoire', () => {
  const html = compositionHtml(an('Poulet 30 %, riz, <b>test</b>'));
  assert.match(html, /Composition expliquée/);
  assert.match(html, /À quoi ça sert/);
  assert.match(html, /Le plus présent<\/strong> : poulet \(30 %\)/);
  assert.doesNotMatch(html, /<b>test/);
  assert.equal(compositionHtml(analyze({ name: 'Collier pour chien', family: 'jouets', ingredientsText: 'Cuir' }, null)), '');
});
