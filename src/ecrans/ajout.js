// « Ajouter ce produit » : 3 photos guidées, accord des licences, envoi pour lecture et validation.
import { esc, icones } from '../ui.js';
import { illustrationAccueil } from '../animaux-illus.js';
import { barrePage } from './pages.js';
import { estDemo } from '../app/compte-api.js';
import { etatEnvoi, compresser, envoyerContribution } from '../app/contribution-api.js';

const ETAPES = [
  { id: 'face', titre: 'Face avant', conseil: 'Le produit en entier, nom et marque bien lisibles.' },
  { id: 'composition', titre: 'Composition', conseil: 'La liste des ingrédients et les constituants analytiques (protéines, matières grasses…), bien à plat, sans reflet.' },
  { id: 'codebarre', titre: 'Code-barres', conseil: 'Le code-barres et ses chiffres, ou à défaut l\'emballage au dos.' },
];

export function pageAjout(code) {
  const photos = {};
  return {
    titre: 'Ajouter ce produit',
    onglet: 'cache',
    html: `${barrePage('Ajouter ce produit')}
    <main class="contenu" id="ajout-zone">
      <section class="carte">
        <h2>Merci de compléter la base&nbsp;!</h2>
        <p class="sous">Code-barres ${esc(code)}. Prenez 3 photos : les informations de l'étiquette seront lues, vérifiées par l'équipe GREENPATTES, puis la fiche sera publiée pour tous. Vous serez prévenu par e-mail.</p>
        <ul class="conseils-photo">
          <li>${icones.ok}<span>Bonne lumière, sans flash ni reflet</span></li>
          <li>${icones.ok}<span>Texte net et en entier dans l'image</span></li>
          <li>${icones.ok}<span>Ne photographiez que le produit (ni personne, ni lieu)</span></li>
        </ul>
      </section>
      <div id="ajout-ferme"></div>
      <form class="carte formulaire" id="form-ajout" novalidate>
        ${ETAPES.map((e, i) => `<div class="photo-etape" data-etape="${e.id}">
          <span class="photo-num" aria-hidden="true">${i + 1}</span>
          <div class="photo-texte"><strong>${e.titre}</strong><small>${e.conseil}</small></div>
          <label class="photo-bouton"><input type="file" accept="image/*" capture="environment" data-photo="${e.id}"><span>${icones.plus}Photo</span></label>
          <img class="photo-apercu" alt="Photo ${e.titre}" hidden>
        </div>`).join('')}
        <label class="coche"><input type="checkbox" id="a-accord"><span>J'accepte que mes photos soient publiées sous licence CC-BY-SA et les informations du produit sous licence ODbL, comme sur Open Pet Food Facts. Les photos refusées ou non retenues sont supprimées.</span></label>
        <p class="erreur-form" id="erreur" role="alert" hidden></p>
        <button class="bouton-principal bloc" type="submit" id="a-envoyer">Envoyer le produit</button>
        ${estDemo() ? '<p class="sous centre petit">Version de démonstration : votre compte est enregistré sur ce téléphone.</p>' : ''}
      </form>
    </main>`,
    monter(racine) {
      const $ = (x) => racine.querySelector(x);
      const erreur = (t) => { const z = $('#erreur'); z.textContent = t; z.hidden = !t; };
      etatEnvoi().then((etat) => {
        if (etat === 'ouvert' || !$('#ajout-ferme')?.isConnected) return;
        if (etat === 'reseau') {
          // Panne ou hors ligne : on peut quand même préparer les photos et réessayer l'envoi
          $('#ajout-ferme').innerHTML = `<p class="bandeau-demo" role="note">${icones.info}<span>Le service d'envoi ne répond pas pour le moment. Préparez vos photos : vous pourrez réessayer l'envoi dans un instant.</span></p>`;
          return;
        }
        $('#ajout-ferme').innerHTML = `<p class="bandeau-demo" role="note">${icones.info}<span>L'envoi de photos ouvre très bientôt. En attendant, vous pouvez ajouter le produit sur <a href="https://world.openpetfoodfacts.org/cgi/product.pl?code=${esc(code)}" target="_blank" rel="noopener">Open Pet Food Facts</a>.</span></p>`;
        racine.querySelectorAll('[data-photo], #a-accord').forEach((x) => { x.disabled = true; });
        $('#form-ajout').classList.add('ferme');
        $('#a-envoyer').disabled = true;
        $('#a-envoyer').textContent = 'Bientôt disponible';
      });
      racine.querySelectorAll('[data-photo]').forEach((champ) => champ.addEventListener('change', async () => {
        const f = champ.files?.[0];
        if (!f) return;
        const bloc = champ.closest('.photo-etape');
        try {
          photos[champ.dataset.photo] = await compresser(f);
          const img = bloc.querySelector('.photo-apercu');
          img.src = photos[champ.dataset.photo];
          img.hidden = false;
          bloc.classList.add('faite');
          bloc.querySelector('.photo-bouton span').innerHTML = `${icones.replay}Reprendre`;
          erreur('');
        } catch (e) { erreur(e.message); }
      }));
      $('#form-ajout').addEventListener('submit', async (e) => {
        e.preventDefault();
        const manque = ETAPES.find((x) => !photos[x.id]);
        if (manque) return erreur(`Il manque la photo « ${manque.titre} ».`);
        if (!$('#a-accord').checked) { erreur('Cochez la case d\'accord pour envoyer vos photos.'); return $('#a-accord').focus(); }
        const b = $('#a-envoyer');
        b.disabled = true; b.textContent = 'Envoi…';
        try {
          await envoyerContribution(code, photos);
          $('#ajout-zone').innerHTML = `<section class="carte vide-scans">${illustrationAccueil()}
            <p><strong>Merci, produit envoyé&nbsp;!</strong></p>
            <p class="sous">L'équipe GREENPATTES vérifie les informations avant de publier la fiche. Vous recevrez un e-mail dès qu'elle sera en ligne.</p>
            <a class="bouton-principal bloc" href="#/scan">Scanner un autre produit</a>
            <a class="lien-secondaire" href="#/compte">Voir mes contributions</a></section>`;
        } catch (err) {
          b.disabled = false; b.textContent = 'Envoyer le produit';
          erreur(err.message);
        }
      });
    },
  };
}
