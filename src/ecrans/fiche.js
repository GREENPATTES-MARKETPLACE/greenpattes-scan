import rules from '../scoring/rules.js';
import { analyze, levelFor, hasGenericClaim, norm } from '../scoring/engine.js';
import { chercherProduit } from '../data/products.js';
import { alternatives } from '../data/recherche.js';
import { ligneProduit } from './favoris.js';
import { profilActif, ajouterHistorique, estFavori, basculerFavori, comparaison, dansComparaison, ajouterComparaison, MAX_COMPARAISON } from '../app/etat.js';
import { esc, icones, vignetteProduit, confirmer, mentionHtml } from '../ui.js';
import { formatQuantite, LANGUES, nomEtMarque } from '../data/normalize.js';
import { fill } from '../util.js';
import { rappelPour, marquerRappelVu } from '../app/rappels.js';
import { estPremium } from '../app/premium-api.js';
import { venduSurGreenpattes } from '../data/greenpattes.js';
import { lire } from '../app/stockage.js';
import { lienProduit, textePartage, partager } from '../app/partage.js';
import { texteACompleter } from '../data/completer.js';

export const dateFr = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ') : '');
/** Encadré factuel d'un rappel officiel (source RappelConso). */
export function rappelHtml(rp) {
  return `<section class="carte rappel-officiel" role="alert">
    <p class="rappel-titre">${icones.alerte}<strong>Rappel officiel de ce produit</strong></p>
    <p>${esc(rp.titre)}${rp.marque ? ` (${esc(rp.marque)})` : ''}${rp.date ? `, rappel publié le ${dateFr(rp.date)}` : ''}.</p>
    ${rp.motif ? `<p><strong>Motif :</strong> ${esc(rp.motif)}</p>` : ''}
    ${rp.risques ? `<p><strong>Risques :</strong> ${esc(rp.risques)}</p>` : ''}
    <p class="sous petit">Le rappel concerne certains lots : vérifiez les vôtres sur la fiche officielle. Le score Santé ci-dessous porte seulement sur la composition déclarée. Source : RappelConso (DGCCRF).</p>
    <a class="bouton-principal bloc" href="${esc(rp.lien)}" target="_blank" rel="noopener">Voir la fiche officielle de rappel</a>
  </section>`;
}

const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const lienSource = (s) => (s ? `<span class="source">Source : ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.court)}</a>` : esc(s.court)}</span>` : '');

function verdictHtml(r, profil) {
  if (!profil || !r.compatibility?.length) return '';
  const alertes = r.compatibility.filter((c) => c.type === 'alerte');
  const infos = r.compatibility.filter((c) => c.type === 'info');
  const infosHtml = infos.length ? `<ul class="verdict-infos">${infos.map((c) => `<li>${icones.info}<span>${esc(c.text)}</span></li>`).join('')}</ul>` : '';
  const verifs = r.compatibility.filter((c) => c.type === 'verif');
  const verifsHtml = (titre) => `<div class="verdict verdict-verif"${titre ? ' id="t-compat"' : ''}>
    ${titre ? `<p class="verdict-titre">${icones.info}<strong>À vérifier pour ${esc(profil.name)}</strong></p>` : ''}
    <ul>${verifs.map((c) => `<li>${esc(c.text)}</li>`).join('')}</ul>
  </div>`;
  if (!alertes.length && verifs.length) return `${verifsHtml(true)}${infosHtml}`;
  if (!alertes.length) {
    return `<div class="verdict verdict-ok" id="t-compat">${icones.ok}<p><strong>Rien à signaler pour ${esc(profil.name)}</strong><span>Espèce, âge, santé et sensibilités vérifiés.</span></p></div>${infosHtml}`;
  }
  return `<div class="verdict verdict-alerte" id="t-compat">
    <p class="verdict-titre">${icones.alerte}<strong>Ne convient pas à ${esc(profil.name)}</strong></p>
    <ul>${alertes.map((c) => `<li>${esc(c.text)} ${lienSource(c.source)}</li>`).join('')}${verifs.map((c) => `<li>${esc(c.text)}</li>`).join('')}</ul>
  </div>${infosHtml}`;
}

function alertesHtml(alertes) {
  if (!alertes.length) return '';
  return `<section class="alertes" aria-label="Alertes">${alertes.map((a) => `
    <div class="alerte alerte-${a.type}">
      <span class="alerte-icone">${a.type === 'info' ? icones.info : icones.alerte}</span>
      <p>${esc(a.text)} ${lienSource(a.source)}</p>
    </div>`).join('')}</section>`;
}

const iconesCriteres = {
  nutrition: '<path d="M4 11h16l-1.5 7.5A2 2 0 0 1 16.5 20h-9a2 2 0 0 1-2-1.5z"/><path d="M8 11c0-3 1.8-5 4-5s4 2 4 5"/>',
  composition: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/>',
  additifs: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
  sucresSel: '<path d="M7 4h10l2 4H5z"/><path d="M5 8h14v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z"/><path d="M9 13h6"/>',
  risques: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  adaptation: '<ellipse cx="6.5" cy="10" rx="1.8" ry="2.3"/><ellipse cx="17.5" cy="10" rx="1.8" ry="2.3"/><ellipse cx="9.8" cy="6" rx="1.8" ry="2.3"/><ellipse cx="14.2" cy="6" rx="1.8" ry="2.3"/><path d="M12 12.5c-2.6 0-5.2 3.4-5.2 5.6 0 2 1.9 2.4 3 2 1.4-.5 3-.5 4.4 0 1.1.4 3-.1 3-2 0-2.2-2.6-5.6-5.2-5.6z"/>',
  transparence: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  respiratoire: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  materiaux: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  physiques: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16v.5"/>',
};
const iconeCritere = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconesCriteres[id] || iconesCriteres.composition}</svg>`;

