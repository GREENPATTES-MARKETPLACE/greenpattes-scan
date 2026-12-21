// Blocs de la fiche produit, écrits pour quelqu'un qui n'y connaît rien :
// l'essentiel en mots simples d'abord, le détail et la source juste derrière.
import rules from '../scoring/rules.js';
import { levelFor } from '../scoring/engine.js';
import { esc, icones, avatar } from '../ui.js';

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
export function pourAnimalHtml(r, profil) {
  const a = r.pourAnimal;
  if (!profil || !a) {
    return `<section class="carte pour-animal pour-animal-vide" id="t-compat"><h2>Et pour votre animal ?</h2>
      <p class="sous">Ajoutez-le pour savoir si ce produit est fait pour lui : espèce, âge, allergies, besoins.</p>
      <a class="bouton-contour-vert bloc-lien" href="#/animaux/nouveau">${icones.pattes}<span>Ajouter mon animal</span></a></section>`;
  }
  return `<section class="carte pour-animal pa-${a.verdict}" id="t-compat" aria-labelledby="t-animal">
    <div class="animal-tete">${avatar(profil, 44)}<div><h2 id="t-animal">${esc(a.titre)}</h2><p>Analyse faite d'après son profil. <a href="#/animaux/${esc(profil.id)}">Voir son profil</a></p></div></div>
    <ul class="lignes-etat">${a.lignes.map((x, i) => (i && a.lignes[i - 1].titre === x.titre ? ligne({ ...x, titre: '' }) : ligne(x))).join('')}</ul>
  </section>`;
}

// ---------- En bref ----------
export function enBref(r) {
  const c = r.composition;
  const crit = Object.fromEntries((r.criteria || []).map((x) => [x.id, x]));
  const moins = (k) => (crit[k]?.notes || []).filter((n) => n.type === 'moins');
  const L = [];
  const ajoute = (etat, titre, texte) => L.push({ etat, titre, texte });
  if (['alimentation', 'friandises'].includes(r.family)) {
    const p = c.premier;
    const nom = `${majuscule(p.nom)}${Number.isFinite(p.percent) ? ` (${pourcent(p.percent)})` : ''}`;
    const carnivore = /^carnivore/.test(rules.species[r.species]?.diet || '');
    if (carnivore) {
      if (p.groupe === 'animal') ajoute(p.categorie ? 'info' : 'ok', p.categorie ? 'Un ingrédient animal en premier, sans dire lequel' : 'Un ingrédient animal en premier', `${nom}. C'est l'ingrédient le plus présent.`);
      else ajoute(r.species === 'chien' ? 'info' : 'attention', 'Le premier ingrédient ne vient pas d\'un animal', `${nom}. C'est l'ingrédient le plus présent.`);
    } else ajoute('info', 'L\'ingrédient le plus présent', nom);
    const n = c.lignes.length; const flous = c.categories.length;
    if (!flous) ajoute('ok', 'Étiquette claire', n > 1 ? `Les ${n} ingrédients sont appelés par leur nom.` : 'L\'ingrédient est appelé par son nom.');
    else if (c.precisionReconnue < rules.composition.plafondImprecis.sous) ajoute('attention', 'Étiquette floue', `${flous === n ? `Les ${n} ingrédients sont donnés` : `${flous} ingrédients sur ${n} sont donnés`} par grande famille. On ne sait pas exactement ce qu'il y a dedans.`);
    else ajoute(c.precisionReconnue >= rules.composition.lecture.precisionBonne ? 'ok' : 'info', c.precisionReconnue >= rules.composition.lecture.precisionBonne ? 'Étiquette plutôt claire' : 'Étiquette en partie floue', `${n - flous} ingrédients sur ${n} sont appelés par leur nom.`);
    if (crit.nutrition && !r.complementaire) {
      const sansRepere = !crit.nutrition.notes.some((x) => x.type !== 'info');
      if (sansRepere) ajoute('inconnu', 'Protéines et graisses', 'Pas de repère reconnu pour cet animal.');
      else if (moins('nutrition').length) ajoute('attention', 'Protéines et graisses : un écart avec les repères', 'Le détail est dans « Pourquoi cette note ? ».');
      else ajoute('ok', 'Protéines et graisses', 'Conformes aux repères conseillés.');
    }
    if ([...moins('composition'), ...moins('sucresSel')].some((x) => /sucre ajouté/.test(x.text))) ajoute('attention', 'Du sucre ajouté', 'Il apparaît dans la liste des ingrédients.');
    if (crit.additifs) {
      if (!crit.additifs.evalue) ajoute('inconnu', 'Substances ajoutées', 'La fiche n\'en parle pas.');
      else if (moins('additifs').length) ajoute('attention', 'Une substance ajoutée à regarder', moins('additifs')[0].text);
      else ajoute('ok', 'Substances ajoutées', 'Rien à signaler parmi celles qui sont indiquées.');
    }
  } else {
    for (const x of r.criteria || []) {
      const m = x.notes.find((y) => y.type === 'moins') || x.notes.find((y) => y.type === 'plus');
      if (m) ajoute(m.type === 'moins' ? 'attention' : 'ok', x.label, m.text);
    }
  }
  return L;
}

