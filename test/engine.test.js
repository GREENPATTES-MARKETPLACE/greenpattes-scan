import { test } from 'node:test';
import assert from 'node:assert/strict';
import rules, { sources } from '../src/scoring/rules.js';
import { analyze, hasWord, norm, splitIngredients, detectSpecies, detectFamily, prepare, environmentFacts } from '../src/scoring/engine.js';

// Produits fictifs de test (aucune donnée réelle)
const croquettesChat = {
  code: '0000000000001',
  name: 'Croquettes poulet pour chat adulte',
  brand: 'Marque Test',
  categoriesTags: ['en:cat-food'],
  ingredientsText: 'Poulet déshydraté 32 %, riz, graisse de poulet, pulpe de betterave, huile de saumon, taurine, levure, vitamines, E306',
  analysis: { protein: 34, fat: 16, fiber: 2.5, ash: 7, moisture: 8 },
  description: 'Aliment complet pour chats adultes',
};
const profilChat = { name: 'Mina', species: 'chat', ageMonths: 36, allergies: [] };
const profilChien = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['poulet'] };

test('outils texte : mots entiers, accents, ingrédients', () => {
  assert.equal(norm('Bœuf Épicé'), 'boeuf epice');
  assert.ok(hasWord(norm('poulet, riz'), 'riz'));
  assert.ok(!hasWord(norm('ration complète'), 'rat'), '« rat » ne doit pas être trouvé dans « ration »');
  assert.ok(!hasWord(norm('volaille'), 'ail'), '« ail » ne doit pas être trouvé dans « volaille »');
  const ing = splitIngredients('Viande (poulet 20 %, dinde), riz 10,5 %, sel');
  assert.equal(ing.length, 3);
  assert.equal(ing[0].percent, 20);
  assert.equal(ing[1].percent, 10.5);
});

test('détection : espèce et famille', () => {
  assert.equal(detectSpecies(prepare(croquettesChat)), 'chat');
  assert.equal(detectSpecies(prepare({ name: 'Bouchées au lapin pour chat' })), 'chat', 'la saveur « lapin » ne doit pas devenir l\'espèce');
  assert.equal(detectSpecies(prepare({ name: 'Granulés pour lapin nain' })), 'lapin');
  assert.equal(detectSpecies(prepare({ name: 'Croquettes sans céréales pour chien' })), 'chien');
  assert.equal(detectFamily(prepare({ name: 'Litière agglomérante pour chat' })), 'litieres');
  assert.equal(detectFamily(prepare({ name: 'Friandises au saumon pour chat' })), 'friandises');
  assert.equal(detectFamily(prepare({ name: 'Shampooing doux pour chien' })), 'soins');
  assert.equal(detectFamily(prepare({ name: 'Balle en caoutchouc naturel' })), 'jouets');
  assert.equal(detectFamily(prepare(croquettesChat)), 'alimentation');
});

test('alimentation : un aliment complet correct obtient une note élevée et sourcée', () => {
  const r = analyze(croquettesChat, profilChat);
  assert.equal(r.status, 'scored');
  assert.ok(r.score >= 75, `score attendu ≥ 75, obtenu ${r.score}`);
  assert.equal(r.level.label, 'Excellent');
  assert.deepEqual(r.criteria.map((c) => c.max), [30, 50, 20]);
  const comptes = r.criteria.filter((c) => c.evalue); // un critère non renseigné n'est pas compté
  assert.equal(Math.round((comptes.reduce((s, c) => s + c.points, 0) / comptes.reduce((s, c) => s + c.max, 0)) * 100), r.score);
  assert.match(r.mentions.methode, /Méthode publique et sourcée, version 2\.2-provisoire — Ne remplace pas l'avis d'un vétérinaire/);
  assert.match(r.mentions.odbl, /contributeurs Open Pet Food Facts/);
  assert.match(r.scoreLine, /^Score Santé : \d+\/100 selon la méthode GREENPATTES Scan, version/);
});

