import { prendreDestination } from '../app/partage.js';
// Comptes : bienvenue, inscription, connexion, mot de passe oublié, Mon compte, suppression du compte.
import { esc, icones } from '../ui.js';
import { illustrationAccueil } from '../animaux-illus.js';
import { barrePage } from './pages.js';
import logoBlanc from '../logo-blanc.svg';
import {
  estDemo, sessionActuelle, inscrire, connecter, lienOubli, reinitialiserDemo, changerOffres, supprimerCompte, deconnecter,
  emailValide, nomValide, motDePasseValide, message,
} from '../app/compte-api.js';
import { synchroniserApresConnexion, effacerDonneesLocales } from '../app/synchro.js';
import { profilActif, profils, favoris } from '../app/etat.js';
import { statutLocal, actualiserStatut, lienPortail, oublierStatut } from '../app/premium-api.js';
import { dateLongue } from '../util.js';
import { mesContributions } from '../app/contribution-api.js';

function formuleHtml(s) {
  if (!s?.premium) return `<div class="compte-ligne"><span>Gratuite</span><a class="lien-fort" href="#/premium">Découvrir Premium ${icones.chevron}</a></div>`;
  const f = s.formule === 'annuel' ? 'annuelle (14,99 € TTC par an)' : 'mensuelle (1,99 € TTC par mois)';
  return `<div class="compte-premium">
    <p><strong>Premium</strong> · formule ${f}</p>
    <p class="sous">${s.finPeriode ? (s.resiliationFinPeriode ? `Résiliation enregistrée : Premium jusqu'au ${dateLongue(s.finPeriode)}.` : `Prochain renouvellement le ${dateLongue(s.finPeriode)}.`) : ''}</p>
    <button class="bouton-contour-vert" type="button" id="m-portail">Gérer le paiement et les factures</button>
    ${s.resiliationFinPeriode ? '' : '<button class="bouton-texte danger" type="button" id="m-resilier">Résilier votre contrat</button>'}
    <p class="sous petit" id="m-portail-etat" role="alert"></p>
    <p class="sous petit">Vous pouvez aussi résilier en écrivant à <a href="mailto:contact@greenpattes.com?subject=${encodeURIComponent('Résiliation de mon abonnement Premium')}">contact@greenpattes.com</a>.</p>
  </div>`;
}

const bandeauDemo = () => (estDemo() ? `<p class="bandeau-demo" role="note">${icones.info}<span>Version de démonstration : compte enregistré sur ce téléphone uniquement</span></p>` : '');

const TEXTE_OFFRES = 'J\'ai 18 ans ou plus et je souhaite recevoir par e-mail les offres GREENPATTES adaptées au profil de mon animal. Facultatif, désinscription en un clic.';

const champMotDePasse = (id, autocomplete, label, aide = '') => `<div class="champ">
  <label for="${id}">${label}</label>
  <div class="mdp">
    <input id="${id}" name="password" type="password" autocomplete="${autocomplete}" required maxlength="72"${aide ? ` aria-describedby="${id}-aide"` : ''}>
    <button type="button" class="mdp-voir" aria-label="Afficher le mot de passe" aria-pressed="false" data-voir="${id}">Afficher</button>
  </div>
  ${aide ? `<small class="aide-champ" id="${id}-aide">${aide}</small>` : ''}
</div>`;

const erreurZone = '<p class="erreur-form" id="erreur" role="alert" hidden></p>';

function brancherVoir(racine) {
  racine.querySelectorAll('[data-voir]').forEach((b) => b.addEventListener('click', () => {
    const champ = racine.querySelector(`#${b.dataset.voir}`);
    const visible = champ.type === 'text';
    champ.type = visible ? 'password' : 'text';
    b.textContent = visible ? 'Afficher' : 'Masquer';
    b.setAttribute('aria-pressed', String(!visible));
    b.setAttribute('aria-label', visible ? 'Afficher le mot de passe' : 'Masquer le mot de passe');
  }));
}

