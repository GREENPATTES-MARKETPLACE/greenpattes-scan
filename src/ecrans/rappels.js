// Rappels officiels de produits (pour tous, Premium ou non) : favoris et historique comparés aux rappels officiels RappelConso.
import { esc, icones } from '../ui.js';
import { estPremium } from '../app/premium-api.js';
import { emailsActifs, envoyerSuivi, reglerEmails } from '../app/suivi-rappels.js';
import { barrePage } from './pages.js';
import { produitsSuivis } from '../app/etat.js';
import { chargerRappels, derniersRappels, rappelsDesProduits, marquerRappelVu } from '../app/rappels.js';
import { dateFr } from './fiche.js';

const majuscule = (t) => { const x = String(t || ''); return x.charAt(0).toUpperCase() + x.slice(1); };

export function pageRappels() {
  return {
    titre: 'Alertes de rappel',
    onglet: null,
    html: `${barrePage('Alertes de rappel')}
    <div class="contenu" id="rappels-zone" aria-live="polite">
      <section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div></section>
    </div>`,
    async monter(racine) {
      const zone = racine.querySelector('#rappels-zone');
      const d = await chargerRappels();
      const liste = await rappelsDesProduits(produitsSuivis());
      if (!zone.isConnected) return;
      const recents = derniersRappels(d);
      liste.forEach((x) => marquerRappelVu(x.produit.code, x.rappel));
      const maj = d.maj ? `Dernière mise à jour : ${dateFr(d.maj)}.` : ''; // liste non chargée : déjà dit plus haut
      zone.innerHTML = (liste.length
        ? liste.map(({ produit, rappel }) => `<section class="carte rappel-officiel">
            <p class="rappel-titre">${icones.alerte}<strong>${esc(produit.name || rappel.titre)}</strong></p>
            <p>${esc(majuscule(rappel.titre))}${rappel.marque ? ` (${esc(majuscule(rappel.marque))})` : ''}${rappel.date ? `, rappel publié le ${dateFr(rappel.date)}` : ''}.</p>
            ${rappel.motif ? `<p><strong>Motif :</strong> ${esc(rappel.motif)}</p>` : ''}
            ${rappel.risques ? `<p><strong>Risques :</strong> ${esc(rappel.risques)}</p>` : ''}
            <a class="bouton-principal bloc" href="${esc(rappel.lien)}" target="_blank" rel="noopener">Voir la fiche officielle de rappel</a>
            <a class="lien-secondaire" href="#/produit/${esc(produit.code)}">Voir la fiche du produit</a>
          </section>`).join('')
        : d.maj ? `<section class="carte vide-scans"><span class="vide-icone">${icones.ok}</span><p><strong>Aucun rappel trouvé</strong></p><p class="sous">Aucun de vos favoris ni des produits que vous avez scannés n'apparaît dans la liste officielle.</p></section>`
          // Liste non chargée : ne jamais rassurer sans avoir vérifié
          : `<section class="carte vide-scans"><p><strong>Liste des rappels indisponible</strong></p><p class="sous">Nous n'avons pas pu vérifier vos produits. ${typeof navigator !== 'undefined' && navigator.onLine === false ? 'Réessayez avec une connexion internet.' : 'La liste ne répond pas pour le moment. Réessayez dans quelques instants.'}</p></section>`)
        + `<section class="carte"><h2>Comment ça marche ?</h2>
            <p>Chaque nuit, l'appli récupère toute seule la liste officielle de RappelConso, le site de l'État. Elle la compare avec vos favoris et tous les produits que vous avez scannés, sur votre téléphone.</p>
            <p>Si un produit est concerné, l'alerte s'affiche sur l'accueil quand vous ouvrez l'appli. Elle reste ensuite visible ici, dans votre historique et sur la fiche du produit. C'est gratuit pour tous.</p>
            ${estPremium() ? `<label class="coche"><input type="checkbox" id="email-rappel"${emailsActifs() ? ' checked' : ''}><span>M'envoyer aussi un e-mail</span></label><p class="sous petit" id="email-etat" role="status"></p>` : '<p>Avec <a href="#/premium">Premium</a>, vous recevez aussi un e-mail, même sans ouvrir l\'appli.</p>'}
            <p class="sous petit">${maj} La comparaison utilise le code-barres : un produit sans code-barres dans la liste officielle ne peut pas être reconnu. Vérifiez toujours les lots sur la fiche officielle.</p></section>`
        + (recents.length ? `<section class="carte"><h2>Derniers rappels pour animaux</h2><p class="sous">Même s'ils ne sont pas dans vos produits.</p>
            <ul class="derniers-rappels">${recents.map((x) => `<li><a href="${esc(x.lien)}" target="_blank" rel="noopener"><strong>${esc(majuscule(x.titre))}</strong><small>${esc([majuscule(x.marque), x.date ? dateFr(x.date) : ''].filter(Boolean).join(' · '))}</small></a></li>`).join('')}</ul>
            <p class="sous petit">Source : RappelConso (DGCCRF), licence Ouverte.</p></section>` : '');
      const coche = zone.querySelector('#email-rappel');
      const dire = (t) => { const e = zone.querySelector('#email-etat'); if (e) e.textContent = t; };
      if (coche?.checked) envoyerSuivi().then((ok) => { if (!ok) dire('Le service d\'e-mail ne répond pas pour le moment. Réessayez plus tard.'); });
      coche?.addEventListener('change', async () => {
        const voulu = coche.checked; coche.disabled = true;
        const ok = await reglerEmails(voulu);
        coche.disabled = false; coche.checked = voulu;
        dire(ok ? (voulu ? 'E-mails activés.' : 'E-mails arrêtés. Votre liste est effacée du serveur.') : 'Le service d\'e-mail ne répond pas pour le moment. Réessayez plus tard.');
        if (!ok) coche.checked = !voulu;
      });
    },
  };
}
