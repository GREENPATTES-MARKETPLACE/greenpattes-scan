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

export const page = (titre, corps, onglet = null) => ({ titre, onglet, html: `${barrePage(titre)}<div class="contenu page-texte">${corps}</div>` });

export const CONTACT = 'contact@greenpattes.com';

export function pageClassement() {
  return page('Comment nous classons', `
    <section class="carte">
      <h2>Un seul critère : le score</h2>
      <p>Les classements et les alternatives sont triés uniquement par score, du plus élevé au plus bas. Aucune marque ne paie pour être mieux placée.</p>
      <p>Les produits vendus sur greenpattes.com sont notés et classés avec exactement les mêmes règles. Le lien « Disponible sur GREENPATTES » n'apparaît que sur la fiche du produit scanné, jamais sur les alternatives.</p>
      <p>Les rayons reprennent le menu de greenpattes.com. Les listes sont mises à jour chaque nuit. Un article vendu en plusieurs couleurs apparaît une seule fois. Les accessoires, certains aliments complémentaires et certains soins n'ont pas de note : il n'y a donc pas de classement, ils sont rangés par ordre alphabétique.</p>
      <p>Aliments, friandises et litières : nous comparons ceux d'Open Pet Food Facts et d'Open Products Facts vendus en France (pour les lapins, rongeurs, oiseaux, poissons, reptiles et chevaux, ceux de tous les pays, car les fiches complètes sont rares), et ceux de greenpattes.com dont la page publie la composition. Seuls les produits de la même espèce et de la même catégorie, avec un score, sont comparés.</p>
      <p>Accessoires et aliments complémentaires : ces rayons contiennent seulement les produits vendus sur greenpattes.com, notre boutique. Soins : ils contiennent aussi des produits d'autres marques, relevés un par un sur le site du fabricant ou, à défaut, d'un vendeur. Ce relevé n'est pas complet. Les règles sont les mêmes pour tous.</p>
      <p>Alternatives d'un aliment pour chien, chat ou furet : elles conviennent au même âge que le produit scanné (par exemple, pas d'aliment pour chaton à la place d'un aliment pour chat adulte). Pour un chiot ou un chaton, ce sont seulement des aliments annoncés pour lui ou pour tous les âges. Si l'âge de votre animal est renseigné, c'est son âge qui compte. Ce choix ne change aucune note.</p>
      <p>Pour un aliment, nous proposons des produits du même genre : croquettes pour des croquettes, pâtées pour des pâtées. Si la fiche ne dit pas de quel genre est le produit, la liste peut mélanger les deux, et la fiche le signale. Quand la fiche n'a pas de note, pas de liste d'ingrédients et que son nom ne dit pas ce qu'est le produit, nous ne savons pas à quoi le comparer : la fiche ne propose alors pas d'autres produits.</p>
      <p>Aliment pour chien ou chat dont tous les ingrédients sont lus et dont aucun n'est d'origine animale : nous proposons seulement des aliments sans ingrédient d'origine animale, eux aussi. Ce choix ne change aucune note.</p>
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
      <p>Les informations des fiches viennent de trois endroits : des bases ouvertes et collaboratives (Open Pet Food Facts, Open Products Facts), les fiches des vendeurs sur greenpattes.com et, pour certains soins, le site de la marque ou d'un vendeur. La source est écrite en bas de chaque fiche. Elles peuvent contenir des erreurs ou être incomplètes.</p>
      <p>Si vous n'êtes pas d'accord avec une analyse, envoyez-nous la fiche technique complète du produit (composition, constituants analytiques, additifs, code-barres). Nous répondons sous 15 jours ouvrés et mettons la fiche à jour si nécessaire.</p>
      <a class="bouton-principal bloc" href="mailto:${CONTACT}?subject=${encodeURIComponent('GREENPATTES Scan : fiche technique fabricant')}">Envoyer la fiche technique</a>
      <p class="sous petit centre">Par e-mail à <a href="mailto:${CONTACT}">${CONTACT}</a></p>
    </section>
    <section class="carte">
      <h2>La méthode est publique</h2>
      <p>Chaque règle qui fait baisser une note cite sa source, ou dit que c'est notre choix.</p>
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
      q('Comment partager une fiche ?', 'Sur une fiche, touchez le bouton Partager (carré avec une flèche) à côté de l\'étoile des favoris. Le lien et le score partent par SMS, messagerie ou e-mail. Sur ordinateur, le lien est copié. Aucune information sur vous ou votre animal n\'est envoyée.'),
      q('Le produit est introuvable', 'Il n\'est pas encore dans nos bases. Sur sa fiche, touchez « Ajouter ce produit » et prenez 3 photos (face avant, composition, code-barres) : l\'équipe GREENPATTES vérifie les informations, puis la fiche est disponible pour tous et vous recevez un e-mail.'),
      q('Comment installer l\'appli sur mon téléphone ?', '<strong>iPhone</strong> : ouvrez l\'appli dans Safari, touchez le bouton Partager (carré avec une flèche), puis « Sur l\'écran d\'accueil ». <strong>Android</strong> : ouvrez l\'appli dans Chrome, touchez le menu ⋮, puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ». L\'icône GREENPATTES Scan s\'ouvre ensuite en plein écran, comme une application.'),
    ])}
    ${groupe('Notes et alertes', [
      q('Que veut dire le score ?', 'C\'est une note sur 100, calculée selon une méthode publique et sourcée. Elle regarde surtout ce que dit l\'étiquette : composition, additifs, analyse. Elle ne dit pas qu\'un aliment est meilleur pour la santé de votre animal. <a href="#/methode">Voir la méthode</a>.'),
      q('Pourquoi certains produits n\'ont pas de note ?', 'Nous préférons ne pas donner de note plutôt que d\'en donner une fausse. <strong>Accessoires et jouets</strong> : aucune étude ne permet de les noter, la fiche explique leurs matières. <strong>Aliments complémentaires</strong> (huiles, levures, plantes) : nos repères sont faits pour les repas. <strong>Soins</strong> : l\'étiquette ne détaille pas toujours les mélanges. <strong>Kits</strong> : chaque produit est à regarder à part. <strong>Médicaments et antiparasitaires</strong> : demandez à votre vétérinaire. Si des informations manquent, ouvrez « Un problème sur ce produit ? » en bas de la fiche, puis « Compléter la fiche avec mes photos ».'),
      q('Pourquoi « Ne convient pas à mon animal » ?', 'L\'appli compare le produit au profil de votre animal : espèce, âge, allergies, sensibilités et, quand l\'étiquette l\'annonce, poids de l\'animal (« 11-25 kg »). « À vérifier » signale un point à contrôler sur l\'emballage. Le score reste le même pour tous. Seule la compatibilité change.'),
      q('Comment sont mises à jour les alertes de rappel ?', 'Chaque nuit, l\'appli récupère toute seule la liste officielle des rappels de RappelConso, le site de l\'État. Elle la compare avec vos favoris et tous les produits que vous avez scannés, sur votre téléphone. Si un produit est concerné, l\'alerte s\'affiche quand vous ouvrez l\'appli et sur la fiche du produit. C\'est gratuit pour tous. Avec Premium, vous recevez aussi un e-mail. <a href="#/rappels">Voir les rappels</a>.'),
      q('Une information est fausse', `Écrivez-nous à <a href="mailto:${CONTACT}">${CONTACT}</a>. Si vous êtes fabricant, <a href="#/fabricants">envoyez votre fiche technique</a>.`),
    ])}
    ${groupe('Compte et Premium', [
      q('Que contient Premium ?', `Plusieurs animaux, le comparateur de produits, un e-mail en cas de rappel officiel et un historique illimité, pour ${PRIX.mensuel.texte} TTC par mois ou ${PRIX.annuel.texte} TTC par an. Les notes, les alertes, les rappels officiels et les classements sont les mêmes pour tous, Premium ou non. <a href="#/premium">Voir Premium</a>.`),
      q('Comment résilier Premium ?', 'Dans « Mon compte » (menu ⋯), touchez « Résilier votre contrat » : Premium reste actif jusqu\'à la fin de la période déjà payée. <a href="#/legal/cgv">Conditions générales de vente</a>.'),
      q('Mes données sont-elles partagées ?', 'Vos données servent uniquement à faire fonctionner l\'appli et à vous proposer, si vous l\'acceptez, des offres adaptées au profil de votre animal. Elles ne sont jamais revendues. <a href="#/legal/confidentialite">Lire la politique de confidentialité</a>.'),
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
