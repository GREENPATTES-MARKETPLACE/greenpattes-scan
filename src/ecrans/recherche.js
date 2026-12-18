import { esc, icones } from '../ui.js';
import { rechercher } from '../data/recherche.js';
import { barrePage } from './pages.js';
import { ligneProduit } from './favoris.js';
import rules from '../scoring/rules.js';
import { profilActif } from '../app/etat.js';

const MSG_COURT = '<p class="compteur">Tapez au moins 2 lettres du nom ou de la marque.</p>';

export function pageRecherche(params) {
  const q = params.get('q') || '';
  return {
    titre: 'Rechercher un produit',
    onglet: 'scan',
    html: `${barrePage('Rechercher un produit')}
    <div class="contenu">
      <form class="recherche" id="form-recherche" role="search">
        <span class="recherche-icone">${icones.loupe}</span>
        <input id="q" name="q" type="search" value="${esc(q)}" placeholder="Nom ou marque du produit" autocomplete="off" enterkeyhint="search" aria-label="Nom ou marque du produit">
      </form>
      <p class="offert"><span class="badge-bientot">Premium</span>Offert pendant le lancement.</p>
      <div id="resultats" aria-live="polite"></div>
    </div>`,
    async monter(racine, aller) {
      const form = racine.querySelector('#form-recherche');
      const champ = racine.querySelector('#q');
      const zone = racine.querySelector('#resultats');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = champ.value.trim();
        if (/^\d{8,14}$/.test(v.replace(/\s/g, ''))) { aller(`#/produit/${v.replace(/\s/g, '')}`); return; } // code-barres saisi
        if (v.length >= 2) aller(`#/recherche?q=${encodeURIComponent(v)}`);
        else zone.innerHTML = MSG_COURT;
      });
      if (q.trim().length < 2) { if (q.trim()) zone.innerHTML = MSG_COURT; champ.focus(); return; }
      zone.innerHTML = '<section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section>';
      try {
        const liste = await rechercher(q, profilActif());
        zone.innerHTML = liste.length
          ? `<p class="compteur">${liste.length} résultat${liste.length > 1 ? 's' : ''}${liste.corrigee ? ` · recherche élargie à « ${esc(liste.corrigee)} »` : ''}</p><ul class="carte liste-histo">${liste.map(ligneProduit).join('')}</ul><p class="pied">${esc(rules.mentions.odbl)}<br>Produits vendus sur greenpattes.com : ${esc(rules.mentions.greenpattes.replace(/^Données : /, '').toLowerCase())}.</p>`
          : `<div class="carte vide-scans"><p><strong>Aucun produit trouvé</strong></p><p class="sous">Vérifiez l'orthographe, essayez la marque seule, ou scannez le code-barres.</p></div>`;
      } catch {
        zone.innerHTML = '<div class="carte vide-scans"><p><strong>Connexion impossible</strong></p><p class="sous">Vérifiez votre connexion internet puis réessayez.</p></div>';
      }
    },
  };
}