const noteHtml = (n) => `<li class="note-${n.type}${n.grave ? ' grave' : ''}"><span class="puce-note">${n.type === 'plus' ? icones.plus : n.type === 'moins' ? icones.moins : icones.info}</span><span>${esc(n.text)} ${lienSource(n.source)}</span></li>`;

function ligneCritere(c) {
  if (!c.evalue) return `<li><details class="critere"><summary><span class="critere-icone">${iconeCritere(c.id)}</span><span class="critere-texte"><strong>${esc(c.label)}</strong><small>Non renseigné : non compté</small></span><span class="chevron">${icones.chevron}</span></summary><div class="critere-detail"><ul class="notes">${c.notes.map(noteHtml).join('')}</ul></div></details></li>`;
  const ratio = c.points / c.max;
  const niveau = levelFor(ratio * 100);
  const faibles = c.notes.filter((n) => n.type === 'moins').length;
  const resume = faibles ? `${faibles} point${faibles > 1 ? 's' : ''} faible${faibles > 1 ? 's' : ''}` : 'Aucun point faible';
  return `<li><details class="critere">
    <summary>
      <span class="critere-icone">${iconeCritere(c.id)}</span>
      <span class="critere-texte"><strong>${esc(c.label)}</strong><small>${esc(resume)}</small></span>
      <span class="critere-valeur">${c.points}/${c.max}<i style="background:${niveau.color}" aria-label="${esc(niveau.label)}"></i></span>
      <span class="chevron">${icones.chevron}</span>
    </summary>
    <div class="critere-detail">
      <div class="jauge" aria-hidden="true"><span style="width:${ratio * 100}%;background:${niveau.color}"></span></div>
      <ul class="notes">${c.notes.map(noteHtml).join('')}</ul>
    </div>
  </details></li>`;
}

function criteresHtml(r) {
  // Un critère qui a au moins un point faible n'est jamais présenté comme un point fort
  const fort = (c) => c.evalue && c.points / c.max >= 0.75 && !c.notes.some((n) => n.type === 'moins');
  const attention = r.criteria.filter((c) => c.evalue && !fort(c));
  const nonComptes = r.criteria.filter((c) => !c.evalue);
  const forts = r.criteria.filter(fort);
  const infos = (r.infos || []).filter((n) => !r.criteria.some((c) => c.notes.includes(n)));
  const bloc = (id, titre, liste) => (liste.length ? `<section aria-labelledby="${id}">
      <h2 class="titre-section" id="${id}">${titre}</h2>
      <ul class="carte liste-criteres">${liste.map(ligneCritere).join('')}</ul>
    </section>` : '');
  return `${infos.length ? `<ul class="infos carte">${infos.map((n) => `<li>${icones.info}<span>${esc(n.text)}</span></li>`).join('')}</ul>` : ''}
    ${bloc('t-attention', 'Points d\'attention', attention)}
    ${bloc('t-forts', 'Points forts', forts)}
    ${bloc('t-noncomptes', 'Non compté dans la note', nonComptes)}`;
}

