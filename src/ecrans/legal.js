// Pages légales de l'appli : mentions légales, confidentialité, conditions générales d'utilisation.
// Plan inspiré des pages légales de Yuka (help.yuka.io), adapté à GREENPATTES Scan.
// Informations de l'éditeur fournies par Chloé le 17/12/2026 (docs/informations-legales.md).
// Relecture par un avocat en droit de la consommation conseillée avant le lancement.
import rules from '../scoring/rules.js';
import { barrePage } from './pages.js';

const MAJ = '17 décembre 2026';
const CONTACT = 'contact@greenpattes.com';
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`;
const ADRESSE = 'GREENPATTES, 16 rue de Nairobi, 67150 Erstein, France';
const lien = (href, texte) => `<a href="${href}" target="_blank" rel="noopener">${texte}</a>`;

/** Espaces insécables de la typographie française (avant « : ; ? ! » et dans les guillemets). */
const typo = (html) => html
  .replace(/ ([:;?!])(?=[\s<]|$)/g, '&nbsp;$1')
  .replace(/« /g, '«&nbsp;')
  .replace(/ »/g, '&nbsp;»');

const page = (titre, intro, sections) => ({
  titre,
  onglet: null,
  html: `${barrePage(titre)}<main class="contenu page-texte page-legale">
    ${intro ? `<p class="legal-intro">${typo(intro)}</p>` : ''}
    ${sections.map(([h, corps]) => `<section class="carte"><h2>${typo(h)}</h2>${typo(corps)}</section>`).join('')}
    <p class="pied">Dernière mise à jour : ${MAJ}</p>
  </main>`,
});

// ---------------------------------------------------------------- Mentions légales
export function pageMentions() {
  return page('Mentions légales', '', [
    ['Site et application', `<p>Le site <strong>greenpattes.com</strong> et l'application web <strong>GREENPATTES Scan</strong>, accessible depuis un navigateur et installable sur l'écran d'accueil d'un téléphone (iPhone et Android).</p>`],
    ['Éditeur', `<p><strong>GREENPATTES</strong><br>16 rue de Nairobi, 67150 Erstein, France<br>SIRET : 988 643 490 00010<br>RCS Strasbourg 988 643 490<br>E-mail : ${mail}</p><p>Directrice de la publication : Chloé Vincent.</p>`],
    ['Hébergeurs', `<p><strong>Application GREENPATTES Scan</strong> : GitHub, Inc. (service GitHub Pages), 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis — ${lien('https://github.com', 'github.com')}.</p>
      <p><strong>Site greenpattes.com et comptes clients</strong> : o2switch, SAS au capital de 100 000 €, SIRET 510 909 807 00032, RCS Clermont-Ferrand, Chemin des Pardiaux, 63000 Clermont-Ferrand, France — téléphone : 04 44 44 60 40 — ${lien('https://www.o2switch.fr', 'o2switch.fr')}.</p>`],
    ['Données des fiches produits', `<p>Les fiches utilisent les bases ouvertes Open Pet Food Facts et Open Products Facts. ${rules.mentions.odbl}. Les photos des produits sont publiées sous licence CC-BY-SA par leurs auteurs.</p>`],
    ['Données personnelles', '<p>Le traitement de vos données est décrit dans la <a href="#/legal/confidentialite">politique de confidentialité</a>. Pour toute question : ' + mail + '.</p>'],
    ['Conditions générales', '<p>L\'utilisation de l\'application est régie par les <a href="#/legal/cgu">conditions générales d\'utilisation</a>.</p>'],
  ]);
}

// ---------------------------------------------------------------- Confidentialité
export function pageConfidentialite() {
  return page('Politique de confidentialité', `Cette politique explique quelles données l'application GREENPATTES Scan utilise, pourquoi, et comment exercer vos droits. Responsable du traitement : ${ADRESSE} (${mail}).`, [
    ['Les points clés', `<ul>
      <li>Un <strong>compte GREENPATTES</strong> est nécessaire pour utiliser l'appli (ouverture des comptes prochainement).</li>
      <li>Vos données servent <strong>uniquement</strong> à faire fonctionner l'appli et à vous proposer des <strong>offres adaptées au profil de votre animal</strong>. Elles ne sont jamais vendues ni louées.</li>
      <li>Les offres par e-mail ne vous sont envoyées <strong>que si vous l'avez accepté</strong>, et vous pouvez vous désinscrire en un clic.</li>
      <li>La caméra sert uniquement à lire le code-barres, sur votre téléphone : <strong>aucune image n'est envoyée</strong>.</li>
      <li>Pas de publicité de tiers dans l'appli, pas de mesure d'audience à ce jour.</li>
      <li>Aucune donnée de santé humaine n'est traitée : les informations de santé concernent votre animal.</li>
    </ul>`],
    ['1. Quelles données ?', `<p><strong>Votre compte</strong> : e-mail, prénom, nom, mot de passe (enregistré uniquement sous forme d'empreinte chiffrée, jamais en clair), date d'acceptation des conditions, et votre choix concernant les offres par e-mail.</p>
      <p><strong>Le profil de vos animaux</strong> : nom, espèce, race, âge, poids, silhouette, stérilisation, mode de vie, points de santé, allergies et sensibilités déclarés.</p>
      <p><strong>Votre utilisation</strong> : favoris et historique des 30 derniers scans. Une copie est aussi gardée sur votre téléphone (stockage du navigateur) pour que l'appli fonctionne rapidement, avec les fiches récemment consultées.</p>
      <p><strong>Données techniques</strong> : comme pour tout site, l'adresse IP de votre appareil et des informations de connexion (navigateur, date et heure) sont reçues par les hébergeurs et services listés à l'article 4.</p>
      <p>GREENPATTES ne collecte pas votre géolocalisation, vos contacts, ni de données de paiement.</p>`],
    ['2. Pour quoi faire ?', `<p>GREENPATTES utilise vos données <strong>uniquement</strong> pour :</p><ul>
      <li><strong>faire fonctionner l'appli</strong> : votre compte, la fiche et le score des produits, les alertes adaptées à votre animal, vos favoris et votre historique sur tous vos appareils, la sécurité du service ;</li>
      <li><strong>vous proposer des offres adaptées au profil de votre animal</strong> (espèce, âge, besoins déclarés) : dans l'appli et, si vous l'avez accepté, par e-mail.</li>
    </ul><p>Rien d'autre : vos données ne sont ni vendues, ni louées, ni cédées. Les offres n'ont aucun effet sur les scores, les alertes, les alternatives ni les classements, qui suivent les mêmes règles pour tous les produits. Toute nouvelle utilisation vous serait présentée avant, avec votre accord si la loi l'exige.</p>`],
    ['3. Sur quelles bases juridiques ?', `<ul>
      <li><strong>Exécution du service</strong> que vous demandez (article 6.1.b du RGPD) : compte, fiches, alertes, synchronisation.</li>
      <li><strong>Intérêt légitime</strong> (article 6.1.f) : offres adaptées affichées dans l'appli (vous pouvez vous y opposer à tout moment), sécurité du service et prévention des abus.</li>
      <li><strong>Consentement</strong> (article 6.1.a) : offres par e-mail, demandé par une case non cochée à l'avance et jamais obligatoire pour créer votre compte ; vous pouvez le retirer à tout moment par le lien de désinscription présent dans chaque e-mail ou dans votre compte.</li>
      <li><strong>Obligation légale</strong> (article 6.1.c) : réponse aux autorités lorsque la loi l'impose.</li>
    </ul>`],
    ['4. Avec qui ?', `<p>Vos données ne sont jamais vendues ni louées. Elles ne sont transmises qu'aux prestataires suivants, qui agissent pour le compte de GREENPATTES et uniquement sur ses instructions :</p>
      <ul>
        <li><strong>GitHub, Inc.</strong> (GitHub Pages, États-Unis) : hébergement des pages de l'appli ; reçoit l'adresse IP lors du chargement.</li>
        <li><strong>Open Food Facts</strong> (association, France) : bases Open Pet Food Facts et Open Products Facts ; reçoit le code-barres scanné ou le texte recherché, et l'adresse IP (photos des produits chargées depuis ses serveurs).</li>
        <li><strong>o2switch</strong> (France) : hébergement de greenpattes.com, de votre compte et du profil de vos animaux.</li>
        <li><strong>Brevo</strong> (Sendinblue SAS, France) : envoi des e-mails liés à votre compte et, si vous l'avez accepté, des offres ; reçoit votre e-mail, votre prénom et les informations utiles pour adapter les offres (espèce, âge et besoins de votre animal).</li>
      </ul>
      <p>Les polices de caractères sont intégrées à l'appli : aucun appel à un service de polices externe.</p>`],
    ['5. Cookies et traceurs', '<p>L\'appli ne dépose aucun cookie publicitaire ni traceur de mesure d\'audience. Elle utilise uniquement le stockage local de votre navigateur, indispensable à son fonctionnement (profils, historique, favoris, cache), qui ne nécessite pas de consentement. Si une mesure d\'audience est ajoutée, votre accord vous sera demandé avant.</p>'],
    ['6. Intelligence artificielle', '<p>L\'appli n\'utilise aujourd\'hui aucune intelligence artificielle sur vos données. La reconnaissance d\'un produit par photo est à l\'étude : si elle est mise en place, cette politique sera mise à jour avant, le prestataire sera nommé, les photos seront supprimées après traitement sauf accord de votre part, et les informations lues par l\'IA seront signalées comme à vérifier.</p>'],
    ['7. Transferts hors de l\'Union européenne', '<p>GitHub, Inc. est établi aux États-Unis et adhère au cadre de protection des données UE–États-Unis (Data Privacy Framework), reconnu par la Commission européenne. Votre compte, le profil de vos animaux et la liste de contacts Brevo sont hébergés dans l\'Union européenne.</p>'],
    ['8. Durée de conservation', `<ul>
      <li>Compte et profils de vos animaux : tant que le compte existe ; tout est supprimé avec lui. Un compte sans connexion pendant 3 ans est supprimé après un e-mail de prévenance.</li>
      <li>Offres par e-mail : jusqu'à votre désinscription, ou 3 ans après votre dernière activité.</li>
      <li>Copie sur votre téléphone : jusqu'à votre déconnexion ou l'effacement des données du navigateur (historique limité aux 30 derniers scans, fiches en cache renouvelées chaque semaine).</li>
      <li>Traces de sécurité (tentatives de connexion) : conservées sous forme d'empreinte, sans e-mail ni adresse IP en clair, et effacées au bout de 15 minutes.</li>
    </ul>`],
    ['9. Sécurité', '<p>Connexions chiffrées (HTTPS), mots de passe jamais enregistrés en clair, jetons de connexion signés et invalidés au changement de mot de passe, tentatives de connexion limitées. Aucune mesure n\'offre une sécurité absolue : protégez l\'accès à votre téléphone et choisissez un mot de passe solide.</p>'],
    ['10. Vos droits', `<p>Vous disposez d'un droit d'accès, de rectification, d'effacement, de limitation, de portabilité et d'opposition, ainsi que du droit de retirer votre consentement et de définir des directives sur le sort de vos données après votre décès. Écrivez à ${mail} ; nous répondons sous un mois. Une pièce d'identité peut être demandée en cas de doute raisonnable.</p>
      <p>Vous pouvez à tout moment modifier le profil de vos animaux, effacer votre historique, refuser les offres par e-mail et supprimer votre compte depuis l'appli : la suppression efface aussi le profil de vos animaux, vos favoris et votre contact Brevo.</p>
      <p>Vous pouvez introduire une réclamation auprès de la CNIL (${lien('https://www.cnil.fr/fr/plaintes', 'cnil.fr/plaintes')}).</p>`],
    ['11. Mineurs', `<p>La création d'un compte est réservée aux personnes de 15 ans et plus ; en dessous, l'accord d'un titulaire de l'autorité parentale est nécessaire. Les offres par e-mail ne sont proposées qu'aux personnes majeures.</p>`],
    ['12. Mises à jour et contact', `<p>Cette politique peut évoluer ; la date de mise à jour figure en bas de page, et un changement important vous sera signalé dans l'appli. Contact : ${mail} ou par courrier à ${ADRESSE}.</p>`],
  ]);
}

