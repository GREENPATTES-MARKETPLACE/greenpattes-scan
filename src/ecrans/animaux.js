import rules from '../scoring/rules.js';
import { esc, icones, avatar } from '../ui.js';
import { illusEspece, illustrationAccueil } from '../animaux-illus.js';
import { profils, profilParId, enregistrerProfil, supprimerProfil, ageTexte, MAX_PROFILS_GRATUIT } from '../app/etat.js';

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
    p.gestation ? 'gestante ou allaitante' : '',
  ].filter(Boolean);
  return items.length ? `<small class="allergies-ligne">${esc(items.join(' · '))}</small>` : '';
}

export function listeAnimaux({ limite = false } = {}) {
  const liste = profils();
  const plein = liste.length >= MAX_PROFILS_GRATUIT;
  return {
    titre: 'Mes animaux',
    onglet: 'animaux',
    barreHaut: true,
    html: `<h1 class="titre-page">Mes animaux</h1>
    <main class="contenu">
      ${liste.length ? `<ul class="carte liste-animaux">${liste.map((p) => `
        <li><a class="ligne-animal" href="#/animaux/${esc(p.id)}">
          ${avatar(p, 52)}
          <span class="animal-texte"><strong>${esc(p.name)}</strong><small>${esc([rules.species[p.species]?.label, ageTexte(p.ageMonths), p.weightKg ? `${String(p.weightKg).replace('.', ',')} kg` : '', p.neutered === true ? 'stérilisé' : p.neutered === false ? 'non stérilisé' : ''].filter(Boolean).join(' · '))}</small>${resumeSante(p)}</span>
          <span class="chevron">${icones.chevron}</span>
        </a></li>`).join('')}</ul>`
        : `<div class="carte vide-scans">
            ${illustrationAccueil()}
            <p><strong>Aucun animal enregistré</strong></p>
            <p class="sous">Ajoutez votre animal : chaque fiche signalera ce qui ne lui convient pas (espèce, âge, allergies).</p>
          </div>`}
      ${plein
        ? `<a class="carte offre-premium" href="#/premium">${limite ? '<strong>Un animal en version gratuite</strong>' : '<strong>Plusieurs animaux ?</strong>'}<span>Ajoutez tous vos compagnons avec GREENPATTES Scan Premium.</span><em>Découvrir Premium ${icones.chevron}</em></a>`
        : '<a class="bouton-principal bloc" href="#/animaux/nouveau">Ajouter un animal</a>'}
      <p class="note-locale">Ces informations restent sur votre téléphone. Aucun compte n'est nécessaire.</p>
    </main>`,
  };
}

