import { illusEspece } from './animaux-illus.js';
/** Échappe un texte pour l'insérer dans du HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Mention « Méthode … — Ne remplace pas l'avis d'un vétérinaire » : la seconde moitié reste d'un seul tenant
// (jamais un mot seul en fin de ligne). Même texte, découpe d'affichage seulement.
export const mentionHtml = (texte) => { const [a, ...b] = String(texte ?? '').split(' — '); return b.length ? `${esc(a)} — <span class="insecable">${esc(b.join(' — '))}</span>` : esc(a); };

/** Message d'échec d'une liste : le téléphone hors connexion, ou une base de produits qui ne répond pas (01/01, soir). */
export const messageEchec = (e) => (e?.message === 'base-injoignable'
  ? '<div class="carte vide-scans"><p><strong>Base de produits indisponible</strong></p><p class="sous">Une des bases de produits ne répond pas pour le moment. Réessayez dans quelques instants.</p></div>'
  : '<div class="carte vide-scans"><p><strong>Connexion impossible</strong></p><p class="sous">Vérifiez votre connexion internet puis réessayez.</p></div>');

export const icones = {
  maison: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></svg>',
  pattes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><ellipse cx="6.5" cy="10" rx="1.8" ry="2.3"/><ellipse cx="17.5" cy="10" rx="1.8" ry="2.3"/><ellipse cx="9.8" cy="6" rx="1.8" ry="2.3"/><ellipse cx="14.2" cy="6" rx="1.8" ry="2.3"/><path d="M12 12.5c-2.6 0-5.2 3.4-5.2 5.6 0 2 1.9 2.4 3 2 1.4-.5 3-.5 4.4 0 1.1.4 3-.1 3-2 0-2.2-2.6-5.6-5.2-5.6z"/></svg>',
  colis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/></svg>',
  partage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6.5A1.5 1.5 0 0 0 5 12.5v6A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-6a1.5 1.5 0 0 0-1.5-1.5H16"/></svg>',
  etoile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
  etoilePleine: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
  podium: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 20V9h6v11M3 20v-6h6M15 20v-8h6v8M2 20h20"/><path d="M12 3.5l.8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.3z" fill="currentColor"/></svg>',
  points: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  loupe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  personne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  aide: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17v.5"/></svg>',
  livre: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/></svg>',
  veterinaire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3v6a5 5 0 0 0 10 0V3"/><path d="M10 14v2a5 5 0 0 0 9.5 2"/><circle cx="19.5" cy="15" r="2"/></svg>',
  usine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21V10l5 3V10l5 3V5h4l1 16z"/><path d="M7 17h2M12 17h2"/></svg>',
  document: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/></svg>',
  replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4h4"/></svg>',
  fermer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  crayon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  scan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>',
  retour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  lampe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 2h6l-1 7h-4z"/><path d="M10 9v11a2 2 0 0 0 4 0V9"/></svg>',
  clavier: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
  alerte: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/></svg>',
  ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg>',
  comparer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="7" height="16" rx="1.5"/><rect x="14" y="4" width="7" height="16" rx="1.5"/><path d="M5.5 9h2M16.5 9h2M5.5 13h2M16.5 13h2"/></svg>',
  premium: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
  photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  moins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  feuille: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19l7-7"/></svg>',
  patte: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><ellipse cx="7" cy="9" rx="2" ry="2.6"/><ellipse cx="17" cy="9" rx="2" ry="2.6"/><ellipse cx="10.2" cy="5.5" rx="2" ry="2.6"/><ellipse cx="13.8" cy="5.5" rx="2" ry="2.6"/><path d="M12 11c-3 0-6 4-6 6.5S8 21 12 19.5 18 20 18 17.5 15 11 12 11z"/></svg>',
};

/** Barre de navigation du bas (proposition A « sobre » validée le 16/12). */
export function barreNavigation(actif) {
  const onglets = [
    { id: 'accueil', href: '#/', label: 'Accueil', icone: icones.maison },
    { id: 'scan', href: '#/scan', label: 'Scanner', icone: icones.scan },
    { id: 'animaux', href: '#/animaux', label: 'Mes animaux', icone: icones.pattes },
  ];
  return `<nav class="nav-bas" aria-label="Navigation principale">${onglets.map((o) => `
    <a href="${o.href}" class="nav-onglet"${o.id === actif ? ' aria-current="page"' : ''}>${o.icone}<span>${o.label}</span></a>`).join('')}
  </nav>`;
}

/** Avatar d'un animal : illustration de son espèce. */
export const avatar = (profil, taille = 44) => `<span class="avatar" aria-hidden="true">${illusEspece(profil?.species, taille)}</span>`;

/**
 * Vignette d'un produit : l'illustration de l'espèce est visible tout de suite,
 * la photo la recouvre dès qu'elle est chargée (fondu) ; photo absente ou en
 * erreur → l'illustration reste.
 */
