# Backlog GREENPATTES Scan

Ordre décidé par Chloé le 17/12/2026 :
1. **Phase A — Terminer l'application** (étapes 1 à 3 ci-dessous, **objectif 31 décembre 2026**, décision de Chloé du 17/12), puis **validation par Chloé**, qui guide Fred sur le design et teste chaque nouvelle fonctionnalité.
2. **Phase B — Après la validation** : Fred finalise le module PrestaShop et l'adapte à la boutique ; Chloé l'installe sur la préproduction, vérifie, puis la production ; l'appli bascule sur les vrais comptes.
3. **Phase C — Applications** : Chloé crée et paie les comptes Apple et Google ; Fred transforme l'appli en vraie application App Store et Google Play.

Prendre toujours la première tâche non cochée. Une tâche n'est cochée que lorsqu'elle respecte la « Définition de fini » de `CLAUDE.md`.

## Étape 0 — Fondations (16–18 décembre)
- [x] Projet Vite + PWA (manifest, icônes à partir du logo GREENPATTES, service worker), scripts `dev`, `build`, `test`, `lint:textes`, `shots` (captures Playwright 390 px et 1280 px)
- [x] Déploiement GitHub Pages par GitHub Actions ; noter l'adresse publique dans `JOURNAL.md` — https://greenpattes-marketplace.github.io/greenpattes-scan/
- [x] `src/scoring/rules.js` : méthode complète et sourcée (voir `docs/cahier-des-charges.md` et `docs/cadre-juridique.md`) — grilles par famille, référentiels par espèce, additifs, substances toxiques par espèce avec source de chaque entrée, version `1.0-provisoire`
- [x] `src/scoring/engine.js` + tests : règles de sécurité (toxique pour l'espèce → alerte et score plafonné, non adapté à l'espèce, médicament non noté, additif interdit, données insuffisantes → « En cours d'analyse »), grilles des 4 familles, compatibilité avec le profil (âge, allergies), informations environnementales factuelles
- [x] `lint:textes` : script qui échoue si un mot interdit du tableau Vocabulaire apparaît dans `src/`

## Étape 1 — Le cœur (jusqu'au 24 décembre)
- [x] Accueil fidèle à la maquette : choix de l'animal actif, bouton Scanner, derniers scans
- [x] Scanner caméra (BarcodeDetector puis ZXing), saisie manuelle du code en secours, lampe torche si disponible
- [x] Lecture produit Open Pet Food Facts puis Open Products Facts, normalisation des données, cache local
- [x] Fiche produit : score Santé, niveau et couleur doublée d'un mot, décomposition par critère, points forts et faibles expliqués, alertes, informations environnementales factuelles, sources, mentions obligatoires
- [x] Profils d'animaux (espèce, âge, poids, stérilisation, allergies) : 1 profil en gratuit, stockage local
- [x] Barre du haut : logo GREENPATTES (retour accueil), favoris (étoile), classements, menu ⋯ (Compte, Aide, Méthode, Comment nous classons, pages légales)
- [x] Onglet Scanner : caméra, saisie du code, **recherche par nom ou marque** tolérante aux fautes (gratuite au lancement « offerte pendant le lancement », Premium ensuite)
- [x] Accueil : explication de l'appli, du score et des critères (points clés), historique des scans
- [x] Avertissement sur chaque fiche : informations issues de bases ouvertes, erreurs possibles ; « Vous êtes fabricant ? Envoyez votre fiche technique complète » (contact@greenpattes.com, droit de réponse 15 jours ouvrés)
- [x] Intro en 3 écrans (Bienvenue, Analyse des produits, Recommandations) puis création du profil de l'animal et du compte ; acceptation des conditions d'utilisation ; « Plus tard » possible (RGPD : compte facultatif)
- [x] Mes animaux : questionnaire complet en 4 étapes (identité, âge et silhouette, mode de vie, santé et sensibilités) et alertes de compatibilité pour aliments, soins, litières et jouets ; Premium mis en avant pour plusieurs animaux
- [x] Mes animaux : recommandations = produits dont l'étiquette annonce l'usage correspondant aux besoins déclarés (stérilisé, surpoids, digestion, urinaire, peau…), triés par score, sans conseil médical, rappel vétérinaire
- [x] Classements : produits par catégorie et espèce, triés par score
- [x] Comptes dans l'appli — **compte obligatoire** (décision du 17/12) : après l'intro, écran « Créer mon compte / J'ai déjà un compte » ; inscription (prénom, nom, e-mail, mot de passe, case CGU, **case d'accord séparée et non précochée pour les offres par e-mail, réservée aux 18 ans et plus**), connexion (mot de passe enregistrable par le téléphone), mot de passe oublié, « Mon compte » (prénom, e-mail, accord offres modifiable, déconnexion, **suppression du compte**). **Avant le module (phase B)** : tout le parcours fonctionne avec une API simulée dans l'appli (`src/app/compte-api.js`, même contrat que l'action API du module), bandeau discret « Version de démonstration : compte enregistré sur ce téléphone uniquement » ; la bascule vers le vrai module se fera par un seul réglage (adresse de l'API). Connexion Google « Bientôt » (si Google est proposé, « Se connecter avec Apple » sera exigé sur l'App Store)
- [x] Alternatives mieux notées : même catégorie, même espèce, triées par note uniquement
- [x] Fiche « médicament vétérinaire » sans note ; fiche « En cours d'analyse » avec invitation à ajouter le produit
- [x] Pages : Méthode (publique, sourcée), Comment nous classons, Mentions légales, Confidentialité, CGU, Contact fabricants (droit de réponse sous 15 jours ouvrés)
- [x] Historique (30 derniers scans) et favoris

