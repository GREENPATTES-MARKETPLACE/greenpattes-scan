import rules from '../scoring/rules.js';
import { analyze, levelFor } from '../scoring/engine.js';
import { chercherProduit } from '../data/products.js';
import { profilActif, ajouterHistorique } from '../app/etat.js';
import { esc, icones } from '../ui.js';
import { fill } from '../util.js';

const majuscule = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const lienSource = (s) => (s ? `<span class="source">Source : ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.court)}</a>` : esc(s.court)}</span>` : '');

function anneau(score, niveau) {
  const r = 52, c = 2 * Math.PI * r, part = (score / 100) * c;
  return `<div class="anneau" role="img" aria-label="Score Santé ${score} sur 100, niveau ${esc(niveau.label)}">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="${r}" fill="none" stroke="${niveau.tint}" stroke-width="12"/>
      <circle cx="60" cy="60" r="${r}" fill="none" stroke="${niveau.color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${part} ${c}" transform="rotate(-90 60 60)"/>
    </svg>
    <div class="anneau-texte"><strong>${score}</strong><span>/100</span></div>
  </div>`;
}

function bandeau(r, profil) {
  const n = (r.compatibility || []).filter((c) => c.type === 'alerte').length;
  if (!n || !profil) return '';
  return `<a class="bandeau-compat" href="#t-compat" onclick="event.preventDefault();document.getElementById('t-compat').scrollIntoView({behavior:'smooth',block:'start'})">${icones.alerte}<span>${n > 1 ? `${n} points à vérifier pour ${esc(profil.name)}` : `Un point à vérifier pour ${esc(profil.name)}`}</span>${icones.chevron}</a>`;
}

function alertesHtml(alertes) {
  if (!alertes.length) return '';
  return `<section class="alertes" aria-label="Alertes">${alertes.map((a) => `
    <div class="alerte alerte-${a.type}">
      <span class="alerte-icone">${a.type === 'info' ? icones.info : icones.alerte}</span>
      <p>${esc(a.text)} ${lienSource(a.source)}</p>
    </div>`).join('')}</section>`;
}

function compatHtml(r, profil) {
  if (!r.compatibility?.length) return '';
  const nom = profil?.name || 'votre animal';
  return `<section class="carte" aria-labelledby="t-compat">
    <h2 id="t-compat">Compatibilité avec ${esc(nom)}</h2>
    <ul class="compat">${r.compatibility.map((c) => `<li class="compat-${c.type}">${c.type === 'ok' ? icones.ok : icones.alerte}<span>${esc(c.text)} ${lienSource(c.source)}</span></li>`).join('')}</ul>
  </section>`;
}

function criteresHtml(r) {
  return `<section class="carte" aria-labelledby="t-detail">
    <h2 id="t-detail">Détail du score</h2>
    ${r.infos?.some((n) => !r.criteria.some((c) => c.notes.includes(n))) ? `<ul class="infos">${r.infos.filter((n) => !r.criteria.some((c) => c.notes.includes(n))).map((n) => `<li>${icones.info}<span>${esc(n.text)}</span></li>`).join('')}</ul>` : ''}
    <ul class="criteres">${r.criteria.map((c) => `
      <li>
        <div class="critere-tete"><span>${esc(c.label)}</span><strong>${c.points}/${c.max}</strong></div>
        <div class="jauge" aria-hidden="true"><span style="width:${(c.points / c.max) * 100}%;background:${levelFor((c.points / c.max) * 100).color}"></span></div>
        <ul class="notes">${c.notes.map((n) => `<li class="note-${n.type}"><span class="puce-note">${n.type === 'plus' ? icones.plus : n.type === 'moins' ? icones.moins : icones.info}</span><span>${esc(n.text)} ${lienSource(n.source)}</span></li>`).join('')}</ul>
      </li>`).join('')}</ul>
  </section>`;
}

function environnementHtml(r) {
  const faits = r.environment.length ? r.environment : [rules.environment.texts.none];
  return `<section class="carte" aria-labelledby="t-env">
    <h2 id="t-env">${icones.feuille}Emballage et origine</h2>
    <p class="sous">Informations déclarées, sans note.</p>
    <ul class="faits">${faits.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
  </section>`;
}

function sourcesHtml(r) {
  const vues = new Map();
  const ajouter = (s) => { if (s && s.url && !vues.has(s.key)) vues.set(s.key, s); };
  r.alerts.forEach((a) => ajouter(a.source));
  r.compatibility?.forEach((c) => ajouter(c.source));
  r.criteria.forEach((c) => c.notes.forEach((n) => ajouter(n.source)));
  if (!vues.size) return '';
  return `<details class="carte sources"><summary>Sources de cette fiche (${vues.size})</summary>
    <ol>${[...vues.values()].map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('')}</ol>
  </details>`;
}

function mentionsHtml(produit) {
  return `<footer class="pied pied-fiche">
    <p>${esc(fill(rules.mentions.methode, { version: rules.version }))}</p>
    <p>${esc(rules.mentions.odbl)}${produit?.url ? ` · <a href="${esc(produit.url)}" target="_blank" rel="noopener">Voir la fiche d'origine</a>` : ''}</p>
  </footer>`;
}

function tete(produit, r) {
  const espece = r.speciesLabel ? ` · ${esc(r.speciesLabel)}` : '';
  return `<div class="produit-tete">
    ${produit.image ? `<img class="produit-image" src="${esc(produit.image)}" alt="" width="88" height="88" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="produit-image vignette-vide" hidden>${icones.patte}</span>` : `<span class="produit-image vignette-vide">${icones.patte}</span>`}
    <div class="produit-titre">
      <p class="produit-famille">${esc(r.familyLabel)}${espece}</p>
      <h1>${esc(majuscule(produit.name) || 'Produit sans nom')}</h1>
      <p class="produit-marque">${esc([produit.brand && produit.brand !== produit.name ? produit.brand : '', produit.quantity].filter(Boolean).join(' · '))}</p>
    </div>
  </div>`;
}

function ficheHtml(produit, r, profil) {
  let bloc = '';
  if (r.status === 'scored') {
    bloc = `<section class="carte carte-score" style="--teinte:${r.level.tint}">
      ${tete(produit, r)}
      <div class="score-ligne">
        ${anneau(r.score, r.level)}
        <div class="score-texte">
          <p class="niveau" style="--point:${r.level.color}">${esc(r.level.label)}</p>
          <p class="score-mention">${esc(r.scoreLine)}</p>
        </div>
      </div>
      ${bandeau(r, profil)}
    </section>
    ${alertesHtml(r.alerts)}
    ${compatHtml(r, profil)}
    ${criteresHtml(r)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  } else if (r.status === 'medicine') {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-medicament">${icones.info}<p><strong>Médicament vétérinaire : non noté</strong></p></div>
    </section>
    ${alertesHtml(r.alerts)}
    ${compatHtml(r, profil)}
    ${sourcesHtml(r)}`;
  } else {
    bloc = `<section class="carte carte-score">${tete(produit, r)}
      <div class="statut statut-analyse">${icones.info}<p><strong>En cours d'analyse</strong><br>Les informations disponibles ne suffisent pas pour calculer un score. ${esc(r.missingText || '')}</p></div>
      <p class="sous">Vous pouvez compléter cette fiche sur <a href="${esc(produit.url)}" target="_blank" rel="noopener">${produit.source === 'opf' ? 'Open Products Facts' : 'Open Pet Food Facts'}</a> (photos de l'étiquette, ingrédients, analyse). L'ajout depuis GREENPATTES Scan arrive bientôt.</p>
    </section>
    ${alertesHtml(r.alerts.filter((a) => !/En cours d'analyse/.test(a.text)))}
    ${compatHtml(r, profil)}
    ${environnementHtml(r)}
    ${sourcesHtml(r)}`;
  }
  return bloc;
}

function inconnuHtml(code) {
  return `<section class="carte carte-score">
    <div class="statut statut-analyse">${icones.info}<p><strong>En cours d'analyse</strong><br>Ce produit (code ${esc(code)}) n'est pas encore dans nos bases.</p></div>
    <p class="sous">Vous pouvez l'ajouter sur <a href="https://world.openpetfoodfacts.org/" target="_blank" rel="noopener">Open Pet Food Facts</a> (aliments) ou <a href="https://world.openproductsfacts.org/" target="_blank" rel="noopener">Open Products Facts</a> (litières, soins, jouets). L'ajout par photos depuis GREENPATTES Scan arrive bientôt.</p>
    <a class="bouton-principal bloc" href="#/scan">Scanner un autre produit</a>
  </section>`;
}

export function fiche(params, code) {
  return {
    titre: 'Fiche produit',
    onglet: null,
    html: `
    <div class="ecran-fiche">
      <div class="barre">
        <a class="bouton-rond clair" href="#/" aria-label="Retour" id="retour">${icones.retour}</a>
        <span class="barre-titre">Fiche produit</span>
        <span class="bouton-rond-vide"></span>
      </div>
      <main class="contenu-fiche" id="fiche" aria-live="polite">
        <section class="carte chargement" aria-label="Chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section>
      </main>
    </div>`,
    async monter(racine) {
      const zone = racine.querySelector('#fiche');
      racine.querySelector('#retour').addEventListener('click', (e) => { e.preventDefault(); window.retourAppli(); });
      const profil = profilActif();
      try {
        const { produit } = await chercherProduit(code);
        if (!produit) {
          zone.innerHTML = inconnuHtml(code) + mentionsHtml(null);
          return;
        }
        const r = analyze(produit, profil);
        zone.innerHTML = ficheHtml(produit, r, profil) + mentionsHtml(produit);
        document.title = `${produit.name || 'Produit'} — GREENPATTES Scan`;
        ajouterHistorique({
          code, name: produit.name, brand: produit.brand, image: produit.image,
          score: r.score, color: r.level?.color, attention: (r.compatibility || []).some((c) => c.type === 'alerte'),
          statut: r.status === 'medicine' ? 'Médicament' : r.status === 'insufficient' ? 'En cours' : '',
        });
      } catch {
        zone.innerHTML = `<section class="carte"><div class="statut statut-analyse">${icones.info}<p><strong>Connexion impossible</strong><br>Vérifiez votre connexion internet puis réessayez.</p></div>
          <button class="bouton-principal bloc" type="button" id="reessayer">Réessayer</button></section>${mentionsHtml(null)}`;
        racine.querySelector('#reessayer').addEventListener('click', () => this.monter(racine));
      }
    },
  };
}
