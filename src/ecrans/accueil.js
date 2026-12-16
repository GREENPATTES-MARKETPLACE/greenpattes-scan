import rules from '../scoring/rules.js';
import logoBlanc from '../logo-blanc.svg';
import { esc, icones, avatar } from '../ui.js';
import { profilActif, historique, ageTexte } from '../app/etat.js';

function animalHtml() {
  const p = profilActif();
  if (!p) {
    return `<a class="carte animal-carte vide" href="#/animaux/nouveau">
      <span class="avatar avatar-vide" aria-hidden="true">${icones.plus}</span>
      <span class="animal-texte"><strong>Ajouter mon animal</strong><small>Alertes selon son espèce, son âge et ses allergies</small></span>
      <span class="chevron">${icones.chevron}</span>
    </a>`;
  }
  const details = [rules.species[p.species]?.label, ageTexte(p.ageMonths)].filter(Boolean).join(' · ');
  return `<a class="carte animal-carte" href="#/animaux">
    ${avatar(p.name)}
    <span class="animal-texte"><small>Analyses pour</small><strong>${esc(p.name)}</strong><small>${esc(details)}</small></span>
    <span class="chevron">${icones.chevron}</span>
  </a>`;
}

function derniersHtml() {
  const h = historique().slice(0, 8);
  if (!h.length) {
    return `<div class="carte vide-scans">
      <span class="vide-icone">${icones.scan}</span>
      <p><strong>Aucun produit scanné</strong></p>
      <p class="sous">Visez le code-barres d'un aliment, d'une litière ou d'un soin pour voir son score.</p>
      <a class="bouton-principal bloc" href="#/scan">Scanner un produit</a>
      <a class="lien-secondaire" href="#/scan?saisie=1">Saisir le code à la main</a>
    </div>`;
  }
  return `<ul class="carte liste-produits">${h.map((e) => `
    <li><a class="ligne-produit" href="#/produit/${esc(e.code)}">
      ${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy" width="48" height="48" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="vignette-vide" hidden>${icones.patte}</span>` : `<span class="vignette-vide">${icones.patte}</span>`}
      <span class="ligne-texte"><strong>${esc(e.name || 'Produit ' + e.code)}</strong><small>${esc(e.brand && e.brand !== e.name ? e.brand : '')}</small></span>
      ${e.attention ? `<span class="mini-attention" title="Point à vérifier pour votre animal">${icones.alerte}<span class="visuellement-cache">Point à vérifier pour votre animal</span></span>` : ''}
      ${Number.isFinite(e.score) ? `<span class="mini-score" style="--point:${e.color}">${e.score}</span>` : `<span class="mini-statut">${esc(e.statut || '')}</span>`}
    </a></li>`).join('')}</ul>`;
}

export function accueil() {
  return {
    titre: 'GREENPATTES Scan',
    onglet: 'accueil',
    html: `
    <header class="barre-app">
      <img class="logo" src="${logoBlanc}" alt="GREENPATTES" width="68" height="36" />
      <span class="barre-app-titre">Scan</span>
    </header>
    <main class="contenu">
      ${animalHtml()}
      <h2 class="titre-section">Derniers scans</h2>
      ${derniersHtml()}
      ${historique().length ? `<p class="pied">${esc(rules.mentions.odbl)}</p>` : ''}
    </main>`,
  };
}
