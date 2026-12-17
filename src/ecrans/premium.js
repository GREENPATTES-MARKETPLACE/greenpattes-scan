import { icones } from '../ui.js';
import { illustrationAccueil } from '../animaux-illus.js';
import { barrePage } from './pages.js';

export function pagePremium() {
  const atout = (titre, texte) => `<li>${icones.ok}<span><strong>${titre}</strong><small>${texte}</small></span></li>`;
  return {
    titre: 'GREENPATTES Scan Premium',
    onglet: null,
    html: `${barrePage('Premium')}
    <main class="contenu">
      <section class="carte premium-carte">
        ${illustrationAccueil()}
        <h2>Tous vos animaux, un seul abonnement</h2>
        <ul class="atouts">
          ${atout('Profils illimités', 'Chaque animal a ses propres alertes et recommandations.')}
          ${atout('Recherche par nom', 'Retrouvez un produit sans le code-barres.')}
          ${atout('Historique et favoris illimités', 'Gardez tous vos scans, pas seulement les 30 derniers.')}
          ${atout('Comparateur', 'Deux produits côte à côte.')}
          ${atout('Alertes de rappel de produits', 'Prévenu si un produit que vous avez scanné fait l\'objet d\'un rappel officiel.')}
        </ul>
        <p class="prix">1,99 € par mois ou 14,99 € par an</p>
        <button class="bouton-principal bloc" type="button" disabled>Bientôt disponible</button>
        <p class="sous centre">Le paiement arrive dans une prochaine version. Résiliable à tout moment en 3 clics.</p>
      </section>
    </main>`,
  };
}