function afficherErreur(racine, texte, champ) {
  const z = racine.querySelector('#erreur');
  z.textContent = texte;
  z.hidden = !texte;
  racine.querySelectorAll('[aria-invalid]').forEach((c) => c.removeAttribute('aria-invalid'));
  if (champ) { champ.setAttribute('aria-invalid', 'true'); champ.focus(); } else if (texte) z.scrollIntoView({ block: 'center' });
}

/** Le téléphone propose d'enregistrer le mot de passe (Chrome Android) ; ailleurs, l'envoi du formulaire suffit. */
function memoriserIdentifiants(form) {
  try { if (window.PasswordCredential && navigator.credentials?.store) navigator.credentials.store(new window.PasswordCredential(form)).catch(() => {}); } catch { /* rien */ }
}

function occupe(bouton, oui, texte) {
  bouton.disabled = oui;
  if (oui) { bouton.dataset.texte = bouton.textContent; bouton.textContent = texte; } else if (bouton.dataset.texte) bouton.textContent = bouton.dataset.texte;
}

async function apresConnexion(aller) {
  try { await synchroniserApresConnexion(); } catch { /* les données restent sur le téléphone */ }
  // Fiche partagée ouverte avant la connexion : on y revient (après le profil de l'animal pour un nouveau compte)
  if (profilActif()) aller(prendreDestination() || '#/');
  else aller('#/animaux/nouveau?intro=1');
}

// ---------- Bienvenue ----------
export function compteBienvenue() {
  return {
    titre: 'Votre compte',
    onglet: 'cache',
    html: `<div class="intro compte-accueil">
      <div class="compte-accueil-haut"><img src="${logoBlanc}" alt="GREENPATTES" width="76" height="40"></div>
      <div class="compte-accueil-corps">
        <div class="intro-illus">${illustrationAccueil()}</div>
        <h1>Votre compte GREENPATTES</h1>
        <p>Il garde le profil de vos animaux et vos favoris, et vous donne accès à Premium. Un seul compte pour l'appli et greenpattes.com.</p>
      </div>
      <div class="intro-bas">
        <a class="bouton-hero" href="#/compte/inscription">Créer mon compte</a>
        <a class="bouton-contour" href="#/compte/connexion">J'ai déjà un compte</a>
        <button class="bouton-contour discret" type="button" disabled aria-disabled="true">Continuer avec Google <em class="badge-bientot">Bientôt</em></button>
        ${estDemo() ? '<p class="intro-legal">Version de démonstration : compte enregistré sur ce téléphone uniquement</p>' : ''}
        <p class="intro-legal"><a href="#/legal/cgu">Conditions d'utilisation</a> · <a href="#/legal/confidentialite">Confidentialité</a></p>
      </div>
    </div>`,
  };
}

