// Écran de validation des produits ajoutés par les utilisateurs (réservé à Chloé, clé de validation).
// Les informations lues par l'IA sont signalées comme telles ; rien n'est publié sans « Publier ».
import rules from '../scoring/rules.js';
import { analyze } from '../scoring/engine.js';
import { esc, icones } from '../ui.js';
import { barrePage } from './pages.js';
import { SUPABASE_URL } from '../app/premium-api.js';
import { lire, ecrire } from '../app/stockage.js';

const CHAMPS = [
  ['name', 'Nom du produit'], ['brand', 'Marque'], ['quantity', 'Quantité'],
  ['ingredientsText', 'Composition', 'zone'], ['protein', 'Protéines %', 'n'], ['fat', 'Matières grasses %', 'n'],
  ['fiber', 'Fibres (cellulose brute) %', 'n'], ['ash', 'Cendres (matières minérales) %', 'n'], ['moisture', 'Humidité %', 'n'],
  ['labels', 'Labels officiels'], ['packaging', 'Emballage déclaré'], ['manufacturingPlaces', 'Lieu de fabrication'],
];
const RAISONS = ['Photos illisibles', 'Composition absente des photos', 'Ce n\'est pas un produit pour animal', 'Produit déjà présent', 'Photos sans rapport avec le produit'];

async function appeler(corps) {
  const cle = lire('gp-cle-essai', '') || lire('gp-cle-validation', '');
  const r = await fetch(`${SUPABASE_URL}/functions/v1/contribution-validation`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...corps, cle }) });
  const d = await r.json().catch(() => ({}));
  ecrire('gp-cle-essai', '');
  if (!r.ok) {
    if (d.erreur === 'cle') ecrire('gp-cle-validation', ''); // une mauvaise clé n'est jamais gardée
    throw new Error(d.erreur === 'cle' ? 'Clé de validation incorrecte.' : `Erreur : ${d.erreur || r.status}`);
  }
  ecrire('gp-cle-validation', cle);
  return d;
}

const produitDepuis = (code, v) => ({
  code, family: v.family, species: v.species, name: v.name, brand: v.brand, ingredientsText: v.ingredientsText || '', additivesTags: [],
  analysis: Object.fromEntries(['protein', 'fat', 'fiber', 'ash', 'moisture'].map((k) => [k, v[k] === '' || v[k] == null ? undefined : parseFloat(String(v[k]).replace(',', '.'))])),
  labels: v.labels || '', packaging: v.packaging || '', categories: '',
});