test('règle 1 : substance toxique pour l\'espèce → alerte factuelle et score plafonné à 10', () => {
  const p = { ...croquettesChat, ingredientsText: croquettesChat.ingredientsText + ', huile essentielle d\'arbre à thé' };
  const r = analyze(p, profilChat);
  assert.equal(r.score <= rules.caps.toxic, true);
  const a = r.alerts.find((x) => x.type === 'toxique');
  assert.ok(a, 'alerte toxique attendue');
  assert.match(a.text, /arbre à thé/);
  assert.match(a.text, /le chat/);
  assert.ok(a.source && a.source.titre, 'l\'alerte cite sa source');
  assert.ok(r.capsApplied.includes('toxic'));
});

test('règle 1 : xylitol dans une friandise pour chien', () => {
  const r = analyze({ name: 'Biscuits pour chien', ingredientsText: 'Farine de blé, beurre de cacahuète, xylitol', analysis: { protein: 10, fat: 8 } }, null);
  assert.equal(r.family, 'friandises');
  assert.ok(r.score <= 10);
  assert.ok(r.alerts.some((a) => /xylitol/.test(a.text) && /le chien/.test(a.text)));
});

test('règle 1 : exception « pépins de raisin » ne déclenche pas d\'alerte raisin', () => {
  const r = analyze({ name: 'Croquettes pour chien', ingredientsText: 'Agneau 30 %, riz, extrait de pépins de raisin', analysis: { protein: 25, fat: 14 } });
  assert.ok(!r.alerts.some((a) => a.type === 'toxique'));
});

test('règle 1 : mention négative « sans ail » ne déclenche pas d\'alerte', () => {
  const r = analyze({ name: 'Pâtée pour chien, sans ail', ingredientsText: 'Bœuf 60 %, carottes, sans oignon', analysis: { protein: 10, fat: 6, moisture: 78 } });
  assert.ok(!r.alerts.some((a) => a.type === 'toxique'), JSON.stringify(r.alerts));
});

test('règle 2 : produit non destiné à l\'espèce du profil → « Non adapté à [nom] »', () => {
  const r = analyze(croquettesChat, profilChien);
  const line = r.compatibility.find((c) => c.type === 'alerte' && /pas à Rex/.test(c.text));
  assert.ok(line, JSON.stringify(r.compatibility));
});

test('règle 3 : médicament vétérinaire → pas de score, renvoi au vétérinaire', () => {
  const r = analyze({ name: 'Vermifuge comprimés chien', description: 'Médicament vétérinaire — AMM n° FR/V/0000000 0/0000', ingredientsText: 'principe actif' });
  assert.equal(r.status, 'medicine');
  assert.equal(r.score, null);
  assert.match(r.alerts[0].text, /vétérinaire/);
  assert.ok(r.alerts[0].source.url.includes('anmv'));
});

test('règle 4 : additif non autorisé dans l\'UE (éthoxyquine) → score plafonné à 24', () => {
  const r = analyze({ ...croquettesChat, ingredientsText: croquettesChat.ingredientsText + ', éthoxyquine' }, profilChat);
  assert.ok(r.score <= rules.caps.banned);
  assert.ok(r.alerts.some((a) => a.type === 'interdit' && a.source));
});

