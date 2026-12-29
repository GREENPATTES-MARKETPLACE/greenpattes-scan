import { prendreDestination } from '../app/partage.js';
import rules from '../scoring/rules.js';
import { besoinsDuProfil } from '../scoring/engine.js';
import { esc, icones, avatar, confirmer, demanderConfirmation } from '../ui.js';
import { illusEspece, illustrationAccueil } from '../animaux-illus.js';
import { trouverRace } from '../app/races.js';
import { profils, profilActif, choisirProfil, profilParId, enregistrerProfil, supprimerProfil, ageTexte, maxProfils } from '../app/etat.js';

const barre = (titre, retour) => `<div class="barre">
  ${retour ? `<a class="bouton-rond clair" href="${retour}" aria-label="Retour">${icones.retour}</a>` : '<span class="bouton-rond-vide"></span>'}
  <h1 class="barre-titre">${titre}</h1>
  <span class="bouton-rond-vide"></span>
</div>`;

function resumeSante(p) {
  const P = rules.profil;
  const items = [
    ...(p.sante || []).map((k) => P.sante[k]),
    ...(p.allergies || []).map((k) => `allergie ${rules.allergens[k]?.label.replace(/^(du |de la |de l'|de l’)/, '')}`),
    ...(p.sensibilites || []).map((k) => `sensible aux ${P.sensibilites[k]?.toLowerCase()}`),
    p.silhouette === 'surpoids' ? 'surpoids' : '',
    p.gestation === 'true' || p.gestation === true ? 'gestante ou allaitante' : '',
    p.eau ? P.questions.eau.options[p.eau]?.toLowerCase() : '',
    p.regime ? P.questions.regime.options[p.regime]?.toLowerCase() : '',
  ].filter(Boolean);
  return items.length ? `<small class="allergies-ligne">${esc(items.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(' · '))}</small>` : '';
}

export function listeAnimaux({ limite = false } = {}) {
  const liste = profils();
  const plein = liste.length >= maxProfils();
  const actif = profilActif();
  return {
    titre: 'Mes animaux',
    onglet: 'animaux',
    barreHaut: true,
    html: `<h1 class="titre-page">Mes animaux</h1>
    <div class="contenu">
      ${liste.length ? `<ul class="carte liste-animaux">${liste.map((p) => `
        <li><a class="ligne-animal" href="#/animaux/${esc(p.id)}">
          ${avatar(p, 52)}
          <span class="animal-texte"><strong>${esc(p.name)}</strong><small>${esc([rules.species[p.species]?.label, p.race || '', ageTexte(p.ageMonths), p.weightKg ? `${String(p.weightKg).replace('.', ',')} kg` : '', p.neutered === true ? (p.sexe === 'femelle' ? 'stérilisée' : 'stérilisé') : p.neutered === false ? (p.sexe === 'femelle' ? 'non stérilisée' : 'non stérilisé') : ''].filter(Boolean).join(' · '))}</small>${resumeSante(p)}</span>
          <span class="chevron">${icones.chevron}</span>
        </a>
        ${liste.length < 2 ? '' : p.id === actif.id ? `<p class="animal-actif">${icones.ok}<span>Les fiches sont analysées pour ${esc(p.name)}</span></p>` : `<button type="button" class="bouton-contour-vert choisir-animal" data-choisir="${esc(p.id)}">Analyser les fiches pour ${esc(p.name)}</button>`}
        <a class="lien-besoins" href="#/besoins/${esc(p.id)}">${icones.patte}<span>${besoinsDuProfil(p).length ? `Produits selon les besoins de ${esc(p.name)}` : `Besoins de ${esc(p.name)}`}</span>${icones.chevron}</a></li>`).join('')}</ul>`
        : `<div class="carte vide-scans">
            ${illustrationAccueil()}
            <p><strong>Aucun animal enregistré</strong></p>
            <p class="sous">Ajoutez votre animal : chaque fiche signalera ce qui ne lui convient pas (espèce, âge, allergies).</p>
          </div>`}
      ${plein
        ? `<a class="carte offre-premium" href="#/premium">${limite ? '<strong>Un animal en version gratuite</strong>' : '<strong>Plusieurs animaux ?</strong>'}<span>${liste.length > 1 ? 'Vos profils sont gardés. Pour en ajouter d\'autres, il faut GREENPATTES Scan Premium.' : 'Ajoutez tous vos compagnons avec GREENPATTES Scan Premium.'}</span><em>Découvrir Premium ${icones.chevron}</em></a>`
        : '<a class="bouton-principal bloc" href="#/animaux/nouveau">Ajouter un animal</a>'}
      <p class="note-locale">Ces informations sont enregistrées avec votre compte et servent aux alertes de chaque fiche.</p>
    </div>`,
    monter(racine) {
      racine.querySelector('.liste-animaux')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-choisir]'); if (!b) return;
        const p = choisirProfil(b.dataset.choisir);
        confirmer(`Animal choisi : ${p.name}`);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      });
    },
  };
}

