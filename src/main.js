import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import './styles/base.css';
import logoBlanc from './logo-blanc.svg';
import rules from './scoring/rules.js';
import { fill } from './util.js';

const ESPECES_ACCUEIL = ['chien', 'chat', 'lapin', 'oiseau'];
const iconeScan = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>';

function lireEspece() {
  try { return localStorage.getItem('gp-espece') || 'chien'; } catch { return 'chien'; }
}
function ecrireEspece(v) {
  try { localStorage.setItem('gp-espece', v); } catch { /* stockage indisponible : sans conséquence */ }
}

function accueil() {
  const active = lireEspece();
  const puces = ESPECES_ACCUEIL.map((id) => `<button class="puce" type="button" data-espece="${id}" aria-pressed="${id === active}">${rules.species[id].label}</button>`).join('');
  const niveaux = rules.levels.map((l) => {
    const suivants = rules.levels.filter((x) => x.min > l.min).map((x) => x.min);
    const haut = suivants.length ? Math.min(...suivants) - 1 : 100;
    return `<li><span class="pastille" style="background:${l.tint};--point:${l.color}">${l.label}</span><span>de ${l.min} à ${haut} sur 100</span></li>`;
  }).join('');
  return `
  <div class="app">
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
        <button class="bouton-scan" type="button" id="scanner">${iconeScan}Scanner un produit</button>
        <p class="note" id="note-scan" hidden>Le scanner arrive très bientôt dans cette version de développement.</p>
      </section>
      <section class="carte" aria-labelledby="t-lecture">
        <h2 id="t-lecture">Lire le score Santé</h2>
        <p class="sous">La couleur est toujours accompagnée d'un mot.</p>
        <ul class="niveaux">${niveaux}</ul>
      </section>
      <section class="carte" aria-labelledby="t-derniers">
        <h2 id="t-derniers">Derniers scans</h2>
        <p class="vide">Vos produits scannés apparaîtront ici.</p>
      </section>
    </main>
    <footer class="pied">
      <p>${fill(rules.mentions.methode, { version: rules.version })}</p>
      <p>${rules.mentions.odbl}</p>
    </footer>
  </div>`;
}

function monter() {
  const app = document.getElementById('app');
  app.innerHTML = accueil();
  app.querySelectorAll('[data-espece]').forEach((b) => b.addEventListener('click', () => {
    ecrireEspece(b.dataset.espece);
    app.querySelectorAll('[data-espece]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  app.querySelector('#scanner').addEventListener('click', () => { app.querySelector('#note-scan').hidden = false; });
}

monter();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