export function enBrefHtml(r) {
  if (r.status !== 'scored') return '';
  return `<section class="carte en-bref" aria-labelledby="t-bref"><h2 id="t-bref">En bref</h2>
    <ul class="lignes-etat">${enBref(r).map(ligne).join('')}</ul></section>`;
}

// ---------- Ce qu'il y a dedans ----------
function ligneIngredient(l) {
  const role = l.role.split(/\. |;/)[0].replace(/\.$/, '');
  const sousTitre = !l.reconnu ? 'Nous ne connaissons pas encore cet ingrédient' : l.categorie ? (l.detail ? 'On sait en partie ce que c\'est' : 'On ne sait pas exactement ce que c\'est') : role;
  const detail = l.reconnu ? `<dl>
      <div><dt>C'est quoi ?</dt><dd>${esc(l.quoi)} ${lienSource(l.source)}</dd></div>
      <div><dt>À quoi ça sert ?</dt><dd>${esc(l.role)}</dd></div>
      ${l.detail ? `<div><dt>Ce que précise l'étiquette</dt><dd>${esc(l.detail)}</dd></div>` : ''}
      ${l.note ? `<div><dt>Ce que disent les études</dt><dd>${esc(l.note.texte)} ${lienSource(l.note.source)}</dd></div>` : ''}</dl>`
    : '<p>Nous préférons ne rien en dire plutôt que de nous tromper.</p>';
  return `<li><details class="ingredient">
    <summary><span class="ing-rang g-${l.groupe || 'autre'}" aria-hidden="true">${l.rang}</span>
      <span class="ing-texte"><strong>${esc(majuscule(l.nom))}</strong><small${l.categorie ? ' class="ing-vague"' : ''}>${esc(sousTitre)}</small></span>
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
  const n = c.lignes.length;
  const liste = (l) => l.map(ligneIngredient).join('');
  const legende = c.groupes.map((g) => `<li class="g-${g.id}">${g.nb} ${esc(g.nb > 1 ? g.pluriel : g.label)}</li>`).join('');
  return `<section class="carte composition" aria-labelledby="t-compo">
    <h2 id="t-compo">Ce qu'il y a dedans</h2>
    <p class="sous">${pluriel(n, 'ingrédient')}${c.recettes > 1 ? `, dans ${c.recettes} recettes. Nous détaillons la première` : ''}. ${esc(aliment && n > 1 ? T.ordre : T.ordreSoin)}</p>
    ${legende ? `<ul class="legende" aria-label="Répartition des ingrédients">${legende}</ul>` : ''}
    <ol class="ingredients">${liste(c.lignes.slice(0, VISIBLES))}</ol>
    ${n > VISIBLES ? `<details class="ing-suite"><summary>${n - VISIBLES > 1 ? `Voir les ${n - VISIBLES} autres ingrédients` : 'Voir le dernier ingrédient'}</summary><ol class="ingredients">${liste(c.lignes.slice(VISIBLES))}</ol><button type="button" class="replier">Replier la liste</button></details>` : ''}
    ${aliment ? `<h3>Ce qui a été ajouté à la recette</h3>${additifsHtml(c)}` : ''}
    <p class="sous petit">${esc(T.avertissement)}</p>
  </section>`;
}

