// Classements : on choisit l'animal, puis un rayon (titres du menu de greenpattes.com). La liste s'ouvre tout de suite sur
// « Tout », et on affine avec les pastilles, sans changer de page.
import { esc, icones } from '../ui.js';
import { illusEspece } from '../animaux-illus.js';
import { iconesFamilles } from '../illustrations.js';
import { CATEGORIES, classement, agesClassement, produitsDuRayon, lignesCatalogue, compatDuCatalogue, precharger, classementVide } from '../data/recherche.js';
import { MENU, trouverRayon, animalDuMenu } from '../data/rayons.js';
import { profilActif } from '../app/etat.js';
import { barrePage } from './pages.js';
import { ligneProduit } from './favoris.js';
import rules from '../scoring/rules.js';

// Liste courte (bases ouvertes encore peu remplies pour cette catégorie) : on invite à scanner et à ajouter des produits
const PEU_DE_PRODUITS = 5;
const PAR_PAGE = 30;
const vide = (titre, texte) => `<div class="carte vide-scans"><p><strong>${titre}</strong></p><p class="sous">${texte}</p><a class="lien-secondaire" href="#/scan">Scanner un produit</a></div>`;
const PEU_HTML = vide('Peu de fiches complètes pour l\'instant', 'Seuls les produits dont l\'étiquette est complète peuvent être notés. Scannez les produits de votre animal : s\'ils manquent, la fiche vous propose de les ajouter.');
const SQUELETTE = '<section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section>';

const sansCompat = (h) => h.replace(/<span class="histo-alerte(?: histo-verif)?">.*?<\/span>/g, '');
function ligneDe(p, avec, rang = 0) {
  let h = ligneProduit({ ...p, detail: [p.detail, p.versions ? `${p.versions} versions` : ''].filter(Boolean).join(' · ') });
  if (!avec) h = sansCompat(h);
  // « Accessoire, sans note » répété à chaque ligne n'apprend rien : c'est dit une fois au-dessus de la liste
  if (/sans note$/.test(p.statut || '')) h = h.replace(/<span class="histo-score neutre">.*?<\/span>/, '');
  return rang ? h.replace('<li>', `<li><span class="rang">${rang}</span>`) : h;
}

// Place dans la liste, gardée le temps d'aller voir une fiche (en mémoire seulement)
const memoire = {
  place: null,
  garder(id, etat) { this.place = { id, y: window.scrollY, ...etat }; },
  prendre(id) { const p = this.place?.id === id ? this.place : null; this.place = null; return p; },
};

export function pageClassements(params) {
  // Anciens liens « ?c=chat-litieres » : même identifiant
  const trouve = trouverRayon(params.get('c'));
  return trouve ? pageRayon(trouve.rayon, trouve.sous, params) : pageMenu(params);
}

