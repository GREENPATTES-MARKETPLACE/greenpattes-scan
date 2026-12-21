import rules, { sources } from '../scoring/rules.js';
import { esc, icones } from '../ui.js';
import { fill, insecables } from '../util.js';
import { illusEspece } from '../animaux-illus.js';
import { PRIX } from '../app/premium-api.js';

export const barrePage = (titre) => `<div class="barre">
  <a class="bouton-rond clair" href="#/" aria-label="Retour" onclick="event.preventDefault();window.retourAppli()">${icones.retour}</a>
  <h1 class="barre-titre">${titre}</h1>
  <span class="bouton-rond-vide"></span>
</div>`;

const page = (titre, corps, onglet = null) => ({ titre, onglet, html: `${barrePage(titre)}<div class="contenu page-texte">${corps}</div>` });

const CONTACT = 'contact@greenpattes.com';

function niveauxHtml() {
  return `<ul class="niveaux">${rules.levels.map((l) => {
    const suivants = rules.levels.filter((x) => x.min > l.min).map((x) => x.min);
    const haut = suivants.length ? Math.min(...suivants) - 1 : 100;
    return `<li><span class="pastille" style="background:${l.tint};--point:${l.color}">${l.label}</span><span>de ${l.min} à ${haut} sur 100</span></li>`;
  }).join('')}</ul>`;
}