// ---------- Composition expliquée : récapitulatif, ingrédients, substances ajoutées ----------
const pluriel = (n, mot, mots = `${mot}s`) => `${n} ${n > 1 ? mots : mot}`;
const pourcent = (n) => `${String(n).replace('.', ',')} %`;

function ligneIngredient(l) {
  const infos = l.reconnu
    ? `<dl><div><dt>Ce que c'est</dt><dd>${l.categorie || norm(l.nom) === norm(l.fonction) || norm(l.quoi).startsWith(norm(l.fonction).split(' ')[0]) ? '' : `<strong>${esc(l.fonction)}.</strong> `}${esc(l.quoi)}</dd></div><div><dt>À quoi ça sert</dt><dd>${esc(l.role)}</dd></div>${l.detail ? `<div><dt>Précision de l'étiquette</dt><dd>${esc(l.detail)}</dd></div>` : ''}${l.note ? `<div><dt>Ce que dit la recherche</dt><dd>${esc(l.note.texte)} ${lienSource(l.note.source)}</dd></div>` : ''}</dl>${lienSource(l.source)}`
    : '<p>L\'appli ne connaît pas encore cet ingrédient : il n\'est pas expliqué.</p>';
  const etiquette = l.categorie ? (l.detail ? 'Catégorie, en partie précisée' : 'Catégorie, sans précision') : l.groupe ? rules.groupesIngredients[l.groupe] : l.reconnu ? l.fonction : 'Non expliqué';
  return `<li><details class="ingredient">
    <summary><span class="ing-rang" aria-hidden="true">${l.rang}</span>
      <span class="ing-texte"><strong>${esc(majuscule(l.nom))}</strong><small${l.categorie ? ' class="ing-vague"' : ''}>${esc(etiquette)}</small></span>
      ${Number.isFinite(l.percent) ? `<span class="ing-pc">${pourcent(l.percent)}</span>` : ''}<span class="chevron">${icones.chevron}</span></summary>
    <div class="ing-detail">${infos}</div></details></li>`;
}

function additifsHtml(c) {
  const T = rules.texts.composition;
  if (!c.additifs.length) return c.additifsConnus ? `<p class="sous">${esc(T.additifsNonReconnus)}</p>` : `<p class="sous">${esc(T.additifsAbsents)}</p>`;
  const parFamille = [...new Set(c.additifsAffiches.map((a) => a.familleLabel))];
  return parFamille.map((f) => `<h4>${esc(f)}</h4><ul class="additifs">${c.additifsAffiches.filter((a) => a.familleLabel === f).map((a) => `<li><strong>${esc(a.nom)}</strong><span>${esc(a.role)} ${lienSource(a.source)}</span></li>`).join('')}</ul>`).join('');
}

