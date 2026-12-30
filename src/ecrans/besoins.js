// « Selon ses besoins » : produits dont l'étiquette annonce un usage correspondant aux besoins déclarés
// dans le profil, triés uniquement par score. Aucun conseil médical, renvoi au vétérinaire.
import rules, { sources } from '../scoring/rules.js';
import { esc, icones, avatar, mentionHtml } from '../ui.js';
import { besoinsDuProfil, champsBesoinsAPreciser } from '../scoring/engine.js';
import { produitsPourBesoin } from '../data/recherche.js';
import { profilParId, profilActif } from '../app/etat.js';
import { barrePage } from './pages.js';
import { ligneProduit } from './favoris.js';
import { sourcesHtml } from './recherche.js';

const fill = (t, v) => String(t).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

/** Phrase de la carte « Aucun besoin particulier déclaré » : ne demande que les réponses encore vides. */
export function phraseSansBesoin(profil) {
  const B = rules.besoins;
  const { suivis, champs } = champsBesoinsAPreciser(profil);
  if (!suivis) return fill(B.aucunSuivi, { name: profil.name });
  if (!champs.length) return fill(B.rienAPreciser, { name: profil.name });
  const libelles = champs.map((k) => B.champs[k]);
  const liste = libelles.length > 1 ? `${libelles.slice(0, -1).join(', ')} ou ${libelles.at(-1)}` : libelles[0];
  return fill(B.aPreciser, { name: profil.name, champs: liste });
}

export function pageBesoins(id, params) {
  const profil = (id && profilParId(id)) || profilActif();
  const B = rules.besoins;
  const mentions = `<p class="pied">${mentionHtml(fill(rules.mentions.methode, { version: rules.version }))}<br><span id="besoin-sources">${esc(rules.mentions.odbl)}</span></p>`;
  if (!profil) {
    return {
      titre: 'Selon ses besoins', onglet: 'animaux',
      html: `${barrePage('Selon ses besoins')}<div class="contenu">
        <div class="carte vide-scans"><p><strong>Aucun animal enregistré</strong></p><p class="sous">Présentez votre animal pour voir les produits qui annoncent un usage adapté à ses besoins.</p>
        <a class="bouton-principal bloc" href="#/animaux/nouveau">Ajouter un animal</a></div></div>`,
    };
  }
  const ids = besoinsDuProfil(profil);
  const choisi = ids.includes(params.get('b')) ? params.get('b') : ids[0];
  const b = B.liste[choisi];
  const puces = ids.map((k) => `<a class="puce-cat sans-illus${k === choisi ? ' active' : ''}" href="#/besoins/${esc(profil.id)}?b=${k}"${k === choisi ? ' aria-current="true"' : ''}><span>${esc(profil.sexe === 'femelle' && B.liste[k].labelFemelle ? B.liste[k].labelFemelle : B.liste[k].label)}</span></a>`).join('');
  const sourceVet = sources[B.sourceVeterinaire];
  const entete = `<section class="carte besoins-entete">
      <div class="besoins-animal">${avatar(profil, 44)}<p>${esc(fill(B.intro, { name: profil.name }))}</p></div>
      <p class="note-sante">${icones.info}<span>${esc(B.avertissement)}</span></p>
    </section>`;
  return {
    titre: `Besoins de ${profil.name}`,
    onglet: 'animaux',
    html: `${barrePage(`Besoins de ${esc(profil.name)}`)}
    ${ids.length ? `<div class="defile-puces" role="navigation" aria-label="Besoins déclarés">${puces}</div>` : ''}
    <div class="contenu">
      ${entete}
      ${ids.length ? `
        <h2 class="titre-section">Usage annoncé : ${esc(b.usage)}</h2>
        ${b.veterinaire ? `<p class="carte encart-veto">${icones.alerte}<span>${esc(B.veterinaire)} <small>Source : <a href="${esc(sourceVet.url)}" target="_blank" rel="noopener">${esc(sourceVet.court)}</a></small></span></p>` : ''}
        <div id="besoin-liste" aria-live="polite"><section class="carte chargement"><div class="squelette"></div><div class="squelette court"></div><div class="squelette"></div></section></div>
        <p class="sous petit">${esc(fill(B.ecartes, { name: profil.name }))} <a href="#/classement-explique">Comment nous classons</a></p>`
      : `<div class="carte vide-scans">
          <p><strong>Aucun besoin particulier déclaré</strong></p>
          <p class="sous">${esc(phraseSansBesoin(profil))}</p>
          <a class="bouton-principal bloc" href="#/animaux/${esc(profil.id)}">${champsBesoinsAPreciser(profil).champs.length ? 'Compléter le profil' : 'Modifier le profil'}</a>
        </div>`}
      ${mentions}
    </div>`,
    async monter(racine) {
      const zone = racine.querySelector('#besoin-liste');
      if (!zone) return;
      racine.querySelector('.puce-cat.active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      try {
        const liste = await produitsPourBesoin(profil, choisi);
        if (liste.length) racine.querySelector('#besoin-sources').innerHTML = sourcesHtml(liste);
        const notes = liste.filter((p) => Number.isFinite(p.score));
        const autres = liste.filter((p) => !Number.isFinite(p.score)).slice(0, 10);
        zone.innerHTML = liste.length
          ? `${notes.length ? `<ol class="carte liste-histo">${notes.map(ligneProduit).join('')}</ol>` : `<div class="carte vide-scans"><p><strong>Aucun produit noté pour l'instant</strong></p><p class="sous">Les produits trouvés pour cet usage n'ont pas encore assez d'informations pour être notés. Scannez ceux que vous utilisez : vous pourrez compléter leur fiche.</p></div>`}
             ${autres.length ? `<h3 class="titre-section petit">Sans note</h3><ul class="carte liste-histo">${autres.map(ligneProduit).join('')}</ul>` : ''}`
          : `<div class="carte vide-scans"><p><strong>Aucun produit trouvé pour l'instant</strong></p><p class="sous">${liste.ecartes ? `${liste.ecartes > 1 ? `${liste.ecartes} produits annoncent` : 'Un produit annonce'} cet usage, mais avec au moins un point à vérifier pour ${esc(profil.name)} : nous ne ${liste.ecartes > 1 ? 'les' : 'le'} proposons pas.` : `Aucun produit pour ${esc(rules.species[profil.species]?.label.toLowerCase())} n'annonce cet usage parmi ceux que nous connaissons.`} Scannez les produits que vous utilisez : chaque fiche signale ce qui ne convient pas à ${esc(profil.name)}.</p></div>`;
      } catch {
        zone.innerHTML = '<div class="carte vide-scans"><p><strong>Connexion impossible</strong></p><p class="sous">Vérifiez votre connexion internet puis réessayez.</p></div>';
      }
    },
  };
}