// ---------- Menu : animal, puis rayons ----------
function pageMenu(params) {
  const actif = profilActif();
  const choisi = MENU.find((a) => a.id === params.get('e')) || animalDuMenu(actif?.species) || MENU[0];
  const sansRayon = actif?.species && !animalDuMenu(actif.species) ? `<p class="sous intro-classement">Il n'y a pas encore de rayon pour les ${esc(rules.pluriels[actif.species])}. Vous pouvez scanner les produits de ${esc(actif.name)}.</p>` : '';
  const pucesHtml = (id) => MENU.map((a) => `<button type="button" class="puce-cat${a.id === id ? ' active' : ''}" data-animal="${a.id}" aria-pressed="${a.id === id}">${illusEspece(a.id, 26, a.id === id ? '#A4E6C3' : '#E1F5EC')}<span>${esc(a.libelle)}</span></button>`).join('');
  const rayonsHtml = (a) => a.rayons.map((r) => `<li><a class="carte rayon" href="#/classements?c=${(r.sous.find((s) => s.id === `${actif?.species}-alimentation`) || r.sous[0]).id}" data-rayon="${r.id}"><span class="rayon-icone">${iconesFamilles[r.icone]}</span><span class="rayon-texte"><strong>${esc(r.libelle)}</strong><small>${esc(r.resume)}</small></span>${icones.chevron}</a></li>`).join('');
  return {
    titre: 'Classements',
    onglet: null,
    html: `${barrePage('Classements')}
    <div class="defile-puces" role="group" aria-label="Animaux">${pucesHtml(choisi.id)}</div>
    <div class="contenu">
      ${sansRayon}
      <ul class="rayons">${rayonsHtml(choisi)}</ul>
      <a class="lien-secondaire" href="#/classement-explique">Comment nous classons</a>
    </div>`,
    async monter(racine) {
      const puces = racine.querySelector('.defile-puces'); const liste = racine.querySelector('.rayons');
      let animal = choisi;
      const centrer = () => puces.querySelector('.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      // Rayon vide : dit avant l'appui. Listes chargées d'avance : elles s'affichent aussitôt.
      const completer = async () => {
        const lignes = await lignesCatalogue().catch(() => []);
        for (const r of animal.rayons) {
          // Chien et chat : ces classements ne sont jamais vides, inutile de les lire ici
          const cats = r.sous.filter((s) => s.cat);
          if (cats.length && ['chien', 'chat'].includes(animal.id)) continue;
          const vides = await Promise.all(cats.map((s) => classementVide(s.cat)));
          const a = liste.querySelector(`[data-rayon="${r.id}"]`);
          if (vides.some((v) => !v)) {
            // Autres animaux : aliments encore sans note mais friandises notées. L'appui ouvre directement celles-ci.
            const s = cats[vides.indexOf(false)];
            if (a && vides[0] && s) { a.href = `#/classements?c=${s.id}`; a.querySelector('small').textContent = s.libelle; }
            continue;
          }
          const plein = lignes.some((l) => r.sous.some((s) => l.r?.includes(s.id)));
          // Repas : rien de noté, mais d'autres produits dans le rayon. L'appui ouvre directement ceux-là.
          if (a && plein && cats.length) { const s = r.sous.find((x) => !x.cat && lignes.some((l) => l.r?.includes(x.id))); a.href = `#/classements?c=${s.id}`; a.querySelector('small').textContent = s.libelle; }
          if (a && !plein) { a.classList.add('rayon-vide'); a.removeAttribute('href'); a.setAttribute('aria-disabled', 'true'); a.querySelector('small').textContent = cats.length ? 'Aucun produit noté pour l\'instant' : 'Aucun produit pour l\'instant'; }
        }
        animal.rayons.flatMap((r) => r.sous).filter((s) => s.cat).slice(0, 1).forEach((s) => precharger(s.cat));
      };
      puces.addEventListener('click', (e) => {
        const b = e.target.closest('[data-animal]'); if (!b) return;
        animal = MENU.find((a) => a.id === b.dataset.animal);
        // Sur place, sans recharger ; l'adresse suit, pour retrouver le même animal au retour
        history.replaceState(null, '', `#/classements?e=${animal.id}`);
        for (const x of puces.querySelectorAll('[data-animal]')) { const oui = x === b; x.classList.toggle('active', oui); x.setAttribute('aria-pressed', oui); }
        puces.innerHTML = pucesHtml(animal.id);
        puces.querySelector('.active')?.focus({ preventScroll: true });
        liste.innerHTML = rayonsHtml(animal); centrer(); completer();
      });
      centrer(); completer();
    },
  };
}

// ---------- Un rayon ----------
const pourquoiSansNote = (liste) => {
  const a = (...mots) => liste.some((p) => mots.some((m) => String(p.statut).startsWith(m)));
  return [a('Accessoire') ? 'Les accessoires n\'ont pas de note : la fiche explique leurs matières.' : '',
    a('Aliment complémentaire') ? 'Ces aliments complémentaires (huiles, levures, plantes…) n\'ont pas de note : la fiche explique leur composition.' : '',
    a('Soin', 'Infos', 'Lot') ? 'Pour les soins sans note, l\'étiquette n\'en dit pas assez, ou nous n\'avons pas assez de sources.' : '',
    a('Médicament', 'Antiparasitaire') ? 'Les antiparasitaires ne sont jamais notés.' : ''].filter(Boolean).join(' ');
};
const choix = (nom, libelle, options, valeur) => `<label class="choix"><span>${libelle}</span><select data-choix="${nom}">${options.map(([v, t]) => `<option value="${esc(v)}"${v === valeur ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;

function pageRayon(rayon, depart, params) {
  const actif = profilActif();
  // Rayon d'un autre animal : « Ne convient pas à Minou » sur chaque ligne n'apprend rien
  const profil = actif?.species && animalDuMenu(actif.species)?.id === rayon.espece ? actif : null;
  return {
    titre: `${rayon.libelle} : ${rayon.animal}`,
    onglet: null,
    html: `${barrePage(`${esc(rayon.libelle)} · ${esc(rayon.animal)}`)}
    <div class="defile-puces sous-rayons" role="group" aria-label="Affiner">${rayon.sous.map((s) => `<button type="button" class="puce-cat sans-illus" data-sous="${s.id}">${esc(s.libelle)}</button>`).join('')}</div>
    <div class="contenu" id="classement" aria-live="polite" aria-busy="true">${SQUELETTE}</div>`,
    monter(racine) {
      const puces = racine.querySelector('.sous-rayons'); const zone = racine.querySelector('#classement');
      const garde = memoire.prendre(depart.id);
      const etat = { sous: depart, age: params.get('a') || '', matiere: '', visibles: PAR_PAGE, ...(garde?.etat || {}) };
      let tour = 0; let attente = null;

      const marquer = () => puces.querySelectorAll('[data-sous]').forEach((b) => { const oui = b.dataset.sous === etat.sous.id; b.classList.toggle('active', oui); b.setAttribute('aria-pressed', oui); });
      const dessiner = async () => {
        const n = ++tour; const { sous } = etat;
        // Attente visible seulement si la liste n'arrive pas tout de suite
        clearTimeout(attente); attente = setTimeout(() => { if (n === tour) zone.innerHTML = SQUELETTE; }, 250);
        zone.setAttribute('aria-busy', 'true');
        let html;
        try { html = sous.cat ? await htmlClassement(sous, profil, etat) : await htmlCatalogue(sous, profil, etat); } catch {
          html = '<div class="carte vide-scans"><p><strong>Connexion impossible</strong></p><p class="sous">Vérifiez votre connexion internet puis réessayez.</p></div>';
        }
        if (n !== tour || !zone.isConnected) return;
        clearTimeout(attente);
        zone.innerHTML = html; zone.removeAttribute('aria-busy');
      };
      const adresse = () => history.replaceState(null, '', `#/classements?c=${etat.sous.id}${etat.age ? `&a=${etat.age}` : ''}`);

      puces.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sous]'); if (!b || b.dataset.sous === etat.sous.id) return;
        Object.assign(etat, { sous: rayon.sous.find((s) => s.id === b.dataset.sous), age: '', matiere: '', visibles: PAR_PAGE });
        adresse(); marquer(); b.scrollIntoView({ inline: 'center', block: 'nearest' }); window.scrollTo(0, 0); dessiner();
      });
      zone.addEventListener('change', async (e) => {
        const c = e.target.dataset?.choix; if (!c) return;
        etat[c] = e.target.value; etat.visibles = PAR_PAGE;
        if (c === 'age') adresse();
        await dessiner(); zone.querySelector(`[data-choix="${c}"]`)?.focus({ preventScroll: true });
      });
      zone.addEventListener('click', (e) => {
        if (e.target.closest('#plus-produits')) { etat.visibles += PAR_PAGE; dessiner(); } else if (e.target.closest('a.ligne-histo')) memoire.garder(etat.sous.id, { etat: { ...etat } });
      });
      marquer();
      puces.querySelector('.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      // Retour depuis une fiche : même filtre, même longueur, même endroit dans la liste
      dessiner().then(() => { if (garde) window.scrollTo(0, garde.y); });
      // Sous-rayons sans produit : retirés (le rayon reste lisible)
      lignesCatalogue().then((lignes) => {
        for (const s of rayon.sous) if (!s.cat && s.id !== etat.sous.id && !lignes.some((l) => l.r?.includes(s.id))) puces.querySelector(`[data-sous="${s.id}"]`)?.remove();
        if (puces.children.length < 2) puces.hidden = true;
      }).catch(() => {});
    },
  };
}

