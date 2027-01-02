import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import './styles/base.css';
import './styles/ecrans.css';
import { accueil } from './ecrans/accueil.js';
import { scan } from './ecrans/scan.js';
import { fiche } from './ecrans/fiche.js';
import { listeAnimaux, formulaireAnimal } from './ecrans/animaux.js';
import { barreNavigation, barreHaut, menuOptions } from './ui.js';
import logoBlanc from './logo-blanc.svg';
import { intro } from './ecrans/intro.js';
import { pageFavoris } from './ecrans/favoris.js';
import { envoyerSuivi } from './app/suivi-rappels.js';
import { pageClassements } from './ecrans/classements.js';
import { pageRecherche } from './ecrans/recherche.js';
import { pageBesoins } from './ecrans/besoins.js';
import { pageMethode, pageVeterinaires } from './ecrans/methode.js';
import { pageClassement, pageFabricants, pageAide, pagePhoto, pageChargementImpossible } from './ecrans/pages.js';
import { introVue } from './app/etat.js';
import { purgerCaches } from './app/stockage.js';
import { compteBienvenue, compteInscription, compteConnexion, compteOubli, monCompte, compteSupprimer, compteSupprime } from './ecrans/compte.js';
import { estConnecte } from './app/compte-api.js';
import { actualiserStatut } from './app/premium-api.js';
import { memoriserDestination } from './app/partage.js';
import { typographier } from './util.js';

// Pages accessibles sans compte (le compte est obligatoire pour le reste, décision du 17/12)
const SANS_COMPTE = /^\/(intro|compte\/(bienvenue|inscription|connexion|oubli|supprime)|legal\/.+|methode|classement-explique|fabricants|veterinaires|aide)$/;

// Anciennes versions des copies locales (remplacées par une nouvelle clé) : effacées pour ne pas remplir le téléphone
purgerCaches(/^gp-(alt9-|classement12-|besoin5-|cache-produits-5$|catalogue$)/);

// Écrans rarement ouverts : chargés seulement quand on les ouvre, pour que le premier lancement soit plus léger.
// Le service worker les met quand même en cache à l'installation (appli utilisable hors ligne).
const ecransDiffere = {
  premium: () => import('./ecrans/premium.js'),
  comparateur: () => import('./ecrans/comparateur.js'),
  rappels: () => import('./ecrans/rappels.js'),
  ajout: () => import('./ecrans/ajout.js'),
  validation: () => import('./ecrans/validation.js'),
  legal: () => import('./ecrans/legal.js'),
};
const differe = (module, nom, ...args) => ecransDiffere[module]().then((m) => m[nom](...args));

const racine = document.getElementById('app');
// Espaces insécables de la typographie française sur tout ce qui s'affiche, y compris le contenu chargé après coup
// (seuls des nœuds sont observés : modifier un texte ne relance pas l'observateur).
new MutationObserver((changements) => {
  for (const c of changements) for (const n of c.addedNodes) {
    if (n.nodeType === 3) { if (!n.parentElement?.closest('textarea,input,script,style,code,pre,[contenteditable]')) typographier(n.parentNode); } else if (n.nodeType === 1) typographier(n);
  }
}).observe(racine, { childList: true, subtree: true });
let ecranActuel = null;