// ---------- Inscription ----------
export function compteInscription() {
  return {
    titre: 'Créer mon compte',
    onglet: 'cache',
    html: `${barrePage('Créer mon compte')}
    <div class="contenu">
      ${bandeauDemo()}
      <form class="carte formulaire" id="form-inscription" novalidate>
        <div class="champ-ligne egal">
          <div class="champ"><label for="c-prenom">Prénom</label><input id="c-prenom" name="given-name" autocomplete="given-name" maxlength="50" required></div>
          <div class="champ"><label for="c-nom">Nom</label><input id="c-nom" name="family-name" autocomplete="family-name" maxlength="50" required></div>
        </div>
        <div class="champ"><label for="c-email">E-mail</label><input id="c-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="255" required></div>
        ${champMotDePasse('c-mdp', 'new-password', 'Mot de passe', '8 caractères au moins, avec des lettres et des chiffres.')}
        <label class="coche"><input type="checkbox" id="c-cgu" required><span>J'accepte les <a href="#/legal/cgu">conditions d'utilisation</a> et j'ai lu la <a href="#/legal/confidentialite">politique de confidentialité</a>.</span></label>
        <label class="coche"><input type="checkbox" id="c-offres"><span>${TEXTE_OFFRES}</span></label>
        ${erreurZone}
        <button class="bouton-principal bloc" type="submit" id="c-envoyer">Créer mon compte</button>
      </form>
      <p class="centre lien-bas">Déjà un compte ? <a href="#/compte/connexion">Se connecter</a></p>
      <p class="note-locale">Vos données servent uniquement à faire fonctionner l'appli et à vous proposer des offres adaptées au profil de votre animal, si vous l'acceptez. Elles ne sont jamais revendues.</p>
    </div>`,
    monter(racine, aller) {
      brancherVoir(racine);
      const form = racine.querySelector('#form-inscription');
      const $ = (s) => racine.querySelector(s);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = { prenom: $('#c-prenom').value, nom: $('#c-nom').value, email: $('#c-email').value, motDePasse: $('#c-mdp').value, cgu: $('#c-cgu').checked, offres: $('#c-offres').checked };
        if (!nomValide(d.prenom)) return afficherErreur(racine, 'Indiquez votre prénom (sans chiffres).', $('#c-prenom'));
        if (!nomValide(d.nom)) return afficherErreur(racine, 'Indiquez votre nom (sans chiffres).', $('#c-nom'));
        if (!d.email.trim()) return afficherErreur(racine, 'Indiquez votre adresse e-mail.', $('#c-email'));
        if (!emailValide(d.email)) return afficherErreur(racine, message('email'), $('#c-email'));
        if (!d.motDePasse) return afficherErreur(racine, 'Choisissez un mot de passe.', $('#c-mdp'));
        if (!motDePasseValide(d.motDePasse)) return afficherErreur(racine, message('mot-de-passe-faible'), $('#c-mdp'));
        if (!d.cgu) return afficherErreur(racine, message('cgu'), $('#c-cgu'));
        afficherErreur(racine, '');
        const bouton = $('#c-envoyer');
        occupe(bouton, true, 'Création du compte…');
        try {
          await inscrire(d);
          memoriserIdentifiants(form);
          await apresConnexion(aller);
        } catch (err) {
          occupe(bouton, false);
          const champs = { email: '#c-email', 'compte-existant': '#c-email', 'mot-de-passe-faible': '#c-mdp', nom: '#c-prenom', cgu: '#c-cgu' };
          afficherErreur(racine, err.message, champs[err.code] ? $(champs[err.code]) : null);
        }
      });
    },
  };
}

// ---------- Connexion ----------
export function compteConnexion() {
  return {
    titre: 'Se connecter',
    onglet: 'cache',
    html: `${barrePage('Se connecter')}
    <div class="contenu">
      ${bandeauDemo()}
      <form class="carte formulaire" id="form-connexion" novalidate>
        <div class="champ"><label for="l-email">E-mail</label><input id="l-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="255" required></div>
        ${champMotDePasse('l-mdp', 'current-password', 'Mot de passe')}
        <a class="lien-oubli" href="#/compte/oubli">Mot de passe oublié ?</a>
        ${erreurZone}
        <button class="bouton-principal bloc" type="submit" id="l-envoyer">Se connecter</button>
      </form>
      <p class="centre lien-bas">Pas encore de compte ? <a href="#/compte/inscription">Créer mon compte</a></p>
      <p class="note-locale">Utilisez le même e-mail et le même mot de passe que sur greenpattes.com.</p>
    </div>`,
    monter(racine, aller) {
      brancherVoir(racine);
      const form = racine.querySelector('#form-connexion');
      const $ = (s) => racine.querySelector(s);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const d = { email: $('#l-email').value, motDePasse: $('#l-mdp').value };
        if (!d.email.trim()) return afficherErreur(racine, 'Indiquez votre adresse e-mail.', $('#l-email'));
        if (!emailValide(d.email)) return afficherErreur(racine, message('email'), $('#l-email'));
        if (!d.motDePasse) return afficherErreur(racine, 'Saisissez votre mot de passe.', $('#l-mdp'));
        afficherErreur(racine, '');
        const bouton = $('#l-envoyer');
        occupe(bouton, true, 'Connexion…');
        try {
          await connecter(d);
          memoriserIdentifiants(form);
          await apresConnexion(aller);
        } catch (err) {
          occupe(bouton, false);
          afficherErreur(racine, err.message, err.code === 'identifiants' ? $('#l-mdp') : null);
        }
      });
    },
  };
}