// ---------- Matières et recyclage (accessoires) ----------
export function matieresHtml(r) {
  const m = r.matieres || [];
  const S = r.sourcesMatieres || {};
  const liste = m.length
    ? `<ul class="matieres">${m.map((x) => `<li><p><strong>${esc(x.nom)}</strong> ${x.typeLabel === x.nom ? '' : `<span class="etiq etiq-${x.type}">${esc(x.typeLabel)}</span>`}${x.recycle ? ' <span class="etiq etiq-recycle">Recyclé, selon le vendeur</span>' : x.reutilise ? ' <span class="etiq etiq-recycle">Réutilisé, selon le vendeur</span>' : ''}</p><p>${esc(x.texte)} ${lienSource(x.source)}</p>${x.plus.map((y) => `<p>${esc(y.texte)} ${lienSource(y.source)}</p>`).join('')}${x.id === 'cuir' ? `<p>${esc(rules.texts.chrome)} ${lienSource(S.chrome6)}</p>` : ''}</li>`).join('')}</ul>`
    : '<p class="sous">La fiche ne dit pas en quoi il est fait. Regardez l\'étiquette.</p>';
  const autres = r.autresMatieres?.length ? `<p class="sous">Aussi indiqué, que nous ne savons pas encore expliquer : ${esc(r.autresMatieres.join(', '))}.</p>` : '';
  const fin = m.some((x) => x.id === 'graines') ? rules.texts.recyclagePlante : m.some((x) => x.id === 'electronique') ? rules.texts.recyclagePile : m.some((x) => x.id === 'carton') ? rules.texts.recyclageCarton : rules.texts.recyclage;
  const constats = r.constats.length ? `<h3>À surveiller</h3><ul class="notes">${r.constats.map(noteHtml).join('')}</ul>` : '';
  return `<section class="carte" aria-labelledby="t-mat"><h2 id="t-mat">En quoi est-il fait ?</h2>${m.length || !autres ? liste : ''}${autres}${constats}
    <h3>Et quand il est usé ?</h3><p>${esc(fin)} ${[rules.texts.recyclagePile, rules.texts.recyclagePlante].includes(fin) ? '' : lienSource(S.bacJaune)}</p>
    <p class="sous petit">${esc(rules.texts.sansNotePlanete)} ${lienSource(S.directiveVerte)}</p></section>`;
}

// ---------- Pourquoi cette note ? ----------
export function noteExpliqueeHtml(r) {
  if (r.status !== 'scored') return '';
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
  return `<section class="carte pourquoi" aria-labelledby="t-note">
    <h2 id="t-note">Pourquoi ${r.score} sur 100 ?</h2>
    <ul class="liste-pourquoi">${r.criteria.map(rangee).join('')}</ul>
    <p class="calcul"><strong>Le calcul :</strong> ${esc(calcul)}${limite.map((n) => ` ${esc(n.text)} ${lienSource(n.source)}`).join('')}</p>
    <a class="lien-secondaire" href="#/methode">Comment nous notons</a>
  </section>`;
}

