import { icones } from '../ui.js';
import { illustrationAccueil, illusEspece } from '../animaux-illus.js';
import { illustrationScan } from '../illustrations.js';
import { marquerIntroVue, profilActif } from '../app/etat.js';
import { estConnecte } from '../app/compte-api.js';

const SLIDES = [
  { titre: 'Bienvenue&nbsp;!', texte: 'GREENPATTES Scan vous aide à comprendre la composition des produits de vos animaux : aliments, friandises, soins, litières et jouets.', illus: () => illustrationAccueil() },
  { titre: 'Analyse des produits', texte: 'Scannez un code-barres : la composition est expliquée en mots simples, avec ses sources, et notée sur 100 quand l\'étiquette le permet.', illus: () => illustrationScan },
  { titre: 'Pour votre animal', texte: 'Présentez votre animal : espèce, âge, allergies, besoins. Chaque fiche vous signale ce qui ne lui convient pas.', illus: () => `<div class="illu-reco">${illusEspece('chat', 112)}<span class="illu-reco-badge">${icones.ok}</span><span class="illu-reco-alerte">${icones.alerte}</span></div>` },
];

export function intro() {
  let i = 0;
  return {
    titre: 'Bienvenue',
    onglet: 'cache',
    html: `<div class="intro">
      <button class="intro-passer" type="button" id="passer">Passer</button>
      <div class="intro-slides" id="slides">${SLIDES.map((s, n) => `
        <section class="intro-slide" aria-hidden="${n !== 0}" aria-label="Écran ${n + 1} sur ${SLIDES.length}">
          <div class="intro-illus">${s.illus()}</div>
          <h1>${s.titre}</h1>
          <p>${s.texte}</p>
        </section>`).join('')}</div>
      <div class="intro-bas">
        <div class="intro-points" aria-hidden="true">${SLIDES.map((_, n) => `<span${n === 0 ? ' class="actif"' : ''}></span>`).join('')}</div>
        <button class="bouton-hero" type="button" id="suivant">Suivant</button>
        <p class="intro-legal">Les conditions d'utilisation vous seront proposées à la création du compte.</p>
        <p class="intro-legal intro-legal--liens"><a href="#/legal/cgu">Conditions d'utilisation</a> · <a href="#/legal/confidentialite">Confidentialité</a></p>
      </div>
    </div>`,
    monter(racine, aller) {
      const slides = racine.querySelector('#slides');
      const bouton = racine.querySelector('#suivant');
      const points = [...racine.querySelectorAll('.intro-points span')];
      const suite = () => (!estConnecte() ? '#/compte/bienvenue' : profilActif() ? '#/scan' : '#/animaux/nouveau?intro=1');
      const finir = () => { marquerIntroVue(); aller(suite()); };
      const montrer = (n) => {
        i = Math.max(0, Math.min(SLIDES.length - 1, n));
        slides.style.transform = `translateX(-${i * 100}%)`;
        [...slides.children].forEach((s, k) => s.setAttribute('aria-hidden', String(k !== i)));
        points.forEach((p, k) => p.classList.toggle('actif', k === i));
        bouton.textContent = i === SLIDES.length - 1 ? (!estConnecte() ? 'Commencer' : profilActif() ? 'Scanner un produit' : 'Présenter mon animal') : 'Suivant';
      };
      bouton.addEventListener('click', () => (i === SLIDES.length - 1 ? finir() : montrer(i + 1)));
      racine.querySelector('#passer').addEventListener('click', () => { marquerIntroVue(); aller(estConnecte() ? '#/' : '#/compte/bienvenue'); });
      // Glisser du doigt
      let x0 = null;
      slides.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      slides.addEventListener('touchend', (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 50) montrer(i + (dx < 0 ? 1 : -1));
        x0 = null;
      });
    },
  };
}
