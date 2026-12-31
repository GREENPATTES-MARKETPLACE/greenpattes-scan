// Blocs de la fiche produit, écrits pour quelqu'un qui n'y connaît rien :
// l'essentiel en mots simples d'abord, le détail et la source juste derrière.
import rules from '../scoring/rules.js';
import { levelFor } from '../scoring/engine.js';
import { esc, icones, avatar } from '../ui.js';
import { lignePoint } from './fiche-points.js';

const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const lienSource = (s) => (s ? `<span class="source">Source : ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.court)}</a>` : esc(s.court)}</span>` : '');
const pluriel = (n, mot, mots = `${mot}s`) => `${n} ${n > 1 ? mots : mot}`;
const pourcent = (n) => `${String(n).replace('.', ',')} %`;
const ETATS = { ok: ['ok', 'Bien'], attention: ['alerte', 'Attention'], verif: ['info', 'À vérifier'], info: ['info', 'À savoir'], inconnu: ['aide', 'On ne sait pas'] };
const icone = (etat) => `<span class="etat etat-${etat}" role="img" aria-label="${ETATS[etat][1]}">${icones[ETATS[etat][0]]}</span>`;
const ligne = (x) => `<li>${icone(x.etat)}<p>${x.titre ? `<strong>${esc(x.titre)}</strong>` : ''}<span>${esc(x.texte)}</span>${lienSource(x.source)}</p></li>`;

export const noteHtml = (n) => `<li class="note-${n.type}"><span class="puce-note">${n.type === 'plus' ? icones.plus : n.type === 'moins' ? icones.moins : icones.info}</span><span>${esc(n.text)} ${lienSource(n.source)}</span></li>`;

const illisible = (r) => r.missing?.some((m) => ['unreadable', 'notPet', 'sansNote', 'lot'].includes(m));

// ---------- Pour l'animal enregistré ----------
// Ce qui demande de l'attention d'abord. Ce qui va est résumé en une ligne, avec le détail au toucher.
function lignesAnimal(lignes) {
  const ordre = ['attention', 'verif', 'inconnu', 'info'];
  // Les remarques d'une même rubrique se suivent, la rubrique la plus importante d'abord
  const rang = (x) => (x.etat === 'ok' ? ordre.length : ordre.indexOf(x.etat));
  const rubrique = (x) => Math.min(...lignes.filter((y) => y.titre === x.titre && y.etat !== 'ok').map(rang));
  const premiere = (x) => lignes.findIndex((y) => y.titre === x.titre);
  // « Pas de blé » reste à côté de « Contient du poisson » : une même rubrique n'est pas à la fois à lire et « rien à signaler »
  const ouvertes = new Set(lignes.filter((x) => x.etat !== 'ok').map((x) => x.titre));
  const aLire = lignes.filter((x) => ouvertes.has(x.titre)).sort((x, y) => rubrique(x) - rubrique(y) || premiere(x) - premiere(y) || rang(x) - rang(y));
  const bien = lignes.filter((x) => !ouvertes.has(x.titre));
  const liste = (l) => `<ul class="lignes-etat">${l.map((x, i) => (i && l[i - 1].titre === x.titre ? ligne({ ...x, titre: '' }) : ligne(x))).join('')}</ul>`;
  if (!aLire.length || bien.length < 2) return liste([...aLire, ...bien]);
  return `${liste(aLire)}<details class="animal-bien"><summary>${icone('ok')}<span><strong>Vérifié, rien à signaler</strong><small>${esc(bien.map((x, i) => (i ? x.titre.toLowerCase() : x.titre)).join(', '))}</small></span><span class="chevron">${icones.chevron}</span></summary>${liste(bien)}</details>`;
}
export function pourAnimalHtml(r, profil) {
  const a = r.pourAnimal;
  if (!profil || !a) return ''; // pas d'animal enregistré : rien (demande de Chloé, 21/12/2026)
  return `<section class="carte pour-animal pa-${a.verdict}" id="t-compat" aria-labelledby="t-animal">
    <div class="animal-tete">${avatar(profil, 44)}<div><h2 id="t-animal">${esc(a.titre)}</h2><p>Analyse faite d'après son profil. <a href="#/animaux/${esc(profil.id)}">Voir son profil</a></p></div></div>
    ${lignesAnimal(a.lignes)}
  </section>`;
}

// ---------- Ce qu'il y a dedans ----------
function ligneIngredient(l) {
  const role = l.role.split(/\. |;/)[0].replace(/\.$/, '');
  // Substance signalée pour l'espèce (30/12) : en rouge, renvoi à l'alerte, sans la fonction habituelle de l'ingrédient
  const s = l.signale;
  const sousTitre = s ? `Substance signalée pour ${s.article}` : !l.reconnu ? 'Nous ne connaissons pas encore cet ingrédient' : l.categorie ? (l.detail ? 'On sait en partie ce que c\'est' : 'On ne sait pas exactement ce que c\'est') : role;
  const pourquoi = s ? `<div><dt>Pourquoi c'est signalé ?</dt><dd>${esc(s.texte)} Voir aussi « Les points de vigilance ». ${lienSource(s.source)}</dd></div>` : '';
  const detail = s && !l.reconnu ? `<dl>${pourquoi}</dl>` : l.reconnu ? `<dl>
      ${pourquoi}<div><dt>C'est quoi ?</dt><dd>${esc(l.quoi)} ${lienSource(l.source)}</dd></div>
      ${s ? '' : `<div><dt>À quoi ça sert ?</dt><dd>${esc(l.role)}</dd></div>`}
      ${l.detail ? `<div><dt>Ce que précise l'étiquette</dt><dd>${esc(l.detail)}</dd></div>` : ''}
      ${l.note ? `<div><dt>Ce que disent les études</dt><dd>${esc(l.note.texte)} ${lienSource(l.note.source)}</dd></div>` : ''}</dl>`
    : '<p>Nous préférons ne rien en dire plutôt que de nous tromper.</p>';
  return `<li><details class="ingredient">
    <summary><span class="ing-rang g-${l.groupe || 'autre'}" aria-hidden="true">${l.rang}</span>
      <span class="ing-texte"><strong>${l.nomFr ? `<span lang="${esc(l.langue)}">${esc(majuscule(l.nom))}</span> <span class="ing-fr">(${esc(l.nomFr)})</span>` : esc(majuscule(l.nom))}</strong><small${s ? ' class="ing-signale"' : l.categorie ? ' class="ing-vague"' : ''}>${esc(sousTitre)}</small></span>
      ${Number.isFinite(l.percent) ? `<span class="ing-pc">${pourcent(l.percent)}</span>` : ''}<span class="chevron">${icones.chevron}</span></summary>
    <div class="ing-detail">${detail}</div></details></li>`;
}

function additifsHtml(c) {
  const T = rules.texts.composition;
  if (!c.additifs.length) return `<p class="sous">${esc(c.additifsConnus ? T.additifsNonReconnus : T.additifsAbsents)}</p>`;
  const familles = [...new Set(c.additifsAffiches.map((a) => a.familleLabel))];
  return familles.map((f) => `<h4>${esc(f)}</h4><ul class="additifs">${c.additifsAffiches.filter((a) => a.familleLabel === f).map((a) => `<li><strong>${esc(a.nom)}</strong><span>${esc(a.role)} ${lienSource(a.source)}</span></li>`).join('')}</ul>`).join('');
}

const VISIBLES = 6;
export function compositionHtml(r) {
  const c = r.composition;
  if (!c?.lignes.length || illisible(r)) return '';
  const aliment = ['alimentation', 'friandises'].includes(r.family);
  const T = rules.texts.composition;
  // Le texte ne contient que les constituants analytiques et les additifs : aucun ingrédient à lister (« 40 kcal » n'en est pas un)
  if (r.missing?.includes('ingredients')) {
    if (!aliment || !c.additifs.length) return '';
    return `<details class="repli composition" open><summary>Ce qu'il y a dedans<span>Liste manquante</span>${icones.chevron}</summary>
    <p class="sous">${esc(T.sansListeAjouts)}</p>
    <h3>Ce qui a été ajouté à la recette</h3>${additifsHtml(c)}
    <p class="sous petit">${esc(T.avertissement)}</p>
  </details>`;
  }
  const n = c.lignes.length;
  const liste = (l) => l.map(ligneIngredient).join('');
  const legende = c.groupes.map((g) => `<li class="g-${g.id}">${g.nb} ${esc(g.nb > 1 ? g.pluriel : g.label)}</li>`).join('');
  return `<details class="repli composition"${r.status === 'scored' ? '' : ' open'}><summary>Ce qu'il y a dedans<span>${pluriel(n, 'ingrédient')}</span>${icones.chevron}</summary>
    <p class="sous">${c.recettes > 1 ? `Ce produit a ${c.recettes} recettes. Nous détaillons la première. ` : ''}${esc(aliment && n > 1 ? T.ordre : T.ordreSoin)}</p>
    ${legende ? `<ul class="legende" aria-label="Répartition des ingrédients">${legende}</ul>` : ''}
    <ol class="ingredients">${liste(c.lignes.slice(0, VISIBLES))}</ol>
    ${n > VISIBLES ? `<details class="ing-suite"><summary>${n - VISIBLES > 1 ? `Voir les ${n - VISIBLES} autres ingrédients` : 'Voir le dernier ingrédient'}</summary><ol class="ingredients">${liste(c.lignes.slice(VISIBLES))}</ol><button type="button" class="replier">Replier la liste</button></details>` : ''}
    ${aliment ? `<h3>Ce qui a été ajouté à la recette</h3>${additifsHtml(c)}` : ''}
    <p class="sous petit">${esc(T.avertissement)}</p>
  </details>`;
}

// ---------- Matières (accessoires) ----------
export function matieresHtml(r) {
  const m = r.matieres || [];
  const S = r.sourcesMatieres || {};
  const liste = m.length
    ? `<ul class="matieres">${m.map((x) => `<li><p><strong>${esc(x.nom)}</strong> ${x.typeLabel === x.nom ? '' : `<span class="etiq etiq-${x.type}">${esc(x.typeLabel)}</span>`}${x.recycle ? ' <span class="etiq etiq-recycle">Recyclé, selon le vendeur</span>' : x.reutilise ? ' <span class="etiq etiq-recycle">Réutilisé, selon le vendeur</span>' : ''}</p><p>${esc(x.texte)} ${lienSource(x.source)}</p>${x.plus.map((y) => `<p>${esc(y.texte)} ${lienSource(y.source)}</p>`).join('')}${x.id === 'cuir' ? `<p>${esc(rules.texts.chrome)} ${lienSource(S.chrome6)}</p>` : ''}</li>`).join('')}</ul>`
    : '<p class="sous">La fiche ne dit pas en quoi il est fait. Regardez l\'étiquette.</p>';
  const autres = r.autresMatieres?.length ? `<p class="sous">Aussi indiqué, que nous ne savons pas encore expliquer : ${esc(r.autresMatieres.join(', '))}.</p>` : '';
  return `<section class="points" aria-label="En quoi est-il fait ?"><h2>En quoi est-il fait ?</h2>${m.length || !autres ? liste : ''}${autres}</section>`;
}

// ---------- Environnement : des faits déclarés, jamais une note (directive (UE) 2024/825) ----------
export function environnementHtml(r) {
  const o = r.origine;
  const S = r.sourcesMatieres || {};
  const m = r.matieres || [];
  const faits = r.environment.filter((f) => f !== o.fabrication);
  const emballage = faits.filter((f) => /emballage|vrac|recharge/i.test(f));
  const autres = faits.filter((f) => !emballage.includes(f));
  const L = [];
  const inconnu = (icone, titre) => L.push({ icone, titre, valeur: 'Non indiqué', court: 'Regardez l\'emballage' });
  if (o.fabrication) L.push({ icone: 'lieu', titre: 'Fabrication', court: o.fabrication }); else inconnu('lieu', 'Fabrication');
  if (r.family !== 'jouets') {
    if (o.ingredients || o.details.length) L.push({ icone: 'lieu', titre: 'Origine des ingrédients', court: o.ingredients || `${o.details.length} ingrédients détaillés, selon le vendeur`, html: o.details.length ? `<ul class="faits">${o.details.map((d) => `<li>${esc(majuscule(d.nom))} : ${esc(d.origine)}</li>`).join('')}</ul>` : '' });
    else inconnu('lieu', 'Origine des ingrédients');
  }
  if (emballage.length) L.push({ icone: 'emballage', titre: 'Emballage', court: emballage.map((f, i) => { const t = f.replace(/^Emballage (déclaré )?(: )?/, ''); return i ? t : majuscule(t); }).join(', ') }); else inconnu('emballage', 'Emballage');
  for (const f of autres) L.push({ icone: 'label', titre: f.split(' : ')[0], court: f.split(' : ')[1] || 'Déclaré sur la fiche' });
  // 31/12 : fiche qui ne dit rien (fabrication, origine, emballage) → une seule ligne au lieu de trois « Non indiqué »
  if (r.family !== 'jouets' && L.length && L.every((p) => p.valeur === 'Non indiqué')) L.splice(0, L.length, { icone: 'lieu', titre: 'Fabrication, origine, emballage', valeur: 'Non indiqué', court: 'La fiche n\'en dit rien. Regardez l\'étiquette.' });
  if (r.family === 'jouets') {
    const fin = m.some((x) => x.id === 'graines') ? rules.texts.recyclagePlante : m.some((x) => x.id === 'electronique') ? rules.texts.recyclagePile : m.some((x) => x.id === 'carton') ? rules.texts.recyclageCarton : rules.texts.recyclage;
    const sansSource = [rules.texts.recyclagePile, rules.texts.recyclagePlante].includes(fin);
    const recycle = m.filter((x) => x.recycle || x.reutilise);
    if (recycle.length) L.unshift({ icone: 'tri', titre: 'Matières recyclées ou réutilisées', court: `${recycle.map((x) => x.nom).join(', ')}, selon le vendeur` });
    L.push({ icone: 'tri', titre: 'Quand il est usé', court: fin === rules.texts.recyclage ? 'Pas dans le bac jaune, demandez à votre commune' : fin === rules.texts.recyclagePile ? 'En magasin ou en déchetterie' : fin === rules.texts.recyclageCarton ? 'Le carton seul va avec les papiers' : 'Demandez à votre commune', texte: fin, source: sansSource ? null : S.bacJaune });
  }
  return `<section class="points points-faits" aria-label="Environnement"><h2>Ce que dit la fiche</h2><ul>${L.map((p) => lignePoint(p)).join('')}</ul>
    <p class="sous petit">Ces informations sont affichées telles qu'elles sont déclarées. Elles ne changent pas la note. En Europe, un label environnemental doit être certifié : nous donnons donc des faits, pas de note. ${lienSource(S.directiveVerte)}</p></section>`;
}

