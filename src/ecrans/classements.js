// Classements par rayon : mêmes titres que le menu de greenpattes.com. Un appui sur un rayon ouvre sa liste.
import { esc, icones } from '../ui.js';
import { illusEspece } from '../animaux-illus.js';
import { CATEGORIES, classement, agesClassement, produitsDuRayon } from '../data/recherche.js';
import { MENU, rayonParId, animalDuMenu } from '../data/rayons.js';
import { profilActif } from '../app/etat.js';
import { barrePage } from './pages.js';
import { ligneProduit } from './favoris.js';
import rules from '../scoring/rules.js';

// Liste courte (bases ouvertes encore peu remplies pour cette catégorie) : on invite à scanner et à ajouter des produits
const PEU_DE_PRODUITS = 5;
const PAR_PAGE = 30;
const PEU_HTML = '<div class="carte vide-scans peu-produits"><p><strong>Peu de fiches complètes pour l\'instant</strong></p><p class="sous">Seuls les produits dont l\'étiquette est complète dans les bases ouvertes peuvent être notés et classés. Scannez les produits de votre animal : s\'ils manquent, la fiche vous propose de les ajouter.</p><a class="lien-secondaire" href="#/scan">Scanner un produit</a></div>';
const sansCompat = (h) => h.replace(/<span class="histo-alerte(?: histo-verif)?">.*?<\/span>/g, '');
const ligneDe = (p, avec) => (avec ? ligneProduit(p) : sansCompat(ligneProduit(p)));
const numeroter = (liste, avec = true) => liste.map((p, i) => ligneDe(p, avec).replace('<li>', `<li><span class="rang">${i + 1}</span>`)).join('');
// « Accessoire, sans note » répété à chaque ligne n'apprend rien : c'est dit une fois au-dessus de la liste
const ligneSansNote = (p, avec) => (/sans note$/.test(p.statut || '') ? ligneDe(p, avec).replace(/<span class="histo-score neutre">.*?<\/span>/, '') : ligneDe(p, avec));

// Place dans la liste, gardée le temps d'aller voir une fiche (en mémoire seulement)
const memoire = {
  place: null, etat: null,
  garder(id) { this.place = { id, y: window.scrollY, ...(this.etat?.() || {}) }; },
  lire(id) { return this.place?.id === id ? this.place : null; },
  effacer() { this.place = null; },
};

export function pageClassements(params) {
  const rayon = rayonParId(params.get('c'));
  return rayon ? pageRayon(rayon, params) : pageMenu(params);
}

