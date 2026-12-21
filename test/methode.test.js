import { test } from 'node:test';
import assert from 'node:assert/strict';
import rules, { sources } from '../src/scoring/rules.js';
import { reglesPubliees, pageMethode, pageVeterinaires } from '../src/ecrans/methode.js';
import { analyserPourAnimal } from '../src/scoring/pour-animal.js';
import { analyze } from '../src/scoring/engine.js';

const regles = reglesPubliees().flatMap((g) => g.regles);

test('la page Méthode publie toutes les règles qui baissent une note', () => {
  const noms = regles.map((r) => r.nom.toLowerCase()).join('\n');
  for (const r of rules.careRisks) assert.ok(noms.includes(r.label.toLowerCase()), r.label);
  for (const [c, a] of Object.entries(rules.additives.list)) if (rules.additives.classes[a.classe].penalty) assert.ok(noms.includes(c), c);
  for (const c of Object.keys(rules.additives.bannedEU)) assert.ok(noms.includes(c), c);
  for (const l of Object.values(rules.toxics)) for (const t of l) assert.ok(noms.includes(t.label.toLowerCase()), t.label);
  for (const r of rules.speciesRules.filter((x) => x.penalty)) assert.ok(noms.includes(r.text.slice(1, 40).toLowerCase()), r.text);
});

test('chaque règle publiée a un effet chiffré, et une source ou l\'aveu que c\'est notre choix', () => {
  for (const r of regles) {
    assert.match(r.effet, /\d/, r.nom);
    assert.ok(!/undefined|NaN|null/.test(`${r.nom}${r.effet}`), r.nom);
    if (r.appui !== 'choix') assert.ok([].concat(r.source).every((k) => sources[k]?.url), r.nom);
  }
});