export function pageMethode() {
  const liste = Object.values(sources).filter((s) => s.url).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('');
  const points = (k) => `<ul class="crit-liste">${rules.families[k].criteria.map((c) => `<li><span class="crit-nom">${esc(c.label)}</span><span class="crit-barre" aria-hidden="true"><i style="width:${c.max}%"></i></span><span class="crit-max">${c.max}&nbsp;pts</span></li>`).join('')}</ul>`;
  const qui = rules.organismes.map(([nom, t]) => `<li><strong>${esc(nom)}</strong> : ${esc(t)}</li>`).join('');
  return page('Méthode de notation', `
    <section class="carte">
      <h2>Une note sur 100, la même règle pour tous</h2>
      ${niveauxHtml()}
      <p>Nous lisons l'étiquette, puis nous la comparons à des sources sérieuses : lois européennes, agences officielles, vétérinaires, études scientifiques. Chaque règle qui enlève des points cite sa source. Les produits vendus sur GREENPATTES suivent exactement les mêmes règles.</p>
      <p>Quand nous ne sommes pas sûrs, nous le disons, ou nous ne donnons pas de note.</p>
      <p class="sous petit">Version ${esc(rules.version)} du ${new Date(rules.date).toLocaleDateString('fr-FR')}. Cette méthode peut encore évoluer. Elle ne remplace pas l'avis d'un vétérinaire.</p>
    </section>
    <section class="carte">
      <h2>Les aliments</h2>
      <p>Nous analysons toute la recette.</p>
      ${points('alimentation')}
      <ul class="regles">
        <li><strong>La recette</strong> : quel est le premier ingrédient ? Les noms sont-ils clairs ? « Poulet » est clair. « Viandes et sous-produits animaux » est permis, mais flou. Les premiers ingrédients comptent plus, car ce sont les plus présents. Si presque tout est flou, la note ne dépasse pas ${rules.composition.plafondImprecis.max}.</li>
        <li><strong>Les protéines et les graisses</strong> : nous les comparons aux repères publiés pour l'animal. Pour le chien et le chat, ce sont ceux de la FEDIAF, plus élevés pour les jeunes. Pour les poissons et les reptiles, nous n'avons pas trouvé de repère assez sûr : cela ne compte pas.</li>
        <li><strong>« Au-dessus du minimum » ne veut pas dire « mieux »</strong> : la note vérifie seulement qu'il y en a assez. Beaucoup de graisses, c'est beaucoup d'énergie, donc une ration plus petite. Aucun maximum officiel n'existe pour un animal adulte en bonne santé dans nos sources : cela ne change pas la note, mais la fiche le dit.</li>
        <li><strong>Les substances ajoutées</strong> : nous suivons les avis de l'agence européenne (EFSA) faits pour les animaux, pas pour les humains.</li>
        <li><strong>Si la fiche ne dit rien des substances ajoutées</strong>, la note ne dépasse pas ${rules.additives.plafondInconnu}, sauf pour un produit fait d'un seul ingrédient.</li>
        <li><strong>Le sel, les fibres et les glucides</strong> sont affichés, mais n'enlèvent pas de points : nos sources ne fixent pas de limite pour un animal en bonne santé.</li>
      </ul>
      <h3>Les friandises</h3>
      ${points('friandises')}
    </section>
    <section class="carte">
      <h2>Les soins et l'hygiène</h2>
      <p>Nous analysons toute la composition, avec des sources de dermatologie vétérinaire et des listes de produits toxiques pour les animaux.</p>
      ${points('soins')}
      <p>Certaines substances sont surtout étudiées chez l'humain : dans ce cas, nous l'écrivons. Si trop peu d'ingrédients peuvent être évalués, ou si l'étiquette ne détaille pas un mélange (« base lavante »…), il n'y a pas de note.</p>
    </section>
    <section class="carte">
      <h2>Les litières</h2>
      ${points('litieres')}
    </section>
    <section class="carte">
      <h2>Les accessoires et les jouets</h2>
      <p>Pas de note, mais une fiche qui explique chaque matière : naturelle, tirée du pétrole, recyclée… et ce qu'il faut en faire quand l'objet est usé. Nous signalons aussi les petites pièces.</p>
      <p>${esc(rules.texts.sansNotePlanete)}</p>
    </section>
    <section class="carte">
      <h2>L'origine et l'emballage</h2>
      <p>Nous affichons ce qui est déclaré : pays de fabrication, origine des ingrédients, emballage, labels officiels. Cela ne change pas la note, car cette information manque trop souvent pour comparer les produits équitablement.</p>
    </section>
    <section class="carte">
      <h2>L'analyse pour votre animal</h2>
      <p>Chaque fiche vérifie le produit pour l'animal que vous avez enregistré : son espèce, son âge, son poids, ses allergies, sa santé et ce qu'il doit éviter. Cette analyse ne change pas la note, qui reste la même pour tout le monde.</p>
    </section>
    <section class="carte">
      <h2>Les règles de sécurité</h2>
      <ol class="regles">
        <li>Une autre substance signalée comme toxique pour l'animal visé : la note ne dépasse pas ${rules.caps.toxic}. Si le produit est fait pour le chien et le chat, nous vérifions pour les deux.</li>
        <li>Une huile essentielle déconseillée au chat par le PDSA : la note ne dépasse pas ${rules.caps.doseInconnue}. Ce n'est pas ${rules.caps.toxic}, car le PDSA juge le risque faible en très petite quantité, et l'étiquette donne rarement la dose.</li>
        <li>Une substance refusée en Europe dans l'alimentation des animaux : la note ne dépasse pas ${rules.caps.banned}.</li>
        <li>Les médicaments et les antiparasitaires ne sont jamais notés.</li>
        <li>Il manque une information importante, un chiffre est impossible, ou l'étiquette est mal lue : pas de note.</li>
        <li>Un aliment complémentaire comme une huile, une levure ou des plantes : pas de note, car nos repères sont faits pour les repas.</li>
        <li>Un kit de plusieurs produits différents : pas de note.</li>
      </ol>
    </section>
    <section class="carte">
      <h2>Ce que nous ne disons jamais</h2>
      <p>Nous expliquons à quoi sert un ingrédient. Nous n'affirmons jamais qu'un produit soigne, prévient ou soulage quoi que ce soit, et nous ne vérifions pas les promesses des marques. C'est la loi (règlement européen n° 767/2009) et c'est plus honnête.</p>
    </section>
    <section class="carte"><h2>Qui sont nos sources ?</h2><ul class="qui">${qui}</ul></section>
    <details class="carte sources"><summary>Toutes les sources (${Object.values(sources).filter((s) => s.url).length})</summary><ol>${liste}</ol></details>`);
}

export function pageClassement() {
  return page('Comment nous classons', `
    <section class="carte">
      <h2>Un seul critère : le score</h2>
      <p>Les classements et les alternatives sont triés uniquement par score, du plus élevé au plus bas. Aucune marque ne paie pour être mieux placée.</p>
      <p>Les produits vendus sur greenpattes.com sont notés et classés avec exactement les mêmes règles. Le lien « Disponible sur GREENPATTES » n'apparaît que sur la fiche du produit scanné, jamais sur les alternatives.</p>
      <p>Les rayons reprennent le menu de greenpattes.com. Les listes sont mises à jour chaque nuit. Un article vendu en plusieurs couleurs apparaît une seule fois. Les accessoires, certains aliments complémentaires et certains soins n'ont pas de note : il n'y a donc pas de classement, ils sont rangés par ordre alphabétique.</p>
      <p>Aliments, friandises et litières : nous comparons ceux d'Open Pet Food Facts et d'Open Products Facts vendus en France, et ceux de greenpattes.com dont la page publie la composition. Seuls les produits de la même espèce et de la même catégorie, avec un score, sont comparés.</p>
      <p>Accessoires et aliments complémentaires : ces rayons contiennent seulement les produits vendus sur greenpattes.com, notre boutique. Soins : ils contiennent aussi des produits d'autres marques, relevés un par un sur le site du fabricant. Ce relevé n'est pas complet. Les règles sont les mêmes pour tous.</p>
      <p>Alternatives d'un aliment pour chien, chat ou furet : elles conviennent au même âge que le produit scanné (par exemple, pas d'aliment pour chaton à la place d'un aliment pour chat adulte). Pour un chiot ou un chaton, ce sont seulement des aliments annoncés pour lui ou pour tous les âges. Si l'âge de votre animal est renseigné, c'est son âge qui compte. Ce choix ne change aucune note.</p>
    </section>
    <section class="carte">
      <h2>Partenaires</h2>
      <p>Un futur espace «&nbsp;Marques partenaires&nbsp;» sera séparé et toujours signalé «&nbsp;Partenaire&nbsp;». Il n'aura aucun effet sur les notes ni sur les classements.</p>
    </section>`);
}

