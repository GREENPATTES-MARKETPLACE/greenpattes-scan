// Comparateur de produits (Premium) : 2 à 3 produits côte à côte — score, critères, compatibilité avec l'animal.
import { nomEtMarque } from '../data/normalize.js';
import { fill } from '../util.js';
import rules from '../scoring/rules.js';
import { analyze, statutCourt } from '../scoring/engine.js';
import { chercherProduit } from '../data/products.js';
import { esc, icones, mentionHtml } from '../ui.js';
import { illusEspece, illustrationAccueil } from '../animaux-illus.js';
import { barrePage } from './pages.js';
import { profilActif, favoris, comparaison, retirerComparaison, ajouterComparaison, definirComparaison, MAX_COMPARAISON } from '../app/etat.js';
import { estPremium } from '../app/premium-api.js';

function invitationPremium() {
  return `<section class="carte premium-carte">
    ${illustrationAccueil()}
    <h2>Le comparateur fait partie de Premium</h2>
    <p class="sous centre">Mettez jusqu'à ${MAX_COMPARAISON} produits côte à côte : score, critère par critère, et ce qui convient ou non à votre animal.</p>
    <a class="bouton-principal bloc" href="#/premium">Découvrir Premium</a>
  </section>`;
}

function compatTexte(r, profil) {
  if (!profil) return '';
  const c = r.compatibility || [];
  if (c.some((x) => x.type === 'alerte')) return `<span class="cmp-compat non">${icones.alerte}Ne convient pas</span>`;
  if (c.some((x) => x.type === 'verif')) return `<span class="cmp-compat verif">${icones.info}À vérifier</span>`;
  // Même prudence que la fiche : « rien à signaler » seulement si tout a pu être vérifié
  const v = r.pourAnimal?.verdict;
  if (v === 'verif') return `<span class="cmp-compat verif">${icones.info}À vérifier</span>`;
  if (v === 'partiel') return `<span class="cmp-compat inconnu">${icones.aide}Tout n'a pas pu être vérifié</span>`;
  if (v === 'lire') return `<span class="cmp-compat inconnu">${icones.info}Pas d'alerte, voir les points de vigilance</span>`;
  return `<span class="cmp-compat oui">${icones.ok}Rien de gênant trouvé</span>`;
}

function tableau(items, profil) {
  const n = items.length;
  const memeFamille = items.every((x) => x.r.family === items[0].r.family);
  const memeEspece = items.every((x) => x.r.species === items[0].r.species);
  const convient = (r) => !profil || !(r.compatibility || []).some((c) => c.type === 'alerte' || c.type === 'verif');
  // « Meilleur score » seulement entre produits comparables, et jamais pour un produit qui ne convient pas à l'animal
  const notes = items.filter((x) => Number.isFinite(x.r.score) && convient(x.r)).map((x) => x.r.score);
  const meilleur = memeFamille && memeEspece && notes.length ? Math.max(...notes) : null;
  const cell = (html, cls = '') => `<div class="cmp-cell ${cls}">${html}</div>`;
  const ligne = (titre, cellules) => `<div class="cmp-ligne-titre" style="grid-column: 1 / span ${n}">${titre}</div>${cellules.join('')}`;
  const tetes = items.map(({ p, r }) => cell(`
    <a class="cmp-produit" href="#/produit/${esc(p.code)}">
      <span class="cmp-vignette">${illusEspece(r.species, 44, '#F2FAF6')}</span>
      <strong>${esc(nomEtMarque(p).nom || `Produit ${p.code}`)}</strong>
      <small>${esc(nomEtMarque(p).marque)}</small>
    </a>
    <button class="cmp-retirer" type="button" data-retirer="${esc(p.code)}" aria-label="Retirer ${esc(p.name || 'ce produit')} du comparateur">${icones.fermer}</button>`, 'cmp-tete'));
  const scores = items.map(({ r }) => cell(Number.isFinite(r.score)
    ? `<span class="cmp-score"><i style="background:${r.level.color}"></i><strong>${r.score}</strong>/100</span><em style="color:${r.level.ink || r.level.color}">${esc(r.level.label)}</em>${r.score === meilleur && convient(r) && n > 1 ? '<span class="cmp-meilleur">Meilleur score</span>' : ''}`
    : `<span class="cmp-score neutre">${statutCourt(r) === 'Infos manquantes' ? 'Informations manquantes' : 'Non noté'}</span>`));
  let criteres = '';
  if (memeFamille && items.every((x) => x.r.criteria?.length)) {
    criteres = items[0].r.criteria.map((c, i) => ligne(esc(c.label), items.map(({ r }) => {
      const k = r.criteria[i];
      if (!k.evalue) return cell('<span>Non renseigné</span>', 'cmp-critere');
      const part = k.max ? k.points / k.max : 0;
      return cell(`<span class="cmp-barre" aria-hidden="true"><i style="width:${Math.round(part * 100)}%"></i></span><span>${k.points}/${k.max}</span>`, 'cmp-critere');
    }))).join('');
  }
  return `<section class="carte cmp" style="--n:${n}">
    <div class="cmp-grille">
      ${tetes.join('')}
      ${ligne('Score', scores)}
      ${profil ? ligne(`Pour ${esc(profil.name)}`, items.map(({ r }) => cell(compatTexte(r, profil)))) : ''}
      ${criteres}
    </div>
    ${memeEspece ? '' : '<p class="bandeau-demo">Ces produits ne sont pas destinés à la même espèce : la comparaison est donnée à titre indicatif.</p>'}
    ${memeFamille ? '' : '<p class="sous petit">Produits de familles différentes : seuls les scores sont affichés, les critères ne sont pas les mêmes.</p>'}
  </section>`;
}