// ---------- Pourquoi cette note ? ----------
export function methodeHtml(r) {
  const lien = '<a class="lien-secondaire" href="#/methode">Lire toute la méthode</a>';
  if (r.status !== 'scored') return `<details class="repli"><summary>Méthode de notation${icones.chevron}</summary><p>${r.status === 'medicine' ? 'Les médicaments vétérinaires et les biocides (comme les antiparasitaires) ne sont jamais notés. Pour les choisir, demandez conseil à votre vétérinaire ou à votre pharmacien.' : 'Ce produit n\'a pas de note. Nous notons un produit seulement quand l\'étiquette donne assez d\'informations et quand des sources sérieuses existent. La raison pour ce produit est écrite sous « Pas de note », en haut de la fiche.'}</p>${lien}</details>`;
  const rangee = (c) => {
    if (!c.evalue) return `<li><details class="critere"><summary><span class="critere-texte"><strong>${esc(c.label)}</strong><small>${esc(c.question)}</small></span><span class="critere-valeur non-compte">On ne sait pas</span><span class="chevron">${icones.chevron}</span></summary><div class="critere-detail"><ul class="notes">${c.notes.map(noteHtml).join('')}</ul></div></details></li>`;
    const ratio = c.points / c.max; const niveau = levelFor(ratio * 100);
    return `<li><details class="critere"><summary><span class="critere-texte"><strong>${esc(c.label)}</strong><small>${esc(c.question)}</small>
        <span class="jauge" aria-hidden="true"><span style="width:${ratio * 100}%;background:${niveau.color}"></span></span></span>
      <span class="critere-valeur">${c.points} sur ${c.max}</span><span class="chevron">${icones.chevron}</span></summary>
      <div class="critere-detail"><ul class="notes">${[...c.notes].sort((a, b) => ['moins', 'plus', 'info'].indexOf(a.type) - ['moins', 'plus', 'info'].indexOf(b.type)).map(noteHtml).join('')}</ul></div></details></li>`;
  };
  const comptes = r.criteria.filter((c) => c.evalue);
  const somme = comptes.reduce((s, c) => s + c.points, 0); const max = comptes.reduce((s, c) => s + c.max, 0);
  const calcul = `${comptes.map((c) => c.points).join(' + ')} = ${somme} sur ${max}${max !== 100 ? `, soit ${r.rawTotal} sur 100` : ''}.`;
  const limite = (r.infos || []).filter((n) => !r.criteria.some((c) => c.notes.includes(n)));
  return `<details class="repli pourquoi"><summary>Méthode de notation${icones.chevron}</summary>
    <p class="sous">Pourquoi ${r.score} sur 100 ? Voici le calcul.</p>
    <ul class="liste-pourquoi">${r.criteria.map(rangee).join('')}</ul>
    <p class="calcul"><strong>Le calcul :</strong> ${esc(calcul)}${limite.map((n) => ` ${esc(n.text)} ${lienSource(n.source)}`).join('')}</p>
    ${lien}
  </details>`;
}

