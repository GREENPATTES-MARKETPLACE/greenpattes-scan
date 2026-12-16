import rules from '../scoring/rules.js';
import logoBlanc from '../logo-blanc.svg';
import { esc, icones } from '../ui.js';
import { fill } from '../util.js';
import { profilActif, choisirEspece, historique } from '../app/etat.js';

function niveauxHtml() {
  return rules.levels.map((l) => {
    const suivants = rules.levels.filter((x) => x.min > l.min).map((x) => x.min);
    const haut = suivants.length ? Math.min(...suivants) - 1 : 100;
    return `<li><span class="pastille" style="background:${l.tint};--point:${l.color}">${l.label}</span><span>de ${l.min} à ${haut} sur 100</span></li>`;
  }).join('');
}

function derniersHtml() {
  const h = historique().slice(0, 5);
  if (!h.length) return '<p class="vide">Vos produits scannés apparaîtront ici.</p>';
  return `<ul class="liste-produits">${h.map((e) => `
    <li><a class="ligne-produit" href="#/produit/${esc(e.code)}">
      ${e.image ? `<img src="${esc(e.image)}" alt="" loading="lazy" width="48" height="48" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="vignette-vide" hidden>${icones.patte}</span>` : `<span class="vignette-vide">${icones.patte}</span>`}
      <span class="ligne-texte"><strong>${esc(e.name || 'Produit ' + e.code)}</strong><small>${esc(e.brand && e.brand !== e.name ? e.brand : '')}</small></span>
      ${Number.isFinite(e.score) ? `<span class="mini-score" style="background:${e.color}">${e.score}</span>` : `<span class="mini-statut">${esc(e.statut || '')}</span>`}
    </a></li>`).join('')}</ul>`;
}

export function accueil() {
  const profil = profilActif();
  const puces = Object.entries(rules.species).map(([id, sp]) => `<button class="puce" type="button" data-espece="${id}" aria-pressed="${id === profil.species}">${sp.label}</button>`).join('');
  return {
    titre: 'GREENPATTES Scan',
    html: `
    <header class="entete">
      <div class="entete-ligne">
        <img class="logo" src="${logoBlanc}" alt="GREENPATTES" width="83" height="44" />
        <span class="produit">Scan</span>
      </div>
      <h1>Ce produit convient-il à votre animal ?</h1>
      <p>Scannez le code-barres : score Santé sur 100, alertes adaptées à votre animal, informations factuelles sur l'emballage et l'origine.</p>
    </header>
    <main class="contenu">
      <section class="carte" aria-labelledby="t-animal">
        <h2 id="t-animal">Votre animal</h2>
        <p class="sous">Les alertes s'adaptent à l'espèce choisie.</p>
        <div class="animaux" role="group" aria-label="Espèce de l'animal">${puces}</div>
        <a class="bouton-scan" href="#/scan">${icones.scan}Scanner un produit</a>
        <a class="lien-secondaire" href="#/scan?saisie=1">${icones.clavier}Saisir le code-barres</a>
      </section>
      <section class="carte" aria-labelledby="t-derniers">
        <h2 id="t-derniers">Derniers scans</h2>
        ${derniersHtml()}
      </section>
      <section class="carte" aria-labelledby="t-lecture">
        <h2 id="t-lecture">Lire le score Santé</h2>
        <p class="sous">La couleur est toujours accompagnée d'un mot.</p>
        <ul class="niveaux">${niveauxHtml()}</ul>
      </section>
    </main>
    <footer class="pied">
      <p>${esc(fill(rules.mentions.methode, { version: rules.version }))}</p>
      <p>${esc(rules.mentions.odbl)}</p>
    </footer>`,
    monter(racine) {
      racine.querySelectorAll('[data-espece]').forEach((b) => b.addEventListener('click', () => {
        choisirEspece(b.dataset.espece);
        racine.querySelectorAll('[data-espece]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));
    },
  };
}