const VISIBLES = 6;
export function compositionHtml(r) {
  const c = r.composition;
  if (!c?.lignes.length || r.missing?.some((m) => ['unreadable', 'notPet', 'sansNote', 'lot'].includes(m))) return '';
  const soin = r.family === 'soins' || r.family === 'medicament' || r.family === 'litieres';
  const T = rules.texts.composition;
  const n = c.lignes.length;
  const faits = [`<li><strong>${pluriel(n, 'ingrédient')}</strong>${c.recettes > 1 ? ` dans ${c.recettes} recettes` : ''}${c.groupes.length ? ` : ${c.groupes.slice(0, 4).map((g) => `${g.nb} ${esc(g.nb > 1 ? g.pluriel : g.label)}`).join(', ')}${c.groupes.length > 4 ? ` et ${pluriel(n - c.groupes.slice(0, 4).reduce((x, g) => x + g.nb, 0), 'autre')}` : ''}` : ''}</li>`];
  if (soin) {
    const f = [...new Set(c.lignes.filter((l) => l.reconnu).map((l) => l.fonction.toLowerCase()))];
    if (f.length) faits.push(`<li><strong>On y trouve</strong> : ${esc(f.slice(0, 5).join(', '))}</li>`);
  } else faits.push(`<li><strong>Le plus présent</strong> : ${esc(c.premier.nom.toLowerCase())}${Number.isFinite(c.premier.percent) ? ` (${pourcent(c.premier.percent)})` : ', quantité non déclarée'}</li>`);
  if (c.categories.length) faits.push(`<li><strong>${pluriel(c.categories.length, 'ingrédient indiqué', 'ingrédients indiqués')} par catégorie</strong> : ${esc(c.categories.length > 1 ? T.vagues : T.vague)}</li>`);
  if (!soin) faits.push(`<li><strong>Substances ajoutées</strong> : ${c.additifsAffiches.length ? esc([...new Set(c.additifsAffiches.map((a) => (a.lot ? a.nom.split(' : ')[0] : a.nom).toLowerCase()))].join(', ')) : esc(c.additifsConnus ? 'aucune reconnue' : 'la fiche n\'en parle pas')}</li>`);
  const liste = (l) => l.map(ligneIngredient).join('');
  return `<section class="carte composition" aria-labelledby="t-compo">
    <h2 id="t-compo">Composition expliquée</h2>
    <ul class="compo-resume">${faits.join('')}</ul>
    <h3>Les ingrédients</h3>
    <p class="sous petit">${esc(soin ? T.ordreSoin : T.ordre)}</p>
    <ol class="ingredients">${liste(c.lignes.slice(0, VISIBLES))}</ol>
    ${n > VISIBLES ? `<details class="ing-suite"><summary>${n - VISIBLES > 1 ? `Voir les ${n - VISIBLES} autres ingrédients` : 'Voir le dernier ingrédient'}</summary><ol class="ingredients">${liste(c.lignes.slice(VISIBLES))}</ol><button type="button" class="replier">Replier la liste</button></details>` : ''}
    ${soin ? '' : `<h3>Les substances ajoutées</h3>${additifsHtml(c)}`}
    <p class="sous petit">${esc(T.avertissement)}</p>
  </section>`;
}

function environnementHtml(r) {
  // Aucun fait déclaré : une phrase simple plutôt qu'une liste à une seule puce
  const faits = r.environment.length
    ? `<ul class="faits">${r.environment.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`
    : `<p class="faits-aucun">${esc(rules.environment.texts.none)}</p>`;
  return `<section class="carte" aria-labelledby="t-env">
    <h2 id="t-env">${icones.colis}Emballage et origine</h2>
    <p class="sous">Informations déclarées, sans note.</p>
    ${faits}
  </section>`;
}

function sourcesHtml(r) {
  const vues = new Map();
  const ajouter = (s) => { if (s && s.url && !vues.has(s.key)) vues.set(s.key, s); };
  r.alerts.forEach((a) => ajouter(a.source));
  r.compatibility?.forEach((c) => ajouter(c.source));
  r.criteria.forEach((c) => c.notes.forEach((n) => ajouter(n.source)));
  r.constats?.forEach((n) => ajouter(n.source));
  if (compositionHtml(r)) {
    r.composition.lignes.forEach((l) => { ajouter(l.source); ajouter(l.note?.source); });
    r.composition.additifs.forEach((a) => ajouter(a.source));
  }
  if (!vues.size) return '';
  return `<details class="carte sources"><summary>Sources de cette fiche (${vues.size})</summary>
    <ol>${[...vues.values()].map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('')}</ol>
  </details>`;
}

function avertissementHtml(produit) {
  const origine = produit?.source === 'greenpattes' ? 'Informations publiées par le vendeur sur greenpattes.com'
    : produit?.contribution ? 'Informations lues sur les photos d\'un utilisateur et vérifiées par l\'équipe GREENPATTES'
      : 'Informations issues de bases ouvertes et collaboratives';
  return `<section class="carte avertissement">
    <p>${icones.info}<span>${origine} : elles peuvent contenir des erreurs. Vérifiez l'étiquette du produit.</span></p>
    <a class="lien-fabricant" href="#/fabricants">Vous êtes fabricant et pas d'accord avec l'analyse ? Envoyez-nous votre fiche technique ${icones.chevron}</a>
  </section>`;
}

