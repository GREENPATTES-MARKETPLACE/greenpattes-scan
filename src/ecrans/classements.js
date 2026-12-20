import { esc } from '../ui.js';
import { illusEspece } from '../animaux-illus.js';
import { CATEGORIES, classement, agesClassement } from '../data/recherche.js';
import { profilActif } from '../app/etat.js';
import { barrePage } from './pages.js';
import { ligneProduit } from './favoris.js';
import rules from '../scoring/rules.js';

// Liste courte (bases ouvertes encore peu remplies pour cette catégorie) : on invite à scanner et à ajouter des produits
const PEU_DE_PRODUITS = 5;
const PEU_HTML = '<div class="carte vide-scans peu-produits"><p><strong>Peu de fiches complètes pour l\'instant</strong></p><p class="sous">Seuls les produits dont l\'étiquette est complète dans les bases ouvertes peuvent être notés et classés. Scannez les produits de votre animal : s\'ils manquent, la fiche vous propose de les ajouter.</p><a class="lien-secondaire" href="#/scan">Scanner un produit</a></div>';

export function pageClassements(params) {
  const profil = profilActif();
  const defaut = CATEGORIES.find((c) => c.espece === profil?.species) || CATEGORIES[0];
  const choisie = CATEGORIES.find((c) => c.id === params.get('c')) || defaut;
  const ages = agesClassement(choisie);
  const age = ages.some((a) => a.id === params.get('a')) ? params.get('a') : null;
  const puceAge = (id, libelle) => `<a class="puce-age${id === age ? ' active' : ''}" href="#/classements?c=${choisie.id}${id ? `&a=${id}` : ''}"${id === age ? ' aria-current="true"' : ''}>${esc(libelle)}</a>`;
  const filtreAges = ages.length
    ? `<nav class="filtre-ages" aria-label="Âge annoncé sur l'étiquette">${puceAge(null, 'Tous')}${ages.map((a) => puceAge(a.id, a.libelle)).join('')}</nav>${age ? `<p class="sous intro-classement">Produits dont l'étiquette annonce cet âge${age === 'adulte' ? ' (ou aucun âge précis)' : ''}, ou tous les âges. Notes et ordre inchangés.</p>` : ''}`
    : '';
  const puces = CATEGORIES.map((c) => `<a class="puce-cat${c.id === choisie.id ? ' active' : ''}" href="#/classements?c=${c.id}"${c.id === choisie.id ? ' aria-current="true"' : ''}>${illusEspece(c.espece, 26, c.id === choisie.id ? '#A4E6C3' : '#E1F5EC')}<span>${esc(c.libelle)}</span></a>`).join('');
  return {
    titre: 'Classements',
    onglet: null,
    html: `${barrePage('Classements')}
    <div class="defile-puces" role="navigation" aria-label="Catégories">${puces}</div>
    <div class="contenu">
      <p class="sous intro-classement">Les produits les plus scannés de la catégorie et ceux du catalogue greenpattes.com, triés uniquement par score Santé. <a href="#/classement-explique">Comment nous classons</a></p>${choisie.note ? `<p class="sous intro-classement">${esc(choisie.note)}</p>` : ''}
      ${filtreAges}
      <div id="classement" aria-live="polite"><section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section></div>
      <p class="pied">${esc(rules.mentions.odbl)}<span id="mention-gp" hidden><br>Produits vendus sur greenpattes.com : fiche publiée par le vendeur.</span></p>
    </div>`,
    async monter(racine) {
      const zone = racine.querySelector('#classement');
      racine.querySelector('.puce-cat.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      try {
        const liste = await classement(choisie.id, profil, age);
        // Mention du catalogue greenpattes.com seulement si la liste contient un de ses produits
        racine.querySelector('#mention-gp').hidden = !liste.some((p) => p.gp);
        zone.innerHTML = liste.length
          ? `<ol class="carte liste-histo classement">${liste.map((p, i) => ligneProduit(p).replace('<li>', `<li><span class="rang">${i + 1}</span>`)).join('')}</ol>${liste.length < PEU_DE_PRODUITS ? PEU_HTML : ''}`
          : `<div class="carte vide-scans"><p><strong>Pas encore assez de produits notés</strong></p><p class="sous">Les bases ouvertes contiennent encore peu de fiches complètes dans cette catégorie${age ? ' pour cet âge' : ''}. Scannez les produits de votre animal : s'ils manquent, la fiche vous propose de les ajouter.</p><a class="lien-secondaire" href="#/scan">Scanner un produit</a></div>`;
      } catch {
        zone.innerHTML = '<div class="carte vide-scans"><p><strong>Connexion impossible</strong></p><p class="sous">Vérifiez votre connexion internet puis réessayez.</p></div>';
      }
    },
  };
}
