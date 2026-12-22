import rules from '../scoring/rules.js';
import { esc, icones, avatar, demanderConfirmation } from '../ui.js';
import { iconesFamilles } from '../illustrations.js';
import { illustrationAccueil } from '../animaux-illus.js';
import { profils, profilActif, choisirProfil, historique, produitsSuivis, ageTexte, effacerHistorique, MAX_HISTORIQUE_GRATUIT } from '../app/etat.js';
import { estPremium } from '../app/premium-api.js';
import { rappelsDesProduits, rappelVu } from '../app/rappels.js';
import { ligneProduit } from './favoris.js';
import { categorieFamille } from '../data/recherche.js';

function puceAnimal(p) {
  if (!p) return `<a class="puce-animal vide" href="#/animaux/nouveau">${icones.plus}<span>Mon animal</span></a>`;
  return `<a class="puce-animal" href="#/animaux" aria-label="Animal actif : ${esc(p.name)}">${avatar(p, 32)}<span>${esc(p.name)}</span></a>`;
}

/** Plusieurs animaux (Premium) : un appui choisit celui pour qui les produits sont analysés. */
function choixAnimal(liste, actif) {
  return `<div class="choix-animal" role="group" aria-label="Animal pour l'analyse">${liste.map((p) => `<button type="button" class="puce-animal${p.id === actif.id ? ' active' : ''}" data-animal-id="${esc(p.id)}" aria-pressed="${p.id === actif.id}">${avatar(p, 32)}<span>${esc(p.name)}</span></button>`).join('')}</div>`;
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
      ${etape(3, 'Lisez le score', 'Une note sur 100 quand l\'étiquette le permet. Pour un jouet ou un accessoire, ses matières.', false)}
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
    <h2>Comprendre le score</h2>
    <ul class="echelle">${niveaux}</ul>
    <ul class="points-cles">
      <li>${icones.ok}<span><strong>Toute l'étiquette est expliquée</strong> : chaque ingrédient, à quoi il sert, et ce qui a été ajouté.</span></li>
      <li>${icones.ok}<span><strong>Une analyse pour votre animal</strong> : espèce, âge, allergies, ce qu'il doit éviter.</span></li>
      <li>${icones.ok}<span><strong>Mêmes règles pour tous</strong>, avec les sources. Quand nous ne savons pas, nous le disons.</span></li>
    </ul>
    <a class="lien-secondaire" href="#/methode">Méthode de notation</a>
  </section>`;
}

// Les 5 familles : un appui ouvre ce qui compte dans la note (critères et poids de rules.js) et, s'il existe pour
// l'espèce de l'animal actif, le classement de la famille. Une seule famille ouverte à la fois.
const FAMILLES = [['alimentation', 'Aliments'], ['friandises', 'Friandises'], ['soins', 'Soins'], ['litieres', 'Litières'], ['jouets', 'Jouets']];

export function detailFamille(k, p) {
  const f = rules.families[k];
  if (!f) return '';
  const cat = categorieFamille(k, p?.species);
  const criteres = f.criteria.map((c) => `<li><span class="crit-nom">${esc(c.label)}</span><span class="crit-barre" aria-hidden="true"><i style="width:${c.max}%"></i></span><span class="crit-max">${c.max}&nbsp;pts</span></li>`).join('');
  return `<h3>${esc(f.label)} : ${f.sansNote ? 'matériaux, sans note' : 'ce qui compte dans la note'}</h3>
    ${criteres ? `<ul class="crit-liste">${criteres}</ul>` : ''}
    ${f.resume ? `<p class="sous">${esc(f.resume)}</p>` : ''}
    <div class="famille-liens">${cat ? `<a class="lien-secondaire" href="#/classements?c=${cat.id}">Voir le classement : ${esc(cat.libelle.toLowerCase())}</a>` : '<a class="lien-secondaire" href="#/classements">Voir les rayons</a>'}<a class="lien-secondaire" href="#/methode">Toute la méthode</a></div>`;
}

function famillesHtml() {
  return `<section class="familles" aria-labelledby="t-familles">
    <h2 class="titre-section" id="t-familles">Ce que l'appli analyse</h2>
    <ul class="familles-liste">${FAMILLES.map(([k, l]) => `<li><button type="button" class="famille-bouton" data-famille="${k}" aria-expanded="false" aria-controls="famille-detail"><span class="famille-icone">${iconesFamilles[k]}</span>${l}</button></li>`).join('')}</ul>
    <div class="carte famille-detail" id="famille-detail" aria-live="polite" hidden></div>
    <p class="familles-note">Touchez une famille pour voir ses critères. Pour 11 espèces : chiens, chats, lapins, cobayes, chinchillas, rongeurs, furets, oiseaux, poissons, reptiles et chevaux.</p>
  </section>`;
}

// Même ligne que les favoris et les classements (nom sans la marque répétée, marque lisible)
const ligneHistorique = (e) => ligneProduit(e);

export function accueil() {
  const p = profilActif();
  const animaux = profils();
  const h = historique();
  const pour = p ? esc(p.name) : 'votre animal';
  return {
    titre: 'GREENPATTES Scan',
    onglet: 'accueil',
    barreHaut: true,
    html: `
    <header class="hero${h.length ? ' compact' : ''}">
      <div class="hero-haut">${animaux.length > 1 ? choixAnimal(animaux, p) : puceAnimal(p)}</div>
      ${h.length ? '' : illustrationAccueil(p?.species)}
      <h1>Ce produit convient-il à&nbsp;${pour}&nbsp;?</h1>
      <p>Scannez le code-barres d'un produit : sa composition expliquée, et des alertes adaptées à ${pour}.</p>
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
      // Seule la rangée défile : scrollIntoView ferait aussi glisser tout le bandeau vert
      const rangee = racine.querySelector('.choix-animal'); const choisi = rangee?.querySelector('.active');
      if (choisi) rangee.scrollLeft = choisi.offsetLeft - (rangee.clientWidth - choisi.offsetWidth) / 2;
      racine.querySelector('.choix-animal')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-animal-id]');
        if (!b || b.dataset.animalId === p.id) return;
        choisirProfil(b.dataset.animalId);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
      // Rappels officiels : une information de sécurité, pour tous (Chloé, 21/12/2026)
      rappelsDesProduits(produitsSuivis()).then((liste) => {
        const zone = racine.querySelector('#alerte-rappels');
        const nouveaux = liste.filter((x) => !rappelVu(x.produit.code, x.rappel));
        if (!zone?.isConnected || !nouveaux.length) return;
        zone.innerHTML = `<a class="carte alerte-rappel" href="#/rappels">${icones.alerte}<span><strong>Rappel officiel : ${nouveaux.length} produit${nouveaux.length > 1 ? 's' : ''} que vous avez scanné${nouveaux.length > 1 ? 's' : ''} ou mis en favori</strong><small>${esc(nouveaux.map((x) => x.produit.name || x.rappel.titre).slice(0, 2).join(' · '))}</small></span>${icones.chevron}</a>`;
      });
      // Familles : un appui ouvre le détail, un second appui sur la même famille le referme
      const detail = racine.querySelector('#famille-detail');
      racine.querySelector('.familles-liste')?.addEventListener('click', (e) => {
        const b = e.target.closest('.famille-bouton');
        if (!b || !detail) return;
        const ouvrir = b.getAttribute('aria-expanded') !== 'true';
        racine.querySelectorAll('.famille-bouton').forEach((x) => x.setAttribute('aria-expanded', 'false'));
        detail.hidden = !ouvrir;
        detail.innerHTML = ouvrir ? detailFamille(b.dataset.famille, p) : '';
        if (ouvrir) b.setAttribute('aria-expanded', 'true');
        if (ouvrir) detail.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      });
      racine.querySelector('#effacer-histo')?.addEventListener('click', () => {
        demanderConfirmation('Effacer tout l’historique des scans ?', { oui: 'Effacer' }).then((ok) => { if (ok) { effacerHistorique(); window.dispatchEvent(new HashChangeEvent('hashchange')); } });
      });
    },
  };
}