// ---------- Menu : animal, puis rayons ----------
function pageMenu(params) {
  const choisi = MENU.find((a) => a.id === params.get('e')) || animalDuMenu(profilActif()?.species) || MENU[0];
  const actif = profilActif();
  const sansRayon = actif?.species && !animalDuMenu(actif.species) ? `<p class="sous intro-classement">Il n'y a pas encore de rayon pour les ${esc(rules.pluriels[actif.species])}. Vous pouvez scanner les produits de ${esc(actif.name)}.</p>` : '';
  const puces = MENU.map((a) => `<a class="puce-cat${a.id === choisi.id ? ' active' : ''}" href="#/classements?e=${a.id}"${a.id === choisi.id ? ' aria-current="true"' : ''}>${illusEspece(a.id, 26, a.id === choisi.id ? '#A4E6C3' : '#E1F5EC')}<span>${esc(a.libelle)}</span></a>`).join('');
  const lien = (s) => `<li><a class="rayon" href="#/classements?c=${s.id}" data-rayon="${s.id}"><span>${esc(s.libelle)}</span><small></small>${icones.chevron}</a></li>`;
  return {
    titre: 'Classements',
    onglet: null,
    html: `${barrePage('Classements')}
    <div class="defile-puces" role="navigation" aria-label="Animaux">${puces}</div>
    <div class="contenu">
      <p class="sous intro-classement">Choisissez un rayon. Les produits notés sont triés uniquement par score Santé. <a href="#/classement-explique">Comment nous classons</a></p>
      ${sansRayon}
      ${choisi.rayons.map((r) => `<section class="carte rayons"><h2>${esc(r.libelle)}</h2><ul>${r.sous.map(lien).join('')}</ul></section>`).join('')}
    </div>`,
    async monter(racine) {
      racine.querySelector('.puce-cat.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      // Nombre de produits des rayons du catalogue : on sait avant d'appuyer si le rayon est vide
      for (const s of choisi.rayons.flatMap((r) => r.sous).filter((x) => !x.cat)) {
        const { notes, sansNote } = await produitsDuRayon(s);
        const n = notes.length + sansNote.length;
        const a = racine.querySelector(`[data-rayon="${s.id}"]`);
        if (!a) return;
        a.querySelector('small').textContent = n ? `${n} produit${n > 1 ? 's' : ''}` : 'Aucun produit';
        a.classList.toggle('rayon-vide', !n);
      }
    },
  };
}

// ---------- Un rayon ----------
const pourquoiSansNote = (liste) => {
  const a = (mot) => liste.some((p) => String(p.statut).startsWith(mot));
  return [a('Accessoire') ? 'Un accessoire n\'a pas de note : la fiche explique ses matières.' : '',
    a('Complément') ? 'Un complément alimentaire n\'a pas de note : la fiche explique sa composition.' : '',
    a('Soin') || a('Infos') || a('Lot') ? `${liste.every((p) => /^(Soin|Infos|Lot)/.test(p.statut)) ? 'Ces' : 'Certains'} produits n\'ont pas de note, car l\'étiquette n\'en dit pas assez.` : '',
    a('Médicament') || a('Antiparasitaire') ? 'Les antiparasitaires et les médicaments ne sont jamais notés.' : ''].filter(Boolean).join(' ');
};

function pageRayon(rayon, params) {
  const actif = profilActif();
  // Rayon d'un autre animal : « Ne convient pas à Minou » sur chaque ligne n'apprend rien, on le dit une fois
  const autreAnimal = actif?.species && animalDuMenu(actif.species)?.id !== rayon.espece;
  const profil = autreAnimal ? null : actif;
  const cat = rayon.cat ? CATEGORIES.find((c) => c.id === rayon.cat) : null;
  const ages = agesClassement(cat);
  const age = ages.some((a) => a.id === params.get('a')) ? params.get('a') : null;
  const puceAge = (id, libelle) => `<a class="puce-age${id === age ? ' active' : ''}" href="#/classements?c=${rayon.id}${id ? `&a=${id}` : ''}"${id === age ? ' aria-current="true"' : ''}>${esc(libelle)}</a>`;
  const filtreAges = ages.length
    ? `<nav class="filtre-ages" aria-label="Âge annoncé sur l'étiquette">${puceAge(null, 'Tous')}${ages.map((a) => puceAge(a.id, a.libelle)).join('')}</nav>${age ? `<p class="sous intro-classement">Produits dont l'étiquette annonce cet âge${age === 'adulte' ? ' (ou aucun âge précis)' : ''}, ou tous les âges. Notes et ordre inchangés.</p>` : ''}`
    : '';
  const titre = rayon.libelle === 'Tout voir' ? rayon.rayon : rayon.libelle;
  const chemin = [rayon.animal, rayon.rayon].filter((x) => x !== titre).join(' · ');
  return {
    titre: `Classement : ${titre}`,
    onglet: null,
    html: `${barrePage(esc(titre))}
    <div class="contenu">
      <p class="chemin-rayon"><a href="#/classements?e=${rayon.espece}">${esc(chemin)}</a></p>
      ${autreAnimal ? `<p class="sous intro-classement">Ce rayon n'est pas celui de ${esc(actif.name)}. Les alertes pour ${esc(actif.name)} s'affichent sur chaque fiche.</p>` : ''}
      ${cat ? `<p class="sous intro-classement">Les produits les plus scannés de la catégorie et ceux du catalogue greenpattes.com, triés uniquement par score Santé. <a href="#/classement-explique">Comment nous classons</a></p>` : ''}${cat?.note ? `<p class="sous intro-classement">${esc(cat.note)}</p>` : ''}
      ${filtreAges}
      <div id="classement" aria-live="polite"><section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section></div>
      ${cat ? `<p class="pied">${esc(rules.mentions.odbl)}<span id="mention-gp" hidden><br>Produits vendus sur greenpattes.com : fiche publiée par le vendeur.</span></p>` : '<p class="pied">Données : fiches publiées par les vendeurs sur greenpattes.com</p>'}
    </div>`,
    async monter(racine) {
      const zone = racine.querySelector('#classement');
      memoire.etat = null;
      try {
        if (cat) await afficherClassement(racine, zone, rayon, profil, age);
        else await afficherCatalogue(zone, rayon, profil);
        // Retour depuis une fiche : même filtre, même longueur, même endroit dans la liste
        const garde = memoire.lire(rayon.id);
        if (garde && zone.isConnected) { memoire.effacer(); window.scrollTo(0, garde.y); }
        zone.addEventListener('click', (e) => { if (e.target.closest('a.ligne-histo')) memoire.garder(rayon.id); });
      } catch {
        zone.innerHTML = '<div class="carte vide-scans"><p><strong>Connexion impossible</strong></p><p class="sous">Vérifiez votre connexion internet puis réessayez.</p></div>';
      }
    },
  };
}

async function afficherClassement(racine, zone, rayon, profil, age) {
  const liste = await classement(rayon.cat, profil, age, rayon.format || null);
  if (!zone.isConnected) return;
  // Mention du catalogue greenpattes.com seulement si la liste contient un de ses produits
  racine.querySelector('#mention-gp').hidden = !liste.some((p) => p.gp);
  zone.innerHTML = liste.length
    ? `${liste.length === PAR_PAGE ? `<h2 class="titre-section">Les ${PAR_PAGE} mieux notés</h2>` : ''}<ol class="carte liste-histo classement">${numeroter(liste, !!profil)}</ol>${liste.length < PEU_DE_PRODUITS ? PEU_HTML : ''}`
    : `<div class="carte vide-scans"><p><strong>Pas encore assez de produits notés</strong></p><p class="sous">Les bases ouvertes contiennent encore peu de fiches complètes dans cette catégorie${age ? ' pour cet âge' : ''}. Scannez les produits de votre animal : s'ils manquent, la fiche vous propose de les ajouter.</p><a class="lien-secondaire" href="#/scan">Scanner un produit</a></div>`;
}

async function afficherCatalogue(zone, rayon, profil) {
  const { notes, sansNote } = await produitsDuRayon(rayon, profil);
  if (!zone.isConnected) return;
  if (!notes.length && !sansNote.length) {
    zone.innerHTML = '<div class="carte vide-scans"><p><strong>Pas encore de produit dans ce rayon</strong></p><p class="sous">Il se remplira quand des vendeurs y ajouteront des produits sur greenpattes.com. Vous pouvez déjà scanner les vôtres.</p><a class="lien-secondaire" href="#/scan">Scanner un produit</a></div>';
    return;
  }
  // Matières les plus citées : un filtre utile pour les accessoires, sans dire laquelle est « la meilleure »
  const compte = {};
  for (const p of sansNote) for (const m of String(p.detail || '').split(', ').filter(Boolean)) compte[m] = (compte[m] || 0) + 1;
  const matieres = Object.entries(compte).filter(([, n]) => n < sansNote.length).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([m]) => m);
  const garde = memoire.lire(rayon.id);
  let choisie = matieres.includes(garde?.matiere) ? garde.matiere : null; let visibles = garde?.visibles || PAR_PAGE;
  const dessiner = () => {
    const l = choisie ? sansNote.filter((p) => String(p.detail).split(', ').includes(choisie)) : sansNote;
    zone.innerHTML = `<p class="sous intro-classement">Ce rayon contient seulement des produits vendus sur greenpattes.com, notre boutique. <a href="#/classement-explique">Comment nous classons</a></p>
      ${notes.length && !choisie ? (notes.length > 1 ? `<h2 class="titre-section">Classés par score Santé</h2><ol class="carte liste-histo classement">${numeroter(notes, !!profil)}</ol>` : `<h2 class="titre-section">Un seul produit noté</h2><ul class="carte liste-histo">${ligneDe(notes[0], !!profil)}</ul>`) : ''}
      ${sansNote.length ? `<h2 class="titre-section">${notes.length ? 'Sans note' : 'Par ordre alphabétique'}</h2>
        <p class="sous intro-classement">${esc(pourquoiSansNote(sansNote))} ${notes.length ? 'Ils sont rangés par ordre alphabétique.' : 'Il n\'y a donc pas de classement.'}</p>
        ${sansNote.length >= PEU_DE_PRODUITS && matieres.length > 1 ? `<div class="filtre-ages" role="group" aria-label="Filtrer par matière">${[null, ...matieres].map((m) => `<button type="button" class="puce-age" data-matiere="${esc(m || '')}" aria-pressed="${m === choisie}">${esc(m || 'Toutes')}</button>`).join('')}</div>` : ''}
        <ul class="carte liste-histo">${l.slice(0, visibles).map((p) => ligneSansNote(p, !!profil)).join('')}</ul>
        ${l.length > visibles ? `<button type="button" class="bouton-contour-vert bloc-lien" id="plus-produits">Voir plus (${l.length - visibles})</button>` : ''}` : ''}`;
  };
  dessiner();
  memoire.etat = () => ({ matiere: choisie, visibles });
  zone.addEventListener('click', (e) => {
    const m = e.target.closest('[data-matiere]');
    if (m) { choisie = m.dataset.matiere || null; visibles = PAR_PAGE; dessiner(); zone.querySelector(`[data-matiere="${CSS.escape(choisie || '')}"]`)?.focus(); } else if (e.target.closest('#plus-produits')) { visibles += PAR_PAGE; dessiner(); }
  });
}
