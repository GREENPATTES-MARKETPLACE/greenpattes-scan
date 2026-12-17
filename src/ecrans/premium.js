// Premium : présentation et choix de la formule, souscription (CGV, accès immédiat), retour de paiement.
import { esc, icones } from '../ui.js';
import { illustrationAccueil } from '../animaux-illus.js';
import { barrePage } from './pages.js';
import { estDemo } from '../app/compte-api.js';
import { PRIX, economieAnnuel, parMoisAnnuel, statutLocal, actualiserStatut, payer } from '../app/premium-api.js';

const atout = (titre, texte) => `<li>${icones.ok}<span><strong>${titre}</strong><small>${texte}</small></span></li>`;
const bandeauTest = () => ((estDemo() || statutLocal()?.mode === 'test') && statutLocal()?.disponible !== false ? `<p class="bandeau-demo" role="note">${icones.info}<span>Version de démonstration : paiement en mode test, aucune somme n'est débitée.</span></p>` : '');
export const dateLongue = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/^1 /, '1er ') : '');
const nomFormule = (f) => (f === 'annuel' ? 'annuelle' : f === 'mensuel' ? 'mensuelle' : '');

const ATOUTS = () => `<ul class="atouts">
  ${atout('Tous vos animaux', 'Un profil pour chacun, avec ses alertes et ses suggestions.')}
  ${atout('Comparateur', 'Deux ou trois produits côte à côte.')}
  ${atout('Alertes de rappel de produits', 'Prévenu si un produit de vos favoris ou de votre historique fait l\'objet d\'un rappel officiel.')}
  ${atout('Historique et favoris illimités', 'Gardez tous vos scans, pas seulement les 30 derniers.')}
  ${atout('Recherche par nom', 'Retrouvez un produit sans le code-barres (offerte à tous pendant le lancement).')}
</ul>`;

const bandeauFerme = `<p class="bandeau-demo" role="note">${icones.info}<span>Le paiement n'est pas encore ouvert : vous pourrez vous abonner très bientôt. Les prix et conditions ci-dessous sont ceux qui s'appliqueront.</span></p>`;