async function htmlClassement(sous, profil, etat) {
  const cat = CATEGORIES.find((c) => c.id === sous.cat);
  const ages = agesClassement(cat);
  if (!ages.some((a) => a.id === etat.age)) etat.age = '';
  const liste = await classement(cat.id, profil, etat.age || null, sous.format || null);
  const filtres = ages.length ? `<div class="filtres-liste">${choix('age', 'Âge', [['', 'Tous'], ...ages.map((a) => [a.id, a.libelle])], etat.age)}</div>` : '';
  if (!liste.length) return `${filtres}${vide('Pas encore assez de produits notés', `Peu de fiches sont complètes dans ce rayon${etat.age ? ' pour cet âge' : ''}. Scannez les produits de votre animal : s'ils manquent, la fiche vous propose de les ajouter.`)}`;
  return `<p class="sous intro-classement">${liste.length === 30 ? 'Les 30 mieux notés, triés' : 'Triés'} par score. <a href="#/classement-explique">Comment nous classons</a></p>${filtres}
    <ol class="carte liste-histo classement">${liste.map((p, i) => ligneDe(p, !!profil, i + 1)).join('')}</ol>${liste.length < PEU_DE_PRODUITS ? PEU_HTML : ''}
    ${cat.note ? `<p class="sous petit">${esc(cat.note)}</p>` : ''}
    <p class="pied">${esc(rules.mentions.odbl)}${liste.some((p) => p.gp) ? '<br>Produits vendus sur greenpattes.com : fiche publiée par le vendeur.' : ''}</p>`;
}