export function pageFabricants() {
  return page('Vous êtes fabricant ?', `
    <section class="carte">
      <h2>Une fiche à corriger ?</h2>
      <p>Les informations des fiches proviennent de bases ouvertes et collaboratives (Open Pet Food Facts, Open Products Facts). Elles peuvent contenir des erreurs ou être incomplètes.</p>
      <p>Si vous n'êtes pas d'accord avec une analyse, envoyez-nous la fiche technique complète du produit (composition, constituants analytiques, additifs, code-barres). Nous répondons sous 15 jours ouvrés et mettons la fiche à jour si nécessaire.</p>
      <a class="bouton-principal bloc" href="mailto:${CONTACT}?subject=${encodeURIComponent('GREENPATTES Scan : fiche technique fabricant')}">Envoyer la fiche technique</a>
      <p class="sous petit centre">Par e-mail à <a href="mailto:${CONTACT}">${CONTACT}</a></p>
    </section>
    <section class="carte">
      <h2>La méthode est publique</h2>
      <p>Chaque règle qui fait baisser une note cite sa source.</p>
      <a class="lien-secondaire" href="#/methode">Lire la méthode</a>
    </section>`);
}

export function pageAide() {
  const q = (titre, texte) => `<details class="faq"><summary>${insecables(titre)}<span class="chevron">${icones.chevron}</span></summary><p>${insecables(texte)}</p></details>`;
  const groupe = (titre, questions) => `<h2 class="titre-section">${titre}</h2><section class="carte liste-faq">${questions.join('')}</section>`;
  return page('Aide', `
    ${groupe('Utiliser l\'appli', [
      q('Comment scanner un produit ?', 'Touchez « Scanner », autorisez la caméra, puis placez le code-barres dans le cadre. Vous pouvez aussi saisir le code à la main ou chercher le produit par son nom.'),
      q('Comment trouver les produits les mieux notés ?', 'Touchez l\'icône Classements en haut de l\'écran, puis choisissez l\'animal et un rayon. Pour les chiens et les chats, le filtre « Âge » garde les produits dont l\'étiquette annonce cet âge. Dans une recherche, les puces filtrent par espèce ou gardent seulement les produits notés. L\'ordre est toujours celui du score. <a href="#/classement-explique">Comment nous classons</a>.'),
      q('Comment partager une fiche ?', 'Sur une fiche notée, touchez le bouton Partager (carré avec une flèche) à côté de l\'étoile des favoris. Le lien et le score partent par SMS, messagerie ou e-mail. Sur ordinateur, le lien est copié. Aucune information sur vous ou votre animal n\'est envoyée.'),
      q('Le produit est introuvable', 'Il n\'est pas encore dans nos bases. Sur sa fiche, touchez « Ajouter ce produit » et prenez 3 photos (face avant, composition, code-barres) : l\'équipe GREENPATTES vérifie les informations, puis la fiche est disponible pour tous et vous recevez un e-mail.'),
      q('Comment installer l\'appli sur mon téléphone ?', '<strong>iPhone</strong> : ouvrez l\'appli dans Safari, touchez le bouton Partager (carré avec une flèche), puis « Sur l\'écran d\'accueil ». <strong>Android</strong> : ouvrez l\'appli dans Chrome, touchez le menu ⋮, puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ». L\'icône GREENPATTES Scan s\'ouvre ensuite en plein écran, comme une application.'),
    ])}
    ${groupe('Notes et alertes', [
      q('Que veut dire le score ?', 'C\'est une note sur 100 calculée à partir de la composition, des additifs et de la qualité nutritionnelle, selon une méthode publique et sourcée. <a href="#/methode">Voir la méthode</a>.'),
      q('Pourquoi certains produits n\'ont pas de note ?', 'Quand l\'étiquette connue ne donne pas assez d\'informations (composition ou constituants analytiques manquants), la fiche indique « En cours d\'analyse » plutôt qu\'une note approximative : vous pouvez la compléter avec « Ajouter ce produit ». Les médicaments vétérinaires ne sont jamais notés : demandez conseil à votre vétérinaire.'),
      q('Pourquoi « Ne convient pas à mon animal » ?', 'L\'appli compare le produit au profil de votre animal : espèce, âge, allergies, sensibilités et, quand l\'étiquette l\'annonce, poids de l\'animal (« 11-25 kg »). « À vérifier » signale un point à contrôler sur l\'emballage. Le score reste le même pour tous. Seule la compatibilité change.'),
      q('Comment sont mises à jour les alertes de rappel ?', 'Chaque nuit, l\'appli récupère toute seule la liste officielle des rappels de RappelConso, le site de l\'État. Elle la compare avec vos favoris et tous les produits que vous avez scannés, sur votre téléphone. Si un produit est concerné, l\'alerte s\'affiche quand vous ouvrez l\'appli et sur la fiche du produit. C\'est gratuit pour tous. Avec Premium, vous recevez aussi un e-mail. <a href="#/rappels">Voir les rappels</a>.'),
      q('Une information est fausse', `Écrivez-nous à <a href="mailto:${CONTACT}">${CONTACT}</a>. Si vous êtes fabricant, <a href="#/fabricants">envoyez votre fiche technique</a>.`),
    ])}
    ${groupe('Compte et Premium', [
      q('Que contient Premium ?', `Plusieurs animaux, le comparateur de produits, un e-mail en cas de rappel officiel et un historique et des favoris illimités, pour ${PRIX.mensuel.texte} TTC par mois ou ${PRIX.annuel.texte} TTC par an. Les notes, les alertes, les rappels officiels et les classements sont les mêmes pour tous, Premium ou non. <a href="#/premium">Voir Premium</a>.`),
      q('Comment résilier Premium ?', 'Dans « Mon compte » (menu ⋯), touchez « Résilier votre contrat » : Premium reste actif jusqu\'à la fin de la période déjà payée. <a href="#/legal/cgv">Conditions générales de vente</a>.'),
      q('Mes données sont-elles partagées ?', 'Vos données servent uniquement à faire fonctionner l\'appli et à vous proposer des offres adaptées au profil de votre animal. Elles ne sont jamais revendues. <a href="#/legal/confidentialite">Lire la politique de confidentialité</a>.'),
      q('Comment supprimer mon compte ?', 'Dans « Mon compte » (menu ⋯), touchez « Supprimer mon compte » puis confirmez avec votre mot de passe : le compte, les profils de vos animaux, vos favoris et votre historique sont effacés. Si vous êtes abonné à Premium, résiliez d\'abord votre contrat.'),
    ])}`);
}