export function pagePremium(params = new URLSearchParams()) {
  const s = statutLocal();
  const choix = params.get('f') === 'mensuel' ? 'mensuel' : 'annuel';
  if (s?.premium) {
    return {
      titre: 'GREENPATTES Scan Premium',
      onglet: null,
      html: `${barrePage('Premium')}
      <main class="contenu">
        <section class="carte premium-carte">
          ${illustrationAccueil()}
          <h2>Vous êtes Premium</h2>
          <p class="sous centre">Formule ${nomFormule(s.formule)}${s.finPeriode ? ` · ${s.resiliationFinPeriode ? 'se termine' : 'renouvelée'} le ${dateLongue(s.finPeriode)}` : ''}.</p>
          ${ATOUTS()}
          <a class="bouton-principal bloc" href="#/compte">Gérer mon abonnement</a>
        </section>
      </main>`,
    };
  }
  const eco = economieAnnuel();
  return {
    titre: 'GREENPATTES Scan Premium',
    onglet: null,
    html: `${barrePage('Premium')}
    <main class="contenu">
      <div id="premium-ferme">${s?.disponible === false ? bandeauFerme : ''}</div>
      <section class="carte premium-carte">
        ${illustrationAccueil()}
        <h2>Tous vos animaux, un seul abonnement</h2>
        ${ATOUTS()}
      </section>
      <form class="carte formules" id="form-formule">
        <h2>Choisissez votre formule</h2>
        <label class="formule">
          <input type="radio" name="formule" value="annuel"${choix === 'annuel' ? ' checked' : ''}>
          <span class="formule-corps">
            <span class="formule-haut"><strong>Annuelle</strong><em class="badge-eco">${eco} % d'économie</em></span>
            <span class="formule-prix">${PRIX.annuel.texte} <small>TTC par an</small></span>
            <small>Soit ${parMoisAnnuel()} € par mois</small>
          </span>
        </label>
        <label class="formule">
          <input type="radio" name="formule" value="mensuel"${choix === 'mensuel' ? ' checked' : ''}>
          <span class="formule-corps">
            <span class="formule-haut"><strong>Mensuelle</strong></span>
            <span class="formule-prix">${PRIX.mensuel.texte} <small>TTC par mois</small></span>
            <small>Sans engagement de durée</small>
          </span>
        </label>
        <button class="bouton-principal bloc" type="submit" id="continuer"${s?.disponible === false ? ' disabled' : ''}>${s?.disponible === false ? 'Bientôt disponible' : 'Continuer'}</button>
        <p class="sous centre petit">Renouvellement automatique, résiliable à tout moment en 3 clics depuis Mon compte. Paiement sécurisé par Stripe.</p>
      </form>
      <p class="note-locale">Les notes, alertes et classements sont exactement les mêmes pour tous, Premium ou non. <a href="#/legal/cgv">Conditions générales de vente Premium</a></p>
    </main>`,
    monter(racine, aller) {
      // Le paiement est-il ouvert ? (fonctions déployées et clé Stripe posée)
      actualiserStatut().then((st) => {
        const ferme = st.disponible === false;
        const b = racine.querySelector('#continuer');
        if (!b?.isConnected) return;
        if (st.premium) { aller('#/premium?ok=1'); return; }
        racine.querySelector('#premium-ferme').innerHTML = ferme ? bandeauFerme : '';
        b.disabled = ferme;
        b.textContent = ferme ? 'Bientôt disponible' : 'Continuer';
      });
      racine.querySelector('#form-formule').addEventListener('submit', (e) => {
        e.preventDefault();
        aller(`#/premium/souscrire?f=${new FormData(e.target).get('formule')}`);
      });
    },
  };
}

export function pageSouscrire(params) {
  const f = params.get('f') === 'mensuel' ? 'mensuel' : 'annuel';
  const p = PRIX[f];
  return {
    titre: 'S\'abonner à Premium',
    onglet: 'cache',
    html: `${barrePage('S\'abonner')}
    <main class="contenu">
      <div id="souscrire-bandeau">${statutLocal()?.disponible === false ? bandeauFerme : bandeauTest()}</div>
      <section class="carte recap">
        <h2>Récapitulatif</h2>
        <dl class="recap-liste">
          <div><dt>Abonnement</dt><dd>GREENPATTES Scan Premium, formule ${nomFormule(f)}</dd></div>
          <div><dt>Prix</dt><dd><strong>${p.texte} TTC ${p.periode}</strong></dd></div>
          <div><dt>Durée</dt><dd>${esc(p.duree.charAt(0).toUpperCase() + p.duree.slice(1))}, renouvelé automatiquement jusqu'à résiliation${f === 'annuel' ? ' ; rappel par e-mail avant chaque renouvellement' : ''}</dd></div>
          <div><dt>Résiliation</dt><dd>À tout moment depuis Mon compte, effet à la fin de la période payée</dd></div>
        </dl>
        <a class="lien-fort" href="#/premium?f=${f}">Changer de formule ${icones.chevron}</a>
      </section>
      <form class="carte formulaire" id="form-souscrire" novalidate>
        <label class="coche"><input type="checkbox" id="p-cgv"><span>J'ai lu et j'accepte les <a href="#/legal/cgv">conditions générales de vente Premium</a>.</span></label>
        <label class="coche"><input type="checkbox" id="p-immediat"><span>Je demande l'accès immédiat à Premium et je reconnais perdre mon droit de rétractation de 14 jours dès le début de l'abonnement.</span></label>
        <p class="erreur-form" id="erreur" role="alert" hidden></p>
        <button class="bouton-principal bloc" type="submit" id="p-payer"${statutLocal()?.disponible === false ? ' disabled' : ''}>${statutLocal()?.disponible === false ? 'Bientôt disponible' : 'S\'abonner et payer'}</button>
        <p class="sous centre petit" id="p-stripe">Vous allez être redirigé vers la page de paiement sécurisée de Stripe.</p>
      </form>
    </main>`,
    monter(racine) {
      const $ = (x) => racine.querySelector(x);
      const erreur = (t, champ) => { const z = $('#erreur'); z.textContent = t; z.hidden = !t; if (champ) champ.focus(); };
      const fermer = (ferme) => {
        $('#souscrire-bandeau').innerHTML = ferme ? bandeauFerme : bandeauTest();
        for (const x of ['#p-cgv', '#p-immediat']) $(x).disabled = ferme;
        $('#p-payer').disabled = ferme;
        $('#p-payer').textContent = ferme ? 'Bientôt disponible' : 'S\'abonner et payer';
        $('#p-stripe').hidden = ferme;
      };
      fermer(statutLocal()?.disponible === false);
      // Le paiement est-il ouvert ? (même contrôle que la page Premium)
      actualiserStatut().then((st) => { if ($('#p-payer')?.isConnected) fermer(st.disponible === false); }).catch(() => {});
      $('#form-souscrire').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!$('#p-cgv').checked) return erreur('Acceptez les conditions générales de vente Premium.', $('#p-cgv'));
        if (!$('#p-immediat').checked) return erreur('Cochez la case d\'accès immédiat pour continuer.', $('#p-immediat'));
        erreur('');
        const b = $('#p-payer');
        b.disabled = true; b.textContent = 'Ouverture du paiement…';
        try {
          const url = await payer(f);
          location.href = url;
        } catch (err) {
          b.disabled = false; b.textContent = 'S\'abonner et payer';
          erreur(err.message);
        }
      });
    },
  };
}