export function pageComparateur(params) {
  return {
    titre: 'Comparateur',
    onglet: null,
    html: `${barrePage('Comparateur')}
    <div class="contenu" id="cmp-zone" aria-live="polite">
      <section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div></section>
    </div>`,
    async monter(racine) {
      const zone = racine.querySelector('#cmp-zone');
      if (!estPremium()) { zone.innerHTML = invitationPremium(); return; }
      const profil = profilActif();
      const codes = comparaison();
      const attente = params.get('ajout');
      const plein = params.get('plein') === '1' ? `<p class="bandeau-demo" role="note">${icones.info}<span>Le comparateur contient déjà ${MAX_COMPARAISON} produits : retirez-en un, le nouveau produit prendra sa place.</span></p>` : '';
      const actions = `<a class="bouton-contour-vert bloc-lien" href="#/comparer/favoris">${icones.etoile}<span>${codes.length >= 2 ? 'Changer les produits' : 'Choisir dans mes favoris'}</span></a>`;
      if (codes.length < 2) {
        zone.innerHTML = `${plein}<section class="carte vide-scans">
          <span class="vide-icone">${icones.podium}</span>
          <p><strong>${codes.length ? 'Ajoutez un deuxième produit' : 'Aucun produit à comparer'}</strong></p>
          <p class="sous">Sur la fiche d'un produit noté, touchez « Comparer avec d'autres produits », ou choisissez dans vos favoris.</p>
        </section>${actions}`;
        return;
      }
      const items = [];
      for (const code of codes) {
        try {
          const { produit } = await chercherProduit(code);
          if (produit) items.push({ p: produit, r: analyze(produit, profil) });
        } catch { /* hors ligne : produit ignoré */ }
      }
      if (!zone.isConnected) return;
      zone.innerHTML = `${plein}${tableau(items, profil)}${actions}
        <p class="pied">${esc(rules.mentions.odbl)}<br>${mentionHtml(fill(rules.mentions.methode, { version: rules.version }))}</p>`;
      zone.querySelectorAll('[data-retirer]').forEach((b) => b.addEventListener('click', () => {
        retirerComparaison(b.dataset.retirer);
        if (attente && /^\d{6,14}$/.test(attente)) { ajouterComparaison(attente); location.hash = '#/comparer'; return; }
        this.monter(racine);
      }));
    },
  };
}

export function pageComparerFavoris() {
  if (!estPremium()) {
    return { titre: 'Comparateur', onglet: null, html: `${barrePage('Comparateur')}<div class="contenu">${invitationPremium()}</div>` };
  }
  const f = favoris();
  const choisis = new Set(comparaison());
  return {
    titre: 'Choisir les produits',
    onglet: null,
    html: `${barrePage('Choisir les produits')}
    <div class="contenu">
      ${f.length ? `<form class="carte" id="form-cmp">
        <p class="sous">Choisissez de 2 à ${MAX_COMPARAISON} produits.</p>
        <ul class="cmp-choix">${f.map((e) => `<li><label class="coche"><input type="checkbox" name="code" value="${esc(e.code)}"${choisis.has(e.code) ? ' checked' : ''}><span><strong>${esc(nomEtMarque(e).nom || `Produit ${e.code}`)}</strong><small>${esc([nomEtMarque(e).marque, Number.isFinite(e.score) ? `${e.score}/100` : 'non noté'].filter(Boolean).join(' · '))}</small></span></label></li>`).join('')}</ul>
        <p class="erreur-form" id="erreur" role="alert" hidden></p>
        <button class="bouton-principal bloc" type="submit">Comparer</button>
      </form>` : `<div class="carte vide-scans"><span class="vide-icone">${icones.etoile}</span><p><strong>Aucun favori</strong></p><p class="sous">Sur la fiche d'un produit, touchez l'étoile pour le retrouver ici.</p></div>`}
    </div>`,
    monter(racine, aller) {
      const form = racine.querySelector('#form-cmp');
      if (!form) return;
      const cases = [...form.querySelectorAll('input[name=code]')];
      const limiter = () => { const n = cases.filter((c) => c.checked).length; cases.forEach((c) => { c.disabled = !c.checked && n >= MAX_COMPARAISON; }); };
      cases.forEach((c) => c.addEventListener('change', limiter));
      limiter();
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const codes = cases.filter((c) => c.checked).map((c) => c.value);
        if (codes.length < 2) { const z = racine.querySelector('#erreur'); z.textContent = 'Choisissez au moins 2 produits.'; z.hidden = false; return; }
        definirComparaison(codes);
        aller('#/comparer');
      });
    },
  };
}
