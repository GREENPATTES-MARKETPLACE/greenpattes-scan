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
import { barreNavigation } from './ui.js';

const racine = document.getElementById('app');
let ecranActuel = null;

function route() {
  const [chemin, requete = ''] = (location.hash.replace(/^#/, '') || '/').split('?');
  const params = new URLSearchParams(requete);
  const m = chemin.match(/^\/produit\/(\d{6,14})$/);
  if (chemin === '/scan') return scan(params);
  if (chemin === '/animaux') return listeAnimaux();
  if (chemin === '/animaux/nouveau') return formulaireAnimal(null);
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

function afficher() {
  try { ecranActuel?.demonter?.(); } catch { /* rien */ }
  ecranActuel = route();
  pagesVues += 1;
  document.title = ecranActuel.titre === 'GREENPATTES Scan' ? 'GREENPATTES Scan' : `${ecranActuel.titre} — GREENPATTES Scan`;
  racine.innerHTML = `<div class="app onglet-${ecranActuel.onglet || 'aucun'}">${ecranActuel.html}${barreNavigation(ecranActuel.onglet)}</div>`;
  window.scrollTo(0, 0);
  ecranActuel.monter?.(racine, aller);
}

window.addEventListener('hashchange', afficher);
afficher();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
