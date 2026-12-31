import { esc, icones, vignetteProduit } from '../ui.js';
import { favoris } from '../app/etat.js';
import { levelFor } from '../scoring/engine.js';
import { barrePage } from './pages.js';
import { estPremium } from '../app/premium-api.js';
import { rappelConnu } from '../app/rappels.js';
import { compatLigne } from '../app/compat-liste.js';
import { nomEtMarque } from '../data/normalize.js';
import rules from '../scoring/rules.js';

export function ligneProduit(e) {
  const niveau = Number.isFinite(e.score) ? levelFor(e.score) : null;
  const image = vignetteProduit(e.image, e.species);
  const { nom, marque } = nomEtMarque(e);
  return `<li><a class="ligne-histo" href="#/produit/${esc(e.code)}">
    ${image}
    <span class="histo-texte">
      <strong>${esc(nom || 'Produit sans nom')}</strong>
      <small>${esc([marque, e.detail].filter(Boolean).join(' · '))}</small>
      ${niveau
        ? `<span class="histo-score"><i style="background:${niveau.color}"></i>${e.score}/100<em style="color:${niveau.ink}">${esc(niveau.label)}</em></span>`
        : `<span class="histo-score neutre"><i></i>${esc(['Médicament', 'Antiparasitaire'].includes(e.statut) ? `${e.statut}, non noté` : e.statut && e.statut !== 'Infos manquantes' ? e.statut : 'Informations manquantes')}</span>`}
      ${rappelConnu(e.code) ? `<span class="histo-alerte histo-rappel">${icones.alerte}Rappel officiel</span>` : ''}
      ${(({ attention, verif, profil }) => (attention ? `<span class="histo-alerte">${icones.alerte}Attention pour ${esc(profil || 'votre animal')}</span>` : verif ? `<span class="histo-alerte histo-verif">${icones.info}À vérifier pour ${esc(profil || 'votre animal')}</span>` : ''))(compatLigne(e))}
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
      ${f.length ? `<ul class="carte liste-histo">${f.map(ligneProduit).join('')}</ul><p class="pied">${esc(rules.mentions.odbl)}</p>`
        : `<div class="carte vide-scans"><span class="vide-icone">${icones.etoile}</span><p><strong>Aucun favori</strong></p><p class="sous">Sur la fiche d'un produit, touchez l'étoile pour le retrouver ici.</p><a class="bouton-principal bloc" href="#/scan">${icones.scan}<span>Scanner un produit</span></a><a class="lien-secondaire" href="#/classements">Voir les produits les mieux notés</a></div>`}
    </div>`,
  };
}