const sansArticle = (t) => t.replace(/^(du |de la |de l'|de l’)/, '');
const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** Étapes du questionnaire pour une espèce (les étapes vides sont retirées). */
function etapesPour(espece) {
  const E = rules.profil.especes[espece];
  const titres = { poisson: 'Son aquarium', reptile: 'Son alimentation', oiseau: 'Son habitat', cheval: 'Son activité' };
  return [
    { id: 'identite', titre: 'Qui est-ce ?' },
    { id: 'gabarit', titre: espece === 'chien' ? 'Âge et gabarit' : 'Âge et silhouette', vide: !E.gabarit.length },
    { id: 'vie', titre: titres[espece] || 'Mode de vie', vide: !E.vie.length },
    { id: 'sante', titre: 'Santé et sensibilités', vide: !E.sante.length && !E.allergies && !E.sensibilites.length },
  ].filter((e) => !e.vide);
}

function pastilles(nom, options, actuelle, type = 'radio') {
  return Object.entries(options).map(([v, libelle]) => {
    const coche = type === 'radio' ? String(actuelle) === v : (actuelle || []).includes(v);
    return `<label class="case"><input type="${type}" name="${nom}" value="${v}"${coche ? ' checked' : ''}><span>${esc(libelle)}</span></label>`;
  }).join('');
}

function questionHtml(id, rep) {
  const P = rules.profil;
  if (id === 'age') {
    const enAns = Number.isFinite(rep.ageMonths) && rep.ageMonths >= 12 && rep.ageMonths % 12 === 0;
    const val = Number.isFinite(rep.ageMonths) ? (enAns ? rep.ageMonths / 12 : rep.ageMonths) : '';
    return `<div class="champ"><label for="f-age">Âge</label><div class="age">
      <input id="f-age" name="age" inputmode="decimal" value="${val}" placeholder="—" aria-describedby="e-age">
      <select name="ageUnite" aria-label="Unité de l'âge"><option value="ans"${enAns || !Number.isFinite(rep.ageMonths) ? ' selected' : ''}>ans</option><option value="mois"${Number.isFinite(rep.ageMonths) && !enAns ? ' selected' : ''}>mois</option></select>
    </div><p class="erreur" id="e-age" role="alert"></p></div>`;
  }
  if (id === 'poids') return `<div class="champ"><label for="f-poids">Poids <span class="facultatif">kg</span></label><input id="f-poids" name="weight" inputmode="decimal" value="${rep.weightKg ? String(rep.weightKg).replace('.', ',') : ''}" placeholder="—" aria-describedby="e-poids"><p class="erreur" id="e-poids" role="alert"></p></div>`;
  const q = P.questions[id];
  if (!q) return '';
  if (q.femelleSeulement && rep.sexe === 'male') return '';
  if (id === 'gestation' && String(rep.sterilise) === 'true') return ''; // animal stérilisé : question sans objet
  const libelle = rep.sexe === 'femelle' && q.labelFemelle ? q.labelFemelle : q.label;
  // Options sans objet pour l'espèce (« Nu ou presque » pour un lapin) : retirées
  const sauf = q.sauf?.[rep.species] || [];
  const options = Object.fromEntries(Object.entries(q.options).filter(([k]) => !sauf.includes(k)));
  return `<fieldset class="champ" data-q="${id}"><legend>${esc(libelle)}${q.facultatif ? ' <span class="facultatif">facultatif</span>' : ''}</legend><div class="cases">${pastilles(id, options, rep[id])}</div></fieldset>`;
}

function etapeHtml(etape, rep) {
  const P = rules.profil;
  const E = P.especes[rep.species];
  if (etape.id === 'identite') {
    const tuiles = Object.entries(rules.species).map(([k, sp]) => `<label class="tuile-espece"><input type="radio" name="species" value="${k}"${k === rep.species ? ' checked' : ''}><span>${illusEspece(k, 52)}${sp.label}</span></label>`).join('');
    const races = P.races[rep.species];
    return `<div class="champ">
        <label for="f-nom">Nom</label>
        <input id="f-nom" name="name" value="${esc(rep.name || '')}" autocomplete="off" maxlength="30" required aria-describedby="e-nom">
        <p class="erreur" id="e-nom" role="alert"></p>
      </div>
      <fieldset class="champ"><legend>Espèce</legend><div class="tuiles-especes">${tuiles}</div></fieldset>
      ${E.race && races ? `<div class="champ">
        <label for="f-race">${esc(E.race)} <span class="facultatif">facultatif</span></label>
        <input id="f-race" name="race" list="liste-races" value="${esc(rep.race || '')}" autocomplete="off" maxlength="50" placeholder="Commencez à taper…">
        <datalist id="liste-races">${Object.keys(races).map((r) => `<option value="${esc(r)}"></option>`).join('')}</datalist>
        <p class="aide-race" id="aide-race">${rep.race && races[rep.race] && Object.keys(races[rep.race]).length ? 'Caractéristiques préremplies d\'après la race : vous pouvez les modifier.' : 'Selon la race, une partie du profil est préremplie.'}</p>
      </div>` : ''}
      ${E.identite.map((q) => questionHtml(q, rep)).join('')}`;
  }
  if (etape.id === 'sante') {
    const allergies = Object.fromEntries(Object.entries(rules.allergens).map(([k, a]) => [k, maj(sansArticle(a.label))]));
    const sante = Object.fromEntries(E.sante.map((k) => [k, P.sante[k]]));
    const sens = Object.fromEntries(E.sensibilites.map((k) => [k, P.sensibilites[k]]));
    return `${E.sante.length ? `<fieldset class="champ"><legend>Points de santé à surveiller</legend><div class="cases">${pastilles('sante', sante, rep.sante, 'checkbox')}</div></fieldset>` : ''}
      ${E.allergies ? `<fieldset class="champ"><legend>Allergies ou intolérances alimentaires</legend><div class="cases">${pastilles('allergies', allergies, rep.allergies, 'checkbox')}</div></fieldset>` : ''}
      ${E.sensibilites.length ? `<fieldset class="champ"><legend>${rep.species === 'oiseau' ? 'Sensibilités' : ['chien', 'cheval'].includes(rep.species) ? 'Tolère mal, dans les soins' : 'Tolère mal, dans les soins et litières'}</legend><div class="cases">${pastilles('sensibilites', sens, rep.sensibilites, 'checkbox')}</div></fieldset>` : ''}
      <p class="note-sante">${icones.info}<span>Ces réponses servent uniquement aux alertes sur les fiches et aux suggestions adaptées à votre animal. Elles sont enregistrées avec votre compte et ne remplacent pas l'avis de votre vétérinaire.</span></p>`;
  }
  return E[etape.id].map((q) => questionHtml(q, rep)).join('');
}

export function formulaireAnimal(id, params = new URLSearchParams()) {
  const depuisIntro = params.get('intro') === '1';
  const existant = id ? profilParId(id) : null;
  if (id && !existant) return listeAnimaux();
  if (!existant && profils().length >= maxProfils()) return listeAnimaux({ limite: true });
  const rep = JSON.parse(JSON.stringify(existant || { name: '', species: 'chien', sante: [], allergies: [], sensibilites: [] }));
  if (rep.neutered !== undefined && rep.sterilise === undefined && rep.neutered !== null) rep.sterilise = String(rep.neutered);
  return {
    titre: existant ? existant.name : 'Ajouter un animal',
    onglet: 'animaux',
    html: `${barre(existant ? `Profil de ${esc(existant.name)}` : 'Ajouter un animal', '#/animaux')}
    <div class="contenu">
      <div class="etapes-progression" id="progression" aria-hidden="true"></div>
      <form class="carte formulaire assistant" id="form-animal" novalidate>
        <p class="etape-compteur" id="etape-compteur"></p>
        <h2 id="etape-titre"></h2>
        <div class="etape-form" id="etape-corps"></div>
        <div class="assistant-boutons">
          <button class="bouton-texte" type="button" id="precedent">Retour</button>
          <button class="bouton-principal" type="button" id="suivant">Suivant</button>
          <button class="bouton-principal" type="submit" id="enregistrer">Enregistrer</button>
        </div>
        ${existant ? '<button class="bouton-texte danger" type="button" id="supprimer">Supprimer ce profil</button>' : ''}
      </form>
    </div>`,
    monter(racine, aller) {
      const P = rules.profil;
      const form = racine.querySelector('#form-animal');
      const corps = racine.querySelector('#etape-corps');
      let i = 0;

      // Lit les champs de l'étape affichée dans « rep »
      const lire = () => {
        const d = new FormData(form);
        const etape = etapesPour(rep.species)[i];
        if (!etape) return;
        if (etape.id === 'identite') {
          if (form.querySelector('#f-nom')) rep.name = String(d.get('name') || '').trim();
          if (d.get('species')) rep.species = d.get('species');
          if (form.querySelector('#f-race')) {
            const saisie = String(d.get('race') || '').trim();
            rep.race = trouverRace(rep.species, saisie) || saisie || null;
          }
        }
        if (form.querySelector('#f-age')) {
          const age = parseFloat(String(d.get('age') || '').replace(',', '.').replace(/[^\d.]/g, ''));
          rep.ageMonths = Number.isFinite(age) && age > 0 ? Math.round(d.get('ageUnite') === 'ans' ? age * 12 : age) : null;
        }
        if (form.querySelector('#f-poids')) {
          const poids = parseFloat(String(d.get('weight') || '').replace(',', '.'));
          rep.weightKg = Number.isFinite(poids) && poids > 0 ? Math.round(poids * 100) / 100 : null;
        }
        form.querySelectorAll('fieldset[data-q]').forEach((f) => { rep[f.dataset.q] = d.get(f.dataset.q) || null; });
        if (etape.id === 'sante') {
          rep.sante = d.getAll('sante');
          rep.allergies = d.getAll('allergies');
          rep.sensibilites = d.getAll('sensibilites');
        }
      };

      const afficherEtape = () => {
        const etapes = etapesPour(rep.species);
        i = Math.min(i, etapes.length - 1);
        const etape = etapes[i];
        racine.querySelector('#progression').innerHTML = etapes.map((_, k) => `<span${k <= i ? ' class="actif"' : ''}></span>`).join('');
        racine.querySelector('#progression').style.gridTemplateColumns = `repeat(${etapes.length}, 1fr)`;
        racine.querySelector('#etape-compteur').textContent = `Étape ${i + 1} sur ${etapes.length}`;
        racine.querySelector('#etape-titre').innerHTML = esc(etape.titre).replace(' ?', '&nbsp;?');
        corps.innerHTML = etapeHtml(etape, rep);
        const derniere = i === etapes.length - 1;
        form.querySelector('#precedent').hidden = i === 0;
        form.querySelector('#suivant').hidden = derniere;
        form.querySelector('#enregistrer').hidden = !derniere && !existant;
        brancherEtape();
      };

      const brancherEtape = () => {
        const nom = form.querySelector('#f-nom');
        nom?.addEventListener('input', () => { racine.querySelector('#e-nom').textContent = ''; nom.removeAttribute('aria-invalid'); });
        form.querySelectorAll('input[name=species]').forEach((r) => r.addEventListener('change', () => {
          lire(); rep.race = null;
          // Poids saisi pour une autre espèce (32 kg pour un chat) : effacé s'il n'est pas plausible
          if (rep.weightKg > (P.poidsMaxKg?.[rep.species] ?? Infinity)) rep.weightKg = null;
          afficherEtape();
        }));
        form.querySelector('.age')?.addEventListener('input', () => { racine.querySelector('#e-age').textContent = ''; form.querySelector('#f-age').removeAttribute('aria-invalid'); });
        const champPoids = form.querySelector('#f-poids');
        champPoids?.addEventListener('input', () => { racine.querySelector('#e-poids').textContent = ''; champPoids.removeAttribute('aria-invalid'); });
        form.querySelectorAll('input[name=sexe]').forEach((r) => r.addEventListener('change', () => { lire(); }));
        const race = form.querySelector('#f-race');
        race?.addEventListener('change', () => {
          const reconnue = trouverRace(rep.species, race.value);
          if (reconnue && reconnue !== race.value.trim()) race.value = reconnue;
          const attributs = P.races[rep.species]?.[reconnue];
          const aide = racine.querySelector('#aide-race');
          if (attributs && Object.keys(attributs).length) {
            Object.assign(rep, attributs);
            aide.textContent = 'Caractéristiques préremplies d\'après la race : vous pouvez les modifier.';
          } else aide.textContent = 'Selon la race, une partie du profil est préremplie.';
        });
      };

      const nomValide = () => {
        if (rep.name) return true;
        i = 0; afficherEtape();
        const nom = form.querySelector('#f-nom');
        racine.querySelector('#e-nom').textContent = 'Indiquez le nom de votre animal.';
        nom.setAttribute('aria-invalid', 'true');
        nom.focus();
        return false;
      };

      // Poids au-delà du maximum plausible de l'espèce : erreur de frappe probable, on le signale sur le champ
      const poidsValide = () => {
        const max = P.poidsMaxKg?.[rep.species];
        if (!max || !(rep.weightKg > max)) return true;
        i = etapesPour(rep.species).findIndex((e) => e.id === 'gabarit'); afficherEtape();
        const champ = form.querySelector('#f-poids');
        racine.querySelector('#e-poids').textContent = `Poids peu vraisemblable pour ${rules.species[rep.species].article || 'cet animal'} : vérifiez la saisie (${String(max).replace('.', ',')} kg au plus).`;
        champ.setAttribute('aria-invalid', 'true');
        champ.focus();
        return false;
      };

      // Même contrôle pour l'âge (« 300 ans »)
      const ageValide = () => {
        const max = P.ageMaxAns?.[rep.species];
        if (!max || !(rep.ageMonths > max * 12)) return true;
        i = etapesPour(rep.species).findIndex((e) => e.id === 'gabarit'); afficherEtape();
        const champ = form.querySelector('#f-age');
        racine.querySelector('#e-age').textContent = 'Cet âge semble trop élevé : vérifiez le nombre, et « ans » ou « mois ».';
        champ.setAttribute('aria-invalid', 'true');
        champ.focus();
        return false;
      };

      form.querySelector('#suivant').addEventListener('click', () => {
        lire();
        if (i === 0 && !nomValide()) return;
        if (form.querySelector('#f-age') && !ageValide()) return;
        if (form.querySelector('#f-poids') && !poidsValide()) return;
        i += 1; afficherEtape(); window.scrollTo(0, 0);
      });
      form.querySelector('#precedent').addEventListener('click', () => { lire(); i -= 1; afficherEtape(); window.scrollTo(0, 0); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        // Touche Entrée du clavier pendant la création : passer à l'étape suivante, jamais enregistrer
        // un profil à moitié rempli (âge, allergies jamais demandés). Relecture du 29/12.
        if (!existant && i < etapesPour(rep.species).length - 1) { form.querySelector('#suivant').click(); return; }
        lire();
        if (!nomValide() || !ageValide() || !poidsValide()) return;
        const E = P.especes[rep.species];
        const autorisees = new Set(['name', 'species', 'race', 'id', 'sante', 'allergies', 'sensibilites', ...E.identite, ...E.gabarit, ...E.vie].map((k) => ({ age: 'ageMonths', poids: 'weightKg' }[k] || k)));
        const profil = Object.fromEntries(Object.entries(rep).filter(([k]) => autorisees.has(k)));
        profil.sante = (rep.sante || []).filter((k) => E.sante.includes(k));
        profil.allergies = E.allergies ? (rep.allergies || []) : [];
        profil.sensibilites = (rep.sensibilites || []).filter((k) => E.sensibilites.includes(k));
        if (profil.sexe === 'male') delete profil.gestation;
        profil.neutered = profil.sterilise === 'true' ? true : profil.sterilise === 'false' ? false : null;
        enregistrerProfil(profil);
        confirmer(`Profil de ${profil.name} enregistré`);
        aller(depuisIntro ? (prendreDestination() || '#/scan') : '#/animaux');
      });
      racine.querySelector('#supprimer')?.addEventListener('click', () => {
        demanderConfirmation(`Supprimer le profil de ${rep.name} ?`, { detail: 'Ses informations seront effacées de l’appli.' }).then((ok) => { if (ok) { supprimerProfil(rep.id); aller('#/animaux'); } });
      });
      afficherEtape();
    },
  };
}