// ---------- Peut-on s'y fier ? ----------
export function fiabilite(r, produit) {
  const c = r.composition;
  const L = [];
  const n = c?.lignes.length || 0;
  if (r.family !== 'jouets') {
    const lus = c?.lignes.filter((l) => l.reconnu).length || 0;
    if (!n || illisible(r)) L.push(r.family === 'litieres' ? { etat: 'inconnu', titre: 'Matière', texte: 'La matière de la litière n\'est pas indiquée.' } : { etat: 'inconnu', titre: 'Ingrédients', texte: 'La liste manque ou n\'a pas pu être lue.' });
    else L.push({ etat: r.family === 'soins' && (c.categories.length || r.melanges.length || r.missing?.some((m) => ['soin', 'lavant'].includes(m))) ? 'verif' : lus === n && !c.categories.length ? 'ok' : lus / n >= rules.composition.lecture.precisionBonne ? 'info' : 'verif', titre: 'Ingrédients', texte: c.categories.length ? `${lus} sur ${n} ont été lus, dont ${c.categories.length} sous un nom général : on ne sait pas exactement ce qu'il y a dedans.` : r.family === 'soins' && r.melanges.length ? `${lus} sur ${n} ont été lus, mais l'étiquette ne détaille pas : ${r.melanges.map((x) => `« ${x} »`).join(', ')}.` : r.missing?.includes('soin') ? `${lus} sur ${n} ont été lus, mais nous n'avons pas de sources sérieuses pour évaluer la plupart d'entre eux.` : r.missing?.includes('lavant') ? 'La liste ne dit pas ce qui lave : il manque sans doute des ingrédients.' : lus === n ? `Les ${n} ont été lus et compris.`.replace('Les 1 ont été lus et compris', 'Le seul indiqué a été lu et compris') : `${lus} sur ${n} ont été compris.` });
  }
  if (r.family === 'alimentation' && !r.supplement) L.push(r.nutriments ? { etat: r.nutriments.eauSupposee ? 'info' : 'ok', titre: 'Protéines et graisses', texte: r.nutriments.eauSupposee ? 'Les chiffres sont là, mais pas la quantité d\'eau : nous l\'avons estimée.' : 'Les chiffres sont sur la fiche.' } : { etat: 'inconnu', titre: 'Protéines et graisses', texte: 'Les chiffres manquent ou ne peuvent pas être utilisés.' });
  if (['alimentation', 'friandises'].includes(r.family)) L.push(c?.additifsConnus ? { etat: 'ok', titre: 'Substances ajoutées', texte: 'La fiche en parle.' } : { etat: 'inconnu', titre: 'Substances ajoutées', texte: 'La fiche n\'en parle pas.' });
  const origine = produit?.source === 'greenpattes' ? 'Les informations viennent de la page du vendeur sur greenpattes.com.'
    : produit?.source === 'releve' ? `Les informations viennent du site ${produit.revendeur ? 'd\'un vendeur' : 'du fabricant'}, lu le ${new Date(produit.releveLe).toLocaleDateString('fr-FR')}.`
    : produit?.contribution ? 'Les informations ont été lues sur les photos d\'un utilisateur, puis vérifiées par l\'équipe GREENPATTES.'
      : 'Les informations viennent d\'une base de données ouverte, remplie par des bénévoles.';
  L.push({ etat: 'info', titre: 'D\'où viennent les informations', texte: `${origine} Une erreur est possible : comparez avec l'emballage.` });
  const complet = !L.some((x) => ['inconnu', 'verif'].includes(x.etat));
  return { complet, lignes: L };
}