test('règle 5 : données insuffisantes → « En cours d\'analyse », pas de note', () => {
  const r = analyze({ name: 'Croquettes pour chat' });
  assert.equal(r.status, 'insufficient');
  assert.equal(r.score, null);
  assert.ok(r.alerts.some((a) => /En cours d'analyse/.test(a.text)));
  const r2 = analyze({ name: 'Croquettes pour chat', ingredientsText: 'Poulet, riz' }); // pas d'analyse
  assert.equal(r2.status, 'insufficient');
});

test('additifs : évaluations de l\'EFSA pour les animaux, avec source, jamais qualifiés de toxiques', () => {
  const r = analyze({ ...croquettesChat, ingredientsText: croquettesChat.ingredientsText + ', BHA, E321' }, profilChat);
  const add = r.criteria.find((c) => c.id === 'additifs');
  assert.equal(add.points, 20 - rules.additives.classes.nonetabli.penalty); // BHT ; le BHA est affiché sans effet
  for (const n of add.notes.filter((x) => x.type === 'moins')) {
    assert.match(n.text, /n'a pas pu dire s'il est sûr/);
    assert.doesNotMatch(n.text, /toxique/i);
    assert.ok(n.source);
  }
});

test('alimentation : herbivore — foin en premier valorisé, muesli pénalisé, vitamine C du cobaye', () => {
  const bon = analyze({ name: 'Granulés pour lapin', ingredientsText: 'Foin de fléole 40 %, luzerne, son de blé, minéraux', analysis: { protein: 14, fat: 3, fiber: 20, moisture: 10 } });
  const muesli = analyze({ name: 'Mélange muesli pour lapin', ingredientsText: 'Maïs soufflé, flocons de pois, graines de tournesol, foin, mélasse', analysis: { protein: 13, fat: 4, fiber: 8, moisture: 10 } });
  assert.ok(bon.score > muesli.score + 20, `${bon.score} vs ${muesli.score}`);
  const cobaye = analyze({ name: 'Granulés pour cobaye', ingredientsText: 'Foin 40 %, luzerne, son de blé', analysis: { protein: 16, fat: 3, fiber: 18 } });
  assert.ok(cobaye.weaknesses.some((w) => /Vitamine C/.test(w.text)));
});

test('alimentation : taurine non déclarée pour un aliment complet chat', () => {
  const r = analyze({ ...croquettesChat, ingredientsText: 'Poulet 30 %, riz, graisse de poulet' }, profilChat);
  assert.ok(r.infos.some((w) => /Taurine/.test(w.text) && w.source)); // information, sans effet sur la note
});

test('friandises : sucre pénalisé, sel affiché sans effet sur la note', () => {
  const r = analyze({ name: 'Friandises pour chien', ingredientsText: 'Farine de blé, sucre, sel, viandes et sous-produits animaux', analysis: { protein: 10, fat: 5 } });
  const c = r.criteria.find((x) => x.id === 'sucresSel');
  assert.equal(c.points, 20 - rules.treats.sugarPenalty);
});

test('soins : ingrédients à risque sourcés, biocide signalé', () => {
  const r = analyze({ name: 'Shampooing pour chien', ingredientsText: 'Aqua, sodium lauryl sulfate, parfum, methylisothiazolinone' });
  assert.equal(r.family, 'soins');
  const c = r.criteria.find((x) => x.id === 'risques');
  assert.equal(c.points, 60 - 20 - 10 - 8);
  assert.ok(c.notes.filter((n) => n.type === 'moins').every((n) => n.source));
  const sansParfum = analyze({ name: 'Shampooing pour chien', ingredientsText: 'Aqua, glycérine, sans parfum, coco-glucoside' });
  assert.equal(sansParfum.criteria.find((x) => x.id === 'risques').points, 60, '« sans parfum » n\'est pas pénalisé');
  const bio = analyze({ name: 'Spray répulsif pour chien', ingredientsText: 'Aqua, géraniol, alcool' });
  assert.ok(bio.alerts.some((a) => /ne vérifie pas s'il est efficace/.test(a.text)));
});

test('litières : agglomérante déconseillée pour le lapin, résineux pour les rongeurs', () => {
  const chat = analyze({ name: 'Litière agglomérante bentonite sans poussière pour chat' });
  const lapin = analyze({ name: 'Litière agglomérante bentonite pour lapin' }, { name: 'Pompon', species: 'lapin' });
  assert.equal(chat.status, 'scored');
  assert.ok(chat.score > lapin.score);
  assert.ok(lapin.weaknesses.some((w) => /forme des blocs/.test(w.text) && w.source));
  const pin = analyze({ name: 'Copeaux de pin pour rongeurs' });
  assert.ok(pin.weaknesses.some((w) => /pin, sapin, cèdre/.test(w.text)));
  const nonAgglo = analyze({ name: 'Litière végétale non agglomérante chanvre pour lapin' });
  assert.ok(!nonAgglo.weaknesses.some((w) => /forme des blocs/.test(w.text)));
});

test('jouets : matériaux et petites pièces', () => {
  const r = analyze({ name: 'Jouet souris en peluche avec plumes et grelot pour chat', description: 'Polyester, PVC' });
  assert.equal(r.family, 'jouets');
  assert.equal(r.score, null); // aucune source vétérinaire ne permet une note de santé
  assert.ok(r.constats.some((w) => /PVC/.test(w.text) && w.source));
  assert.ok(r.constats.some((w) => /Petites pièces/.test(w.text) && w.source));
  const ok = analyze({ name: 'Balle en caoutchouc naturel pour chien', description: 'Sans BPA ni phtalates' });
  assert.ok(!ok.constats.some((w) => /Bisphénol|Phtalates/.test(w.text)));
});

test('profil : allergie et âge minimum', () => {
  const r = analyze({ name: 'Croquettes pour chien', ingredientsText: 'Poulet 30 %, riz', analysis: { protein: 26, fat: 14 } }, profilChien);
  assert.ok(r.compatibility.some((c) => /poulet/.test(c.text) && /Rex/.test(c.text)));
  const r2 = analyze({ name: 'Croquettes pour chien senior, à partir de 7 ans', ingredientsText: 'Agneau 30 %, riz', analysis: { protein: 26, fat: 14 } }, { name: 'Filou', species: 'chien', ageMonths: 6 });
  assert.ok(r2.compatibility.some((c) => /à partir de 7 ans ; Filou a 6 mois/.test(c.text)), JSON.stringify(r2.compatibility));
  const r3 = analyze(croquettesChat, profilChat);
  assert.ok(r3.compatibility.some((c) => c.type === 'ok'));
});

test('le score est le même pour tous les profils de la même espèce', () => {
  const a = analyze(croquettesChat, profilChat);
  const b = analyze(croquettesChat, { name: 'Autre', species: 'chat', ageMonths: 120, allergies: ['poulet'] });
  assert.equal(a.score, b.score);
});

test('environnement : faits déclarés uniquement, aucune note', () => {
  const facts = environmentFacts(prepare({ packaging: 'Sachet recyclable, carton', labelsTags: ['fr:ab-agriculture-biologique'], manufacturingCountriesTags: ['en:france'] }));
  assert.ok(facts.includes('Emballage déclaré recyclable'));
  assert.ok(facts.includes('Label AB'));
  assert.ok(facts.includes('Fabriqué en France'));
  for (const f of facts) {
    assert.doesNotMatch(f, /(^|\s)[A-E](\s|$)/);
    assert.doesNotMatch(f, /note|impact/i);
  }
  const r = analyze(croquettesChat, profilChat);
  assert.ok(!('impact' in r) && !('ecoScore' in r));
});

test('le moteur suit rules.js (aucune valeur en dur)', () => {
  const custom = structuredClone(rules);
  custom.caps.toxic = 5;
  custom.version = '9.9-test';
  const p = { ...croquettesChat, ingredientsText: croquettesChat.ingredientsText + ', perméthrine' };
  const r = analyze(p, profilChat, custom, sources);
  assert.ok(r.score <= 5);
  assert.match(r.mentions.methode, /9\.9-test/);
});

test('méthode : chaque règle pénalisante cite une source existante', () => {
  const missing = [];
  const check = (key, where) => { if (!key || !sources[key]) missing.push(where); };
  for (const [sp, list] of Object.entries(rules.toxics)) list.forEach((t, i) => check(t.source, `toxics.${sp}[${i}]`));
  for (const [code, a] of Object.entries(rules.additives.list)) if (rules.additives.classes[a.classe].penalty > 0) check(a.source, `additives.${code}`);
  for (const [code, a] of Object.entries(rules.additives.bannedEU)) check(a.source, `bannedEU.${code}`);
  rules.careRisks.forEach((r, i) => check(r.source, `careRisks[${i}]`));
  rules.speciesRules.forEach((r) => check(r.source, `speciesRules.${r.id}`));
  rules.toys.badMaterials.forEach((r, i) => check(r.source, `toys.badMaterials[${i}]`));
  rules.toys.physicalRisks.forEach((r, i) => check(r.source, `toys.physicalRisks[${i}]`));
  for (const k of ['perfumeSource', 'dustSource', 'clumpingSource', 'softwoodSource']) check(rules.litter[k], `litter.${k}`);
  for (const [sp, ref] of Object.entries(rules.nutrition.bySpecies)) check(ref.source, `nutrition.${sp}`);
  Object.values(rules.treats.source).forEach((k) => check(k, 'treats'));
  Object.values(rules.composition.source).forEach((k) => check(k, 'composition'));
  Object.values(rules.care.source).forEach((k) => check(k, 'care'));
  assert.deepEqual(missing, []);
  for (const [k, s] of Object.entries(sources)) {
    assert.ok(s.titre && s.titre.length > 10, `source ${k} sans titre`);
    if (k !== 'methode') assert.match(s.url, /^https:\/\//, `source ${k} sans adresse`);
  }
});

test('méthode : version provisoire, niveaux et plafonds du cahier des charges, pas de note environnementale', () => {
  assert.match(rules.version, /provisoire/);
  assert.deepEqual(rules.levels.map((l) => [l.min, l.label]), [[75, 'Excellent'], [50, 'Bon'], [25, 'Médiocre'], [0, 'Mauvais']]);
  assert.deepEqual(rules.caps, { toxic: 10, banned: 24, doseInconnue: 49 });
  assert.ok(!('impact' in rules), 'aucun bloc de note environnementale');
  assert.doesNotMatch(JSON.stringify(rules), /comité vétérinaire|grades/i);
  const sums = Object.values(rules.families).filter((f) => !f.sansNote).map((f) => f.criteria.reduce((s, c) => s + c.max, 0));
  assert.ok(sums.every((s) => s === 100));
});

// Corrections issues de la relecture indépendante du 16/12
test('relecture : exceptions retirées partout (pépins de raisin répétés, beurre de cacao)', () => {
  const r = analyze({ name: 'Biscuits pour chien aux pépins de raisin', ingredientsText: 'Farine de riz, extrait de pépins de raisin, huile de pépins de raisin', analysis: { protein: 10, fat: 5 } });
  assert.ok(!r.alerts.some((a) => a.type === 'toxique'), JSON.stringify(r.alerts));
  const b = analyze({ name: 'Baume coussinets pour chien', ingredientsText: 'Beurre de karité, beurre de cacao, cire d\'abeille' });
  assert.ok(!b.alerts.some((a) => a.type === 'toxique'));
});

test('relecture : pas de verdict de compatibilité sans score', () => {
  const r = analyze({ name: 'Produit inconnu' }, profilChien);
  assert.ok(!r.compatibility.some((c) => c.type === 'ok'));
});

test('relecture : « destiné au chat », pas « à le chat »', () => {
  const r = analyze(croquettesChat, profilChien);
  assert.ok(r.compatibility.some((c) => /destiné au chat/.test(c.text)));
});

test('relecture : le score ne dépend pas du profil ; la contre-indication apparaît dans la compatibilité', () => {
  const litiere = { name: 'Litière agglomérante bentonite pour chat' };
  const a = analyze(litiere, { name: 'Pompon', species: 'lapin' });
  const b = analyze(litiere, profilChat);
  assert.equal(a.score, b.score);
  assert.ok(a.compatibility.some((c) => /Pompon/.test(c.text) && /forme des blocs/.test(c.text)));
});

test('relecture : additif interdit et toxique visibles dans la décomposition, plafond expliqué', () => {
  const r = analyze({ ...croquettesChat, ingredientsText: croquettesChat.ingredientsText + ', éthoxyquine' }, profilChat);
  assert.equal(r.criteria.find((c) => c.id === 'additifs').points, 0);
  const t = analyze({ name: 'Pipette pour chat', ingredientsText: 'Perméthrine, solvant, eau' }, profilChat);
  assert.ok(!t.strengths.some((s) => /Aucun ingrédient/.test(s.text)));
  assert.ok(t.infos.some((i) => /limitée à 10\/100/.test(i.text)));
});

test('relecture : notes plus justes pour muesli, graines, cobaye sans vitamine C ; protéines élevées non pénalisées', () => {
  const muesli = analyze({ name: 'Muesli pour lapin', ingredientsText: 'Maïs, blé, graines de tournesol, mélasse, foin', analysis: { protein: 12, fat: 4, fiber: 9, moisture: 10 } });
  assert.ok(muesli.score < 50, `muesli ${muesli.score}`);
  const graines = analyze({ name: 'Mélange de graines pour perruche', ingredientsText: 'Millet, alpiste, graines de tournesol, avoine', analysis: { protein: 13, fat: 8, fiber: 7 } });
  assert.ok(graines.score < 75, `graines ${graines.score}`);
  const thon = analyze({ name: 'Pâtée au thon pour chat', ingredientsText: 'Thon 70 %, bouillon, taurine', analysis: { protein: 14, fat: 2, fiber: 0.3, ash: 2, moisture: 78 } });
  assert.ok(!thon.weaknesses.some((w) => /Protéines/.test(w.text)));
});

// Corrections issues de la deuxième relecture (vrais produits)
test('relecture 2 : pluriels et viandes courantes reconnus comme premier ingrédient', () => {
  const a = analyze({ name: 'Croquettes pour chat', ingredientsText: 'Sardines entières crues (28%), maquereau, foie', analysis: { protein: 38, fat: 18 } });
  assert.ok(a.strengths.some((n) => /vient d'un animal/.test(n.text)));
  const b = analyze({ name: 'Treats for dogs', categoriesTags: ['en:dog-treats'], ingredientsText: 'Pork, wheat flour, sugar', analysis: { protein: 20, fat: 10 } });
  assert.ok(b.strengths.some((n) => /vient d'un animal/.test(n.text)));
  assert.ok(b.weaknesses.some((n) => /sucre ajouté : sucre/.test(n.text)), 'mot anglais traduit');
});

test('relecture 2 : une substance toxique pour l\'espèce du profil seulement ne change pas le score', () => {
  const p = { name: 'Friandises pour chien', ingredientsText: 'Bœuf 50 %, propylène glycol, sel', analysis: { protein: 25, fat: 10 } };
  const chien = analyze(p, { name: 'Rex', species: 'chien' });
  const chat = analyze(p, { name: 'Mina', species: 'chat' });
  assert.equal(chien.score, chat.score);
  assert.ok(chat.compatibility.some((c) => /Pour Mina/.test(c.text) && /propylène glycol/.test(c.text)));
});

test('relecture 2 : famille d\'après les étiquettes de catégorie (collier, spray)', () => {
  assert.equal(analyze({ name: 'Junior Halsband', categoriesTags: ['en:pet-collars-harnesses'] }).family, 'jouets');
  assert.equal(analyze({ name: 'Spray', categoriesTags: ['en:pet-fragrances-deodorizing-sprays'] }).family, 'soins');
});

test('relecture 2 : analyse invraisemblable → pas de note, donnée manquante expliquée', () => {
  const r = analyze({ name: 'Croquettes pour chien', ingredientsText: 'Poulet 30 %, riz', analysis: { protein: 2.7, fat: 12 } });
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('implausible'));
  const r2 = analyze({ name: 'Terrine pour chat', ingredientsText: 'Saumon 14 %, viandes' });
  assert.match(r2.missingText, /protéines et de graisses manquent/);
});

test('relecture 2 : mentions parasites retirées de la liste d\'ingrédients', () => {
  const r = analyze({ name: 'Pâtée pour chien', ingredientsText: 'Aliment complémentaire pour chiens adultes. Composition : Céréales*, viandes', analysis: { protein: 8, fat: 5, moisture: 80 } });
  assert.ok(r.infos.some((n) => /n'est pas d'origine animale : Céréales\./.test(n.text)), JSON.stringify(r.infos.map((w) => w.text)));
});

test('profil : stade de vie (chaton, senior)', () => {
  const p = { name: 'Croquettes chaton', categoriesTags: ['en:cat-food'], ingredientsText: 'Poulet 30 %, riz, taurine', analysis: { protein: 34, fat: 16 } };
  const adulte = analyze(p, { name: 'Moka', species: 'chat', ageMonths: 48 });
  assert.ok(adulte.compatibility.some((c) => /jeunes animaux/.test(c.text) && /4 ans/.test(c.text)));
  const jeune = analyze(p, { name: 'Moka', species: 'chat', ageMonths: 7 });
  assert.ok(jeune.compatibility.some((c) => c.type === 'ok'));
  const senior = analyze({ ...p, name: 'Croquettes chat senior' }, { name: 'Moka', species: 'chat', ageMonths: 7 });
  assert.ok(senior.compatibility.some((c) => /animaux âgés/.test(c.text)));
});

test('questionnaire : peau sensible, respiration, mâchonneur, gestation (le score ne change pas)', () => {
  const shampoing = { name: 'Shampooing pour chien', ingredientsText: 'Aqua, coco-glucoside, parfum' };
  const sans = analyze(shampoing, { name: 'Rex', species: 'chien' });
  const peau = analyze(shampoing, { name: 'Rex', species: 'chien', sante: ['peau'], gestation: 'true' });
  assert.equal(sans.score, peau.score);
  assert.ok(peau.compatibility.some((c) => /peau sensible/.test(c.text) && c.source));
  assert.ok(peau.compatibility.some((c) => c.type === 'info' && /gestation/.test(c.text)));
  const litiere = analyze({ name: 'Litière agglomérante bentonite parfumée lavande pour chat' }, { name: 'Mina', species: 'chat', sante: ['respiration'] });
  assert.ok(litiere.compatibility.some((c) => /respiratoires/.test(c.text)));
  const jouet = analyze({ name: 'Souris en peluche avec plumes pour chat', description: 'Polyester' }, { name: 'Mina', species: 'chat', machonneur: 'true' });
  assert.ok(jouet.compatibility.some((c) => /mâchonne/.test(c.text)));
  const friandise = analyze({ name: 'Friandises pour chien', ingredientsText: 'Poulet 50 %, sucre, riz', analysis: { protein: 30, fat: 10 } }, { name: 'Rex', species: 'chien', silhouette: 'surpoids' });
  assert.ok(friandise.compatibility.some((c) => /surpoids/.test(c.text)));
});

test('questionnaire par espèce : gabarit du chien, régime du reptile, type d\'eau du poisson', () => {
  const maxi = { name: 'Croquettes Maxi Adult pour chien grande race', ingredientsText: 'Poulet 30 %, riz', analysis: { protein: 26, fat: 14 } };
  assert.ok(analyze(maxi, { name: 'Pixel', species: 'chien', taille: 'mini' }).compatibility.some((c) => /petit gabarit/.test(c.text)));
  const chiot = { name: 'Croquettes Junior pour chien', ingredientsText: 'Poulet 30 %, riz', analysis: { protein: 28, fat: 15 } };
  assert.ok(analyze(chiot, { name: 'Titan', species: 'chien', taille: 'geant', ageMonths: 6 }).compatibility.some((c) => c.type === 'info' && /calcium/.test(c.text) && c.source));
  const insectes = { name: 'Aliment pour reptiles', categoriesTags: ['en:reptile-food'], ingredientsText: 'Insectes 40 %, luzerne', analysis: { protein: 30, fat: 8 } };
  assert.ok(analyze(insectes, { name: 'Caillou', species: 'reptile', regime: 'herbivore' }).compatibility.some((c) => /herbivore/.test(c.text)));
  const tropical = { name: 'Flocons pour poissons tropicaux', categoriesTags: ['en:fish-food'], ingredientsText: 'Poisson 40 %, céréales', analysis: { protein: 45, fat: 8 } };
  assert.ok(analyze(tropical, { name: 'Bulle', species: 'poisson', eau: 'froide' }).compatibility.some((c) => /eau douce froide/.test(c.text)));
});

// ---------- Selon ses besoins ----------
import { besoinsDuProfil, usageAnnonce } from '../src/scoring/engine.js';

test('besoins : déduits du profil, selon l\'espèce', () => {
  const chat = { species: 'chat', neutered: true, ageMonths: 100, silhouette: 'surpoids', sante: ['urinaire', 'bouleDePoils', 'coeur'] };
  assert.deepEqual(besoinsDuProfil(chat), ['senior', 'sterilise', 'surpoids', 'bouleDePoils', 'urinaire']); // « cœur » n'est pas proposé pour le chat
  assert.deepEqual(besoinsDuProfil({ species: 'chien', ageMonths: 6, taille: 'geant' }), ['junior', 'grandGabarit']);
  assert.deepEqual(besoinsDuProfil({ species: 'chien', sexe: 'male', gestation: 'true' }), []);
  assert.deepEqual(besoinsDuProfil({ species: 'poisson' }), []);
  assert.deepEqual(besoinsDuProfil(null), []);
});

test('besoins : usage lu sur l\'étiquette (nom, catégories), jamais dans les ingrédients', () => {
  assert.deepEqual(usageAnnonce({ name: 'Croquettes chat stérilisé saumon', categories: 'Aliments pour chats' }, 'sterilise'), ['sterilise']);
  assert.deepEqual(usageAnnonce({ name: 'Royal Canin Urinary Care', categories: 'Cat food' }, 'urinaire'), ['urinary care']);
  // « peau de saumon » dans une friandise n'annonce pas un usage « peau sensible »
  assert.deepEqual(usageAnnonce({ name: 'Friandises peau de saumon', categories: 'Dog treats' }, 'peau'), []);
  // un mot présent seulement dans les ingrédients ne compte pas
  assert.deepEqual(usageAnnonce({ name: 'Croquettes chien adulte', categories: 'Dog food', ingredientsText: 'poulet, riz, extrait pour la digestion' }, 'digestion'), []);
  // un soin peut annoncer l'usage « peau »
  assert.deepEqual(usageAnnonce({ name: 'Shampooing peau sensible pour chien', categories: 'Shampooings pour chiens' }, 'peau'), ['peau sensible']);
});

test('besoins : chaque besoin vétérinaire renvoie à la source réglementaire', () => {
  assert.ok(rules.besoins.avertissement.includes('vétérinaire'));
  assert.ok(sources[rules.besoins.sourceVeterinaire]?.url);
  for (const [id, b] of Object.entries(rules.besoins.liste)) {
    assert.ok(b.label && b.usage && b.mots.length && b.recherche.length && b.familles.length, id);
  }
});

test('espèce : la marque « Royal Canin » ne fait pas d\'un aliment pour chaton un aliment pour chien', () => {
  assert.equal(detectSpecies(prepare({ name: 'Kitten', brand: 'Royal Canin', categories: 'Dry pet food' })), 'chat');
});

test('environnement : emballage décrit en texte libre par le vendeur', () => {
  assert.deepEqual(environmentFacts(prepare({ packaging: 'sac triple PE' })), ['Emballage en plastique']);
  assert.ok(environmentFacts(prepare({ packaging: 'Barquette PP, opercule aluminium' })).includes('Emballage en métal'));
  assert.deepEqual(environmentFacts(prepare({ packaging: 'Sachet zip refermable' })), ['Emballage déclaré : Sachet zip refermable']);
  const long = environmentFacts(prepare({ packaging: 'x'.repeat(200) }))[0];
  assert.ok(long.length <= 'Emballage déclaré : '.length + 80 && long.endsWith('…'));
  assert.deepEqual(environmentFacts(prepare({ packaging: 'en:bag' })), []); // étiquettes techniques jamais affichées
  // Allégations génériques du vendeur jamais reprises (directive UE 2024/825)
  for (const t of ['Sachet éco-conçu', 'Emballage durable', 'Sachet green', 'Sachet biodégradable', 'Sachet zéro déchet']) {
    assert.deepEqual(environmentFacts(prepare({ packaging: t })), [], t);
  }
});
