// Pages légales de l'appli&nbsp;: mentions légales, confidentialité, conditions d'utilisation.
// Informations fournies par Chloé le 17/12/2026 (docs/informations-legales.md). Relecture par un avocat conseillée.
import rules from '../scoring/rules.js';
import { barrePage } from './pages.js';

const MAJ = '17 décembre 2026';
const CONTACT = 'contact@greenpattes.com';
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;
const EDITEUR = `<p><strong>GREENPATTES</strong><br>16 rue de Nairobi, 67150 Erstein, France<br>SIRET&nbsp;: 988 643 490 00010 — RCS Strasbourg 988 643 490<br>E-mail&nbsp;: ${mail}</p>`;

const page = (titre, sections) => ({
  titre,
  onglet: null,
  html: `${barrePage(titre)}<main class="contenu page-texte page-legale">
    ${sections.map(([h, corps]) => `<section class="carte"><h2>${h}</h2>${corps}</section>`).join('')}
    <p class="pied">Dernière mise à jour&nbsp;: ${MAJ}</p>
  </main>`,
});

export function pageMentions() {
  return page('Mentions légales', [
    ['Éditeur', `<p>L'appli GREENPATTES Scan et le site greenpattes.com sont édités par&nbsp;:</p>${EDITEUR}<p>Directrice de la publication&nbsp;: Chloé Vincent.</p>`],
    ['Hébergement de l\'appli', '<p>Les pages de l\'appli sont hébergées par <strong>GitHub, Inc.</strong> (service GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis — <a href="https://github.com" target="_blank" rel="noopener">github.com</a>.</p>'],
    ['Hébergement de greenpattes.com et des comptes', '<p><strong>o2switch</strong>, SAS au capital de 100 000 €, SIRET 510 909 807 00032, RCS Clermont-Ferrand, Chemin des Pardiaux, 63000 Clermont-Ferrand, France — téléphone&nbsp;: 04 44 44 60 40 — <a href="https://www.o2switch.fr" target="_blank" rel="noopener">o2switch.fr</a>.</p>'],
    ['Données des fiches', `<p>Les fiches produits utilisent les bases ouvertes Open Pet Food Facts et Open Products Facts. ${rules.mentions.odbl}. Les photos de produits sont sous licence CC-BY-SA.</p><p>Le score Santé est calculé par GREENPATTES selon une <a href="#/methode">méthode publique et sourcée</a>, version ${rules.version}. Il ne remplace pas l'avis d'un vétérinaire.</p>`],
    ['Fabricants&nbsp;: droit de réponse', `<p>Un fabricant qui conteste une analyse peut envoyer la fiche technique complète du produit à ${mail}. Nous répondons sous 15 jours ouvrés. <a href="#/fabricants">En savoir plus</a>.</p>`],
    ['Propriété intellectuelle', '<p>Le nom GREENPATTES, le logo, les illustrations et le code de l\'appli appartiennent à GREENPATTES. Toute reproduction sans autorisation est interdite, sauf les données issues des bases ouvertes, qui restent sous leur licence d\'origine.</p>'],
  ]);
}

export function pageConfidentialite() {
  return page('Confidentialité', [
    ['En bref', '<ul><li>Aucun compte n\'est nécessaire pour utiliser l\'appli.</li><li>Sans compte, vos animaux, votre historique et vos favoris restent sur votre téléphone.</li><li>La caméra sert seulement à lire le code-barres&nbsp;: aucune image n\'est envoyée.</li><li>Pas de publicité, pas de revente de données, pas de mesure d\'audience à ce jour.</li></ul>'],
    ['Responsable du traitement', EDITEUR],
    ['Données gardées sur votre téléphone', '<p>Profils de vos animaux (espèce, âge, poids, points de santé et sensibilités déclarés), historique des 30 derniers scans, favoris et préférences de l\'appli. Ces données sont enregistrées dans le stockage de votre navigateur&nbsp;; GREENPATTES n\'y a pas accès. Vous pouvez les supprimer à tout moment&nbsp;: supprimez un profil dans «&nbsp;Mes animaux&nbsp;», effacez l\'historique depuis l\'accueil, ou effacez les données du site dans les réglages de votre navigateur.</p>'],
    ['Si vous créez un compte (bientôt)', '<p>Le compte est facultatif. Il utilise le compte client de greenpattes.com&nbsp;: e-mail, prénom, nom et mot de passe (enregistré sous forme chiffrée, jamais en clair), ainsi que les profils de vos animaux et vos favoris pour les retrouver sur vos appareils. Base légale&nbsp;: l\'exécution du service que vous demandez (article 6.1.b du RGPD). Les données sont hébergées en France par o2switch et conservées tant que le compte existe&nbsp;; elles sont supprimées avec lui. Aucune inscription à la lettre d\'information n\'est faite sans votre accord.</p>'],
    ['Services utilisés par l\'appli', '<ul><li><strong>Open Pet Food Facts et Open Products Facts</strong> (association Open Food Facts, France)&nbsp;: quand vous scannez ou cherchez un produit, le code-barres ou le texte recherché leur est envoyé pour obtenir la fiche, et les photos des produits sont chargées depuis leurs serveurs. Comme tout site, ils reçoivent l\'adresse IP de votre appareil.</li><li><strong>GitHub Pages</strong> (GitHub, Inc., États-Unis)&nbsp;: héberge les pages de l\'appli et reçoit l\'adresse IP au chargement, pour des raisons techniques et de sécurité. GitHub, Inc. adhère au cadre de protection des données UE–États-Unis (Data Privacy Framework).</li></ul><p>Les polices de caractères sont intégrées à l\'appli&nbsp;: aucun appel à un service de polices externe.</p>'],
    ['Vos droits', `<p>Vous pouvez demander l'accès, la rectification, l'effacement ou la portabilité de vos données, ou vous opposer à leur traitement, en écrivant à ${mail}. Nous répondons sous un mois. Vous pouvez aussi saisir la CNIL (<a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">cnil.fr</a>).</p>`],
    ['Cookies et traceurs', '<p>L\'appli ne dépose aucun cookie publicitaire ni traceur de mesure d\'audience. Le stockage local du navigateur sert uniquement au fonctionnement de l\'appli. Si une mesure d\'audience est ajoutée, votre accord vous sera demandé avant.</p>'],
  ]);
}