function mentionsHtml(produit) {
  return `<footer class="pied pied-fiche">
    <p>${mentionHtml(fill(rules.mentions.methode, { version: rules.version }))}</p>
    ${produit?.source === 'greenpattes' ? `<p>${esc(rules.mentions.greenpattes)}</p>` : produit?.contribution ? `<p>${esc(rules.mentions.contribution)}</p>` : produit ? `<p>${esc(rules.mentions.odbl)}${produit.url ? ` · <a href="${esc(produit.url)}" target="_blank" rel="noopener">Voir la fiche d'origine</a>` : ''}</p>` : ''}
  </footer>`;
}


// Dénomination déclarée (« Aliment complet pour chien… ») affichée sous le titre quand le nom
// n'est que la marque ; jamais reprise si elle contient une allégation environnementale générique.
export function descriptionUtile(produit) {
  const d = String(produit.description || '').replace(/\s+/g, ' ').trim();
  const nom = String(produit.name || '').trim().toLowerCase();
  if (!d || !nom || d.toLowerCase() === nom) return '';
  if (!produit.brand || String(produit.brand).trim().toLowerCase() !== nom) return '';
  if (hasGenericClaim(d, rules)) return '';
  const max = rules.environment.packagingDeclaredMax || 80;
  return majuscule(d.length > max ? `${d.slice(0, max - 1).trimEnd()}…` : d);
}