// ---------- Origine et emballage ----------
export function origineHtml(r) {
  const o = r.origine;
  const emballage = r.environment.filter((f) => f !== o.fabrication);
  const details = o.details.length ? `<details class="ing-suite"><summary>Origine de chaque ingrédient, selon le vendeur</summary><ul class="faits">${o.details.map((d) => `<li>${esc(majuscule(d.nom))} : ${esc(d.origine)}</li>`).join('')}</ul></details>` : '';
  return `<section class="carte" aria-labelledby="t-origine"><h2 id="t-origine">D'où vient-il ?</h2>
    ${o.connue ? `<ul class="faits">${o.fabrication ? `<li>${esc(o.fabrication)}</li>` : ''}${o.ingredients ? `<li>Origine des ingrédients indiquée : ${esc(o.ingredients)}</li>` : ''}</ul>${details}` : `<p>${esc(rules.texts.origineInconnue)}</p>`}
    <h3>Son emballage</h3>
    ${emballage.length ? `<ul class="faits">${emballage.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : `<p class="faits-aucun">${esc(rules.environment.texts.none)}</p>`}
    <p class="sous petit">Ces informations sont affichées telles qu'elles sont déclarées. Elles ne changent pas la note.</p></section>`;
}

// ---------- Peut-on s'y fier ? ----------
export function fiabilite(r, produit) {
  const c = r.composition;
  const L = [];
  const n = c?.lignes.length || 0;
  if (r.family !== 'jouets') {
    const lus = c?.lignes.filter((l) => l.reconnu).length || 0;
    if (!n || illisible(r)) L.push({ etat: 'inconnu', titre: 'Ingrédients', texte: 'La liste manque ou n\'a pas pu être lue.' });
    else L.push({ etat: r.family === 'soins' && (c.categories.length || r.melanges.length) ? 'verif' : lus === n && !c.categories.length ? 'ok' : lus / n >= rules.composition.lecture.precisionBonne ? 'info' : 'verif', titre: 'Ingrédients', texte: c.categories.length ? `${lus} sur ${n} ont été lus, dont ${c.categories.length} sous un nom général : on ne sait pas exactement ce qu'il y a dedans.` : lus === n ? `Les ${n} ont été lus et compris.`.replace('Les 1 ont été lus et compris', 'Le seul indiqué a été lu et compris') : `${lus} sur ${n} ont été compris.` });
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

export function fiabiliteHtml(r, produit) {
  return `<section class="carte fiabilite" aria-labelledby="t-fiable"><h2 id="t-fiable">Peut-on s'y fier ?</h2>
    <ul class="lignes-etat">${fiabilite(r, produit).lignes.map(ligne).join('')}</ul>
    <a class="lien-fabricant" href="#/fabricants">Vous êtes le fabricant et vous voyez une erreur ? Écrivez-nous ${icones.chevron}</a></section>`;
}

export const badgeFiabilite = (r, produit) => {
  const f = fiabilite(r, produit);
  const manque = f.lignes.filter((x) => ['inconnu', 'verif'].includes(x.etat)).map((x) => x.titre.toLowerCase());
  return `<p class="badge-fiabilite ${f.complet ? 'complet' : 'partiel'}">${f.complet ? icones.ok : icones.info}<span>${f.complet ? 'Fiche complète' : `Fiche incomplète : ${esc(manque.join(', '))}`}</span></p>`;
};

// ---------- Sources ----------
export function sourcesHtml(r) {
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
  if (!vues.size) return '';
  const cites = [...vues.values()].map((s) => `${s.court} ${s.titre}`).join(' | ');
  const qui = rules.organismes.filter(([nom]) => cites.includes(nom));
  return `<details class="carte sources"><summary>Nos sources pour cette fiche (${vues.size})</summary>
    ${qui.length ? `<ul class="qui">${qui.map(([nom, t]) => `<li><strong>${esc(nom)}</strong> : ${esc(t)}</li>`).join('')}</ul>` : ''}
    <ol>${[...vues.values()].map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('')}</ol>
  </details>`;
}