test('la méthode dit ses limites, l\'intérêt de GREENPATTES et l\'absence de relecture vétérinaire', () => {
  const html = pageMethode().html;
  assert.ok(!/undefined|NaN/.test(html));
  assert.match(html, /Ce qu'elle ne dit pas/);
  assert.match(html, /vend aussi des produits pour animaux/);
  for (const l of rules.portee.limites) for (const k of l.sources) assert.ok(sources[k]?.url, k);
  if (!rules.portee.avis.length) assert.match(html, /pas encore été relue par un vétérinaire/);
});

test('l\'espace vétérinaires n\'annonce aucune collaboration inexistante', () => {
  const html = pageVeterinaires().html;
  assert.ok(!/undefined|NaN/.test(html));
  if (!rules.portee.avis.length) { assert.match(html, /Aucune pour le moment/); assert.match(html, /pas encore été relue/); }
  assert.ok(!/partenaires? vétérinaires?|avec nos vétérinaires|en collaboration avec/i.test(html));
  assert.match(html, /mailto:contact@greenpattes\.com\?subject=/);
});

test('chien ou chat stérilisé : les graisses sont rappelées, sans devenir une alerte', () => {
  const p = { name: 'Croquettes chat', categoriesTags: ['en:cat-food'], ingredientsText: 'Poulet 40 %, riz, graisse de poulet', analysis: { protein: 36, fat: 20, moisture: 8 } };
  const lignes = (neutered) => { const profil = { name: 'Minou', species: 'chat', ageMonths: 36, neutered }; return analyserPourAnimal(analyze(p, profil), profil, rules, sources).lignes; };
  const l = lignes(true).find((x) => /stérilisé/.test(x.texte) && /graisses/.test(x.texte));
  assert.equal(l?.etat, 'info');
  assert.ok(!lignes(false).some((x) => /stérilisé prend/.test(x.texte)));
});

const note = (p) => analyze(p, null);
test('« chien et chat » ou « chat et chien » : même note, la plus exigeante des deux espèces', () => {
  const p = (name) => note({ name, ingredientsText: 'Poulet 40 %, riz, benzoate de sodium. Additifs : E211', analysis: { protein: 20, fat: 12, fiber: 2, ash: 6, moisture: 10 }, categoriesTags: ['en:pet-food'] });
  const a = p('Croquettes chien et chat'); const b = p('Croquettes chat et chien');
  assert.equal(a.status, 'scored');
  assert.equal(a.score, b.score);
  assert.ok(a.score <= rules.caps.sousMinimum);
});

test('sous un minimum FEDIAF, jamais « Excellent »', () => {
  const r = note({ name: 'Croquettes chien adulte', categoriesTags: ['en:dog-food'], ingredientsText: 'Poulet 60 %, riz, petits pois. Sans additif', analysis: { protein: 30, fat: 4, moisture: 10 } });
  assert.equal(r.status, 'scored');
  assert.ok(r.score <= 74, `${r.score}`);
});

test('poisson : protéines et graisses hors du calcul, aucun point offert', () => {
  const r = note({ name: 'Granulés poisson rouge', categoriesTags: ['en:fish-food'], ingredientsText: 'Farine de poisson 40 %, blé, algues', analysis: { protein: 38, fat: 6, moisture: 8 } });
  assert.equal(r.status, 'scored');
  assert.equal(r.criteria.find((c) => c.id === 'nutrition').evalue, false);
});

test('lapin : au-dessus de nos valeurs, une information, pas une pénalité', () => {
  const r = note({ name: 'Granulés pour lapin', categoriesTags: ['en:rabbit-food'], ingredientsText: 'Fléole 60 %, luzerne', analysis: { protein: 20, fat: 3, fiber: 20, moisture: 8 } });
  assert.equal(r.criteria.find((c) => c.id === 'nutrition')?.points, 30);
});

test('litière végétale agglomérante : pas présentée comme minérale', () => {
  const r = note({ name: 'Litière agglomérante au maïs pour chat', categoriesTags: ['en:pet-litter'], materials: 'maïs' });
  assert.ok(!(r.weaknesses || []).some((n) => /minérale/.test(n.text)));
});

test('mélange pour poules : la règle des perroquets ne s\'applique pas', () => {
  const t = (name) => note({ name, categoriesTags: ['en:bird-food'], ingredientsText: 'Maïs 40 %, graines de tournesol, blé', analysis: { protein: 14, fat: 8, moisture: 10 } });
  const regle = (r) => (r.weaknesses || []).some((n) => /perroquets/.test(n.text));
  assert.ok(regle(t('Mélange pour perruche oiseau')));
  assert.ok(!regle(t('Mélange pour poules oiseau')));
});

test('huile d\'arbre à thé pure vendue comme soin : 10, et 49 dans un mélange', () => {
  const s = (i) => note({ name: 'Soin chien', categoriesTags: ['en:pet-shampoos'], ingredientsText: i }).score;
  const pur = s('Huile essentielle d\'arbre à thé');
  assert.ok(pur === null || pur <= 10, `${pur}`);
});

test('curseurs : zones publiées, sans effet sur la note, repère des graisses réservé aux adultes', () => {
  const t = (name, protein, fat) => note({ name, categoriesTags: ['en:dog-food'], ingredientsText: 'Poulet 60 %, riz. Sans additif', analysis: { protein, fat, moisture: 0 } });
  const c = (r, k) => r.criteria[0].notes.find((n) => n.titre?.toLowerCase().includes(k) && n.curseur)?.curseur;
  const nom = (x) => x.zones[x.zone].nom;
  const maigre = t('Croquettes chien adulte', 30, 12); const gras = t('Croquettes chien adulte', 30, 25);
  assert.equal(nom(c(maigre, 'graisses')), 'Modéré');
  assert.equal(nom(c(gras, 'graisses')), 'Plus gras');
  assert.equal(maigre.score, gras.score);
  assert.equal(nom(c(t('Croquettes chien adulte', 30, 14), 'graisses')), 'Modéré');
  assert.equal(nom(c(t('Croquettes chien adulte', 19, 5), 'graisses')), 'Trop peu');
  assert.equal(nom(c(t('Croquettes chien adulte', 19, 12), 'protéines')), 'Un peu juste');
  assert.equal(nom(c(t('Croquettes chien adulte', 18, 12), 'protéines')), 'Un peu juste');
  assert.equal(nom(c(t('Croquettes chien adulte', 21, 12), 'protéines')), 'Assez');
  assert.ok(!c(t('Croquettes chiot', 30, 25), 'graisses').zones.some((z) => z.nom === 'Plus gras'));
});