// ---------------------------------------------------------------- Conditions générales d'utilisation
export function pageCgu() {
  return page('Conditions d\'utilisation', `<strong>Conditions générales d'utilisation (CGU)</strong> de GREENPATTES Scan. L'application GREENPATTES Scan est éditée par ${ADRESSE} (voir les <a href="#/legal/mentions">mentions légales</a>). En l'utilisant, vous acceptez les présentes conditions, ainsi que la <a href="#/legal/confidentialite">politique de confidentialité</a> qui en fait partie. La version applicable est celle publiée dans l'appli.`, [
    ['1. Définitions', `<ul>
      <li><strong>Application</strong> : l'application web GREENPATTES Scan et ses services.</li>
      <li><strong>Éditeur</strong> : GREENPATTES.</li>
      <li><strong>Utilisateur</strong> : toute personne qui utilise l'Application.</li>
      <li><strong>Produits</strong> : produits pour animaux (aliments, friandises, soins et hygiène, litières, jouets et accessoires).</li>
      <li><strong>Score Santé</strong> : note sur 100 attribuée à un Produit selon la méthode publiée.</li>
      <li><strong>Bases de données</strong> : Open Pet Food Facts et Open Products Facts, bases ouvertes et collaboratives.</li>
      <li><strong>Profil</strong> : informations sur un animal saisies par l'Utilisateur.</li>
    </ul>`],
    ['2. Mission et indépendance', `<p>L'Application aide à comprendre la composition des produits pour animaux, à repérer ce qui peut ne pas convenir à un animal donné, et à comparer des produits d'une même catégorie.</p>
      <p>GREENPATTES exploite aussi la marketplace greenpattes.com. Pour garantir l'indépendance des analyses : <strong>les produits vendus sur greenpattes.com sont notés avec exactement les mêmes règles</strong> que les autres ; aucune marque ne peut payer pour modifier une note, une alerte ou un classement ; les offres GREENPATTES sont présentées comme telles et n'ont aucun effet sur les analyses ; le lien « Disponible sur GREENPATTES » n'apparaît que sur la fiche du produit scanné lui-même lorsqu'il est vendu sur le site, jamais sur les alternatives.</p>`],
    ['3. Fonctionnement', `<p><strong>3.1 Données des produits.</strong> Les fiches proviennent des Bases de données, alimentées par des contributeurs et des fabricants à partir des étiquettes. L'Éditeur ne réalise aucune analyse en laboratoire.</p>
      <p><strong>3.2 Méthode de notation.</strong> Le Score Santé est calculé par un algorithme qui applique une <a href="#/methode">méthode publique, sourcée et versionnée</a> (version ${rules.version}, provisoire). Chaque règle qui fait baisser une note cite sa source. Des règles de sécurité s'appliquent avant la note : substance signalée comme toxique pour l'espèce (note limitée à 10/100), additif non autorisé dans l'Union européenne (note limitée à 24/100), médicament vétérinaire (non noté), informations insuffisantes (« En cours d'analyse »).</p>
      <p><strong>3.3 Lecture du score.</strong> Excellent (75 à 100), Bon (50 à 74), Médiocre (25 à 49), Mauvais (0 à 24). Le Score Santé est une <strong>opinion</strong> fondée sur la méthode publiée et sur l'étiquette déclarée ; il ne tient compte ni des quantités données, ni de l'état de santé de l'animal, ni de son mode de vie. Une note faible ne signifie pas qu'un produit est impropre à l'usage. Les informations environnementales sont des faits déclarés (emballage, pays de fabrication, labels officiels) et ne font l'objet d'aucune note.</p>
      <p><strong>3.4 Profil de l'animal.</strong> Le Profil ne modifie jamais le Score Santé. Il sert à afficher des alertes de compatibilité (espèce, âge, allergies, sensibilités) et des produits dont l'étiquette annonce un usage correspondant aux besoins déclarés, sans conseil médical.</p>
      <p><strong>3.5 Alternatives et classements.</strong> Les alternatives sont choisies dans la même espèce et la même catégorie, puis triées uniquement par Score Santé ; les produits signalés comme ne convenant pas au Profil sont écartés. Les classements présentent les produits les plus scannés d'une catégorie, triés par Score Santé. Aucun fabricant ne paie pour y figurer. Un futur espace de marques partenaires sera séparé et signalé « Partenaire ». <a href="#/classement-explique">Comment nous classons</a>.</p>
      <p><strong>3.6 Offres.</strong> GREENPATTES peut vous proposer, dans l'Application et, si vous l'avez accepté, par e-mail, des offres de produits adaptées au profil de votre animal. Elles sont signalées comme des offres commerciales et ne modifient jamais le Score Santé, les alertes, les alternatives ni les classements.</p>
      <p><strong>3.7 Version Premium.</strong> Des fonctions payantes sont prévues (profils illimités, comparateur, alertes de rappel de produits). Elles seront régies par des conditions générales de vente présentées avant toute souscription (article 8).</p>`],
    ['4. Compte', `<p><strong>4.1 Création.</strong> Un compte est nécessaire pour utiliser l'Application (ouverture des comptes prochainement). Il s'appuie sur le compte client greenpattes.com : les clients de la boutique se connectent avec leurs identifiants habituels. Les informations demandées doivent être exactes et tenues à jour. L'accord pour recevoir des offres par e-mail est facultatif et n'est jamais une condition de création du compte. Un seul compte par personne, non partageable, réservé aux personnes de 15 ans et plus (en dessous, avec l'accord d'un titulaire de l'autorité parentale). Vous êtes responsable de la confidentialité de votre mot de passe et devez signaler sans délai tout usage frauduleux à ${mail}.</p>
      <p><strong>4.2 Suspension par l'Éditeur.</strong> En cas de manquement aux présentes conditions, l'Éditeur peut suspendre un compte après vous en avoir informé par e-mail avec le motif ; vous pouvez contester en répondant à ce message.</p>
      <p><strong>4.3 Suppression par l'Utilisateur.</strong> Vous pouvez supprimer votre compte à tout moment depuis l'Application, depuis votre espace client greenpattes.com ou en écrivant à ${mail}. Le profil de vos animaux, vos favoris et votre contact pour les e-mails sont supprimés avec lui.</p>
      <p><strong>4.4 Inactivité.</strong> Un compte sans connexion pendant 3 ans peut être supprimé, après un e-mail de prévenance.</p>`],
    ['5. Vos engagements', `<p>Vous vous engagez à utiliser l'Application conformément à la loi et aux présentes conditions. Sont notamment interdits : porter atteinte à la sécurité ou au fonctionnement du service (recherche de failles, contournement des protections, envoi massif de requêtes, logiciels malveillants) ; extraire de façon automatisée les notes, alertes et classements ; utiliser les notes, alertes ou classements à des fins commerciales ou publicitaires sans accord écrit de l'Éditeur, notamment pour dénigrer un produit ou un concurrent ; accéder aux données d'un autre utilisateur.</p>
      <p>Les données issues des Bases de données restent réutilisables selon leur licence (ODbL), indépendamment de ces restrictions.</p>`],
    ['6. Responsabilité de l\'Éditeur', `<p><strong>6.1 Nature des informations.</strong> Les informations affichées sont indicatives et générales. <strong>Elles ne remplacent pas l'avis d'un vétérinaire</strong> et ne constituent ni un diagnostic, ni un conseil médical, ni une recommandation d'achat. Ne retardez jamais une consultation à cause d'une information de l'Application. Pour un animal malade, allergique, en croissance, gestant ou sous traitement, demandez conseil à votre vétérinaire.</p>
      <p><strong>6.2 Composition des produits.</strong> L'Éditeur relaie les informations déclarées sur les étiquettes et saisies dans les Bases de données ; il n'en est pas la source et ne peut garantir leur exactitude ni leur actualité. Vérifiez toujours l'étiquette du produit que vous avez en main. Un fabricant qui conteste une fiche peut envoyer sa fiche technique complète : nous répondons sous 15 jours ouvrés (<a href="#/fabricants">droit de réponse</a>).</p>
      <p><strong>6.3 Évaluation des risques.</strong> L'Éditeur n'est pas une autorité scientifique. Les alertes et pénalités reposent sur les sources publiques citées (agences sanitaires, règlements européens, publications scientifiques, centres antipoison vétérinaires) ; elles ne constituent pas la preuve d'un effet sur un animal donné. L'Éditeur s'efforce de suivre l'évolution des connaissances et de la réglementation, sans pouvoir garantir l'intégration immédiate des dernières études.</p>
      <p><strong>6.4 Alternatives, besoins et classements.</strong> Les produits proposés ne sont pas garantis identiques au produit scanné ni disponibles chez un vendeur donné. L'usage annoncé par un fabricant (par exemple « stérilisé » ou « urinaire ») n'est pas vérifié par l'Éditeur.</p>
      <p><strong>6.5 Accès au service.</strong> L'Application est accessible gratuitement, sans garantie de disponibilité permanente : elle peut être interrompue pour maintenance, mise à jour ou en cas d'indisponibilité des hébergeurs, des Bases de données ou du réseau. Les données gardées sur votre téléphone peuvent être perdues si vous effacez les données de votre navigateur.</p>
      <p><strong>6.6 Liens externes.</strong> Les liens vers des sources ou des sites tiers relèvent de leurs éditeurs, sur lesquels GREENPATTES n'a aucun contrôle.</p>
      <p><strong>6.7 Limites.</strong> L'Éditeur ne saurait être tenu responsable d'un dommage indirect ni d'un choix fait sur la seule base de l'Application, sauf faute lourde ou intentionnelle de sa part, et sans préjudice des droits que la loi vous garantit en tant que consommateur.</p>`],
    ['7. Propriété intellectuelle', `<p>Le nom et le logo GREENPATTES, les illustrations, les textes, la méthode de notation dans sa présentation et le code de l'Application appartiennent à GREENPATTES. Vous disposez d'un droit d'usage personnel, non exclusif et non cessible pendant l'utilisation de l'Application. Toute reproduction ou réutilisation sans autorisation écrite est interdite, à l'exception des données des Bases de données, qui restent sous licence ODbL (${rules.mentions.odbl.replace('Données : ', '')}), et des photos de produits, sous licence CC-BY-SA.</p>`],
    ['8. Version Premium (à venir)', '<p>Aucun paiement n\'est possible dans l\'Application à ce jour. Lorsque la version Premium sera proposée, ses conditions générales de vente préciseront avant toute souscription : le prix toutes taxes comprises, la durée et la reconduction, le rappel envoyé avant chaque reconduction, votre droit de rétractation de 14 jours, et la possibilité de résilier en ligne en trois clics, à tout moment, par une fonction « Résilier votre contrat » facile d\'accès.</p>'],
    ['9. Dispositions générales', '<p><strong>Modification.</strong> Ces conditions peuvent évoluer ; la date de mise à jour figure en bas de page et un changement important sera signalé dans l\'Application. <strong>Divisibilité.</strong> Si une clause est déclarée nulle, les autres restent applicables. <strong>Tolérance.</strong> Le fait de ne pas se prévaloir d\'une clause ne vaut pas renonciation. <strong>Droit applicable.</strong> Droit français, sans vous priver des dispositions plus protectrices du pays de votre résidence habituelle.</p>'],
    ['10. Réclamations et litiges', `<p><strong>Réclamation.</strong> Adressez d'abord votre réclamation à ${mail} ou par courrier à ${ADRESSE}.</p>
      <p><strong>Médiation.</strong> À défaut de solution amiable, vous pouvez recourir gratuitement à un médiateur de la consommation (articles L611-1 et suivants du Code de la consommation), après une réclamation écrite préalable et dans un délai d'un an à compter de celle-ci. Le médiateur compétent est celui désigné dans les conditions générales de vente de greenpattes.com.</p>
      <p><strong>Tribunaux.</strong> En tant que consommateur, vous pouvez saisir la juridiction du lieu de votre domicile ou celle du siège de GREENPATTES, conformément à la loi.</p>`],
  ]);
}