function route() {
  const [chemin, requete = ''] = (location.hash.replace(/^#/, '') || '/').split('?');
  const params = new URLSearchParams(requete);
  const m = chemin.match(/^\/produit\/(\d{6,14}|gp\d{1,8}|web-[a-z0-9-]{3,60})$/);
  if (chemin === '/intro') return intro();
  if (!estConnecte() && !SANS_COMPTE.test(chemin)) {
    // Lien de fiche partagé ouvert sans compte : la fiche s'ouvrira après la connexion ou l'inscription
    memoriserDestination(`#${chemin}`);
    if (!introVue()) { history.replaceState(null, '', '#/intro'); return intro(); }
    history.replaceState(null, '', '#/compte/bienvenue');
    return compteBienvenue();
  }
  if (estConnecte() && /^\/compte\/(bienvenue|inscription|connexion)$/.test(chemin)) { history.replaceState(null, '', '#/compte'); return monCompte(); }
  if (chemin === '/compte/bienvenue') return compteBienvenue();
  if (chemin === '/compte/inscription') return compteInscription();
  if (chemin === '/compte/connexion') return compteConnexion();
  if (chemin === '/compte/oubli') return compteOubli();
  if (chemin === '/compte/supprimer') return compteSupprimer();
  if (chemin === '/compte/supprime') return compteSupprime();
  if (chemin === '/favoris') return pageFavoris();
  if (chemin === '/comparer') return differe('comparateur', 'pageComparateur', params);
  if (chemin === '/rappels') return differe('rappels', 'pageRappels');
  if (chemin === '/validation') return differe('validation', 'pageValidation');
  const aj = chemin.match(/^\/ajouter\/(\d{6,14})$/);
  if (aj) return differe('ajout', 'pageAjout', aj[1]);
  if (chemin === '/comparer/favoris') return differe('comparateur', 'pageComparerFavoris');
  if (chemin === '/classements') return pageClassements(params);
  if (chemin === '/recherche') return pageRecherche(params);
  if (chemin === '/premium') return differe('premium', 'pagePremium', params);
  if (chemin === '/premium/souscrire') return differe('premium', 'pageSouscrire', params);
  if (chemin === '/premium/bienvenue') return differe('premium', 'pageBienvenuePremium');
  if (chemin === '/methode') return import('./scoring/versions.js').then(({ changelog }) => pageMethode(changelog));
  if (chemin === '/veterinaires') return pageVeterinaires();
  if (chemin === '/classement-explique') return pageClassement();
  if (chemin === '/fabricants') return pageFabricants();
  if (chemin === '/aide') return pageAide();
  if (chemin === '/photo') return pagePhoto();
  if (chemin === '/compte') return monCompte();
  if (chemin === '/legal/mentions') return differe('legal', 'pageMentions');
  if (chemin === '/legal/confidentialite') return differe('legal', 'pageConfidentialite');
  if (chemin === '/legal/cgu') return differe('legal', 'pageCgu');
  if (chemin === '/legal/cgv') return differe('legal', 'pageCgv');
  if (chemin === '/scan') return scan(params);
  const bs = chemin.match(/^\/besoins(?:\/([a-z0-9]+))?$/);
  if (bs) return pageBesoins(bs[1], params);
  if (chemin === '/animaux') return listeAnimaux();
  if (chemin === '/animaux/nouveau') return formulaireAnimal(null, params);
  const a = chemin.match(/^\/animaux\/([a-z0-9]+)$/);
  if (a) return formulaireAnimal(a[1]);
  if (m) return fiche(params, m[1]);
  return accueil(params);
}

const aller = (hash) => { location.hash = hash; };
// Nombre de pages vues dans l'appli pendant cette visite : le bouton retour n'en sort jamais.
let pagesVues = 0;
window.retourAppli = () => { if (pagesVues > 1) history.back(); else aller('#/'); };
// Fine séparation sous la barre de titre dès qu'on fait défiler
window.addEventListener('scroll', () => document.body.classList.toggle('defile', window.scrollY > 4), { passive: true });

// Numéro du dernier changement d'écran : un écran différé qui arrive après qu'on a déjà changé de page est ignoré.
let tour = 0;

function afficher() {
  const n = ++tour;
  const ecran = route();
  if (typeof ecran?.then !== 'function') { monterEcran(ecran); return; }
  racine.querySelector('#principal')?.setAttribute('aria-busy', 'true');
  ecran.then(
    (e) => { if (n === tour) monterEcran(e); },
    () => { if (n === tour) monterEcran(pageChargementImpossible()); },
  );
}

function monterEcran(ecran) {
  try { ecranActuel?.demonter?.(); } catch { /* rien */ }
  ecranActuel = ecran;
  pagesVues += 1;
  document.title = ecranActuel.titre === 'GREENPATTES Scan' ? 'GREENPATTES Scan' : `${ecranActuel.titre} — GREENPATTES Scan`;
  const nav = ecranActuel.onglet === 'cache' ? '' : barreNavigation(ecranActuel.onglet);
  racine.innerHTML = `<div class="app onglet-${ecranActuel.onglet || 'aucun'}">${ecranActuel.barreHaut ? barreHaut(logoBlanc) : ''}<main class="principal" id="principal" tabindex="-1">${ecranActuel.html}</main>${nav}${menuOptions()}</div>`;
  brancherMenu();
  window.scrollTo(0, 0);
  ecranActuel.monter?.(racine, aller);
  // Lecteurs d'écran : à chaque changement d'écran (pas au lancement), la lecture reprend au début du nouvel écran
  if (pagesVues > 1) racine.querySelector('#principal')?.focus({ preventScroll: true });
}

function brancherMenu() {
  const menu = racine.querySelector('#menu');
  const fond = racine.querySelector('#menu-fond');
  const ouvrir = racine.querySelector('#ouvrir-menu');
  if (!menu || !ouvrir) return;
  const fermer = () => { menu.hidden = true; fond.hidden = true; ouvrir.focus(); };
  ouvrir.addEventListener('click', () => { menu.hidden = false; fond.hidden = false; racine.querySelector('#fermer-menu').focus(); });
  racine.querySelector('#fermer-menu').addEventListener('click', fermer);
  fond.addEventListener('click', fermer);
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fermer();
    // Le focus reste dans le menu tant qu'il est ouvert (fenêtre modale)
    if (e.key === 'Tab') {
      const f = [...menu.querySelectorAll('a[href], button:not([disabled])')];
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { menu.hidden = true; fond.hidden = true; }));
}


window.addEventListener('hashchange', afficher);
afficher();
// Statut Premium revérifié à chaque lancement (et au retour au premier plan)
const verifierPremium = () => { if (estConnecte()) actualiserStatut().then(envoyerSuivi).catch(() => {}); };
verifierPremium();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') verifierPremium(); });

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // Nouvelle version publiée : le nouveau service worker prend la main, on recharge une fois pour l'afficher
  // (sinon l'appli installée garde l'ancienne version jusqu'à la réouverture suivante).
  const avaitUnControleur = !!navigator.serviceWorker.controller;
  let recharge = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avaitUnControleur || recharge) return;
    recharge = true;
    location.reload();
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').then((reg) => {
    // Vérifie les mises à jour quand l'appli revient au premier plan
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {}));
}