// ---------- Mot de passe oublié ----------
export function compteOubli() {
  return {
    titre: 'Mot de passe oublié',
    onglet: 'cache',
    html: `${barrePage('Mot de passe oublié')}
    <div class="contenu">
      ${bandeauDemo()}
      <section class="carte" id="oubli-corps" aria-live="polite">
        <p class="sous">Chargement…</p>
      </section>
    </div>`,
    async monter(racine) {
      const corps = racine.querySelector('#oubli-corps');
      try {
        const r = await lienOubli();
        if (r.url) {
          corps.innerHTML = `<h2>Choisir un nouveau mot de passe</h2>
            <p>Votre compte est votre compte client greenpattes.com. La page de la boutique vous envoie un lien par e-mail pour choisir un nouveau mot de passe.</p>
            <a class="bouton-principal bloc" href="${esc(r.url)}" target="_blank" rel="noopener">Recevoir le lien par e-mail</a>
            <a class="lien-secondaire" href="#/compte/connexion">Retour à la connexion</a>`;
        } else {
          corps.innerHTML = `<h2>Choisir un nouveau mot de passe</h2>
            <p class="sous">Version de démonstration : le compte est enregistré sur ce téléphone, vous choisissez donc directement un nouveau mot de passe. Dans la version définitive, greenpattes.com vous enverra un lien par e-mail.</p>
            <form class="formulaire form-oubli" id="form-oubli" novalidate>
              <div class="champ"><label for="o-email">E-mail du compte</label><input id="o-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="255" required></div>
              ${champMotDePasse('o-mdp', 'new-password', 'Nouveau mot de passe', '8 caractères au moins, avec des lettres et des chiffres.')}
              ${erreurZone}
              <button class="bouton-principal bloc" type="submit" id="o-envoyer">Enregistrer le mot de passe</button>
            </form>
            <a class="lien-secondaire" href="#/compte/connexion">Retour à la connexion</a>`;
          brancherVoir(racine);
          const $ = (x) => racine.querySelector(x);
          $('#form-oubli').addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = $('#o-email').value;
            const mdp = $('#o-mdp').value;
            if (!email.trim()) return afficherErreur(racine, 'Indiquez votre adresse e-mail.', $('#o-email'));
            if (!emailValide(email)) return afficherErreur(racine, message('email'), $('#o-email'));
            if (!motDePasseValide(mdp)) return afficherErreur(racine, message('mot-de-passe-faible'), $('#o-mdp'));
            try {
              await reinitialiserDemo(email, mdp);
              memoriserIdentifiants($('#form-oubli'));
              corps.innerHTML = `<h2>Mot de passe enregistré</h2><p class="sous">Vous pouvez vous connecter avec votre nouveau mot de passe.</p><a class="bouton-principal bloc" href="#/compte/connexion">Se connecter</a>`;
            } catch (err) {
              afficherErreur(racine, err.message, err.code === 'compte-inconnu' || err.code === 'email' ? $('#o-email') : $('#o-mdp'));
            }
          });
        }
      } catch (err) {
        corps.innerHTML = `<p class="erreur-form">${esc(err.message)}</p><a class="lien-secondaire" href="#/compte/connexion">Retour à la connexion</a>`;
      }
    },
  };
}

