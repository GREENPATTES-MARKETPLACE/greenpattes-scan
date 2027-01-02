import { esc, icones, messageEchec } from '../ui.js';
import { rechercher, especesResultats, filtrerResultats, ordrePourAnimal, PAGES_MAX } from '../data/recherche.js';
import { barrePage } from './pages.js';
import { ligneProduit } from './favoris.js';
import rules from '../scoring/rules.js';
import { profilActif } from '../app/etat.js';

const MSG_COURT = '<p class="compteur">Tapez au moins 2 lettres du nom ou de la marque.</p>';

/** D'où viennent les fiches affichées : seulement les sources présentes dans la liste. */
export function sourcesHtml(liste) {
  const a = (...s) => liste.some((p) => s.includes(p.source));
  return [a('opff', 'opf') ? esc(rules.mentions.odbl) : '',
    a('greenpattes') ? 'Produits vendus sur greenpattes.com : fiche publiée par le vendeur' : '',
    a('releve') ? 'Autres marques : composition lue sur le site du fabricant ou d\'un vendeur' : ''].filter(Boolean).join('<br>');
}

export function pageRecherche(params) {
  const q = params.get('q') || '';
  return {
    titre: 'Rechercher un produit',
    onglet: 'scan',
    html: `${barrePage('Rechercher un produit')}
    <div class="contenu">
      <form class="recherche" id="form-recherche" role="search">
        <span class="recherche-icone">${icones.loupe}</span>
        <input id="q" name="q" type="search" value="${esc(q)}" placeholder="Nom ou marque" autocomplete="off" enterkeyhint="search" aria-label="Nom ou marque du produit">
        <button class="recherche-ok" type="submit">Chercher</button>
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
      const filtre = { espece: null, notes: false };
      let pages = 1;
      let liste = [];
      let afficher = () => {};
      // Les filtres restent choisis quand on demande plus de résultats
      const charger = async () => {
        liste = ordrePourAnimal(await rechercher(q, profilActif(), pages), profilActif(), q);
        if (filtre.espece && !especesResultats(liste).some((e) => e.id === filtre.espece)) filtre.espece = null;
        if (!liste.length) {
          zone.innerHTML = `<div class="carte vide-scans"><p><strong>Aucun produit trouvé</strong></p><p class="sous">Vérifiez l'orthographe, essayez la marque seule, ou scannez le code-barres.</p></div>`;
          return;
        }
        // Filtres sur les résultats reçus : espèce lue sur l'étiquette, produits notés seulement (ordre et notes inchangés)
        const especes = especesResultats(liste);
        const nbNotes = liste.filter((p) => Number.isFinite(p.score)).length;
        const avecEspeces = especes.length >= 2;
        const avecNotes = nbNotes > 0 && nbNotes < liste.length;
        const puce = (attr, val, libelle, actif) => `<button type="button" class="puce-age" ${attr}="${esc(val)}" aria-pressed="${actif}">${esc(libelle)}</button>`;
        afficher = () => {
          const vue = filtrerResultats(liste, filtre);
          const puces = (avecEspeces || avecNotes) ? `<div class="filtre-ages filtre-recherche" role="group" aria-label="Filtrer les résultats">${avecEspeces ? puce('data-espece', '', 'Toutes', !filtre.espece) + especes.map((e) => puce('data-espece', e.id, `${e.libelle} · ${e.n}`, filtre.espece === e.id)).join('') : ''}${avecNotes ? puce('data-notes', '1', `Notés · ${filtrerResultats(liste, { espece: filtre.espece, notes: true }).length}`, filtre.notes) : ''}</div>` : '';
          zone.innerHTML = `<p class="compteur" tabindex="-1">${liste.coupee ? `${liste.length} premiers résultats` : `${liste.length} résultat${liste.length > 1 ? 's' : ''}`}${liste.corrigee ? ` · recherche élargie à « ${esc(liste.corrigee)} »` : ''}${vue.length !== liste.length ? ` · ${vue.length} affiché${vue.length > 1 ? 's' : ''}` : ''}</p>${liste.coupee ? `<p class="sous intro-classement">Il y en a d'autres. Ajoutez la marque ou la saveur pour préciser${pages < PAGES_MAX ? ', ou touchez « Voir plus de résultats » en bas de la liste' : ''}.</p>` : ''}${liste.horsLigne ? '<p class="sous intro-classement">Hors connexion : résultats parmi le catalogue greenpattes.com et les fiches déjà consultées sur ce téléphone.</p>' : ''}${liste.basesRefusent ? '<p class="sous intro-classement">Les bases de produits ne répondent pas pour le moment : résultats parmi le catalogue greenpattes.com, les produits déjà notés et les fiches déjà consultées sur ce téléphone. Réessayez dans quelques instants.</p>' : ''}${puces}${liste.pourAnimal && !filtre.espece ? `<p class="sous intro-classement">Produits pour ${esc(profilActif()?.name || 'votre animal')} en premier, puis les autres. Dans chaque groupe, du mieux noté au moins bien noté.</p>` : ''}${filtre.espece ? '<p class="sous intro-classement">Espèce lue sur l\'étiquette. Ordre et notes inchangés.</p>' : ''}${vue.length
            ? `<ul class="carte liste-histo">${vue.map(ligneProduit).join('')}</ul>`
            : '<div class="carte vide-scans"><p><strong>Aucun produit avec ces filtres</strong></p><p class="sous">Touchez « Toutes » ou retirez « Notés » pour revoir tous les résultats.</p></div>'}${liste.coupee && pages < PAGES_MAX ? '<button type="button" class="bouton-contour-vert voir-plus" data-plus="1">Voir plus de résultats</button>' : ''}<p class="pied">${sourcesHtml(vue)}</p>`;
        };
        afficher();
      };
      zone.addEventListener('click', async (e) => {
        const plus = e.target.closest('button[data-plus]');
        if (plus) {
          plus.disabled = true;
          plus.textContent = 'Chargement…';
          pages += 1;
          try { await charger(); } catch { pages -= 1; plus.disabled = false; plus.textContent = 'Réessayer : voir plus de résultats'; return; }
          // Les nouveaux produits se rangent par score parmi les autres : on garde la place dans la page
          (zone.querySelector('button[data-plus]') || zone.querySelector('.compteur'))?.focus({ preventScroll: true });
          return;
        }
        const b = e.target.closest('button[data-espece], button[data-notes]');
        if (!b) return;
        if (b.hasAttribute('data-espece')) filtre.espece = b.dataset.espece || null;
        else filtre.notes = !filtre.notes;
        const garde = b.hasAttribute('data-espece') ? `[data-espece="${b.dataset.espece}"]` : '[data-notes]';
        afficher();
        zone.querySelector(`button${garde}`)?.focus();
      });
      try {
        await charger();
      } catch (e) {
        zone.innerHTML = messageEchec(e);;
      }
    },
  };
}