// ---------- Sources ----------
export function sourcesHtml(r, produit) {
  const vues = new Map();
  const ajouter = (s) => { if (s?.url && !vues.has(s.key)) vues.set(s.key, s); };
  r.alerts.forEach((a) => ajouter(a.source));
  r.compatibility?.forEach((c) => ajouter(c.source));
  r.pourAnimal?.lignes.forEach((l) => ajouter(l.source));
  (r.criteria || []).forEach((c) => c.notes.forEach((n) => ajouter(n.source)));
  (r.infos || []).forEach((n) => ajouter(n.source));
  r.constats?.forEach((n) => ajouter(n.source));
  r.matieres?.forEach((m) => ajouter(m.source));
  if (r.family === 'jouets') Object.values(r.sourcesMatieres || {}).forEach(ajouter);
  if (compositionHtml(r)) {
    r.composition.lignes.forEach((l) => { ajouter(l.source); ajouter(l.note?.source); });
    r.composition.additifsAffiches.forEach((a) => ajouter(a.source));
  }
  const cites = [...vues.values()].map((s) => `${s.court} ${s.titre}`).join(' | ');
  const qui = rules.organismes.filter(([nom]) => cites.includes(nom));
  return `<details class="repli sources"><summary>Nos sources pour cette fiche<span>${vues.size || ''}</span>${icones.chevron}</summary>
    <h3>Les informations du produit</h3><ul class="lignes-etat">${fiabilite(r, produit).lignes.map(ligne).join('')}</ul>
    ${vues.size ? '<h3>Les références</h3>' : ''}
    ${qui.length ? `<ul class="qui">${qui.map(([nom, t]) => `<li><strong>${esc(nom)}</strong> : ${esc(t)}</li>`).join('')}</ul>` : ''}
    ${vues.size ? `<ol>${[...vues.values()].map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('')}</ol>` : ''}
  </details>`;
}
