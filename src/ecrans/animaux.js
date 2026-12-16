import rules from '../scoring/rules.js';
import { esc, icones, avatar } from '../ui.js';
import { profils, profilParId, enregistrerProfil, supprimerProfil, ageTexte, MAX_PROFILS_GRATUIT } from '../app/etat.js';

const barre = (titre, retour) => `<div class="barre">
  ${retour ? `<a class="bouton-rond clair" href="${retour}" aria-label="Retour">${icones.retour}</a>` : '<span class="bouton-rond-vide"></span>'}
  <h1 class="barre-titre">${titre}</h1>
  <span class="bouton-rond-vide"></span>
</div>`;

export function listeAnimaux({ limite = false } = {}) {
  const liste = profils();
  const plein = liste.length >= MAX_PROFILS_GRATUIT;
  return {
    titre: 'Mes animaux',
    onglet: 'animaux',
    html: `${barre('Mes animaux')}
    <main class="contenu">
      ${liste.length ? `<ul class="carte liste-animaux">${liste.map((p) => `
        <li><a class="ligne-animal" href="#/animaux/${esc(p.id)}">
          ${avatar(p.name, 48)}
          <span class="animal-texte"><strong>${esc(p.name)}</strong><small>${esc([rules.species[p.species]?.label, ageTexte(p.ageMonths), p.weightKg ? `${String(p.weightKg).replace('.', ',')} kg` : ''].filter(Boolean).join(' · '))}</small></span>
          <span class="chevron">${icones.chevron}</span>
        </a></li>`).join('')}</ul>`
        : `<div class="carte vide-scans">
            <p><strong>Aucun animal enregistré</strong></p>
            <p class="sous">Ajoutez votre animal : chaque fiche signalera ce qui ne lui convient pas (espèce, âge, allergies).</p>
          </div>`}
      ${plein
        ? `<div class="carte note-premium">${limite ? '<p><strong>Un seul animal pour le moment</strong></p>' : ''}<p><span class="badge-bientot">Bientôt</span>Plusieurs animaux avec GREENPATTES Scan Premium.</p></div>`
        : '<a class="bouton-principal bloc" href="#/animaux/nouveau">Ajouter un animal</a>'}
      <p class="note-locale">Ces informations restent sur votre téléphone. Aucun compte n'est nécessaire.</p>
    </main>`,
  };
}

export function formulaireAnimal(id) {
  const existant = id ? profilParId(id) : null;
  if (id && !existant) return listeAnimaux();
  if (!existant && profils().length >= MAX_PROFILS_GRATUIT) return listeAnimaux({ limite: true });
  const p = existant || { name: '', species: 'chien', ageMonths: null, weightKg: null, neutered: undefined, allergies: [] };
  const enAns = Number.isFinite(p.ageMonths) && p.ageMonths >= 12 && p.ageMonths % 12 === 0;
  const ageValeur = Number.isFinite(p.ageMonths) ? (enAns ? p.ageMonths / 12 : p.ageMonths) : '';
  const options = Object.entries(rules.species).map(([k, sp]) => `<option value="${k}"${k === p.species ? ' selected' : ''}>${sp.label}</option>`).join('');
  const allergies = Object.entries(rules.allergens).map(([k, a]) => {
    const libelle = a.label.replace(/^(du |de la |de l'|de l’)/, '');
    return `<label class="case"><input type="checkbox" name="allergies" value="${k}"${p.allergies?.includes(k) ? ' checked' : ''}><span>${esc(libelle.charAt(0).toUpperCase() + libelle.slice(1))}</span></label>`;
  }).join('');
  const radio = (val, txt) => `<label class="segment"><input type="radio" name="neutered" value="${val}"${String(p.neutered) === val ? ' checked' : ''}><span>${txt}</span></label>`;
  return {
    titre: existant ? existant.name : 'Ajouter un animal',
    onglet: 'animaux',
    html: `${barre(existant ? 'Modifier' : 'Ajouter un animal', '#/animaux')}
    <main class="contenu">
      <form class="carte formulaire" id="form-animal" novalidate>
        <div class="champ">
          <label for="f-nom">Nom</label>
          <input id="f-nom" name="name" value="${esc(p.name)}" autocomplete="off" maxlength="30" required aria-describedby="e-nom">
          <p class="erreur" id="e-nom" role="alert"></p>
        </div>
        <div class="champ">
          <label for="f-espece">Espèce</label>
          <select id="f-espece" name="species">${options}</select>
        </div>
        <div class="champ-ligne">
          <div class="champ">
            <label for="f-age">Âge</label>
            <div class="age">
              <input id="f-age" name="age" inputmode="decimal" value="${ageValeur}" placeholder="—" aria-label="Âge">
              <select name="ageUnite" aria-label="Unité de l'âge"><option value="ans"${enAns || !Number.isFinite(p.ageMonths) ? ' selected' : ''}>ans</option><option value="mois"${Number.isFinite(p.ageMonths) && !enAns ? ' selected' : ''}>mois</option></select>
            </div>
          </div>
          <div class="champ">
            <label for="f-poids">Poids <span class="facultatif">kg</span></label>
            <input id="f-poids" name="weight" inputmode="decimal" value="${p.weightKg ? String(p.weightKg).replace('.', ',') : ''}" placeholder="—">
          </div>
        </div>
        <fieldset class="champ">
          <legend>Stérilisé</legend>
          <div class="segments">${radio('true', 'Oui')}${radio('false', 'Non')}${radio('null', 'Je ne sais pas')}</div>
        </fieldset>
        <fieldset class="champ">
          <legend>Allergies ou intolérances</legend>
          <div class="cases">${allergies}</div>
        </fieldset>
        <button class="bouton-principal bloc" type="submit">Enregistrer</button>
        ${existant ? '<button class="bouton-texte danger" type="button" id="supprimer">Supprimer ce profil</button>' : ''}
      </form>
    </main>`,
    monter(racine, aller) {
      const form = racine.querySelector('#form-animal');
      const nom = form.querySelector('#f-nom');
      nom.addEventListener('input', () => { racine.querySelector('#e-nom').textContent = ''; nom.removeAttribute('aria-invalid'); });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const d = new FormData(form);
        const name = String(d.get('name') || '').trim();
        if (!name) {
          racine.querySelector('#e-nom').textContent = 'Indiquez le nom de votre animal.';
          nom.setAttribute('aria-invalid', 'true');
          nom.focus();
          return;
        }
        const age = parseFloat(String(d.get('age') || '').replace(',', '.').replace(/[^\d.]/g, ''));
        const poids = parseFloat(String(d.get('weight') || '').replace(',', '.'));
        const neutered = d.get('neutered');
        enregistrerProfil({
          ...p,
          name,
          species: d.get('species'),
          ageMonths: Number.isFinite(age) && age > 0 ? Math.round(d.get('ageUnite') === 'ans' ? age * 12 : age) : null,
          weightKg: Number.isFinite(poids) && poids > 0 ? Math.round(poids * 100) / 100 : null,
          neutered: neutered === 'true' ? true : neutered === 'false' ? false : null,
          allergies: d.getAll('allergies'),
        });
        aller('#/animaux');
      });
      racine.querySelector('#supprimer')?.addEventListener('click', () => {
        if (window.confirm(`Supprimer le profil de ${p.name} ?`)) { supprimerProfil(p.id); aller('#/animaux'); }
      });
    },
  };
}