function tete(produit, r) {
  const { nom, marque } = nomEtMarque(produit, { garderPoids: !formatQuantite(produit.quantity) });
  const espece = r.speciesLabel ? ` · ${esc(r.speciesLabel)}` : '';
  return `<div class="produit-tete">
    ${vignetteProduit(produit.image, r.species, { taille: 88, classe: 'produit-image' })}
    <div class="produit-titre">
      <p class="produit-famille">${esc(r.familyLabel)}${espece}</p>
      <h1${produit.nameLang ? ` lang="${esc(produit.nameLang)}"` : ''}>${esc(majuscule(nom) || 'Produit sans nom')}</h1>
      ${LANGUES[produit.nameLang] ? `<p class="produit-langue">Nom d\'origine, en ${LANGUES[produit.nameLang]}</p>` : ''}
      ${descriptionUtile(produit) ? `<p class="produit-description">${esc(descriptionUtile(produit))}</p>` : ''}
      <p class="produit-marque">${esc([marque, formatQuantite(produit.quantity)].filter(Boolean).join(' · '))}</p>
    </div>
  </div>`;
}

function ficheHtml(produit, r, profil) {
  let bloc = '';
  if (r.status === 'scored') {
    bloc = `<section class="carte carte-score" style="--teinte:${r.level.tint}">
      ${tete(produit, r)}
      <div class="score-bloc" role="img" aria-label="Score Santé ${r.score} sur 100, niveau ${esc(r.level.label)}">
        <span class="score-point" style="background:${r.level.color}"></span>
        <span class="score-chiffres"><strong>${r.score}</strong>/100</span>
        <span class="score-niveau" style="color:${r.level.ink || r.level.color}">${esc(r.level.label)}</span>
      </div>
      <p class="score-mention">${esc(r.scoreLine)}</p>
      ${verdictHtml(r, profil)}
      <div class="zone-comparer" id="zone-comparer"></div>
    </section>
    ${alertesHtml(r.alerts)}
    ${r.status === 'scored' ? '' : verdictHtml(r, profil)}
    ${compositionHtml(r)}
    ${criteresHtml(r)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  } else if (r.status === 'medicine') {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-medicament">${icones.info}<p><strong>${esc(r.familyLabel)} : non noté</strong></p></div>
    </section>
    ${alertesHtml(r.alerts)}
    ${r.status === 'scored' ? '' : verdictHtml(r, profil)}
    ${compositionHtml(r)}
    ${sourcesHtml(r)}`;
  } else if (r.missing?.includes('notPet')) {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-analyse">${icones.info}<p><strong>Pas un produit pour animal ?</strong><br>${esc(r.missingText)}</p></div>
      <p class="sous">GREENPATTES Scan analyse les produits pour animaux. Si c'en est un, vous pouvez corriger ses catégories sur <a href="${esc(produit.url)}" target="_blank" rel="noopener">Open Products Facts</a>.</p>
      <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
    </section>`;
  } else if (r.missing?.includes('sansNote')) {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-analyse">${icones.info}<p><strong>Accessoire : pas de note</strong><br>${esc(rules.texts.sansNote)}</p></div>
      ${verdictHtml(r, profil)}
      <ul class="notes constats">${r.constats.map(noteHtml).join('')}</ul>
    </section>
    ${alertesHtml(r.alerts)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  } else if (r.missing?.length === 1 && r.missing[0] === 'soin') {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-analyse">${icones.info}<p><strong>Soin : pas de note</strong><br>${esc(rules.texts.soinSansNote)}</p></div>
    </section>
    ${alertesHtml(r.alerts.filter((a) => !/En cours d'analyse/.test(a.text)))}
    ${verdictHtml(r, profil)}
    ${compositionHtml(r)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  } else if (r.missing?.includes('lot')) {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-analyse">${icones.info}<p><strong>Lot de plusieurs produits : non noté</strong><br>${esc(rules.texts.lot)}</p></div>
    </section>
    ${alertesHtml(r.alerts.filter((a) => !/En cours d'analyse/.test(a.text)))}
    ${verdictHtml(r, profil)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  } else {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-analyse">${icones.info}<p><strong>En cours d'analyse : informations manquantes</strong><br>Pas encore de score pour ce produit. ${esc(r.missingText || '')}</p></div>
      ${produit.source === 'greenpattes'
        ? `<p class="sous">${esc(rules.minimumData[r.family]?.material ? rules.texts.greenpattesMatiere : rules.minimumData[r.family]?.analysis ? rules.texts.greenpattesAnalyse : rules.texts.greenpattesComposition)}</p>`
        : `<p class="sous">Vous pouvez compléter cette fiche sur <a href="${esc(produit.url)}" target="_blank" rel="noopener">${produit.source === 'opf' ? 'Open Products Facts' : 'Open Pet Food Facts'}</a> (${esc(texteACompleter(r.family, rules))}), ou envoyer vos photos à l'équipe GREENPATTES.</p>`}
      ${/^\d{8,14}$/.test(produit.code) ? `<a class="bouton-principal bloc" href="#/ajouter/${esc(produit.code)}">${icones.plus} Compléter ce produit</a>` : ''}
    </section>
    ${alertesHtml(r.alerts.filter((a) => !/En cours d'analyse/.test(a.text)))}
    ${r.status === 'scored' ? '' : verdictHtml(r, profil)}
    ${compositionHtml(r)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  }
  return bloc;
}

function inconnuHtml(code) {
  const envoye = lire('gp-contributions', []).some((c) => c.code === code);
  if (envoye) {
    return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Produit envoyé, en vérification</strong><br>Merci ! Vous avez envoyé les photos de ce produit (code ${esc(code)}). L'équipe GREENPATTES vérifie les informations ; vous recevrez un e-mail dès que la fiche sera publiée.</p></div>
    <a class="bouton-principal bloc" href="#/compte">Voir mes contributions</a>
    <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
  </section>`;
  }
  return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Produit introuvable</strong><br>Le code ${esc(code)} n'est ni dans Open Pet Food Facts ni dans Open Products Facts. Ce n'est peut-être pas un produit pour animal.</p></div>
    <p class="sous">C'est un produit pour animal&nbsp;? Ajoutez-le en 3 photos : après vérification par l'équipe GREENPATTES, sa fiche sera disponible pour tous.</p>
    <a class="bouton-principal bloc" href="#/ajouter/${esc(code)}">${icones.plus} Ajouter ce produit</a>
    <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
  </section>`;
}

export function fiche(params, code) {
  return {
    titre: 'Fiche produit',
    onglet: null,
    html: `
    <div class="ecran-fiche">
      <div class="barre">
        <a class="bouton-rond clair" href="#/" aria-label="Retour" id="retour">${icones.retour}</a>
        <span class="barre-titre">Fiche produit</span>
        <span class="barre-actions">
          <button class="bouton-rond clair" type="button" id="partager" aria-label="Partager cette fiche" hidden>${icones.partage}</button>
          <button class="bouton-rond clair bouton-favori" type="button" id="favori" aria-pressed="${estFavori(code)}" aria-label="Ajouter aux favoris" hidden>${estFavori(code) ? icones.etoilePleine : icones.etoile}</button>
        </span>
      </div>
      <p class="lien-partage" id="lien-partage" hidden></p>
      <div class="contenu-fiche" id="fiche" aria-busy="true">
        <section class="carte chargement" aria-label="Chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section>
      </div>
    </div>`,
    async alternatives(racine, produit, r, profil) {
      const zone = racine.querySelector('#alternatives');
      try {
        const liste = await alternatives(produit, r, profil);
        if (!zone.isConnected) return;
        const note = Number.isFinite(r.score);
        const animal = liste.profil;
        if (!liste.length && !note && !liste.incompatible) return;
        const titre = liste.incompatible ? `Produits qui conviennent à ${esc(animal.name)}` : note ? 'Alternatives mieux notées' : 'Produits notés de la même catégorie';
        const vide = liste.incompatible ? `Aucun produit de cette catégorie convenant à ${esc(animal.name)} trouvé pour l'instant.` : note && r.score >= 100 ? 'Ce produit a déjà la note maximale (100/100) : aucune alternative ne peut être mieux notée.' : 'Aucun produit mieux noté trouvé pour l\'instant dans cette catégorie.';
        zone.innerHTML = `<h2>${titre}</h2>
          <p class="sous">Même espèce, même catégorie${liste.memeAge ? ', même âge' : ''}, triés uniquement par score Santé${animal ? `, sans ce qui ne convient pas à ${esc(animal.name)}` : ''}. <a href="#/classement-explique">Comment nous classons</a></p>
          ${liste.length ? `<ol class="liste-histo">${liste.map(ligneProduit).join('')}</ol>` : `<p class="alt-vide">${vide}</p>`}`;
        zone.hidden = false;
      } catch { /* hors ligne : pas d'alternatives */ }
    },
    async monter(racine) {
      const zone = racine.querySelector('#fiche');
      // Lecteurs d'écran : une fois la fiche affichée, la lecture reprend à son titre (nom du produit ou statut)
      const titreAuFocus = () => {
        zone.removeAttribute('aria-busy');
        const t = zone.querySelector('h1, [role="heading"][aria-level="1"]');
        const actif = document.activeElement;
        if (t && (!actif || actif === document.body || actif.id === 'principal')) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
      };
      racine.querySelector('#retour').onclick = (e) => { e.preventDefault(); window.retourAppli(); }; // « Réessayer » remonte l'écran : pas de double écouteur
      const profil = profilActif();
      // Éléments lus avant l'attente : si l'utilisateur quitte la fiche pendant le chargement, l'écran a changé
      const etoile = racine.querySelector('#favori');
      try {
        const { produit, depuis, le } = await chercherProduit(code);
        if (!produit) {
          if (!zone.isConnected) return;
          zone.innerHTML = inconnuHtml(code) + mentionsHtml(null);
          titreAuFocus();
          return;
        }
        const r = analyze(produit, profil);
        // Historique enregistré même si l'utilisateur a déjà quitté la fiche
        if (!r.missing?.includes('notPet')) ajouterHistorique({
          code, name: produit.name, brand: produit.brand, image: produit.image,
          score: r.score, color: r.level?.color, species: r.species, profil: profil?.name, attention: (r.compatibility || []).some((c) => c.type === 'alerte'), verif: (r.compatibility || []).some((c) => c.type === 'verif'),
          statut: r.status === 'medicine' ? (r.familyLabel === 'Antiparasitaire' ? 'Antiparasitaire' : 'Médicament') : r.missing?.includes('sansNote') ? 'Accessoire, sans note' : r.missing?.includes('lot') ? 'Lot, non noté' : r.status === 'insufficient' ? 'Infos manquantes' : '',
        });
        if (!zone.isConnected) return;
        const altPossible = r.status !== 'medicine' && r.species;
        zone.innerHTML = ficheHtml(produit, r, profil)
          + (altPossible ? '<section class="carte alternatives" id="alternatives" hidden></section>' : '')
          + avertissementHtml(produit) + mentionsHtml(produit);
        if (depuis === 'cache-ancien') {
          zone.querySelector('.carte')?.insertAdjacentHTML('afterend', `<p class="carte note-hors-ligne" role="status">${icones.info}<span>Hors connexion : fiche enregistrée sur ce téléphone${le ? ` le ${dateFr(new Date(le).toISOString())}` : ''}. Elle sera mise à jour à la prochaine connexion.</span></p>`);
        }
        titreAuFocus();
        zone.querySelector('.replier')?.addEventListener('click', (e) => {
          const d = e.currentTarget.closest('details');
          d.open = false;
          d.querySelector('summary').focus();
        });
        if (altPossible) this.alternatives(racine, produit, r, profil);
        const entree = { code, name: produit.name, brand: produit.brand, image: produit.image, score: r.score, color: r.level?.color, species: r.species, profil: profil?.name, attention: (r.compatibility || []).some((c) => c.type === 'alerte'), verif: (r.compatibility || []).some((c) => c.type === 'verif'), statut: r.status === 'medicine' ? (r.familyLabel === 'Antiparasitaire' ? 'Antiparasitaire' : 'Médicament') : r.missing?.includes('sansNote') ? 'Accessoire, sans note' : r.missing?.includes('lot') ? 'Lot, non noté' : r.status === 'insufficient' ? 'Infos manquantes' : '' };
        // « Disponible sur GREENPATTES » : seulement sur la fiche du produit scanné, s'il est vendu sur le site (jamais sur les alternatives)
        venduSurGreenpattes(produit).then((gp) => {
          if (!gp?.url || !zone.isConnected) return;
          zone.querySelector('.carte')?.insertAdjacentHTML('afterend', `<a class="carte encart-gp" href="${esc(gp.url)}" target="_blank" rel="noopener">
            <span><strong>Disponible sur GREENPATTES</strong><small>Produit vendu sur greenpattes.com. Mêmes règles d'analyse que pour tous les produits.</small></span><em>Voir le produit ${icones.chevron}</em></a>`);
        });
        // Rappel officiel (RappelConso) : signalé à tous, en tête de fiche
        rappelPour(code).then((rp) => {
          if (!rp || !zone.isConnected) return;
          marquerRappelVu(code);
          zone.insertAdjacentHTML('afterbegin', rappelHtml(rp));
        });
        const zc = zone.querySelector('#zone-comparer');
        const majComparer = () => {
          if (!zc) return;
          const n = comparaison().length;
          zc.innerHTML = dansComparaison(code)
            ? `<a class="bouton-comparer actif" href="#/comparer">${icones.ok}<span>Dans le comparateur (${n}/${MAX_COMPARAISON})</span>${n > 1 ? '<em>Comparer</em>' : ''}</a>`
            : `<button class="bouton-comparer" type="button" id="comparer">${icones.comparer}<span>Comparer avec d'autres produits</span>${estPremium() ? '' : '<em class="badge-bientot">Premium</em>'}</button>`;
          zc.querySelector('#comparer')?.addEventListener('click', () => {
            if (!estPremium()) { location.hash = '#/comparer'; return; }
            if (!ajouterComparaison(code)) { location.hash = `#/comparer?plein=1&ajout=${code}`; return; }
            majComparer();
          });
        };
        majComparer();
        etoile.hidden = false;
        const majEtoile = (on) => { etoile.setAttribute('aria-pressed', String(on)); etoile.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris'); etoile.innerHTML = on ? icones.etoilePleine : icones.etoile; };
        majEtoile(estFavori(code));
        etoile.addEventListener('click', () => majEtoile(basculerFavori(entree)));
        // Partage de la fiche : feuille de partage du téléphone, sinon lien copié (ou affiché s'il ne peut pas être copié)
        const bPartage = racine.querySelector('#partager');
        bPartage.hidden = false;
        bPartage.addEventListener('click', async () => {
          const noms = nomEtMarque(produit);
          const url = lienProduit(code);
          const res = await partager({ titre: `${noms.nom || 'Produit'} — GREENPATTES Scan`, texte: textePartage(noms, r, rules.version), url });
          if (res === 'copie') confirmer('Lien de la fiche copié');
          if (res === 'echec') {
            const p = racine.querySelector('#lien-partage');
            p.innerHTML = `<span>Lien de la fiche à copier :</span> <a href="${esc(url)}">${esc(url)}</a>`;
            p.hidden = false;
          }
        });
        document.title = `${produit.name || 'Produit'} — GREENPATTES Scan`;
      } catch {
        if (!zone.isConnected) return;
        zone.innerHTML = `<section class="carte"><div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Connexion impossible</strong><br>Vérifiez votre connexion internet puis réessayez.</p></div>
          <button class="bouton-principal bloc" type="button" id="reessayer">Réessayer</button></section>${mentionsHtml(null)}`;
        titreAuFocus();
        zone.querySelector('#reessayer').addEventListener('click', () => this.monter(racine));
      }
    },
  };
}