## Étape 1 bis — Premium (demande de Chloé du 17/12, prêt pour le 31/12)
- [x] Premium côté serveur : Edge Functions Supabase (`supabase/functions/`) — création de session Stripe Checkout (abonnement mensuel 1,99 € ou annuel 14,99 € TTC), webhook Stripe (signature vérifiée) qui enregistre le statut dans une table `abonnements` (UE), lecture du statut Premium du compte connecté, lien vers le portail client Stripe (résiliation) ; migrations SQL ; workflow GitHub Actions de déploiement (secret `SUPABASE_ACCESS_TOKEN` posé par Chloé) ; tests des fonctions avec une doublure de Stripe ; tout fonctionne en **mode test Stripe** tant que Chloé n'a pas posé ses clés réelles
- [x] Premium côté appli : page Premium (avantages, prix TTC mensuel et annuel, économie de l'annuel), parcours « S'abonner » → CGV Premium → case accès immédiat et renonciation à la rétractation (non précochée) → bouton « S'abonner et payer » → Stripe Checkout → retour « Bienvenue dans Premium » ; « Mon compte » : statut, date de renouvellement, **« Résilier votre contrat » en 3 clics maximum** (portail Stripe) ; avantages débloqués : profils d'animaux illimités, historique et favoris illimités, recherche ; écrans de démonstration clairement marqués tant que le paiement est en mode test
- [x] Comparateur de produits (Premium) : 2 à 3 produits côte à côte (score, critères, alertes pour l'animal), depuis la fiche et les favoris
- [x] Alertes de rappel de produits (pour tous depuis le 21/12, Premium avant) : produits des favoris et de l'historique comparés aux rappels publiés sur RappelConso (données publiques officielles), alerte dans l'appli avec lien vers la fiche officielle de rappel
- [x] Page « Conditions générales de vente Premium » (prix, durée, reconduction, rappel avant reconduction, rétractation et renonciation, résiliation, médiation) dans le menu et au moment de l'achat ; e-mail de confirmation et rappel avant reconduction annuelle (Stripe)
- [ ] À faire par Chloé (noté dans le journal, ne bloque pas le développement en mode test) : ouvrir le compte Stripe de GREENPATTES ; poser les clés Stripe et le secret du webhook dans les secrets Supabase ; poser `SUPABASE_ACCESS_TOKEN` dans les secrets GitHub ; pour l'ajout de produits : clé d'une IA de vision et clé Brevo dans les secrets Supabase, et son accès à l'écran de validation

## Étape 2 — Lien GREENPATTES et base de produits (25 – 28 décembre)
- [x] **Ajout d'un produit par les utilisateurs** (décision de Chloé du 17/12, prêt pour le 31/12) — remplit la base grâce aux utilisateurs :
  - produit introuvable ou « En cours d'analyse » → bouton « Ajouter ce produit » : 3 photos guidées (face avant, composition et constituants analytiques, code-barres ou emballage), avec conseils de prise de vue, compression dans l'appli, envoi vers Supabase Storage (UE) ;
  - accord de l'utilisateur au moment de l'envoi : photos publiées sous licence CC-BY-SA et données sous licence ODbL (comme Open Pet Food Facts), case non précochée ; rappel de ne photographier que le produit ;
  - analyse : une IA de vision lit l'étiquette (nom, marque, espèce, famille, ingrédients, constituants analytiques, additifs) dans une Edge Function Supabase (clé de l'IA posée par Chloé dans les secrets Supabase ; sans clé, la fiche passe en saisie manuelle) ; le moteur calcule le score avec exactement les mêmes règles ;
  - **validation humaine avant publication** (base factuelle, cadre juridique) : écran de validation protégé pour Chloé (photos à côté des informations lues, corrections possibles, « Publier » ou « Refuser » en un clic) ; les informations lues par IA sont signalées comme telles jusqu'à validation ;
  - publication : la fiche devient disponible pour tous au scan du code-barres (base Supabase consultée avant les bases ouvertes), avec la mention de la contribution ; partage des données avec Open Pet Food Facts / Open Products Facts prévu (licence ODbL) ;
  - **e-mail à l'utilisateur** quand sa fiche est publiée (ou refusée, avec la raison), envoyé par Brevo depuis l'Edge Function (clé Brevo posée par Chloé dans les secrets Supabase) ; suivi « Mes contributions » dans « Mon compte » ;
  - limites anti-abus (nombre d'envois par compte et par jour), photos refusées supprimées, photos d'origine supprimées après publication sauf celles retenues pour la fiche ;
  - tests : Edge Functions avec doublures de l'IA et de Brevo ; parcours complet en captures 390 px
- [x] Base de produits GREENPATTES : à partir du catalogue public de greenpattes.com (lecture seule), les produits dont la page publie la composition et les constituants analytiques sont analysés avec exactement les mêmes règles et consultables dans l'appli (recherche, classements, fiche), avec le code-barres quand il est affiché ; sinon, fiche « En cours d'analyse »
- [x] Catalogue GREENPATTES : récupération nocturne du catalogue public de greenpattes.com (nom, marque, lien, prix) par GitHub Actions → JSON publié avec l'appli ; correspondance marque + nom
- [x] Encart « Disponible sur GREENPATTES · Voir le produit » sur la fiche du produit scanné uniquement
- [x] Écran « Reconnaissance par photo : bientôt » propre (décision de Chloé du 16/12 : V1 au code-barres seulement ; l'IA de vision sera décidée le 4 janvier)

## Étape 3 — Finition et vérification (29 – 31 décembre)
- [x] Relecture indépendante complète par un sous-agent (parcours réel sur mobile, 20 produits variés de toutes espèces et familles), corrections — faite le 17/12 (35 produits) puis contre-vérifiée ; à refaire le 30 et le 31/12 sur l'appli déployée
- [x] Contrôle juridique : `lint:textes`, mentions, page Méthode, ODbL, aucune note environnementale — contrôle automatique ajouté (`test/juridique.test.js`), à rejouer le 31/12
- [x] Performance (fiche en moins de 2 s), accessibilité (contrastes, libellés), installation PWA iPhone et Android — audit automatique `npm run a11y` (axe-core, WCAG 2.1 AA) ; installation à confirmer par Chloé sur ses téléphones
- [x] Rapport final pour Chloé : adresse de l'appli, ce qui marche, captures, ce qui reste « Bientôt », **liste de ce qu'elle doit vérifier pour valider l'application** — dans `JOURNAL.md` (31/12), captures dans `docs/rapport-phase-a/`

## Phase B — Après la validation de Chloé : module PrestaShop et vrais comptes
**Ne commencer cette phase qu'après la validation écrite de Chloé, notée dans `JOURNAL.md`.** Tant qu'elle n'a pas validé, une fois la phase A finie : corriger ce qu'elle signale, puis améliorer l'appli (finition visuelle, textes, performance, accessibilité, couverture des produits), une amélioration vérifiée à la fois, notée dans le journal.

- [ ] Terminer le module PrestaShop 9.0.3 `greenpattesscan` et l'adapter à la boutique de Chloé (premier jet déjà dans `prestashop/greenpattesscan`) :
  - suppression du compte depuis l'appli (action API `suppression`, mot de passe redemandé, efface compte client, profils, favoris et contact Brevo) ;
  - Brevo : clé API saisie par Chloé dans la page de configuration du module (jamais dans le dépôt), identifiant de liste « GREENPATTES Scan » ; à l'inscription et à chaque mise à jour des profils, contact créé ou mis à jour (attributs : prénom, espèce, âge, besoins de l'animal, accord offres oui/non) ; ajout à la liste seulement si l'accord offres est donné (18 ans et plus) ; e-mail de bienvenue (modèle Brevo choisi par Chloé dans la configuration) ; retrait de l'accord et suppression répercutés ; si la clé est absente, le module fonctionne sans Brevo ;
  - action API `consentement` (changer son accord offres depuis l'appli) ;
  - tests : `npm run test:module` étendu avec des doublures des classes PrestaShop (Customer, Db, Configuration, Validate) pour tester chaque action de l'API de bout en bout (inscription, connexion, mauvais mot de passe, limitation, jeton, données, suppression, Brevo appelé ou non selon l'accord) ; `php -l` sur tous les fichiers ;
  - `npm run module:zip` produit `greenpattesscan.zip` installable (dossier `greenpattesscan` à la racine du zip) ; le zip est publié comme artefact du workflow GitHub Actions ;
  - notice `docs/notice-module-prestashop.md` finalisée pas à pas (installation préproduction, réglages, Brevo, vérifications) ;
  - le test sur un vrai PrestaShop est fait par Chloé sur sa préproduction : une fois tout le reste fini et vérifié, cocher la tâche et noter sous « À faire par Chloé » : installer le zip sur la préproduction et envoyer l'adresse de l'API.
- [ ] À faire par Chloé : installer le zip sur la préproduction, vérifier, puis sur la production ; envoyer l'adresse de l'API
- [ ] Bascule de l'appli sur l'API du module (retrait du bandeau « démonstration »), test de bout en bout sur la préproduction puis la production

## Phase C — Applications App Store et Google Play (début janvier 2027)
- [ ] À faire par Chloé : comptes Apple Developer (99 $/an) et Google Play Console (25 $), au nom de GREENPATTES
- [ ] Emballage natif avec Capacitor (iOS et Android) : scanner natif (ML Kit / AVFoundation), icônes et écrans de démarrage, liens profonds, build par GitHub Actions
- [ ] Conformité stores : suppression du compte dans l'appli, fiche « Confidentialité » Apple et « Sécurité des données » Google, captures et textes des fiches, compte de démonstration pour la relecture Apple

## Plus tard
- [ ] Reconnaissance par photo (Edge Function Supabase + IA de vision, clé posée par Chloé, quota 10/mois en gratuit) — si Chloé valide le 4 janvier
- [ ] Premium dans les applications des stores : achat intégré Apple / Google ou lien vers le paiement web (commissions : voir le journal du 17/12)
- [ ] Espace « Marques partenaires » (mention « Partenaire », note minimale 50/100, aucun effet sur les notes)