export function pageBienvenuePremium() {
  return {
    titre: 'Bienvenue dans Premium',
    onglet: 'cache',
    html: `${barrePage('Premium')}
    <main class="contenu">
      <section class="carte vide-scans" id="bienvenue-corps" aria-live="polite">
        ${illustrationAccueil()}
        <p><strong>Confirmation du paiement…</strong></p>
        <p class="sous">Un instant, nous vérifions votre abonnement.</p>
      </section>
    </main>`,
    async monter(racine) {
      const corps = racine.querySelector('#bienvenue-corps');
      let s = await actualiserStatut();
      // Le webhook de Stripe peut arriver quelques secondes après le retour dans l'appli
      for (let i = 0; i < 5 && !s.premium && s.disponible !== false && corps.isConnected; i += 1) {
        await new Promise((r) => setTimeout(r, 2000));
        s = await actualiserStatut();
      }
      if (!corps.isConnected) return;
      corps.innerHTML = s.disponible === false && !s.premium
        ? `${illustrationAccueil()}<p><strong>Le paiement n'est pas encore ouvert</strong></p>
           <p class="sous">Aucun abonnement n'a été souscrit. Vous pourrez vous abonner très bientôt.</p>
           <a class="bouton-principal bloc" href="#/premium">Découvrir Premium</a>`
        : s.premium
        ? `${illustrationAccueil()}<p><strong>Bienvenue dans Premium&nbsp;!</strong></p>
           <p class="sous">Formule ${nomFormule(s.formule)}${s.finPeriode ? `, renouvelée le ${dateLongue(s.finPeriode)}` : ''}. Vous recevez la confirmation par e-mail.</p>
           <a class="bouton-principal bloc" href="#/animaux">Ajouter mes autres animaux</a>
           <a class="lien-secondaire" href="#/">Retour à l'accueil</a>`
        : `${illustrationAccueil()}<p><strong>Paiement en cours de confirmation</strong></p>
           <p class="sous">Si vous avez payé, votre abonnement apparaîtra dans quelques instants dans Mon compte.</p>
           <a class="bouton-principal bloc" href="#/compte">Voir Mon compte</a>`;
    },
  };
}