// ---------- Mon compte ----------
export function monCompte() {
  const s = sessionActuelle();
  const c = s?.client || {};
  const initiale = esc((c.prenom || '?').charAt(0).toUpperCase());
  const nbProfils = profils().length;
  const nbFavoris = favoris().length;
  return {
    titre: 'Mon compte',
    onglet: null,
    html: `${barrePage('Mon compte')}
    <div class="contenu">
      ${bandeauDemo()}
      <section class="carte compte-identite">
        <span class="compte-initiale" aria-hidden="true">${initiale}</span>
        <span class="compte-texte"><strong>${esc([c.prenom, c.nom].filter(Boolean).join(' '))}</strong><small>${esc(c.email || '')}</small></span>
      </section>
      <section class="carte">
        <h2>Formule</h2>
        <div id="m-formule">${formuleHtml(statutLocal())}</div>
      </section>
      <section class="carte">
        <h2>Vos données</h2>
        <p class="sous">${nbProfils} ${nbProfils > 1 ? 'animaux' : 'animal'} et ${nbFavoris} favori${nbFavoris > 1 ? 's' : ''} enregistrés avec votre compte.</p>
        <label class="interrupteur">
          <span><strong>Offres par e-mail</strong><small>${TEXTE_OFFRES}</small></span>
          <input type="checkbox" role="switch" id="m-offres"${c.offres ? ' checked' : ''}>
          <i aria-hidden="true"></i>
        </label>
        <p class="sous petit" id="m-offres-etat" aria-live="polite"></p>
      </section>
      <section class="carte" id="m-contributions" hidden></section>
      <section class="carte compte-actions">
        <button class="bouton-contour-vert" type="button" id="m-deconnexion">Se déconnecter</button>
        <a class="bouton-texte danger" href="#/compte/supprimer">Supprimer mon compte</a>
      </section>
      <p class="note-locale">Vos données servent uniquement à faire fonctionner l'appli et à vous proposer des offres adaptées au profil de votre animal, si vous l'acceptez. <a href="#/legal/confidentialite">Confidentialité</a></p>
    </div>`,
    monter(racine, aller) {
      const zoneFormule = racine.querySelector('#m-formule');
      const brancherFormule = () => {
        const etat = racine.querySelector('#m-portail-etat');
        const ouvrir = async (bouton, resilier) => {
          bouton.disabled = true;
          try { location.href = await lienPortail(resilier); } catch (err) {
            etat.textContent = err.code === 'session' ? err.message : `${resilier ? 'La résiliation en ligne' : 'Le portail de paiement'} ne répond pas pour le moment. Réessayez dans un instant ou écrivez à contact@greenpattes.com : votre demande sera traitée.`;
            bouton.disabled = false;
          }
        };
        racine.querySelector('#m-portail')?.addEventListener('click', (e) => ouvrir(e.currentTarget, false));
        racine.querySelector('#m-resilier')?.addEventListener('click', (e) => ouvrir(e.currentTarget, true));
      };
      brancherFormule();
      actualiserStatut().then((s) => { if (zoneFormule.isConnected) { zoneFormule.innerHTML = formuleHtml(s); brancherFormule(); } });
      mesContributions().then((liste) => {
        const z = racine.querySelector('#m-contributions');
        if (!z?.isConnected || !liste.length) return;
        const etat = { recue: 'en vérification', analysee: 'en vérification', envoyee: 'envoyé', publiee: 'publié', refusee: 'non publié' };
        z.innerHTML = `<h2>Mes contributions</h2><ul class="contributions">${liste.slice(0, 10).map((c) => `<li><a href="#/produit/${esc(c.code)}">${esc(c.code)}</a><span class="etat-${esc(c.statut)}">${etat[c.statut] || esc(c.statut)}</span>${c.raison_refus ? `<small>${esc(c.raison_refus)}</small>` : ''}</li>`).join('')}</ul><p class="sous petit">Merci de compléter la base&nbsp;!</p>`;
        z.hidden = false;
      });
      const offres = racine.querySelector('#m-offres');
      const etat = racine.querySelector('#m-offres-etat');
      offres.addEventListener('change', async () => {
        const voulu = offres.checked;
        offres.disabled = true;
        try {
          await changerOffres(voulu);
          etat.textContent = voulu ? 'C\'est noté : vous recevrez les offres GREENPATTES par e-mail.' : 'C\'est noté : vous ne recevrez plus d\'offres par e-mail.';
        } catch (err) {
          offres.checked = !voulu;
          etat.textContent = err.message;
          if (err.code === 'session') aller('#/compte/connexion');
        } finally { offres.disabled = false; }
      });
      racine.querySelector('#m-deconnexion').addEventListener('click', () => {
        oublierStatut();
        deconnecter();
        effacerDonneesLocales();
        aller('#/compte/bienvenue');
      });
    },
  };
}