const sansArticle = (t) => t.replace(/^(du |de la |de l'|de l’)/, '');
const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);

function choix(nom, valeurs, actuelle, type = 'radio') {
  return Object.entries(valeurs).map(([v, libelle]) => {
    const coche = type === 'radio' ? String(actuelle) === v : (actuelle || []).includes(v);
    return `<label class="case"><input type="${type}" name="${nom}" value="${v}"${coche ? ' checked' : ''}><span>${esc(libelle)}</span></label>`;
  }).join('');
}

const ETAPES = ['Qui est-ce ?', 'Âge et silhouette', 'Mode de vie', 'Santé et sensibilités'];

export function formulaireAnimal(id, params = new URLSearchParams()) {
  const depuisIntro = params.get('intro') === '1';
  const existant = id ? profilParId(id) : null;
  if (id && !existant) return listeAnimaux();
  if (!existant && profils().length >= MAX_PROFILS_GRATUIT) return listeAnimaux({ limite: true });
  const P = rules.profil;
  const p = existant || { name: '', species: 'chien', ageMonths: null, weightKg: null, neutered: undefined, allergies: [], sante: [], sensibilites: [] };
  const enAns = Number.isFinite(p.ageMonths) && p.ageMonths >= 12 && p.ageMonths % 12 === 0;
  const ageValeur = Number.isFinite(p.ageMonths) ? (enAns ? p.ageMonths / 12 : p.ageMonths) : '';
  const tuiles = Object.entries(rules.species).map(([k, sp]) => `<label class="tuile-espece"><input type="radio" name="species" value="${k}"${k === p.species ? ' checked' : ''}><span>${illusEspece(k, 52)}${sp.label}</span></label>`).join('');
  const allergies = Object.fromEntries(Object.entries(rules.allergens).map(([k, a]) => [k, maj(sansArticle(a.label))]));
  const ouiNon = { true: 'Oui', false: 'Non' };
  return {
    titre: existant ? existant.name : 'Ajouter un animal',
    onglet: 'animaux',
    html: `${barre(existant ? `Profil de ${esc(existant.name)}` : 'Ajouter un animal', '#/animaux')}
    <main class="contenu">
      <div class="etapes-progression" aria-hidden="true">${ETAPES.map((_, i) => `<span data-pas="${i}"${i === 0 ? ' class="actif"' : ''}></span>`).join('')}</div>
      <form class="carte formulaire assistant" id="form-animal" novalidate>
        <p class="etape-compteur" id="etape-compteur">Étape 1 sur ${ETAPES.length}</p>

        <section class="etape-form" data-etape="0">
          <h2>Qui est-ce&nbsp;?</h2>
          <div class="champ">
            <label for="f-nom">Nom</label>
            <input id="f-nom" name="name" value="${esc(p.name)}" autocomplete="off" maxlength="30" required aria-describedby="e-nom">
            <p class="erreur" id="e-nom" role="alert"></p>
          </div>
          <fieldset class="champ"><legend>Espèce</legend><div class="tuiles-especes">${tuiles}</div></fieldset>
          <fieldset class="champ"><legend>Sexe <span class="facultatif">facultatif</span></legend><div class="cases">${choix('sexe', P.sexes, p.sexe)}</div></fieldset>
          <div class="champ">
            <label for="f-race">Race <span class="facultatif">facultatif</span></label>
            <input id="f-race" name="race" value="${esc(p.race || '')}" autocomplete="off" maxlength="40" placeholder="Ex. Maine coon, bélier nain…">
          </div>
        </section>

        <section class="etape-form" data-etape="1" hidden>
          <h2>Âge et silhouette</h2>
          <div class="champ-ligne">
            <div class="champ">
              <label for="f-age">Âge</label>
              <div class="age">
                <input id="f-age" name="age" inputmode="decimal" value="${ageValeur}" placeholder="—">
                <select name="ageUnite" aria-label="Unité de l'âge"><option value="ans"${enAns || !Number.isFinite(p.ageMonths) ? ' selected' : ''}>ans</option><option value="mois"${Number.isFinite(p.ageMonths) && !enAns ? ' selected' : ''}>mois</option></select>
              </div>
            </div>
            <div class="champ">
              <label for="f-poids">Poids <span class="facultatif">kg</span></label>
              <input id="f-poids" name="weight" inputmode="decimal" value="${p.weightKg ? String(p.weightKg).replace('.', ',') : ''}" placeholder="—">
            </div>
          </div>
          <fieldset class="champ"><legend>Silhouette</legend><div class="cases">${choix('silhouette', P.silhouettes, p.silhouette)}</div></fieldset>
          <fieldset class="champ"><legend>Stérilisé</legend><div class="cases">${choix('neutered', ouiNon, p.neutered)}</div></fieldset>
        </section>

        <section class="etape-form" data-etape="2" hidden>
          <h2>Mode de vie</h2>
          <fieldset class="champ"><legend>Où vit-il&nbsp;?</legend><div class="cases">${choix('habitat', P.habitats, p.habitat)}</div></fieldset>
          <fieldset class="champ"><legend>Activité</legend><div class="cases">${choix('activite', P.activites, p.activite)}</div></fieldset>
          <fieldset class="champ"><legend>Mâchonne beaucoup ses jouets</legend><div class="cases">${choix('machonneur', ouiNon, p.machonneur)}</div></fieldset>
          <fieldset class="champ" id="champ-gestation"><legend>Gestante ou allaitante</legend><div class="cases">${choix('gestation', ouiNon, p.gestation)}</div></fieldset>
        </section>

        <section class="etape-form" data-etape="3" hidden>
          <h2>Santé et sensibilités</h2>
          <fieldset class="champ"><legend>Points de santé à surveiller</legend><div class="cases">${choix('sante', P.sante, p.sante, 'checkbox')}</div></fieldset>
          <fieldset class="champ"><legend>Allergies ou intolérances alimentaires</legend><div class="cases">${choix('allergies', allergies, p.allergies, 'checkbox')}</div></fieldset>
          <fieldset class="champ"><legend>Tolère mal, dans les soins et litières</legend><div class="cases">${choix('sensibilites', P.sensibilites, p.sensibilites, 'checkbox')}</div></fieldset>
          <p class="note-sante">${icones.info}<span>Ces réponses servent uniquement aux alertes sur les fiches. Elles restent sur votre téléphone et ne remplacent pas l'avis de votre vétérinaire.</span></p>
        </section>

        <div class="assistant-boutons">
          <button class="bouton-texte" type="button" id="precedent" hidden>Retour</button>
          <button class="bouton-principal" type="button" id="suivant">Suivant</button>
          <button class="bouton-principal" type="submit" id="enregistrer" hidden>Enregistrer</button>
        </div>
        ${existant ? '<button class="bouton-texte danger" type="button" id="supprimer">Supprimer ce profil</button>' : ''}
      </form>
    </main>`,
    monter(racine, aller) {
      const form = racine.querySelector('#form-animal');
      const nom = form.querySelector('#f-nom');
      const etapes = [...form.querySelectorAll('.etape-form')];
      const pas = [...racine.querySelectorAll('.etapes-progression span')];
      const precedent = form.querySelector('#precedent');
      const suivant = form.querySelector('#suivant');
      const enregistrer = form.querySelector('#enregistrer');
      let i = 0;
      const majGestation = () => {
        const d = new FormData(form);
        form.querySelector('#champ-gestation').hidden = d.get('sexe') === 'male' || !P.especesGestation.includes(d.get('species'));
      };
      const montrer = (n) => {
        i = n;
        etapes.forEach((e, k) => { e.hidden = k !== i; });
        pas.forEach((s, k) => s.classList.toggle('actif', k <= i));
        precedent.hidden = i === 0;
        suivant.hidden = i === etapes.length - 1 && !existant;
        enregistrer.hidden = i < etapes.length - 1 && !existant;
        if (existant) suivant.hidden = i === etapes.length - 1;
        form.querySelector('#etape-compteur').textContent = `Étape ${i + 1} sur ${etapes.length}`;
        majGestation();
        window.scrollTo(0, 0);
      };
      const nomValide = () => {
        if (nom.value.trim()) return true;
        racine.querySelector('#e-nom').textContent = 'Indiquez le nom de votre animal.';
        nom.setAttribute('aria-invalid', 'true');
        montrer(0);
        nom.focus();
        return false;
      };
      nom.addEventListener('input', () => { racine.querySelector('#e-nom').textContent = ''; nom.removeAttribute('aria-invalid'); });
      form.addEventListener('change', majGestation);
      suivant.addEventListener('click', () => { if (i === 0 && !nomValide()) return; montrer(i + 1); });
      precedent.addEventListener('click', () => montrer(i - 1));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!nomValide()) return;
        const d = new FormData(form);
        const age = parseFloat(String(d.get('age') || '').replace(',', '.').replace(/[^\d.]/g, ''));
        const poids = parseFloat(String(d.get('weight') || '').replace(',', '.'));
        const bool = (v) => (v === 'true' ? true : v === 'false' ? false : null);
        const peutGestation = d.get('sexe') !== 'male' && P.especesGestation.includes(d.get('species'));
        enregistrerProfil({
          ...p,
          name: nom.value.trim(),
          species: d.get('species'),
          sexe: d.get('sexe') || null,
          race: String(d.get('race') || '').trim() || null,
          ageMonths: Number.isFinite(age) && age > 0 ? Math.round(d.get('ageUnite') === 'ans' ? age * 12 : age) : null,
          weightKg: Number.isFinite(poids) && poids > 0 ? Math.round(poids * 100) / 100 : null,
          silhouette: d.get('silhouette') || null,
          neutered: bool(d.get('neutered')),
          habitat: d.get('habitat') || null,
          activite: d.get('activite') || null,
          machonneur: bool(d.get('machonneur')),
          gestation: peutGestation ? bool(d.get('gestation')) : null,
          sante: d.getAll('sante'),
          allergies: d.getAll('allergies'),
          sensibilites: d.getAll('sensibilites'),
        });
        aller(depuisIntro ? '#/scan' : '#/animaux');
      });
      racine.querySelector('#supprimer')?.addEventListener('click', () => {
        if (window.confirm(`Supprimer le profil de ${p.name} ?`)) { supprimerProfil(p.id); aller('#/animaux'); }
      });
      montrer(0);
    },
  };
}
