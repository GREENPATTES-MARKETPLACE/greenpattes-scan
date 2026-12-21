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
  const familles = Object.values(rules.families).map((f) => `
    <li><strong>${esc(f.label)}</strong><span>${f.sansNote ? 'Pas de note : matériaux et points à vérifier seulement' : f.criteria.map((c) => `${esc(c.label)} ${c.max}`).join(' · ')}</span></li>`).join('');
  const liste = Object.values(sources).filter((s) => s.url).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titre)}</a></li>`).join('');
  return page('La méthode de notation', `
    <section class="carte">
      <h2>Le score Santé</h2>
      <p>Les aliments, friandises, soins et litières dont l'étiquette est assez complète reçoivent une note sur 100. Les règles sont les mêmes pour tous les produits, y compris ceux vendus sur GREENPATTES. La couleur est toujours accompagnée d'un mot.</p>
      ${niveauxHtml()}
      <p class="sous">Version ${esc(rules.version)} du ${new Date(rules.date).toLocaleDateString('fr-FR')}. Méthode provisoire : elle peut évoluer et ne remplace pas l'avis d'un vétérinaire.</p>
    </section>
    <section class="carte">
      <h2>Les critères, par famille</h2>
      <ul class="liste-familles">${familles}</ul>
      <h3>Comment la composition est lue</h3>
      <ul class="regles">
        <li><strong>Les ingrédients sont expliqués</strong> : ce que c'est et à quoi ils servent. Un ingrédient que l'appli ne connaît pas est signalé « Non expliqué ». Les définitions s'appuient sur le catalogue européen des matières premières et sur les règlements d'étiquetage.</li>
        <li><strong>Les premiers comptent plus</strong> : l'étiquette classe les ingrédients du plus présent au moins présent.</li>
        <li><strong>Un nom vaut mieux qu'une catégorie</strong> : « viandes et sous-produits animaux » est une mention autorisée, mais elle ne dit pas ce que contient le produit. Si presque tout est indiqué ainsi, la note ne dépasse pas ${rules.composition.plafondImprecis.max}/100.</li>
        <li><strong>Les quantités comptent</strong> : une étiquette qui chiffre son ingrédient principal obtient plus de points.</li>
        <li><strong>Un critère sans information n'est pas compté</strong> : la note est calculée sur les autres.</li>
      </ul>
      <h3>Comment les additifs sont jugés</h3>
      <p class="sous">D'après les avis de l'EFSA pour les animaux, pas pour l'alimentation humaine. Un additif autorisé et jugé sûr pour le chien et le chat ne baisse pas la note, même s'il ne sert qu'à la couleur : la fiche l'explique. Un additif dont la sécurité n'a pas pu être établie pour les animaux de compagnie, faute de données, fait perdre des points.</p>
      <h3>Pas d'allégation de santé</h3>
      <p class="sous">L'appli dit à quoi sert un ingrédient. Elle n'affirme jamais qu'un produit prévient, soulage ou guérit quoi que ce soit, et n'évalue pas les effets annoncés par les marques (règlement (CE) n° 767/2009, articles 11 et 13).</p>
      <h3>Comment la nutrition est comparée</h3>
      <p class="sous">Les valeurs déclarées sont ramenées à la matière sèche et comparées aux références publiées pour l'espèce. Pour le chien et le chat, ce sont les minimums de la FEDIAF en protéines et en matières grasses, plus élevés pour les jeunes animaux. Les fibres, les cendres et les glucides sont affichés sans effet sur la note, car aucune limite n'y est fixée. Pour les autres espèces : NRC et publications citées. Pour les poissons et les reptiles, faute de référence publique reconnue, les repères sont affichés à titre indicatif, sans effet sur la note.</p>
    </section>
    <section class="carte">
      <h2>Les règles de sécurité</h2>
      <ol class="regles">
        <li>Une substance signalée comme toxique pour l'espèce, par une source publique, limite le score à ${rules.caps.toxic}/100. Pour un produit annoncé « chien et chat », les substances signalées pour l'une ou l'autre espèce comptent.</li>
        <li>Un produit destiné à une autre espèce que votre animal est signalé « Ne convient pas ».</li>
        <li>Les médicaments vétérinaires et les antiparasitaires (médicaments ou biocides) ne sont pas notés.</li>
        <li>Un additif dont l'usage n'est pas autorisé dans l'Union européenne limite le score à ${rules.caps.banned}/100.</li>
        <li>Sans informations suffisantes, il n'y a pas de score.</li>
        <li>Une analyse impossible (plus de 100 g pour 100 g, énergie trop faible pour les protéines et graisses annoncées, d'après le NRC 2006) est presque toujours une erreur de saisie : pas de score non plus. Si seule l'énergie est fausse, elle est ignorée et la fiche le signale.</li>
        <li>Quand les cases « analyse » de la base ouverte sont vides ou impossibles mais que le texte de l'étiquette recopié sur la fiche donne les constituants analytiques, ce sont eux qui sont utilisés, et la fiche le signale. Une valeur mal lue ou douteuse n'est jamais retenue.</li>
        <li>Pour les chiens, chats et furets, il n'y a pas non plus de score quand le premier ingrédient de la liste n'est pas reconnu, ou quand l'humidité d'un aliment sans doute humide n'est pas déclarée : une comparaison serait injuste pour le produit.</li>
        <li>Certaines informations sourcées sont affichées sans effet sur le score. C'est le cas de l'extrait de raisin dans un aliment pour chien, à distinguer du fruit.</li>
        <li>Produits de soin : une composition qui cite une « base lavante » ou des « agents nettoyants » sans les détailler n'est pas complète. Un lot de plusieurs produits différents (« kit ») n'a pas de score.</li>
      </ol>
    </section>
    <section class="carte">
      <h2>Emballage et origine</h2>
      <p>Nous affichons seulement des faits déclarés : emballage, pays de fabrication, labels officiels. Quand le vendeur décrit l'emballage en quelques mots, nous reprenons sa description telle quelle, sauf si elle contient une allégation générique (par exemple « durable » ou « éco‑conçu ») que nous ne pouvons pas vérifier. Aucune notation de l'environnement n'est faite.</p>
    </section>
    <details class="carte sources"><summary>Toutes les sources (${Object.values(sources).filter((s) => s.url).length})</summary><ol>${liste}</ol></details>`);
}

export function pageClassement() {
  return page('Comment nous classons', `
    <section class="carte">
      <h2>Un seul critère : le score Santé</h2>
      <p>Les classements et les alternatives sont triés uniquement par score Santé, du plus élevé au plus bas. Aucune marque ne paie pour être mieux placée.</p>
      <p>Les produits vendus sur greenpattes.com sont notés et classés avec exactement les mêmes règles. Le lien « Disponible sur GREENPATTES » n'apparaît que sur la fiche du produit scanné, jamais sur les alternatives.</p>
      <p>Produits comparés : ceux d'Open Pet Food Facts et d'Open Products Facts vendus en France, et ceux de greenpattes.com dont la page publie la composition. Seuls les produits de la même espèce et de la même catégorie, avec un score, sont comparés.</p>
      <p>Alternatives d'un aliment pour chien, chat ou furet : elles conviennent au même âge que le produit scanné (par exemple, pas d'aliment pour chaton à la place d'un aliment pour chat adulte ; pour un chiot ou un chaton, seulement des aliments annoncés pour lui ou pour tous les âges). Si l'âge de votre animal est renseigné, c'est son âge qui compte. Ce choix ne change aucune note.</p>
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
      q('Comment trouver les produits les mieux notés ?', 'Touchez l\'icône Classements en haut de l\'écran, puis choisissez l\'espèce et la catégorie ; pour les chiens et les chats, les puces « Chiot », « Chaton », « Adulte » et « Senior » gardent les produits dont l\'étiquette annonce cet âge. Dans une recherche, les puces filtrent par espèce ou gardent seulement les produits notés. L\'ordre est toujours celui du score Santé. <a href="#/classement-explique">Comment nous classons</a>.'),
      q('Comment partager une fiche ?', 'Sur une fiche notée, touchez le bouton Partager (carré avec une flèche) à côté de l\'étoile des favoris. Le lien et le score partent par SMS, messagerie ou e-mail ; sur ordinateur, le lien est copié. Aucune information sur vous ou votre animal n\'est envoyée.'),
      q('Le produit est introuvable', 'Il n\'est pas encore dans nos bases. Sur sa fiche, touchez « Ajouter ce produit » et prenez 3 photos (face avant, composition, code-barres) : l\'équipe GREENPATTES vérifie les informations, puis la fiche est disponible pour tous et vous recevez un e-mail.'),
      q('Comment installer l\'appli sur mon téléphone ?', '<strong>iPhone</strong> : ouvrez l\'appli dans Safari, touchez le bouton Partager (carré avec une flèche), puis « Sur l\'écran d\'accueil ». <strong>Android</strong> : ouvrez l\'appli dans Chrome, touchez le menu ⋮, puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ». L\'icône GREENPATTES Scan s\'ouvre ensuite en plein écran, comme une application.'),
    ])}
    ${groupe('Notes et alertes', [
      q('Que veut dire le score Santé ?', 'C\'est une note sur 100 calculée à partir de la composition, des additifs et de la qualité nutritionnelle, selon une méthode publique et sourcée. <a href="#/methode">Voir la méthode</a>.'),
      q('Pourquoi certains produits n\'ont pas de note ?', 'Quand l\'étiquette connue ne donne pas assez d\'informations (composition ou constituants analytiques manquants), la fiche indique « En cours d\'analyse » plutôt qu\'une note approximative : vous pouvez la compléter avec « Ajouter ce produit ». Les médicaments vétérinaires ne sont jamais notés : demandez conseil à votre vétérinaire.'),
      q('Pourquoi « Ne convient pas à mon animal » ?', 'L\'appli compare le produit au profil de votre animal : espèce, âge, allergies, sensibilités et, quand l\'étiquette l\'annonce, poids de l\'animal (« 11-25 kg »). « À vérifier » signale un point à contrôler sur l\'emballage. Le score reste le même pour tous ; seule la compatibilité change.'),
      q('Une information est fausse', `Écrivez-nous à <a href="mailto:${CONTACT}">${CONTACT}</a>. Si vous êtes fabricant, <a href="#/fabricants">envoyez votre fiche technique</a>.`),
    ])}
    ${groupe('Compte et Premium', [
      q('Que contient Premium ?', `Plusieurs animaux, le comparateur de produits, les alertes de rappel de produits et un historique et des favoris illimités, pour ${PRIX.mensuel.texte} TTC par mois ou ${PRIX.annuel.texte} TTC par an. Les notes, les alertes et les classements sont les mêmes pour tous, Premium ou non. <a href="#/premium">Voir Premium</a>.`),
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
