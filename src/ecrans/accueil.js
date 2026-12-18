import rules from '../scoring/rules.js';
import { esc, icones, avatar } from '../ui.js';
import { iconesFamilles } from '../illustrations.js';
import { illustrationAccueil, illusEspece } from '../animaux-illus.js';
import { levelFor } from '../scoring/engine.js';
import { profilActif, historique, favoris, ageTexte, effacerHistorique, MAX_HISTORIQUE_GRATUIT } from '../app/etat.js';
import { estPremium } from '../app/premium-api.js';
import { rappelsDesProduits, rappelVu } from '../app/rappels.js';
import { compatLigne } from '../app/compat-liste.js';

function puceAnimal(p) {
  if (!p) return `<a class="puce-animal vide" href="#/animaux/nouveau">${icones.plus}<span>Mon animal</span></a>`;
  return `<a class="puce-animal" href="#/animaux" aria-label="Animal actif : ${esc(p.name)}">${avatar(p, 32)}<span>${esc(p.name)}</span></a>`;
}

function etapesHtml(p) {
  const etape = (n, titre, texte, fait, lien) => `
    <li class="etape${fait ? ' faite' : ''}">
      <span class="etape-num" aria-hidden="true">${fait ? icones.ok : n}</span>
      <span class="etape-texte"><strong>${titre}</strong><small>${texte}</small></span>
      ${lien || ''}
    </li>`;
  return `<section class="carte">
    <h2>Comment ça marche</h2>
    <ol class="etapes">
      ${etape(1, p ? `Profil de ${esc(p.name)} enregistré` : 'Présentez votre animal', p ? esc([rules.species[p.species]?.label, ageTexte(p.ageMonths)].filter(Boolean).join(' · ')) : 'Espèce, âge, allergies : les alertes en tiennent compte.', !!p, p ? '' : '<a class="etape-lien" href="#/animaux/nouveau">Ajouter</a>')}
      ${etape(2, 'Scannez le code-barres', 'Aliment, friandise, soin, litière ou jouet.', false)}
      ${etape(3, 'Lisez le score Santé', 'Une note sur 100, expliquée critère par critère, avec ses sources.', false)}
    </ol>
  </section>`;
}

function scoreHtml() {
  const niveaux = rules.levels.map((l) => {
    const suivants = rules.levels.filter((x) => x.min > l.min).map((x) => x.min);
    const haut = suivants.length ? Math.min(...suivants) - 1 : 100;
    return `<li><i style="background:${l.color}"></i><strong style="color:${l.ink}">${l.label}</strong><span>${l.min}–${haut}</span></li>`;
  }).join('');
  return `<section class="carte score-explique">
    <h2>Comprendre le score Santé</h2>
    <ul class="echelle">${niveaux}</ul>
    <ul class="points-cles">
      <li>${icones.ok}<span><strong>Composition, additifs, nutrition</strong> : la note dépend de ce qui est déclaré sur l'étiquette.</span></li>
      <li>${icones.ok}<span><strong>Règles de sécurité</strong> : une substance toxique pour l'espèce limite la note à 10/100.</span></li>
      <li>${icones.ok}<span><strong>Mêmes règles pour tous</strong>, chaque règle cite sa source.</span></li>
    </ul>
    <a class="lien-secondaire" href="#/methode">Voir la méthode complète</a>
  </section>`;
}

function famillesHtml() {
  const familles = [['alimentation', 'Aliments'], ['friandises', 'Friandises'], ['soins', 'Soins'], ['litieres', 'Litières'], ['jouets', 'Jouets']];
  return `<section class="familles" aria-labelledby="t-familles">
    <h2 class="titre-section" id="t-familles">Ce que l'appli analyse</h2>
    <ul class="familles-liste">${familles.map(([k, l]) => `<li><span class="famille-icone">${iconesFamilles[k]}</span>${l}</li>`).join('')}</ul>
    <p class="familles-note">Pour 11 espèces : chiens, chats, lapins, cobayes, chinchillas, rongeurs, furets, oiseaux, poissons, reptiles et chevaux.</p>
  </section>`;
}

function ligneHistorique(e) {
  const niveau = Number.isFinite(e.score) ? levelFor(e.score) : null;
  const image = e.image
    ? `<img src="${esc(e.image)}" alt="" loading="lazy" width="56" height="56" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="vignette-vide" hidden>${e.species ? illusEspece(e.species, 52, '#F2FAF6') : icones.patte}</span>`
    : `<span class="vignette-vide">${e.species ? illusEspece(e.species, 52, '#F2FAF6') : icones.patte}</span>`;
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

export function accueil() {
  const p = profilActif();
  const h = historique();
  const pour = p ? esc(p.name) : 'votre animal';
  return {
    titre: 'GREENPATTES Scan',
    onglet: 'accueil',
    barreHaut: true,
    html: `
    <header class="hero${h.length ? ' compact' : ''}">
      <div class="hero-haut">${puceAnimal(p)}</div>
      ${h.length ? '' : illustrationAccueil(p?.species)}
      <h1>Ce produit convient-il à&nbsp;${pour}&nbsp;?</h1>
      <p>Scannez le code-barres d'un produit : score Santé sur 100 et alertes adaptées à ${pour}.</p>
      <a class="bouton-hero" href="#/scan">${icones.scan}Scanner un produit</a>
      ${h.length ? '' : '<a class="lien-hero" href="#/scan?saisie=1">Saisir le code à la main</a>'}
    </header>
    <div class="contenu accueil-contenu">
      <div id="alerte-rappels" aria-live="polite"></div>
      ${h.length ? `<section aria-labelledby="t-histo">
        <div class="titre-ligne"><h2 class="titre-section" id="t-histo">Historique</h2><span class="compteur">${h.length} produit${h.length > 1 ? 's' : ''}</span></div>
        <ul class="carte liste-histo">${h.slice(0, 30).map(ligneHistorique).join('')}</ul>
        <div class="histo-pied"><small>${estPremium() ? 'Tous vos scans' : `Les ${MAX_HISTORIQUE_GRATUIT} derniers scans`}, gardés avec votre compte.</small><button class="bouton-texte" type="button" id="effacer-histo">Effacer l'historique</button></div>
        <p class="pied">${esc(rules.mentions.odbl)}</p>
      </section>${scoreHtml()}` : `${etapesHtml(p)}${scoreHtml()}${famillesHtml()}`}
    </div>`,
    monter(racine) {
      if (estPremium()) {
        rappelsDesProduits([...favoris(), ...historique()]).then((liste) => {
          const zone = racine.querySelector('#alerte-rappels');
          const nouveaux = liste.filter((x) => !rappelVu(x.produit.code));
          if (!zone?.isConnected || !nouveaux.length) return;
          zone.innerHTML = `<a class="carte alerte-rappel" href="#/rappels">${icones.alerte}<span><strong>Rappel officiel : ${nouveaux.length} produit${nouveaux.length > 1 ? 's' : ''} de vos favoris ou de votre historique</strong><small>${esc(nouveaux.map((x) => x.produit.name || x.rappel.titre).slice(0, 2).join(' · '))}</small></span>${icones.chevron}</a>`;
        });
      }
      racine.querySelector('#effacer-histo')?.addEventListener('click', () => {
        if (window.confirm('Effacer tout l\'historique des scans ?')) { effacerHistorique(); window.dispatchEvent(new HashChangeEvent('hashchange')); }
      });
    },
  };
}