export function vignetteProduit(image, espece, { taille = 56, classe = '' } = {}) {
  const illus = `<span class="vignette-vide" aria-hidden="true">${espece ? illusEspece(espece, Math.round(taille * 0.93), '#F2FAF6') : icones.patte}</span>`;
  const photo = image
    ? `<img src="${esc(image)}" alt="" loading="lazy" decoding="async" width="${taille}" height="${taille}" onload="this.parentNode.classList.add('chargee')" onerror="this.remove()">`
    : '';
  return `<span class="vignette${classe ? ` ${classe}` : ''}" style="--vignette:${taille}px">${illus}${photo}</span>`;
}

/** Barre du haut : logo (accueil), favoris, classements, menu. */
export function barreHaut(logo) {
  return `<header class="barre-haut">
    <a class="barre-haut-logo" href="#/" aria-label="GREENPATTES, accueil"><img src="${logo}" alt="GREENPATTES" width="68" height="36"></a>
    <nav class="barre-haut-actions" aria-label="Raccourcis">
      <a class="icone-haut" href="#/favoris" aria-label="Mes favoris">${icones.etoile}</a>
      <a class="icone-haut" href="#/classements" aria-label="Classements">${icones.podium}</a>
      <button class="icone-haut" type="button" id="ouvrir-menu" aria-label="Plus d'options" aria-haspopup="dialog">${icones.points}</button>
    </nav>
  </header>`;
}

/** Menu « ⋯ » en feuille glissante. */
export function menuOptions() {
  const lien = (href, icone, texte, bientot) => `<li><a href="${href}"${bientot ? ' aria-disabled="true" class="bientot"' : ''}>${icone}<span>${texte}</span>${bientot ? '<em class="badge-bientot">Bientôt</em>' : icones.chevron}</a></li>`;
  return `<div class="feuille-fond" id="menu-fond" hidden></div>
  <div class="feuille" id="menu" role="dialog" aria-modal="true" aria-label="Options" hidden>
    <div class="feuille-poignee" aria-hidden="true"></div>
    <div class="feuille-tete"><h2>Options</h2><button class="bouton-rond clair" type="button" id="fermer-menu" aria-label="Fermer">${icones.fermer}</button></div>
    <ul class="feuille-liste">
      ${lien('#/compte', icones.personne, 'Mon compte')}
      ${lien('#/premium', icones.premium, 'GREENPATTES Scan Premium')}
      ${lien('#/rappels', icones.alerte, 'Alertes de rappel de produits')}
      ${lien('#/comparer', icones.comparer, 'Comparateur de produits')}
      ${lien('#/aide', icones.aide, 'Aide et questions fréquentes')}
      ${lien('#/methode', icones.livre, 'La méthode de notation')}
      ${lien('#/classement-explique', icones.podium, 'Comment nous classons')}
      ${lien('#/veterinaires', icones.veterinaire, 'Vous êtes vétérinaire ?')}
      ${lien('#/fabricants', icones.usine, 'Vous êtes fabricant ?')}
      ${lien('#/intro', icones.replay, 'Revoir la présentation')}
    </ul>
    <ul class="feuille-liste discret">
      ${lien('#/legal/mentions', icones.document, 'Mentions légales')}
      ${lien('#/legal/confidentialite', icones.document, 'Confidentialité')}
      ${lien('#/legal/cgu', icones.document, 'Conditions d\'utilisation')}
      ${lien('#/legal/cgv', icones.document, 'Conditions de vente Premium')}
    </ul>
  </div>`;
}

/** Message bref de confirmation (« Profil de Rex enregistré »), lu par les lecteurs d'écran, qui disparaît seul. */
export function confirmer(texte) {
  if (typeof document === 'undefined') return;
  document.querySelector('.toast')?.remove();
  const t = document.createElement('p');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = `${icones.ok}<span>${esc(texte)}</span>`;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('sortie'), 2600);
  setTimeout(() => t.remove(), 3000);
}

/**
 * Question avant une action qu'on ne peut pas annuler (supprimer un profil, effacer l'historique) : fenêtre de l'appli,
 * et non la boîte grise du navigateur. Renvoie une promesse : true si la personne confirme.
 */
export function demanderConfirmation(question, { oui = 'Supprimer', non = 'Annuler', detail = '' } = {}) {
  if (typeof document === 'undefined') return Promise.resolve(false);
  document.querySelector('dialog.confirmation')?.remove();
  const d = document.createElement('dialog');
  d.className = 'confirmation';
  d.setAttribute('aria-labelledby', 'confirmation-titre');
  d.innerHTML = `<p class="confirmation-titre" id="confirmation-titre">${esc(question)}</p>${detail ? `<p class="sous">${esc(detail)}</p>` : ''}
    <div class="confirmation-boutons"><button type="button" class="bouton-danger" value="oui">${esc(oui)}</button><button type="button" class="lien-secondaire" value="non">${esc(non)}</button></div>`;
  document.body.appendChild(d);
  return new Promise((resolve) => {
    let reponse = false;
    d.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { reponse = b.value === 'oui'; d.close(); } else if (e.target === d) d.close(); // appui hors de la fenêtre : annuler
    });
    d.addEventListener('close', () => { d.remove(); resolve(reponse); });
    if (typeof d.showModal === 'function') { d.showModal(); d.querySelector('[value="non"]').focus(); } else { d.remove(); resolve(window.confirm(question)); }
  });
}