// ---------- Suppression du compte ----------
export function compteSupprimer() {
  return {
    titre: 'Supprimer mon compte',
    onglet: null,
    html: `${barrePage('Supprimer mon compte')}
    <div class="contenu">
      ${bandeauDemo()}
      <form class="carte formulaire" id="form-suppression" novalidate>
        <div>
          <h2>Cette action est définitive</h2>
          <p class="sous">Sont supprimés : votre compte, les profils de vos animaux, vos favoris, votre historique de scans et votre accord pour les offres par e-mail.</p>
        </div>
        ${statutLocal()?.premium && !statutLocal()?.resiliationFinPeriode ? `<p class="encart-veto">${icones.alerte}<span><strong>Votre abonnement Premium est en cours.</strong> Supprimer le compte n'arrête pas les prélèvements : résiliez d'abord votre contrat. <a href="#/compte">Résilier votre contrat</a></span></p>` : ''}
        <input type="email" name="email" autocomplete="username" value="${esc(sessionActuelle()?.client?.email || '')}" hidden>
        ${champMotDePasse('s-mdp', 'current-password', 'Confirmez avec votre mot de passe')}
        ${erreurZone}
        <button class="bouton-danger bloc" type="submit" id="s-envoyer">Supprimer définitivement mon compte</button>
        <a class="lien-secondaire" href="#/compte">Annuler</a>
      </form>
    </div>`,
    monter(racine, aller) {
      brancherVoir(racine);
      const $ = (s) => racine.querySelector(s);
      $('#form-suppression').addEventListener('submit', async (e) => {
        e.preventDefault();
        const mdp = $('#s-mdp').value;
        if (!mdp) return afficherErreur(racine, 'Saisissez votre mot de passe.', $('#s-mdp'));
        const bouton = $('#s-envoyer');
        occupe(bouton, true, 'Suppression…');
        try {
          await supprimerCompte(mdp);
          oublierStatut();
          effacerDonneesLocales();
          aller('#/compte/supprime');
        } catch (err) {
          occupe(bouton, false);
          if (err.code === 'session') return aller('#/compte/connexion');
          afficherErreur(racine, err.message, err.code === 'mot-de-passe' ? $('#s-mdp') : null);
        }
      });
    },
  };
}

export function compteSupprime() {
  return {
    titre: 'Compte supprimé',
    onglet: 'cache',
    html: `${barrePage('Compte supprimé')}
    <div class="contenu">
      <section class="carte vide-scans">
        ${illustrationAccueil()}
        <p><strong>Votre compte a été supprimé</strong></p>
        <p class="sous">Toutes vos données ont été effacées. Merci d'avoir utilisé GREENPATTES Scan.</p>
        <a class="bouton-principal bloc" href="#/compte/bienvenue">Terminer</a>
      </section>
    </div>`,
  };
}