async function htmlCatalogue(sous, profil, etat) {
  const { notes, sansNote } = await produitsDuRayon(sous);
  if (!notes.length && !sansNote.length) return vide('Pas encore de produit dans ce rayon', 'Il se remplira quand des vendeurs y ajouteront des produits sur greenpattes.com. Vous pouvez déjà scanner les vôtres.');
  // Matières les plus citées : un filtre utile pour les accessoires, sans dire laquelle est « la meilleure »
  const compte = {};
  for (const p of sansNote) for (const m of String(p.detail || '').split(', ').filter(Boolean)) compte[m] = (compte[m] || 0) + 1;
  const matieres = notes.length ? [] : Object.entries(compte).filter(([, n]) => n < sansNote.length).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([m]) => m);
  if (!matieres.includes(etat.matiere)) etat.matiere = '';
  const filtrees = etat.matiere ? sansNote.filter((p) => String(p.detail).split(', ').includes(etat.matiere)) : sansNote;
  const montrees = await compatDuCatalogue([...notes, ...filtrees.slice(0, etat.visibles)], profil);
  const n = notes.length; const avec = !!profil;
  const reste = filtrees.length - etat.visibles;
  const ailleurs = [...notes, ...sansNote].some((p) => !p.gp);
  return `<p class="sous intro-classement">${ailleurs ? 'Produits de greenpattes.com, notre boutique, et d\'autres marques, d\'après le site du fabricant ou d\'un vendeur.' : 'Produits vendus sur greenpattes.com, notre boutique.'} <a href="#/classement-explique">Comment nous classons</a></p>
    ${n ? `<h2 class="titre-section">${n > 1 ? 'Classés par score' : 'Un seul produit noté'}</h2><ol class="carte liste-histo classement">${montrees.slice(0, n).map((p, i) => ligneDe(p, avec, n > 1 ? i + 1 : 0)).join('')}</ol>` : ''}
    ${sansNote.length ? `<h2 class="titre-section">${n ? 'Sans note' : 'Par ordre alphabétique'}</h2><p class="sous intro-classement">${esc(pourquoiSansNote(sansNote))}</p>
      ${matieres.length > 1 && sansNote.length >= PEU_DE_PRODUITS ? `<div class="filtres-liste">${choix('matiere', 'Matière', [['', 'Toutes'], ...matieres.map((m) => [m, m])], etat.matiere)}</div>` : ''}
      <ul class="carte liste-histo">${montrees.slice(n).map((p) => ligneDe(p, avec)).join('')}</ul>
      ${reste > 0 ? `<button type="button" class="bouton-contour-vert bloc-lien" id="plus-produits">Voir plus (${reste})</button>` : ''}` : ''}
    <p class="pied">Données : fiches publiées par les vendeurs sur greenpattes.com${ailleurs ? ' et compositions publiées par les autres marques' : ''}</p>`;
}