export function pageCgu() {
  return page('Conditions d\'utilisation', [
    ['Objet', '<p>Ces conditions encadrent l\'utilisation de l\'appli GREENPATTES Scan, éditée par GREENPATTES (voir les <a href="#/legal/mentions">mentions légales</a>). Utiliser l\'appli vaut acceptation de ces conditions.</p>'],
    ['Le service', '<p>L\'appli lit le code-barres d\'un produit pour animal, affiche un score Santé sur 100, des informations factuelles (composition, emballage déclaré, origine) et des alertes selon le profil de votre animal. Elle est gratuite et utilisable sans compte. Des fonctions Premium payantes sont prévues&nbsp;: elles feront l\'objet de conditions de vente distinctes, présentées avant toute souscription.</p>'],
    ['Nature des informations', `<p>Le score est calculé selon une <a href="#/methode">méthode publique, sourcée et provisoire</a> (version ${rules.version}), appliquée de la même façon à tous les produits, y compris ceux vendus sur greenpattes.com. Il ne constitue ni un avis vétérinaire, ni un conseil médical, ni une recommandation d'achat. <strong>Il ne remplace pas l'avis d'un vétérinaire.</strong></p><p>Les fiches proviennent de bases ouvertes et collaboratives et peuvent contenir des erreurs ou être incomplètes&nbsp;: vérifiez toujours l'étiquette du produit. Les alertes dépendent des informations que vous déclarez dans le profil de votre animal.</p>`],
    ['Classements et alternatives', '<p>Les classements et alternatives sont triés uniquement par score Santé. Aucun fabricant ne paie pour y figurer. Un futur espace de marques partenaires sera séparé et signalé «&nbsp;Partenaire&nbsp;». <a href="#/classement-explique">Comment nous classons</a>.</p>'],
    ['Compte (bientôt)', '<p>Le compte est facultatif. Vous êtes responsable de la confidentialité de votre mot de passe. Vous pouvez supprimer votre compte à tout moment depuis votre espace client greenpattes.com ou en écrivant à <a href="mailto:contact@greenpattes.com">contact@greenpattes.com</a>.</p>'],
    ['Bon usage', '<p>Il est interdit de perturber le fonctionnement de l\'appli, d\'en extraire les données de façon automatisée en dehors des licences des bases ouvertes, ou de l\'utiliser à des fins illicites.</p>'],
    ['Responsabilité', '<p>GREENPATTES apporte le plus grand soin aux informations affichées, sans pouvoir garantir qu\'elles soient exactes et complètes à tout moment. L\'appli peut être interrompue pour maintenance. GREENPATTES ne saurait être tenue responsable d\'un choix fait sur la seule base de l\'appli, notamment sans avis vétérinaire.</p>'],
    ['Signaler une erreur', `<p>Une information vous semble fausse&nbsp;? Écrivez à ${mail}. Les fabricants disposent d'un <a href="#/fabricants">droit de réponse</a> traité sous 15 jours ouvrés.</p>`],
    ['Modification et droit applicable', '<p>Ces conditions peuvent évoluer&nbsp;; la date de mise à jour figure en bas de page. Elles sont soumises au droit français. En cas de litige, une solution amiable sera recherchée avant toute action&nbsp;; à défaut, les tribunaux compétents sont ceux prévus par la loi.</p>'],
  ]);
}
