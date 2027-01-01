import rules from '../scoring/rules.js';
import { badgesDe } from '../app/compat-liste.js';
import { analyze, statutCourt, hasGenericClaim } from '../scoring/engine.js';
import { pourAnimalHtml, compositionHtml, matieresHtml, environnementHtml, methodeHtml, sourcesHtml } from './fiche-blocs.js';
import { pointsHtml } from './fiche-points.js';
export { compositionHtml };
import { chercherProduit, produitPourHumains } from '../data/products.js';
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
    <p class="sous petit">Le rappel concerne certains lots : vérifiez les vôtres sur la fiche officielle. Le score ci-dessous porte seulement sur la composition déclarée. Source : RappelConso (DGCCRF).</p>
    <a class="bouton-principal bloc" href="${esc(rp.lien)}" target="_blank" rel="noopener">Voir la fiche officielle de rappel</a>
  </section>`;
}

const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
function mentionsHtml(produit) {
  return `<footer class="pied pied-fiche">
    <p>${mentionHtml(rules.mentions.methode)}</p>
    ${produit?.source === 'greenpattes' ? `<p>${esc(rules.mentions.greenpattes)}</p>` : produit?.source === 'releve' ? `<p>${esc(fill(rules.mentions.releve, { site: produit.revendeur ? 'd\'un vendeur' : 'du fabricant', date: new Date(produit.releveLe).toLocaleDateString('fr-FR') }))} · <a href="${esc(produit.url)}" target="_blank" rel="noopener nofollow">Voir la page</a></p>` : produit?.contribution ? `<p>${esc(rules.mentions.contribution)}</p>` : produit ? `<p>${esc(rules.mentions.odbl)}${produit.url ? ` · <a href="${esc(produit.url)}" target="_blank" rel="noopener">Voir la fiche d'origine</a>` : ''}</p>` : ''}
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

function tete(produit) {
  const { nom, marque } = nomEtMarque(produit, { garderPoids: !formatQuantite(produit.quantity) });
  return `<div class="produit-tete">
    ${vignetteProduit(produit.image, produit.especeAffichee, { taille: 88, classe: 'produit-image' })}
    <div class="produit-titre">
      <h1${produit.nameLang ? ` lang="${esc(produit.nameLang)}"` : ''}>${esc(majuscule(nom) || 'Produit sans nom')}</h1>
      ${LANGUES[produit.nameLang] ? `<p class="produit-langue">Nom repris tel quel de la fiche en ${LANGUES[produit.nameLang]}</p>` : ''}
      ${descriptionUtile(produit) ? `<p class="produit-description">${esc(descriptionUtile(produit))}</p>` : ''}
      <p class="produit-marque">${esc([marque, formatQuantite(produit.quantity)].filter(Boolean).join(' · '))}</p>
    </div>
  </div>`;
}

const statutHtml = (titre, texte) => `<div class="statut statut-analyse">${icones.info}<p><strong>${esc(titre)}</strong><br>${esc(texte)}</p></div>`;

/** Pourquoi il n'y a pas de note, en une ou deux phrases. */
function sansNoteTexte(produit, r) {
  const m = r.missing || [];
  if (r.status === 'medicine') return r.alerts.find((a) => a.type === 'info')?.text || '';
  if (m.includes('sansNote')) return rules.texts.sansNote;
  if (m.includes('lot')) return rules.texts.lot;
  if (m.includes('complement')) return rules.texts.complement;
  if (m.includes('ambiance')) return rules.texts.ambiance;
  if (m.length === 1 && m[0] === 'lavant') return rules.texts.soinLavant;
  if (m.length === 1 && m[0] === 'soin') return r.melanges.length ? rules.texts.soinMelange.replace('{liste}', r.melanges.map((x) => `« ${x} »`).join(', ')) : rules.texts.soinSansNote;
  return r.missingText || '';
}

function scoreHtml(produit, r) {
  if (r.status === 'scored') {
    return `<div class="score-bloc" role="img" aria-label="Note ${r.score} sur 100, ${esc(r.level.label)}">
      <span class="score-point" style="background:${r.level.color}"></span>
      <span class="score-chiffres"><strong>${r.score}</strong>/100</span>
      <span class="score-pastille" style="background:${r.level.tint};color:${r.level.ink || r.level.color}">${esc(r.level.label)}</span>
    </div>`;
  }
  return `<div class="score-bloc sans-note"><span class="score-point"></span><span class="score-chiffres">Pas de note</span></div>
    <p class="score-raison">${esc(sansNoteTexte(produit, r))}</p>`;
}

/** Un problème sur ce produit ? Trois façons de nous le dire. */
function problemeHtml(produit, r) {
  const sujet = encodeURIComponent(`GREENPATTES Scan : problème sur ${produit.name || 'un produit'} (${produit.code})`);
  const base = ['opf', 'opff'].includes(produit.source) && produit.url;
  return `<details class="repli"><summary>Un problème sur ce produit ?${icones.chevron}</summary><ul class="liens-probleme">
    <li><a href="mailto:contact@greenpattes.com?subject=${sujet}">Signaler une erreur par e-mail</a></li>
    ${/^\d{8,14}$/.test(produit.code) && r.status !== 'scored' && r.status !== 'medicine' ? `<li><a href="#/ajouter/${esc(produit.code)}">Compléter la fiche avec mes photos</a></li>` : ''}
    ${base ? `<li><a href="${esc(produit.url)}" target="_blank" rel="noopener">Corriger la fiche sur ${produit.source === 'opf' ? 'Open Products Facts' : 'Open Pet Food Facts'}</a>${r.status !== 'scored' && r.missing?.some((x) => rules.texts.aCompleter?.[x]) ? `<small>Il manque : ${esc(texteACompleter(r.family, rules, r.missing))}</small>` : ''}</li>` : ''}
    <li><a href="#/fabricants">Je suis le fabricant</a></li></ul></details>`;
}

/**
 * Invitation visible à compléter une fiche sans note faute de données (backlog : « En cours d'analyse »
 * avec invitation à ajouter le produit). Pas pour les produits volontairement non notés (lot, parfum…).
 */
function completerHtml(produit, r) {
  if (r.status !== 'insufficient' || !/^\d{8,14}$/.test(produit.code)) return '';
  if (!(r.missing || []).some((x) => rules.texts.aCompleter?.[x])) return '';
  const envoye = lire('gp-contributions', []).some((c) => c.code === produit.code);
  if (envoye) return '<p class="completer-fiche sous">Merci, vous avez envoyé les photos de ce produit. L\'équipe GREENPATTES les vérifie.</p>';
  return `<div class="completer-fiche"><p class="sous">Vous avez le produit sous la main&nbsp;? Envoyez 3 photos de l'étiquette. Après vérification par l'équipe GREENPATTES, la fiche sera complétée pour tous.</p>
    <a class="lien-secondaire" href="#/ajouter/${esc(produit.code)}">${icones.plus} Compléter avec mes photos</a></div>`;
}

// Structure demandée par Chloé le 21/12/2026 : titre, marque, note, analyse pour l'animal, onglets
// (composition ou matières, environnement), qualités, points de vigilance, puis méthode, sources, problème, mentions.
function ficheHtml(produit, r, profil) {
  if (r.missing?.includes('notPet')) {
    return `<section class="carte carte-score">${tete(produit)}
      ${statutHtml('Pas un produit pour animal ?', r.missingText)}
      <p class="sous">GREENPATTES Scan analyse les produits pour animaux. Si c'en est un, vous pouvez corriger ses catégories sur <a href="${esc(produit.url)}" target="_blank" rel="noopener">${produit.source === 'opff' ? 'Open Pet Food Facts' : 'Open Products Facts'}</a>, ou <a href="#/ajouter/${esc(produit.code)}">nous envoyer ses photos</a>.</p>
      <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
    </section>`;
  }
  const accessoire = r.family === 'jouets' && r.matieres;
  const compo = accessoire ? matieresHtml(r) : compositionHtml(r);
  const onglet = (id, titre, actif) => `<button type="button" role="tab" id="o-${id}" aria-controls="p-${id}" aria-selected="${actif}"${actif ? '' : ' tabindex="-1"'}>${titre}</button>`;
  return `<section class="carte carte-score">${tete(produit)}${scoreHtml(produit, r)}</section>
    ${pourAnimalHtml(r, profil)}
    <section class="carte analyses">
      <div class="onglets-fiche" role="tablist" aria-label="Analyses">${onglet('compo', accessoire ? 'Matières' : 'Composition', true)}${onglet('env', 'Environnement', false)}</div>
      <div role="tabpanel" id="p-compo" aria-labelledby="o-compo">${pointsHtml(r)}${compo || (r.status === 'medicine' ? '<p class="sous compo-absente">Pour un médicament vétérinaire ou un biocide, nous n\'analysons pas la composition. Elle est écrite sur sa notice ou son emballage. Demandez conseil à votre vétérinaire ou à votre pharmacien.</p>' : `<p class="sous compo-absente">${r.missing?.includes('unreadable') ? 'La liste des ingrédients n\'a pas pu être lue.' : r.family === 'litieres' ? 'La matière de la litière n\'est pas indiquée.' : 'La liste des ingrédients manque.'}</p>`)}${completerHtml(produit, r)}</div>
      <div role="tabpanel" id="p-env" aria-labelledby="o-env" hidden>${environnementHtml(r)}</div>
    </section>
    <div id="apres-analyses"></div>`;
}
const basHtml = (produit, r) => (r.missing?.includes('notPet') ? '' : `<section class="carte replis">${methodeHtml(r)}${sourcesHtml(r, produit)}${problemeHtml(produit, r)}</section>`);

/** Code inconnu des bases pour animaux mais trouvé dans Open Food Facts ou Open Beauty Facts (23/12). */
function pourHumainsHtml(code, h) {
  const quoi = h.nom ? `« ${esc(h.nom)} »${h.marque ? ` (${esc(h.marque)})` : ''}` : 'un produit';
  const ajout = `<a class="bouton-principal bloc" href="#/ajouter/${esc(code)}">${icones.plus} Ajouter ce produit</a>`;
  if (h.pourAnimal) {
    return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Produit pas encore analysé</strong><br>Ce code correspond à ${quoi} dans ${esc(h.nomBase)}, la base des produits pour les humains. Sa fiche n'est pas dans Open Pet Food Facts : nous ne pouvons pas l'analyser.</p></div>
    <p class="sous">Ajoutez-le en 3 photos : après vérification par l'équipe GREENPATTES, sa fiche sera disponible pour tous.</p>
    ${ajout}
    <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
  </section>`;
  }
  const genre = h.genre === 'cosmetique'
    ? { titre: 'Soin pour les humains', nature: 'un produit d\'hygiène ou de beauté pour les humains', conseil: 'Avant d\'utiliser un soin pour humains sur votre animal, demandez conseil à votre vétérinaire.' }
    : { titre: 'Aliment pour les humains', nature: 'un aliment pour les humains', conseil: 'Avant de donner un aliment pour humains à votre animal, demandez conseil à votre vétérinaire.' };
  return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">${genre.titre}</strong><br>Ce code correspond à ${quoi}, ${genre.nature} (base ${esc(h.nomBase)}). GREENPATTES Scan analyse seulement les produits pour animaux.</p></div>
    <p class="sous">${genre.conseil}</p>
    <a class="bouton-principal bloc" href="#/scan">Scanner un autre produit</a>
    <a class="lien-secondaire" href="#/ajouter/${esc(code)}">C'est un produit pour animal&nbsp;? Ajoutez-le</a>
  </section>`;
}

function mentionsHumains(h) {
  return `<footer class="pied pied-fiche">
    <p>${mentionHtml(rules.mentions.methode)}</p>
    <p>${esc(fill(rules.mentions.odblHumains, { base: h.nomBase }))} · <a href="${esc(h.url)}" target="_blank" rel="noopener">Voir la fiche d'origine</a></p>
  </footer>`;
}

function inconnuHtml(code, humain = null) {
  const envoye = lire('gp-contributions', []).some((c) => c.code === code);
  if (envoye) {
    return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Produit envoyé, en vérification</strong><br>Merci ! Vous avez envoyé les photos de ce produit (code ${esc(code)}). L'équipe GREENPATTES vérifie les informations. Vous recevrez un e-mail dès que la fiche sera publiée.</p></div>
    <a class="bouton-principal bloc" href="#/compte">Voir mes contributions</a>
    <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
  </section>`;
  }
  // Fiche de greenpattes.com ou relevée chez une marque, retirée depuis : ce n'est pas un code-barres à ajouter
  if (!/^\d+$/.test(code)) {
    return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Cette fiche n'est plus disponible</strong><br>Le produit a été retiré de nos listes, ou le lien est incomplet.</p></div>
    <a class="bouton-principal bloc" href="#/recherche">Rechercher un produit</a>
    <a class="lien-secondaire" href="#/scan">Scanner un produit</a>
  </section>`;
  }
  if (humain) return pourHumainsHtml(code, humain);
  return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">Produit introuvable</strong><br>Le code ${esc(code)} n'est ni dans Open Pet Food Facts ni dans Open Products Facts. Ce n'est peut-être pas un produit pour animal.</p></div>
    <p class="sous">C'est un produit pour animal&nbsp;? Ajoutez-le en 3 photos : après vérification par l'équipe GREENPATTES, sa fiche sera disponible pour tous.</p>
    <a class="bouton-principal bloc" href="#/ajouter/${esc(code)}">${icones.plus} Ajouter ce produit</a>
    <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
  </section>`;
}

/** Onglets « Composition » et « Environnement » (flèches du clavier comprises). */
function brancherOnglets(zone) {
  const onglets = [...zone.querySelectorAll('[role="tab"]')];
  const ouvrir = (o, focus) => {
    for (const x of onglets) { const oui = x === o; x.setAttribute('aria-selected', oui); x.tabIndex = oui ? 0 : -1; zone.querySelector(`#${x.getAttribute('aria-controls')}`).hidden = !oui; }
    if (focus) o.focus();
  };
  onglets.forEach((o, i) => {
    o.addEventListener('click', () => ouvrir(o));
    o.addEventListener('keydown', (e) => { if (['ArrowRight', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); ouvrir(onglets[(i + 1) % onglets.length], true); } });
  });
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
        const titre = liste.incompatible ? `Autres produits, sans alerte pour ${esc(animal.name)}` : note ? 'Alternatives mieux notées' : 'Produits notés de la même catégorie';
        const vide = liste.incompatible ? `Aucun autre produit sans alerte pour ${esc(animal.name)} trouvé pour l'instant.` : note && r.score >= 100 ? 'Ce produit a déjà la note maximale (100/100) : aucune alternative ne peut être mieux notée.' : r.family === 'soins' ? 'Aucun soin du même usage mieux noté trouvé pour l\'instant.' : r.additifLitiere ? 'Aucun autre désodorisant pour litière mieux noté trouvé pour l\'instant.' : 'Aucun produit mieux noté trouvé pour l\'instant dans cette catégorie.';
        zone.innerHTML = `<h2>${titre}</h2>
          <p class="sous">${r.additifLitiere ? 'Même usage' : liste.sansEspece ? 'Même catégorie' : r.family === 'soins' ? 'Même espèce, même usage' : 'Même espèce, même catégorie'}${liste.memeAge ? ', même âge' : ''}${liste.vegetale ? ', recette sans ingrédient d\'origine animale' : ''}, triés uniquement par score${animal ? `, sans ceux qui déclenchent une alerte pour ${esc(animal.name)}` : ''}.${liste.formatInconnu && liste.length ? ' La fiche ne dit pas s\'il s\'agit de croquettes ou de pâtée : la liste peut mélanger les deux.' : ''} <a href="#/classement-explique">Comment nous classons</a></p>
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
          // Pas un produit pour animal ? Les bases ouvertes des produits pour humains le disent souvent (3 s au plus)
          const humain = /^\d+$/.test(code) && !lire('gp-contributions', []).some((c) => c.code === code) ? await produitPourHumains(code).catch(() => null) : null;
          if (!zone.isConnected) return;
          zone.innerHTML = inconnuHtml(code, humain) + (humain ? mentionsHumains(humain) : mentionsHtml(null));
          titreAuFocus();
          return;
        }
        const r = analyze(produit, profil);
        // Historique enregistré même si l'utilisateur a déjà quitté la fiche
        if (!r.missing?.includes('notPet')) ajouterHistorique({
          code, name: produit.name, brand: produit.brand, image: produit.image,
          score: r.score, color: r.level?.color, species: r.species, profil: profil?.name, ...(profil ? badgesDe(r) : { attention: false, verif: false }),
          statut: statutCourt(r),
        });
        if (!zone.isConnected) return;
        const altPossible = r.status !== 'medicine' && (r.species || r.family === 'litieres');
        produit.especeAffichee = r.species;
        zone.innerHTML = ficheHtml(produit, r, profil)
          + (altPossible ? '<section class="carte alternatives" id="alternatives" hidden></section>' : '')
          + basHtml(produit, r) + mentionsHtml(produit);
        brancherOnglets(zone);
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
        const entree = { code, name: produit.name, brand: produit.brand, image: produit.image, score: r.score, color: r.level?.color, species: r.species, profil: profil?.name, ...(profil ? badgesDe(r) : { attention: false, verif: false }), statut: statutCourt(r) };
        // « Disponible sur GREENPATTES » : seulement sur la fiche du produit scanné, s'il est vendu sur le site (jamais sur les alternatives)
        venduSurGreenpattes(produit).then((gp) => {
          if (!gp?.url || !zone.isConnected) return;
          zone.querySelector('#apres-analyses')?.insertAdjacentHTML('beforeend', `<a class="carte encart-gp" href="${esc(gp.url)}" target="_blank" rel="noopener">
            <span><strong>Disponible sur GREENPATTES</strong><small>Produit vendu sur greenpattes.com. Mêmes règles d'analyse que pour tous les produits.</small></span><em>Voir le produit ${icones.chevron}</em></a>`);
        });
        // Rappel officiel (RappelConso) : signalé à tous, en tête de fiche
        rappelPour(code).then((rp) => {
          if (!rp || !zone.isConnected) return;
          marquerRappelVu(code, rp);
          zone.insertAdjacentHTML('afterbegin', rappelHtml(rp));
        });
        const zc = zone.querySelector('#apres-analyses');
        const majComparer = () => {
          if (!zc || r.status !== 'scored') return;
          const n = comparaison().length;
          zc.querySelector('.zone-comparer')?.remove();
          zc.insertAdjacentHTML('beforeend', `<div class="zone-comparer">${dansComparaison(code)
            ? `<a class="bouton-comparer actif" href="#/comparer">${icones.ok}<span>Dans le comparateur (${n}/${MAX_COMPARAISON})</span>${n > 1 ? '<em>Comparer</em>' : ''}</a>`
            : `<button class="bouton-comparer" type="button" id="comparer">${icones.comparer}<span>Comparer avec d'autres produits</span>${estPremium() ? '' : '<em class="badge-bientot">Premium</em>'}</button>`}</div>`);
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
          const res = await partager({ titre: `${noms.nom || 'Produit'} — GREENPATTES Scan`, texte: textePartage(noms, r), url });
          if (res === 'copie') confirmer('Lien de la fiche copié');
          if (res === 'echec') {
            const p = racine.querySelector('#lien-partage');
            p.innerHTML = `<span>Lien de la fiche à copier :</span> <a href="${esc(url)}">${esc(url)}</a>`;
            p.hidden = false;
          }
        });
        document.title = `${produit.name || 'Produit'} — GREENPATTES Scan`;
      } catch (e) {
        if (!zone.isConnected) return;
        // Base de produits qui ne répond pas (connexion pourtant active) : ne pas accuser la connexion du téléphone
        const base = e?.message === 'base-injoignable';
        const titre = base ? 'Base de produits indisponible' : 'Connexion impossible';
        const texte = base ? 'Une des bases de produits ne répond pas pour le moment. Réessayez dans quelques instants.' : 'Vérifiez votre connexion internet puis réessayez.';
        zone.innerHTML = `<section class="carte"><div class="statut statut-analyse">${icones.info}<p><strong role="heading" aria-level="1">${titre}</strong><br>${texte}</p></div>
          <button class="bouton-principal bloc" type="button" id="reessayer">Réessayer</button></section>${mentionsHtml(null)}`;
        titreAuFocus();
        zone.querySelector('#reessayer').addEventListener('click', () => this.monter(racine));
      }
    },
  };
}