function carteContribution(c) {
  const lu = c.lecture_ia || {};
  const champ = ([k, label, type]) => {
    const val = esc(lu[k] ?? '');
    return `<div class="champ"><label for="${c.id}-${k}">${label}</label>${type === 'zone'
      ? `<textarea id="${c.id}-${k}" name="${k}" rows="5">${val}</textarea>`
      : `<input id="${c.id}-${k}" name="${k}" value="${val}"${type === 'n' ? ' inputmode="decimal"' : ''}>`}</div>`;
  };
  const choix = (nom, options, actuel) => `<div class="champ"><label for="${c.id}-${nom}">${nom === 'species' ? 'Espèce' : 'Famille'}</label><select id="${c.id}-${nom}" name="${nom}"><option value="">—</option>${Object.entries(options).map(([k, l]) => `<option value="${k}"${k === actuel ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
  return `<form class="carte formulaire validation" data-id="${esc(c.id)}" data-code="${esc(c.code)}">
    <h2>Code ${esc(c.code)} <small>· reçu le ${new Date(c.cree).toLocaleDateString('fr-FR')} · ${esc(c.email)}</small></h2>
    <div class="validation-photos">${Object.entries(c.urls || {}).map(([n, u]) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="Photo ${esc(n)}" loading="lazy"></a>` : '')).join('')}</div>
    ${c.lecture_ia ? `<p class="bandeau-demo">${icones.info}<span>Informations lues sur les photos par une IA : vérifiez-les une à une avant de publier.</span></p>` : '<p class="sous">Pas de lecture automatique : saisissez les informations depuis les photos.</p>'}
    ${choix('species', Object.fromEntries(Object.entries(rules.species).map(([k, s]) => [k, s.label])), lu.species)}
    ${choix('family', Object.fromEntries(Object.entries(rules.families).map(([k, f]) => [k, f.label])), lu.family)}
    ${CHAMPS.map(champ).join('')}
    <p class="validation-score" aria-live="polite"></p>
    <div class="validation-boutons">
      <button class="bouton-principal" type="submit">Publier</button>
      <select name="raison" aria-label="Raison du refus">${RAISONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select>
      <button class="bouton-texte danger" type="button" data-refuser>Refuser</button>
    </div>
    <p class="erreur-form" role="alert" hidden></p>
  </form>`;
}

export function pageValidation() {
  return {
    titre: 'Validation des produits',
    onglet: null,
    html: `${barrePage('Validation des produits')}
    <div class="contenu" id="val-zone">
      <form class="carte formulaire" id="val-cle">
        <div class="champ"><label for="cle">Clé de validation</label><input id="cle" type="password" autocomplete="current-password" value=""></div>
        <button class="bouton-principal bloc" type="submit">Afficher les produits à valider</button>
        <p class="sous petit">Réservé à l'équipe GREENPATTES. La clé est gardée sur cet appareil.</p>
      </form>
      <div id="val-liste" aria-live="polite"></div>
    </div>`,
    monter(racine) {
      const liste = racine.querySelector('#val-liste');
      const charger = async () => {
        liste.innerHTML = '<p class="sous">Chargement…</p>';
        try {
          const d = await appeler({ action: 'liste' });
          liste.innerHTML = d.contributions.length
            ? `<p class="sous val-compteur">${d.contributions.length} produit${d.contributions.length > 1 ? 's' : ''} à valider${d.ia ? '' : ' · lecture par IA non configurée'}${d.brevo ? '' : ' · e-mails Brevo non configurés'}.</p>${d.contributions.map(carteContribution).join('')}`
            : '<section class="carte vide-scans"><p><strong>Rien à valider</strong></p><p class="sous">Aucun produit en attente.</p></section>';
          liste.querySelectorAll('form.validation').forEach(brancher);
        } catch (e) { liste.innerHTML = `<p class="erreur-form">${esc(e.message)}</p>`; }
      };
      const valeurs = (f) => Object.fromEntries([...new FormData(f)].map(([k, v]) => [k, String(v).trim()]));
      function brancher(f) {
        const score = f.querySelector('.validation-score');
        const err = f.querySelector('.erreur-form');
        const apercu = () => {
          const v = valeurs(f);
          if (!v.species || !v.family) { score.textContent = 'Choisissez l\'espèce et la famille pour voir le score.'; return; }
          const r = analyze(produitDepuis(f.dataset.code, v), null);
          const faibles = r.status === 'scored' ? r.criteria.filter((c) => c.evalue && c.points < c.max).map((c) => `${c.label} ${c.points}/${c.max}`) : [];
          score.textContent = r.status === 'scored' ? `Score avec les mêmes règles : ${r.score}/100 (${r.level.label})${faibles.length ? ` — ${faibles.join(' · ')}` : ''}${r.alerts?.length ? ` — ${r.alerts.length} alerte${r.alerts.length > 1 ? 's' : ''}` : ''}` : `Pas de score : ${r.missingText || 'informations insuffisantes'}`;
        };
        f.addEventListener('input', apercu);
        apercu();
        const agir = async (corps, b) => {
          b.disabled = true; err.hidden = true;
          try {
            const d = await appeler({ ...corps, id: f.dataset.id });
            const compteur = liste.querySelector('.val-compteur');
            const reste = liste.querySelectorAll('form.validation').length - 1;
            if (compteur) compteur.textContent = reste ? `${reste} produit${reste > 1 ? 's' : ''} encore à valider.` : 'Tout est validé.';
            f.outerHTML = `<section class="carte"><p><strong>${corps.action === 'publier' ? 'Publié' : 'Refusé'}</strong> · code ${esc(f.dataset.code)}${d.email ? ' · e-mail envoyé au contributeur' : ' · e-mail non envoyé (Brevo non configuré)'}</p></section>`;
          } catch (e) { err.textContent = e.message; err.hidden = false; b.disabled = false; }
        };
        f.addEventListener('submit', (e) => {
          e.preventDefault();
          const { raison, ...donnees } = valeurs(f);
          for (const k of ['protein', 'fat', 'fiber', 'ash', 'moisture']) donnees[k] = donnees[k] === '' ? null : parseFloat(donnees[k].replace(',', '.'));
          agir({ action: 'publier', donnees }, f.querySelector('[type=submit]'));
        });
        f.querySelector('[data-refuser]').addEventListener('click', (e) => agir({ action: 'refuser', raison: valeurs(f).raison }, e.currentTarget));
      }
      racine.querySelector('#val-cle').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = racine.querySelector('#cle').value.trim();
        if (v) { ecrire('gp-cle-essai', v); charger(); }
      });
      if (lire('gp-cle-validation', '')) charger();
    },
  };
}
