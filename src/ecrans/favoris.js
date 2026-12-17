import { esc, icones } from '../ui.js';
import { favoris } from '../app/etat.js';
import { levelFor } from '../scoring/engine.js';
import { illusEspece } from '../animaux-illus.js';
import { barrePage } from './pages.js';
import { estPremium } from '../app/premium-api.js';
import { compatLigne } from '../app/compat-liste.js';

export function ligneProduit(e) {
  const niveau = Number.isFinite(e.score) ? levelFor(e.score) : null;
  const repli = `<span class="vignette-vide">${e.species ? illusEspece(e.species, 52, '#F2FAF6') : icones.patte}</span>`;
  const image = e.image
    ? `<img src="${esc(e.image)}" alt="" loading="lazy" width="56" height="56" onerror="this.hidden=true;this.nextElementSibling.hidden=false">${repli.replace('class="vignette-vide"', 'class="vignette-vide" hidden')}`
    : repli;
  return `<li><a class="ligne-histo" href="#/produit/${esc(e.code)}">
    ${image}
    <span class="histo-texte">
      <strong>${esc(e.name || 'Produit ' + e.code)}</strong>
      <small>${esc(e.brand && e.brand.toLowerCase() !== String(e.name).toLowerCase() ? e.brand : '')}</small>
      ${niveau
        ? `<span class="histo-score"><i style="background:${niveau.color}"></i>${e.score}/100<em style="color:${niveau.ink}">${esc(niveau.label)}</em></span>`
        : `<span class="histo-score neutre"><i></i>${esc(['Médicament', 'Antiparasitaire'].includes(e.statut) ? `${e.statut}, non noté` : 'Informations manquantes')}</span>`}
      ${(({ attention, verif, profil }) => (attention ? `<span class="histo-alerte">${icones.alerte}Ne convient pas à ${esc(profil || 'votre animal')}</span>` : verif ? `<span class="histo-alerte histo-verif">${icones.info}À vérifier pour ${esc(profil || 'votre animal')}</span>` : ''))(compatLigne(e))}
    </span>
    <span class="chevron">${icones.chevron}</span>
  </a></li>`;
}

export function pageFavoris() {
  const f = favoris();
  return {
    titre: 'Mes favoris',
    onglet: null,
    html: `${barrePage('Mes favoris')}
    <div class="contenu">
      ${f.length > 1 ? `<a class="bouton-contour-vert bloc-lien" href="#/comparer/favoris">${icones.podium}<span>Comparer des favoris</span>${estPremium() ? '' : '<em class="badge-bientot">Premium</em>'}</a>` : ''}
      ${f.length ? `<ul class="carte liste-histo">${f.map(ligneProduit).join('')}</ul>`
        : `<div class="carte vide-scans"><span class="vide-icone">${icones.etoile}</span><p><strong>Aucun favori</strong></p><p class="sous">Sur la fiche d'un produit, touchez l'étoile pour le retrouver ici.</p></div>`}
    </div>`,
  };
}
