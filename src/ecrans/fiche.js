import rules from '../scoring/rules.js';
import { analyze, hasGenericClaim } from '../scoring/engine.js';
import { lienSource, pourAnimalHtml, enBrefHtml, compositionHtml, matieresHtml, noteExpliqueeHtml, origineHtml, fiabiliteHtml, badgeFiabilite, sourcesHtml } from './fiche-blocs.js';
export { compositionHtml };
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
function alertesHtml(alertes) {
  if (!alertes.length) return '';
  return `<section class="alertes" aria-label="Alertes">${alertes.map((a) => `
    <div class="alerte alerte-${a.type}">
      <span class="alerte-icone">${a.type === 'info' ? icones.info : icones.alerte}</span>
      <p>${esc(a.text)} ${lienSource(a.source)}</p>
    </div>`).join('')}</section>`;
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

const statutHtml = (titre, texte) => `<div class="statut statut-analyse">${icones.info}<p><strong>${esc(titre)}</strong><br>${esc(texte)}</p></div>`;

function ficheHtml(produit, r, profil) {
  const alertes = alertesHtml(r.alerts.filter((a) => a.text !== rules.texts.insufficient));
  const animal = pourAnimalHtml(r, profil);
  const fin = `${origineHtml(r)}${fiabiliteHtml(r, produit)}${sourcesHtml(r)}`;
  if (r.status === 'scored') {
    return `<section class="carte carte-score" style="--teinte:${r.level.tint}">
      ${tete(produit, r)}
      <div class="score-bloc" role="img" aria-label="Score Santé ${r.score} sur 100, niveau ${esc(r.level.label)}">
        <span class="score-point" style="background:${r.level.color}"></span>
        <span class="score-chiffres"><strong>${r.score}</strong>/100</span>
        <span class="score-niveau" style="color:${r.level.ink || r.level.color}">${esc(r.level.label)}</span>
      </div>
      ${badgeFiabilite(r, produit)}
      <p class="score-mention">${esc(r.scoreLine)}</p>
      <div class="zone-comparer" id="zone-comparer"></div>
    </section>
    ${alertes}${animal}${enBrefHtml(r)}${compositionHtml(r)}${noteExpliqueeHtml(r)}${fin}`;
  }
  if (r.missing?.includes('notPet')) {
    return `<section class="carte carte-score">${tete(produit, r)}
      ${statutHtml('Pas un produit pour animal ?', r.missingText)}
      <p class="sous">GREENPATTES Scan analyse les produits pour animaux. Si c'en est un, vous pouvez corriger ses catégories sur <a href="${esc(produit.url)}" target="_blank" rel="noopener">Open Products Facts</a>.</p>
      <a class="lien-secondaire" href="#/scan">Scanner un autre produit</a>
    </section>`;
  }
  let statut;
  let plus = '';
  if (r.status === 'medicine') statut = `<div class="statut statut-medicament">${icones.info}<p><strong>${esc(r.familyLabel)} : pas de note</strong></p></div>`;
  else if (r.missing?.includes('sansNote')) statut = statutHtml('Accessoire : pas de note', rules.texts.sansNote);
  else if (r.missing?.includes('lot')) statut = statutHtml('Plusieurs produits ensemble : pas de note', rules.texts.lot);
  else if (r.missing?.length === 1 && r.missing[0] === 'soin') statut = statutHtml('Soin : pas de note', r.melanges.length ? rules.texts.soinMelange.replace('{liste}', r.melanges.map((x) => `« ${x} »`).join(', ')) : rules.texts.soinSansNote);
  else {
    statut = statutHtml('Pas encore de note', r.missingText || '');
    plus = `${produit.source === 'greenpattes'
      ? `<p class="sous">${esc(rules.minimumData[r.family]?.material ? rules.texts.greenpattesMatiere : rules.minimumData[r.family]?.analysis ? rules.texts.greenpattesAnalyse : rules.texts.greenpattesComposition)}</p>`
      : `<p class="sous">Vous pouvez compléter cette fiche sur <a href="${esc(produit.url)}" target="_blank" rel="noopener">${produit.source === 'opf' ? 'Open Products Facts' : 'Open Pet Food Facts'}</a> (${esc(texteACompleter(r.family, rules))}), ou envoyer vos photos à l'équipe GREENPATTES.</p>`}
      ${/^\d{8,14}$/.test(produit.code) ? `<a class="bouton-principal bloc" href="#/ajouter/${esc(produit.code)}">${icones.plus} Compléter ce produit</a>` : ''}`;
  }
  return `<section class="carte carte-score">${tete(produit, r)}${statut}${plus}</section>
    ${alertes}${animal}${r.family === 'jouets' && r.matieres ? matieresHtml(r) : compositionHtml(r)}${fin}`;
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
        const titre = liste.incompatible ? `Autres produits, sans alerte pour ${esc(animal.name)}` : note ? 'Alternatives mieux notées' : 'Produits notés de la même catégorie';
        const vide = liste.incompatible ? `Aucun autre produit sans alerte pour ${esc(animal.name)} trouvé pour l'instant.` : note && r.score >= 100 ? 'Ce produit a déjà la note maximale (100/100) : aucune alternative ne peut être mieux notée.' : 'Aucun produit mieux noté trouvé pour l\'instant dans cette catégorie.';
        zone.innerHTML = `<h2>${titre}</h2>
          <p class="sous">Même espèce, même catégorie${liste.memeAge ? ', même âge' : ''}, triés uniquement par score Santé${animal ? `, sans ceux qui déclenchent une alerte pour ${esc(animal.name)}` : ''}. <a href="#/classement-explique">Comment nous classons</a></p>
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
          + mentionsHtml(produit);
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