export function pagePhoto() {
  return page('Reconnaissance par photo', `
    <section class="carte vide-scans">
      <div class="illus-centre">${illusEspece('chien', 72)}</div>
      <p><strong>Bientôt : reconnaître un produit en photographiant son paquet</strong></p>
      <p class="sous">Utile quand le code-barres est abîmé ou absent. Cette fonction arrive dans une prochaine version de l'appli.</p>
    </section>
    <section class="carte">
      <h2>En attendant</h2>
      <a class="bouton-principal bloc" href="#/scan">Scanner le code-barres</a>
      <a class="lien-secondaire" href="#/recherche">Rechercher par nom ou marque</a>
      <p class="sous">Produit introuvable&nbsp;? Ajoutez-le en 3 photos depuis sa fiche : l'équipe GREENPATTES vérifie puis publie la fiche pour tous.</p>
    </section>`);
}

// Écran chargé à la demande qui n'a pas pu être téléchargé (réseau coupé, nouvelle version publiée entre-temps)
export function pageChargementImpossible() {
  const e = page('Page indisponible', `<section class="carte vide-scans"><div class="illus-centre">${illusEspece('chat', 72)}</div><p><strong>Cette page n'a pas pu s'ouvrir</strong></p><p class="sous">Vérifiez votre connexion à Internet, puis réessayez.</p><button type="button" class="bouton-principal bloc" id="recharger">Réessayer</button><a class="lien-secondaire" href="#/">Retour à l'accueil</a></section>`);
  e.monter = (racine) => racine.querySelector('#recharger')?.addEventListener('click', () => location.reload());
  return e;
}

export function pageBientot(titre) {
  return page(titre, `<section class="carte vide-scans">${illusEspece('chat', 72)}<p><strong>Bientôt disponible</strong></p><p class="sous">Cette page arrive dans une prochaine version de l'appli.</p></section>`);
}

export const mentionMethode = () => fill(rules.mentions.methode, { version: rules.version });
