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

const racine = document.getElementById('app');
let ecranActuel = null;

function route() {
  const [chemin, requete = ''] = (location.hash.replace(/^#/, '') || '/').split('?');
  const params = new URLSearchParams(requete);
  const m = chemin.match(/^\/produit\/(\d{6,14})$/);
  if (chemin === '/scan') return scan(params);
  if (m) return fiche(params, m[1]);
  return accueil(params);
}

const aller = (hash) => { location.hash = hash; };

function afficher() {
  try { ecranActuel?.demonter?.(); } catch { /* rien */ }
  ecranActuel = route();
  document.title = ecranActuel.titre === 'GREENPATTES Scan' ? 'GREENPATTES Scan' : `${ecranActuel.titre} — GREENPATTES Scan`;
  racine.innerHTML = `<div class="app">${ecranActuel.html}</div>`;
  window.scrollTo(0, 0);
  ecranActuel.monter?.(racine, aller);
}

window.addEventListener('hashchange', afficher);
afficher();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
