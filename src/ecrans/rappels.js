// Alertes de rappel de produits (Premium) : favoris et historique comparés aux rappels officiels RappelConso.
import { esc, icones } from '../ui.js';
import { illustrationAccueil } from '../animaux-illus.js';
import { barrePage } from './pages.js';
import { favoris, historique } from '../app/etat.js';
import { estPremium } from '../app/premium-api.js';
import { chargerRappels, rappelsDesProduits, marquerRappelVu } from '../app/rappels.js';
import { dateFr } from './fiche.js';

export function pageRappels() {
  return {
    titre: 'Alertes de rappel',
    onglet: null,
    html: `${barrePage('Alertes de rappel')}
    <main class="contenu" id="rappels-zone" aria-live="polite">
      <section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div></section>
    </main>`,
    async monter(racine) {
      const zone = racine.querySelector('#rappels-zone');
      if (!estPremium()) {
        zone.innerHTML = `<section class="carte premium-carte">${illustrationAccueil()}
          <h2>Les alertes de rappel font partie de Premium</h2>
          <p class="sous centre">Soyez prévenu quand un produit de vos favoris ou de votre historique fait l'objet d'un rappel officiel publié sur RappelConso.</p>
          <a class="bouton-principal bloc" href="#/premium">Découvrir Premium</a></section>
          <p class="note-locale">Sur la fiche d'un produit rappelé, le rappel officiel est signalé à tous, Premium ou non.</p>`;
        return;
      }
      const d = await chargerRappels();
      const liste = await rappelsDesProduits([...favoris(), ...historique()]);
      if (!zone.isConnected) return;
      liste.forEach((x) => marquerRappelVu(x.produit.code));
      const maj = d.maj ? `Rappels officiels vérifiés le ${dateFr(d.maj)}.` : 'Liste des rappels indisponible pour le moment.';
      zone.innerHTML = (liste.length
        ? liste.map(({ produit, rappel }) => `<section class="carte rappel-officiel">
            <p class="rappel-titre">${icones.alerte}<strong>${esc(produit.name || rappel.titre)}</strong></p>
            <p>${esc(rappel.titre)}${rappel.marque ? ` (${esc(rappel.marque)})` : ''}${rappel.date ? `, rappel publié le ${dateFr(rappel.date)}` : ''}.</p>
            ${rappel.motif ? `<p><strong>Motif :</strong> ${esc(rappel.motif)}</p>` : ''}
            ${rappel.risques ? `<p><strong>Risques :</strong> ${esc(rappel.risques)}</p>` : ''}
            <a class="bouton-principal bloc" href="${esc(rappel.lien)}" target="_blank" rel="noopener">Voir la fiche officielle de rappel</a>
            <a class="lien-secondaire" href="#/produit/${esc(produit.code)}">Voir la fiche du produit</a>
          </section>`).join('')
        : `<section class="carte vide-scans"><span class="vide-icone">${icones.ok}</span><p><strong>Aucun rappel</strong></p><p class="sous">Aucun produit de vos favoris ni de votre historique ne fait l'objet d'un rappel officiel.</p></section>`)
        + `<p class="note-locale">${maj} Vérifiez toujours les lots concernés sur la fiche officielle. Source : RappelConso (DGCCRF), licence Ouverte. La comparaison se fait sur votre téléphone.</p>`;
    },
  };
}
