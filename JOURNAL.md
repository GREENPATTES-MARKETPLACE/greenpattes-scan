# Journal de Fred

## 16 décembre 2026 — mise en place
- Dépôt privé `GREENPATTES-MARKETPLACE/greenpattes-scan` créé et relié à Claude.
- Ajout des consignes (`CLAUDE.md`), du cahier des charges, du cadre juridique et du backlog.
- Brouillon de règles de notation dans `src/scoring/rules.js` (à compléter avec les sources et sans note environnementale).

### À faire par Chloé
- [x] Accès réseau du code : Open Pet Food Facts, Open Products Facts et greenpattes.com joignables (vérifié le 16/12).
- [x] Supabase : organisation GREENPATTES (formule gratuite) et projet `greenpattes-scan` créés le 16/12, région Paris (eu-west-3), URL https://lccrgjnncdzarxyfuxgi.supabase.co. Pas utilisé par la V1 du 4 janvier.
- Décision du 16/12 : V1 au code-barres seulement. Clé d'IA de vision : décision le 4 janvier.
- [ ] Stripe (mi-janvier).

## 16 décembre 2026 (après-midi) — Étape 0 : fondations

### Fait
- Projet Vite 6 + PWA : manifest, service worker généré au build (pré-cache, hors ligne), icônes 192/512/maskable/Apple produites à partir du logo carré de greenpattes.com (`npm run icons`), polices Poppins et Inter hébergées dans l'appli. Scripts `dev`, `build`, `test`, `lint:textes`, `shots`, `icons`.
- Accueil provisoire aux couleurs de la marque (choix de l'espèce mémorisé, lecture du score, mentions obligatoires). Le bouton Scanner indique que le scanner arrive (tâche de l'étape 1).
- `src/scoring/rules.js` version `1.0-provisoire` : 44 sources publiques (FEDIAF, NRC, EFSA, règlements UE, publications vétérinaires), chaque règle pénalisante pointe vers sa source ; référentiels des 11 espèces ; grilles des 5 familles (total 100) ; substances toxiques par espèce ; additifs en classes « à surveiller / à limiter » ; informations environnementales **factuelles** (le bloc « Impact planète A–E » du brouillon est supprimé) ; plus aucune mention de « comité vétérinaire ».
- `src/scoring/engine.js` : règles de sécurité (toxique → plafond 10, non adapté à l'espèce, médicament non noté, additif non autorisé → plafond 24, données insuffisantes → « En cours d'analyse »), grilles, compatibilité avec le profil (espèce, allergies, âge minimum), faits environnementaux. Aucune valeur en dur.
- `npm run lint:textes` : échoue sur tout mot du tableau Vocabulaire dans `src/`, `public/`, `index.html`.
- `.github/workflows/deploy.yml` : tests + vocabulaire + build + publication GitHub Pages.

### Vérifié
- `npm test` : 31 tests verts (moteur, règles de sécurité, sources, vocabulaire). `npm run build` sans avertissement. `npm run lint:textes` conforme.
- Captures 390 px et 1280 px regardées : pas de débordement, contrastes lisibles (pastilles de niveau en texte foncé sur fond teinté + point de couleur).
- En CI (GitHub Actions) : tests, vocabulaire et build passent ; seule l'étape Pages échoue car Pages n'est pas activé.
- Relecture indépendante par un sous-agent (accueil + 30 produits fictifs) : 17 remarques, corrigées : fausses alertes « pépins de raisin » et « beurre de cacao », verdict de compatibilité affiché à tort sur une fiche sans score, score qui variait selon le profil, « destiné à le chien », notes trop généreuses (muesli lapin, graines perruche, cobaye sans vitamine C, litière parfumée, jouet en vinyle), points forts contradictoires avec un plafond, protéines élevées pénalisées, emballage pris pour la matière du produit, familles mal reconnues, allergies sensibles à la casse, 11 espèces sur l'accueil, mise en page 1280 px.

### Décisions
- Le score ne dépend jamais du profil (cahier des charges) : la contre-indication propre à l'espèce du profil (ex. litière agglomérante et lapin) s'affiche dans « Compatibilité avec [nom] ».
- Un nutriment sous le minimum de référence (ou un mélange de graines, ou l'absence de vitamine C chez le cobaye) plafonne la qualité nutritionnelle à 40 % du maximum.
- Pas de maximum pénalisant pour les protéines des carnivores (la FEDIAF ne fixe que des minimums).
- Xylitol retiré pour le chat, le furet et l'oiseau ; perméthrine retirée pour les reptiles ; sulfate de cuivre retiré pour les poissons : base factuelle insuffisante.
- Polices hébergées dans l'appli plutôt que chez Google (RGPD).
- Titres scientifiques anglais contenant « poisoning » cités tels quels en source (liste blanche du contrôle de vocabulaire) ; les alertes affichent un nom court de source (ex. « Khan et al. (2014) »).
- `npm run shots` utilise le Playwright préinstallé de l'environnement de développement (pas en dépendance du projet).

### Prochaine tâche
- Étape 1 : accueil, scanner, lecture Open Pet Food Facts / Open Products Facts, fiche produit.

### À faire par Chloé
- [ ] **Activer GitHub Pages** : dépôt `greenpattes-scan` › Settings › Pages › Build and deployment › Source : « GitHub Actions ». Attention : pour un dépôt **privé**, GitHub Pages demande une offre payante de l'organisation (GitHub Team). Deux options, à toi de choisir : passer le dépôt en public (le code ne contient aucun secret), ou souscrire l'offre. Je ne fais ni l'un ni l'autre. Une fois fait, relance « Déploiement GitHub Pages » dans l'onglet Actions (ou attends la prochaine séance) ; l'adresse sera `https://greenpattes-marketplace.github.io/greenpattes-scan/`.
- [ ] (Conseillé) Faire relire `src/scoring/rules.js` (sources et seuils) par un vétérinaire ou un nutritionniste avant le lancement ; la méthode reste marquée « provisoire ».

## 16 décembre 2026 (fin d'après-midi) — Étape 1 : accueil, scanner, données, fiche

### Fait
- **Accueil** : choix de l'animal actif (11 espèces, mémorisé), bouton « Scanner un produit », « Saisir le code-barres », 5 derniers scans avec score, lecture du score, mentions.
- **Scanner** : caméra arrière, `BarcodeDetector` quand il existe, sinon `@zxing/browser` chargé à la demande ; contrôle de la clé du code-barres ; vibration ; lampe torche si l'appareil la propose ; saisie manuelle (espaces acceptés, messages distincts selon l'erreur) ; messages clairs si la caméra est refusée ou absente ; caméra coupée en quittant l'écran.
- **Données** : Open Pet Food Facts puis Open Products Facts, normalisation (analyse « crude-* » ou classique, nouveau format `nutrition`, entités HTML décodées, valeurs aberrantes écartées, mentions parasites retirées des ingrédients), cache local d'une semaine (80 produits), message « Connexion impossible » + Réessayer.
- **Fiche produit** : anneau de score + mot du niveau, phrase « Score Santé : X/100 selon la méthode… », alertes, « Compatibilité avec [animal] », détail par critère avec jauges, points forts/faibles et lien vers chaque source, « Emballage et origine » (faits seulement), liste des sources, mentions obligatoires, lien vers la fiche d'origine. Fiches « Médicament vétérinaire : non noté » et « En cours d'analyse » (avec ce qui manque et invitation à compléter la fiche ouverte).

### Vérifié
- `npm test` : 41 tests verts (dont 3 fiches réelles enregistrées dans `test/fixtures`). `npm run build` sans avertissement. `npm run lint:textes` conforme.
- Scanner testé de bout en bout dans Chromium avec une caméra simulée filmant un vrai code EAN-13 : ZXing le lit et ouvre la bonne fiche. (`BarcodeDetector` et la lampe ne sont pas testables ici : à essayer sur un vrai téléphone.)
- Captures 390 px et 1280 px regardées (accueil, saisie, fiches notée / en cours d'analyse / inconnue). Pas de débordement, y compris avec de longs noms dans l'historique.
- Hors ligne : une fiche déjà vue se recharge sans réseau.
- Deuxième relecture indépendante (29 fiches de vrais produits, 20 codes) : corrigé le débordement de l'accueil, viandes au pluriel et « pork » non reconnues, score qui changeait avec l'espèce choisie, ingrédients parasites, analyse invraisemblable (protéines à 2,7 %) notée 0 au lieu d'« En cours d'analyse », collier et spray classés « Alimentation », mots anglais non traduits, formulation propylène glycol (texte américain = interdiction, pas « toxique »), classement des additifs présenté comme celui de l'EFSA (désormais « par la méthode GREENPATTES Scan, d'après… »), source du sucre pour les herbivores, page blanche hors ligne au rechargement, zones à toucher trop petites, jauges colorées selon chaque critère, vignette de secours.

### Décisions
- Pas de maquette dans le dépôt : j'ai suivi la charte de `CLAUDE.md` (Poppins/Inter, #006D6D, #F2FAF6, #A4E6C3, couleurs de score). Si Chloé a la maquette « GREENPATTES Scan » en image ou PDF, la déposer dans `docs/maquette/` : j'alignerai les écrans dessus.
- Une substance toxique pour l'espèce du **produit** plafonne le score ; pour l'espèce du **profil** seulement (ex. friandise pour chien et profil chat), elle apparaît en alerte dans « Compatibilité », sans changer le score (cahier des charges : même score pour tous).
- Les deux classes d'additifs s'affichent « à surveiller (vigilance renforcée) » et « à surveiller (vigilance modérée) ».
- Les images des produits viennent des serveurs Open Food Facts ; dans mon environnement de travail elles sont bloquées (les captures montrent la vignette patte), mais elles s'affichent chez les utilisateurs.

### Restes connus (prochaines séances)
- Friandises avec céréales en premier et ingrédients vagues : 65 « Bon », un peu généreux ; à revoir avec la page Méthode.
- Les noms de produits sont affichés tels que saisis dans les bases ouvertes (minuscules, fiches techniques entières).

### Prochaine tâche
- Profils d'animaux (espèce, âge, poids, stérilisation, allergies), puis recherche par nom, alternatives, pages légales, historique et favoris.

### À faire par Chloé
- [ ] **Toujours bloquant : activer GitHub Pages** (voir l'entrée précédente). Sans cela, l'appli n'a pas d'adresse publique.
- [ ] (Facultatif) Ajouter `images.openpetfoodfacts.org` et `images.openproductsfacts.org` à l'accès réseau du code, pour que mes captures montrent les photos des produits.

## 16 décembre 2026 (soir) — Dépôt public
- Décision de Chloé : pas d'offre payante GitHub ; le dépôt passe en **public** pour héberger l'appli gratuitement sur GitHub Pages.
- Ajout de `LICENCE.md` (tous droits réservés, sauf données ODbL) et d'une mention dans le README.
- Historique du dépôt vérifié avant la bascule : aucune clé ni aucun mot de passe.
- Mon accès GitHub ne permet pas de modifier les réglages du dépôt : la bascule et l'activation de Pages sont à faire par Chloé.

### À faire par Chloé
- [x] Settings › General › Danger Zone › Change visibility › Make public (fait le 16/12).
- [x] Settings › Pages › Source : « GitHub Actions » (fait le 16/12).

## 16 décembre 2026 (soir) — Appli en ligne
- **Adresse publique : https://greenpattes-marketplace.github.io/greenpattes-scan/**
- Déploiement GitHub Actions réussi (tests, vocabulaire, build, publication). Page d'accueil et manifest répondent (HTTP 200, titre « GREENPATTES Scan », manifest valide).
- Limite : mon environnement de travail ne peut pas ouvrir `*.github.io` dans le navigateur de test ; les relectures de l'appli déployée se font pour l'instant sur la même version construite localement.

### À faire par Chloé
- [ ] (Conseillé) Ajouter `greenpattes-marketplace.github.io` à l'accès réseau du code (claude.ai › Paramètres), pour que les relectures testent directement l'appli en ligne.

## 16 décembre 2026 (soir) — Barre de navigation et profils d'animaux (demande de Chloé)
### Fait
- **Barre de navigation du bas**, proposition A « sobre » parmi les trois maquettes de Chloé. Ce choix garde un libellé sous chaque icône, alors que la B le cache sur les onglets inactifs. C'est aussi le plus proche des barres natives iOS et Android ; les pilules flottantes et onglets doux font « interface générée ». Onglets : Accueil, Scanner, Mes animaux.
- **Refonte visuelle** pour un rendu d'appli native, pas de site généré :
  - barre verte compacte avec le logo ;
  - cartes à filet fin, sans ombres ni dégradés ;
  - textes courts ;
  - plus de bandeau d'accroche ni de carte « Lire le score » sur l'accueil ;
  - colonne mobile centrée sur ordinateur ;
  - barre de titre opaque, avec une séparation qui n'apparaît qu'au défilement.
- **Accueil** :
  - carte de l'animal actif ;
  - derniers scans, avec une icône si un point est à vérifier pour l'animal ;
  - quand l'historique est vide, invitation à scanner.
- **Mes animaux** (tâche du backlog) :
  - nom, espèce, âge en ans ou en mois (virgule acceptée), poids, stérilisation et 10 allergies ;
  - 1 animal en gratuit ; au-delà, la mention « Bientôt : Premium » s'affiche ;
  - modification et suppression ;
  - stockage sur le téléphone uniquement, sans compte.
- **Fiche** :
  - bandeau « Un point à vérifier pour [nom] » sous le score quand la compatibilité signale un problème ;
  - le bouton retour ne fait jamais sortir de l'appli ;
  - noms de produits nettoyés (fiches techniques collées au nom).
- **Moteur** : prise en compte du stade de vie annoncé sur l'étiquette (chaton/chiot/junior, adulte, senior), selon l'âge du profil.
### Vérifié
- 43 tests, build et vocabulaire OK.
- Captures 390 px et 1280 px de tous les écrans, sans débordement ni erreur.
- Relecture indépendante (œil de designer mobile) : 14 remarques, toutes corrigées, dont la saisie du code cachée sous la barre de navigation, « 1,5 an » enregistré comme 15 ans, le champ en erreur caché sous la barre de titre, le retour qui sortait de l'appli et l'onglet actif sur la fiche.
### Décision
- La mention « Données : (c) contributeurs… » garde l'écriture « (c) » imposée par `CLAUDE.md`.
### Prochaine tâche
- Recherche par nom ou marque.

## 16 décembre 2026 (soir) — Refonte visuelle inspirée des applis de scan (demande de Chloé)
- Chloé trouvait l'accueil vide et peu explicite ; le mot « Scan » en haut et le fond du scanner n'étaient pas aux couleurs GREENPATTES. Elle a demandé de s'inspirer de Yuka, adapté à GREENPATTES et aux animaux.
- Repris des applis de scan (sans copier logo ni charte) :
  - l'historique comme cœur de l'accueil, avec une pastille de couleur, « 98/100 » et le mot du niveau en couleur ;
  - la fiche en « Points d'attention / Points forts », un critère par ligne, dépliable.
- 11 illustrations d'espèces dessinées aux couleurs de la marque (`src/animaux-illus.js`). Elles servent à :
  - l'avatar de l'animal ;
  - le choix de l'espèce en tuiles ;
  - le bandeau d'accueil, avec l'espèce de l'animal au centre ;
  - la vignette des produits sans photo.
- Accueil sans historique : en-tête vert avec la rangée d'animaux, la question « Ce produit convient-il à [nom] ? », le bouton accent « Scanner un produit », puis « Comment ça marche » en 3 étapes et les 5 familles analysées.
- Scanner : fond vert GREENPATTES, cadre et faisceau vert clair ; conseils de scan (celui sur la lampe seulement si l'appareil en a une).
- Quand le produit ne convient pas à l'animal, un encadré rouge « Ne convient pas à [nom] » s'affiche juste sous le score, avec les raisons. Le score, lui, ne change pas (cahier des charges). L'historique le rappelle aussi.
- Relecture indépendante : 12 remarques, corrigées. Points principaux :
  - verdict « Excellent » trompeur pour un animal incompatible ;
  - « En cours d'analyse » précisé en « informations manquantes », et « Produit introuvable » pour un code inconnu ;
  - textes des additifs raccourcis, avec une puce rouge pour la vigilance renforcée ;
  - palette des illustrations harmonisée (cheval, poisson, oiseau, tortue en vert) et chinchilla, hamster et cobaye rendus distincts ;
  - allergies et stérilisation visibles dans « Mes animaux » ;
  - noms en majuscules et quantités normalisés ;
  - icône feuille remplacée par un colis (pas d'allusion écologique).
- Vérifié : 43 tests, build, vocabulaire, captures 390/1280 px de tous les écrans.

## 16 décembre 2026 (nuit) — Parcours complet demandé par Chloé
### Décisions de Chloé
- Comptes dès le 4 janvier, stockés dans PrestaShop 9 via un module dédié.
- Recherche par nom gratuite au lancement, puis Premium.
- Besoins de santé déclarés, sans conseil médical.
- Le tout est noté dans le cahier des charges.
### Fait
- **Intro en 3 écrans** au premier lancement (Bienvenue, Analyse des produits, Recommandations), avec illustrations, glissement du doigt et « Passer ». Elle mène ensuite à la création du profil de l'animal, puis au scanner.
- **Barre du haut verte** : logo (retour à l'accueil), favoris, classements et menu ⋯. Le menu ⋯ donne accès à :
  - Mon compte (Bientôt) ;
  - l'aide (questions fréquentes), la méthode et « Comment nous classons » ;
  - « Vous êtes fabricant ? » et « Revoir la présentation » ;
  - les pages légales (Bientôt).
- **Favoris** : étoile sur la fiche et page « Mes favoris ».
- **Classements** : 9 catégories par espèce, les produits les plus scannés en France triés uniquement par score, mis en cache une journée.
- **Recherche par nom** depuis l'onglet Scanner, dans les deux bases, avec la mention « Premium · offert pendant le lancement ».
- **Accueil** : carte « Comprendre le score Santé » (échelle et points clés) et lien vers la méthode.
- **Pages** : Méthode (générée depuis `rules.js`, avec toutes les sources), Comment nous classons, Aide, Fabricants (adresse de contact publique du site, réponse sous 15 jours ouvrés).
- **Fiche** : avertissement « informations issues de bases ouvertes, erreurs possibles », lien fabricants et étoile favori.
- **Premium** : page de présentation (profils illimités, recherche, synchronisation, comparateur, alertes de rappel), « Bientôt disponible ». « Mes animaux » renvoie vers cette page quand on veut un deuxième animal.
### Vérifié
- 43 tests, build et vocabulaire OK.
- Parcours complet en 390 px sans erreur ni débordement : intro, profil, scanner, recherche, fiche, favori, accueil, menu, favoris, classements, méthode, Premium, Mes animaux.
### Reste (prochaines séances)
- Besoins et recommandations dans « Mes animaux ».
- **Module PrestaShop 9** et comptes dans l'appli.
- Pages légales.
- Alternatives mieux notées.
### À faire par Chloé
- [ ] Déposer dans `docs/` les informations des mentions légales : raison sociale, SIRET, adresse, directeur de publication, hébergeur de greenpattes.com. Je rédigerai ensuite les pages Mentions légales, Confidentialité et Conditions d'utilisation.
- [ ] Préciser la version exacte de PrestaShop 9 et l'hébergeur de la boutique, pour tester le module dans les mêmes conditions.

## 16 décembre 2026 (nuit) — Accroche de l'intro
- À la demande de Chloé, « vous aide à choisir les bons produits » remplacé par « vous aide à comprendre la composition des produits de vos animaux ». La première formule promettait un résultat et sous-entendait de « mauvais » produits (pratique commerciale trompeuse, expression mesurée).

## 16 décembre 2026 (nuit) — Questionnaire « Ajouter un animal » (demande de Chloé)
- « code-barres » vérifié : orthographe correcte (Larousse ; Le Robert admet aussi « code-barre »), conservée dans toute l'appli.
- Le questionnaire passe de 5 champs à **4 étapes** avec barre de progression :
  1. nom, espèce, sexe, race ;
  2. âge, poids, silhouette, stérilisation ;
  3. habitat, activité, animal qui mâchonne beaucoup, gestation ou allaitement (proposé seulement pour les femelles des espèces concernées) ;
  4. 8 points de santé, allergies alimentaires, sensibilités aux parfums et huiles essentielles.
- Nouvelles **alertes de compatibilité** (`rules.profil.regles`, chacune sourcée sauf l'information « gestation »), qui ne changent jamais le score :
  - soins parfumés ou à huiles essentielles et peau sensible ;
  - produits parfumés et sensibilité aux parfums ;
  - huiles essentielles et sensibilité déclarée ;
  - litières parfumées ou minérales et respiration ;
  - friandises sucrées ou grasses et surpoids ;
  - sucres ajoutés et diabète ;
  - petites pièces et animal qui mâchonne ;
  - rappel « avis du vétérinaire » pour les soins pendant la gestation.
- « Mes animaux » résume les points de santé et sensibilités de chaque animal.
- Vérifié : 44 tests, build et vocabulaire OK ; parcours complet du questionnaire en 390 px (dont l'erreur « nom manquant ») et alerte « respiration » sur une litière minérale.
- Prochaine tâche liée : les recommandations par besoin.

## 16 décembre 2026 (nuit) — Questionnaire adapté à chaque espèce (demande de Chloé)
- Le questionnaire se construit selon l'espèce (`rules.profil.especes`) : seules les étapes et questions utiles s'affichent.
  - Poisson : 2 étapes (identité, type d'eau), sans âge, poids ni stérilisation.
  - Chien : pas de question litière.
  - Gestation proposée seulement aux femelles des espèces concernées.
- Race ou type, avec suggestions, qui préremplit les caractéristiques (modifiables) :
  - 39 races de chien (gabarit, poil, museau court) ;
  - 15 races de chat (poil, museau court) ;
  - lapins (gabarit, poil) et cobayes (poil) ;
  - types de rongeurs, d'oiseaux, de poissons (type d'eau), de reptiles (régime) et de chevaux.
- Points clés retenus par espèce :
  - chien : gabarit, poil, museau court, activité, animal qui mâchonne ; santé des oreilles, des articulations et du cœur ;
  - chat : vie en intérieur ou dehors, poil, urinaire, reins, boules de poils, respiration ;
  - lapin, cobaye, chinchilla, rongeurs : habitat, foin à volonté, dents, digestion, respiration ;
  - oiseau : habitat, plumage, sensibilité aux aérosols ;
  - poisson : type d'eau ;
  - reptile : régime ;
  - cheval : activité, sensibilité à l'amidon et aux sucres (fourbure), respiration, articulations.
- Nouvelles alertes (sans effet sur le score) :
  - croquettes pour grands chiens données à un petit chien, et l'inverse ;
  - chiot de grand gabarit : apports en calcium adaptés recommandés par la FEDIAF (information) ;
  - premier ingrédient animal pour un reptile herbivore, ou végétal pour un reptile carnivore ou insectivore (source : Mader 2006, ajoutée aux sources) ;
  - aliment pour un autre type d'eau ;
  - amidon et sucres pour un cheval sensible (NRC 2007) ;
  - aérosols près d'un oiseau ;
  - foin à volonté pour les herbivores qui n'en ont pas ;
  - litière en copeaux et respiration.
- Correction : le stockage local relisait d'anciennes valeurs gardées en mémoire après une suppression.
- Vérifié :
  - 45 tests, build et vocabulaire OK ;
  - parcours chien (Labrador → gabarit « Grand » prérempli, puis alerte calcium sur une vraie fiche), poisson (2 étapes, eau froide préremplie), reptile (tortue → herbivore), chat mâle (pas de question de gestation).

## 16 décembre 2026 (soir, séance programmée) — Besoins, alternatives, historique, module PrestaShop
### Fait
- **Mes animaux → « Besoins de [nom] »** (`#/besoins/<id>`, lien sous chaque animal) :
  - 19 besoins dans `rules.besoins` (stérilisé, surpoids, jeune, senior, gestation, petit et grand gabarit, digestion, peau, boules de poils, urinaire, reins, dents, articulations, diabète, cœur, oreilles, amidon et sucres pour le cheval, plumage), déduits du profil et de l'espèce ;
  - produits dont **l'étiquette** (nom, catégories, labels — jamais les ingrédients) annonce l'usage, de la même espèce, sans incompatibilité avec le profil, **triés uniquement par score** ; les produits sans score viennent après, sous « Non notés : informations manquantes » ;
  - encadré « Ce n'est pas un conseil médical… demandez l'avis de votre vétérinaire » ; pour urinaire, reins, articulations, diabète et cœur, rappel du règlement (UE) 2020/354 sur les aliments diététiques (source ajoutée) ;
  - profil sans besoin : invitation à compléter le profil.
- **Fiche → « Alternatives mieux notées »** : même espèce, même famille, même format (sec ou humide) pour les aliments, score strictement supérieur, produits ne convenant pas à l'animal écartés, 5 au plus, triées par score, sans aucun lien de vente. Produit sans score : « Produits notés de la même catégorie ».
- **Correction du moteur** : l'espèce n'est plus déduite de la marque (« Royal Canin Kitten » était classé « chien » à cause de « canin »). Test ajouté.
- **Historique** : mention « Les 30 derniers scans, gardés sur ce téléphone » et bouton « Effacer l'historique ». Noms de produits sur 2 lignes au lieu d'être coupés.
- **Module PrestaShop 9 `greenpattesscan`** (dossier `prestashop/`) : premier jet complet — API inscription, connexion, mot de passe oublié (page de la boutique), profils et favoris ; jeton signé HMAC invalidé au changement de mot de passe ; 5 tentatives par quart d'heure par IP et par e-mail ; CORS limité à l'adresse de l'appli ; suppression et export RGPD. Notice brouillon : `docs/notice-module-prestashop.md`.
### Vérifié
- 49 tests (`npm test`), build sans avertissement, vocabulaire conforme.
- Tests du module (`npm run test:module`, 15 vérifications : jeton, CORS, limitation) et `php -l` sur tous les fichiers.
- Captures 390 et 1280 px : Mes animaux, besoins d'un chat (stérilisé, surpoids, boules de poils, urinaire), d'un chien (articulations, dents), d'un lapin sans besoin ; fiches avec alternatives (aliment sec chat, pâtée chien notée et non notée, litière) ; historique et effacement testé. Aucun débordement, aucune erreur dans la page.
### Décisions
- Version de la méthode inchangée (1.0-provisoire) : les besoins ne modifient aucun score.
- Mots ambigus retirés des besoins (« skin » seul, « peau » seule, « heart ») pour ne pas proposer des friandises « peau de saumon » ou « cœurs de poulet ».
- Comptes, module : la tâche n'est **pas cochée**. Ce poste de travail ne permet pas d'installer un PrestaShop 9 de test (pas de Docker, pas de MySQL, téléchargements bloqués). Je l'ai écrit maintenant pour ne pas bloquer les comptes du 4 janvier ; il reste à le tester sur une vraie boutique.
### Prochaine tâche
- Comptes dans l'appli (écrans inscription, connexion, synchronisation) branchés sur l'API du module, avec repli propre « Bientôt » tant que le module n'est pas installé ; puis pages légales.
### À faire par Chloé
- [x] ~~Informations des mentions légales et version de PrestaShop~~ : reçues le 17/12 (voir ci-dessous).
- [ ] Si possible, une **copie de test (préproduction) de la boutique** pour installer le module avant la production (voir la notice).

## 17 décembre 2026 — Pages légales (informations reçues de Chloé)
- Chloé a transmis l'éditeur (GREENPATTES, Erstein, SIRET 988 643 490 00010, directrice de la publication Chloé Vincent), l'hébergeur de greenpattes.com (o2switch) et la version de la boutique (**PrestaShop 9.0.3**). Elle testera elle-même le module sur la préproduction. Tout est noté dans `docs/informations-legales.md`.
- **Mentions légales, Confidentialité, Conditions d'utilisation** rédigées (`src/ecrans/legal.js`) et actives dans le menu ⋯ (plus de « Bientôt »).
  - Mentions : éditeur, deux hébergeurs (GitHub Pages pour l'appli, o2switch pour greenpattes.com et les futurs comptes), données ODbL, droit de réponse des fabricants.
  - Confidentialité : données gardées sur le téléphone sans compte, caméra non transmise, services appelés (Open Food Facts, GitHub), compte facultatif chez o2switch, droits RGPD et CNIL, aucun traceur.
  - CGU : nature provisoire de la méthode, « ne remplace pas l'avis d'un vétérinaire », classements sans paiement, responsabilité, droit français.
- Intro : ligne « En continuant, vous acceptez les conditions d'utilisation · Confidentialité » ; l'Aide renvoie vers la confidentialité.
- Notice du module mise à jour (PrestaShop 9.0.3, test sur préproduction par Chloé).
- Vérifié : tests, build, vocabulaire ; captures 390 et 1280 px des trois pages et de l'intro, liens du menu testés ; espaces insécables avant « : ; ? » et dans les guillemets.
- Décision : hébergeur de l'appli = GitHub, Inc. (l'appli n'est pas chez o2switch) ; il est cité en plus d'o2switch.
### À faire par Chloé
- [ ] Faire relire les trois pages par un avocat en droit de la consommation avant le lancement (conseillé par le cadre juridique).
- [ ] Le moment venu : installer le module sur la préproduction en suivant `docs/notice-module-prestashop.md` et m'envoyer l'adresse de l'API affichée.

## 17 décembre 2026 (matin) — Pages légales sur le modèle de Yuka, mise à jour automatique de l'appli
- Chloé voyait encore « Bientôt » sur les pages légales : la nouvelle version était bien en ligne, mais l'appli installée gardait l'ancienne jusqu'à sa réouverture (service worker). **Correction** : quand une nouvelle version est publiée, l'appli se recharge d'elle-même une fois, et elle vérifie les mises à jour chaque fois qu'elle revient au premier plan. Testé avec Playwright (deux versions successives : rechargement automatique, nouveau texte affiché).
- **Pages légales réécrites sur le plan de celles de Yuka** (demande de Chloé), adaptées à GREENPATTES, sans reprise de leur texte :
  - Mentions légales : site et application, éditeur, directrice de la publication, hébergeurs (GitHub Pages pour l'appli, o2switch pour le site et les comptes), données ODbL, renvois.
  - Politique de confidentialité : points clés puis 12 articles (données, finalités, bases juridiques, destinataires nommés, cookies, IA, transferts, durées, sécurité, droits, mineurs, contact).
  - CGU : 10 articles (définitions, mission et indépendance — mêmes règles pour les produits GREENPATTES —, fonctionnement et lecture du score, compte, engagements, responsabilité, propriété intellectuelle, Premium à venir avec rétractation 14 jours et résiliation en 3 clics, dispositions générales, réclamations et médiation).
  - Espaces insécables automatiques.
- Module : les traces de tentatives de connexion sont effacées au bout de 15 minutes (cohérent avec la politique de confidentialité).
- Vérifié : tests (appli et module), build, vocabulaire, captures 390 et 1280 px.
### À faire par Chloé
- [ ] Me donner le **nom du médiateur de la consommation** de GREENPATTES (celui indiqué dans les CGV de greenpattes.com) : l'article 10 des CGU y renvoie pour l'instant.
- [ ] Relecture des trois pages par un avocat avant le lancement (conseillé).

## 17 décembre 2026 (matin) — Décisions de Chloé : compte obligatoire, offres, Brevo, App Store et Google Play
### Décisions (notées dans `docs/cahier-des-charges.md`, `docs/cadre-juridique.md`, `CLAUDE.md`)
- **Compte obligatoire**, comme Yuka (remplace « compte facultatif »).
- Données utilisées **uniquement** pour faire fonctionner l'appli et proposer des **offres adaptées au profil de l'animal** ; jamais revendues.
- **E-mails via Brevo** (bienvenue, offres). Cadre légal appliqué : offres par e-mail seulement avec une case d'accord non précochée, jamais obligatoire pour créer le compte (RGPD art. 7.4, CPCE L34-5), réservée aux 18 ans et plus, désinscription en un clic ; offres signalées comme commerciales, sans effet sur les notes et classements.
- **Objectif final : vraie application App Store et Google Play** : même code emballé avec Capacitor après la V1 web du 4 janvier.
### Fait
- Politique de confidentialité et CGU mises à jour (compte nécessaire, finalités, offres, Brevo comme prestataire, durées, suppression du compte depuis l'appli, mineurs).
- Textes de l'appli corrigés (« Aucun compte n'est nécessaire » retiré de « Mes animaux », question de l'Aide sur les données).
- Backlog : tâche comptes réécrite (compte obligatoire, case offres, suppression du compte), nouvelle tâche e-mails Brevo, nouvelle partie « Applications App Store et Google Play ».
- Vérifié : tests, build, vocabulaire, captures des pages légales.
### Points d'attention
- Avec le compte obligatoire, **l'appli dépend du module installé sur la boutique** : sans lui, personne ne pourra créer de compte. Tant qu'il n'est pas en production, l'appli reste utilisable sans compte (écran « Bientôt »), pour ne pas livrer une appli bloquée le 4 janvier.
- App Store : si une connexion Google est proposée, Apple exige aussi « Se connecter avec Apple » ; la suppression du compte dans l'appli est obligatoire.
### À faire par Chloé
- [ ] Installer le module sur la préproduction puis la production avant le 4 janvier (le compte obligatoire en dépend).
- [ ] Clé API Brevo : la poser elle-même dans la configuration du module le moment venu (jamais dans un message) ; créer la liste « GREENPATTES Scan » dans Brevo.
- [ ] Comptes Apple Developer (99 $/an) et Google Play Console (25 $) au nom de GREENPATTES, pour la publication dans les stores.
- [ ] Nom du médiateur de la consommation (toujours en attente).

## 17 décembre 2026 — Priorité donnée par Chloé
- Chloé demande que Fred **termine le module PrestaShop** en priorité : tâche réécrite en tête des tâches restantes de l'étape 1 (suppression du compte, Brevo, consentement aux offres, tests de bout en bout avec doublures PrestaShop, zip installable, notice finale). Le test sur un vrai PrestaShop sera fait par Chloé sur sa préproduction, avec le zip fourni.

## 17 décembre 2026 — Nouvel ordre des travaux (Chloé)
- Chloé veut d'abord une **application terminée et validée par elle**, puis seulement le module PrestaShop. Backlog réorganisé :
  - **Phase A** : terminer l'appli (comptes avec une API simulée et un bandeau « Version de démonstration », catalogue GREENPATTES, finition), objectif 4 janvier, puis validation de Chloé ;
  - **Phase B** (seulement après sa validation écrite) : finir le module, l'adapter à sa boutique, préproduction puis production, bascule sur les vrais comptes ;
  - **Phase C** : comptes Apple et Google créés par Chloé, transformation en vraie application.
- Noté pour plus tard : un abonnement Premium vendu dans une application iPhone ou Android doit passer par l'achat intégré d'Apple ou de Google (commission des stores).
- Question posée à Chloé : veut-elle une rubrique « Offres GREENPATTES » dans l'appli, ou les offres seulement par e-mail ?

## 17 décembre 2026 — Nouvelle échéance
- Chloé avance la fin de l'application web au **31 décembre 2026**, pour pouvoir peaufiner et passer à l'application mobile début janvier. Elle guidera le design et testera chaque nouvelle fonctionnalité.
- Planning du backlog recalé : étape 1 jusqu'au 24/12, étape 2 du 25 au 28/12, étape 3 du 29 au 31/12 (rapport et liste de vérification pour Chloé le 31/12).
- Séances programmées prolongées jusqu'au 31 janvier 2027 (phases B et C), la phase B restant soumise à la validation écrite de Chloé.

## 17 décembre 2026 — Premium pour le 31 décembre et base de produits (Chloé)
- Chloé veut le **Premium prêt pour le 31/12** pour gagner de l'argent au plus vite, et **une belle base de produits dès le départ**.
- Backlog : nouvelle « Étape 1 bis — Premium » (Stripe Checkout et portail client, Edge Functions Supabase, page Premium, résiliation en 3 clics, comparateur, alertes RappelConso, CGV Premium) ; nouvelle tâche « Base de produits GREENPATTES » en tête de l'étape 2.
- Cadre juridique précisé pour l'abonnement (prix TTC, bouton « S'abonner et payer », rappel avant reconduction, rétractation 14 jours ou renonciation expresse pour un accès immédiat, résiliation en 3 clics).
- Supabase utilisé dès la phase A pour le Premium (formule gratuite), déploiement par GitHub Actions avec secrets posés par Chloé.
- Point de vigilance : l'encaissement réel demande le compte Stripe de Chloé **et** les vrais comptes (module, phase B). Tout est construit et testé en mode test Stripe d'ici le 31/12 ; la mise en vente réelle suit la validation et l'installation du module.
### À faire par Chloé
- [ ] Ouvrir le compte Stripe de GREENPATTES (gratuit ; environ 1,5 % + 0,25 € par paiement par carte européenne).
- [ ] Le moment venu : poser les clés Stripe dans les secrets Supabase et `SUPABASE_ACCESS_TOKEN` dans les secrets GitHub (Fred donnera la marche à suivre ; jamais de clé dans un message).

## 17 décembre 2026 — Ajout de produits par les utilisateurs avancé au 31/12 (Chloé)
- Couverture actuelle des bases ouvertes (vérifiée ce jour) : Open Pet Food Facts ≈ 16 400 produits dans le monde, ≈ 5 000 vendus en France, ≈ 1 700 en France avec analyse complète ; Open Products Facts ≈ 100 produits pour animaux. D'où la décision de Chloé.
- Nouvelle tâche en tête de l'étape 2 : photos guidées → lecture de l'étiquette par IA → score avec les mêmes règles → validation de Chloé en un clic → publication → e-mail Brevo au contributeur. Validation humaine obligatoire avant publication (base factuelle, cadre juridique mis à jour).
### À faire par Chloé
- [ ] Choisir et ouvrir un compte chez un fournisseur d'IA de vision (quelques centimes par produit analysé), puis poser sa clé dans les secrets Supabase (Fred donnera la marche à suivre).
- [ ] Poser la clé Brevo dans les secrets Supabase (envoi des e-mails aux contributeurs).
- [ ] Si possible : demander aux vendeurs de remplir le code EAN-13 de leurs produits dans PrestaShop.

## 17 décembre 2026, 10 h 05 (séance programmée de 9 h 47) — Comptes dans l'appli (version de démonstration)
### Fait
- **Compte obligatoire** : après l'intro (ou « Passer »), écran « Votre compte GREENPATTES » : « Créer mon compte », « J'ai déjà un compte », « Continuer avec Google » marqué « Bientôt ». Sans compte, seules l'intro, les pages légales, la méthode, « Comment nous classons », l'aide et la page fabricants restent accessibles.
- **Inscription** : prénom, nom, e-mail, mot de passe (8 caractères au moins, lettres et chiffres, bouton « Afficher »), case CGU et confidentialité obligatoire, **case séparée et non précochée** « J'ai 18 ans ou plus et je souhaite recevoir par e-mail les offres GREENPATTES adaptées au profil de mon animal », messages d'erreur clairs sur le bon champ. Ensuite : création du profil de l'animal.
- **Connexion** (champs reconnus par les gestionnaires de mots de passe du téléphone), **mot de passe oublié** (page de la boutique avec le module ; explication en démonstration), **Mon compte** (nom, e-mail, formule Gratuite + lien Premium, nombre d'animaux et de favoris, interrupteur « Offres par e-mail », déconnexion), **suppression du compte** (mot de passe redemandé, tout est effacé, écran de confirmation).
- `src/app/compte-api.js` : client de l'API du module avec **le même contrat** (inscription, connexion, oubli, moi, donnees), complété des actions `consentement` et `suppression` et du champ `offres` à ajouter au module en phase B. Tant que `VITE_API_COMPTE` est vide, une simulation sur le téléphone répond (mot de passe jamais gardé en clair, 5 tentatives par quart d'heure, réponse identique pour e-mail inconnu ou mauvais mot de passe). Bandeau « Version de démonstration : compte enregistré sur ce téléphone uniquement » sur les écrans de compte.
- `src/app/synchro.js` : profils d'animaux et favoris envoyés au compte à chaque modification et récupérés à la connexion.
- `npm run shots` ouvre un compte de démonstration avant les captures (`SANS_COMPTE=1` pour capturer les écrans d'accueil du compte).
### Vérifié
- 56 tests (dont 7 nouveaux sur les comptes : CGU, champs, offres non cochées par défaut, mot de passe non stocké en clair, limitation, synchronisation, suppression, session expirée), build sans avertissement, vocabulaire conforme.
- Parcours complet Playwright en 390 et 1280 px : intro → Passer → bienvenue → inscription (erreurs, mot de passe trop simple) → profil de l'animal → Mon compte → offres activées → déconnexion → accès au scanner refusé sans compte → connexion (mauvais mot de passe puis bon) → mot de passe oublié → suppression. Aucun débordement, aucune erreur dans la page.
### Décisions
- Bascule vers le vrai module = un seul réglage : variable `VITE_API_COMPTE` (adresse de l'API) au build.
- À la déconnexion, les profils, favoris et l'historique sont effacés du téléphone (ils restent dans le compte) : utile si le téléphone est partagé.
- Règle du mot de passe de l'appli : 8 caractères, lettres et chiffres. En phase B, à aligner sur la règle de la boutique (PrestaShop peut exiger un mot de passe plus fort).
### Prochaine tâche
- Relecture indépendante de l'étape 1, puis Étape 1 bis : Premium côté serveur (Edge Functions Supabase, Stripe en mode test).

## 17 décembre 2026, 10 h 25 — Relecture indépendante de l'étape 1 et corrections
Un sous-agent qui n'a pas écrit le code a testé l'appli construite (même version que celle déployée) comme un utilisateur sur iPhone : compte, 16 codes-barres de 6 espèces et 5 familles, classements, menu, pages légales, vocabulaire. Aucune erreur JavaScript, aucun débordement, aucun mot interdit, mentions obligatoires présentes partout.
### Corrigé
- **Allergies** (le plus important) :
  - « viandes et sous-produits animaux », « protéines animales », « céréales »… ne permettent pas d'exclure un allergène : nouvel encadré orange **« À vérifier pour [animal] »** au lieu de « Rien à signaler » ;
  - composition absente ou illisible : « impossible de vérifier s'il contient du poulet » ;
  - allergène annoncé dans le nom (« Training Treats Chicken & Beef ») : « Ne convient pas » ;
  - ces produits sont écartés des alternatives et des suggestions selon les besoins.
- **Lecture automatique ratée de l'étiquette** (« rnaîs, bé, graiss hy&dygt… ») : la fiche n'est plus notée (« liste des ingrédients illisible »). Règle dans `rules.lisibilite`, essayée sur 118 fiches réelles d'Open Pet Food Facts : 2 détectées, toutes deux réellement illisibles.
- **Alternatives** :
  - le profil n'est utilisé que s'il est de la même espèce que le produit (une fiche chat avec un profil chien proposait toujours « aucune alternative ») ;
  - produit qui ne convient pas à l'animal : « Produits qui conviennent à [animal] », les mieux notés parmi ceux qui lui conviennent ;
  - friandises pour chien trouvées (Open Pet Food Facts ne les classe pas à part).
- **Classements** : nouvel onglet « Friandises pour chien » ; friandises retirées des « Aliments » (et inversement) ; produits sans nom et doublons retirés.
- **Comptes** :
  - mot de passe oublié en démonstration : on choisit directement un nouveau mot de passe ;
  - les traces de tentatives de connexion sont effacées avec le compte ;
  - favoris et profils envoyés au compte immédiatement ;
  - messages « Indiquez votre adresse e-mail » et « Choisissez un mot de passe » quand le champ est vide.
- **Textes** :
  - CGU et confidentialité : « ouverture des comptes prochainement » retiré ;
  - questionnaire de l'animal : « enregistrées avec votre compte » ;
  - Premium : « Historique et favoris illimités ».
- **Contraste** : numéros des conseils de l'écran Scanner (4,3:1 → plus de 7:1).
### Vérifié
- 63 tests (dont 6 nouveaux sur les allergies et la lisibilité, 1 sur le nouveau mot de passe en démonstration), build sans avertissement, vocabulaire conforme.
- Parcours complet du compte et fiches réelles (Dentalife, Edgard & Cooper, Whiskas, Royal Canin Medium, classements chien) en 390 et 1280 px, captures regardées.
### Non corrigé (noté)
- Après déconnexion, le testeur a vu l'intro rejouée : non reproduit (mes essais arrivent sur « Votre compte GREENPATTES »).
- Notes surprenantes à revoir avec Chloé lors de la validation de la méthode : Dentalife 68 (1,1 % de viande), litière végétale 100/100, Royal Canin Kitten 98.
- Gabarit (croquettes pour chiens de 11 à 25 kg pour un chien de 28 kg) : prévu dans les nouvelles alertes.
- Race saisie librement, recherche d'une seule lettre sans message, mention « Ne convient pas » absente des résultats de recherche : petites améliorations à venir.
- CGU : âge minimum 15 ans pour le compte (majorité numérique en France), 18 ans pour les offres par e-mail : cohérent, gardé.
### Prochaine tâche
- Étape 1 bis : Premium côté serveur (Edge Functions Supabase, Stripe en mode test).

## 17 décembre 2026, 10 h 30 — Premium côté serveur (Supabase + Stripe, mode test)
### Fait
- `supabase/migrations/` : table `abonnements` (compte, client et abonnement Stripe, formule, statut, fin de période, résiliation en cours, mode test/réel, date de la renonciation à la rétractation) et journal `evenements_stripe` ; RLS activée sans aucun accès public.
- Edge Functions (`supabase/functions/`, sans dépendance, logique commune dans `_shared/`) :
  - `premium-paiement` : Stripe Checkout en abonnement, 1,99 €/mois ou 14,99 €/an TTC, refusé sans CGV acceptées et sans demande d'accès immédiat (renonciation), refusé si déjà Premium ;
  - `premium-webhook` : signature Stripe vérifiée (HMAC, 5 minutes), événements traités une seule fois, statut enregistré ;
  - `premium-statut` : Premium oui/non, formule, date de fin de période, résiliation en cours ;
  - `premium-portail` : portail client Stripe (résiliation, moyen de paiement, factures).
- Sécurité : seules les adresses de l'appli peuvent appeler les fonctions ; le compte est vérifié auprès du module PrestaShop (action `moi`) dès que `GPSCAN_API_URL` est posé ; d'ici là, compte de démonstration accepté **uniquement avec une clé Stripe de test**.
- `.github/workflows/supabase.yml` : tests puis migrations et déploiement des fonctions ; sauté proprement tant que les secrets ne sont pas posés.
- `docs/premium-stripe.md` : marche à suivre pas à pas pour Chloé (Stripe en test, webhook, portail client, e-mail de rappel avant renouvellement, secrets Supabase et GitHub).
### Vérifié
- 71 tests (8 nouveaux avec une doublure de Stripe, de la base et du module : paramètres Checkout, CGV et renonciation obligatoires, démonstration refusée avec une clé réelle, jeton du module, origine, signature valide, falsifiée ou trop ancienne, doublon, cycle abonnement → résiliation en fin de période → fin du Premium, portail).
- `deno check` des 4 fonctions et essai de `premium-statut` lancé avec Deno (réponse et CORS corrects).
- Build et vocabulaire conformes.
### Décisions
- Prix créés directement dans la session Checkout (pas besoin que Chloé crée des produits dans Stripe).
- La case « accès immédiat et renonciation au droit de rétractation » est obligatoire pour s'abonner (accès Premium immédiat), comme le prévoit le cadre juridique ; sa date est gardée.
- Déploiement non vérifiable aujourd'hui : il attend les secrets de Chloé.
### À faire par Chloé
- [ ] Suivre `docs/premium-stripe.md` : compte Stripe en mode test, webhook, portail client, e-mail de rappel avant renouvellement ; secrets `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` dans Supabase ; secrets `SUPABASE_ACCESS_TOKEN` et `SUPABASE_DB_PASSWORD` dans GitHub.
### Prochaine tâche
- Premium côté appli (page Premium, CGV, case de renonciation, paiement, « Mon compte » avec résiliation en 3 clics).

## 17 décembre 2026, 10 h 34 — Premium côté appli et conditions générales de vente Premium
### Fait
- **Page Premium** : avantages, choix de la formule (annuelle 14,99 € TTC par an, « 37 % d'économie », soit 1,25 € par mois ; mensuelle 1,99 € TTC par mois), rappel que les notes et classements sont les mêmes pour tous.
- **Souscription** (`#/premium/souscrire`) : récapitulatif (abonnement, prix TTC, durée et reconduction, rappel avant renouvellement annuel, résiliation), case CGV et case « accès immédiat et renonciation au droit de rétractation », toutes deux non cochées, bouton **« S'abonner et payer »**, puis page de paiement Stripe. Bandeau « Version de démonstration : paiement en mode test, aucune somme n'est débitée ».
- **Retour** (`#/premium/bienvenue`) : vérification du statut (plusieurs essais, le webhook peut arriver après), « Bienvenue dans Premium ».
- **Mon compte** : formule et date du prochain renouvellement (ou de fin après résiliation), « Gérer le paiement et les factures » (portail Stripe), **« Résilier votre contrat »** qui ouvre directement la confirmation de résiliation dans le portail Stripe (menu ⋯ → Mon compte → Résilier → confirmer).
- **Avantages débloqués** : animaux illimités, historique jusqu'à 1 000 scans ; recherche toujours offerte pendant le lancement.
- **CGV Premium** (`#/legal/cgv`, menu ⋯) : vendeur, contenu, prix TTC, commande, paiement Stripe, durée et reconduction (rappel L215-1), rétractation et renonciation (L221-18, L221-28), résiliation en 3 clics (L215-1-1), responsabilité, données, médiation. CGU (articles 3.7 et 8) et confidentialité (Stripe, Supabase, durée de conservation des pièces comptables) mises à jour.
- Fonction `premium-portail` : option « résilier » (portail ouvert sur la résiliation de l'abonnement), testée.
### Vérifié
- 71 tests, build sans avertissement, vocabulaire conforme.
- Parcours Playwright en 390 et 1280 px avec des fonctions Supabase simulées : paiement indisponible (message clair), choix de formule, cases non cochées (erreur), paiement → retour → Premium, Mon compte Premium, « Résilier votre contrat » (demande de résiliation envoyée), ajout d'un deuxième animal possible, page CGV. Captures regardées, aucun débordement ni erreur.
### Limite
- Tant que Chloé n'a pas posé les secrets (voir `docs/premium-stripe.md`), les fonctions ne sont pas déployées : « S'abonner et payer » affiche « Le paiement n'est pas encore ouvert ». Le vrai paiement de test de bout en bout sera vérifié dès que les secrets seront posés.
- L'e-mail de confirmation et le rappel avant renouvellement sont envoyés par Stripe : réglages à activer par Chloé (étape 5 de `docs/premium-stripe.md`, rappel 30 jours avant).
### Prochaine tâche
- Comparateur de produits (Premium).

## 17 décembre 2026, 10 h 37 — Comparateur de produits (Premium)
### Fait
- Fiche d'un produit noté : bouton « Comparer avec d'autres produits » (puis « Dans le comparateur (n/3) · Comparer »).
- Favoris : « Comparer des favoris » (marqué Premium) → choix de 2 à 3 produits (les autres cases se désactivent à 3).
- Page `#/comparer` : produits côte à côte (nom, marque, retrait), score Santé avec le mot du niveau et « Meilleur score », ligne « Pour [animal] » (Rien à signaler / À vérifier / Ne convient pas), puis chaque critère avec sa barre quand les produits sont de la même famille ; sinon, explication. Mentions ODbL et méthode.
- Sans Premium : invitation à découvrir Premium (le choix des produits reste gardé).
### Vérifié
- Tests, build sans avertissement, vocabulaire conforme.
- Playwright 390 et 1280 px avec de vraies fiches (Edgard & Cooper Gibier & Canard 86, Dentalife 68, Edgard & Cooper dinde & poulet 97, profil chien allergique au poulet) : invitation sans Premium, ajout depuis la fiche, choix dans les favoris (limite à 3), tableau à 3 puis à 2 produits avec critères. Captures regardées : rien de coupé, pas de débordement.
### Prochaine tâche
- Alertes de rappel de produits (RappelConso).

## 17 décembre 2026, 10 h 50 — Alertes de rappel de produits (RappelConso)
### Fait
- `scripts/rappels.mjs`, lancé par GitHub Actions avant chaque build **et chaque nuit** (2 h 17, nouveau déclenchement programmé du déploiement) : télécharge le jeu officiel « RappelConso V2 (produits triés par GTIN) » (data.gouv.fr, licence Ouverte), garde les **produits pour animaux** rappelés depuis moins de 3 ans et publie `rappels.json` avec l'appli (code-barres → libellé, marque, motif, date, lien vers la fiche officielle). En cas d'échec, le build continue sans rappels.
- Colonnes vérifiées sur le vrai fichier dans le journal GitHub Actions (19 243 lignes ; 119 lignes « aliments pour animaux domestiques » ; **92 codes-barres** de moins de 3 ans).
- **Fiche produit** : un produit rappelé affiche en tête un encadré rouge factuel « Rappel officiel de ce produit » (libellé, marque, date, motif, « vérifiez les lots », source) et le bouton « Voir la fiche officielle de rappel ». Visible par tous (information de sécurité publique).
- **Premium** : sur l'accueil, alerte « Rappel officiel : n produits de vos favoris ou de votre historique » (disparaît une fois vue) et page `#/rappels` (menu ⋯ « Alertes de rappel de produits ») ; sans Premium, invitation. La comparaison se fait sur le téléphone : aucun code-barres n'est envoyé.
- Menu ⋯ : « Comparateur de produits » ajouté. Mentions légales : source RappelConso.
- Service worker : `rappels.json` toujours lu sur le réseau d'abord (cache si hors ligne).
### Vérifié
- 73 tests (2 nouveaux : lecture du CSV officiel avec son vrai en-tête, index des produits pour animaux récents), build sans avertissement, vocabulaire conforme.
- Playwright 390 et 1280 px avec un rappel d'essai : fiche avec l'encadré, alerte d'accueil en Premium seulement, page des rappels, alerte qui disparaît après lecture, invitation sans Premium. Captures regardées.
### Décision
- Rappels récupérés par GitHub (et non par chaque téléphone) : plus rapide, rien n'est envoyé depuis le téléphone, et compatible avec l'application mobile.
### Prochaine tâche
- Étape 2 : ajout d'un produit par les utilisateurs.

## 17 décembre 2026, 11 h 00 — Relecture indépendante de l'étape 1 bis (Premium) et corrections
Un sous-agent qui n'a pas écrit le code a testé Premium, le comparateur, les rappels et les CGV sur iPhone (fonctions de paiement simulées). Prix cohérents partout, cases non cochées, aucun débordement, aucune erreur JavaScript, aucun mot interdit.
### Corrigé
- **Résiliation toujours possible** : si le portail Stripe ne répond pas, message propre à la résiliation et adresse contact@greenpattes.com affichée en permanence dans Mon compte (article 8 des CGV).
- **Statut Premium revérifié** à chaque lancement et au retour au premier plan ; une période payée dépassée de plus de 2 jours n'est plus considérée comme Premium.
- **Suppression du compte avec Premium en cours** : avertissement « Supprimer le compte n'arrête pas les prélèvements : résiliez d'abord votre contrat ».
- **Paiement pas encore ouvert** : la page Premium le dit dès l'arrivée et le bouton affiche « Bientôt disponible » (plus de cases à cocher pour rien).
- **Comparateur** : badge « Premium » sur le bouton de la fiche et des favoris (masqué pour les abonnés), sans Premium le bouton mène à l'invitation ; avertissement si les produits sont d'espèces différentes ; « Meilleur score » seulement entre produits comparables et jamais pour un produit qui ne convient pas à l'animal ; comparateur plein : le nouveau produit prend la place de celui qu'on retire ; boutons de retrait de 44 px ; icône propre au comparateur.
- **Rappels** : risques affichés ; précision « le rappel concerne certains lots, le score porte seulement sur la composition » ; « 1er décembre ».
- Menu ⋯ : entrée « GREENPATTES Scan Premium ». « Changer de formule » garde la formule choisie. Recherche par nom : « offerte à tous pendant le lancement » (page Premium et CGV). « 2 animaux » (et non « animalaux »).
- CGV : mention de la plateforme européenne de règlement en ligne des litiges retirée (fermée en 2025).
### Vérifié
- 73 tests, build sans avertissement, vocabulaire conforme ; parcours Playwright Premium, comparateur, rappels et compte rejoués en 390 et 1280 px sans erreur ; page Premium « paiement pas encore ouvert » regardée.
### Noté pour Chloé
- Le médiateur de la consommation n'est toujours pas nommé (CGU et CGV renvoient aux CGV de greenpattes.com) : son nom est nécessaire avant l'ouverture du paiement.
### Prochaine tâche
- Étape 2 : ajout d'un produit par les utilisateurs.

## 17 décembre 2026, 11 h 04 — Ajout d'un produit par les utilisateurs (1re partie : photos et envoi)
### Fait
- **Appli** : « Ajouter ce produit » sur la fiche « Produit introuvable » et « Compléter ce produit » sur les fiches « En cours d'analyse » → écran `#/ajouter/<code>` : conseils de prise de vue (lumière, texte net, ne photographier que le produit), 3 photos guidées (face avant, composition et constituants analytiques, code-barres) avec aperçu et « Reprendre », **compression sur le téléphone** (1 600 px, JPEG, ≈ 100 à 300 Ko), case d'accord non cochée (photos CC-BY-SA, données ODbL, photos refusées supprimées), envoi, écran « Merci ». Tant que le service n'est pas déployé : bandeau « L'envoi de photos ouvre très bientôt » et bouton « Bientôt disponible ».
- **Supabase** : migration `contributions` (statut reçue / analysée / publiée / refusée, photos, lecture IA, données validées, raison du refus, date de l'accord) et `produits_publies`, compartiment Storage privé `contributions` (5 Mo, images seulement) ; Edge Function `contribution-envoi` (vraies images vérifiées par leur signature, 1,5 Mo par photo, 5 envois par compte et par jour, plafond global de 100 par jour en démonstration), ajoutée au déploiement.
### Vérifié
- 76 tests (3 nouveaux : images refusées, accord obligatoire, 3 photos stockées, limite quotidienne), `deno check`, build sans avertissement, vocabulaire conforme.
- Playwright 390 et 1280 px : fiche introuvable → ajout, service fermé, photo manquante, accord manquant, envoi (3 photos JPEG d'environ 110 Ko reçues), merci. Captures regardées.
### Reste à faire (tâche non cochée)
- Lecture de l'étiquette par IA (Edge Function, clé posée par Chloé), écran de validation de Chloé, publication (base Supabase consultée avant les bases ouvertes), e-mail Brevo au contributeur, « Mes contributions » dans Mon compte, suppression des photos refusées.

## 17 décembre 2026, 11 h 10 — Ajout d'un produit par les utilisateurs (2e partie : lecture IA, validation, publication, e-mail) — tâche terminée
### Fait
- Edge Function `contribution-validation` (réservée à la clé `VALIDATION_CLE`) : liste des produits à valider avec liens temporaires vers les photos, **lecture de l'étiquette par IA** (API Claude, seulement si `IA_CLE` est posée ; consigne « n'invente rien »), « Publier » (fiche au format du moteur, valeurs nettoyées et bornées, photos non retenues supprimées) et « Refuser » (photos supprimées), **e-mail Brevo** au contributeur dans les deux cas (si `BREVO_CLE` est posée).
- Edge Function `produit-publie` : la fiche publiée d'un code-barres. L'appli l'interroge **en même temps** que les bases ouvertes et lui donne la priorité ; mention « Fiche ajoutée par un utilisateur de GREENPATTES Scan et vérifiée par l'équipe GREENPATTES », licence ODbL.
- Écran `#/validation` pour Chloé : photos, informations préremplies signalées « lues par une IA : vérifiez-les », espèce et famille, **score calculé en direct avec les mêmes règles**, Publier / Refuser avec raison.
- « Mes contributions » dans Mon compte (publié, en vérification, non publié avec la raison).
- Confidentialité : destinataires des photos (Supabase, IA, Brevo) ajoutés. Marche à suivre : `docs/ajout-produits.md`.
### Vérifié
- 81 tests (5 nouveaux : clé de validation, lecture IA simulée, publication puis lecture de la fiche notée par le moteur, refus avec e-mail, sans Brevo pas d'e-mail, nettoyage des valeurs), `deno check` des 7 fonctions, build sans avertissement, vocabulaire conforme.
- Playwright 390 et 1280 px avec fonctions simulées : écran de validation (mauvaise clé, liste, score en direct 100/100, publication), Mes contributions ; parcours compte rejoué sans erreur.
### Décisions
- Lecture IA lancée à l'ouverture de l'écran de validation (pas à chaque envoi) : on ne paie l'IA que pour les produits qu'on regarde, et sans clé tout fonctionne en saisie manuelle.
- Partage avec Open Pet Food Facts : reporté (compte contributeur à créer), noté dans `docs/ajout-produits.md`.
### À faire par Chloé
- [ ] Poser `VALIDATION_CLE` (une longue phrase de son choix), `BREVO_CLE` et, si elle le souhaite, `IA_CLE` dans les secrets Supabase (voir `docs/ajout-produits.md`) ; les fonctions se déploient avec les secrets GitHub déjà demandés.
### Prochaine tâche
- Base de produits GREENPATTES (catalogue public de greenpattes.com).

## 17 décembre 2026, 11 h 15 — Base de produits et catalogue GREENPATTES, encart « Disponible sur GREENPATTES »
### Fait
- `scripts/catalogue.mjs` (GitHub Actions, avant chaque build et chaque nuit) : parcourt les rayons publics de greenpattes.com (chien, chat, cheval, rongeurs, oiseaux, aquatique, reptiles ; pages autorisées par le robots.txt, une requête à la fois avec pause, aucune commande ni compte) et lit chaque page produit : nom, marque, lien, prix, **code-barres quand il est affiché** (données structurées de la page), espèce et famille (fil d'Ariane), **constituants analytiques** et **composition** (tableau ingrédient / origine / proportion), emballage déclaré. Résultat publié avec l'appli : `greenpattes.json`.
- Essai réel depuis ce poste (40 premiers produits) : 462 pages produits trouvées ; les 40 lues ont une composition, 6 ont un code-barres. Croquettes VALYN notées 100/100 avec les mêmes règles.
- **Appli** : un produit vendu sur greenpattes.com dont la page publie la composition est noté avec ses données (mention « Données : fiche du produit publiée sur greenpattes.com par le vendeur ») ; les produits sans code-barres ont leur fiche `#/produit/gp<numéro>` ; ils apparaissent dans la **recherche** et les **classements**, triés uniquement par score (à égalité : ordre alphabétique, aucune préférence).
- **Encart « Disponible sur GREENPATTES · Voir le produit »** : seulement sur la fiche du produit scanné quand il est vendu sur le site (code-barres, sinon marque + nom identiques), avec la mention « noté avec exactement les mêmes règles que tous les produits » ; jamais sur les alternatives.
- Avertissement de la fiche adapté à l'origine des données (bases ouvertes, vendeur greenpattes.com, contribution vérifiée).
### Vérifié
- 83 tests (2 nouveaux : lecture d'une page de rayon et d'une page produit au format du site, produit noté par le moteur), build sans avertissement, vocabulaire conforme.
- Playwright 390 et 1280 px : fiche d'un produit vendu (encart, mention), fiche sans code-barres, recherche « velbecia » (12 résultats GREENPATTES), classement « Aliments pour chien » avec les croquettes VALYN. Captures regardées.
### Points à revoir avec Chloé (méthode, sans rien changer aux règles d'ici là)
- Plusieurs produits de soin (fleurs de Bach, lotions) obtiennent 100/100 : la grille « Soins et hygiène » note surtout l'absence d'ingrédients à risque. À discuter lors de la validation de la méthode, pour tous les produits à la fois.
- « Emballage et origine » ne reprend pas encore l'emballage décrit en texte libre par les vendeurs (« sac triple PE ») : amélioration prévue.
### Prochaine tâche
- Écran « Reconnaissance par photo : bientôt ».

## 17 décembre 2026, 11 h 16 — Écran « Reconnaissance par photo : bientôt »
- Onglet Scanner : nouvelle ligne « Reconnaître par photo · Photographiez le paquet, sans code-barres » marquée « Bientôt », qui ouvre une page propre (`#/photo`) : ce que fera la fonction, et en attendant « Scanner le code-barres », « Rechercher par nom ou marque » et l'ajout d'un produit en 3 photos. Décision de Chloé du 16/12 respectée (V1 au code-barres ; IA de vision décidée le 4 janvier).
- Vérifié : tests, build, vocabulaire ; captures 390 et 1280 px regardées.
- **Étape 2 terminée côté code** : relecture indépendante de l'étape 2 à faire à la prochaine séance (avec l'appli déployée, catalogue réel publié par la nuit).

## 17 décembre 2026, 11 h 27 — Relecture indépendante de l'étape 2 et corrections
Un sous-agent qui n'a pas écrit le code a testé les produits GREENPATTES, l'ajout d'un produit, l'écran de validation et la page « photo » (fonctions serveur simulées). Encart « Disponible sur GREENPATTES » seulement sur la fiche consultée, jamais dans les alternatives ; mentions présentes ; aucun mot interdit ; aucun débordement ; aucune erreur JavaScript.
### Corrigé
- Brosses, peignes, ciseaux du catalogue : classés « accessoires » (critères matériaux) et non « soins ».
- **Recherche neutre** : les produits GREENPATTES ne sont plus mis en tête ; tous les résultats sont triés par score. Un code-barres tapé dans la recherche ouvre directement la fiche.
- Classements et recherche : la source « fiche publiée sur greenpattes.com par le vendeur » est citée ; l'en-tête des classements le dit.
- Fiche GREENPATTES sans composition : plus de renvoi vers Open Pet Food Facts ni de bouton « Compléter » cassé pour les produits sans code-barres.
- Produit déjà envoyé : la fiche affiche « Produit envoyé, en vérification » (plus de double envoi) ; « Voir mes contributions » après l'envoi.
- Ajout quand le service n'est pas ouvert : photos et case désactivées (plus de photos perdues), lien direct vers Open Pet Food Facts.
- Validation : une mauvaise clé n'est jamais gardée, compteur mis à jour, nombres envoyés comme nombres, raison du refus envoyée seulement au refus, photos en grand sur téléphone, score en direct avec les critères qui baissent la note.
### Vérifié
- 83 tests, build sans avertissement, vocabulaire conforme ; parcours Playwright ajout, validation et produits GREENPATTES rejoués en 390 et 1280 px sans erreur.
### À trancher avec Chloé (méthode, mêmes règles pour tous)
- Les produits de soin sans substance à risque connue obtiennent 100/100 (les 12 fleurs de Bach Velbecia vendues sur GREENPATTES, par exemple). Les règles sont les mêmes pour tous, mais l'affichage peut sembler favorable aux produits du site. Proposition : exiger la liste complète des ingrédients et l'usage avant de noter un soin, ou plafonner la note quand rien n'est évaluable. Je n'ai pas changé la méthode sans son accord.
- Une fiche vendeur qui ne déclare aucun additif obtient 20/20 en additifs (comme toute fiche sans additif déclaré).
### Prochaine tâche
- Étape 3 (29–31/12) : relecture complète sur l'appli déployée, contrôle juridique, performance et accessibilité, rapport final. En attendant : corrections demandées par Chloé.

## 17 décembre 2026, 11 h 35 — Catalogue : lecture ménagée de la boutique
- Constat dans le journal GitHub Actions : la lecture du catalogue complet (462 pages) a reçu **186 réponses 503** (« serveur occupé ») de greenpattes.com ; 276 produits lus (tous avec composition, 7 avec code-barres). La boutique étant en production, j'ai aussitôt réduit la charge :
  - une page toutes les 1,5 seconde (au lieu de 0,3), attente de 20 puis 40 secondes après un 503, **arrêt complet** après 10 refus de suite ;
  - la boutique n'est plus parcourue qu'**une fois par nuit** (3 h 17, heure de Paris) ou à la demande ; les autres déploiements reprennent le catalogue déjà publié.
- Le catalogue en ligne contient pour l'instant les 276 produits lus.
### À faire par Chloé (facultatif)
- [ ] Si l'hébergeur o2switch a un pare-feu ou une limite de requêtes, autoriser le robot « GREENPATTES-Scan-catalogue » la nuit, pour que les 462 produits soient lus.

## 17 décembre 2026, 11 h 40 — Fin de la séance de 9 h 47
- Fait : comptes (démonstration), Premium serveur et appli, CGV, comparateur, alertes de rappel, ajout de produits (photos, IA, validation, e-mail), base et catalogue GREENPATTES, encart « Disponible sur GREENPATTES », page « photo : bientôt ». Étapes 1, 1 bis et 2 terminées côté code, chacune relue par un testeur indépendant et corrigée.
- Déploiement GitHub Pages vérifié (succès) ; déploiement Supabase sauté proprement tant que les secrets ne sont pas posés.
- Prochaine tâche : étape 3 (29–31/12) ; d'ici là, corrections demandées par Chloé et améliorations (emballage déclaré en texte libre, noms de produits du catalogue).
### À faire par Chloé (récapitulatif)
- [ ] Stripe en mode test + secrets Supabase et GitHub : `docs/premium-stripe.md`.
- [ ] Secrets de l'ajout de produits (`VALIDATION_CLE`, `BREVO_CLE`, `IA_CLE` facultative) : `docs/ajout-produits.md`.
- [ ] Nom du médiateur de la consommation (CGU et CGV Premium).
- [ ] Décider pour la note des produits de soin sans substance évaluable (voir l'entrée de 11 h 27).

## 17 décembre 2026, 13 h 20 — Amélioration : emballage décrit en texte libre par les vendeurs
Aucune nouvelle demande de Chloé dans le journal, le backlog ou `docs/` : les étapes 1, 1 bis et 2 sont finies, l'étape 3 est prévue du 29 au 31/12. Séance consacrée à l'amélioration notée le 17/12 à 11 h 15.
### Fait
- « Emballage et origine » reconnaît maintenant les abréviations des plastiques utilisées par les vendeurs (PE, PP, PET, PEHD, PEBD, polyéthylène, polypropylène… ; codes ISO 1043-1) : « sac triple PE » → « Emballage en plastique ».
- Quand aucun matériau connu n'est reconnu, la description du vendeur est reprise telle quelle et raccourcie à 80 caractères : « Emballage déclaré : Sachet zip refermable ». Les étiquettes techniques des bases ouvertes (« en:bag ») ne sont jamais affichées.
- **Garde-fou juridique** : une description qui contient une allégation générique (durable, éco-conçu, green, biodégradable, zéro déchet, planète, environnement…) n'est **jamais reprise** (directive UE 2024/825). Toutes les valeurs sont dans `src/scoring/rules.js` (aucune en dur dans le moteur).
- Page Méthode : paragraphe « Emballage et origine » complété (reprise du texte du vendeur, sauf allégation générique) ; espaces insécables dans les guillemets.
### Vérifié
- 84 tests (1 nouveau : texte libre, abréviations, troncature, étiquettes techniques, 5 allégations refusées), build sans avertissement, vocabulaire conforme.
- Playwright 390 et 1280 px avec un catalogue d'essai (« sac triple PE », « Sachet zip refermable ») : fiches et page Méthode regardées, aucun débordement, aucune erreur JavaScript.
### Décision
- Pas de changement de version de méthode : les notes ne changent pas, seule la section factuelle « Emballage et origine » est enrichie.
### Prochaine tâche
- Étape 3 (29–31/12). D'ici là : corrections demandées par Chloé, puis améliorations (noms de produits du catalogue, accessibilité).
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée de 11 h 40).

## 17 décembre 2026, 16 h 40 — Étape 3 : relecture indépendante complète, corrections, contre-vérification
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`). Les étapes 1, 1 bis et 2 étant finies, j'ai avancé la première tâche de l'étape 3 : elle sera refaite le 30 et le 31/12 sur l'appli déployée, comme prévu.
Un sous-agent qui n'a pas écrit le code a testé l'appli comme un utilisateur sur iPhone (390 px) et en 1280 px : création de compte, 35 produits de toutes espèces et familles avec un profil chien puis chat allergique au poulet, toutes les pages. Puis un second sous-agent a contre-vérifié les corrections. (Le site déployé, Supabase et les images produits ne sont pas joignables depuis l'environnement de test : la version testée est la même, servie localement.)
### Corrigé (méthode : mêmes règles pour tous, valeurs dans `rules.js`, page Méthode complétée)
- **Analyses impossibles non notées** : valeur au-dessus de 100 g pour 100 g, total au-dessus de 100 %, ou énergie trop faible pour les protéines et graisses annoncées (coefficients NRC 2006). Ex. Orijen Cat & Kitten lu à « 444 % de protéines » (erreur d'unité de la base ouverte) : « En cours d'analyse » au lieu d'une note fausse (risque de dénigrement).
- **Composition qui est en fait une analyse** (« Glucides 17,25 % ») : pas de note.
- **Antiparasitaires** (médicaments ou biocides : Seresto, poudres anti-poux…) : « Antiparasitaire : non noté », source ANSES-ANMV.
- **Produits sans rapport avec les animaux** (fiche Open Products Facts d'un savon) : « Pas un produit pour animal ? », écartés de la recherche et de l'historique.
- **Alertes justes** : « Cat & Kitten » convient à tous les âges ; un collier « Junior » n'est pas un aliment ; « Aliment complet pour chien et chat » n'est plus « Non adapté » au chat (et ses alternatives sont celles de l'espèce de l'animal) ; « volaille » → « À vérifier » pour une allergie au poulet (au lieu d'affirmer « contient du poulet ») ; le sorbitol n'est plus compté comme sucre.
- Fiche : un critère avec un point faible n'est plus rangé dans « Points forts ».
- **Recherche tolérante aux fautes** (« wiskas » → Whiskas, « shampoing » → shampooing ; le backlog l'annonçait, ce n'était pas fait) et limitée à l'espèce demandée (« croquettes chien ») ; doublons retirés.
- **Historique gardé avec le compte** (comme promis par la politique de confidentialité) : synchronisé avec l'API simulée et ajouté au module PrestaShop (colonne `historique`, actions `moi` et `donnees`).
- Premium : la page d'abonnement et le retour de paiement disent « Le paiement n'est pas encore ouvert » de façon cohérente ; le comparateur affiche l'invitation Premium dès le choix des favoris.
- Ajout d'un produit : une panne réseau n'est plus présentée comme « ouvre très bientôt ».
- Interface : cibles tactiles de 44 px, contraste du bouton désactivé (6:1), étoile masquée sur « Produit introuvable », « Ne convient pas » / « À vérifier » dans les favoris, raccord de l'en-tête d'accueil, « Lieu de vie », question gestation masquée pour un animal stérilisé, « stérilisée » au féminin, phrase d'intro sur les conditions corrigée (acceptation seulement à la création du compte).
- Textes : « 1 kg e », quantités sans unité, « sachet, sac », lieu avec majuscule, « UE », marques en casse correcte, CGU sans « provisoire » en double ; Supabase ajouté aux hébergeurs (mentions légales).
### Vérifié
- 96 tests (12 nouveaux), `npm run test:module`, build sans avertissement, vocabulaire conforme ; captures 390 et 1280 px regardées (fiches, recherche, abonnement, accueil, produit introuvable, savon) ; contre-vérification : points 1 à 12 corrigés, nouveaux points corrigés ensuite.
### Décisions
- Les produits aux données incohérentes passent en « En cours d'analyse » plutôt que d'être notés : mieux vaut pas de note qu'une note fausse.
- Pas de nouvelle version de méthode : ce sont des corrections de lecture des données, pas de nouvelles pénalités (seul effet sur les notes : le sorbitol n'est plus un sucre).
### Reste (améliorations, non bloquant)
- Noms de produits en langue étrangère dans les bases ouvertes (« Kattenhalsband ») ; l'illustration du cheval ; anciennes lignes d'historique qui gardent l'alerte du profil précédent tant que la fiche n'est pas rouverte ; alternatives absentes une fois sur une fiche de friandises pour chat (délai de la base ouverte, à revoir).
- L'écran `#/validation` est ouvert à tous mais ne montre rien sans la clé `VALIDATION_CLE` (contrôlée par le serveur).
### Prochaine tâche
- Étape 3 : contrôle juridique (`lint:textes`, mentions, page Méthode, ODbL), puis performance et accessibilité. Rapport final le 31/12.
### À faire par Chloé
- [ ] Vérifier l'adresse postale de l'hébergeur Supabase, Inc. pour les mentions légales (je n'ai mis que le nom et le site, faute de source sûre).

## 17 décembre 2026, 17 h 20 — Étape 3 : contrôle juridique
### Fait
- Nouveau contrôle automatique `test/juridique.test.js`, lancé par `npm test` : chaque source citée par une règle existe, avec titre et adresse publique ; sur des produits variés (aliments, friandises, soins, litière, jouet, oiseau, poisson, reptile), **chaque point qui baisse la note et chaque alerte cite sa source** ; mentions « Méthode publique et sourcée… Ne remplace pas l'avis d'un vétérinaire » et ODbL présentes ; aucune note environnementale.
- **Écart trouvé et corrigé** : pour les poissons et les reptiles, les repères nutritionnels n'avaient pas de source publique (choix de la méthode) mais pouvaient baisser la note. Ils sont maintenant affichés « à titre indicatif, sans effet sur la note » (cadre juridique : chaque règle qui baisse une note cite une source publique). La page Méthode l'explique. Effet : la qualité nutritionnelle des aliments pour poissons et reptiles n'est plus pénalisée.
- Mention ODbL vérifiée sur tous les écrans qui affichent des données ouvertes (fiche, recherche, classements, besoins, comparateur, accueil, mentions légales) ; `lint:textes` conforme (43 fichiers).
### Vérifié
- 99 tests, build sans avertissement, vocabulaire conforme ; page Méthode et fiche poisson regardées en 390 et 1280 px.
### À trancher avec Chloé (méthode)
- Trouver une référence publique pour la nutrition des poissons d'ornement (NRC 2011, *Nutrient Requirements of Fish and Shrimp*, par exemple) et des reptiles, si elle veut que ce critère compte à nouveau.
### Prochaine tâche
- Étape 3 : performance (fiche en moins de 2 s), accessibilité, installation PWA iPhone et Android.

## 17 décembre 2026, 17 h 35 — Étape 3 : performance (début) et fin de séance
- Fiche produit : catalogue GREENPATTES, fiche publiée (Supabase, délai ramené à 1,5 s) et bases ouvertes sont maintenant interrogés **en même temps** (auparavant le catalogue était lu d'abord). Mesure Playwright à froid (390 px, sans cache) sur 5 produits : 0,3 à 1,8 s, toutes sous 2 s.
- Tâche « Performance, accessibilité, installation PWA » **pas encore cochée** : restent l'audit d'accessibilité (libellés, ordre de lecture, contrastes de toutes les couleurs) et la vérification de l'installation PWA sur iPhone et Android.
- Déploiement GitHub Pages vérifié après chaque envoi.
### Prochaine tâche
- Accessibilité et installation PWA, puis attente du 30/12 pour la relecture finale sur l'appli déployée.
### À faire par Chloé (récapitulatif)
- [ ] Stripe en mode test + secrets Supabase et GitHub : `docs/premium-stripe.md`.
- [ ] Secrets de l'ajout de produits (`VALIDATION_CLE`, `BREVO_CLE`, `IA_CLE` facultative) : `docs/ajout-produits.md`.
- [ ] Nom du médiateur de la consommation (CGU et CGV Premium) ; adresse postale de l'hébergeur Supabase pour les mentions légales.
- [ ] Décider pour la note des produits de soin sans substance évaluable (entrée du 17/12, 11 h 27) et pour les références nutritionnelles des poissons et reptiles (entrée de 17 h 20).

## 17 décembre 2026, 19 h 00 — Étape 3 : accessibilité et installation PWA
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`).
### Fait
- **Audit d'accessibilité automatique** : nouveau script `npm run a11y` (axe-core, règles WCAG 2.1 A et AA) sur 33 écrans en 390 px, avec et sans compte (accueil, scanner, recherche, classements, favoris, animaux, compte, Premium, pages légales, fiches notée / incomplète / introuvable, ajout de produit…), plus les états intermédiaires (intro 2 et 3, inscription avec erreurs, questionnaire de l'animal étapes 1 à 4, fiche avec un profil chat, menu ouvert).
- Corrigé :
  - contraste du message « Caméra introuvable » sur l'écran Scanner (4,4:1 → blanc, plus de 4,5:1) ; ce message est maintenant annoncé par les lecteurs d'écran (`aria-live`) ;
  - **une seule zone principale par écran** (`<main>`), et plus deux bandeaux : le contenu de chaque écran est rangé dans des repères (bonnes pratiques axe : 0 remarque) ;
  - **changement d'écran annoncé** : à chaque navigation, la lecture reprend au début du nouvel écran ; sur une fiche, au nom du produit (ou à « Produit introuvable », « Connexion impossible ») une fois chargée ; la fiche n'est plus lue en entier automatiquement ;
  - menu ⋯ : le focus du clavier reste dans le menu tant qu'il est ouvert (Échap le ferme, comme avant) ;
  - « Produit introuvable » est maintenant un titre de niveau 1.
- **Installation PWA** : Chrome ne signale aucune erreur de manifeste ni d'installabilité (critères Android remplis : manifeste, icônes 192/512 et masquable, service worker) ; l'appli s'ouvre **hors ligne** après une première visite ; iPhone : icône `apple-touch-icon`, mode plein écran et titre « GP Scan » présents.
- Aide : nouvelle question « Comment installer l'appli sur mon téléphone ? » (iPhone : Safari → Partager → Sur l'écran d'accueil ; Android : Chrome → ⋮ → Installer l'application) ; réponse « Le produit est introuvable » mise à jour (ajout en 3 photos dans l'appli).
### Vérifié
- `npm run a11y` : 0 problème (WCAG 2.1 A et AA, et bonnes pratiques) ; 99 tests ; build sans avertissement ; vocabulaire conforme ; captures 390 et 1280 px regardées (accueil, scanner, aide, fiche, produit introuvable) : aucun débordement, aucun cadre de focus parasite.
- Performance déjà mesurée à 17 h 35 (fiche en 0,3 à 1,8 s à froid).
### Décision
- Installation sur un vrai iPhone et un vrai Android impossible depuis mon environnement : je coche la tâche (critères techniques vérifiés) et l'ajoute à la liste de validation de Chloé.
### Prochaine tâche
- Rapport final (31/12). D'ici là : relecture indépendante sur l'appli déployée le 30 et le 31/12, corrections demandées par Chloé, améliorations (noms de produits étrangers, illustration du cheval, historique d'alertes).
### À faire par Chloé
- [ ] Installer l'appli sur ton iPhone (Safari → Partager → « Sur l'écran d'accueil ») et sur un Android (Chrome → ⋮ → « Installer l'application ») et me dire si l'icône et l'ouverture en plein écran te conviennent (à faire au moment de la validation, rien d'urgent).

## 17 décembre 2026, 19 h 20 — Amélioration : noms de produits en langue étrangère
### Fait
- Quand une fiche des bases ouvertes n'a pas de nom français, l'appli prend le nom anglais s'il existe (plus lisible que « Kattenhalsband ») ; sinon elle garde le nom d'origine et l'indique sous le titre : « Nom d'origine, en néerlandais » (25 langues courantes). Le titre porte la langue (`lang`) pour que les lecteurs d'écran le prononcent correctement. Langue inconnue : le nom principal reste prioritaire et rien n'est signalé.
- Cache local des produits renouvelé (`gp-cache-produits-4`) pour que les fiches déjà vues prennent le nouveau nom.
### Vérifié
- 101 tests (2 nouveaux), build sans avertissement, vocabulaire conforme, `npm run a11y` sur la fiche : 0 problème ; captures 390 et 1280 px du collier 5400585130409 regardées.
### Prochaine tâche
- Améliorations en attendant le 30/12 : illustration du cheval, alertes de l'historique recalculées avec le profil actuel, alternatives parfois absentes sur les friandises pour chat.

## 17 décembre 2026, 19 h 35 — Amélioration : alertes de l'historique et des favoris à jour
### Fait
- Dans l'historique (accueil) et les favoris, la mention « Ne convient pas à … » / « À vérifier pour … » est **recalculée avec l'animal actif et ses réglages actuels** quand la fiche est encore sur le téléphone (cache d'une semaine), avec exactement les mêmes règles que la fiche. Sinon, l'alerte enregistrée n'est montrée que si elle concerne l'animal actif (plus de mention périmée d'un ancien profil). Nouveau module `src/app/compat-liste.js`.
### Vérifié
- Parcours Playwright : compte créé, Rex (chien), terrine pour chat scannée → « Ne convient pas à Rex » ; le profil devient Mina (chat) → plus d'alerte, et l'ancienne ligne « Rex » sans fiche en cache n'affiche plus rien. Capture 390 px regardée.
- 101 tests, build sans avertissement, vocabulaire conforme, `npm run a11y` (accueil, favoris) : 0 problème ; captures 390 et 1280 px.
### Prochaine tâche
- Améliorations en attendant le 30/12 : illustration du cheval, alternatives parfois absentes sur les friandises pour chat.

## 17 décembre 2026, 19 h 55 — Amélioration : alternatives et classements plus fiables
### Fait
- **Alternatives** : les produits du catalogue GREENPATTES dont la composition est publiée sont maintenant proposés eux aussi (comme dans les classements), notés avec exactement les mêmes règles, triés uniquement par score, **sans aucun lien de vente** (l'encart « Disponible sur GREENPATTES » reste réservé à la fiche du produit scanné). Utile pour les catégories pauvres dans les bases ouvertes (friandises pour chat).
- Base ouverte lente ou injoignable : les alternatives et les classements reprennent la dernière liste connue (même de plus de 24 h) au lieu de ne rien afficher (cause probable des alternatives absentes notées le 17/12 à 16 h 40).
- Recherche, classements et alternatives lisent aussi le nom anglais et la langue des fiches (même règle de nom que la fiche).
### Vérifié
- Nouveau test `test/alternatives.test.js` (produit du catalogue mieux noté proposé, aucune adresse greenpattes.com dans la liste ; base ouverte en panne avec liste périmée) : 103 tests ; build sans avertissement ; vocabulaire conforme ; captures 390 et 1280 px d'une fiche notée et des classements.
### Décision
- Mettre les produits GREENPATTES dans les alternatives est conforme au cadre (mêmes règles, tri par score seul, pas de lien) ; la page « Comment nous classons » précise maintenant d'où viennent les produits comparés (bases ouvertes, catalogue greenpattes.com).
### Prochaine tâche
- Améliorations en attendant le 30/12 : illustration du cheval.

## 17 décembre 2026, 20 h 10 — Amélioration : illustration du cheval
- Nouvelle tête de cheval dans le style des autres espèces (face vert clair, crinière et oreilles vert foncé, liste blanche, chanfrein allongé, naseaux) : l'ancienne, très sombre, se lisait mal. Visible sur l'accueil, le choix de l'espèce et les vignettes.
- Vérifié : planche des 11 espèces regardée, captures 390 et 1280 px (accueil, « Ajouter un animal »), 103 tests, build sans avertissement, vocabulaire conforme.
- Prochaine tâche : en attendant le 30/12, corrections demandées par Chloé puis améliorations (finition visuelle, couverture des produits).

## 17 décembre 2026, 22 h 05 — Amélioration : titre de fiche plus parlant
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la finition.
### Fait
- Quand le nom d'un produit n'est que sa marque (« Wolf of Wilderness »), la fiche affiche sous le titre la dénomination déclarée sur l'étiquette (« Nourriture complète pour chien »), raccourcie à 80 caractères. **Garde-fou** : une dénomination contenant une allégation environnementale générique (écologique, durable, green…) n'est jamais reprise — même liste que pour l'emballage, dans `src/scoring/rules.js` (nouvelle fonction partagée `hasGenericClaim` du moteur).
- Produit déjà noté 100/100 : « Ce produit a déjà la note maximale (100/100) : aucune alternative ne peut être mieux notée » au lieu de « Aucun produit mieux noté trouvé pour l'instant ».
### Vérifié
- 105 tests (2 nouveaux, `test/fiche-titre.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` ; captures 390 et 1280 px de la fiche 4260358511474 regardées.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition visuelle et couverture des produits.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 01 h 25 — Amélioration : classements et alternatives beaucoup plus fournis
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la couverture des produits.
### Constat
- Les bases ouvertes limitent une recherche à 100 produits, et seule une fiche sur six environ est assez complète pour être notée : le classement « Aliments pour chat » n'affichait que 8 produits, « Aliments pour chien » 5 environ.
### Fait
- Classements et alternatives lisent maintenant **3 pages de 100 produits en même temps** (les plus scannés en France) : 30 produits affichés pour les chiens, environ 28 pour les chats, plus de candidats pour les alternatives. Temps mesuré : 1 à 1,7 s. Une page en échec (limite de 10 recherches par minute des bases ouvertes) est ignorée ; si aucune ne répond, la dernière liste connue sert, comme avant.
- **Alternatives au bon format** : une boîte « Tin » ou une conserve est reconnue comme aliment humide, et à défaut de mot clair l'humidité déclarée tranche (≤ 14 % sec, ≥ 60 % humide). Ex. Whiskas Lamb Tin : avant, des croquettes proposées ; maintenant des terrines et émincés.
- **Stockage du téléphone protégé** : si le stockage est plein, les copies locales des bases ouvertes (reconstructibles) sont effacées pour que le compte, les animaux, l'historique et les favoris soient toujours enregistrés ; les anciennes versions de ces copies sont effacées au démarrage.
### Vérifié
- 111 tests (6 nouveaux, `test/couverture.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème ; captures 390 et 1280 px des classements chat et chien et de la fiche 4008429957116 regardées (aucun débordement, aucune erreur JavaScript).
### Décision
- 3 pages et non plus : au-delà, on risque la limite de requêtes des bases ouvertes quand on change vite de catégorie. Aucune règle de notation modifiée (pas de nouvelle version de méthode).
### Prochaine tâche
- En attendant le 30/12 : corrections demandées par Chloé, puis finition et couverture (la plupart des fiches non notées manquent d'analyse ou de composition : l'ajout par photos y répond).
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 05 h 10 — Amélioration : recherche plus claire pour l'animal actif
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à deux petites améliorations notées par le testeur le 17/12 (entrée de 9 h 45).
### Fait
- **Résultats de recherche** : chaque produit affiche maintenant « Ne convient pas à Rex » ou « À vérifier pour Rex » selon l'animal actif, calculé avec exactement les mêmes règles que la fiche (espèce, âge, allergies). Le score affiché ne change pas (le même pour tous). Nouvelle fonction partagée `avecCompat` dans `src/data/recherche.js`.
- **Recherche d'une seule lettre** : message « Tapez au moins 2 lettres du nom ou de la marque » au lieu d'un écran vide.
### Vérifié
- 112 tests (1 nouveau dans `test/recherche.test.js` : alerte pour un chien allergique au poulet sur une terrine pour chat, aucune pour un chat, score identique), build sans avertissement, vocabulaire conforme (44 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées : recherche « whiskas » avec Rex (chien) → 17 lignes « Ne convient pas à Rex », aucun débordement ; recherche « w » → message.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition (race saisie librement : suggestions déjà présentes, à revoir) et couverture des produits.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 05 h 45 — Amélioration : poids de l'animal annoncé sur l'étiquette
Suite d'un point noté par le testeur le 17/12 (entrée de 9 h 45 : « croquettes pour chiens de 11 à 25 kg pour un chien de 28 kg »).
### Fait
- Quand le nom ou la dénomination d'un aliment pour chien ou chat annonce un poids d'animal (« Medium 11-25 kg », « jusqu'à 10 kg », « +10 kg », « 25kg+ »), il est comparé au poids déclaré dans le profil. Hors de la plage (avec une tolérance de 10 %) : ligne **« À vérifier pour Rex » — « Étiquette : pour un animal de 11 à 25 kg ; Rex pèse 28 kg. »** Simple lecture de l'étiquette, **sans effet sur le score** (méthode inchangée).
- Un nombre seul (« sac de 12 kg », « 2 x 12 kg ») est la contenance et n'est jamais lu comme un poids d'animal ; au-delà de 100 kg, ignoré. Motifs, tolérance et textes dans `src/scoring/rules.js` (`poidsEtiquette`), lecture dans le moteur (`poidsAnnonce`).
- Aide (« Pourquoi Ne convient pas… ») et CGU 3.4 mentionnent ce critère.
### Vérifié
- 115 tests (3 nouveaux, `test/poids.test.js`), build sans avertissement, vocabulaire conforme. Essai sur la base ouverte : les fiches Companino « Medium Maxi +10 kg » sont bien lues « 10 kg ou plus » ; capture 390 et 1280 px de la fiche 3560071410278 avec un chien de 6 kg : encadré « À vérifier pour Rex » lisible, aucun débordement.
### Prochaine tâche
- En attendant le 30/12 : corrections demandées par Chloé, puis finition et couverture des produits.
### À faire par Chloé
- Rien de nouveau.

## 18 décembre 2026, 07 h 05 — Amélioration : race reconnue même mal tapée
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition (point « race saisie librement » noté à 05 h 10).
### Fait
- Questionnaire de l'animal, champ Race : la saisie est reconnue sans tenir compte des majuscules, accents et tirets (« saint bernard »), par son nom courant (« labrador », « golden », « york », « birman », « malinois »…), par le début du nom (« golden ret ») ou malgré une faute de frappe (« labradro », « berger allemend »). Le champ prend alors le nom de la liste et les caractéristiques sont préremplies (gabarit, poil, museau court…), toujours modifiables.
- Saisie ambiguë (« caniche », « berger ») ou race absente de la liste (« Akita inu ») : gardée telle quelle, rien n'est prérempli.
- Noms courants rangés dans `src/scoring/rules.js` (`profil.racesNomsCourants`) ; reconnaissance dans `src/app/races.js`. Aucun effet sur les notes.
### Vérifié
- 120 tests (5 nouveaux, `test/races.test.js`, dont un qui contrôle chaque nom courant), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Parcours Playwright 390 et 1280 px : « labradro » → « Labrador retriever », aide affichée, étape 2 avec « Grand (25 à 45 kg) » présélectionné ; captures regardées, aucun débordement, aucune erreur JavaScript.
### Prochaine tâche
- En attendant le 30/12 : corrections demandées par Chloé, puis finition et couverture des produits.
### À faire par Chloé
- Rien de nouveau.

## 18 décembre 2026, 07 h 15 — Finition : écran « Produit introuvable » et fin de séance
- Espace ajouté entre l'encadré « Produit introuvable » et l'invitation « C'est un produit pour animal ? Ajoutez-le en 3 photos » (le texte collait à l'encadré).
- Vérifié : 120 tests, build sans avertissement, vocabulaire conforme, captures 390 et 1280 px regardées (accueil, classements chat, Premium, Mon compte, produit introuvable) : aucun débordement.
- Prochaine tâche : en attendant le 30/12 (relecture finale sur l'appli déployée), corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
- À faire par Chloé : rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 10 h 25 (séance programmée de 9 h 47) — Relecture indépendante et corrections
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition à partir d'une nouvelle relecture indépendante (sous-agent testeur, parcours complet sur mobile : compte, profils chien et chat, 8 codes-barres, recherche, classements, fiche, favoris, pages légales, Premium, ajout de produit). Le site déployé et les images des bases ouvertes ne sont pas joignables depuis l'environnement de Fred : test sur le même build en local.
### Corrigé
- **Allergènes en langue étrangère** : « Huhn », « Kip », « Pollo », « Rind », « Lamm », « Lachs », « Milch »… reconnus (allemand, néerlandais, italien, espagnol) ; une pâtée allemande au poulet affichait « Rien à signaler » pour un chat allergique au poulet. Les viandes nommées dans ces langues comptent aussi comme premier ingrédient adapté (« 30 % Rind » n'est plus jugé « peu adapté »). Espèce reconnue dans « für Katzen », « Hundefutter », « per gatti », « para perros ».
- **Liste d'ingrédients illisible courte** (« éQuilibre BIO ainstinct ») : plus de note ni de « Rien à signaler » ; fiche « En cours d'analyse », et le produit ne figure plus dans les alternatives « qui conviennent ».
- **Aliments humides** : « Tin », « pouch », conserve, canette, effilés, « en sauce » reconnus pour l'humidité par défaut (78 % au lieu de 10 %). Whiskas Lamb Tin passait à tort à 8/50 en qualité nutritionnelle (risque de dénigrement).
- **Friandises** : trachées, oreilles, tendons, sabots, nerfs de bœuf… rangés en friandises, plus dans « Aliments pour chien » ni dans les alternatives de croquettes.
- **Fiche quittée pendant le chargement** : plus d'erreur JavaScript, et le produit est bien ajouté à l'historique.
- **Classements** : « Ne convient pas à Rex » / « À vérifier pour Rex » pour l'animal actif, comme dans la recherche (rang et score inchangés). La mention « Produits vendus sur greenpattes.com… » n'apparaît que si la liste en contient.
- **Poids** : un poids peu vraisemblable pour l'espèce (300 kg pour un chien) est refusé avec un message ; le poids est effacé si l'on change l'espèce et qu'il ne convient plus (32,5 kg gardés pour un chat). Maximums dans `src/scoring/rules.js` (`profil.poidsMaxKg`), sans effet sur les notes.
- **Confirmation** « Profil de Rex enregistré » après l'enregistrement d'un profil ; page Besoins : message « Aucun produit noté pour l'instant » au lieu d'un titre suivi de rien ; coupures de mots évitées (« ci- / dessous » sur le scanner, « à / Minou ? » sur l'accueil).
### Vérifié
- 128 tests (8 nouveaux, `test/relecture-1812.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Parcours Playwright 390 et 1280 px regardés : classement chien avec badges, fiche de la pâtée illisible (« En cours d'analyse »), fiche quittée au bout de 0,25 s (aucune erreur, historique à jour), saisie de 300 kg refusée, changement d'espèce, message de confirmation.
### Décisions
- Pas de nouvelle version de méthode : ce sont des corrections de lecture des étiquettes (langue, format, famille), les grilles et seuils sont inchangés. Clés des copies locales des classements, alternatives et besoins changées pour que les anciennes notes ne restent pas affichées.
- Points du testeur laissés tels quels : « version 1.0-provisoire » (exigé par le cahier des charges : méthode marquée provisoire) ; score répété dans « Score Santé : 50/100 selon la méthode… » (formulation du cadre juridique) ; pastille de couleur d'un critère sous « Points d'attention » (elle indique le niveau du critère).
### Prochaine tâche
- En attendant le 30/12 : vignettes de produit (illustration de l'espèce visible pendant le chargement de la photo), puis finition et couverture des produits.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 13 h 20 (séance programmée de 12 h 49) — Amélioration : vignettes de produit
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition (point noté à 10 h 25).
### Fait
- **Vignettes de produit** (historique, favoris, recherche, classements, besoins, alternatives, tête de la fiche) : l'illustration de l'espèce s'affiche tout de suite ; la photo du produit la recouvre en fondu dès qu'elle est chargée. Photo absente ou en erreur : l'illustration reste. Avant, on voyait un carré blanc vide pendant le chargement sur réseau lent. Fondu désactivé si l'utilisateur a demandé moins d'animations.
- Une seule fonction partagée `vignetteProduit` dans `src/ui.js` (3 copies du même code retirées de l'accueil, des favoris et de la fiche).
### Vérifié
- 130 tests (2 nouveaux, `test/vignette.test.js`, dont l'échappement de l'adresse de l'image), build sans avertissement, vocabulaire conforme (45 fichiers), `npm run a11y` : 0 problème.
- Parcours Playwright 390 et 1280 px avec images simulées : photo lente (3 s) → illustration du chien puis photo ; photo en erreur → illustration du chat ; sans photo → lapin ; photo rapide → photo. Captures regardées (historique, fiche 4008429957116) : aucun débordement, aucune erreur JavaScript.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 16 h 20 (séance programmée de 15 h 47) — Fiabilité : rappels et catalogue jamais publiés vides
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la fiabilité.
### Constat
- Déploiement de la nuit (18/12, 4 h) : RappelConso n'a pas répondu (« fetch failed »). Le script a alors publié une **liste de rappels vide** jusqu'au déploiement suivant (6 h 53) : pendant ces 3 heures, les alertes de rappel Premium ne pouvaient rien signaler. Le catalogue GREENPATTES avait le même défaut (boutique injoignable la nuit → catalogue vide, plus d'encart « Disponible sur GREENPATTES »).
### Fait
- **Workflow** : nouvelle étape qui reprend d'abord `rappels.json` et `greenpattes.json` du dernier déploiement ; ils ne sont remplacés que par une lecture réussie.
- **Rappels** : jusqu'à 3 essais espacés (erreur réseau, 429, 5xx ; délai maximal par essai) ; une liste qui compte moins de la moitié des rappels déjà publiés est refusée (lecture probablement incomplète) et la précédente est gardée. Même garde-fou pour le catalogue (moins de la moitié des produits publiés → catalogue précédent gardé). Fichier précédent tronqué : ignoré. Fonctions communes dans `scripts/donnees-publiees.mjs`.
- **Appli** : une liste de rappels vide faute de mise à jour ne remplace plus la liste datée déjà enregistrée sur le téléphone (`choisirListe` dans `src/app/rappels.js`).
### Vérifié
- 136 tests (6 nouveaux, `test/donnees-publiees.test.js`), build sans avertissement, vocabulaire conforme ; essai réel du script hors réseau : 3 essais puis « Liste précédente gardée » ; sans fichier précédent, liste vide datée `null` comme avant. Captures 390 et 1280 px (Mon compte, Alertes de rappel) regardées : inchangées, aucun débordement.
- Déploiement GitHub Pages : la nouvelle étape a bien repris les deux fichiers publiés, puis 92 codes-barres de rappels relus.
### Décision
- Seuil de 50 % : une baisse de moitié en une nuit n'est pas vraisemblable (fenêtre de 3 ans pour les rappels, 462 produits au catalogue). Aucune règle de notation modifiée.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 19 h 25 (séance programmée de 18 h 49) — Lecture des étiquettes : friandises pour rongeurs, lapins et oiseaux
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la couverture des espèces autres que chien et chat.
### Constat
- Sondage des bases ouvertes (lapins, rongeurs, oiseaux, poissons, chevaux) : la plupart des fiches n'ont ni composition ni analyse (« En cours d'analyse », normal). Mais les bâtonnets et bonbons (« Original Kräcker », « Baguettes pour oiseaux », « Drops + Carotte », « Baguettes pour rongeurs… chocolatées ») étaient rangés en aliments complets : faute d'analyse nutritionnelle, ils restaient sans note alors que leur composition suffit pour la grille Friandises.
### Fait
- Mots « baguette(s) », « Kräcker », « cracker(s) », « Knabberstange(n) », « drops » ajoutés aux mots des friandises (`src/scoring/rules.js`, `familyWords.friandises`). 7 produits concernés dans les 300 plus scannés de chaque espèce, tous des aliments complémentaires ; aucun aliment pour chien ou chat touché.
- Exemples : Kräcker lapin → 56/100 Bon ; Drops + Carotte → 74/100 Bon ; bâtonnets au chocolat pour rongeurs → alerte théobromine (EFSA 2008) et score plafonné à 10/100.
- Clés des copies locales des classements, besoins et alternatives changées (`-6`, `-3`, `-5`) pour que les anciennes familles ne restent pas affichées.
### Vérifié
- 139 tests (3 nouveaux, `test/friandises-nac.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème. Captures 390 et 1280 px regardées (classement rongeurs, fiches 3257980617897 et 4008239250049) : aucun débordement, aucune erreur JavaScript.
### Décision
- Pas de nouvelle version de méthode : correction de la famille lue sur l'étiquette, grilles et seuils inchangés (comme le 18/12 pour les trachées). Pas de classement « Friandises pour rongeurs / lapins / oiseaux » : 1 à 3 produits notés seulement, l'écran serait presque vide.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 18 décembre 2026, 22 h 25 (séance programmée de 21 h 47) — Lecture des étiquettes : énergie mal saisie
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la couverture des produits.
### Constat
- Sondage des 300 aliments pour chat et pour chien les plus scannés en France : plusieurs fiches complètes (composition et analyse) restaient « En cours d'analyse » uniquement parce que l'**énergie** saisie dans la base ouverte était absurde (« 50 kcal » ou « 0,4 kcal » pour 100 g de croquettes à 34–37 % de protéines). L'énergie ne compte pas dans le score : c'était un contrôle de cohérence, mais ici c'est l'énergie qui est fausse, pas l'analyse.
### Fait
- **Énergie incohérente ignorée** quand le format est connu (humidité déclarée, ou nom qui annonce des croquettes / un aliment sec, sans mot d'aliment humide) **et** que protéines + graisses + fibres + cendres, ramenées à la matière sèche, restent possibles (≤ 102 %). La fiche l'indique dans le détail du critère : « Énergie déclarée (50 kcal pour 100 g) incohérente avec les protéines et matières grasses annoncées : erreur de saisie probable, valeur non utilisée (l'énergie ne compte pas dans le score). »
- Format seulement supposé (terrine sans humidité déclarée, nom sans indication) ou analyse impossible en matière sèche : toujours « En cours d'analyse », comme avant.
- Valeurs dans `src/scoring/rules.js` (`nutrition.dryWords`, `texts.energyIgnored`, commentaire de `nutrition.implausible`) ; moteur : `energyIncoherent`, `knownMoisture`, `analysisImplausible(…, humidité)`. Page Méthode complétée. Clés des copies locales des classements, besoins et alternatives changées (`-7`, `-4`, `-6`).
- Effet mesuré : 5 produits de plus notés parmi les 600 sondés (3 pour chat, 2 pour chien), aucune note existante modifiée.
### Vérifié
- 143 tests (4 nouveaux, `test/energie.test.js` : énergie ignorée, score identique à celui sans énergie, note affichée ; terrine sans humidité, format inconnu, matière sèche impossible et « croquettes en sauce » toujours refusés), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (fiches 3222270494083 et 5425039486406, détail « Qualité nutritionnelle » ouvert, page Méthode) : texte lisible, aucun débordement, aucune erreur JavaScript.
### Décision
- Pas de nouvelle version de méthode : c'est une correction de lecture des données (comme le 17/12 pour les analyses impossibles), aucune grille ni aucun seuil ne change.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 19 décembre 2026, 01 h 25 (séance programmée de 0 h 49) — Couverture : classement « Litières pour chat »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la couverture des produits non alimentaires.
### Constat
- Le classement « Litières pour chat » ne montrait qu'**un seul produit** : il ne lisait que l'étiquette `en:cat-litter` (2 fiches en France), alors que la plupart des litières vendues en France sont étiquetées « Litière pour animaux familiers (norme NF V 19-001) » (`en:pet-litter`, 42 fiches).
- Les litières en **attapulgite** (« hormite », palygorskite : une argile minérale) restaient « En cours d'analyse » : la matière n'était pas reconnue.
### Fait
- Classement et alternatives des litières pour chat : lecture de `en:cat-litter` **et** `en:pet-litter`. Les litières annoncées pour une autre espèce (rongeurs, lapins) restent exclues ; une phrase l'explique sous l'intro du classement. Les alternatives restent limitées aux litières annoncées pour le chat.
- Attapulgite, palygorskite et hormite ajoutées aux matières de litière et aux matières minérales (même règle que l'argile et la sépiolite, source Padrid 2000) dans `src/scoring/rules.js`.
- Listes (classements, recherche, favoris…) : la **matière lue dans la composition** s'affiche après la marque pour les litières (« Auchan · silice ») ; deux litières de même marque et même nom mais de matières différentes ne sont plus fusionnées. Doublons repérés sans tenir compte des accents ni des majuscules (« Hygiene » / « Hygiène »). Hors litières, le regroupement par marque et nom ne change pas.
- Clés des copies locales changées (`gp-classement8-`, `gp-alt7-`) et purge au démarrage mise à jour.
- Effet : 13 litières notées dans le classement au lieu d'une.
### Vérifié
- 149 tests (6 nouveaux, `test/litieres.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (classement litières, fiche 3270190696650, recherche « whiskas », classements chat et chien, favoris) : aucun débordement, aucune erreur JavaScript ; la recherche « whiskas » garde le même regroupement qu'avant.
### Décisions
- Pas de nouvelle version de méthode : l'attapulgite est une argile, la règle « matière minérale sans mention sans poussière » existante s'applique ; aucune grille ni aucun seuil ne change. Le biocide déclaré sur une litière (ammonium quaternaire) n'est pas pénalisé : aucune règle sourcée ne le prévoit.
- Pas de classement « Litières pour rongeurs » : 3 produits notés seulement.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 19 décembre 2026, 04 h 20 (séance programmée de 3 h 49) — Finition : noms et marques lisibles
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Passage en revue de tous les classements en direct (10 catégories). Les rayons soins, hygiène et jouets restent presque vides dans les bases ouvertes (moins de 5 fiches en France) : pas de nouveau classement possible.
- Défauts d'affichage dans les listes et sur les fiches : marques en capitales (« CARREFOUR FRANCE », « CATSAN », « PEDIGREE »), marque répétée en tête du nom (« Whiskas » au-dessus de « Whiskas Lamb Tin », « Royal Canin - Chat Adulte… »), poids collé au nom en plus de la quantité (« … en gelée 85G » puis « 85 g »).
### Fait
- `cleanBrand` : mots en capitales de 4 lettres ou plus remis en forme (« Carrefour France », « Pedigree ») ; sigles courts (« N&D », « HPM ») et écritures officielles en capitales (GREENPATTES, IAMS, AATU) gardés.
- Nouvelle fonction d'affichage `nomEtMarque` (`src/data/normalize.js`) : retire la marque répétée en tête du nom (seulement entre deux mots et s'il reste un vrai nom), masque la marque quand elle est le nom, retire le poids en fin de nom (gardé sur la fiche si aucune quantité n'est déclarée à part).
- Utilisée partout où un produit est nommé : historique de l'accueil, favoris, recherche, classements, besoins, alternatives, tête de la fiche, comparateur. L'accueil réutilise désormais la ligne de liste commune (copie du code retirée).
- **Affichage seulement** : le nom lu par le moteur garde la marque et le poids (l'espèce ou la famille lue dans le nom ne change pas) ; aucune note ne change.
### Vérifié
- 154 tests (5 nouveaux, `test/nom-marque.test.js`), build sans avertissement, vocabulaire conforme (45 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (classements chat, litières, friandises chien ; fiches 4008429957116 « Lamb Tin · Whiskas » et 9003579311776 « Chat Adulte Stérilisé, Émincé en gelée · Royal Canin · 85 g » ; accueil avec historique) : aucun débordement, aucune erreur JavaScript.
### Décision
- Pas de nouvelle version de méthode : aucune règle de notation touchée.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 19 décembre 2026, 06 h 54 (séance programmée de 6 h 49) — Performance : premier lancement plus léger
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la performance.
### Constat
- Au premier lancement, le téléphone téléchargeait et lisait en un seul bloc le code de tous les écrans (294 kB, 93 kB compressés), y compris des pages rarement ouvertes (pages légales, Premium, comparateur, alertes de rappel, ajout de produit, écran de validation de Chloé).
### Fait
- **Écrans rarement ouverts chargés à la demande** (`src/main.js`) : Premium (page, souscription, bienvenue), comparateur, alertes de rappel, ajout d'un produit, validation, Mentions légales / Confidentialité / CGU / CGV. Paquet du lancement : **238 kB (76 kB compressés), −18 %**. Accueil, scanner, fiche, recherche, classements, Mes animaux et compte restent dans le paquet principal.
- Un écran différé qui arrive après qu'on a déjà changé de page est ignoré (pas d'écran qui « saute »).
- Nouvel écran « Cette page n'a pas pu s'ouvrir » (réseau coupé sans appli installée, ou nouvelle version publiée entre-temps) avec « Réessayer » et « Retour à l'accueil ».
- `dateLongue` déplacée dans `src/util.js` (le compte n'importe plus l'écran Premium).
### Vérifié
- 158 tests (4 nouveaux, `test/ecrans-differes.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (Premium, souscription, CGV, mentions, comparateur, rappels, ajout, validation, Mon compte, écran d'échec) : aucun débordement, aucune erreur JavaScript.
- Playwright : chargement bloqué → écran d'échec, « Réessayer » → CGU affichées ; Premium lent puis Favoris → Favoris reste affiché ; retour arrière vers les mentions légales ; **appli installée puis hors ligne** : Confidentialité, Premium et comparateur s'ouvrent (tous les fichiers sont dans le pré-cache du service worker).
### Décision
- Aucune règle de notation touchée. Compatible avec la future application Capacitor (chargement à la demande standard).
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition, performance et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 19 décembre 2026, 09 h 55 (séance programmée de 9 h 47) — Nouveau : partager une fiche produit
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à une amélioration qui sert l'objectif « faire connaître GREENPATTES ».
### Fait
- **Bouton « Partager »** (flèche sortant d'un carré) en haut de chaque fiche notée, à côté de l'étoile des favoris. Il ouvre la feuille de partage du téléphone (SMS, WhatsApp, e-mail…) avec le lien public de la fiche et un texte factuel : « Émincé en gelée · Royal Canin : score Santé 83/100 (Excellent) selon la méthode GREENPATTES Scan, version 1.0-provisoire. Ne remplace pas l'avis d'un vétérinaire. » Médicament : « non noté » ; fiche incomplète : « en cours d'analyse ». Aucun jugement sur le produit (tableau Vocabulaire).
- Sans feuille de partage (ordinateur, certains navigateurs) : le texte et le lien sont copiés (« Lien de la fiche copié ») ; si la copie est refusée, le lien s'affiche sous la barre pour être copié à la main.
- **Lien ouvert par quelqu'un qui n'a pas encore de compte** : intro / création de compte comme d'habitude, puis la fiche partagée s'ouvre directement (après le profil de l'animal pour un nouveau compte). Seules les adresses de fiches produit sont retenues, une seule fois, pendant 24 h.
- Lien toujours vers l'adresse publique (`URL_PUBLIQUE` dans `src/app/partage.js`), pour que les liens restent valables depuis la future application des stores. Titre de la fiche toujours centré avec deux boutons à droite.
### Vérifié
- 164 tests (6 nouveaux, `test/partage.test.js` : texte, vocabulaire, lien, destination retenue une fois et 24 h, adresses refusées, partage / annulation / copie / échec), build sans avertissement, vocabulaire conforme (46 fichiers), `npm run a11y` : 0 problème.
- Playwright 390 px : copie du lien et message, feuille de partage simulée (titre, texte, adresse), lien affiché sans débordement si la copie échoue, lien ouvert sans compte → inscription → retour sur la fiche ; nouveau compte sans animal : intro → inscription → profil en 4 étapes → fiche partagée. Captures 390 et 1280 px regardées (fiche notée, fiche « Produit introuvable » sans bouton de partage) : aucun débordement, aucune erreur JavaScript.
### Décisions
- Pas de bouton de partage sur « Produit introuvable » (rien à partager). Aucune donnée personnelle dans le lien ni le texte (ni prénom, ni animal).
- Phase C : dans l'application des stores, le partage passera par le module de partage natif de Capacitor (même texte, même lien) ; la copie du lien sert de secours d'ici là.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35). À tester : le bouton Partager sur une fiche, depuis son téléphone.
- Déploiement GitHub Pages du commit d63705c : réussi.

## 19 décembre 2026, 12 h 55 (séance programmée de 12 h 49) — Alternatives du même âge
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Fiche « Lamb Tin · Whiskas » (aliment pour chat adulte, sans animal renseigné) : 2 des 4 alternatives étaient des aliments **pour chaton** (« Wilderness Kitten », « Recette Chaton n° 20 »). Avec un animal dont l'âge est connu, la compatibilité faisait déjà ce tri ; sans âge, rien ne le faisait.
### Fait
- **Alternatives du même stade de vie** (chien, chat, furet ; aliments et friandises) quand l'âge de l'animal n'est pas connu : le stade lu sur l'étiquette du produit scanné (chaton/chiot/junior, adulte, senior, ou rien = adulte) donne un âge type (`lifeStages.ageTypique` dans `src/scoring/rules.js`), et seules les alternatives qui conviennent à cet âge sont gardées, avec les mêmes repères FEDIAF que la compatibilité. Pour un chiot ou un chaton : seulement des aliments annoncés pour lui ou pour tous les âges. Produit « chat et chaton » : aucun tri. Avec l'âge de l'animal : c'est son âge qui compte, comme avant.
- Moteur : fonctions `stadeDeVie` et `stadeConvient` (`src/scoring/engine.js`), sans valeur en dur. Sous-titre des alternatives : « Même espèce, même catégorie, même âge, triés uniquement par score Santé » quand le tri s'applique. Page « Comment nous classons » complétée.
- **Aucune note ne change** : seul le choix des produits comparés change ; le tri reste uniquement par score.
### Vérifié
- 172 tests (8 nouveaux, `test/alternatives-age.test.js` : stades lus, adulte, sans stade, chaton, senior, « chat et chaton », profil avec âge, notes identiques), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (fiche 4008429957116 avec données réelles : plus que Carny Adult et Terrine Plaisir Bio, sous-titre « même âge » ; page « Comment nous classons ») : aucun débordement, aucune erreur JavaScript.
### Décision
- Pas de nouvelle version de méthode : aucune grille, aucun seuil, aucune note touchés (choix des produits comparés seulement, documenté sur « Comment nous classons »).
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 19 décembre 2026, 13 h 00 (même séance) — Classements : filtre par âge
### Fait
- **Puces « Tous · Chaton · Adulte · Senior »** (« Chiot » pour le chien) sous l'intro des classements d'aliments et de friandises pour chien et chat. Une puce garde les produits dont l'étiquette annonce cet âge, ou tous les âges ; « Adulte » garde aussi les produits sans âge précis (une phrase l'explique sous les puces). **Notes et ordre inchangés** (toujours par score Santé). Aucune puce pour les litières, lapins, rongeurs, oiseaux, poissons, chevaux.
- Libellés et stades dans `src/scoring/rules.js` (`lifeStages.filtres`) ; fonctions `agesClassement` et `stadeDuFiltre` (`src/data/recherche.js`) ; stade de vie gardé dans chaque ligne de classement. Copie locale : les 30 premiers de la liste complète et de chaque âge (clé `gp-classement9-`, purge au démarrage mise à jour).
### Vérifié
- 174 tests (2 nouveaux dans `test/alternatives-age.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème (contraste de la puce active corrigé : texte #00403F sur #A4E6C3).
- Captures 390 et 1280 px regardées (chat · Chaton, chat · Adulte, chien · Senior, lapin sans puces) : puces sur une seule ligne à 390 px, aucun débordement, aucune erreur JavaScript.
### Décision
- Filtre strict sur ce qu'annonce l'étiquette (pas d'aliment adulte sous « Senior ») : c'est un filtre que l'utilisateur choisit, pas une recommandation. Aucune règle de notation touchée.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau. À tester : les puces d'âge dans Classements, et les alternatives d'un aliment pour chat adulte (plus d'aliment pour chaton).
- Déploiements GitHub Pages des commits aa998ea et d634c2d : réussis.

## 19 décembre 2026, 16 h 20 (séance programmée de 15 h 47) — Recherche : filtres par espèce et « Notés »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Recherche « croquettes » : 23 résultats mélangés (18 chat, 4 chien), dont 16 aux informations manquantes ; pour trouver les produits notés pour son chien, il fallait faire défiler toute la liste.
### Fait
- **Puces de filtre sous le nombre de résultats** : « Toutes · Chat · 18 · Chien · 4 » (seulement si les résultats couvrent au moins 2 espèces) et « Notés · 7 » (seulement s'il y a à la fois des produits notés et non notés). Filtres combinables, appliqués dans l'appli sur les résultats déjà reçus (aucune requête de plus), compteur « 23 résultats · 4 affichés », phrase « Espèce lue sur l'étiquette. Ordre et notes inchangés. », message et marche à suivre si aucun produit ne correspond.
- Fonctions `especesResultats` et `filtrerResultats` (`src/data/recherche.js`) ; boutons accessibles (`aria-pressed`, focus gardé sur la puce touchée), même apparence que les puces d'âge des classements.
### Vérifié
- 178 tests (4 nouveaux, `test/recherche-filtres.test.js` : espèces comptées et triées, filtre espèce, « Notés » combiné, liste et scores jamais modifiés), build sans avertissement, vocabulaire conforme (46 fichiers), `npm run a11y` : 0 problème.
- Playwright 390 et 1280 px sur données réelles (« croquettes ») : Chien → 4 affichés, Chien + Notés → 1 affiché, focus conservé, aucun débordement, aucune erreur JavaScript ; captures regardées (à 390 px la puce « Notés » passe sur une deuxième ligne, lisible).
### Décision
- Les produits dont l'espèce n'est pas reconnue sur l'étiquette restent sous « Toutes » seulement (filtre sur ce que dit l'étiquette, pas de supposition). Aucune présélection selon l'animal actif : la recherche reste neutre. Aucune règle de notation touchée.
### Prochaine tâche
- En attendant le 30/12 (relecture finale sur l'appli déployée) : corrections demandées par Chloé, puis finition et couverture des produits. Rapport final le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35). À tester : une recherche « croquettes », puis les puces Chien / Chat / Notés.

## 19 décembre 2026, 16 h 35 (même séance) — Noms : âge collé au chiffre
### Fait
- À l'affichage seulement, une espace est ajoutée entre un chiffre et « mois » / « an(s) » collés dans le nom (« Kitten 12mois » → « Kitten 12 mois », « Sec stérilisé au saumon 1an et + » → « 1 an et + ») ; données notées inchangées (`nomEtMarque`, `src/data/normalize.js`).
### Vérifié
- 179 tests (1 nouveau dans `test/nom-marque.test.js`, mot voisin « 3ansonia » intact), build sans avertissement, vocabulaire conforme. Captures 390 et 1280 px regardées (fiche 3182550702423, recherche « whiskas » : une seule espèce → seule la puce « Notés · 4 » s'affiche) : aucun débordement, aucune erreur JavaScript.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition et couverture des produits. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.
- Déploiements GitHub Pages des commits 0f22c01 et eeea184 : réussis.

## 19 décembre 2026, 19 h 20 (séance programmée de 18 h 49) — Aide : questions à jour et regroupées
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- La page Aide (7 questions) ne parlait ni des fonctions ajoutées depuis (partage d'une fiche, filtres des classements et de la recherche), ni de Premium, de la résiliation, de la suppression du compte, ni des fiches sans note.
### Fait
- Page Aide en 3 groupes : **Utiliser l'appli** (scanner, trouver les mieux notés, partager une fiche, produit introuvable, installer), **Notes et alertes** (score Santé, pourquoi pas de note — « En cours d'analyse » et médicaments —, « Ne convient pas », information fausse), **Compte et Premium** (contenu et prix, résiliation, données, suppression du compte). 6 nouvelles questions, chacune avec un lien vers la page utile (Comment nous classons, Premium, CGV…).
- Prix repris de la source unique `PRIX` (`src/app/premium-api.js`) ; réponses vérifiées contre les écrans (Mon compte, CGV art. 8, écran de suppression).
- Espaces insécables dans les guillemets et avant « ? » / « : » : plus de « « » seul en fin de ligne à 390 px.
### Vérifié
- 181 tests (2 nouveaux, `test/aide.test.js`), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées, toutes les réponses ouvertes : aucun débordement, aucune erreur JavaScript, liens internes valides.
### Décision
- Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition et couverture des produits. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 19 décembre 2026, 19 h 45 (même séance) — Typographie : espaces insécables partout
### Constat
- À 390 px, des guillemets ou un « + » se retrouvaient seuls en bout de ligne ailleurs que dans l'Aide (« Sec stérilisé au saumon 1 an et » / « + » dans la recherche).
### Fait
- `insecables` et `typographier` (`src/util.js`) : espace insécable dans les guillemets, avant « ? ! : ; » et avant un « + » final. Appliqué à tout ce qui s'affiche par un observateur sur la racine de l'appli (`src/main.js`), y compris le contenu chargé après coup (fiches, recherche) ; champs de saisie exclus. Affichage seulement : données, textes partagés et notes inchangés.
### Vérifié
- 182 tests (`test/aide.test.js` : cas des guillemets, ponctuation, « + » final, adresses web et heures intactes), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (accueil, Méthode, Comment nous classons, Mon compte, fiche 9003579311776, recherche « croquettes », classements, Premium, Aide) : « 1 an et + » sur une ligne, aucun débordement, aucune erreur JavaScript.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition et couverture des produits. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.
- Déploiement GitHub Pages du commit c788dc9 : réussi.

## 19 décembre 2026, 22 h 20 (séance programmée de 21 h 47) — Accueil : familles à toucher
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Sur l'accueil d'un nouvel utilisateur, les 5 icônes « Ce que l'appli analyse » (Aliments, Friandises, Soins, Litières, Jouets) ressemblaient à des boutons mais ne faisaient rien ; et les classements n'étaient accessibles que par l'icône du haut, sans libellé.
### Fait
- **Chaque famille se touche** : elle s'ouvre sous les icônes sur « Litières : ce qui compte dans la note », avec ses 3 critères et leur poids (barres et « 40 pts »), un résumé factuel de ce qui est examiné, le lien **« Voir le classement : litières pour chat »** quand il existe un classement de cette famille pour l'espèce de l'animal actif (sans animal : chat, puis chien), et « Toute la méthode ». Un second appui referme ; une seule famille ouverte à la fois ; le détail défile au-dessus de la barre d'onglets.
- Critères et poids repris de `rules.families` ; résumés ajoutés dans `src/scoring/rules.js` (`resume`, texte seulement). Fonction `categorieFamille` (`src/data/recherche.js`) : jamais le classement d'une autre espèce que celle de l'animal (chien → pas de lien « litières pour chat » ; lapin → pas de lien friandises).
### Vérifié
- 184 tests (2 nouveaux, `test/accueil-familles.test.js` : classement de la bonne espèce ou aucun, poids = 100 par famille, résumés présents, liens), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème ; axe-core aussi sur la section ouverte : 0 problème.
- Playwright 390 px (sans animal, avec un chien) et 1280 px (avec un chat) : ouverture, fermeture, `aria-expanded`, lien vers le bon classement qui s'ouvre, aucun débordement, aucune erreur JavaScript ; captures regardées.
### Décision
- Aucune règle de notation touchée, pas de nouvelle version de méthode (texte d'explication seulement).
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35). À tester : sur l'accueil (avant le premier scan), toucher « Litières » ou « Aliments ».

## 19 décembre 2026, 22 h 35 (même séance) — Classements courts : invitation à scanner
### Constat
- Classements peu fournis (ex. « Aliments pour lapin » : 1 produit noté avec les bases ouvertes seules) : la page paraissait vide, sans explication.
### Fait
- Sous un classement de moins de 5 produits : carte « Peu de fiches complètes pour l'instant » (seuls les produits à l'étiquette complète sont notés et classés ; scannez les produits de votre animal, la fiche propose de les ajouter) et lien « Scanner un produit ». Rien ne change pour les classements fournis. Seuil `PEU_DE_PRODUITS` dans `src/ecrans/classements.js` (affichage seulement).
### Vérifié
- 184 tests, build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème. Captures 390 et 1280 px regardées (lapin : carte affichée ; chat : liste longue, pas de carte) : aucun débordement, aucune erreur JavaScript.
### Décision
- Texte neutre sur l'ajout (« la fiche vous propose de les ajouter ») : vrai que l'envoi de photos soit ouvert ou en attente des clés de Chloé. Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.
- Déploiements GitHub Pages des commits dba1744 et a7fc354 : réussis.

## 20 décembre 2026, 01 h 15 (séance programmée de 00 h 49) — Écrans vides plus utiles
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- « Mes favoris » vide : seulement « touchez l'étoile », sans moyen d'aller vers un produit.
- Scanner sans caméra (ordinateur, accès refusé) : les conseils de visée « Tenez le téléphone à 15 cm… » restaient affichés alors que seule la saisie du code est possible.
### Fait
- Favoris vides : bouton « Scanner un produit » et lien « Voir les produits les mieux notés » (classements) dans la carte (`src/ecrans/favoris.js`, icône dimensionnée dans `src/styles/ecrans.css`).
- Scanner : conseils de visée masqués quand la caméra est absente ou refusée (`src/ecrans/scan.js`).
### Vérifié
- 184 tests, build sans avertissement, vocabulaire conforme (46 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (favoris vides, scanner sans caméra, fiche « Produit introuvable », Mes animaux, rappels, besoins) : aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit 0c42dd2 : réussi.

## 20 décembre 2026, 03 h 52 (séance programmée de 03 h 49) — Fiches à compléter : demande adaptée à la famille
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Tour de 9 fiches réelles d'autres espèces et familles (friandise oiseau 4008239212580, friandise cheval 3583781621222, aliment poisson 4004218739901, aliment hamster 3608141629707, graines perruche 3609230255180, litière 3596710185412, shampooing chien 3770001288871, antiparasitaire 3355660034009, jouet chien 5414365066321) : notes, alertes et mentions correctes, aucun débordement. Un seul défaut : sur une fiche « En cours d'analyse », la phrase d'aide demandait toujours « (photos de l'étiquette, ingrédients, analyse) », même pour un jouet ou une litière (où ce sont les matériaux qui servent) ou un shampooing (pas d'analyse).
### Fait
- La phrase demande maintenant seulement ce qui sert à noter la famille, d'après `rules.minimumData` : aliments → liste des ingrédients et constituants analytiques ; friandises et soins → liste des ingrédients ; litières et jouets → matière ou matériaux. Libellés dans `rules.texts.aCompleter`, fonction `texteACompleter` (`src/data/completer.js`), affichage seulement.
### Vérifié
- 185 tests (1 nouveau, `test/completer.test.js`), build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (jouet, shampooing, aliment poisson) : aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée, pas de nouvelle version de méthode.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit a777f57 : réussi.

## 20 décembre 2026, 07 h 10 (séance programmée de 06 h 49) — Typographie : apostrophes françaises
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Tour des écrans Premium, souscription, Mon compte, rappels, photo, validation, comparateur, CGV : aucun débordement ; seul défaut visible, les apostrophes droites (« l'appli », « jusqu'à ») au lieu de l'apostrophe typographique française.
### Fait
- `apostrophes` (`src/util.js`) : apostrophe typographique (’) entre deux lettres, appliquée avec les espaces insécables par l'observateur d'affichage (`typographier`). Affichage seulement : données, textes partagés, champs de saisie et attributs inchangés ; rien dans le code ne relit le texte affiché.
### Vérifié
- 186 tests (1 nouveau dans `test/aide.test.js` : lettres seulement, adresses et guillemets simples intacts), build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (photo, comparateur, fiche 3182550702423, Méthode) : « l’appli », « d’analyse », mentions obligatoires lisibles, aucun débordement, aucune erreur JavaScript.
### Décision
- Les mentions obligatoires s'affichent avec l'apostrophe typographique (même texte, typographie française). Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).

## 20 décembre 2026, 10 h 20 (séance programmée de 9 h 47) — Premier lancement et Mon compte : finitions
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Parcours d'un nouvel utilisateur (intro en 3 écrans → « Votre compte GREENPATTES » → inscription, envoi vide) : tout fonctionne ; deux défauts visibles :
  - bas des écrans d'intro : la phrase « Les conditions d'utilisation vous seront proposées… » et les deux liens étaient mêlés sur trois lignes très espacées (hauteur des zones tactiles des liens) ;
  - « Mon compte » d'un compte neuf : « 0 animal et 0 favori enregistrés avec votre compte ».
### Fait
- Intro : la phrase sur une ligne (deux à 390 px), puis « Conditions d'utilisation · Confidentialité » sur une ligne à part, zones tactiles de 44 px conservées (`src/ecrans/intro.js`, `src/styles/ecrans.css`).
- Mon compte : « Aucun animal ni favori enregistré avec votre compte pour l'instant. », sinon « 1 animal et aucun favori… », « 2 animaux et 1 favori… » (`resumeDonnees`, `src/util.js`).
### Vérifié
- 187 tests (1 nouveau dans `test/compte.test.js`), build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées : intro (3 écrans), bienvenue du compte, inscription (erreur « Indiquez votre prénom »), Mon compte, Mes animaux vide, Aide, Méthode : aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit c963ee3 : réussi.

## 20 décembre 2026, 13 h 20 (séance programmée de 12 h 49) — Fiche : mentions et emballage plus nets
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Tour de la fiche (9003579311776, 3355660034009), recherche « royal », classements, scanner, Premium, comparateur en 390 et 1280 px. Deux défauts :
  - en 1280 px, la mention obligatoire se terminait par « vétérinaire » seul sur la dernière ligne ;
  - « Emballage et origine » sans fait déclaré : la phrase « Aucune information environnementale déclarée… » s'affichait comme une liste à une seule puce.
### Fait
- `mentionHtml` (`src/ui.js`) : « Ne remplace pas l'avis d'un vétérinaire » reste d'un seul tenant (retour à la ligne après le tiret si besoin). Utilisée sur la fiche, la page des besoins et le comparateur ; le comparateur reprend désormais le texte de `rules.mentions.methode` au lieu d'une copie en dur. Texte identique, découpe d'affichage seulement.
- Fiche : sans fait environnemental déclaré, une phrase simple (`.faits-aucun`) au lieu d'une liste.
### Vérifié
- 189 tests (2 nouveaux, `test/mention.test.js` : texte lu identique à la mention de `rules.js`), build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées : mention sur deux lignes nettes, emballage sans puce, aucun débordement, aucune erreur JavaScript.
### Décision
- Essai de `text-wrap: balance` sur les mentions abandonné : il coupait « 1.0-provisoire » au tiret. Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit 1459b98 : réussi.

## 20 décembre 2026, 16 h 30 (séance programmée de 15 h 47) — Profil et besoins : questions justes
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Parcours complet « Ajouter un animal » (chatte Maine coon, 3 ans, 6,5 kg) jusqu'à « Besoins de Minou », en 390 et 1280 px. Deux défauts :
  - étape 2 du questionnaire : « Stérilisé » même quand on vient de choisir « Femelle » ;
  - page des besoins sans besoin déclaré : « Indiquez son âge, sa stérilisation… » alors que l'âge venait d'être indiqué.
### Fait
- Questionnaire : « Stérilisée » pour une femelle (`labelFemelle` dans `rules.profil.questions.sterilise`, `src/ecrans/animaux.js`).
- Besoins : `champsBesoinsAPreciser` (`src/scoring/engine.js`) liste seulement les réponses encore vides qui pourraient faire apparaître un besoin suivi pour l'espèce (âge, gabarit adulte du chien, stérilisation, silhouette, gestation pour une femelle non stérilisée, points de santé). La carte dit par exemple « Indiquez dans le profil de Minou sa stérilisation, sa silhouette, une gestation ou un allaitement ou ses points de santé ». Profil complet sans besoin : « Les réponses du profil de … ne correspondent à aucun usage suivi par l'appli » et bouton « Modifier le profil » ; espèce sans usage suivi (poisson) : phrase dédiée. Textes dans `rules.besoins` (affichage seulement).
### Vérifié
- 194 tests (5 nouveaux, `test/besoins-a-preciser.test.js`), build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Parcours Playwright 390 et 1280 px (4 étapes, enregistrement, Mes animaux, besoins) : captures regardées, aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée, pas de nouvelle version de méthode (textes et choix des questions affichées seulement).
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit 4b67548 : réussi.

## 20 décembre 2026, 19 h 05 (séance programmée de 18 h 49) — Page fabricants : bouton lisible
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Tour des écrans moins visités (Vous êtes fabricant ?, Mentions légales, Confidentialité, Comment nous classons, Alertes de rappel, Premium, Mon compte, Compte supprimé, fiche 3182550702423) en 390 et 1280 px. Un défaut : à 390 px, le bouton « Écrire à contact@greenpattes.com » passait sur deux lignes collées, texte touchant les bords du bouton.
### Fait
- Page fabricants : bouton « Envoyer la fiche technique » (même lien e-mail, même objet) et, dessous, « Par e-mail à contact@greenpattes.com » (`src/ecrans/pages.js`).
- Boutons principaux : marge intérieure verticale, interligne 1,3 et texte centré, pour qu'un libellé long qui passe à la ligne reste lisible partout (`src/styles/ecrans.css`) ; hauteur inchangée pour les libellés sur une ligne (48 px).
### Vérifié
- 194 tests, build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (fabricants, Premium, Mon compte, accueil, fiche, compte supprimé) : aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit 171bd5f : réussi.

## 20 décembre 2026, 22 h 10 (séance programmée de 21 h 47) — Classements : toutes les catégories visibles sur ordinateur
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Tour de la recherche (« croquetes chat », faute tolérée), fiche 3182550702423, comparateur sans Premium, CGU, CGV, Confidentialité, Aide, Classements en 390 et 1280 px. Deux défauts :
  - en 1280 px, la rangée des 10 catégories de Classements était coupée à droite (« Friandises pour c… ») et ne défile pas à la souris : les catégories rongeurs, oiseaux, poissons, chevaux étaient introuvables sur ordinateur ;
  - classement vide (ex. « Aliments pour chevaux ») : aucune piste pour l'utilisateur, alors que les classements courts proposaient déjà « Scanner un produit ».
### Fait
- Grand écran avec souris (600 px et plus, pointeur précis) : les puces de catégories passent sur plusieurs lignes, toutes visibles (`src/styles/ecrans.css`). Sur téléphone, rien ne change (défilement au doigt, catégorie choisie centrée).
- Classement vide : même invitation que les classements courts (« Scannez les produits de votre animal… » et lien « Scanner un produit ») (`src/ecrans/classements.js`).
### Vérifié
- 194 tests, build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (classements chat et chevaux, besoins) : aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit 4d73581 : réussi.

## 21 décembre 2026, 01 h 40 (séance programmée de 00 h 49) — Recherche « Royal Canin » complète et fiches hors connexion
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance de finition.
### Constat
- Tour : ajout d'un produit, scanner, favoris, validation, alertes de rappel, fiches de plusieurs familles, accueil avec historique, puis essai **hors connexion** (rayon de magasin sans réseau). Deux défauts :
  - **recherche « royal canin »** : le mot « canin » de la marque était pris pour l'espèce « chien », et tous les produits Royal Canin pour chat étaient masqués (en ligne comme hors ligne) ;
  - hors connexion, une fiche consultée il y a plus d'une semaine affichait « Connexion impossible » alors que sa copie était encore sur le téléphone ; la recherche hors connexion ignorait ces fiches.
### Fait
- `especeDeRequete` (`src/data/recherche.js`) : les marques en plusieurs mots du vocabulaire de correction (« royal canin », « happy cat »…) sont retirées avant de lire l'espèce dans la requête. « royal canin » → toutes espèces ; « royal canin chaton » → chat. En ligne : 23 résultats dont 9 pour chat (avant : chiens seulement).
- `chercherProduit` (`src/data/products.js`) : si aucune base n'est jointe, la dernière copie locale de la fiche est rendue même si elle a plus d'une semaine (`depuis: 'cache-ancien'`) ; la fiche l'indique : « Hors connexion : fiche enregistrée sur ce téléphone le 1er décembre 2026. Elle sera mise à jour à la prochaine connexion. »
- Recherche hors connexion : catalogue greenpattes.com et fiches déjà consultées sur ce téléphone (`produitsLocaux`), avec la phrase « Hors connexion : résultats parmi… ». Même ordre (score seul), mêmes règles.
### Vérifié
- 197 tests (3 nouveaux dans `test/hors-ligne.test.js`, 4 contrôles ajoutés dans `test/recherche.test.js`), build sans avertissement, vocabulaire conforme (47 fichiers), `npm run a11y` : 0 problème.
- Playwright 390 et 1280 px, réseau coupé après une première visite (copie vieillie de 20 jours) : fiche affichée avec la note, recherche « royal canin » avec 1 résultat local ; recherche en ligne « royal canin » : chats et chiens. Captures regardées, aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune règle de notation touchée, pas de nouvelle version de méthode (lecture des données et affichage seulement).
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit f67b058 : réussi.

## 21 décembre 2026, 04 h 10 (séance programmée de 03 h 49) — Presque deux fois plus de produits notés
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la couverture des produits.
### Constat
- Audit de la notation sur les 760 fiches les plus scannées en France ayant une composition (Open Pet Food Facts) : 183 notées seulement. Une grande partie des autres avaient les cases « analyse » vides alors que le texte de l'étiquette recopié sur la fiche donne les constituants analytiques.
- Autres défauts vus pendant l'audit : espèce inconnue pour des gammes d'une seule espèce (Sheba, Pedigree…), « Grandes perruches » notées comme un aliment pour chat (catégorie fausse dans la base), noms parasites (« Terrine* *pour chat », « NE PAS utiliser / traduire cette trame… », « formule validé par des vétérinaires… »).
### Fait
- **Lecture des constituants analytiques dans le texte de l'étiquette** (`src/scoring/lecture-analyse.js`, mots et bornes dans `rules.lectureAnalyse`). Lecture prudente : intitulé « Constituants analytiques » (ou quatre constituants à la suite), chiffre coupé, autre unité ou total impossible → rien n'est lu. Les cases de la base restent prioritaires quand elles sont utilisables. La fiche le dit : « Constituants analytiques lus dans le texte de l'étiquette : … » ; page Méthode complétée. Ces constituants ne sont plus comptés comme des ingrédients.
- Composition coupée au début ou remplacée par un tableau de rations : pas de note.
- Espèce : gammes d'une seule espèce, texte « aliment complet pour chats », tourterelles ; une catégorie contredite par le nom ou la dénomination n'est plus suivie.
- Noms : renvois « * », mentions d'emballage, consignes internes et cautions vétérinaires retirés ; « Nutriprotect » seul est complété par la dénomination ; « >10 kg » (poids du chien) gardé.
- Fiche : titres de section moins collés aux cartes, bouton « Comparer… » moins serré, plages (« 1,5–5 % ») jamais coupées en fin de ligne.
### Vérifié
- Même échantillon : **341 fiches notées au lieu de 183** ; valeurs lues relues ligne à ligne avec le texte des étiquettes. Sur les produits déjà notés, 5 notes changent : 4 friandises Carrefour (−10, matières grasses ou pourcentages mieux lus) et un produit pour rongeurs classé « lapin » (74 → 94).
- 207 tests (10 nouveaux, `test/analyse-texte.test.js`), build sans avertissement, vocabulaire conforme (48 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (fiches 3560071420970, 3560071640651, 3608141859166, classements, recherche) : aucun débordement, aucune erreur JavaScript.
### Décision
- Aucune valeur de la grille ne change : lecture des données seulement, pas de nouvelle version de méthode.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- **Contrôle sur un second échantillon** (398 fiches de 7 autres pays, jamais vues pendant le développement) : 166 notées au lieu de 88. Corrigé au passage : « Chicken & Ocean Fish » pris pour un aliment pour poissons (« fish » et « poissons » ne comptent plus que précédés de « pour »), noms « Caricamento in corso… » ignorés, ail, oignon, poireau et chocolat reconnus aussi sur les étiquettes en anglais, allemand, néerlandais ou italien (mêmes substances, mêmes sources).
- Déploiement GitHub Pages du commit cec7fb0 : réussi.

## 21 décembre 2026, 07 h 12 (séance programmée de 06 h 49) — Notes plus justes et classements deux fois plus fournis
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12 ; séance consacrée à la justesse des notes.
### Constat
- Relecture des notes les plus basses et des alertes sur 928 fiches des bases ouvertes. **Des produits étaient mal notés à tort** :
  - deux croquettes Royal Canin pour chien à 10/100 (« raisin signalé comme toxique ») alors que l'étiquette indique un *extrait* de raisin, pas le fruit ;
  - des pâtées sans humidité déclarée jugées comme des croquettes (« protéines sous le minimum ») : 44 et 48/100 ;
  - des étiquettes mal lues ou en croate, notées avec le reproche « premier ingrédient peu adapté : Skin and muscles healthv… » ;
  - « viandes et sous produits » (sans trait d'union) ou « Meat by-products, Minerals » moins sévèrement jugés que la même mention en français.
- Classements et alternatives : la majorité des fiches demandées à la base n'avaient pas de composition, donc jamais de note.
### Fait
- **Extrait de raisin** (chien) : information sourcée, sans effet sur le score (`rules.vigilance`). Source : avis de l'EFSA de 2016 (aucune teneur sans risque établie pour le chien) et règlement (UE) 2017/307 (autorisé pour toutes les espèces sauf le chien). Le fruit reste signalé et plafonné à 10.
- **Humidité** : lue dans le texte de l'étiquette quand elle y est ; « Bouchées », « Pâté »… avec moins de 15 % de protéines = aliment humide ; aucun indice = pas de note (« humidité non déclarée »).
- **Premier ingrédient non reconnu** (chien, chat, furet) : pas de note. « Peu adapté » n'est écrit que pour un ingrédient identifié (`firstIngredientAutres`).
- Mêmes catégories d'ingrédients reconnues en français, anglais, allemand, néerlandais, italien et espagnol : même note quelle que soit la langue.
- **Classements et alternatives** : seules les fiches avec composition sont demandées pour les aliments et friandises. Produits notés pour autant de requêtes : 152 au lieu de 62 (chat), 109 au lieu de 90 (chien).
- Page Méthode : ces règles sont expliquées, date de méthode au 21/12 ; pastilles des niveaux mieux espacées.
### Vérifié
- Comparaison avant/après sur les 928 fiches : 27 notes changent, chacune relue. Royal Canin 10 → 88 (deux fiches), pâtées 44 → 86 et 48 → 87, 6 notes retirées (5 étiquettes non lisibles, 1 sans humidité), les autres baissent de 3 à 9 points (catégories vagues mieux reconnues).
- 219 tests (12 nouveaux : `test/premier-ingredient.test.js`, `test/humidite.test.js`, `test/couverture.test.js`), build sans avertissement, vocabulaire conforme (48 fichiers), `npm run a11y` : 0 problème.
- Captures 390 et 1280 px regardées (fiches 3182550787581 et 4260358516486, classements, Méthode) : aucun débordement, aucune erreur JavaScript.
### Décisions
- Points et seuils des grilles inchangés, mais des règles d'application changent : la version reste « 1.0-provisoire », avec la date du 21/12 et une ligne dans l'historique de la méthode (`rules.changelog`).
- Extrait de raisin : ni plafond (les intoxications publiées concernent le fruit), ni silence (l'EFSA n'a pas conclu pour le chien). À revoir si Chloé ou un vétérinaire le souhaite.
### Prochaine tâche
- Corrections demandées par Chloé, puis finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau (récapitulatif dans l'entrée du 17/12, 17 h 35).
- Déploiement GitHub Pages du commit 4d3a963 : réussi.
- **Non vérifié** : l'effet des nouvelles règles sur les produits du catalogue greenpattes.com (le fichier publié n'est pas lisible depuis la séance). À faire à la prochaine séance : afficher dans le journal du déploiement le nombre de produits du catalogue notés et la liste de ceux qui passent sans note.

## 21 décembre 2026, 10 h 00 (séance programmée de 9 h 47) — Alertes « chien et chat » corrigées, premier audit du catalogue GREENPATTES
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- **Défaut de sécurité** : pour un produit annoncé « chien et chat », seules les substances signalées pour le chien étaient cherchées. Un shampooing à l'huile essentielle d'eucalyptus affichait « Aucune incompatibilité » pour un chat.
- **Mise à jour nocturne du catalogue annulée** le 21/12 : l'envoi de code de la séance de 3 h 49 l'a interrompue. Le catalogue en ligne reste celui du 20/12.
- **Audit du catalogue** (contrôle laissé à faire à 7 h 12) : 406 produits notés sur 462, **tous « Excellent »**. Erreurs trouvées : shampoings, sprays et pipettes insectifuges classés « jouets », bacs classés « litières », doublons, kits notés comme un seul produit, « base lavante douce » prise pour une composition complète, couture d'un collier comptée comme un fil à avaler, simili cuir lu comme du cuir.
### Fait
- Produits annoncés pour plusieurs espèces : les substances signalées pour chacune alertent et plafonnent la note. L'alerte apparaît aussi dans « Ne convient pas à … » et dans les listes ; l'huile essentielle est nommée. « Chiot et chaton » et « chien, chat et cheval » reconnus.
- Toutes les erreurs de l'audit ci-dessus corrigées, mêmes règles pour tous les produits. Kits et insectifuges : pas de note. Page Méthode et historique de la méthode complétés.
- Déploiement : un envoi n'interrompt plus la lecture nocturne (avancée à 0 h 37 UTC) ; audit du catalogue affiché dans chaque journal de déploiement (`scripts/audit-catalogue.mjs`) ; classement et doublons revus sans relire la boutique (`catalogue.mjs --revoir`).
- Fiche : texte propre aux kits, phrases adaptées à la famille, encart « Score plafonné » aéré.
### Vérifié
- 227 tests (8 nouveaux), build sans avertissement, vocabulaire conforme (48 fichiers), `npm run a11y` : 0 problème. Captures 390 et 1280 px sans débordement ni erreur JavaScript.
- 559 fiches réelles des bases ouvertes comparées avant/après : aucune note ne change, 2 alertes manquantes apparaissent (ail ou oignon, produits chien et chat).
- Déploiement du commit 4946eb8 réussi. Catalogue après correction : 458 produits, 414 notés, 37 sans note, 7 non notables.
- **Non vérifié** : la lecture nocturne avec le nouvel horaire (à contrôler demain) ; le site déployé n'est pas joignable depuis la séance.
### Décisions
- Points et seuils des grilles inchangés, version toujours « 1.0-provisoire ».
- **Je n'ai pas changé la grille des accessoires et des soins sans l'accord de Chloé**, comme le 17/12 : c'est un choix de méthode.
### Prochaine tâche
- Contrôler la lecture nocturne du catalogue ; appliquer la décision de Chloé ci-dessous ; finition. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- [ ] **Décider pour les accessoires et les soins** (complète la question du 17/12, 11 h 27). Les 414 produits GREENPATTES notés sont tous « Excellent », dont 393 à 100/100 : 373 accessoires et jouets (surtout laisses, colliers, harnais) et 17 soins (dont 12 fleurs de Bach). La grille ne cherche que quelques matériaux et risques, elle ne peut donc presque pas les départager. Risque : une appli qui semble favoriser la boutique. **Proposition de Fred** : plus de score pour les accessoires (laisses, colliers, harnais, couchage…), seulement une fiche avec matériaux et alertes ; pas de score pour les soins dont aucun ingrédient n'est évaluable. Même règle pour toutes les marques. Répondre « d'accord » suffit.

## 21 décembre 2026, 10 h 56 — Demande de Chloé : composition expliquée, notation plus précise, allégations
### Demandes de Chloé (21/12, dans la conversation)
- « La méthode de notation est encore trop superficielle » : s'appuyer sur des recherches vétérinaires fiables, toujours avec les sources, et analyser la composition plus précisément.
- Récapitulatif des ingrédients, et à quoi servent les substances ajoutées. Plus transparent, plus facile à comprendre.
- **Consigne permanente** : toujours faire attention aux allégations réglementaires pour les produits pour animaux (ajoutée à `CLAUDE.md` et `docs/cadre-juridique.md`).
### Fait
- **« Composition expliquée » sur chaque fiche** : récapitulatif (nombre d'ingrédients, le plus présent, ingrédients indiqués par catégorie, substances ajoutées), puis chaque ingrédient à toucher (ce que c'est, à quoi ça sert, source). Substances ajoutées regroupées par fonction. Glossaire : `src/scoring/ingredients.js` ; lecture : `src/scoring/composition.js`.
- **Méthode 2.0-provisoire** : composition 50 points (30 avant), nutrition 30, additifs 20.
  - Précision des noms, les premiers ingrédients comptant davantage. Étiquette presque sans nom : 74/100 au plus.
  - Chien et chat : seuls les minimums FEDIAF 2025 comptent (adulte ou croissance). Fibres, cendres et glucides sont affichés sans effet : l'ancienne méthode les pénalisait en citant la FEDIAF, dont les tableaux lus ne fixent pas de limite.
  - Additifs jugés sur les avis EFSA pour les animaux. Tartrazine, E110, E124, E129, sorbates et BHA ne sont plus pénalisés pour le chien et le chat (jugés sûrs aux doses évaluées). Dioxyde de titane : autorisation refusée dans l'UE, note plafonnée. BHT : sécurité non établie, 6 points en moins.
  - Critère sans information : non compté.
  - Chien : un premier ingrédient végétal n'est plus un reproche (aucune source).
- **Accessoires et jouets : plus de note**, seulement les matériaux et points à vérifier. **Soins sans assez d'ingrédients évaluables : pas de note.** C'est la proposition du matin ; je l'ai appliquée parce que Chloé demande une note fondée sur des recherches vétérinaires et qu'aucune ne permet de noter une laisse. À confirmer par elle.
- Chat et huile essentielle : « À vérifier » au lieu de « Rien à signaler ».
### Vérifié
- Sources lues une par une le 21/12. Certaines définitions européennes l'ont été dans leur version britannique (legislation.gov.uk), EUR-Lex étant illisible depuis la séance.
- Relecture indépendante (449 fiches) : 42 points, puis contre-vérification : 14 restants. Les plus graves sont corrigés et couverts par des tests ; la dernière série de corrections n'a pas été relue par le testeur.
- Sur l'échantillon de 458 fiches : 214 notées, 107 « Excellent » (170 avant), 94 « Bon » (40 avant), 12 « Médiocre », 1 « Mauvais ». 94 % des ingrédients lus sont expliqués.
- 241 tests, build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème, captures 390 et 1280 px. Déploiement du commit 3ddfcfb réussi.
### Limites connues
- Ingrédients en norvégien, croate ou portugais non expliqués ; étiquettes très mal saisies encore imparfaites.
- Croquettes riches en céréales toujours bien notées : aucune limite publiée pour les glucides.
- Catalogue GREENPATTES : 20 produits notés sur 458, tous « Excellent » ; 402 accessoires et 19 soins sans note.
### Prochaine tâche
- Retours de Chloé sur « Composition expliquée » ; contrôle de la lecture nocturne du catalogue. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- [ ] Confirmer : plus de note pour les accessoires, ni pour les soins sans assez d'ingrédients évaluables (remplace la question du matin).
- [ ] Faire vérifier certains **noms de produits de greenpattes.com** au regard des allégations : « Complément immunité – défenses naturelles », « Complément articulation », « Fleurs de Bach Boulimie », « Baume réparateur peau abîmée ». Je n'ai lu que les noms, pas les pages.

## 21 décembre 2026, après-midi — Demandes de Chloé : fiche claire, analyse pour l'animal, évaluation par catégorie
### Demandes de Chloé (21/12, dans la conversation)
- Langage simple pour des non-spécialistes, sources gardées, meilleure présentation, « le plus fiable possible », « ne jamais dire des choses où on n'est pas sûr ».
- Alimentation : recette + origine. Accessoires : matières, planète et recyclage. Soins : composition + origine. Analyse spéciale pour l'animal enregistré. (Consignes ajoutées à `CLAUDE.md` et `docs/cahier-des-charges.md`.)
### Fait
- **Fiche refaite** : note, analyse pour l'animal, « En bref », « Ce qu'il y a dedans », « Pourquoi cette note ? » avec le calcul, « D'où vient-il ? », « Peut-on s'y fier ? », sources. Tous les textes réécrits en mots simples.
- **Analyse pour l'animal** : espèce, substances à éviter, allergies, âge, protéines et graisses selon l'âge et l'activité, poids, santé. « Rien de gênant » seulement si tout a pu être vérifié.
- **Accessoires** : chaque matière expliquée, que faire de l'objet usé, sans note.
- **Méthode 2.1-provisoire** : fiche muette sur les substances ajoutées, 74 au plus ; soin avec un mélange non détaillé ou du goudron, pas de note ; moins de 60 % des ingrédients compris, pas de note ; huiles essentielles de la liste du PDSA (chat), 49 au plus. Page « Comment nous notons » réécrite par catégorie.
### Vérifié
- Relecture indépendante : 25 points (5 bloquants), puis contre-vérification : 1 bloquant et 8 importants restants. Corrigés et couverts par des tests ; ces dernières corrections ont été revérifiées par moi, pas par le relecteur.
- 254 tests, build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème, captures 390 et 1280 px sans débordement. 1 677 analyses de fiches réelles sans erreur.
- Échantillon de 458 fiches : 213 notées, 78 « Excellent », 117 « Bon », 17 « Médiocre », 1 « Mauvais ».
- Repères protéines du chien lus dans le PDF FEDIAF 2025. **Chat : ligne du tableau non relue mot pour mot aujourd'hui.**
### Décisions
- Lavande et autres huiles du PDSA : 49 au plus et non 10, car la même page juge le risque faible en très petite quantité. Le « Démêlant sans rinçage » (La Phyto d'Anaïs), vendu sur greenpattes.com, passe de 82 à 49.
- Origine affichée mais non comptée : elle manque sur presque toutes les fiches.
### Limites connues
- Listes de substances à éviter vides pour poissons et reptiles, courtes pour lapin, furet et rongeurs : la fiche le dit.
- Noms anglais des fleurs de Bach non traduits.
- Sources non lisibles depuis la séance : Khan 2014, Prebble 2014, xylitol 2006, Bedford et Clarke 1972, perméthrine 2010, EFSA théobromine, références nutrition des autres espèces ; EUR-Lex lu par sources secondaires.
### Prochaine tâche
- Contrôler la lecture nocturne du catalogue et l'arrivée des origines par ingrédient. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- [ ] Dire si 49 au plus lui convient pour les huiles essentielles déconseillées au chat (règle d'origine : 10).
- [ ] Demander aux vendeurs de greenpattes.com l'origine, l'emballage et les additifs : c'est ce qui manque le plus sur leurs fiches.
- [ ] Faire relire la méthode par un vétérinaire et un avocat avant le lancement.

## 21 décembre 2026, 12 h 59 (séance programmée de 12 h 49) — Compléments alimentaires, fleurs de Bach, notes identiques partout
Aucune nouvelle demande de Chloé (journal, backlog, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Les 8 compléments de greenpattes.com (huile de saumon, levure, plantes) affichaient « Pas encore de note : les taux de protéines manquent ». Faux motif : ces repères sont faits pour les repas. Un complément qui les aurait publiés aurait été noté comme un repas.
- Fleurs de Bach : fleurs écrites en anglais, « nous ne connaissons pas cet ingrédient ».
- Classements : la note gardée 24 h sur le téléphone pouvait différer de celle de la fiche après un changement de méthode.
- Historique et favoris : accessoires et soins sans note marqués « Informations manquantes ».
### Fait
- **Méthode 2.2-provisoire** : complément alimentaire = pas de note, avec la raison. La composition, les alertes et l'analyse pour l'animal restent ; celle-ci renvoie au vétérinaire et ne dit jamais « Rien de gênant ». Un « aliment complémentaire » (pâtée, friandise) reste noté.
- Fleurs : nom français puis nom de l'étiquette, « Prunus (cherry plum) ». L'appli dit qu'elle ne sait pas les évaluer.
- « Vitamines », « huiles », « graisses » seuls : lus comme des noms flous. Quelques plantes, champignons et le calamar ajoutés au glossaire. L'écorce de saule reste « inconnue », faute de source lue.
- Classements recalculés quand la méthode change ; raison exacte dans l'historique et les favoris.
- Présentation : bouton « Ajouter mon animal » décollé du texte, encart GREENPATTES aligné, page Méthode aérée.
### Vérifié
- FEDIAF, chat : lignes protéines et graisses du tableau III-4a relues mot pour mot, mêmes valeurs que l'appli. Lu dans l'édition de **juillet 2024** ; celle de 2025 n'est pas lisible depuis la séance.
- 463 fiches ouvertes comparées avant/après : 4 notes changent (trois de 1 point, « Biscuits puppy mix » 48 → 38, dont « huiles, graisses » était pris pour des noms précis). Catalogue GREENPATTES : 14 notés, aucune note ne change.
- 260 tests (6 nouveaux), build sans avertissement, vocabulaire conforme, `npm run a11y` : 0 problème, captures 390 et 1280 px sans débordement ni erreur. Pas de relecture indépendante pour cette séance.
- **Non vérifié** : lecture nocturne du catalogue. La copie en ligne date du 20/12 ; à contrôler après la nuit du 21 au 22.
### Décision
- Correspondance des 38 fleurs prise sur deux listes publiques ; trois noms diffèrent entre elles, j'ai gardé le nom botanique (scléranthe, dame-d'onze-heures, hottonie des marais).
### Prochaine tâche
- Contrôler la lecture nocturne du catalogue et les origines par ingrédient ; retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau : les questions de l'entrée précédente restent ouvertes.
- Déploiement GitHub Pages du commit 918856b : réussi.

## 21 décembre 2026, après-midi — Retours de Chloé : point-virgule et couleur rouge
### Fait
- Plus aucun point-virgule dans les textes de l'appli (fiches, alertes, page Méthode, pages légales). `npm run lint:textes` bloque leur retour. Dans les pages légales, seule la ponctuation change (et « Ce service reçoit » remplace « reçoit »).
- Le rouge est réservé à ce qui ne va pas : « Origine animale » et les ingrédients animaux passent en marron, le sucre en bleu-vert au lieu de rose.
- Les deux consignes sont ajoutées à `CLAUDE.md`.
### Vérifié
- 260 tests, build sans avertissement, vocabulaire conforme, accessibilité et captures 390 et 1280 px contrôlées. 1 677 analyses de fiches réelles : aucun point-virgule affiché.

## 21 décembre 2026, fin d'après-midi — Demandes de Chloé : classements par rayon, alertes de rappel pour tous
### Fait
- **Classements** : menu par animal avec les titres, l'ordre et les sous-rayons du menu de greenpattes.com (lu le 21/12). Un appui ouvre la liste. Aliments, friandises et litières : classés par score. Soins : notés d'abord, puis sans note. Accessoires et compléments : ordre alphabétique, avec leurs matières et un filtre par matière. Croquettes et pâtées séparées.
- Le menu est écrit dans `src/data/rayons.js` : si Chloé change celui de la boutique, il faut le changer ici aussi. Les produits, eux, arrivent chaque nuit.
- **Alertes de rappel gratuites pour tous** : retirées de Premium (page, aide, CGU, CGV, cahier des charges). La page explique la mise à jour (chaque nuit, RappelConso) et montre les derniers rappels pour animaux. Mention « Rappel officiel » dans l'historique et les favoris.
- Tous les produits scannés sont comparés aux rappels, pas seulement les 30 affichés en gratuit. Cette liste de codes reste sur le téléphone (politique de confidentialité complétée).
- Produits « NAC » : « À vérifier » pour lapin, cobaye, chinchilla, furet et rongeur, au lieu de « Ne convient pas ».
### Vérifié
- Relecture indépendante : 12 points (1 bloquant : la page Rappels rassurait quand la liste n'était pas chargée). Tous traités, revérifiés par moi et non par le relecteur.
- 266 tests, build sans avertissement, vocabulaire conforme, accessibilité : 0 problème, captures 390 et 1280 px.
- Rappels : la lecture de RappelConso du déploiement de l'après-midi a réussi (19 315 lignes, 92 codes-barres de produits pour animaux sur 3 ans). L'alerte a été testée avec un rappel fictif.
### Limites
- Pas de notification sur le téléphone : l'alerte se voit à l'ouverture de l'appli. Possible avec l'application des stores (phase C).
- Rayons sans produit affichés « Aucun produit ».
### À faire par Chloé
- Rien de nouveau.

## 21 décembre 2026, soir — Demande de Chloé : classements trop lents et navigation compliquée
### Cause (mesurée, téléphone lent simulé)
- Le menu recalculait la note des 458 produits pour chacun des 40 rayons : jamais fini après 2 minutes. Croquettes pour chat : 14 secondes, écran figé.
### Fait
- **Listes calculées à l'avance** (`scripts/classements.mjs`, à chaque mise en ligne et chaque nuit), avec le même code et les mêmes règles. Le téléphone les affiche seulement. Les alternatives d'une fiche s'en servent aussi. Si une liste manque, l'ancien calcul reste en secours.
- Moteur 2,4 fois plus rapide, résultats identiques (1 160 produits × 3 profils comparés).
- **Navigation** : l'animal, puis 6 grandes touches au plus. La liste s'ouvre tout de suite sur « Tout », on affine avec des pastilles sans changer de page. Un seul filtre par liste (âge ou matière). Les couleurs d'un même article tiennent sur une ligne. Sous-rayons vides retirés.
### Vérifié
- Même téléphone lent simulé, réseau lent : ouverture 0,3 s, premier rayon 1,7 s, changement de sous-rayon 0,1 à 0,7 s. Retour d'une fiche : même filtre et même place.
- 267 tests, build sans avertissement, vocabulaire conforme, accessibilité, captures 390 et 1280 px. Pas de relecture indépendante de cette refonte.

## 21 décembre 2026, soir — Demande de Chloé : e-mail en cas de rappel officiel (Premium)
### Fait
- L'alerte dans l'appli reste gratuite pour tous. Les abonnés Premium reçoivent en plus un e-mail (Brevo), une seule fois par rappel, avec la fiche officielle et de quoi l'arrêter.
- Fonctions Supabase `rappels-suivi` (liste des produits de l'abonné) et `rappels-envoi` (appelée chaque nuit après la mise en ligne de la liste officielle), migration `rappels_email`. Case « M'envoyer aussi un e-mail » dans Alertes de rappel. Coupée : la liste est effacée du serveur.
- Page Premium, aide, CGU, CGV, confidentialité, cahier des charges mis à jour.
### Vérifié
- 6 tests avec des doublures (abonné, non abonné, abonnement terminé, échec de Brevo, arrêt, compte de démonstration), `deno check`, 273 tests au total, écran testé avec un serveur simulé en 390 et 1280 px.
- **Pas encore en service** : aucun vrai e-mail n'est parti. Il faut les secrets ci-dessous.
### Décision
- Case cochée par défaut pour les abonnés : c'est un service compris dans l'abonnement, pas une publicité.
- Aucun e-mail aux comptes de démonstration (adresse non vérifiée), sauf l'adresse mise dans `RAPPELS_DEMO` pour un essai.
### À faire par Chloé
- [ ] Les mêmes secrets que pour Premium et l'ajout de produits : `docs/premium-stripe.md` (GitHub et Stripe) puis `BREVO_CLE` (`docs/ajout-produits.md`). Rien de plus pour l'e-mail de rappel.

## 21 décembre 2026, soir — Demande de Chloé : « aliments complémentaires », jamais « compléments alimentaires »
### Fait
- Terme remplacé partout dans l'appli : rayon, fiches, listes, page Méthode, « Comment nous classons », CGU. Le contrôle des textes bloque le retour de l'ancien terme. Règle ajoutée à `CLAUDE.md` et `docs/cadre-juridique.md`.
- L'appli reconnaît l'ancien et le nouveau titre du rayon de la boutique : Chloé peut le renommer sans rien casser.
### Vérifié
- 274 tests, build sans avertissement, vocabulaire conforme, écrans relus en 390 et 1280 px (rayon, fiche, méthode, classements).
### À faire par Chloé (sur greenpattes.com, je n'y touche pas)
- [ ] Renommer le rayon « Compléments alimentaires » (chien et chat) en « Aliments complémentaires ».
- [ ] Renommer les produits 11138 à 11142 (« Complément … ») et les kits 11215 et 11216. L'appli reprend les nouveaux noms la nuit suivante.

## 21 décembre 2026, soir — Demande de Chloé : des soins d'autres marques, pas seulement ceux de greenpattes.com
### Recherche
- Bases ouvertes : 8 shampoings pour chien dans Open Products Facts, 2 avec composition, aucun exploitable en français. Open Beauty Facts non joignable depuis la séance.
- Relevé un par un sur le site des fabricants (2 chez un vendeur) : **22 produits** de 19 marques, dans `public/releves.json`, avec l'adresse de la page et la date. 13 notés, 9 sans note (mélange non détaillé ou trop peu d'ingrédients évaluables).
- Écartés : boutiques fermées ou en rupture, produit vendu au Canada, page de 2017, listes trop longues que je n'ai pas pu recopier en entier (Biogance Organissime, Savons du Léman, Dahü, Propolia, Dogcare).
### Fait
- Ces produits apparaissent dans « Hygiène et soins », la recherche et les alternatives, avec les mêmes règles, la date du relevé et le lien vers la page d'origine. Alternatives de soins : même sous-rayon seulement.
- **Méthode 2.3-provisoire**. Propylène glycol : la règle vient de l'interdiction dans les aliments du chat, elle ne s'applique plus aux soins (elle aurait donné 10/100 à tort). Arbre à thé dans un soin sans dose : 49 au plus et non 10, car la source parle d'huile concentrée. Dans un aliment : toujours 10.
### Vérifié
- 278 tests, build sans avertissement, vocabulaire conforme, écrans en 390 et 1280 px. Aucune note des produits de greenpattes.com ne change.
- Compositions lues par un outil de lecture et non sur l'emballage. Pas de relecture indépendante.
### Limites
- Un seul produit a un code-barres (Otifree). Les autres se trouvent dans les classements et la recherche, pas encore au scan.
- Relevé à refaire de temps en temps, les recettes changent.
### À faire par Chloé
- [ ] Confirmer 49 au plus pour les huiles essentielles à dose inconnue, arbre à thé compris.

## 21 décembre 2026, soir — Demande de Chloé : fiche produit refaite, claire comme Yuka
### Fait
- Structure demandée appliquée. Chaque qualité ou point de vigilance tient sur une ligne (dessin, titre, phrase courte, valeur, pastille). Le détail et la source s'ouvrent au toucher.
- « Score Santé » retiré de toute l'appli. La version de la méthode n'est plus que sur la page « Méthode de notation ».
- Onglet Environnement : fabrication, origine, emballage, labels, fin de vie des accessoires. « Non indiqué » quand on ne sait pas.
- Analyse pour l'animal plus courte : ce qui demande de l'attention d'abord, ce qui va en une ligne.
- Le lien Yuka envoyé par Chloé ne s'ouvre pas depuis la séance. Structure faite d'après sa description, sans copier le dessin de Yuka.
### Décisions
- Troisième bloc gris « Bon à savoir » pour les informations sans gravité (petites pièces), car le rouge est réservé à ce qui ne va pas.
- Gardés entre l'analyse et la méthode : comparateur, « Disponible sur GREENPATTES », alternatives. À confirmer par Chloé.
### Vérifié
- Relecture indépendante : 14 points (1 bloquant : « Rien de gênant » au-dessus d'une note de 32/100). Tous traités, revérifiés par moi et non par le relecteur.
- Corrigé aussi : l'ail d'un antiparasitaire maison n'était pas signalé sans animal enregistré. « Céréales (4 % maïs) » était lu comme 4 % de céréales.
- 286 tests, build sans avertissement, vocabulaire conforme, accessibilité, captures 390 et 1280 px, 1 677 analyses de fiches réelles sans erreur.
### À faire par Chloé
- [ ] Envoyer une capture de la fiche Yuka si un détail lui manque.
- [ ] Dire si elle garde le comparateur, « Disponible sur GREENPATTES » et les alternatives sur la fiche.

## 21 décembre 2026, soir — Question de Chloé : pourquoi « Graisses » en vert ?
- Elle a raison : la FEDIAF ne publie qu'un minimum. Le dépasser n'est pas une qualité. Les graisses passent dans « Bon à savoir » (gris), avec l'énergie qu'elles apportent (NRC 2006). Sous le minimum : toujours un point de vigilance. Les notes ne changent pas.
- Protéines : « Assez de protéines », avec le minimum affiché.
- Animal en surpoids (profil) : une ligne « À vérifier » sur les graisses et la quantité.
- 287 tests, build, vocabulaire et accessibilité contrôlés, captures 390 et 1280 px.
- Question ouverte pour le vétérinaire qui relira la méthode : faut-il enlever des points à partir d'un certain taux de graisses, et avec quelle source ?

## 21 décembre 2026, soir — Demande de Chloé : méthode plus solide, espace pour les vétérinaires
### Fait
- Page Méthode : ce que la note regarde, ce qu'elle ne dit pas, ses limites (dont la critique de la WSAVA sur la liste des ingrédients), l'intérêt commercial de GREENPATTES, toutes les règles une par une avec leurs points et leur appui (loi, repère, étude, notre choix), les versions.
- Nouvelle page « Vous êtes vétérinaire ? » (menu des options et page Méthode) : questions ouvertes, e-mail prérempli, engagements, remarques publiées (aucune pour le moment). Pas dans la barre du bas, qui sert aux propriétaires.
- Graisses : le texte dit maintenant que ce n'est pas un bon point et qu'une ration trop grande fait prendre du poids. Chien ou chat stérilisé : rappel dans l'analyse de l'animal, sans alerte.
- `docs/cadre-juridique.md` : position de GREENPATTES différente de Yuka, publicité comparative, déontologie vétérinaire. `docs/relecture-externe.md` : questions pour l'avocat et le vétérinaire, e-mail d'invitation.
### Décisions
- **Méthode 2.4-provisoire**, après une relecture indépendante qui a trouvé 17 écarts entre la page et le moteur. Corrigés : note de 74 au plus sous un minimum conseillé, produit « chien et chat » jugé sur l'espèce la plus exigeante, plus de points offerts aux poissons, reptiles et oiseaux sans repère, plus de pénalité fondée sur nos propres plages pour les lapins, rongeurs, furets, perroquets et chevaux, litière végétale agglomérante plus décrite comme minérale. Non revérifié par le relecteur.
- Effet mesuré : 2 notes changent sur 559 produits réels (tourterelles 70 → 57, poisson rouge 72 → 60). Aucune du catalogue GREENPATTES.
- La place de la recette (50 points) est la première question posée aux vétérinaires.
- L'appli écrit que la méthode n'a pas encore été relue par un vétérinaire : c'est vrai, et le cacher serait le vrai risque.
### À faire par Chloé
- [ ] Prendre un avocat avant le lancement, surtout sur la vente et la comparaison par la même entreprise.
- [ ] Trouver un vétérinaire nutritionniste (e-mail prêt).
### Vérifié
- 299 tests, vocabulaire, build, accessibilité, 1 677 analyses sans erreur, captures 390 et 1280 px.

## 21 décembre 2026, soir — Demande de Chloé : un curseur « comme l'IMC » pour les protéines et les graisses
### Fait
- Chien et chat : un curseur sous « Protéines » et « Graisses », avec le chiffre de l'aliment, les zones et les repères. **Méthode 2.6-provisoire**, aucune note ne change.
- Protéines : minimums FEDIAF (trop peu, un peu juste, assez). Graisses : minimum FEDIAF, puis 14 % hors eau (chien) et 18 % (chat), repère de Toll et al., Small Animal Clinical Nutrition, tableaux 27-4 et 27-5, pour un adulte qui a perdu du poids et ne doit pas en reprendre.
### Décisions
- « Plus gras » est en orange et non en rouge : c'est courant et sans défaut pour un animal mince et actif. Pas de zone « plus gras » pour un aliment de croissance ni pour les autres espèces, faute de repère.
- Les auteurs du manuel sont liés à Hill's : c'est écrit dans la méthode. Édition et année du manuel non vérifiées.
- Limite : la plupart des aliments notés se trouvent dans la zone « Plus gras ». Question posée aux vétérinaires.
### Vérifié
- Tests, vocabulaire, build, accessibilité, 1 677 analyses sans erreur, notes identiques sur 559 produits, captures 390 et 1280 px. Pas de relecture indépendante.

## 21 décembre 2026, 16 h 45 (séance programmée de 15 h 47) — Relecture indépendante des nouveautés du jour, et corrections
Travail mené en même temps qu'une séance de Chloé (méthode 2.4, espace vétérinaires, curseurs) : les deux sont réunis.
### Constat
- Relecture indépendante de l'appli : 26 points, dont 2 bloquants. Contre-vérification : 20 corrigés, 6 partiels, 1 régression bloquante de ma part et 6 points importants nouveaux.
### Fait
- **Des croquettes affichées comme un accessoire, avec « Rien de gênant »** (Royal Canin Labrador Junior, Sport dog) : corrigé. Une matière absente ou inconnue interdit aussi ce verdict.
- **Plusieurs animaux** : on choisit l'animal en un appui sur l'accueil ou dans « Mes animaux ». Avant, il fallait modifier un profil.
- **Recherche** : plus de shampoings pour humains, produits « chien et chat » trouvés dans les deux filtres, produits des classements ajoutés (« croquettes » : 102 résultats au lieu de 25), bouton « Chercher », sources exactes en bas de liste.
- **Alternatives** : croquettes comparées à des croquettes, litières sans espèce comparées aux autres litières.
- **Méthode 2.5** (puis 2.6 avec les curseurs) : parfums d'ambiance sans note (le « Spray O'Calme » pour oiseaux avait 82), consignes d'emballage plus prises pour des ingrédients. Les ingrédients à surveiller d'un soin sans note sont maintenant affichés.
- Affirmations trop sûres retirées : « Pas de PVC » devient « La fiche n'en cite pas ». Pour le chien, « un ingrédient animal en premier » est une information, plus une qualité, comme les graisses.
- « Favoris illimités » retiré de Premium, CGU et CGV : ils sont déjà illimités en gratuit. CGU remises à jour (date, limite à 49, plus de « En cours d'analyse »).
- Rayon « Alimentation » : « Tout » devient « Tous les repas », car les friandises ont leur propre liste.
- Aussi : âge impossible refusé, appui perdu après la race, fiche retirée, données effacées avec le compte, textes de l'aide et de l'intro.
### Vérifié
- Tests (dont 17 nouveaux), build sans avertissement, vocabulaire, accessibilité, captures 390 et 1280 px. Corrections de la contre-vérification revérifiées par moi, pas par le relecteur.
- 971 fiches réelles comparées, les changements de l'autre séance compris : 4 notes changent (Bien-être Sensible 82 → 74, Dentalife 84 → 83, Degu 78 → 81, Spray O'Calme 82 → sans note).
- Le site en ligne n'est pas joignable depuis la séance : tests faits sur la même version, construite ici, avec le catalogue du 20/12.
### Limites connues
- « Protéines animales » et « graisses animales » comptent comme des noms clairs dans la note, alors que l'analyse pour un animal allergique les dit floues. Changer cela toucherait beaucoup de notes : je préfère poser la question.
- La recherche montre une première page des bases ouvertes. L'appli l'écrit quand il y en a d'autres.
### Prochaine tâche
- Contrôler la lecture nocturne du catalogue (nuit du 21 au 22) et les origines par ingrédient. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- [ ] Dire si « protéines animales » et « graisses animales » doivent compter comme des noms flous dans la note. Proposition de Fred : oui.

## 21 décembre 2026, 19 h 23 (séance programmée de 18 h 47) — Relecture indépendante des classements, des soins d'autres marques et des curseurs
### Constat
- 20 points trouvés par le relecteur, dont 1 bloquant. Contre-vérification : 16 corrigés, 3 partiels, 6 points nouveaux dont 2 importants. Le reste est corrigé, puis revérifié par moi et non par le relecteur.
### Fait
- **Allergie au poisson (bloquant)** : maquereau, lotte, lieu noir, merlu, limande, sprat… n'étaient pas reconnus, et l'appli disait « Rien de gênant ». Corrigé. Froment et épeautre sont maintenant lus comme du blé, veau comme du bœuf, saindoux comme du porc, lactose comme du lait. « Jambon de poulet », blé noir et lait de coco ne déclenchent pas de fausse alerte.
- **Protéines** : quand le profil ne dit pas comment vit l'animal, l'analyse prend le repère prudent, comme la note. Fini le « rien à signaler » en haut et « un peu juste » en bas.
- **Extrait de raisin** : signalé « à vérifier » dans l'analyse d'un chien.
- **Méthode 2.7** : un savon ou un shampoing dont la liste ne cite rien qui lave n'a plus de note. Bâtonnets à mâcher et crèmes à lécher jugés comme des friandises.
- **Curseurs** : le chiffre de l'étiquette est rappelé (« Calculé hors eau. Sur l'étiquette : 27 % »).
- Un ingrédient inconnu dans un soin est écrit sur la fiche, sans enlever de points. Chat : « Aucun ingrédient animal » est dit clairement. Marque « Royal Canin » entière. Recherche « shampoing chat » complète. Profil lapin : le rayon s'ouvre sur les aliments pour lapin. Moins de morceaux d'étiquette pris pour des ingrédients.
### Décisions
- Un ingrédient que l'appli ne connaît pas ne fait pas baisser la note : c'est notre limite, pas un défaut du produit.
- « Un peu juste » a une pastille orange et non rouge, comme sur le curseur.
- L'écorce de saule reste « inconnue » : elle contient des salicylés, et je n'ai pas encore de source vétérinaire pour en parler. L'appli ne rassure donc pas.
- Codes-barres de deux soins d'autres marques trouvés dans des adresses de vendeurs, mais écrits nulle part sur les pages : non ajoutés.
### Vérifié
- 330 tests (13 nouveaux), build sans avertissement, vocabulaire, accessibilité, captures 390 et 1280 px. 512 fiches comparées avant et après : 2 savons perdent leur note, 7 produits passent des repas aux friandises (Dentalife mini 39 → 69, par exemple). Les autres notes ne changent pas.
- Catalogue greenpattes.com : audit du déploiement comparé avant et après, identique (13 produits notés sur 458, catalogue du 20/12). Déploiement réussi.
### Prochaine tâche
- Contrôler la lecture nocturne du catalogue (nuit du 21 au 22), les origines par ingrédient. Chercher une source vétérinaire sur l'écorce de saule. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau : les questions des entrées précédentes restent ouvertes.

## 21 décembre 2026, 22 h 25 (séance programmée de 21 h 47) — Écorce de saule et titres plus mesurés
### Fait
- **Écorce de saule** (question ouverte depuis la séance de 18 h 47) : reconnue dans la composition des aliments et des soins (« L'écorce d'un arbre, le saule. C'est d'elle qu'on a tiré l'aspirine. »). Pour un chat, l'analyse affiche « à vérifier » : le chat est très sensible à l'aspirine et aux substances de sa famille. Source lue : VCA Animal Hospitals, fiche sur l'aspirine chez le chat (R. Schmid, A. Brutlag, R. Gollakner, mise à jour le 26/06/2026) : « Cats are especially sensitive to aspirin and salicylates ». Origine de l'aspirine : fiche VCA « White Willow Bark ». **Méthode 2.8-provisoire**, aucune note ne change.
- **Analyse pour l'animal** : une simple vérification (écorce de saule, extrait de raisin pour le chien, oxyde de zinc d'un soin…) a maintenant le titre « Une substance à vérifier » au lieu de « Ce qu'il doit éviter ». Ce titre reste pour les vraies alertes. On ne dit pas plus que la source.
### Décisions
- Pas de pénalité : aucune dose n'est donnée sur les étiquettes, et la source parle de l'aspirine, pas de l'écorce elle-même. Rien pour le chien : la fiche VCA lue concerne le chat.
- Adresse de la source autorisée dans `lint:textes` (elle contient « poisoning ») : c'est une adresse, pas un texte de l'appli.
### Vérifié
- 333 tests (3 nouveaux), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème, fiche d'essai « chat + écorce de saule » capturée en 390 et 1280 px et regardée. Aucun produit des données publiées ne contient de saule : aucune fiche existante ne change. Pas de relecture indépendante (petit changement).
### Prochaine tâche
- Contrôler la lecture nocturne du catalogue (nuit du 21 au 22) et les origines par ingrédient. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 0 h 59 (séance programmée de 0 h 47) — Recherche plus complète, lecture nocturne du catalogue mieux protégée
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- **La lecture nocturne du catalogue du 21/12 n'a pas eu lieu** : la tâche de nuit, lancée par GitHub vers 3 h 10 UTC, a été annulée alors qu'elle attendait son tour, remplacée par un envoi de code. Le catalogue en ligne date donc toujours du 20/12. GitHub lance ces tâches avec environ 2 h 20 de retard, juste au moment où une séance envoie son travail.
### Fait
- **Lecture du catalogue protégée** : une seconde heure de nuit (3 h 17 UTC) rattrape une lecture annulée. Un envoi de code avant 5 h UTC rattrape aussi. La boutique n'est jamais lue deux fois le même jour : si le catalogue publié date du jour, elle n'est pas relue. Le jour, rien ne change (catalogue repris, boutique non lue).
- **Recherche : bouton « Voir plus de résultats »** quand les bases ouvertes ont d'autres produits (24, puis 48, 72, 96 par base). Les filtres choisis restent. Avant, l'appli disait seulement « Il y en a d'autres ». Exemple « croquettes chat » : 20 puis 43 résultats.
### Vérifié
- 335 tests (2 nouveaux), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Recherche réelle « croquettes chat » capturée en 390 et 1280 px avant et après l'appui : bouton lisible, pas de débordement, aucune erreur.
- Déploiements des deux envois réussis. Journal de GitHub : « Journée : catalogue déjà publié repris, boutique non lue. » Rattrapage testé à part : « Catalogue déjà lu aujourd'hui : boutique non relue. » Pas de relecture indépendante (petits changements).
- **Non vérifié** : la lecture de cette nuit (attendue vers 3 h UTC, après la fin de cette séance).
### Prochaine tâche
- Séance de 3 h 47 : vérifier que la lecture nocturne du 22/12 a abouti (date `maj` du catalogue en ligne, nombre de produits, audit). Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 4 h 40 (séance programmée de 3 h 47) — Lecture nocturne vérifiée, relecture indépendante des comptes, profils et fiches
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Lecture nocturne du catalogue
- **Elle a eu lieu cette nuit** (tâche GitHub de 1 h 40 UTC, réussie, déployée) : 462 pages lues, catalogue du 22/12, 458 produits, 13 notés (10 Excellent, 2 Bon, 1 Médiocre), même résultat que le 20/12. Les protections ajoutées la nuit dernière ont marché.
- Le site en ligne et l'artefact du déploiement ne sont pas lisibles depuis la séance : contrôle fait sur le journal de GitHub.
### Relecture indépendante
- Un relecteur qui n'a pas écrit le code a testé l'appli comme un utilisateur sur téléphone : compte (création, erreurs, connexion, oubli, suppression), questionnaire chien et chat, environ 25 fiches, recherche, classements, Premium, pages du menu. 20 points : 2 bloquants, 7 importants, 11 mineurs.
### Fait
- **Produits qui ne sont pas pour animaux (bloquant)** : une souris d'ordinateur, un livre « Les Lapins Crétins » ou un produit WC « mon beau lapin » étaient analysés pour l'animal (« Ne convient pas à Rex »). Dans Open Products Facts, « lapin », « souris », « cheval », « poule » ou « rat » seuls ne suffisent plus. Ces produits affichent « Pas un produit pour animal ? », sans analyse pour l'animal. Titres mal encodés réparés (« CrÃ©tins » devient « Crétins »).
- **Espèce devinée à tort (bloquant)** : « Pedigree Lapin Carottes » était dit « destiné au lapin ». Quand l'espèce ne vient que d'un mot qui est aussi une saveur, la gamme (Pedigree, Whiskas…) l'emporte. « Cesar gato » reste pour chat.
- **« Vérifié » sans preuve** : allergies dites vérifiées alors que la liste des ingrédients manque, maintenant « impossible de savoir s'il contient du poulet ». Une ligne de valeurs nutritionnelles (« Glucides 17,25 % - Sucres totaux ») n'est plus lue comme un ingrédient. Graisses au-dessus du repère pour un animal stérilisé ou en surpoids : la ligne protéines et graisses ne passe plus dans « Vérifié, rien à signaler ».
- **Analyse hors sujet** : sur un soin, seuls la peau, les oreilles, le plumage, la mue et la respiration sont rappelés. Sur une litière, la respiration. Plus de « articulations » ou « reins » sous un shampoing ou une litière.
- Produit fait pour une autre espèce : plus de conseil de quantité (« donnez-en peu ») ni de remarque de santé, l'alerte d'espèce suffit.
- « Mimi est stérilisée » au féminin. Premier ingrédient flou (« viandes et sous-produits animaux ») : « Bon à savoir » et non plus une qualité, points inchangés. Texte « Graisses » raccourci et sans contradiction. « Les parfums peuvent donner des allergies » au lieu de « donnent ».
- Compte en démonstration : plus de promesse « même mot de passe que sur greenpattes.com », un seul bandeau de démonstration sur « Mot de passe oublié ». Rappels : « indisponible » écrit une seule fois. Classements : « Lapins et rongeurs ». Case d'accord de l'ajout de produit agrandie.
- Supprimer un profil ou effacer l'historique : vraie fenêtre de l'appli au lieu de la boîte grise du navigateur.
- **Méthode 2.9-provisoire** (détection et textes, aucune note ne change).
### Vérifié
- 343 tests (8 nouveaux), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- 410 fiches réelles (300 d'Open Pet Food Facts, 110 d'Open Products Facts) comparées avant et après : **aucune note ne change**. 18 produits d'Open Products Facts passent en « pas un produit pour animal », tous des souris d'ordinateur, livres, DVD ou claviers. Aucun aliment ne change d'espèce.
- Fiches corrigées capturées en 390 et 1280 px avec un chien et une chatte enregistrés, regardées, sans débordement. Fenêtre de confirmation testée (Annuler garde le profil, Supprimer l'efface). Corrections revérifiées par moi, pas par le relecteur.
### Non retenu ou non reproduit
- Question « gestante ou allaitante » pour une chatte stérilisée : le code la masque bien quand « Stérilisée : oui » est choisi. Sur la capture du relecteur, rien n'était choisi.
- Liens dans le texte de moins de 24 px de haut : permis par les règles d'accessibilité pour un lien dans une phrase.
- « Cat & Kitten » dans le classement « Senior » : l'étiquette ne donne pas d'âge, le produit peut convenir à tous les âges.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- [ ] Dire si un soin peut rester « Excellent » quand plusieurs ingrédients nous sont inconnus (exemple : mousse Disane pour chat, 90/100, 5 ingrédients inconnus, ce que la fiche dit). Proposition de Fred : 74 au plus, donc « Bon », tant qu'un ingrédient est inconnu.
- Questions encore ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 6 h 58 (séance programmée de 6 h 47) — Lapins, cobayes et rongeurs
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Exploration de 96 vrais produits pour oiseaux, poissons, lapins, rongeurs, reptiles et chevaux (Open Pet Food Facts), chacun analysé pour un animal de son espèce et pour un chien : aucune erreur de calcul.
- **Erreur trouvée** : un foin rangé à la fois dans « lapin » et « rongeurs » affichait « Attention, ce produit est destiné au lapin » pour un hamster, et pour un cobaye.
- Contrôle des textes de l'analyse sur 1 200 analyses (300 produits, chien mâle, chatte, lapine, oiseau) : aucun texte cassé. Seul défaut vu : « Ce qu'il doit éviter » pour une femelle.
### Fait
- Une fiche rangée dans plusieurs catégories du groupe lapin, cobaye, chinchilla, rongeurs vaut pour chacune, sauf si l'étiquette annonce une seule autre espèce (« pour tous les rongeurs » ne devient pas un aliment pour lapin). Hors de ce groupe, rien ne change : une pâtée pour chat rangée aussi en « poisson » reste pour chat.
- Produit pour « les rongeurs » en général : pour un cobaye ou un chinchilla, « à vérifier » (« Demandez au vendeur s'il convient à Noisette ») au lieu d'une alerte. Si l'étiquette nomme un hamster, un rat ou une gerbille, l'alerte reste.
- Titre accordé : « Ce qu'elle doit éviter » pour une femelle.
- **Méthode 2.10-provisoire**, aucune note ne change.
### Vérifié
- 349 tests (6 nouveaux), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Les 96 produits comparés avant et après : seuls les deux foins changent (alerte remplacée par « partiel » pour un rongeur). Aucune note ne change.
- Fiche du foin avec une cobaye enregistrée capturée en 390 et 1280 px, regardée : lisible, pas de débordement. Pas de relecture indépendante (petit changement).
### Décisions
- Filets des boules de graisse pour oiseaux : la seule consigne trouvée est un dépliant de la LPO Nord, sans date, publié sur le site d'un collège. Source jugée trop faible : rien ajouté.
- Additifs dits seulement par leur catégorie (« colorant, conservateur ») : la fiche le dit déjà honnêtement (« Rien à signaler parmi celles qui sont nommées »). Rien à changer.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 9 h 58 (séance programmée de 9 h 47) — Substance annoncée seulement par le nom du produit
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Exploration de 400 aliments et friandises chien et chat parmi les plus scannés en France (pages 2 et 3 d'Open Pet Food Facts), analysés pour une chatte stérilisée de 10 ans et un chiot allergique au poulet : aucune erreur de calcul, aucun texte cassé.
- 68 % de ces produits restent « En cours d'analyse », presque toujours parce que la composition ou l'analyse manque, ou parce que les chiffres saisis sont impossibles (exemple : protéines 0,41 %). C'est voulu : on ne note pas sans données. L'ajout de produits par photos répond à ce manque.
- **Erreur trouvée** : « Chocolat Mini-schoko pour petit chien » (Trixie), sans liste des ingrédients, affichait « Contient du chocolat ou du cacao (théobromine) ». Le mot ne vient que du nom. Les chocolats pour chien sont souvent faits sans cacao : on ne peut pas affirmer qu'il en contient.
### Fait
- Substance signalée vue seulement dans le nom (ou la description) : l'alerte reste, mais dit « Le nom du produit annonce du chocolat ou du cacao (théobromine), une substance signalée comme toxique pour le chien par EFSA (2008). La liste des ingrédients manque : impossible de savoir ce qu'il contient vraiment. Vérifiez sur l'emballage. » Variante si la liste existe mais n'en parle pas. Même chose dans l'analyse pour l'animal et le point de vigilance (« Annoncé par le nom du produit »).
- Titre du point de vigilance corrigé : « Chocolat ou cacao (théobromine) » au lieu de « Chocolat ou du cacao ».
- **Méthode 2.11-provisoire**, aucune note ne change.
### Décisions
- L'alerte et le plafond restent quand seul le nom parle de la substance : par prudence pour l'animal. Les substances qui ont leur propre texte (ail, etc.) ne changent pas : « Ail bio pour chien et chat » est bien de l'ail.
### Vérifié
- 352 tests (3 nouveaux), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- 400 produits et 10 produits « chocolat, raisin, ail, cacao » comparés avant et après, pour un chien et un chat : seul le texte de l'alerte Trixie change, aucune note ne change.
- Fiche Trixie capturée en 390 et 1280 px, détail ouvert, regardée : lisible, pas de débordement. Pas de relecture indépendante (petit changement).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 13 h 05 (séance programmée de 12 h 47) — Accessoires mieux reconnus, étiquettes étrangères
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Exploration de 133 vrais soins, litières, jouets et accessoires (Open Products Facts et Open Pet Food Facts), analysés pour une chatte stérilisée de 10 ans. Pas d'erreur de calcul, mais des produits mal rangés :
  - un harnais, une chatière, des tapis éducateurs et un perchoir avec gamelle étaient pris pour des **aliments** (« La liste des ingrédients manque »).
  - « Spot on für Hunde » (pipette antiparasitaire) était pris pour un aliment : seul « spot-on » avec un trait d'union était reconnu.
  - la marque « Vitakraft » était lue comme une matière (« kraft », donc « Carton ou papier »). Le harnais affichait alors « Rien de gênant trouvé pour Mimi » sans rien savoir de ses matières.
  - « Copeaux de savon de Marseille » (sans catégorie) était pris pour une litière.
### Fait
- Accessoires reconnus par leurs catégories (vêtements et harnais, chatières, tapis éducateurs, gamelles et mangeoires). « Spot on » reconnu comme antiparasitaire, donc jamais noté. « Chatière » rangée pour le chat.
- La matière d'un accessoire n'est plus cherchée dans la marque. Matière devinée d'après le nom seul : l'analyse dit « Seul le nom du produit parle de sa matière. La fiche ne donne pas la liste complète : demandez au vendeur. » Jamais « Rien de gênant » dans ce cas.
- « Copeaux » seul ne fait plus d'une fiche sans catégorie un produit pour animal (« Pas un produit pour animal ? »). « Litière copeaux de bois » reste une litière.
- **Étiquettes en allemand, néerlandais ou anglais** (exploration de 541 aliments parmi les plus scannés en Allemagne, Espagne, Belgique, Italie et Royaume-Uni) : un premier ingrédient animal écrit en un seul mot (« Hühnerfleisch », « Entenbrustfilet », « gevogelte-eiwit », « Fresh carp ») bloquait la note (« En cours d'analyse ») alors que toutes les données étaient là. Il est reconnu, et l'appli ne dit plus « nous ne connaissons pas : Entenbrustfilet ». Cacahuètes et sirop de glucose reconnus comme ingrédients non animaux.
- **Lanières de viande séchée** (« Hühnerbrust in Streifen », « strips », « jerky ») rangées dans les friandises, sauf si le nom parle de sauce ou de gelée. Avant, une fois notée, la lanière de poulet aurait été jugée comme un repas complet (« Pas assez de graisses pour un chiot »).
- **Méthode 2.12-provisoire**. Aucune note existante ne change. 3 produits jusque-là « En cours d'analyse » sont notés (lanières de poulet et de canard 74/100, croquettes Carnilove carpe et truite 74/100), et une friandise à mâcher en cuir (« rawhide ») 74/100.
### Vérifié
- Les 988 produits (447 ci-dessus et 541 d'autres pays européens), pour une chatte et un chiot, avant et après la seconde partie : seuls ces 4 produits changent. Les étiquettes trop peu lisibles (néerlandais en grande partie) restent « En cours d'analyse ».
- 363 tests (11 nouveaux), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- 447 produits (133 ci-dessus et les 400 aliments les plus scannés en France), analysés pour une chatte, un chiot allergique au poulet et une cobaye, avant et après la première partie : seuls les 7 produits visés changent, **aucune note ne change**.
- Fiches du harnais, de la chatière, du « Spot on », de la lanière de poulet et des croquettes Carnilove capturées en 390 et 1280 px avec une chatte enregistrée, regardées : lisibles, pas de débordement, aucune erreur. Pas de relecture indépendante (petit changement).
### Décisions
- Litière avec un désinfectant (« chlorure d'alkyl diméthylbenzylammonium 0,1 % ») : aucune source vétérinaire trouvée sur ce produit dans une litière, rien ajouté.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 15 h 58 (séance programmée de 15 h 47) — Quantité du premier ingrédient mieux lue
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Exploration de 800 aliments et friandises parmi les plus scannés en France (pages 1 à 8 d'Open Pet Food Facts, nouvelles pages 4 à 8), analysés pour un chien allergique au bœuf et une chatte stérilisée de 10 ans : aucune erreur de calcul, aucun texte cassé, aucun produit illisible noté.
- Revue visuelle en 390 px de l'accueil, de l'aide, de l'espace vétérinaires, des pages fabricants, photo, favoris, rappels, besoins, Premium, CGU et compte : rien de coupé, rien qui déborde.
- **Erreur trouvée** : « Mâch'sticks Pomme & Eucalyptus » (Edgard Cooper) affichait « Quantités en partie indiquées : pas celle du premier ingrédient » alors que l'étiquette dit « pommes de terre (séchées, 39 %) ». Même défaut pour « viandes (min 55 % dont veau min 4 %) », « viandes (au total 95 %, dont bœuf 26 %) » et « poulet (dont dos et coffre)(20 %) ».
### Fait
- Ces quatre façons d'écrire la quantité sont lues. Une partie nommée (« dont poulet 4 % ») ne compte toujours pas comme la quantité de toute la catégorie, ni « viandes (poulet, 4 %) ».
- **Méthode 2.13-provisoire** : les recettes concernées gagnent les points de la quantité indiquée. Sur les 800 produits, aucune note affichée ne change (les deux produits notés concernés restent plafonnés à 74 par les substances ajoutées non indiquées, les deux autres restent « En cours d'analyse » faute d'analyse fiable).
### Vérifié
- 367 tests (4 nouveaux, `test/quantites.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Les 800 produits comparés avant et après, pour le chien et la chatte : statut, note et verdict identiques.
- Fiche Mâch'sticks capturée en 390 et 1280 px, regardée : « Quantité indiquée 39 % » dans les qualités, pas de débordement. Pas de relecture indépendante (petit changement).
### Décision
- Huile d'eucalyptus à 0,05 % dans une friandise pour chien : rien ajouté. Cela rejoint la question ouverte sur les huiles essentielles, en attente de Chloé.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 18 h 58 (séance programmée de 18 h 47) — Espèce lue dans la race, friandises « jerkies »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Exploration de 200 nouveaux aliments et friandises parmi les plus scannés en France (pages 9 et 10 d'Open Pet Food Facts, les pages suivantes étaient refusées par le serveur), analysés pour un chien senior stérilisé en surpoids, allergique au poisson, et une chatonne de 3 mois allergique au poulet : aucune erreur de calcul, aucun texte cassé.
- **Erreur trouvée** : « Ranchos jerkies » (Pedigree) était jugé comme un repas complet (« Ses besoins en protéines et en graisses »). Seul « jerky » au singulier était reconnu comme friandise.
- 32 produits n'ont pas d'espèce connue, presque toujours faute de catégorie. Certains la disent pourtant clairement : « Pomeranian » et « Chihuahua adult » (Royal Canin), « Senior petites races », « Gourmet Perle ».
### Fait
- « Jerkies », « lanière » et « lanières » rangés dans les friandises, sauf en sauce ou en gelée.
- Espèce reconnue grâce à une race (Pomeranian, Chihuahua, Yorkshire, Labrador, Maine Coon, Persan…), une taille de race (« petites races », « large breed ») ou les gammes Gourmet Perle et Gourmet Gold (pour chat). Seulement quand ni les catégories ni le nom ne disent l'espèce.
- Historique des versions de la méthode remis dans l'ordre (les séances précédentes l'avaient mélangé), date de la méthode mise à jour.
- **Méthode 2.14-provisoire**. Une seule note change : Ranchos jerkies passe de 74 à 68 (jugé comme une friandise : pas de quantité de sucre et graisses dites, substances non indiquées).
### Vérifié
- 600 produits (les 400 plus scannés en France et les 200 nouveaux), pour le chien et la chatonne, avant et après : seuls 5 produits changent (le jerky et les 4 dont l'espèce est maintenant connue).
- 370 tests (3 nouveaux, `test/races-especes.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Ranchos jerkies et Pomeranian capturées en 390 et 1280 px avec Rex enregistré, et page Méthode : lisibles, pas de débordement. Pas de relecture indépendante (petit changement).
### Décision
- Pas de race pour deviner l'espèce dans Open Products Facts (base de tous les produits) : trop incertain, comme avant.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 22 décembre 2026, 22 h 15 (séance programmée de 21 h 47) — Invitation à compléter une fiche sans note remise en vue
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Revue des fiches sans note en 390 et 1280 px (terrine Auchan sans constituants analytiques, shampooing Biogance sans ingrédients). Depuis la fiche refaite le 21/12, le lien « Compléter la fiche avec mes photos » n'était plus que dans le repli « Un problème sur ce produit ? ». Le backlog demande une invitation visible sur les fiches « En cours d'analyse ».
### Fait
- Dans l'onglet « Composition » (ou « Matières »), sous ce qui manque : « Vous avez le produit sous la main ? Envoyez 3 photos de l'étiquette. Après vérification par l'équipe GREENPATTES, la fiche sera complétée pour tous. » et le lien « Compléter avec mes photos ».
- Seulement quand il manque ce qu'une photo peut apporter (ingrédients, constituants analytiques, matières) et que le produit a un vrai code-barres. Jamais pour les produits volontairement sans note (lots, parfums d'ambiance, médicaments). Photos déjà envoyées : « Merci, vous avez envoyé les photos de ce produit. L'équipe GREENPATTES les vérifie. »
- Rien ajouté au-dessus de la note : la structure de la fiche reste celle de Chloé.
### Vérifié
- 371 tests (1 nouveau, `test/completer-fiche.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Les deux fiches capturées en 390 et 1280 px, regardées : texte lisible, rien de coupé, pas de débordement. Pas de relecture indépendante (petit changement).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 1 h 40 (séance programmée de 0 h 47) — Une seule ligne quand la liste des ingrédients manque
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Revue en 390 et 1280 px de l'accueil, du scanner, des classements, de Mes animaux et de 6 fiches réelles (Purina, Perfect Fit, Whiskas, Pedigree, AMI Cat) avec une chatte stérilisée de 10 ans allergique au poulet. Fiche affichée en moins de 1 s après le scan (mesure Playwright, hors images). Rien de coupé, pas de débordement.
- **Défaut de clarté** : sur une fiche sans liste des ingrédients (Perfect Fit Senior), l'analyse pour Mimi disait deux fois la même chose : « Ses allergies : composition non disponible, impossible de vérifier s'il contient du poulet… » puis « Ce qu'elle doit éviter : la liste des ingrédients manque, impossible à vérifier. »
### Fait
- Quand la liste manque, une seule ligne : « Ses allergies, ce qu'elle doit éviter. La liste des ingrédients manque : impossible de savoir s'il contient du poulet (allergie de Mimi) ou une substance à éviter pour les chats. Regardez l'emballage. » Accordée au masculin, et au pluriel avec plusieurs allergies (« du poulet ou du bœuf (allergies de Rex) »).
- Rien ne change quand la liste existe, ni pour un animal sans allergie déclarée.
### Vérifié
- 372 tests (1 nouveau dans `test/pour-animal.test.js`, 1 adapté dans `test/relecture-2212.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Perfect Fit capturée en 390 et 1280 px, regardée : une ligne au lieu de deux, lisible, pas de débordement. Pas de relecture indépendante (petit changement).
### Décision
- Version de la méthode inchangée (2.14-provisoire) : seul le texte de l'analyse pour l'animal change, aucune note ni règle.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 4 h 50 (séance programmée de 3 h 47) — Étiquettes en italien, espagnol, portugais et polonais
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Exploration de 653 produits parmi les plus scannés en Espagne, Italie, Portugal et Pologne (Open Pet Food Facts), analysés pour une chatte stérilisée de 10 ans allergique au poulet et un chiot allergique au bœuf : aucune erreur de calcul, aucun texte cassé.
- **Défauts trouvés** :
  - 35 aliments sans espèce reconnue alors que le nom ou la catégorie la dit : « Al. Cães Vitta Natural », « Ração seca para cães », « Cibo per cane », « Crocchette per cani », « Karma dla kociąt », « Jedzenie dla psa ».
  - « Whiskas pranzetti » : la phrase « Alimento umido completo per gatti adulti » était prise pour le premier ingrédient (« Composizione : » n'était pas reconnu). La fiche disait « nous ne connaissons pas le premier ingrédient ».
  - Premier ingrédient non reconnu en italien, espagnol, polonais ou croate (« Carni e derivati », « Buey », « Wołowina », « Mięso i produkty… », « zboża »), donc un message faux sur le premier ingrédient.
### Fait
- Espèce lue en portugais (« cão », « cães »), italien (« cane », « cani »), polonais (« psa », « kota », « kociąt ») et après « per », « para », « dla ». « Cane » (aussi « cane sugar ») et « kot » (aussi un mot allemand) ne comptent qu'après « per » ou « dla », et jamais seuls dans la base de tous les produits.
- Titre de la liste retiré en italien, espagnol, portugais, néerlandais, polonais et croate, seulement s'il suit une phrase sans virgule : sur une étiquette en plusieurs langues, rien n'est perdu (vérifié sur « Felix Soup », français et néerlandais).
- Note de bas d'étiquette italienne (« Bocconcini di solito il 43 % ») et titre de recette (« con agnello ») plus pris pour des ingrédients inconnus.
- Premiers ingrédients animaux et non animaux ajoutés dans ces langues. Les listes trop peu comprises restent « En cours d'analyse » (on ne note pas ce qu'on ne comprend pas) : le message dit maintenant la vraie raison.
- **Méthode 2.15-provisoire**.
### Vérifié
- 1 364 produits (les 653 ci-dessus, 800 parmi les plus scannés en France et en Allemagne, 111 accessoires d'Open Products Facts), pour la chatte et le chiot, avant et après : **aucune note existante ne change**. Une note apparaît (Whiskas pranzetti, 74/100, plafonnée pour étiquette floue, comme ses équivalents français), 35 espèces reconnues, 9 messages « premier ingrédient inconnu » remplacés par la vraie raison.
- 378 tests (6 nouveaux dans `test/langues-europe.test.js`, 1 adapté), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Whiskas pranzetti et « Al. Cães Vitta Natural » et page Méthode capturées en 390 et 1280 px, regardées : lisibles, pas de débordement, pas d'erreur. Pas de relecture indépendante (petit changement).
### Décision
- « pies » (chien en polonais, mais aussi « tartes » en anglais) non ajouté : trop ambigu.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus, « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 7 h 10 (séance programmée de 6 h 47) — Jamais « Excellent » avec un ingrédient inconnu, invitation sur les listes illisibles
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Parcours complet d'un nouvel utilisateur en 390 px (intro, création du compte, animal en 4 étapes, scanner, fiches, accueil) : rien de cassé, aucune erreur.
- **Fiche Royal Canin Kitten (liste des ingrédients illisible)** : « Pas de note » sans l'invitation « Compléter avec mes photos », alors que des photos de l'étiquette sont justement la solution.
- **Défaut de fiabilité** : une liste mal lue qui échappe au contrôle de lisibilité, avec 6 ingrédients inconnus sur 16, obtenait 95/100 « Excellent ». Aucune règle n'empêchait « Excellent » quand un ingrédient n'est pas reconnu. Sur les vrais produits, ces cas étaient presque toujours déjà limités à 74 par une autre règle, mais pas tous.
- « vitamines, E306 » : E306 (tocophérols, connu de l'appli) était pris pour un ingrédient inconnu, et pas affiché dans les substances ajoutées.
### Fait
- Liste illisible : l'invitation à envoyer 3 photos s'affiche dans l'onglet Composition.
- **Méthode 2.16-provisoire** : dans un aliment ou une friandise, un ingrédient non reconnu limite la note à 74/100. La fiche le dit en rouge dans « Les points de vigilance » (« Un ingrédient que nous ne connaissons pas · La note est limitée à 74/100 », avec son nom). Règle ajoutée sur la page Méthode (« Notre choix »). Les soins ne sont pas concernés : c'est la question encore ouverte pour Chloé.
- E306 et les autres codes d'additifs connus, écrits seuls dans la liste, sont rangés avec les substances ajoutées.
- Reconnus en plus : « pomegranate » (grenade), « coconut » (noix de coco, « coconut oil » reste une huile), « milet » (millet), « glucosamina ».
### Vérifié
- 800 produits parmi les plus scannés en France, pour une chatte de 10 ans et un chiot, avant et après : **aucune note ne change**.
- 900 produits d'Allemagne, du Royaume-Uni, d'Espagne, d'Italie et de Belgique : **4 notes passent à 74** (Bravo Biscuits 100, Ydolo Healthy & Pure 100, Pedigree Tasty Minis Puppy 85, Dentastix 77), chacune avec un ingrédient vraiment non identifié (« sauce végétarienne », « MSM », « Humectant », « acids (…) »).
- Catalogue GREENPATTES : les 2 aliments notés (VALYN) restent à 74, les soins ne changent pas.
- 387 tests (7 nouveaux dans `test/ingredients-inconnus.test.js`, 1 dans `test/completer-illisible.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Royal Canin Kitten et Ydolo, page Méthode, capturées en 390 et 1280 px, regardées : lisibles, pas de débordement. Pas de relecture indépendante (changement limité).
### Décisions
- Le plafond vaut pour tout ingrédient non reconnu, même un seul : on ne peut pas dire « Excellent » de ce qu'on n'a pas vérifié (consigne de Chloé du 21/12).
- MSM, « humectant » et « sauce végétarienne » non ajoutés : pas de source sûre ou contenu inconnu.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus (les aliments sont maintenant limités à 74 dans ce cas : faut-il faire pareil pour les soins ?), « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 10 h 40 (séance programmée de 9 h 47) — Produit pour les humains scanné : l'appli le dit
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Revue en 390 et 1280 px de la recherche, des classements, des rappels, du compte, de Premium et de fiches. Rien de coupé, pas de débordement.
- **Défaut de clarté** : un code-barres de pâte à tartiner ou de shampooing pour humains affichait « Produit introuvable… Ce n'est peut-être pas un produit pour animal », avec « Ajouter ce produit » en gros. L'utilisateur ne savait pas ce qu'il avait scanné et était poussé à envoyer des photos inutiles.
- Croquettes Purina One « bœuf spécial chat stérilisé » à 99/100 : vérifié, le calcul suit bien la méthode (les céréales ne sont pas pénalisées, faute de source). Rien changé.
### Fait
- Quand le code n'est ni dans Open Pet Food Facts ni dans Open Products Facts, l'appli le cherche aussi dans **Open Food Facts** (aliments pour humains) et **Open Beauty Facts** (soins pour humains), 3 s au plus, sans bloquer.
  - Trouvé : « Aliment pour les humains » ou « Soin pour les humains », avec le nom et la marque, « GREENPATTES Scan analyse seulement les produits pour animaux », et « Avant de donner un aliment pour humains à votre animal, demandez conseil à votre vétérinaire. » Bouton « Scanner un autre produit », lien discret « C'est un produit pour animal ? Ajoutez-le ».
  - Ancienne fiche d'aliment pour animaux restée dans Open Food Facts : « Produit pas encore analysé » et l'invitation à l'ajouter en photos.
  - Mention « Données : (c) contributeurs Open Food Facts, licence ODbL » (ou Open Beauty Facts) et lien vers la fiche d'origine. Seuls le nom et la marque sont repris, rien n'est noté.
- Page Confidentialité et Mentions légales complétées (ces deux bases reçoivent le code-barres seulement dans ce cas).
### Vérifié
- 392 tests (5 nouveaux, `test/produit-humains.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches d'un aliment, d'un soin et d'une ancienne fiche d'aliment pour chien capturées en 390 et 1280 px (réponses des bases simulées, ces sites ne sont pas joignables depuis l'environnement de Fred), regardées : lisibles, pas de débordement, aucune erreur. Code inconnu partout : écran « Produit introuvable » inchangé. Pas de relecture indépendante (petit changement).
### Décision
- Pas de liste de produits toxiques sur cet écran : seul le conseil de demander au vétérinaire, sans affirmation non sourcée.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus (les aliments sont limités à 74 dans ce cas : faut-il faire pareil pour les soins ?), « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 13 h 50 (séance programmée de 12 h 47) — Classements des autres animaux remplis, friandises à part
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Audit du catalogue GREENPATTES publié ce matin (458 produits, journal du déploiement) : 13 notés, rien d'anormal (soins vérifiés un par un, antiparasitaires non notés, accessoires sans note).
- **Rayons vides** : dans Classements, oiseaux, poissons, reptiles et chevaux affichaient « Aucun produit noté pour l'instant ». Deux causes. Seules les fiches vendues en France étaient lues, et ces animaux en ont très peu de complètes. Et leurs friandises notées (Kräcker Vitakraft, friandises pour chevaux Decathlon…) n'avaient aucun rayon : elles étaient écartées des aliments, sans aller ailleurs.
### Fait
- Lapins, rongeurs, oiseaux, poissons, reptiles et chevaux : les fiches de tous les pays sont lues (classements et alternatives). Chien et chat : toujours celles vendues en France.
- Nouveaux sous-rayons « Friandises » pour les oiseaux et les chevaux, « Friandises rongeurs » et « Friandises lapin ». Quand les aliments n'ont encore aucune note mais les friandises si, l'appui sur « Alimentation » ouvre directement les friandises.
- Listes relues dès la prochaine mise en ligne (marqueur de lecture dans `classements/bases.json`), sans attendre la nuit. Une même recherche n'est faite qu'une fois pour les aliments et les friandises d'un animal.
- Page « Comment nous classons » complétée (tous les pays pour ces animaux, car les fiches complètes sont rares).
- Aucune règle de notation ne change : version de la méthode inchangée (2.16-provisoire).
### Vérifié
- Calcul des classements avec les vraies bases : oiseaux 3 friandises notées (avant 0), chevaux 2 friandises (avant 0), poissons 1 aliment (avant 0), rongeurs 1 aliment et 2 friandises, lapins 1 aliment et 1 friandise. Chien et chat inchangés. Reptiles : toujours aucun produit noté (une seule fiche, illisible).
- 395 tests (3 nouveaux, `test/autres-animaux-classements.test.js`, 1 adapté), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Menus Oiseaux, Chevaux, Poissons, Lapins et rongeurs, listes de friandises et page « Comment nous classons » capturés en 390 et 1280 px, regardés : lisibles, pas de débordement. Appui sur « Alimentation » des oiseaux vérifié avec Playwright : la liste des friandises s'ouvre. Pas de relecture indépendante (changement limité).
### Décision
- Les friandises de ces animaux sont mélangées aux aliments dans les bases ouvertes. Elles sont triées par le moteur, comme pour le chien : rien de nouveau à décider.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Questions ouvertes : soin « Excellent » avec des ingrédients inconnus (les aliments sont limités à 74 dans ce cas : faut-il faire pareil pour les soins ?), « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 16 h 20 (séance programmée de 15 h 47) — Soins : jamais « Excellent » avec un ingrédient inconnu
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 12 h 59 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Les bases ouvertes sont joignables depuis cette séance : 420 fiches de soins lues dans Open Pet Food Facts et Open Products Facts. Presque toutes restent sans note (étiquette incomplète), ce qui est attendu.
- **Défaut de fiabilité** : le shampoing Magic Coat Gentle Tearless (Four Paws) obtenait 90/100 « Excellent » avec une liste en anglais faite surtout de mélanges non détaillés (« Cleansing Agents », « Preservative », « Emulsifiers »). En français, ces mêmes mots donnent déjà « Pas de note ». Et rien n'empêchait un soin d'être « Excellent » avec un ingrédient inconnu, alors que c'est le cas pour les aliments depuis ce matin.
### Fait
- **Méthode 2.17-provisoire** : dans un soin, un ingrédient non reconnu limite la note à 74/100, comme pour les aliments. La raison est écrite en rouge dans « Les points de vigilance », avec le nom de l'ingrédient. Les familles concernées sont réglées dans `rules.js` (`plafondInconnusFamilles`). Page Méthode complétée (règle dans la liste des soins, phrase dans la carte « Les soins et l'hygiène »).
- Mélanges non détaillés reconnus aussi en anglais (« cleansing agents », « conditioning agents », « surfactants », « emulsifiers », « preservative »…) : pas de note, comme en français.
### Vérifié
- Soins notés du catalogue GREENPATTES (repris du journal du dernier déploiement) : **une seule note change**, le dentifrice Phyto'Dent de La Phyto d'Anaïs passe de 100 à 74 à cause du « ferment de radis (Leuconostoc/Radish root ferment filtrate) ». Les 9 autres produits notés ne bougent pas. Mêmes règles pour tous, y compris les produits vendus sur GREENPATTES.
- Bases ouvertes : Magic Coat passe de 90 à « Pas de note », les 2 autres soins notés ne changent pas. Les aliments ne sont pas touchés.
- 397 tests (2 nouveaux, 1 remplacé dans `test/ingredients-inconnus.test.js`), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Magic Coat et page Méthode capturées en 390 et 1280 px, regardées : lisibles, pas de débordement. Pas de relecture indépendante (changement limité).
### Décisions
- J'ai tranché la question ouverte « soin Excellent avec des ingrédients inconnus » dans le sens de la consigne de Chloé du 21/12 (« ne jamais affirmer une chose dont on n'est pas sûr »). C'est un seul réglage dans `rules.js` si elle préfère revenir en arrière.
- Le « ferment de radis » n'est pas ajouté aux ingrédients connus : je n'ai pas trouvé de source vérifiée sur sa fonction dans un soin pour animal.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. À confirmer : la limite à 74 pour les soins avec un ingrédient inconnu (le dentifrice Phyto'Dent passe de 100 à 74). Questions encore ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 19 h 20 (séance programmée de 18 h 47) — Les chiffres de l'étiquette passent avant les cases de la base
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 15 h 56 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Revue de fiches de plusieurs espèces (chat, lapin, oiseaux) en 390 px avec les vraies bases.
- **Défaut de fiabilité** : l'aliment Carrefour « Lapins nains » affichait « Graisses 11,4 % · C'est beaucoup pour cette espèce ». Dans Open Pet Food Facts, toutes les cases chiffrées valent 10 (remplies au hasard), alors que l'étiquette recopiée dit 13 % de protéines et 3,5 % de matières grasses. Quand les deux ne correspondaient pas, l'appli gardait les cases.
### Fait
- **Méthode 2.18-provisoire** : si les cases de la base ne correspondent pas aux constituants analytiques recopiés de l'étiquette, l'appli garde ceux de l'étiquette, s'ils sont vraisemblables (mêmes contrôles que d'habitude : total possible, humidité, protéines plausibles). Sinon les cases restent. Réglage `lectureAnalyse.etiquetteFaitFoi` dans `rules.js`.
- La fiche le dit : « Chiffres lus sur l'étiquette, produit tel quel : … La base indiquait d'autres chiffres à part. Nous gardons ceux de l'étiquette. »
- Page Méthode : règle « Les chiffres de l'étiquette d'abord » dans « Les aliments ».
- Fiche sans note : « Il manque quelque chose : … » devient « Pourquoi : … », qui convient à toutes les raisons (« un parfum pour la pièce ne se compare pas à un soin ») et évite « Il manque… manquent ». Capturé en 390 et 1280 px (boules de graisse Hami Form).
### Vérifié
- 1 800 produits réels (800 les plus scannés en France, 1 000 dans le monde) et 143 aliments et friandises de lapins, rongeurs, oiseaux, chevaux et poissons, avant et après : **aucune note ne change**. Seuls les chiffres affichés de l'aliment Carrefour changent (graisses 4 % au lieu de 11,4 %, protéines 14,8 %, fibres 15,9 % maintenant affichées). Sa note reste 32/100.
- 398 tests (test adapté et complété dans `test/analyse-texte.test.js`, avec ce cas réel), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Carrefour « Lapins nains » et page Méthode capturées en 390 et 1280 px, regardées : lisibles, pas de débordement. Pas de relecture indépendante (changement limité).
### Décision
- L'étiquette recopiée est ce qui est imprimé sur le paquet (constituants analytiques obligatoires, règlement (CE) n° 767/2009). Les cases saisies à part sont plus souvent fausses (valeurs par portion, cases remplies au hasard). En cas de doute sur la lecture, rien ne change.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. À confirmer : la limite à 74 pour les soins avec un ingrédient inconnu. Questions encore ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 23 décembre 2026, 22 h 30 (séance programmée de 21 h 47) — Autres produits proposés seulement quand on sait ce qu'est le produit
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 18 h 59 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Revue de fiches réelles en 390 px avec un profil de chiot (5 mois) allergique au poulet : Biscrok et Markies (Pedigree), pâté Whiskas.
- **Défaut de fiabilité** : Markies, une friandise, n'a ni liste d'ingrédients ni catégorie précise, et ses chiffres sont impossibles. La fiche proposait pourtant des pâtées complètes « de la même catégorie » (Atavik, Edgard Cooper). Le format était deviné à partir de ces chiffres faux. Sur les 58 aliments les plus scannés en France, une quinzaine sont dans ce cas (Whiskas Temptations, Felix Party Mix, Catisfactions… comparés à des repas).
- Le nom « Pâté chat » n'était pas reconnu comme un aliment humide (seul « pâtée » l'était).
### Fait
- Alternatives : quand une fiche d'aliment n'a ni note, ni liste d'ingrédients, ni nom ou catégorie qui dise ce qu'est le produit (croquettes, pâtée, friandise, aliment complet…), la fiche ne propose plus d'autres produits. Le format n'est plus deviné d'après des chiffres dans ce cas (`src/data/recherche.js`).
- « pâté », « pâtés » et « mousseline » reconnus comme aliments humides.
- Page « Comment nous classons » : une phrase explique ce choix.
- Aucune règle de notation ne change : version de la méthode inchangée (2.18-provisoire), aucune note ne bouge.
### Vérifié
- 401 tests (3 nouveaux, `test/alternatives-type-inconnu.test.js`, avec le cas réel Markies, qui échoue sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Markies et pâté Whiskas capturées en 390 et 1280 px avec le profil du chiot, regardées : Markies sans alternatives, Whiskas avec 5 pâtées pour chat bien notées. Page « Comment nous classons » en 390 et 1280 px : lisible, pas de débordement. Pas de relecture indépendante (changement limité).
### Décision
- Mieux vaut ne rien proposer que comparer une friandise à des repas : consigne de Chloé du 21/12 (« ne jamais affirmer une chose dont on n'est pas sûr »). Dès qu'un utilisateur complète la fiche avec ses photos, les alternatives reviennent.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. À confirmer : la limite à 74 pour les soins avec un ingrédient inconnu. Questions encore ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 24 décembre 2026, 1 h 15 (séance programmée de 0 h 47) — Liste illisible : l'analyse pour l'animal ne dit plus qu'elle « manque »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 21 h 55 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Revue en 390 px de l'accueil, de l'aide, du compte, de Mes animaux, de Premium, des favoris, des rappels, du scanner, des classements, de la page fabricants et de l'écran photo : rien de coupé, pas de débordement.
- Les bases ouvertes, le site déployé et Supabase ne sont pas joignables depuis cette séance (réseau fermé) : fiches revues avec les fiches réelles enregistrées dans `test/fixtures` (réponses simulées).
- **Défaut d'exactitude** : fiche Royal Canin Kitten (liste des ingrédients présente mais illisible), profil d'un chaton allergique au poulet. L'en-tête disait bien « la liste des ingrédients est illisible », mais « À vérifier pour Moka » affirmait « La liste des ingrédients manque », et l'onglet Composition hésitait (« manque ou n'a pas pu être lue »).
### Fait
- Dans l'analyse pour l'animal, quand la liste existe mais n'a pas pu être lue : « La liste des ingrédients n'a pas pu être lue : impossible de savoir s'il contient… ». Quand elle manque vraiment : texte inchangé. Les deux débuts de phrase sont dans `rules.js` (`listeManque`, `listeIllisible`).
- Onglet Composition : une seule phrase, la bonne selon le cas.
- Aucune règle de notation ne change : version de la méthode inchangée (2.18-provisoire), aucune note ne bouge.
### Vérifié
- 403 tests (2 nouveaux, `test/liste-illisible-animal.test.js`, avec la fiche réelle Royal Canin, qui échoue sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Royal Canin Kitten capturée en 390 et 1280 px avec le profil du chaton, regardée : textes justes, lisibles, pas de débordement, aucune erreur. Pas de relecture indépendante (petit changement de texte).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. À confirmer : la limite à 74 pour les soins avec un ingrédient inconnu. Questions encore ouvertes : « protéines animales » comme nom flou, 49 au plus pour les huiles essentielles à dose inconnue, comparateur et alternatives sur la fiche.

## 24 décembre 2026, 1 h 55 (même séance) — « Ce qu'il doit éviter » : plus de « vérifié » quand les substances ajoutées ne sont pas indiquées
### Constat
- Fiche réelle de la terrine Auchan « riche en saumon » (`test/fixtures`), profil d'un chat : « Vérifié, rien à signaler : ce qu'il doit éviter », alors que l'onglet Composition dit « Ce qui a été ajouté à la recette : la fiche n'en parle pas ». Or notre liste pour le chat contient un additif (propylène glycol, source 21 CFR 589.1001), et celle du chien aussi (xylitol, E967). On affirmait donc une chose qu'on ne pouvait pas vérifier.
### Fait
- Dans `rules.js`, ces deux substances sont marquées comme additifs (`additif: true`).
- Aliment ou friandise dont la fiche ne dit rien des substances ajoutées, pour un chat ou un chien : la ligne devient « à vérifier » (gris, point d'interrogation) : « Rien de notre liste à éviter pour les chats n'apparaît dans les ingrédients. Mais la fiche ne dit rien des substances ajoutées, et notre liste en compte : du propylène glycol. Regardez l'emballage. » Le verdict « Rien de gênant » n'est plus possible dans ce cas.
- Fiches où les additifs sont indiqués, et espèces dont la liste n'a pas d'additif (lapin…) : rien ne change.
- Aucune règle de notation ne change : version de la méthode inchangée (2.18-provisoire), aucune note ne bouge (seule l'analyse pour l'animal est touchée).
### Vérifié
- 405 tests (2 nouveaux dans `test/liste-illisible-animal.test.js`, dont la terrine Auchan, qui échoue sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche de la terrine capturée en 390 et 1280 px avec le profil du chaton, regardée : lisible, pas de débordement, aucune erreur.
- **Non mesuré** : le nombre de fiches réelles concernées (bases ouvertes injoignables cette séance). À compter à la prochaine séance où elles répondent.
- Page Méthode, carte « L'analyse pour votre animal » : une phrase explique quand nous écrivons « rien à signaler » et quand nous renvoyons à l'emballage. Capturée en 390 et 1280 px, lisible.
- Déploiement de la nuit (1 h, heure de Paris) réussi : catalogue GREENPATTES relu, 458 produits, 455 avec composition.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 4 h 15 (séance programmée de 3 h 47) — Fiche sans liste d'ingrédients : plus de « 40 kcal » comme ingrédient, plus de phrases qui se contredisent
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 2 h 41 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts répond cette séance : 800 aliments les plus scannés en France relus avec un profil de chat ou de chien allergique au poulet (394 fiches de chat ou de chien).
- **Mesure demandée par la séance précédente** : 68 de ces fiches ont maintenant « Ce qu'il doit éviter » en « à vérifier » parce qu'elles ne disent rien des substances ajoutées (49 pour le chat, 19 pour le chien). Aucune autre ligne ne bouge.
- **Défaut d'exactitude** : Sheba « Délices du jour sélection à la volaille » (4770608247027). Le texte recopié ne contient que les constituants analytiques et les additifs, pas d'ingrédients. L'analyse pour l'animal disait à la fois « La liste des ingrédients manque » (allergies) et « Une partie des ingrédients n'a pas pu être lue » (ce qu'il doit éviter). Et l'onglet Composition montrait « 1 ingrédient : 40 kcal · Nous ne connaissons pas encore cet ingrédient ».
### Fait
- Analyse pour l'animal (`src/scoring/pour-animal.js`) : quand le texte n'est qu'une analyse, la liste est traitée comme manquante. Une seule ligne « Ses allergies, ce qu'il doit éviter : La liste des ingrédients manque… », comme pour les autres fiches sans liste.
- Onglet Composition (`src/ecrans/fiche-blocs.js`) : dans ce cas, « Ce qu'il y a dedans · Liste manquante », la phrase « La liste des ingrédients manque. La fiche indique seulement ce qui a été ajouté à la recette. » (texte dans `rules.js`), puis les substances ajoutées, qui restent utiles. Sans substances ajoutées : « La liste des ingrédients manque. », comme avant.
- Aucune règle de notation ne change : version de la méthode inchangée (2.18-provisoire), aucune note ne bouge.
### Vérifié
- Les 394 fiches avant et après : seule la fiche Sheba change.
- 407 tests (2 nouveaux dans `test/liste-illisible-animal.test.js`, avec la fiche réelle Sheba enregistrée dans `test/fixtures`, qui échouent sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Sheba capturée en 390 et 1280 px avec le profil du chat, données réelles d'Open Pet Food Facts, regardée : textes cohérents, lisibles, pas de débordement, aucune erreur. Pas de relecture indépendante (petit changement).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 4 h 40 (même séance) — Recette à 100 % d'un seul ingrédient : plus de renvoi à l'emballage pour les substances ajoutées
### Constat
- Même échantillon réel. Friandise « 100% de blanc de poulet » (4062911020207) et friandise « 100% crevettes lyophilisées » (4011905427553) : l'analyse pour l'animal disait « la fiche ne dit rien des substances ajoutées… Regardez l'emballage », et l'onglet Composition affichait « Substances ajoutées non indiquées · La fiche n'en parle pas ». Or une recette à 100 % d'un seul ingrédient ne laisse la place à rien d'autre. Le moteur le savait déjà (aucune limite de note dans ce cas), l'affichage non.
### Fait
- Analyse pour l'animal (`pour-animal.js`) : dans ce cas, « ce qu'il doit éviter » reste vérifié.
- Onglet Composition (`fiche-points.js`) : « Bon à savoir · Un seul ingrédient, à 100 % · Rien d'autre dans la recette » (« L'étiquette annonce blanc de poulet à 100 % : rien d'autre ne figure dans la recette. »).
- Deux ingrédients, ou un seul sans pourcentage : rien ne change, on renvoie toujours à l'emballage.
- Aucune règle de notation ne change : version de la méthode inchangée (2.18-provisoire), aucune note ne bouge.
### Vérifié
- 394 fiches réelles de chat ou de chien : seules ces 2 friandises changent. Avec la correction précédente, 64 fiches (au lieu de 68) renvoient à l'emballage pour les substances ajoutées.
- 409 tests (2 nouveaux dans `test/liste-illisible-animal.test.js`, qui échouent sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche 4062911020207 capturée en 390 et 1280 px avec le profil d'un chat allergique au poulet, données réelles : l'encadré et l'onglet disent la même chose, lisible, pas de débordement, aucune erreur. Pas de relecture indépendante (petit changement).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 7 h 30 (séance programmée de 6 h 47) — Litière en bois pour rongeur : plus de « Excellent » quand on ne sait pas de quel bois il s'agit
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 5 h 03 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts ne répond pas cette séance. Open Products Facts répond : 116 produits pour animaux relus avec des profils de chat, chien, lapin, rongeur et cobaye.
- **Défaut de fiabilité** : litières « copeaux de bois » pour rongeurs (Pouce 3596710543182, Carrefour 3608143808537) notées 100/100 « Excellent », et l'analyse pour un rongeur disait « Rien de gênant trouvé ». Or l'étiquette ne dit pas de quel bois il s'agit, et les bois résineux (pin, sapin, cèdre) sont déconseillés par précaution pour les rongeurs (O'Connell et al., 2026). On affirmait une chose qu'on ne pouvait pas vérifier.
- Les litières de hêtre, peuplier, tremble ou épicéa restaient « En cours d'analyse » : ces bois n'étaient pas reconnus comme matière.
- Auchan 3596710547340 : « 88% bois résineuxPouvoir absorbant… » (texte collé). Le bois résineux n'était pas vu, donc rien n'était dit pour un rongeur.
- Litière faite pour l'espèce de l'animal (copeaux de pin pour un rongeur, litière qui forme des blocs pour un lapin) : la note baissait, mais l'analyse pour l'animal disait « rien à signaler ».
### Fait (méthode 2.19-provisoire)
- Litière en bois pour un rongeur ou un lapin, sans essence indiquée (« bois », « copeaux de bois », « sciure ») : 74/100 au plus (jamais « Excellent »), point de vigilance « Bois non précisé » avec la source, ligne « La matière, à vérifier » dans l'analyse pour l'animal. Le calcul de la fiche dit pourquoi la note est limitée.
- Épicéa, mélèze, douglas : bois résineux sur lesquels nous n'avons pas de source. Même limite, avec « Nous n'avons pas trouvé de source sur ce bois pour les rongeurs ». Je n'ai pas pu relire l'article d'O'Connell cette séance (page refusée par l'outil de lecture) : je ne lui fais donc rien dire de plus qu'avant.
- Hêtre, peuplier, tremble, bouleau, chêne, épicéa (et leurs noms anglais) reconnus comme matière.
- « résineux » et « conifère » trouvés même collés à un autre mot.
- Les contre-indications d'une litière sont aussi dites dans l'analyse pour l'animal quand la litière est faite pour son espèce.
- Page Méthode : nouvelle règle dans « Litières » (« Notre choix », 74 sur 100 au plus) et entrée 2.19 dans l'historique.
- Toutes les valeurs dans `rules.js` (`boisGenerique`, `boisNommes`, `boisNonEtudies`, `plafondEssence`, `softwoodStems`, textes).
### Vérifié
- Open Products Facts, 116 produits × 5 profils : 13 résultats changent, tous des litières en bois (2 notes de 100 à 74, verdicts « Rien de gênant » devenus « à vérifier » pour les rongeurs et le lapin). Litières pour chat : rien ne change.
- Catalogue GREENPATTES relu cette séance (458 produits, 455 avec composition) × 6 profils : aucune note ni aucun verdict ne change.
- 416 tests (7 nouveaux, `test/litiere-essence-bois.test.js`, avec les fiches réelles Carrefour et Auchan, 6 échouent sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Carrefour 3608143808537 capturée en 390 et 1280 px avec le profil d'un rongeur, données réelles : encadré, point de vigilance et calcul cohérents, lisibles, pas de débordement, aucune erreur. Page Méthode en 390 px : la nouvelle règle est lisible. Pas de relecture indépendante (changement limité aux litières).
### Décision
- Même logique que pour un ingrédient inconnu (méthode 2.16) : quand on ne sait pas, on ne dit pas « Excellent ». Aucun point n'est retiré, faute de source sur le bois inconnu. Seul le plafond s'applique.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau. Question ouverte : la limite à 74 pour une litière en bois sans essence indiquée, pour les rongeurs et le lapin, te convient-elle ?

## 24 décembre 2026, 10 h 10 (séance programmée de 9 h 47) — Graines des mélanges pour oiseaux reconnues, espèce lue dans les mots composés
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 7 h 18 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts ne répond pas cette séance. Open Products Facts répond : ses 116 produits pour animaux relus cette fois avec des profils d'oiseau, poisson, cheval, furet, reptile et chinchilla (les autres espèces l'ont été à 6 h 47).
- **Défaut de lecture** : la fiche réelle Gartenkrone « Streufutter » (4046806081955, graines pour oiseaux) disait « Une partie des ingrédients n'a pas pu être lue ». Les graines des mélanges pour oiseaux n'étaient pas reconnues : alpiste, niger, chènevis, carthame, milo, dari, paddy, et leurs noms anglais et allemands (Hirse, Kanariensaat, Sonnenblumenkerne, Erdnüsse…). Un mélange pour canaris (« alpiste, navette, millet, niger, chènevis, lin ») restait donc « En cours d'analyse ».
- **Erreur** : la « navette » (graine de la famille du colza) était affichée comme un légume (lue comme « navet »).
- « Kattenhalsband » (collier pour chat, en néerlandais, 5400585130409) : « L'étiquette ne dit pas pour quel animal il est fait ».
### Fait
- **Méthode 2.20-provisoire** : graines reconnues en français, anglais et allemand, rangées comme dans le catalogue européen des matières premières (règlement (UE) 2017/1017, relu cette séance : 1.3.1 millet, 1.8.1 sorgho [milo], 5.8.1 graines d'alpiste). Niger, carthame, chènevis et navette avec les autres graines riches en huile, milo, dari et paddy avec les céréales, une entrée « Graine d'alpiste » (« La petite graine d'une herbe, l'alpiste »). « Aspergillus niger » n'est pas pris pour la graine. Huiles de carthame et de chanvre en anglais et en allemand reconnues comme huiles.
- **Méthode 2.21-provisoire** : mots composés allemands et néerlandais qui commencent par l'espèce (« Katzen… », « Katten… », « Hunde… », « Honden… ») comptent comme son nom, sauf faux amis (« hundert », « Hunderasse », « Katzenzungen », « Katzenauge »). Réglages `prefixesEspece` et `prefixesEspeceSauf` dans `rules.js`.
- La date de la méthode affichée sur la page Méthode était restée au 23/12 après la 2.19 : corrigée.
### Vérifié
- Open Products Facts, 116 produits × 8 profils, avant et après : seules 2 fiches changent (Streufutter, dont « ce qu'il doit éviter » est maintenant vérifié pour un oiseau, et Kattenhalsband, reconnu pour chat). Aucune note ne change.
- **Non mesuré** : l'effet sur Open Pet Food Facts, injoignable. Attendu : des mélanges pour oiseaux jusque-là « En cours d'analyse » reçoivent une note (avec les mêmes règles, souvent 74 au plus quand la fiche ne dit rien des substances ajoutées). À compter à la prochaine séance où la base répond.
- 423 tests (7 nouveaux : `test/graines-oiseaux.test.js` et `test/especes-mots-composes.test.js`, qui échouent sans les corrections), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Captures 390 et 1280 px regardées, avec un profil d'oiseau : mélange pour canaris (fiche d'exemple simulée, 74/100), Streufutter (données réelles) et Kattenhalsband avec un profil de chien (données réelles). Lisibles, pas de débordement, aucune erreur. Page Méthode en 390 px : version 2.21 du 24/12. Pas de relecture indépendante (changements limités à la lecture des ingrédients et de l'espèce).
### Décision
- La perilla n'est pas ajoutée : je n'ai pas pu vérifier sa place dans le catalogue européen.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 13 h 20 (séance programmée de 12 h 47) — Catalogue GREENPATTES relu : fleurs de Bach « aspen » et « beech » de nouveau reconnues, « ferment de radis » expliqué
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 10 h 06 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts ne répond toujours pas : l'effet de la 2.20 (graines pour oiseaux) n'est pas encore mesuré. Le catalogue de greenpattes.com a été relu en entier cette séance (458 produits, 455 avec composition, lecture seule, une page à la fois).
- **Régression de la 2.19** : la traduction des bois de litière (« aspen » → « tremble », « beech » → « hêtre ») s'appliquait aussi aux fleurs de Bach. Sur 2 fiches Velbecia, la première fleur s'affichait « Extraits d'essences florales : ASPEN » au lieu de « Tremble (aspen) ».
- Dentifrice Phyto'Dent (gp11201) : « Ferment de radis (Leuconostoc/Radish root ferment filtrate) » affiché « Nous ne connaissons pas encore cet ingrédient », note limitée à 74.
- Jouets : « fibre de coco » et « cataire séchée » rangées dans « Aussi indiqué, que nous ne savons pas encore expliquer ».
### Fait
- Nom anglais de la fleur lu sur le texte de l'étiquette, avant les traductions des litières (`composition.js`). Une litière en « aspen » reste lue comme du tremble.
- **Méthode 2.22-provisoire** : entrée « Ferment de radis » dans le glossaire des soins. Ce que c'est (racine de radis fermentée par des bactéries, puis filtrée) et sa fonction d'agent antimicrobien, d'après la fiche CosmileEurope relue cette séance (nouvelle source `cosmileRadis`). La fonction « antiséborrhéique » de la même fiche n'est pas reprise (ce serait une allégation). Le Phyto'Dent passe de 74 à 100/100 avec les règles existantes : c'était son seul ingrédient inconnu. Historique de la page Méthode complété.
- « Fibre de coco », « cataire » et « nepeta » reconnues comme fibres de plantes (`matieres.js`).
- « URGENCE » (mélange tout prêt de fleurs de Bach) reste inconnu, comme décidé le 21/12 : on ne sait pas quelles fleurs il contient.
### Vérifié
- Catalogue entier × 6 profils (chien, chat allergique au poulet, cheval, rongeur, oiseau, sans profil), avant et après : changent seulement 8 fiches Velbecia (noms des fleurs), le Phyto'Dent (74 → 100) et 4 jouets (matières). Aucun autre verdict ni aucune autre note.
- 429 tests (`test/catalogue-2412.test.js`, 6 tests, dont 4 échouent sans la correction). Le test de la 2.17 utilisait le ferment de radis comme exemple d'inconnu : il utilise maintenant un nom inventé. Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Captures 390 et 1280 px regardées : Velbecia gp11326, souris en coton et coco gp11304, Phyto'Dent gp11201. Lisibles, pas de débordement, aucune erreur. Pas de relecture indépendante (petits changements de lecture).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Mesurer l'effet de la 2.20 sur Open Pet Food Facts dès que la base répond. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 16 h 00 (séance programmée de 15 h 47) — Mélanges pour oiseaux relus : additif refusé jamais « Rien de gênant », nouveaux noms reconnus
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 13 h 17 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts répond de nouveau : 113 fiches réelles d'oiseaux (catégorie « bird-food » et recherches « oiseaux », « canaris », « perruche », « mésanges »…) relues avec un profil d'oiseau.
- **Mesure de la 2.20 demandée par la séance de 9 h 47** : 4 fiches changent (Simpl Mix canaris, tourterelles, oiseaux de la nature, Kiki Goldenmousse) : « ce qu'il doit éviter » passe de « une partie n'a pas pu être lue » à vérifié. Aucune n'a de note : ces fiches n'ont pas leurs constituants analytiques (protéines, graisses).
- **Défaut d'exactitude** : boules de graisse Belcanto (3427120291304), « …minéraux, E324, E310, E282 ». E324 est l'éthoxyquine, refusée dans l'UE. Sans note, l'en-tête disait « Score plafonné à 24/100 » alors qu'il n'y a pas de score, et l'analyse pour l'animal ne parlait pas de l'additif. Une fois E282 reconnu, elle aurait même affiché « Rien de gênant trouvé pour Kiwi ».
- Non reconnus : « cacahouètes » (autre orthographe), « huile végétal », « Pinda's, zonnebloempitten » (néerlandais), « miglio, panico » (italien), « E282 » (propionate de calcium).
### Fait
- **Méthode 2.23-provisoire** : additif refusé dans l'UE sur une fiche sans note : alerte sans « Score plafonné » (texte `bannedSansNote` dans `rules.js`), et nouvelle ligne rouge « Un additif refusé en Europe » dans l'analyse pour l'animal, pour toutes les espèces. Verdict « Attention pour Kiwi ». Fiche notée : rien ne change, le plafond reste.
- Acide propionique et propionates (E280 à E283) reconnus comme conservateurs (« Évite les moisissures »), source : avis de l'EFSA « propionic acid, sodium propionate, calcium propionate and ammonium propionate for all animal species », relu cette séance (nouvelle source `efsaPropionates`).
- Cacahouète, huile végétal, pinda, zonnebloem, gierst, girasole, miglio, panico reconnus. « Cacahouète » compte comme « cacahuète » dans la règle des mélanges de graines (lapin, perroquets).
- **Méthode 2.24-provisoire** : dans l'échantillon des fiches les plus scannées en France, « sous produits d origine végétale », « dérivés d'origine végétales », « taurin », « Calciumcarbonat », « gist » (levure), « smaakstoffen » (arômes) reconnus.
- « noix » seule reste inconnue, exprès : on ne sait pas de quelle noix il s'agit (la macadamia est dans la liste du chien).
### Vérifié
- 113 fiches d'oiseaux avant et après : seules 3 fiches changent (Fidelio, Pinda & zonnebloem, Belcanto). 306 fiches les plus scannées en France (Open Pet Food Facts) × chat et chien allergiques au poulet : aucune note ni aucun verdict ne change.
- 434 tests (5 nouveaux, `test/oiseaux-2412-soir.test.js`, qui échouent sans les corrections), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Belcanto et Fidelio capturées en 390 et 1280 px avec un profil d'oiseau (données réelles servies à l'appli) : encadré rouge lisible, source affichée, pas de débordement, aucune erreur. Page Méthode : version 2.24 du 24/12. Pas de relecture indépendante (changements limités).
- Catalogue GREENPATTES (site déployé injoignable d'ici) : l'audit du déploiement de 16 h donne les mêmes totaux qu'avant (13 produits notés sur 458, mêmes niveaux). Déploiements des 3 envois réussis.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 19 h 40 (séance programmée de 18 h 47) — Mélange de type muesli : plus reconnu à tort sur des granulés, texte juste pour le cobaye
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 16 h 03 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts répond : 340 fiches réelles relues (catégories et recherches « lapin », « cobaye », « hamster », « rongeur », « chinchilla », « cheval », « poisson », « tortue », « furet »…), 641 analyses avec des profils de lapin, rongeur, cobaye, chinchilla, cheval, poisson, reptile et furet.
- **Défaut de fiabilité** : Science Selective « Balanced Guinea Pig Food » (0730582000524), des granulés, était traité comme un « mélange de type muesli » (38/100) parce que la liste contient « flocons de petits pois ». « Tourteau d'extraction de tournesol », « huile de tournesol » ou « farine de graines de tournesol » suffisaient aussi.
- **Erreur de texte** : pour un cobaye, la ligne disait « le lapin trie et laisse une partie des ingrédients ».
- **Source inadaptée** : le cobaye et le chinchilla étaient pénalisés avec une étude faite sur le lapin (Prebble et Meredith, 2014).
### Sources lues cette séance
- Keeble E., « Clinical review – Guinea pig nutrition – what do we know? », In Practice 45 (2023) 200-210 : le muesli est déconseillé par les vétérinaires pour le cobaye. Le tri est mesuré chez le lapin, l'autrice demande des études chez le cobaye.
- Association vétérinaire australienne, « Feeding rabbits and guinea pigs », et PDSA, « Your guinea pigs' diet » : muesli déconseillé, sans étude propre au cobaye.
- Aucune de ces sources ne parle du chinchilla.
### Fait (méthode 2.25-provisoire)
- Les flocons de légumes seuls (« flocons de pois ») ne comptent plus. Comptent : mélange de graines ou de céréales, graines de tournesol, arachide, maïs soufflé, muesli, céréales floconnées (avoine, maïs, blé, orge, épeautre).
- Tournesol transformé (huile, tourteau, farine, lécithine, protéines) retiré avant la recherche, pour le lapin, le cobaye et la règle des perroquets (`ignorer` dans `rules.js`, lu par `engine.js`).
- Nouvel indice : un ingrédient « Granulés (…) » ou « Extrudés (…) » à côté d'autres composants, c'est un mélange (`composants`). Le « Simpl Mix lapins nains » de Carrefour, reconnu jusque-là par hasard grâce au tourteau de tournesol, reste donc reconnu.
- Cobaye : règle séparée, avec son texte (« des vétérinaires le déconseillent pour le cobaye, qui peut trier… Ce tri a été mesuré chez le lapin, pas encore chez le cobaye. ») et la source Keeble (2023). Même pénalité.
- Chinchilla : règle retirée, faute de source.
- Page Méthode : les deux règles et l'entrée 2.25 de l'historique s'affichent d'elles-mêmes.
### Vérifié
- 641 analyses avant et après : seule la fiche Science Selective change (38 → 53, toujours pénalisée parce que la vitamine C n'est pas déclarée). Catalogue GREENPATTES non relu : greenpattes.com est refusé par le réseau de cette séance.
- 439 tests (5 nouveaux, `test/muesli-herbivores.test.js`, dont 4 échouent sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Captures 390 et 1280 px regardées avec un profil de cobaye, données réelles : Science Selective (plus de ligne muesli, rien de coupé) et Carrefour « Rongeurs herbivores » (inchangée). Page Méthode en 390 px : la règle du cobaye est lisible avec sa source. Pas de relecture indépendante (changement limité à une règle).
### Décision
- Le cobaye garde la pénalité : trois avis vétérinaires publiés vont dans le même sens. Le texte dit honnêtement que le tri n'a été mesuré que chez le lapin.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 24 décembre 2026, 22 h 30 (séance programmée de 21 h 47) — Âge annoncé sur l'étiquette : plus de fausse alerte pour « adultes et chiots »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 18 h 58 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Écrans principaux recapturés en 390 et 1280 px (accueil, scanner, recherche, classements, compte, Premium, rappels, aide, favoris) : rien de cassé.
- Open Pet Food Facts répond : 1 002 fiches réelles relues (recherches « chiot », « puppy », « chaton », « kitten », « junior », « senior », « mature », « ageing », « cachorro », « cucciolo », « babycat »…) avec 6 profils : chiot de 3 mois, chien de 4 ans, chien de 10 ans, chaton de 4 mois, chat de 4 ans, chat de 12 ans.
- **Fausse alerte en rouge** : un produit « pour adultes et chiots » (« sensitive adult dog puppy », « For Adult Cats & Kittens », « Adult/Junior Regal'Stick » d'Auchan) affichait « Attention pour Rex : formulé pour les jeunes animaux en croissance » pour un chien adulte. Le mot « chiot » suffisait, même quand l'étiquette dit aussi « adulte ».
- « Mother & Babycat » (Royal Canin, pour la mère et ses chatons) : rangé « pour adultes » par une catégorie mal remplie de la base, avec une alerte rouge pour un chaton de 4 mois.
- **Mauvaise espèce** : « Royal Canin » écrit dans le nom du produit (« Royal Canin Mother & Babycat », « Royal canin kitten ») faisait lire « canin », donc chien. Un chat voyait « Ce produit est destiné au chien ».
- Non reconnus : « ageing » (gamme senior de Royal Canin), et les mots des jeunes en allemand, italien, espagnol et portugais (« Welpen », « cucciolo », « cachorro », « filhote »).
### Fait (méthode 2.26-provisoire)
- Nouveau stade « jeunes et adultes » quand le nom annonce les deux, ou pour « Mother & Babycat » : aucune alerte d'âge, ligne « Son âge : Prévu pour les jeunes et les adultes ». Lu sur le nom et la dénomination seulement (les catégories de la base sont souvent mal remplies). Accepté dans les filtres « Chiot » et « Adulte » des classements.
- La compatibilité avec le profil lit maintenant le stade avec la même fonction que la fiche, les classements et les alternatives (`stadeDeVie`) : plus deux lectures différentes.
- « ageing », « aging », « vieillissant » = senior. « puppies », « Welpe(n) », « Kätzchen », « cucciolo », « gattino », « filhote », « babycat », « babydog » = jeune. « adulto », « adulti » = adulte.
- « cachorro » veut dire chiot en espagnol mais simplement chien au Brésil : il ne compte comme « jeune » que si l'étiquette ne dit pas « adulte » ou « senior » (réglage `ambigus`).
- « Royal Canin » retiré du nom avant de chercher l'espèce (`marquesDansLeNom`). « babycat », « gattino » ajoutés aux mots du chat, « babydog », « Welpen » à ceux du chien.
- Toutes les valeurs dans `rules.js`. Entrée 2.26 dans l'historique de la page Méthode. Aucune règle de note ne change.
### Vérifié
- 1 002 fiches × 7 profils, avant et après : 48 produits changent. 27 fausses alertes d'âge retirées, 100 alertes justes ajoutées (gammes « ageing » pour un jeune animal, « cachorro », « filhote » pour un adulte…). 9 produits pour chat ne sont plus présentés comme pour chien. Un pâté italien « umido per gattino » est maintenant reconnu pour chat et noté (74/100, mêmes règles).
- **Perte assumée** : 2 fiches Royal Canin pour chien (« Sênior Mini Indoor », « Médium Aceing 10+ ») étaient reconnues pour chien grâce au mot « Canin » de la marque. Leur espèce est maintenant « inconnue » : l'appli dit qu'elle ne sait pas, au lieu d'avoir raison par hasard.
- 306 fiches les plus scannées en France × 7 profils : une seule change (Biscrok, « alimento complementare per cani adulti » : alerte d'âge juste pour un chiot de 3 mois). Aucune note ne change.
- 446 tests (7 nouveaux, `test/stades-de-vie.test.js`, 6 échouent sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches réelles capturées en 390 et 1280 px : « sensitive adult dog puppy » avec un chien de 4 ans (plus d'alerte, « Vérifié, rien à signaler : son espèce, son âge ») et « Royal Canin Mother & Babycat » avec un chaton de 4 mois (icône chat, plus de « destiné au chien »). Lisibles, pas de débordement, aucune erreur. Page Méthode : version 2.26 du 24/12. Pas de relecture indépendante (changement limité à la lecture de l'âge et de l'espèce).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 1 h 10 (séance programmée de 0 h 47) — Friandises : « sucrose » compté comme sucre, étiquettes anglaises, additifs cités par un nom commercial
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 21 h 59 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts répond : 1 133 fiches réelles de friandises relues (catégories friandises chien et chat, recherches « snack », « treats », « sticks », « dental », « dentastix », « dreamies », « leckerli »…) avec un chien de 4 ans, un chat allergique au poulet et un chiot de 3 mois.
- **Sucre ajouté non vu** : « sucrose » (Schmackos, 9310022129001 et 8 autres fiches) n'était pas compté comme sucre ajouté. « saccharose » l'était.
- **Noms vagues comptés comme précis** : « Meat & meat by-products », « Meat by-product & Meat », « vegetable protein », « plant protein », « cereal protein » donnaient « Tous les ingrédients sont appelés par leur nom ».
- Une trentaine de noms d'étiquettes anglaises non reconnus : riboflavin, folic acid, ferrous sulfate, potassium iodide, guar gum, xanthan gum, maltodextrin, phosphoric acid, sorbic acid, colours, canola oil, bacon, vinegar, palatants, humectant… Aussi « facteurs d'appétence », « vinaigre », « Milch und Molkereierzeugnisse », « lievito », « avena ».
- **Défaut de fiabilité** (vu en corrigeant le reste) : « Additifs technologiques : Aubygel TPF 43, Protain Na 107 » (Friandises Digestion pour Chat, 3770024115017). Ces noms commerciaux étaient ignorés en silence. Une fois les autres ingrédients reconnus, la fiche passait à 100/100 et « Rien de gênant » pour un chat, alors qu'on ne sait pas ce que sont ces deux substances.
### Fait (méthode 2.27-provisoire)
- « sucrose » ajouté aux sucres ajoutés (note), aux mots du surpoids et du diabète (analyse pour l'animal), affiché « saccharose ». « saccharose » ajouté aussi à ces deux listes, où il manquait.
- Nouvelle catégorie floue « Protéines de plantes » (vegetable, plant, cereal protein). « Meat & meat by-products » rangé avec « Viandes et sous-produits animaux ».
- Noms anglais, italiens, espagnols et allemands ajoutés au glossaire et aux additifs existants (mêmes textes, mêmes sources). Nouvelles entrées : « Maltodextrine », « Vinaigre », « Acide phosphorique (E338) » (règlement 1831/2003), « Humectant » (simple définition : « Garde l'aliment moelleux », sans source ni phrase sur la loi).
- **Nom commercial d'additif** : reconnu par sa forme (un mot, un sigle court, un numéro), hors constituants analytiques (réglages `nomCommercialAdditif` et `nomCommercialSauf` dans `rules.js`). Il est affiché dans « Ce qui a été ajouté à la recette » avec « L'étiquette donne un nom commercial. Nous ne savons pas ce que c'est… ». Il compte comme un ingrédient inconnu : note limitée à 74, jamais « Rien de gênant », point de vigilance « Substances ajoutées que nous ne connaissons pas ».
- Entrée 2.27 dans l'historique de la page Méthode.
### Vérifié
- 1 133 friandises × 3 profils, avant et après : 26 produits changent, tous expliqués. Exemples : Schmackos au bœuf de « En cours d'analyse » à 64/100 (sucre et étiquette floue maintenant comptés), Schmackos BBQ 74 → 65, Pretty Wild (thon, poulet) 74 → 90, Dentastix 74 → 76, Friandises Digestion pour Chat 74 → 74 (au lieu de 100 sans la correction des noms commerciaux), Baldo (biscuit au chocolat pour humains rangé en friandise) noté 10 avec l'alerte chocolat.
- 305 fiches les plus scannées en France × 3 profils : une seule change (Pedigree, liste maintenant entièrement reconnue, aucune note). 18 soins d'Open Pet Food Facts et d'Open Products Facts : rien ne change.
- **Non mesuré** : le catalogue GREENPATTES (greenpattes.com et le site déployé sont refusés par le réseau de cette séance). L'audit du déploiement donnera les totaux.
- Recherche faite sur les noms inconnus dans les additifs : une règle plus large (tout nom non reconnu) aurait pris des consignes d'emballage et du texte mal lu pour des substances. Seule la forme « nom commercial » est retenue (2 fiches sur 1 438).
- 452 tests (6 nouveaux, `test/friandises-etiquettes-anglaises.test.js`, qui échouent sans la correction), build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches réelles capturées en 390 et 1280 px : Friandises Digestion pour Chat avec un chat (encadré, point de vigilance et liste des additifs ouverte) et Schmackos au bœuf avec un chien. Lisibles, pas de débordement, aucune erreur. Pas de relecture indépendante (changements limités à la lecture des étiquettes).
### Décision
- Je n'ai pas pu relire la définition des humectants dans le règlement (CE) n° 1333/2008 (page refusée par l'outil de lecture) : je ne la cite pas, l'appli dit seulement à quoi sert un humectant.
- Étiquettes norvégiennes, croates et tchèques (quelques fiches) laissées de côté : rares en France.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 4 h 00 (séance programmée de 3 h 47) — Allergies : mots composés allemands et étiquettes du nord de l'Europe
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 2 h 40 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Open Pet Food Facts répond : 364 fiches réelles d'aliments pour chien et chat (les plus scannées, toutes langues) relues avec 10 profils, un par allergie proposée (poulet, bœuf, porc, agneau, poisson, œuf, lait, blé, maïs, soja).
- **Fausse assurance** : « Hühnerfleisch 60 %, Rinderhaut… » (4008239586032) donnait pour un chien allergique au bœuf « Pas trouvé dans la liste des ingrédients : du bœuf », en vert. « Rinderhaut » est de la peau de bœuf. De même « Frischhuhn » (poulet frais) donnait « Pas trouvé : du poulet ».
- Mots composés allemands jamais lus pour les allergies : « Lachsöl », « Fischöl », « Sojaöl », « Volleipulver », « Schweineleber », « Geflügelprotein » (origine non précisée).
- Noms des allergènes absents en norvégien, suédois, polonais, tchèque et croate (« kylling », « okse », « tunfisk », « wołowina », « janjetina »…), et « granturco » (maïs en italien), « soybean ». L'analyse pour l'animal disait déjà qu'elle ne reconnaissait pas ces mots, mais l'alerte manquait.
### Fait (méthode 2.28-provisoire)
- Chaque allergène a des débuts et des fins de mots composés (`debuts`, `fins` dans `rules.js`), lus seulement dans la liste des ingrédients. Faux amis écartés (`composesSauf`) : « Milchsäure » (acide lactique), « Perlhuhn » (pintade), « Truthuhn » (dinde), « Kokosmilch », « Buchweizen » (sarrasin), « butternut », « maison ». Un mot qui finit par « frei », « vrij » ou « fri » (« weizenfrei » : sans blé) ne compte jamais (`allergenComposesSansFin`).
- Origine non précisée en un seul mot (« Geflügelprotein », « Fleischprotein », « Tierfett ») : ligne « à vérifier », avec le mot tel qu'il est écrit sur l'étiquette (`allergenVagueDebuts`). « Fleisch und tierische Nebenerzeugnisse » ne fait pas soupçonner du poisson, comme « viandes et sous-produits animaux ».
- Noms des allergènes ajoutés dans 6 langues. « butter » n'est lu que dans la liste (le nom « Peamutt Butter », beurre de cacahuète, ne fait plus croire à du lait). « jaja » (croate) laissé de côté : une étiquette disait « sans… œufs » dans cette langue, et l'appli ne sait pas lire la négation en croate.
- Entrée 2.28 dans l'historique de la page Méthode. Aucune règle de note ne change.
### Vérifié
- 364 fiches × 10 allergies, avant et après : 49 lignes changent, relues une par une. Toutes justes : 37 alertes ajoutées (allergène bien présent), 12 « à vérifier » ajoutés (origine non précisée). Aucune note ne change. Aucune fiche en français ne change.
- 458 tests (6 nouveaux, `test/allergies-mots-composes.test.js`, dont 3 échouent sans la correction, les 3 autres protègent des faux amis). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches réelles capturées en 390 et 1280 px avec un chien allergique : Rinderhaut (« Contient du bœuf »), Frischhuhn (« Contient du poulet »), Royal Canin en allemand (« Geflügelprotein » à vérifier). Lisibles, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des allergies).
- **Non mesuré** : le catalogue GREENPATTES (site déployé et greenpattes.com refusés par le réseau de cette séance). Ses fiches sont en français : aucun changement attendu.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 4 h 25 (même séance) — Raisin et oignon lus dans d'autres langues
### Constat
- Export complet d'Open Pet Food Facts lu cette séance (16 539 fiches, 2 918 avec une liste d'ingrédients). Recherche des substances signalées pour le chien et le chat (ail, oignon, cacao, raisin, xylitol, macadamia) dans toutes les langues, comparée à ce que l'appli détecte.
- **Alerte manquante** : « Wuffis Fruchtgummi Hunde » (2200270955156), bonbons pour chien, contient « Weintraube » (raisin en allemand). Aucune alerte. « Natuli' Green Dogs » (7039010574549) contient « tørket løk » (oignon séché en norvégien). Aucune alerte.
- Le reste est bien détecté : ail, oignon, cacao, xylitol et macadamia ne manquent sur aucune autre fiche.
### Fait (méthode 2.29-provisoire)
- Raisin : « weintraube(n) », « rosine(n) », « sultaninen », « uvetta », « pasas », « rozijnen », « druiven ». « Traubenzucker » (glucose) et « Traubenkern » (pépins) ne comptent pas, car ce sont d'autres mots. « uva » seul n'est pas ajouté (« uva ursi » est une autre plante).
- Oignon et ail : « løk », « lök », « løg », « hvitløk », « vitlök », « hvidløg ». Mêmes sources (Eubig et al. 2005, Salgado et al. 2011), mêmes plafonds.
### Décision
- La ciboulette (« chives », « erba cipollina », 2 fiches) n'est **pas** ajoutée : je n'ai pas pu relire les sources (pages refusées par l'outil de lecture cette séance), je ne peux donc pas vérifier qu'elles la citent. À revoir quand la lecture marche.
### Vérifié
- 2 918 fiches × chien et chat, avant et après : seules les 2 fiches ci-dessus changent (alerte ajoutée, toutes deux sans note faute de constituants analytiques).
- 461 tests (3 nouveaux, `test/toxiques-langues-nord.test.js`, dont 2 échouent sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiche Wuffis capturée en 390 et 1280 px (données réelles) : « Contient du raisin… Eubig et al. (2005) » en rouge avec la source, pas de débordement, aucune erreur. Page Méthode capturée en 390 et 1280 px : lisible.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 7 h 55 (séance programmée de 6 h 47) — Huiles essentielles écrites en latin (liste INCI des soins)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 5 h 04 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Les soins listent souvent leurs ingrédients avec les noms latins de la liste INCI. Formes relevées sur de vraies fiches d'Open Products Facts : « Eucalyptus Globulus (Blue Gum) Leaf Oil », « Eucalyptus Globulus Leaf/Twig Oil », « Citrus Aurantium Peel Oil », « Melaleuca Alternifolia Oil ».
- **Défaut de fiabilité** : un shampoing pour chat avec « Eucalyptus Globulus Leaf Oil » obtenait 100/100, sans alerte. L'huile était rangée parmi les « huiles, beurres ou cires » (huile grasse). Le nom français « huile essentielle d'eucalyptus », lui, donnait bien l'alerte du PDSA et la limite à 49. Même chose pour le citron, l'orange, la mandarine, le pamplemousse, la bergamote, la cannelle, le girofle, l'ylang-ylang, la gaulthérie, le pin et le bouleau écrits en latin.
- « Huile essentielle » en allemand, italien, espagnol, néerlandais et portugais (« ätherisches Öl », « olio essenziale »…) n'était pas lu.
- Deux défauts de texte vus en vérifiant : « Contient de l'huile essentielle d'eucalyptus, huile essentielle de citron, signalée… » (phrase bancale), et « Contient aussi une autre huile essentielle » ou une carte « Autres huiles essentielles » alors que toutes les huiles étaient déjà nommées. Ces deux défauts existaient déjà avec les noms français.
### Fait (méthode 2.30-provisoire)
- `rules.js` : liste `HE_PLANTES` (nom latin, nom anglais, nom français). Seulement le nom suivi de « oil » (avec ou sans partie : leaf, peel, bark, flower…). L'extrait et l'huile de graine ne comptent pas (« Citrus Paradisi Seed Oil » est une huile grasse).
- Plantes de la liste du PDSA déjà reprise en français : même alerte pour le chat et même limite à 49/100. Lavandin, citronnelle, romarin, géranium et cèdre : reconnus comme huiles essentielles (point de vigilance et ligne « à vérifier » pour le chat), sans alerte propre, car ils ne sont pas dans cette liste.
- Affichage en français (« huile essentielle d'eucalyptus »). Le plus long nom est lu d'abord (« Mandarin Orange Peel Oil » = mandarine). Cette longue liste n'est parcourue que si le texte contient « oil » : temps d'analyse inchangé (3,6 ms par fiche, mesuré).
- Plusieurs huiles : « Contient des huiles essentielles d'eucalyptus et de citron, signalées comme toxiques pour le chat… ». « Une autre huile essentielle » et la carte « Autres huiles essentielles » n'apparaissent plus que s'il reste une huile non nommée.
- Entrée 2.30 dans l'historique de la page Méthode.
### Vérifié
- 1 280 fiches réelles (1 000 d'Open Pet Food Facts avec ingrédients, 280 d'Open Products Facts), chien et chat, avant et après : aucune ne change. Les fiches d'Open Products Facts avec ces noms latins sont des produits pour humains, que l'appli ne note pas. Les bases ouvertes contiennent très peu de soins pour animaux : le gain portera surtout sur le catalogue GREENPATTES et les ajouts des utilisateurs.
- 469 tests (8 nouveaux, `test/huiles-essentielles-inci.test.js`, dont 3 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche de test (shampoing pour chat avec eucalyptus et citron en latin, chat « Mimi ») capturée en 390 et 1280 px : 49/100, phrase au pluriel, une seule carte de vigilance, ingrédients rangés « Huile essentielle ». Pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des huiles essentielles).
- **Non mesuré** : le catalogue GREENPATTES (site déployé et greenpattes.com refusés par le réseau de cette séance).
### Décision
- La ciboulette reste en attente : la lecture des sources (Salgado et al. 2011) est encore refusée cette séance.
- Les noms étrangers d'une huile précise (« olio essenziale di eucalipto ») donnent la ligne générale « La plupart sont toxiques pour le chat », pas l'alerte du PDSA : je n'ai pas ajouté ces traductions sans pouvoir relire la liste du PDSA.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 10 h 25 (séance programmée de 9 h 47) — Fiche sans liste d'ingrédients : phrase décollée des onglets
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 7 h 18 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Fiches réelles les plus scannées en France recapturées en 390 et 1280 px (Pedigree Biscotti, Purina One chat stérilisé, Dentalife, Whiskas pâté, pistaches Alesto rangées par erreur dans la base) : rien de cassé, pas de débordement, aucune erreur.
- Sur les fiches « Pas de note » sans liste d'ingrédients, la phrase « La liste des ingrédients manque. » était collée aux onglets « Composition / Environnement ».
### Fait
- Espace de 16 px au-dessus de cette phrase (classe `compo-absente`). Aucune règle de note ni aucun texte ne change.
### Vérifié
- Whiskas pâté et Purina One capturés en 390 et 1280 px, onglets Composition et Environnement : espacement régulier, rien de coupé.
- 469 tests, build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
### Décision
- La ciboulette reste en attente : les sources (Salgado et al. 2011, ASPCA) sont encore refusées par l'outil de lecture cette séance.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 13 h 45 (séance programmée de 12 h 47) — Substances ajoutées citées seulement par leur famille : plus de « Rien à signaler »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 9 h 58 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Captures 390 et 1280 px de l'accueil, Classements, recherche, Premium, Mon compte, Ajouter un animal, Aide, Rappels, Favoris : rien de cassé.
- Relecture de 184 fiches réelles de lapins, rongeurs, oiseaux, chevaux et poissons (Open Pet Food Facts). **Défaut de fiabilité** : quand l'étiquette écrit seulement « Additifs : colorants, conservateurs », la fiche affichait en vert « Substances ajoutées : rien à signaler parmi celles qui sont nommées », alors qu'aucune n'est nommée, et le critère comptait 20 points sur 20. 6 produits concernés (friandises Vitakraft Kräcker, baguettes et biscuits pour rongeurs et oiseaux).
### Fait (méthode 2.31-provisoire)
- `engine.js` : si l'étiquette ne cite que des familles d'additifs (aucun code, aucun nom, aucun nom commercial), le critère « Les substances ajoutées » n'est plus compté, comme pour une fiche qui n'en parle pas. La note est alors limitée à 74/100 (règle déjà en place). Texte : « L'étiquette cite seulement des familles (conservateurs, colorants), sans dire lesquelles. C'est permis, mais on ne peut pas les évaluer : cela ne compte pas dans la note. Vous pouvez le demander au fabricant. » Source : règlement (CE) n° 767/2009.
- Onglet Composition : point de vigilance « Substances ajoutées non nommées · Seule leur famille est indiquée » (et non « La fiche n'en parle pas », qui serait faux).
- Textes ajustés pour rester justes dans les deux cas : « on ne sait pas quelles substances ont été ajoutées » (limite à 74), « la fiche ne dit pas quelles substances ont été ajoutées » (analyse pour l'animal), page Méthode (liste des limites et paragraphe « rien à signaler »). Entrée 2.31 dans l'historique.
### Vérifié
- Avant / après sur 500 fiches françaises (chien et chat) : aucune ne change. Sur les 184 fiches d'autres espèces : 6 produits changent (61 → 51, 59 → 49, 38 → 23 pour le Kräcker lapin, qui a une recette très floue, du miel et des céréales en premier). Aucun autre écart.
- 473 tests (4 nouveaux, `test/additifs-anonymes.test.js`, dont le premier échoue sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Kräcker lapin capturée en 390 et 1280 px, point de vigilance ouvert : texte complet, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à un critère).
### Décision
- La ciboulette reste en attente : la source (Salgado et al. 2011) est encore refusée par l'outil de lecture cette séance.
- Une note qui baisse parce qu'on en sait moins : c'est déjà la règle pour les fiches muettes depuis la méthode 2.0. Je l'applique de la même façon, plutôt que d'accorder 20 points à des additifs inconnus.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 16 h 50 (séance programmée de 15 h 47) — « Protéines végétales » sans nom de plante : un nom vague, comme en anglais
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 13 h 02 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relecture automatique des textes de 400 fiches réelles (les plus scannées en France) avec 4 profils (aucun, chien allergique, chaton, lapin) : aucun texte cassé (pas de « undefined », de gabarit non rempli, de point-virgule, de double espace).
- **Défaut de fiabilité** : « protéines végétales » ou « isolat de protéines végétales » (Royal Canin) ne disent pas de quelle plante elles viennent, mais comptaient comme un nom précis. La fiche pouvait afficher « Étiquette claire : tous les ingrédients sont appelés par leur nom ». En anglais, « vegetable protein » était déjà compté comme vague depuis la méthode 2.27.
- **Erreur de la séance précédente** : en passant à la version 2.31, l'entrée 2.30 (huiles essentielles) de l'historique de la page Méthode avait été renommée 2.31, et l'entrée 2.31 (substances citées par leur famille) n'avait pas été ajoutée, contrairement à ce que dit le journal de 13 h 45.
### Fait (méthode 2.32-provisoire)
- `ingredients.js` : « protéines végétales », « isolat / concentré / hydrolysat de protéines végétales », « protéines végétales hydrolysées », « protéines de céréales » rangés avec « vegetable protein » (« Protéines de plantes », nom vague). Une plante nommée (« protéines de pois », « isolat de protéines de soja », « protéines végétales de pois ») reste un nom précis. « Protéines végétales (pois) » compte en partie, comme les autres familles précisées entre parenthèses.
- Historique de la page Méthode réparé : 2.30 (huiles essentielles), 2.31 (substances citées par leur famille) et 2.32 (cette séance), chacune une fois. Un test le vérifie.
### Vérifié
- Avant / après sur 556 fiches réelles différentes (les plus scannées en France et 1 000 fiches en français avec ingrédients), sans profil, chien et chat : une seule note change, Royal Canin Sterilised (3182550737593), 95 → 93. Trois autres Royal Canin avec « isolat de protéines végétales » n'ont pas de note (constituants analytiques absents) : leur ligne s'affiche maintenant « Protéines de plantes ».
- 486 tests (13 nouveaux, `test/proteines-vegetales.test.js`, dont 9 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Royal Canin Sterilised (données réelles) et page Méthode capturées en 390 et 1280 px : « Étiquette plutôt claire, 10 sur 12 », rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à un nom d'ingrédient).
### Décisions
- « Protéines animales », « hydrolysat de protéines animales » et « graisse(s) animale(s) » ne disent pas non plus de quel animal elles viennent, mais je crois que ce sont des noms du catalogue européen des matières premières (règlement (UE) n° 68/2013). Je ne les change pas sans avoir relu ce catalogue. Elles restent signalées « à vérifier » pour les allergies, comme avant. À revoir quand la lecture des sources marche.
- Chocolat et raisin ne figurent pas dans la liste du chat (seulement chien, rongeurs, oiseaux, cheval). Sources (EFSA 2008, ASPCA) refusées par l'outil de lecture cette séance : je n'ajoute rien sans vérifier ce qu'elles disent du chat. Même chose pour la ciboulette.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 19 h 05 (séance programmée de 18 h 47) — Ingrédients écrits en allemand, italien et espagnol
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 16 h 03 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relecture de 470 fiches réelles d'Allemagne, d'Italie et d'Espagne (Open Pet Food Facts). Beaucoup d'ingrédients courants restaient « non reconnus » : « Kartoffeln », « Bierhefe », « Rübentrockenschnitzel », « Brühe », « Tierfett », « Leber », « lieviti », « fegato », « tonnetto », « semi di lino », « pulpa de remolacha », « zanahoria »… Quand c'est le premier ingrédient, la fiche n'a pas de note. Sinon, le verdict « Rien de gênant » est impossible et la fiche reste floue pour l'utilisateur.
- **Défauts de fiabilité trouvés au passage** : « olio di girasole » (huile de tournesol) était rangé « Poisson » à cause du mot « sole ». « Hefehydrolysat » et « idrolizzato di lievito » (levure) étaient rangés « Protéines hydrolysées » d'origine animale, ce qui pouvait fausser l'analyse pour un lapin ou un cobaye.
### Fait (méthode 2.33-provisoire)
- `ingredients.js` : environ 150 noms allemands, italiens et espagnols ajoutés aux catégories existantes (mêmes textes, mêmes sources). Mots composés allemands lus (« Putenherzen », « Hühnerleber », « Kartoffelstärke », « Maiskleberfutter »). Les familles légales (« Ortaggi », « Kräuter », « Bäckereierzeugnisse », « uova e prodotti a base di uova ») sont rangées comme familles, donc comptées comme noms vagues.
- « Konservierungsmittel », « conservanti » et « antiossidanti » lus comme familles de substances non nommées (règle 2.31).
- Les levures hydrolysées, les protéines de pois ou de pomme de terre hydrolysées ne comptent plus comme protéines animales.
- Entrée 2.33 dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 862 fiches réelles (France, Royaume-Uni, Allemagne, Italie, Espagne) : ingrédients non reconnus 1 139 → 778. Fiches françaises : seuls des mots étrangers présents dans leur liste changent, aucune note française ne bouge. 8 fiches étrangères passent de « Pas de note » à 74/100 (le premier ingrédient est maintenant reconnu, la note reste limitée car leurs étiquettes sont floues). Aucune autre note ne change.
- 556 tests à ce stade (70 nouveaux, `test/ingredients-de-it-es.test.js`, dont 67 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Kiebitzmarkt « Lamm & Kartoffel » (allemand) et Monge « Fresh anatra » (italien) capturées en 390 et 1280 px avec les données réelles : 74/100, rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité aux noms d'ingrédients).
### Décisions
- Ajout dans la même séance : « Épaississants », « gélifiants », « thickeners », « gelling agents », « Binder », « Geliermittel », « addensanti e gelificanti » sont lus comme une famille de substances non nommées (« Pour la texture · Épaississants ou gélifiants »), comme les conservateurs. Ce sont des groupes fonctionnels permis par la loi (règlement (CE) n° 1831/2003). Avant / après sur les 862 fiches : 11 fiches perdent un ingrédient « non reconnu », aucune note ne change (elles n'avaient pas de note, faute de constituants analytiques). 6 tests de plus (562 au total). Fiche Dine « Classic Collection » capturée en 390 et 1280 px : la substance s'affiche sous « Pour la texture » avec sa source, rien de coupé.
- Chocolat et raisin pour le chat, ciboulette : les sources (EFSA 2008, Salgado et al. 2011, ASPCA) sont encore refusées par l'outil de lecture cette séance. Rien n'est ajouté sans vérification.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 25 décembre 2026, 22 h 25 (séance programmée de 21 h 47) — Étiquettes en néerlandais, fiche courte qui ne défile plus
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 19 h 03 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Captures 390 et 1280 px de l'intro, de la création de compte, de la connexion, du mot de passe oublié, de l'accueil, du scanner, d'« Ajouter un animal », de Premium et des CGV : rien de cassé.
- **Défaut visuel** : une fiche courte (« Produit introuvable ») défilait de 64 px dans le vide sur téléphone, car sa hauteur minimale ne retirait pas la barre du bas.
- Relecture de 189 fiches réelles des Pays-Bas et de Belgique (Open Pet Food Facts). Plusieurs produits néerlandais font partie des plus scannés en France. Ingrédients courants « non reconnus » (« erwten », « aardappel », « biergist », « eipoeder », « tarwe », « wortelen », « eend »…). Des consignes de l'emballage (« koel en droog bewaren », « volledig diervoeder voor volwassen katten », « een kat van 4 kg heeft… ») et des constituants (« ruwe celstof », « vocht ») étaient pris pour des ingrédients.
- En français, « crustacés » seul et « beurre de cacahuètes » n'étaient pas reconnus.
### Fait (méthode 2.34-provisoire)
- `ecrans.css` : hauteur minimale de la fiche sans la barre du bas.
- `ingredients.js` : noms néerlandais ajoutés aux catégories existantes (mêmes textes, mêmes sources). « Wortel » n'est lu que comme mot entier (« cichoreiwortel » n'est pas une carotte). « Crustacés » seul est rangé dans la famille « Mollusques et crustacés » (nom vague), « beurre de cacahuètes » avec l'arachide.
- `rules.js` : familles légales néerlandaises traduites (« producten van plantaardige oorsprong », « melk en melkbijproducten », « eieren en eiproducten », « extracten van plantaardige eiwitten »). Entrée 2.34 dans l'historique de la page Méthode.
- `composition.js` : consignes et constituants néerlandais écartés de la liste des ingrédients.
### Vérifié
- Avant / après sur 1 378 fiches réelles (France, Royaume-Uni, Allemagne, Italie, Espagne, Pays-Bas, Belgique) : ingrédients non reconnus 307 → 242, 19 fiches mieux lues. Une seule note change : aliment pour poissons Dr. Bassleer Biofish-food, 64 → 60 (« crustacés » est une famille, l'étiquette passe à 5 noms vagues sur 6).
- 590 tests (28 nouveaux, `test/ingredients-nl.test.js`, dont 26 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Kivo « Verse Zalm » (néerlandais), Dr. Bassleer et « Produit introuvable » capturées en 390 et 1280 px : rien de coupé, pas de débordement, la fiche courte tient dans l'écran (844 px au lieu de 908). Pas de relecture indépendante (changements limités aux noms d'ingrédients et à une hauteur).
### Décisions
- « Extrait de malt », « rooibos », « daphnies » restent « non reconnus » : je n'ai pas de source vérifiée sur ce qu'ils sont exactement dans ces recettes.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 1 h 25 (séance programmée de 0 h 47) — Ciboulette et échalote signalées comme l'ail et l'oignon
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 21 h 58 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- La source Salgado et al. (2011) a enfin pu être lue (copie SciELO). Elle écrit : « The genus Allium includes onion, garlic, leek, chives, shallots, and scallions », puis nomme l'oignon, l'ail, le poireau et la ciboulette parmi les plus souvent en cause, et « Cats are more susceptible than dogs ». L'article de Cope (dvm360, 2005) nomme les mêmes quatre plantes.
- **Défaut de fiabilité** : la ciboulette et l'échalote n'étaient pas dans la liste des substances signalées. Une friandise pour chat « Huhn, Reis, Schnittlauch » sortait à 74/100 sans aucune alerte. En français, « ciboulette » restait « non reconnu ».
### Fait (méthode 2.35-provisoire)
- `rules.js` : une seule liste `ALLIUM` pour le chien et le chat (avant, deux copies identiques). Ajout de la ciboulette et de l'échalote en français, anglais, allemand, italien, espagnol et néerlandais (« chives », « Schnittlauch », « erba cipollina », « cebollino », « bieslook », « shallot », « Schalotte », « scalogno », « sjalot »). Même texte, même source, même plafond (10/100). Entrée 2.35 dans l'historique de la page Méthode.
- `ingredients.js` : ces noms sont reconnus comme légumes, comme l'ail et l'oignon.
### Vérifié
- Avant / après sur 976 fiches réelles (France, Allemagne, Italie, Espagne, Pays-Bas, Belgique, Royaume-Uni), sans profil, chien et chat : aucune note ni alerte ne change (aucune ne contient ces plantes). Pas de fausse alerte.
- 596 tests (6 nouveaux, `test/allium-ciboulette.test.js`, dont 4 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche de test « Friandises au poulet et à la ciboulette » avec le profil d'un chat, capturée en 390 et 1280 px : 10/100 « Mauvais », alerte « Ce qu'il doit éviter » avec la source, point de vigilance « Ciboulette, échalote ». Rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à une liste de mots).
### Décisions
- Pas d'alerte pour le lapin, les rongeurs ou le cheval : la source ne parle que du chien et du chat.
- Le chocolat et le raisin pour le chat restent en attente : la page EFSA (avis 725) lue cette séance ne contient que le titre, sans le texte de l'avis. Rien n'est ajouté sans vérification.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 4 h 40 (séance programmée de 3 h 49) — Chat : chocolat signalé, raisin en point de vigilance
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 2 h 35 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Captures 390 et 1280 px des écrans pas revus la veille (favoris, comparateur, alertes de rappel, classements, recherche, Méthode, vétérinaires, « Comment nous classons », fabricants, aide, photo, compte, mentions, confidentialité, CGU, besoins, animaux) : rien de coupé, pas de débordement. Les rappels affichent « indisponible » ici car le réseau de cette séance bloque Supabase (normal).
- Le Merck Veterinary Manual a enfin pu être lu (Hayes, ASPCA, relu en septembre 2024). Chocolat : « Chocolate poisoning occurs most commonly in dogs, although many species are susceptible ». Aucune dose donnée pour le chat. Raisin : « anecdotal reports exist of renal failure in cats and ferrets after ingesting grapes or raisins, although there are no published case reports in these species ».
- **Manque** : le chocolat n'était pas signalé pour le chat (il l'était pour le chien, le lapin, les rongeurs, le furet, les oiseaux et le cheval).
### Fait (méthode 2.36-provisoire)
- `rules.js` : chat, chocolat et cacao signalés (six langues, sauf le beurre de cacao), avec un texte qui dit exactement ce que dit la source : « l'intoxication touche surtout le chien, mais beaucoup d'espèces y sont sensibles. La dose n'est pas connue ». Note limitée à 49/100 (plafond « dose inconnue », comme les huiles essentielles), pas à 10, car la source ne nomme pas le chat.
- `rules.js` : raisin pour le chat en point de vigilance, **sans effet sur le score** (pas de cas publié). Extrait et pépins exclus. Listes `RAISIN_FRUIT` et `CHOCOLAT` mises en commun.
- `engine.js` : les points de vigilance acceptent des exceptions (`except`). Une règle peut donner son propre texte court (`court`) pour la carte « Les points de vigilance ».
- **Défaut évité, vu sur la capture** : la carte disait « Cacao · Signalé comme toxique pour le chat », plus fort que la source. Elle dit maintenant « Beaucoup d'espèces y sont sensibles, dose inconnue pour le chat » (`fiche-points.js`).
- Page Méthode (exception du plafond 49) et CGU 3.2 mises à jour. Entrée 2.36 dans l'historique.
### Vérifié
- 604 tests (8 nouveaux, `test/chat-chocolat-raisin.test.js`, dont 4 échouaient sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Avant / après sur 447 produits réels pour chat (Open Pet Food Facts) avec le profil d'un chat : aucune note ni alerte ne change (aucun ne contient de cacao ni de raisin).
- Fiches de test « Friandises au poulet et au cacao » (49/100 « Médiocre », alerte sourcée) et « Bouchées au poulet et aux raisins secs » (74/100, « À vérifier pour Mimi », « Bon à savoir »), chat « Mimi », capturées en 390 et 1280 px : rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à deux règles).
### Décisions
- Produit « chien et chat » avec du cacao : deux cartes (règle du chien avec l'EFSA, plafond 10, et règle du chat). Le plafond le plus strict s'applique.
- Point déjà présent, laissé tel quel : une substance vue seulement dans le nom du produit, avec une règle à texte propre (ail, ciboulette, chocolat pour le chat), garde le mot « Contient ». À revoir si Chloé le souhaite.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 7 h 00 (séance programmée de 6 h 49) — « Protéines animales » sans nom d'animal, protéines de plantes hydrolysées
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 4 h 57 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Point laissé en attente le 25/12. « Protéines animales », « graisses animales », « animal fat », « Tierfett », « grassi animali », « proteine animali idrolizzate » ne disent pas de quel animal ils viennent, mais comptaient comme des noms précis. La fiche pouvait donc dire « Étiquette claire : ingrédients appelés par leur nom ». C'était la même incohérence que « protéines végétales » avant la version 2.32.
- Relevé sur 1 207 fiches réelles parmi les plus scannées de 7 pays (Open Pet Food Facts) : 13 « graisses animales », 13 « proteine animali idrolizzate », 7 « grassi animali », 5 « animal fat », 5 « grasas animales », 4 « Tierfett »…
### Fait (méthode 2.37-provisoire)
- `ingredients.js` : deux familles, « Protéines animales » et « Graisse animale », lues avant les entrées précises, en français, anglais, allemand, italien, espagnol et néerlandais. Texte : « L'étiquette ne dit pas de quel animal elles viennent. » Même source que les autres matières premières (règlement (UE) n° 68/2013). Un animal nommé (« graisse de poulet », « farine de saumon », « Geflügelfett ») reste un nom précis. Un animal donné entre parenthèses (« graisses animales (volaille) ») compte en partie, comme pour les autres familles.
- Rien ne change pour les allergies : ces mots restent signalés « à vérifier ».
- Entrée 2.37 dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 1 207 fiches, sans profil, chien et chat : 20 fiches mieux lues. 4 notes changent de 1 ou 2 points : Companino expert sensitive 95 → 93, Croquettes bœuf chat stérilisé (3222270494083) 99 → 98, Royal Canin Sterilised 93 → 92, Ultima Système urinaire 99 → 98. Aucune alerte ne change.
- 636 tests (32 nouveaux, `test/proteines-animales.test.js`, dont 21 échouent sans la correction, et 3 anciens tests mis à jour pour le nouvel identifiant). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Royal Canin Sterilised et Companino (données réelles) capturées en 390 et 1280 px, liste « Ce qu'il y a dedans » ouverte : « Graisse animale · On ne sait pas exactement ce que c'est », rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à des noms d'ingrédients).
### Décisions
- Je n'ai pas eu besoin de relire le catalogue européen : qu'un nom soit permis par la loi ne dit pas s'il est précis. « Céréales » est permis et compte déjà comme vague. La règle porte sur ce que l'étiquette dit au propriétaire.
- Petite limite connue, laissée telle quelle : une parenthèse qui ne contient qu'un mot de préparation (« tierisches Protein (hydrolysiert) ») compte comme une précision partielle, comme pour les autres familles. À revoir si besoin.
### Deuxième correction de la séance (même version 2.37)
- Vu sur la capture Royal Canin : « Hydrolysat de protéines riz » (sans « de ») était rangé avec le riz, avec « Apporte de l'énergie ».
- En cherchant, **défaut de fiabilité plus grave** : « hydrolysed rice protein », « hydrolyzed wheat protein », « hydrolysed pea protein », « protéine de pomme de terre hydrolysée » étaient rangés en **protéines animales** (l'exclusion des plantes ne connaissait pas « rice », « potato », « pomme de terre », « wheat »). Conséquences : pour un chat, un hydrolysat de riz en premier comptait comme « Un ingrédient animal en premier », et une recette sans viande pouvait échapper à l'avertissement « Aucun ingrédient animal ».
- Fait : exclusion complétée (riz, blé, maïs, soja, pois, lupin, pomme de terre en plusieurs langues), « protéines riz » sans « de » reconnu, protéines de blé et de maïs en anglais rangées avec les protéines de plantes. Entrée 2.37 complétée.
- Vérifié : avant / après sur les 1 207 fiches, aucune note ni alerte ne change (les 3 fiches concernées n'ont pas ce cas en premier ingrédient). 650 tests (14 nouveaux, `test/hydrolysats-vegetaux.test.js`, dont 8 échouent sans la correction). Build sans avertissement, vocabulaire conforme. Fiche Royal Canin Sterilised capturée en 390 et 1280 px : « Hydrolysat de protéines riz · Apporte des protéines », rien de coupé, pas de débordement, aucune erreur.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 10 h 35 (séance programmée de 9 h 47) — Mot de préparation entre parenthèses, protéines de plantes en quatre langues
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 7 h 00 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Fiches réelles capturées en 390 et 1280 px (accueil, friandises Catsatisfactions, litière Pouce, Royal Canin Mini Aging 12+ en allemand) : rien de coupé, pas de débordement. Alternatives à 100/100 vérifiées (« 100 % de canard », « 100 % de poulet ») : la note est juste.
- Limite laissée en attente à 7 h : « tierisches Protein (hydrolysiert) » comptait comme une famille précisée en partie, alors que « hydrolysiert » ne dit pas de quel animal il s'agit. Même chose pour « graisses animales (séchées) » ou « céréales (moulues) ».
- Sur la fiche Royal Canin en allemand, « Pflanzenproteinisolat » restait « Nous ne connaissons pas encore cet ingrédient ».
### Fait (méthode 2.38-provisoire)
- `composition.js` : une parenthèse qui ne contient que des mots de préparation (séché, moulu, frais, hydrolysé… en six langues) ne compte plus comme une précision. Un nom entre parenthèses (« graisses animales (volaille) ») compte toujours en partie.
- `rules.js` : liste des mots de préparation complétée en anglais, allemand, italien, espagnol et néerlandais. Entrée 2.38 dans l'historique de la page Méthode.
- `ingredients.js` : « Pflanzenproteinisolat », « pflanzliches Protein », « proteine vegetali », « proteínas vegetales », « plantaardige eiwitten » rangés avec les protéines de plantes (nom vague), comme en français depuis la 2.32. Une plante nommée (« Erbsenprotein ») reste un nom précis.
### Vérifié
- Avant / après sur 1 207 fiches réelles parmi les plus scannées de 7 pays, sans profil, chien et chat : aucune note, alerte ni verdict ne change. Une fiche mieux lue (Royal Canin Mini Aging 12+, qui n'a pas de note faute de constituants analytiques).
- 655 tests (5 nouveaux, `test/preparation-parentheses.test.js`, qui échouent sans la correction, et un ancien test qui ne fige plus le numéro de version). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Royal Canin Mini Aging 12+ et page Méthode capturées en 390 et 1280 px : « Protéines de plantes · On ne sait pas exactement ce que c'est », rien de coupé, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des noms).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 12 h 58 (séance programmée de 12 h 47) — Notes sous la liste et arguments de marque plus lus comme des ingrédients
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 9 h 59 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé sur 1 141 fiches réelles (les 1 000 plus scannées en France, plus Italie, Espagne, Allemagne, Royaume-Uni, Belgique), Open Pet Food Facts. La lecture des ingrédients français est presque complète : ce qui reste « non reconnu » est surtout du texte mal lu sur les photos.
- **Défauts trouvés** :
  - « * Ingrédients issus de l'agriculture biologique » (renvoi en bas de liste) comptait comme un ingrédient inconnu (terrine Felichef).
  - Friskies 5 promesses (très scanné) : les renvois « 1° Contenu total dans le produit : 1,6 % de bœuf… » et « Composition type : 80 % de croquettes en forme de cube » ajoutaient 4 lignes fausses (« bœuf », « légumes réhydratés », « croquettes rondes »…).
  - Purina One : la liste de la base contient le texte publicitaire de la marque. La fiche reprenait « Action cliniquement prouvée » et « recommandée par les vétérinaires » comme ingrédients, donc une allégation santé non vérifiée affichée par l'appli.
  - « Sous-produits d'ange végétale » (Dentalife) et « sous - végétale » (Catisfactions) : « origine » mal lu sur la photo, ingrédient inconnu.
  - « Latte e derivati » (Vitakraft, italien) pas reconnu comme la famille du lait.
### Fait (méthode 2.39-provisoire)
- `composition.js` : renvois bio en six langues écartés, répartition du paquet écartée (même collée à l'ingrédient d'avant), formes de croquettes seules écartées, arguments de marque (« cliniquement », « prouvé », « recommandé par », « vétérinaires », « favorise »…) jamais repris dans la liste.
- `ingredients.js` : « sous-produits d'… végétale » avec un mot mal lu est rangé dans la famille légale « Sous-produits d'origine végétale » (nom vague, on ne dit rien de plus que la loi).
- `rules.js` : « latte e derivati », « leche y productos lácteos » traduits en « lait et produits laitiers ». Entrée 2.39 dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 1 141 fiches, sans profil, chien et chat : 6 fiches changent. Deux notes baissent : Dentalife 72 → 70 et Catisfactions saumon 35 → 31 (la ligne compte maintenant comme une famille légale, donc un nom vague, comme le reste de la méthode). Aucune alerte ne change.
- 662 tests (7 nouveaux, `test/notes-bas-de-liste.test.js`, dont 6 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Dentalife et Friskies (données réelles) capturées en 390 et 1280 px : « Étiquette floue 7 sur 9 », Friskies affiche 8 ingrédients au lieu de 12, rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des listes).
### Décisions
- Étiquettes norvégiennes ou danoises (« kjøtt og animalske biprodukter ») : une seule fiche sur 1 141, laissées pour plus tard.
- Une liste qui ne contient que de la publicité (Purina One) n'a plus aucune ligne : la fiche dit qu'il n'y a pas de liste lisible et propose de la compléter par photo, ce qui est juste.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 16 h 05 (séance programmée de 15 h 47) — Consignes de l'emballage plus lues comme des ingrédients, étiquettes du nord et de l'est de l'Europe
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 12 h 58 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé sur 2 400 fiches réelles parmi les plus scannées de 11 pays (France, Allemagne, Belgique, Royaume-Uni, Italie, Espagne, Suisse, Pologne, Portugal, Norvège, Autriche), Open Pet Food Facts.
- **Défauts trouvés** :
  - Des consignes de l'emballage restaient affichées comme ingrédients « que nous ne connaissons pas encore » : « Trocken lagern und vor Wärme schützen », « feed up to 2 chews per week », « Servire a temperatura ambiente », « Mindesthaltbarkeitsdatum », « Siehe Vorderseite »… Même chose pour le type d'aliment (« Alimento completo per gatti adulti », « complementary pet food for adult dogs »).
  - **Effets annoncés par la marque repris tels quels** dans la liste : « car ils réduisent la formation du tartre et de la plaque », « glossy coat », « Has nothing in it that would cause a allergic reaction ». C'est contraire à la consigne sur les allégations (règlement (CE) n° 767/2009, art. 13).
  - Les catégories légales en norvégien, polonais, portugais et croate (« Kjøtt og animalske biprodukter », « mięso i produkty pochodzenia zwierzęcego », « Korn », « cereais ») n'étaient pas reconnues.
  - Vu sur la capture « Tasty minis » (Pedigree, en polonais) : **« Pas de sucre ajouté » alors que la liste contient « cukry » (sucres)**. Le mot n'était pas dans la liste des sucres. Le produit était aussi noté comme un aliment complet alors que ce sont des friandises.
### Fait (méthode 2.40-provisoire)
- `composition.js` : consignes de conservation et de service, type d'aliment et effets annoncés écartés de la liste, en allemand, anglais, italien, espagnol et français (`CONSIGNE`). Un vrai ingrédient comme « Trinkwasser » (eau) ou « fresh water » reste lu.
- `rules.js` : catégories légales en norvégien, danois, suédois, polonais, portugais et croate traduites, comptées comme noms vagues. Nouveau réglage `displayFrMotSeul` (« Korn », « Zucker » traduits seulement quand le mot forme toute la ligne, l'ancien cas « Zucker » était écrit en dur dans le code). Sucres reconnus en polonais, norvégien, portugais et croate. « Tasty minis », « przysmak(i) », « godbit(er) » rangés en friandises.
- `normalize.js` : « Nom d'origine, en norvégien » s'affiche (la langue `nb` manquait).
- Entrée 2.40 dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 2 400 fiches (493 avec une liste), sans profil : 60 fiches mieux lues, aucune ligne reconnue perdue. Aucune note ni alerte existante ne change. 7 produits jusque-là sans note en reçoivent une, cohérente avec la même gamme en anglais (Dreamies en norvégien 33, en anglais 35). Tasty minis : 51/100 avec « Sucre ajouté » en point de vigilance.
- 670 tests (8 nouveaux, `test/consignes-categories-nord.test.js`, qui échouent sans la correction, et un ancien test croate qui garde des mots encore inconnus). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiches Dreamies en norvégien, Dreamies en allemand et Tasty minis capturées en 390 et 1280 px, et page Méthode : rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des listes).
### Décisions
- Les phrases écartées ne sont pas remplacées par un message : la fiche n'affiche que de vrais ingrédients.
- Une fiche sans nom lisible (Dreamies en allemand, « Produit sans nom ») reste ainsi : la base n'a pas de nom pour ce code.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 19 h 35 (séance programmée de 18 h 49) — Produits sans nom : nom saisi dans une autre langue repris
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 16 h 02 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Tour visuel de l'appli construite en 390 et 1280 px (accueil, recherche « royal », classements, compte, Premium, favoris, scanner, aide, deux fiches) : rien de coupé, pas de débordement, aucune erreur dans la page.
- Relevé des 500 fiches les plus scannées en France (Open Pet Food Facts) : 52 s'affichaient « Produit sans nom ». Pour 6 d'entre elles, la base a pourtant un nom, saisi seulement en italien, espagnol ou polonais (« whiskas pollo crocchette », « última cat esterilizado salmón ») ou en nom abrégé (« Chat barquette terrinne lapin petits pois »). L'appli ne demandait pas ces champs.
- Piste écartée : deviner l'espèce par la marque (Canaillou, Carnilove, Friskies…). Les bases montrent que ces marques font des produits pour chiens et pour chats. Ce serait affirmer sans être sûr.
### Fait
- `products.js` : les noms en allemand, italien, espagnol, néerlandais, portugais et polonais et le nom abrégé sont demandés aux bases.
- `normalize.js` : quand il n'y a ni nom principal, ni nom français ou anglais, ni dénomination, le nom dans une autre langue est repris, avec « Nom d'origine, en italien » sur la fiche. Un nom qui est en fait en français n'a pas de mention de langue. Le nom sert aussi à lire l'espèce.
- Pas de changement de méthode (aucune note ne change).
### Vérifié
- Sur les 52 fiches sans nom : 6 ont maintenant un nom, dont 3 avec l'espèce reconnue (chat). Elles restent sans note (pas de liste ni d'analyse), ce qui est juste.
- 676 tests (6 nouveaux, `test/nom-autre-langue.test.js`, dont 4 échouent sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches Whiskas (nom en italien) et Canaillou (nom abrégé) capturées en 390 et 1280 px : nom, « Nom d'origine, en italien », icône du chat, rien de coupé, aucune erreur. Pas de relecture indépendante (changement limité au nom affiché).
### Décisions
- La clé de la copie locale des fiches n'a pas changé : une fiche sans nom déjà enregistrée sur un téléphone se met à jour d'elle-même sous une semaine.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 26 décembre 2026, 22 h 00 (séance programmée de 21 h 47) — Fruits à coque, laits végétaux, propylène glycol dans d'autres langues
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 18 h 55 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé sur 849 fiches réelles (France, Allemagne, Royaume-Uni, friandises chien et chat, et 93 aliments pour lapins, rongeurs, oiseaux, poissons, chevaux), Open Pet Food Facts, plus 117 accessoires et litières d'Open Products Facts. Litières et accessoires : rien d'anormal.
- **Défauts trouvés** :
  - Les fruits à coque n'étaient pas connus du tout : « noix (noisettes 0,5 %) » (Donut pour rongeurs), « Nüsse » (mélange pour oiseaux), amandes, pistaches… restaient « ingrédient que nous ne connaissons pas ».
  - « Lait de coco », « lait de soja », « lait d'amande » étaient affichés comme « Lait ou dérivé du lait », avec du lactose. C'est faux.
  - **Sécurité** : le propylène glycol écrit en espagnol (« propilenglicol », friandise Trixie) n'était pas repéré. Pour un chat, l'alerte ne s'affichait pas. Même trou en allemand, italien, néerlandais, portugais et polonais.
  - Catégories légales non reconnues : « Fette und Öle » (ordre inversé), « Pflanzliche Eiweissextrakte » (« ss » au lieu de « ß »), « derivados vegetales », « carne y derivados cárnicos », catégories tchèques. Quelques mots allemands simples aussi (Blaubeeren, Rote Beete, Borretschöl, Flohsamenschalen, Glukosesirup).
### Fait (méthode 2.41-provisoire)
- `ingredients.js` : nouvelle entrée « Fruit à coque » (six langues, la noix de coco reste un fruit, la noix de muscade, de lavage ou de Saint-Jacques est exclue). Nouvelle entrée « Lait végétal ». Huile d'amande reconnue comme huile. Propylène glycol reconnu en six langues de plus.
- `rules.js` : propylène glycol ajouté dans les mots de l'alerte du chat et dans les numéros E. Catégories et mots traduits. Entrée 2.41 dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 849 fiches : aucune ligne reconnue perdue. Une seule note change (46 → 45, une catégorie lue comme nom vague). La friandise Trixie affiche maintenant l'alerte propylène glycol pour un chat.
- 683 tests (7 nouveaux, `test/fruits-coque-laits-vegetaux.test.js`, qui échouent tous sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches Donut noisettes, Sticky Fruits et Trixie (avec un profil chat), et page Méthode capturées en 390 et 1280 px : rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des listes et à une alerte déjà existante).
### Décisions
- « Noix » seul n'est pas compté comme catégorie vague. La loi a peut-être une catégorie « noix », mais nous n'avons pas relu le texte français. Le texte de la fiche (« une noix, une noisette, une amande ou un autre fruit à coque ») reste juste dans les deux cas.
- Pas d'alerte sur les noix pour le chien (hors macadamia, déjà signalée) : pas de source lue.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 1 h 00 (séance programmée de 0 h 49) — Soins : plus de « refusé dans l'alimentation » sur un shampoing, ingrédients des shampoings reconnus
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 22 h 00 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé des soins et produits d'hygiène d'Open Products Facts et d'Open Pet Food Facts (recherches « shampoo », « Hundeshampoo », « antiparasitaire »…, 59 fiches). Les produits pour humains (Nivea, Elvive…) sont bien écartés (« Produit non identifié »).
- **Défauts trouvés** :
  - **Erreur de fond** : le shampoing Hartz pour chien était plafonné à 24/100 avec l'alerte « E171 Dioxyde de titane : additif refusé dans l'Union européenne pour l'alimentation animale ». Le règlement (UE) 2021/2090 vise les aliments, pas un shampoing. L'appli affirmait une chose fausse.
  - La liste commençait par « ingredients (ingrédients): water » (titre en deux langues pas retiré) et finissait par l'adresse du fabricant lue comme des ingrédients (« secaucus », « st », « thomas », « ontario n5p 3w7 », « www.hartz.com »).
  - Ingrédients courants des shampoings inconnus : acrylates copolymer, laureth carboxylate, amine oxide, guar hydroxypropyltrimonium chloride, PEG sans trait d'union, EDTA, DMDM hydantoin (pourtant signalé dans les points de vigilance), extraits écrits « extract », mica, dioxyde de titane, colorants « red 33 », numéros CI. Silicone « peg-12 dimethicone » rangé à tort parmi les produits lavants.
  - « Hundeshampoo » (deux fiches) rangé dans les aliments.
### Fait (méthode 2.42-provisoire)
- `rules.js` : nouveau réglage `bannedEUFamilies` (aliments et friandises seulement) pour le refus européen du dioxyde de titane et de l'éthoxyquine. Dioxyde de titane repéré dans les aliments aussi en anglais, allemand, italien et espagnol. « Hundeshampoo », « Katzenshampoo », « champú », « Zahnpasta »… rangés dans les soins. Entrée 2.42 dans l'historique de la page Méthode, phrase de la page Méthode précisée (« dans un aliment ou une friandise »).
- `engine.js` : l'alerte et le plafond ne s'appliquent qu'aux familles de ce réglage.
- `texte.js` : titre « Ingredients (ingrédients) : » ou « Ingredients/Ingrédients : » retiré.
- `composition.js` : la liste s'arrête à l'adresse du fabricant ou de l'importateur (« manufactured », « fabriqué aux / par / pour », « importé par », « www. »…), seulement après au moins deux ingrédients et si aucun pourcentage ne suit.
- `ingredients.js` (glossaire des soins) : stabilisant (EDTA), épaississant de synthèse, silicone, colorant minéral, colorant, conservateurs libérateurs de formaldéhyde, produits lavants et démêlants complétés.
### Vérifié
- Avant / après sur 1 000 aliments parmi les plus scannés (France, Allemagne, Royaume-Uni, Italie, Espagne) et les 59 soins, sans profil, chien et chat : 14 fiches changent. Aucune note ni alerte d'aliment ne change. Un aliment allemand perd deux fausses lignes (« Spielen », « Pflegen », texte après l'adresse). Hartz : 24 → 50/100, 22 ingrédients tous reconnus au lieu de 18 inconnus, isothiazolinones, formaldéhyde et parfum restent en points de vigilance. Shampoings pour humains : moins d'inconnus, toujours « Produit non identifié ».
- 690 tests (7 nouveaux, `test/soins-dioxyde-titane.test.js`, dont 5 échouent sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité (axe-core) sans problème.
- Fiche Hartz (données réelles) capturée en 390 et 1280 px, liste « Ce qu'il y a dedans » ouverte, et page Méthode : rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des soins et à une alerte réservée aux aliments).
### Décisions
- Une friandise ou un aliment garde le plafond à 24 : c'est bien là que le refus s'applique.
- Le dioxyde de titane d'un shampoing est décrit comme « Colorant minéral », sans mention de l'alimentation : le règlement ne parle pas des soins.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 3 h 55 (séance programmée de 3 h 49) — Petits animaux : « lapin toy » n'est plus un jouet, « nourriture pour poisson » reconnue
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 2 h 35 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Tour visuel en 390 et 1280 px des écrans moins vus (nouvel animal, Premium, compte, rappels, ajout d'un produit, validation, aide, besoins, photo, fabricants) : rien de coupé, pas de débordement.
- Relevé de 417 fiches pour lapins, rongeurs, oiseaux, poissons, chevaux, reptiles et furets (Open Pet Food Facts), analysées avec un profil de chaque espèce.
- **Défauts trouvés** :
  - « Hampi forme repas complet lapin toy » et « Optima Lapin Toy et lapereaux » étaient rangés parmi les **jouets** (« toy » est ici une taille de lapin nain). La fiche parlait de matières au lieu d'ingrédients.
  - « Nourriture pour poisson », « Granulés pour poisson », « Aliment complet pour poisson » (12 fiches) : **espèce inconnue**. Seul le pluriel « poissons » était compris, le singulier étant aussi une saveur.
### Fait (méthode 2.43-provisoire)
- `rules.js` : réglage `jouetsTaille`. Sur un repas annoncé (« repas », « aliment complet », croquettes, pâtée…) ou un produit qui déclare protéines et matières grasses, le mot « toy » seul n'en fait plus un jouet. Réglage `pourSeulement` pour le poisson : « poisson » compte seulement après « pour ». Entrée 2.43 dans l'historique de la page Méthode.
- `engine.js` : `detectFamily` et `detectSpecies` utilisent ces réglages (aucune valeur dans le moteur).
### Vérifié
- Avant / après sur les 417 fiches de petits animaux et sur 1 300 fiches parmi les plus scannées (Open Pet Food Facts France et Allemagne, Open Products Facts France), sans profil, chien, chat et l'espèce du produit : seules les 14 fiches visées changent. Aucune note ni alerte ne change sur les 1 300 fiches.
- 696 tests (6 nouveaux, `test/nac-toy-poisson.test.js`, dont 4 échouent sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches « Aliment complet pour poisson » et « Hampi lapin toy » (données réelles) et page Méthode capturées en 390 et 1280 px : icône de l'espèce juste, rien de coupé, aucune erreur. Pas de relecture indépendante (changement limité au rangement de 14 fiches).
### Décisions
- « Drops + Carotte » (étiquette « pour tous les rongeurs », rangé aussi dans la nourriture pour lapins par la base) reste annoncé pour les rongeurs seulement, comme décidé avant : c'est ce que dit l'étiquette.
- « Nourriture poisson » sans « pour » reste sans espèce : le mot seul peut être une saveur.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 7 h 00 (séance programmée de 6 h 49) — Étiquettes d'Amérique du Nord : colorants « Red 40 », ciboule, chardon-marie, mentions « Grain free »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 3 h 55 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 1 048 fiches parmi les plus scannées aux États-Unis, au Canada, aux Pays-Bas, en Suède, en Tchéquie, en Hongrie, en Roumanie, au Danemark et en Finlande (Open Pet Food Facts) : 405 lignes non reconnues sur 2 741.
- **Défauts trouvés** :
  - **Colorants** écrits à l'américaine (« red 40 », « yellow 5 », « blue 2 ») pas reconnus : la fiche Kit & Kaboodle ne disait pas qu'il y a de la tartrazine (E102) et du rouge allura (E129).
  - **Sécurité** : « scallion » (ciboule, oignon vert) absent des mots de l'alerte ail et oignon du chien et du chat.
  - « Milk thistle » (chardon-marie, une plante) rangé dans « Lait ou dérivé du lait ».
  - Mentions « Sugar free », « Soya free », « Gluten free » lues comme des ingrédients : « Sugar free » comptait comme du sucre, « Soya free » comme du soja. Collée au dernier ingrédient (« various sugars Grain free »), la mention faisait aussi perdre l'ingrédient.
  - Constituants analytiques à l'américaine (« Crude Protein (min) 14 % ») et adresse du fabricant (« contact us: freshpet, p.o. box… ») lus comme des ingrédients.
  - « Kit & Kaboodle » (marque Purina) rangé parmi les lots à cause du mot « kit » : la fiche disait « Ce lot réunit des produits différents » et « La liste des ingrédients manque ».
  - « Sodium acid pyrophosphate » décrit comme un phosphate de calcium.
  - Ingrédients courants inconnus : « soybean meal », kale, beets, celery, cherries, strawberries, papaya, ginger, paprika, chamomile, nori, mushrooms, whiting, mussels, sels de magnésium, cassia gum, carrageen, L-tryptophan, ascorbic acid, vitamin K1, silicon dioxide…
### Fait (méthode 2.44-provisoire)
- `ingredients.js` : colorants américains reliés aux numéros E (E102, E110, E129, E132, E133, E127), sans prendre « yellow 5 % » pour un colorant. Mots anglais ajoutés aux entrées existantes (légumes, fruits, plantes, algues, champignons, poissons, minéraux, additifs). « milk thistle » exclu du lait. Phosphates de sodium complétés.
- `rules.js` : « scallion(s) » dans les mots de l'alerte ail et oignon. Chardon-marie exclu de l'allergie au lait. « Guaranteed analysis » reconnu comme titre des constituants analytiques. `lots.sauf` (« Kit & Kaboodle », « Kit Cat »). Entrée 2.44 dans l'historique de la page Méthode.
- `composition.js` : mentions « … free » retirées (l'ingrédient collé avant reste lu), « ZERO artificial… » et « are the first four ingredients » écartés, lignes « Crude… », « Moisture… » écartées, adresse coupée aussi après « prepared in », « contact us ».
- `engine.js` : le repérage des lots utilise `rules.lots.sauf`.
### Vérifié
- Avant / après sur les 1 048 fiches, sans profil, chien et chat : 405 → 275 lignes inconnues, aucun ingrédient reconnu perdu (seulement les mentions « … free » et des bouts d'analyse). Trois notes montent (74 → 92, 74 → 80, 74 → 91) parce que tous les ingrédients sont maintenant connus. Aucune alerte ne disparaît.
- Avant / après sur 1 726 fiches parmi les plus scannées en France, en Allemagne et au Royaume-Uni : deux fiches perdent des bouts d'analyse anglaise, aucune note, alerte ou verdict ne change.
- 705 tests (9 nouveaux, `test/etiquettes-americaines.test.js`, dont 8 échouent sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches Kit & Kaboodle et Acana (données réelles) et page Méthode capturées en 390 et 1280 px : liste des ingrédients affichée, tartrazine et rouge allura nommés, rien de coupé, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des listes).
### Décisions
- L'avocat reste signalé seulement pour les espèces de la liste ASPCA (lapin, cheval, oiseaux…), comme avant : pas de nouvelle source lue pour le chien et le chat.
- « Ground bone », « blood meal », « sodium bisulfate », « lactic acid » restent inconnus : il faudrait un texte précis et sourcé, à faire plus tard.
- Étiquettes en russe : laissées inconnues (rare en France).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 10 h 35 (séance programmée de 9 h 47) — Titre « Nutritional additives » plus lu comme un ingrédient, huile d'algue, crevettes et cretons
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 7 h 00 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 1 900 fiches parmi les plus scannées en France, Belgique, Suisse, Royaume-Uni, Italie et Allemagne (Open Pet Food Facts), 454 avec une liste : 197 lignes non reconnues sur 3 228, presque toutes du texte mal lu sur les photos.
- **Défauts trouvés** :
  - « NUTRITIONAL ADDITIVES (per kg) : » (Wellness Core, 6 fiches) : le mot « nutritional » restait affiché comme un ingrédient inconnu. Même risque avec « ernährungsphysiologische Zusatzstoffe ».
  - « Huile d'algue » était décrite comme « une algue séchée et broyée ». C'est faux. « Algal oil » n'était pas reconnu.
  - Inconnus courants : « prawn » (crevette), « Grieben » (cretons), « cicoria » (chicorée), « mint », « Aromen », catégories italiennes « derivati vegetali » et « molluschi e crostacei ».
### Fait (méthode 2.45-provisoire)
- `rules.js` : réglage `intituleAdditifsAvant` (qualificatif placé avant le titre des additifs, en anglais et en allemand). Catégorie « derivati vegetali » traduite et comptée comme nom vague. Entrée 2.45 dans l'historique de la page Méthode.
- `composition.js` : le titre des additifs englobe ce qualificatif.
- `ingredients.js` : nouvelle entrée « Huile d'algue » (huile tirée de micro-algues, source règlement (UE) n° 68/2013). Mots ajoutés aux entrées existantes (crevettes, cretons, chicorée, menthe, arômes, mollusques et crustacés).
### Vérifié
- Avant / après sur les 1 900 fiches : 197 → 176 lignes inconnues. Aucune note, aucun statut, aucune alerte ne change.
- 712 tests (7 nouveaux, `test/titres-additifs-huile-algue.test.js`, dont 5 échouent sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches Purely Paté Chicken et Cashida Selection junior (données réelles) et page Méthode capturées en 390 et 1280 px : 4 ingrédients justes au lieu de 5, « Grieben » expliqué, rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des listes).
### Décisions
- « Insuline (0,1 %) » sur une friandise (sans doute « inuline » mal écrit) reste inconnu : on ne devine pas.
- « MSM » reste inconnu : pas de texte sourcé et sans allégation pour l'instant.
- À regarder plus tard : Cashida Selection junior (Lidl) dit « nous ne savons pas évaluer le premier ingrédient pour cet animal » alors que « Geflügelfleisch » est reconnu (la fiche reste sans note de toute façon, les taux manquent).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 13 h 20 (séance programmée de 12 h 49) — Premier ingrédient animal reconnu dans une autre langue, date de la méthode corrigée
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 9 h 53 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Suite du point noté à la séance de 9 h 47. Cashida Selection junior (Lidl) disait « nous ne savons pas évaluer le premier ingrédient pour cet animal » alors que « Geflügelfleisch » est reconnu comme ingrédient animal. Le contrôle des données manquantes ne regardait que la liste de mots, pas la lecture ingrédient par ingrédient (la grille, elle, la regardait déjà).
- La page Méthode affichait « Version 2.45-provisoire du 25/12/2026 ». La date n'avait pas suivi depuis la version 2.41.
### Fait (méthode 2.46-provisoire)
- `engine.js` : `premierIngredientInconnu` tient compte de la lecture (premier ingrédient du groupe « animal » → on sait l'évaluer).
- `rules.js` : version 2.46, date 27/12/2026, entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 1 394 fiches parmi les plus scannées en France, Allemagne, Royaume-Uni, Italie, Espagne et Belgique (Open Pet Food Facts), sans profil, chien et chat : 3 fiches changent, toutes déjà sans note. Pansen (Rinderherzen) et Purina One (proteina di pollame) : seule la vraie raison reste (taux manquants). Pedigree Ranchos (texte de photo illisible) : « trop d'ingrédients que l'appli n'arrive pas à lire ». Aucune note, aucune alerte ne change. Cashida : seule la raison « taux de protéines et de graisses manquent » reste.
- 715 tests (3 nouveaux, `test/premier-ingredient-reconnu.test.js`, dont 2 échouent sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiche Cashida (données réelles) et page Méthode capturées en 390 et 1280 px : rien de coupé, pas de débordement, date juste. Pas de relecture indépendante (changement limité à la raison affichée sur des fiches sans note).
### Décisions
- Un premier ingrédient vraiment inconnu garde « pas de note » pour un carnivore strict (testé).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 16 h 35 (séance programmée de 15 h 47) — Alertes de sécurité dans d'autres langues (ail, xylitol, raisin, chocolat)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 12 h 54 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 1 058 fiches parmi les plus scannées en Pologne, au Portugal, en Autriche, en Espagne, en Grèce, en Irlande, en Croatie, en Slovaquie, en Slovénie et en Bulgarie (Open Pet Food Facts), 161 avec une liste.
- **Défaut de sécurité trouvé en regardant les mots des alertes** : l'ail écrit « ajo » (espagnol), « alho » (portugais), « czosnek » (polonais), l'oignon « cebola », « cebula », le poireau « puerro », « porro » ne donnaient **aucune alerte** pour le chien et le chat. Même chose pour le xylitol écrit « xilitol », « ksylitol » ou « Xylit » (chien), le raisin « passas », « rodzynki », « uva », le chocolat « cacau », « czekolada », « chocolade », et l'arbre à thé « Teebaumöl », « árbol del té » (chat).
- À l'inverse, « burro di cacao » et « manteca de cacao » (beurre de cacao) donnaient une alerte chocolat, alors que le beurre de cacao est écarté en français et en anglais.
- La page Méthode affichait les versions dans le désordre (2.40, 2.42, 2.43 puis 2.47…).
- Fiche d'essai « harina de trigo, pollo… » : « nous ne savons pas évaluer le premier ingrédient » alors que la farine de blé est reconnue.
### Fait (méthode 2.47-provisoire)
- `rules.js` : mots en espagnol, portugais, italien, polonais, tchèque, croate et slovène ajoutés à l'ail et l'oignon (même source, Salgado et al. 2011), au raisin, au chocolat, au xylitol et à l'arbre à thé (listes `XYLITOL`, `ARBRE_THE`). Beurre de cacao écarté dans ces langues pour toutes les espèces (`BEURRE_CACAO`). Pépins, extraits de raisin et busserole (« uva ursi », une autre plante) écartés du raisin. Les espèces autres que chien et chat utilisent la même liste chocolat. Version 2.47 et entrée dans l'historique.
- `engine.js` : un premier ingrédient reconnu dans un groupe précis (céréale, légume…) n'est plus « non évalué », comme pour un ingrédient animal (13 h 20).
- `methode.js` : versions triées par date puis par numéro, la plus récente en haut.
### Vérifié
- Avant / après sur 2 959 fiches réelles (1 058 ci-dessus et 1 901 parmi les plus scannées en France, Allemagne, Royaume-Uni, Italie, Belgique, Pays-Bas, Suisse et États-Unis), sans profil, chien et chat : aucune note, aucune alerte ne change. Une fiche sans note (Fido Fun Tastix) garde seulement la vraie raison (analyse douteuse). Aucun des nouveaux mots n'apparaît dans ces fiches : la correction protège les prochains scans.
- 723 tests (8 nouveaux, `test/alertes-autres-langues.test.js`, dont 6 échouent sans la correction, et contrôle que « bajo », « ajouté », « porridge » ne déclenchent rien). Build sans avertissement, vocabulaire conforme.
- Fiche d'essai espagnole avec « ajo en polvo » (profil chien) et page Méthode capturées en 390 et 1280 px : alerte affichée avec sa source, rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité aux listes de mots des alertes, relecture complète prévue le 30/12).
### Décisions
- « luk » seul (oignon en croate) et « por » (poireau en polonais) ne sont pas ajoutés : « por » veut dire « pour » en espagnol. Seuls « crveni luk » et « bijeli luk » sont lus.
- « Grasa de ave », « sal », « ajo en polvo » restent inconnus dans la liste des ingrédients (l'alerte, elle, marche) : à compléter plus tard.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 19 h 50 (séance programmée de 18 h 47) — Étiquettes en espagnol, portugais et italien mieux lues
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 15 h 58 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 826 fiches parmi les plus scannées en Espagne, au Portugal, en Italie, au Brésil, au Mexique, en Argentine, au Chili et en Colombie (Open Pet Food Facts), 156 avec une liste : 533 lignes non reconnues sur 1 628.
- **Défauts trouvés** :
  - Vitamines, minéraux et acides aminés écrits en espagnol ou en portugais (« vitamina K3 », « biotina », « ácido fólico », « cloreto de colina », « DL-metionina », « sulfato ferroso », « sulfato de cobre », « iodato de cálcio », « selenito de sodio ») affichés comme des ingrédients inconnus au lieu d'être rangés avec les substances ajoutées. Même chose pour « ácido propiônico », « extrato de alecrim », « tocoferol », « bentonita ».
  - Ingrédients courants inconnus : « gordura de frango », « sebo bovino », « grasa de ave », « farinha de vísceras de aves », « farinha de torresmo », « óleo de peixe », « ovo em pó », « fígado de frango », « hidrolisado de fígado », « polpa de beterraba », « levedura », « milho », « cevada », « ervilhas », « sal », « cloreto de sódio / potássio », « fosfato bicálcico », « lignocelulose », « lattuga », « hortelã »…
  - Catégories italiennes « Pesci e sottoprodotti », « Estratti di proteine vegetali », « grasso di origine animale » pas comptées comme des catégories (Gourmet mon petit : « Pesci e sottoprodotti » était lu comme un poisson nommé).
  - « vitamina E (acetato de tocoferol) » aurait été compté comme conservateur (tocophérols).
  - Numéros E écrits avec un tiret (« E-200 ») pas lus.
### Fait (méthode 2.48-provisoire)
- `ingredients.js` : mots espagnols, portugais et italiens ajoutés aux entrées existantes (ingrédients, catégories, vitamines, minéraux, acides aminés, conservateurs). Aucune nouvelle entrée, aucun nouveau texte : les explications et les sources restent celles déjà relues. Exception tocophérols étendue à « tocoferol ».
- `texte.js` : `numerosE` lit « e-200 ».
- `rules.js` : version 2.48 et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 826 fiches, sans profil, chien et chat : 533 → 189 lignes inconnues (le reste est surtout du texte mal lu sur les photos et des bonbons pour humains). Aucune alerte ne disparaît, aucune n'apparaît. Une note change : Gourmet mon petit (Italie) 74 → 72, parce que ses catégories sont maintenant comptées comme des catégories, comme en français. Une fiche sans note (Monge Fresh) passe à « rien de gênant » pour le chien, son dernier inconnu (« Selenio ») étant maintenant lu.
- Avant / après sur 1 009 fiches parmi les plus scannées en France, Allemagne, Royaume-Uni et Belgique : aucune note, aucune alerte, aucun ingrédient ne change.
- 729 tests (6 nouveaux, `test/etiquettes-sud.test.js`, dont 4 échouent sans la correction, et contrôle que « bajo en grasa » et « salsa » ne sont pas lus). Build sans avertissement, vocabulaire conforme.
- Fiches Quatree Life (Brésil) et Gourmet mon petit (Italie), données réelles, et page Méthode capturées en 390 et 1280 px : vitamines et minéraux rangés dans « Ce qui a été ajouté », rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à la lecture des listes, relecture complète prévue le 30/12).
### Décisions
- « Plasma suíno », « ácido láctico », « xilo-oligosaccaride » restent inconnus : il faudrait un texte précis et sourcé (le texte des FOS parle de chicorée et de betterave, pas du bois).
- « Complexo de vegetais (farinha de batata-doce, polpa de beterraba…) » est rangé d'après le premier mot reconnu, comme avant.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 27 décembre 2026, 22 h 05 (séance programmée de 21 h 47) — Étiquettes en norvégien, suédois et danois mieux lues
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 18 h 57 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 290 fiches parmi les plus scannées en Suède, Norvège, Danemark et Finlande (Open Pet Food Facts), 82 avec une liste : 189 lignes non reconnues sur 571. Les ingrédients courants (« kylling », « laks », « kyllinglever », « fiskemel », « bruddris », « gjær », « solsikkeolje ») et plusieurs catégories (« oljor och fetter », « grönsaker », « ägg och äggprodukter ») n'étaient pas lus.
- « Varav 14 % lever » (« dont 14 % de foie ») était compté comme un ingrédient de plus.
- Le raisin et le chocolat écrits en norvégien, suédois ou danois (« rosiner », « russin », « sjokolade », « choklad ») ne donnaient pas d'alerte. L'ail et l'oignon, eux, étaient déjà lus.
- Relevé de 1 000 fiches modifiées récemment dans le monde : « herbe aux chats » (en français), « Ziege » (chèvre), « Möhrchen » (carottes), « Wildente », « Grünlippmuschel » inconnus.
### Fait (méthode 2.49-provisoire)
- `ingredients.js` : mots norvégiens, suédois et danois ajoutés aux entrées existantes. Aucune nouvelle entrée, aucun nouveau texte : explications et sources déjà relues. Garde-fous : « ris de veau » n'est pas du riz, « Ziegenmilch » n'est pas de la viande, « tørket fjørfelever » reste un abat.
- `rules.js` : catégories dans ces langues (`displayFr`, `vagueIngredients`, `displayFrMotSeul`), raisin et chocolat pour les alertes (mêmes sources), version 2.49 et entrée dans l'historique de la page Méthode.
- `composition.js` : une ligne qui commence par « varav », « hvorav », « heraf » ou « herav » n'est plus un ingrédient.
### Vérifié
- Avant / après sur 1 939 fiches (les 290 du nord, 600 de France, 400 d'Allemagne et 1 000 récentes), sans profil, chien et chat : 189 → 67 lignes inconnues dans le relevé du nord (le reste est surtout du finnois et du texte d'emballage). Aucune alerte ne change. Aucune note ne change sur les fiches déjà notées. Sept fiches sans note en reçoivent une, toutes à 74/100 au plus (liste des substances ajoutées absente ou un ingrédient encore inconnu) : Josera Kattemat, deux pâtés Coop, Carnilove faisan, Mjamjam chèvre, deux Mila's World (dont une soupe à 50/100). J'ai regardé chacune, ingrédient par ingrédient.
- 734 tests (5 nouveaux, `test/etiquettes-scandinaves.test.js`, tous en échec sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches Josera Kattemat et Mila's World (données réelles) et page Méthode capturées en 390 et 1280 px : rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité à la lecture des listes, relecture complète prévue le 30/12).
### Décisions
- « Kyllingsaus » (sauce au poulet), « melkebiprodukter » seul, « natriumtripolyfosfat » et les additifs écrits après un titre norvégien (« konserveringsmiddel (kaliumsorbat) ») restent inconnus pour l'instant.
- Le finnois (« sika », « nauta », « peruna ») n'est pas traité : peu de fiches.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 1 h 05 (séance programmée de 0 h 49) — Plasma et sang reconnus, allergie « à vérifier » quand l'animal n'est pas nommé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 21 h 59 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Coup d'œil aux fiches les plus scannées en France (Pedigree Biscrok, Purina One, Ultima) en 390 px : affichage correct. Purina One et Ultima sont sans note parce que la fiche Open Pet Food Facts n'a ni liste ni taux (vérifié dans la base).
- « Plasma de porc » était lu comme de la **viande** (à cause du mot « porc »). « Plasma sanguin », « blood plasma », « hémoglobine » restaient inconnus.
- **Défaut de sécurité** : « plasma » ou « farine de sang » sans animal nommé, face à une allergie au porc, au poulet ou au bœuf, donnait « Aucune incompatibilité relevée ». On ne peut pas le savoir.
### Fait (méthode 2.50-provisoire)
- `ingredients.js` : nouvelle entrée « Plasma ou sang » (groupe animal), placée avant « viande » et « abats ». Texte : « Du sang d'animaux abattus, ou une partie du sang comme le plasma, séché, congelé ou liquide. » Rôle : « Apporte des protéines. » Source : règlement (UE) n° 68/2013, partie C, 9.7.1 « farine de sang » et 9.8.1 « produits sanguins » (dont le plasma), vérifié sur legislation.gov.uk (la page EUR-Lex n'a pas pu être lue cette nuit).
- `rules.js` : plasma, sang, farine de sang, hémoglobine (et leurs noms en anglais et en allemand) ajoutés aux mentions d'origine non précisée pour les allergies viande et volaille. « Plasma de porc », « plasma bovin », « porcine plasma »… écartés de cette liste (animal nommé). Version 2.50 du 28/12 et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 1 439 fiches parmi les plus scannées en France, Allemagne, Italie, Espagne, Royaume-Uni, Brésil, Pologne et Portugal, sans profil, chien et chat avec allergies porc, poulet et bœuf : aucune note, aucune alerte, aucun message de compatibilité ne change. Deux pâtées Whiskas (Brésil, « plasma suíno em pó ») passent de « viande » à « plasma ou sang ».
- 738 tests (4 nouveaux, `test/plasma-sang.test.js`, dont 2 échouent sans la correction, et contrôle que « sanglier », « sangria », « Blutorange » ne sont pas du sang). Build sans avertissement, vocabulaire conforme.
- Fiche Whiskas Peixe ao Molho (données réelles, ingrédient ouvert) et page Méthode capturées en 390 et 1280 px : texte et source affichés, couleur marron (origine animale), rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité à un ingrédient et aux mots des allergies, relecture complète prévue le 30/12).
### Décisions
- Le rôle de liant du plasma dans les pâtées n'est pas écrit : le règlement 68/2013 ne le dit pas, on ne l'affirme pas.
- « Sang » seul suffit, pas « blood » seul (« blood orange »).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 4 h 05 (séance programmée de 3 h 49) — Anciens numéros E reconnus, numéro E inconnu affiché
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 1 h 03 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 2 841 fiches parmi les plus scannées en France, Allemagne, Royaume-Uni, Italie, Espagne, Belgique et Pologne (Open Pet Food Facts), 967 avec une liste. En France, seulement 66 lignes inconnues sur 2 774, presque toutes du texte mal lu sur les photos.
- « Vitamine D3 (E671) » (Physyo, et un aliment tchèque) et « E562 (sépiolite) » (Goldfish) : anciens numéros européens que l'appli ne connaissait pas.
- **Défaut de fiabilité** : un numéro E inconnu n'était dit nulle part. La fiche affichait « Rien à signaler parmi celles indiquées » sans le citer, et la note n'était pas limitée, alors qu'un ingrédient inconnu, lui, la limite à 74/100.
### Fait (méthode 2.51-provisoire)
- `ingredients.js` : E 672 (vitamine A), E 670 et E 671 (vitamine D), E 562 (sépiolite) et E 563 (argile sépiolitique) ajoutés aux entrées existantes. Source vérifiée mot à mot : directive 70/524/CEE, annexe I, sections H et L, version consolidée de 1994 sur legislation.gov.uk.
- Numéro E inconnu : cité dans « Ce qui a été ajouté » (« Ce numéro n'est pas dans notre liste, ou il a été mal lu sur l'étiquette »), dans les points de vigilance et dans l'analyse pour l'animal, et la note ne dépasse pas 74/100, comme pour un ingrédient inconnu (`composition.js`, `engine.js`, `fiche-points.js`, `pour-animal.js`, textes dans `rules.js`).
- `rules.js` : version 2.51 et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 2 841 fiches, sans profil, chien et chat : aucune note, aucune alerte ne change. Une seule fiche touchée (Purina chat stérilisé saumon, déjà sans note) : « E390 », sans doute une quantité mal lue, est maintenant citée.
- 741 tests (3 nouveaux, `test/numeros-e-anciens.test.js`, dont 2 échouent sans la correction, et contrôle que « vitamine E 300 mg » et « E 50 mg » ne sont pas des numéros). Build sans avertissement, vocabulaire conforme.
- Fiches Purina (données réelles) et Goldfish, et page Méthode capturées en 390 et 1280 px : « E390 » affiché dans « Autres », rien de coupé, pas de débordement, aucune erreur. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- « Insuline (0,1 %) » dans une friandise pour chat est sans doute « inuline », mais on ne l'affirme pas : la ligne reste inconnue.
- Les additifs d'un bonbon espagnol pour humains (E100, E120, E471…) restent inconnus : le produit n'est pas pour animal et n'a pas de note.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 7 h 05 (séance programmée de 6 h 49) — Friandises connues bien rangées, croquettes ou pâtée reconnues dans plus de noms
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 4 h 12 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 823 fiches parmi les plus scannées en France, Belgique et Suisse, puis 1 092 d'Allemagne, du Royaume-Uni, des Pays-Bas, d'Espagne et d'Italie (Open Pet Food Facts). En France, 58 seulement ont une note : les autres n'ont pas de liste d'ingrédients ou ont des chiffres impossibles (souvent saisis en fraction, « 0,34 » pour 34 %). On ne corrige pas ces chiffres à leur place : ce serait deviner.
- **Défaut de fiabilité** : Whiskas Temptations, Felix Party Mix, Pedigree Schmackos, Jumbone, Markies, Whiskas Dentabits, Fido Fun Tastix et certaines Catisfactions étaient rangés avec les **aliments** et non les friandises. Temptations n'avait donc pas de note (grille des repas complets), et ces fiches ne proposaient rien, ou auraient été comparées à des repas. Même chose pour les fiches néerlandaises « Hondensnacks » et « Kattensnacks ».
- 170 des 369 aliments sans note de ce relevé n'avaient aucune proposition de produits notés, parce que le format (croquettes ou pâtée) n'était pas reconnu. Une partie avait pourtant un mot clair : « en sauces », « barquette », « Mijotés », « Trockenfutter », « crocchette », « Nassfutter », « droogvoer ».
### Fait
- `rules.js` : gammes de friandises et mots « hondensnack(s) », « kattensnack(s) » ajoutés à `familyWords.friandises`. Méthode 2.52-provisoire et entrée dans l'historique de la page Méthode.
- `rules.js` : nouveaux `formatParMots` (croquettes ou pâtée d'après le nom, pour ranger et proposer, jamais pour noter), repris de `recherche.js` où ils étaient en dur, avec les pluriels et les mots ci-dessus.
### Vérifié
- Avant / après sur les 1 915 fiches, sans profil, chien et chat (allergie poulet) : 33 fiches passent d'aliment à friandise, toutes de vraies friandises. Une seule note change : Whiskas Temptations, sans note avant, 25/100 avec la grille des friandises (céréales en premier, que des catégories, pas de quantités). Aucune alerte ne change. Format : 12 fiches gagnent un format, toutes vérifiées une par une (dont « Whiskas Blik Brokjes in saus » = pâtée).
- 748 tests (7 nouveaux, `test/format-mots.test.js` et `test/gammes-friandises.test.js`, en échec sans la correction). Le test Markies du 23/12 garde ses données sous un nom neutre. Build sans avertissement, vocabulaire conforme, `npm run a11y` : aucun problème.
- Fiches Chat barquette Canaillou, Whiskas Temptations, Felix Party Mix et page Méthode capturées en 390 et 1280 px : produits notés de la même catégorie affichés, rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- « filets », « morceaux », « soupe », « lait » ne disent pas le format : friandise ou aliment complémentaire possible. « Brokjes » (néerlandais) se dit des croquettes comme des morceaux en sauce : laissé de côté.
- Frolic et Regal'crok restent des aliments (ce sont des repas).
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 10 h 00 (séance programmée de 9 h 47) — Acide lactique et bisulfate de sodium reconnus
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 7 h 04 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 1 200 fiches parmi les plus scannées en Autriche, Tchéquie, Hongrie, Roumanie, Irlande, Canada, États-Unis, Mexique et Argentine (Open Pet Food Facts). Autriche, Roumanie et Irlande : presque tout est lu. Ailleurs, les lignes inconnues sont surtout du texte d'emballage ou des fautes de frappe.
- Deux additifs revenaient souvent sur les croquettes d'Amérique : « sodium bisulfate » (« bisulfate de sodium », « bisulfato de sodio ») et « lactic acid ». Ils étaient comptés comme des ingrédients inconnus, sans explication.
### Fait (méthode 2.53-provisoire)
- `ingredients.js` : « Acide lactique (E270) » (règle l'acidité et aide à conserver l'aliment) et « Bisulfate de sodium » (un sel acide autorisé en Europe comme additif pour les animaux de compagnie), dans plusieurs langues. Garde-fous : « lactic acid bacteria », « Milchsäurebakterien » et « metabisulfite » ne sont pas ces additifs.
- `rules.js` : sources ajoutées. Acide lactique : règlement d'exécution (UE) 2022/415 (titre et considérant 4 lus sur EUR-Lex : additif technologique, conservateur ou régulateur d'acidité, toutes espèces). Bisulfate : règlement d'exécution (UE) 2015/1414 (titre lu sur legislation.gov.uk : animaux de compagnie et animaux non producteurs de denrées), renouvelé en 2024 (2024/2393, page EUR-Lex illisible, résumé lu sur la note du gouvernement norvégien). Version 2.53 et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 1 370 fiches (Canada, États-Unis, Mexique, Argentine, France, Allemagne), sans profil, chien, et chat allergique au poulet : 4 110 analyses, aucune note, aucun statut, aucune alerte ne change. Lignes inconnues : 60 → 57 au Canada, 72 → 70 aux États-Unis.
- 750 tests (2 nouveaux, `test/acide-lactique-bisulfate.test.js`, en échec sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches 0055800435200 (bisulfate) et 0052742204505 (acide lactique), données réelles, et page Méthode capturées en 390 et 1280 px : additif affiché sous « Autres » avec sa source, rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- Le rôle du bisulfate n'est pas détaillé au-delà de « sel acide » : seul le résumé du règlement de 2024 dit « régulateur d'acidité et arôme ». On n'affirme pas plus.
- « Acidificante (bisulfato de sodio) » reste inconnu : le titre « acidifiant » n'est pas lu, comme « konserveringsmiddel (kaliumsorbat) ». À traiter ensemble plus tard.
- « Canola meal » (tourteau de colza) reste inconnu pour l'instant.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 13 h 40 (séance programmée de 12 h 49) — Rôle d'un additif écrit avant son nom
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 9 h 58 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 2 269 fiches parmi les plus scannées dans 16 pays (France, Allemagne, Royaume-Uni, États-Unis, Espagne, Italie, Pays-Bas, Belgique, Suède, Norvège, Danemark, Pologne, Canada, Brésil, Suisse, Autriche). Seulement 384 lignes inconnues, surtout du texte mal lu sur les photos.
- Quand l'étiquette écrit le rôle d'un additif avant son nom (« konserveringsmiddel (kaliumsorbat) », « Aditivo Acidificante (Ácido Fosfórico) », « acidity regulator (citric acid) », « Säuerungsmittel (Zitronensäure) »), le rôle était compté comme un **ingrédient inconnu** (note limitée à 74/100), ou affiché comme un ingrédient (« emulsifier » décrit comme du soja, « antioxydant » décrit comme du romarin).
### Fait (méthode 2.54-provisoire)
- `rules.js` : liste `titreFonctionAdditif` (conservateur, antioxydant, acidifiant, régulateur d'acidité, émulsifiant, stabilisant, épaississant, colorant, agent d'enrobage, en plusieurs langues). Version 2.54 et entrée dans l'historique de la page Méthode.
- `composition.js` : une ligne « rôle (nom) » n'est plus un ingrédient **seulement si le nom entre parenthèses est un additif connu** (il est affiché à part, avec son explication et sa source). Rôle seul ou nom inconnu : la ligne reste un ingrédient inconnu, on ne devine pas.
- `ingredients.js` : quelques additifs déjà connus lus dans d'autres langues, sans nouveau texte : « tokoferol », « rosemary extract », « rosmarinextrakt », « ácido fosfórico », « Phosphorsäure », « Zitronensäure », « sitronsyre », « citronsyra ».
### Vérifié
- Avant / après sur les 2 269 fiches, sans profil, chien, et chat allergique au poulet : aucune note, aucun statut, aucune alerte, aucun message de compatibilité ne change. Lignes inconnues 384 → 379. Le romarin est maintenant compté comme additif sur 17 fiches américaines, comme il l'était déjà en français.
- Allergie au soja toujours signalée avec « emulsifier (soy lecithin) ».
- 754 tests (4 nouveaux, `test/role-avant-additif.test.js`, le premier échoue sans la correction). Build sans avertissement, vocabulaire conforme.
- Fiches Natuli' Green Dogs (Norvège) et Gran Plus (Brésil), données réelles, capturées en 390 et 1280 px : sorbate et acide phosphorique affichés avec leur source, plus de ligne « konserveringsmiddel » ni « Aditivo Acidificante », rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- Pas de nouvelle entrée « acidifiants » sans nom : la source (annexe I du règlement 1831/2003) n'a pas pu être lue cette séance. « Aditivo acidificante » seul reste un ingrédient inconnu.
- Règle resserrée en fin de séance : la ligne n'est retirée que si **chaque** nom entre parenthèses est un additif connu. Sinon un nom inconnu (« methylcellulose ») disparaîtrait de la fiche. Relevé refait : aucune différence sur les 2 269 fiches, 755 tests.
- Remarqué sur la fiche norvégienne : « Fortykningsmiddel » (épaississant, sans nom) est encore affiché comme un ingrédient en plus de l'additif, et « Solsikke - » garde un tiret. À traiter à une prochaine séance.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 18 h 55 (séance programmée de 18 h 49) — Additifs nommés après leur rôle, traits d'union détachés
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 13 h 01 réussi. Aucune trace de la séance de 15 h 47 dans le dépôt (pas de commit, pas d'entrée) : le point de 21 h 47 résumera tout depuis le point de 9 h 47. Phase A : il ne reste que le rapport final du 31/12.
### Constat (suite de la séance de 12 h 49)
- **Défaut de fiabilité** : « geleringsmiddel (guargummi) », « gelling agents (carrageenan) » affichaient aussi « Épaississants ou gélifiants : l'étiquette ne dit pas lesquels », alors qu'elle les nomme.
- « fortykningsmiddel (methylcellulose, karragenan, konjacgum, cellulose) » était présenté comme de la cellulose (un de ses noms), et un nom inconnu après un rôle (« épaississant (konjac) », « conservateur (xyzine) ») disparaissait de la fiche.
- « solsikke - (4 %) », « erte - og potetprotein », « Mono - And Diglycerides » : trait d'union détaché par la lecture de la photo.
### Fait (méthode 2.55-provisoire)
- `composition.js` : un rôle suivi de noms retire la mention générale du même rôle. Si un nom est inconnu, la ligne reste un ingrédient inconnu (on ne la lit plus d'après ses noms, et elle ne disparaît plus). Trait d'union détaché retiré du nom.
- `rules.js` : rôles en norvégien, danois et suédois (fortykningsmiddel, geleringsmiddel, surhetsregulerende middel…). Version 2.55 et entrée dans l'historique de la page Méthode.
- `ingredients.js` : noms d'additifs déjà connus, sans nouveau texte : « karragenan » (carraghénanes), « methylcellulose » et « carboxymethyl cellulose » (E461 et E466 étaient déjà dans l'entrée cellulose), « Johannisbrotkernmehl » (gomme de caroube).
- `ingredients.js` (second temps) : « melkebiprodukter » (et ses formes suédoise et danoise) lu comme la catégorie « Lait et produits de laiterie », « natriumtripolyfosfat » et les autres phosphates de sodium ou de potassium en norvégien et en allemand lus comme le phosphate déjà connu. Deux pâtées Kyllingpaté et Laksepaté n'ont plus de ligne inconnue (leur note ne change pas, limitée à 74/100 par les substances ajoutées non indiquées). 759 tests, fiche Kyllingpaté capturée en 390 et 1280 px, rien de coupé.
### Vérifié
- Avant / après sur 1 375 fiches parmi les plus scannées dans 10 pays (Norvège, Suède, Danemark, Allemagne, France, Royaume-Uni, États-Unis, Pays-Bas, Espagne, Italie), sans profil, chien, et chat allergique au poulet : aucune note, aucun statut, aucune alerte ne change. 6 fiches changent d'affichage, vérifiées une par une (4 Liquid Snack Europris, Natuli' Green Dogs, Utterly mutterly).
- 758 tests (3 nouveaux, `test/role-nomme-tiret.test.js`, tous en échec sans la correction). Un test du 28/12 midi utilise maintenant un nom vraiment inconnu (« methylcellulose » est connu). Build sans avertissement, vocabulaire conforme.
- Fiches Natuli' Green Dogs et Liquid Snack Kylling capturées en 390 et 1280 px : « Solsikke », « Erte- og potetprotein », plus de mention « ne dit pas lesquels », rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- « konjacgum », « kaliumlaktat », « kaliumacetat » restent inconnus : pas de source lue cette séance.
- Remarqué : la pâtée végétale Natuli propose des croquettes et des pâtées à la viande comme produits de la même catégorie. À regarder à une prochaine séance.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 28 décembre 2026, 22 h 05 (séance programmée de 21 h 47) — Vitamine E sous son nom chimique, terre de diatomées
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 18 h 59 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 413 fiches parmi les plus scannées (365 en France, le reste en Belgique, Suisse et Australie : les autres pays n'ont presque rien renvoyé). En France, les lignes inconnues sont surtout des fautes de lecture des photos.
- **Défaut de fiabilité** : la vitamine E écrite sous son nom chimique (« acétate d'alpha-tocophéryle totalement racémique ») était un ingrédient inconnu. Écrite « acétate de dl-alpha-tocophérol », elle était présentée comme un conservateur (« Tocophérols E306 à E309 »).
- « Diatomite », « protéines de légumineuses » et « herbes et épices » étaient comptés comme des ingrédients inconnus.
### Fait (méthode 2.56-provisoire)
- `ingredients.js` : formes chimiques de la vitamine E (français, anglais, espagnol, italien) lues comme « Vitamine E », et retirées des tocophérols conservateurs. « Extraits riches en tocophérols » reste un conservateur.
- `ingredients.js` : « Terre de diatomées (kieselguhr) », additif « Pour la texture » (une poudre de roche faite de silice, fait tenir l'aliment ou évite que les grains collent). « Protéines de légumineuses » rangées avec « Protéines de plantes » (une catégorie : on ne sait pas de quelle plante). « Herbes et épices » rangées avec « Herbes ou plantes ».
- `rules.js` : source EFSA (2025), avis FEEDAP sur le kieselguhr, lu sur PubMed Central (section 1.2 : déjà autorisé dans l'UE comme additif technologique, liants et anti-agglomérants, toutes espèces). Version 2.56 et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 413 fiches, sans profil, chien, et chat allergique au poulet : aucune note, aucun statut, aucune alerte, aucun message de compatibilité ne change. 3 fiches changent d'affichage, vérifiées. Sur l'une (3760080533535), la note avant plafond passe de 90 à 89 (« protéines de légumineuses » est une catégorie vague). Sa note affichée reste 74/100 (un autre ingrédient reste inconnu).
- 762 tests (3 nouveaux, `test/vitamine-e-diatomite.test.js`, 2 en échec sans la correction, le troisième garde le cas des tocophérols conservateurs). Build sans avertissement, vocabulaire conforme. Déploiement de 22 h 00 réussi.
- Fiches Lukullus bœuf charolais (4260358517094) et 3760080533535, données réelles, et page Méthode capturées en 390 et 1280 px : « Vitamines : A, D, E, C, B », terre de diatomées affichée avec sa source, rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- « Carbonate de potassium », « MSM » et « chitosan » restent inconnus : pas de source lue cette séance (le catalogue des matières premières n'a pas pu être lu jusqu'au chapitre des minéraux). Pour MSM et chitosan, il faudra aussi un texte sans allégation.
- « Marc de raisin » garde l'alerte raisin pour le chien (c'est bien du raisin). La faute « marc de raison » n'est pas corrigée : on ne devine pas.
- Fautes de frappe (« petit poids ») non corrigées : un seul produit, et « poids » a un autre sens.
- Remarqué : « Natuli' Green Dogs » (7039010574549) n'a aucune catégorie sur Open Pet Food Facts et sa composition ressemble à celle d'une saucisse végétale. Ce n'est peut-être pas un produit pour animaux. Rien n'est changé dans l'appli : on n'en est pas sûr. L'alerte oignon pour le chien reste affichée.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture finale le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 1 h 10 (séance programmée de 0 h 49) — « Produit introuvable » à tort, carbonate de potassium et MSM
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 22 h 00 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- **Défaut de fiabilité** : pendant les captures, la fiche Ydolo (6091008211288, bien présente sur Open Pet Food Facts) a affiché « Produit introuvable : le code n'est ni dans Open Pet Food Facts ni dans Open Products Facts ». Cause : quand Open Pet Food Facts ne répond pas (erreur, délai de 8 s dépassé) et qu'Open Products Facts répond « absent », l'appli affirmait que le produit n'était dans aucune des deux bases. On n'en sait rien.
- « Carbonate de potassium » (Alleva Holistic) et « MSM » (Ydolo, et une fiche sans note) étaient comptés comme des ingrédients inconnus (note limitée à 74/100).
### Fait
- `products.js` : si une base n'a pas répondu et qu'aucune n'a le produit, la recherche s'arrête sur l'erreur « base-injoignable » (fiche gardée sur le téléphone ou fiche du fabricant d'abord, comme hors connexion). `fiche.js` : écran « Base de produits indisponible. Une des bases de produits ne répond pas pour le moment. Réessayez dans quelques instants. » avec « Réessayer ». Hors connexion, l'écran « Connexion impossible » ne change pas.
- `ingredients.js` (méthode 2.57-provisoire) : « Carbonate de potassium » (un sel de potassium, apporte du potassium) et « MSM (méthylsulfonylméthane) » (un composé qui contient du soufre, fabriqué par synthèse, le même existe dans certaines plantes, « L'appli n'évalue pas l'effet annoncé », comme la glucosamine). Source vérifiée mot à mot : règlement (UE) n° 68/2013, partie C, entrées 11.5.3 « Potassium carbonate » et 13.9.1 « Methyl sulphonyl methane », sur legislation.gov.uk. `rules.js` : version 2.57 et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 993 fiches parmi les plus scannées en France, aux États-Unis, en Allemagne et au Royaume-Uni, puis sur les 3 fiches qui contiennent ces mots, sans profil, chien, et chat allergique au poulet : aucune alerte ne change. Une seule note change : Ydolo Healthy & Pure Chicken passe de 74 à 100/100 (le MSM était sa seule ligne inconnue, recette détaillée avec quantités). Alleva reste à 74 (substances ajoutées non indiquées).
- 767 tests (5 nouveaux : `test/base-injoignable.test.js`, dont 1 en échec sans la correction, et `test/carbonate-potassium-msm.test.js`). Le test des ingrédients inconnus utilise maintenant « xyzine » (le MSM est connu). Build sans avertissement, vocabulaire conforme.
- Captures 390 et 1280 px : fiche Ydolo (MSM sous « Voir le dernier ingrédient »), fiche Alleva, page Méthode, et écran « Base de produits indisponible » (Open Pet Food Facts simulé en panne) : rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- « Chitosan » reste inconnu : il n'a pas d'entrée au catalogue (cité seulement dans la description de la glucosamine). « Bicarbonate de potassium » garde l'entrée « Bicarbonate » déjà existante. « Konjacgum », « kaliumlaktat », « kaliumacetat » restent inconnus (pas de source lue).
- Remarqué : la fiche d'un aliment pour chien affiche « Taurine : le chat en a besoin dans son alimentation ». C'est exact, mais pas le plus utile sur une fiche chien. À regarder à une prochaine séance.
### Prochaine tâche
- Améliorer l'appli en attendant les retours de Chloé. Relecture indépendante complète le 30/12, rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 4 h 45 (séance programmée de 3 h 49) — Taurine selon l'espèce, alternatives d'un aliment végétal
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 3 h 37 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Fait
- **Taurine (méthode 2.58-provisoire)** : sur une fiche pour chien, la taurine affichait « Le chat en a besoin dans son alimentation ». Elle dit maintenant « Un acide aminé, autorisé en Europe comme additif pour toutes les espèces animales », source règlement d'exécution (UE) 2018/249 (titre lu sur legislation.gov.uk : autorisation de la taurine et d'autres acides aminés « as feed additives for all animal species »). Sur une fiche pour chat, le texte ne change pas (source MacDonald et al. 1984). Rôle propre à l'espèce rangé dans `ingredients.js` (`parEspece`), appliqué dans `composition.js` sur une copie (le texte général n'est jamais modifié). Entrée dans l'historique de la page Méthode.
- **Alternatives d'un aliment végétal** (point remarqué le 28/12) : un aliment pour chien ou chat dont tous les ingrédients sont lus et dont aucun n'est d'origine animale (ni graisse animale, huile de poisson, « huiles et graisses » d'origine inconnue, glucosamine) ne propose plus que des aliments dans le même cas. Valeurs dans `rules.js` (`alternatives.recetteVegetale`), fonction `recetteVegetale` dans `recherche.js`. La fiche le dit sous le titre des alternatives (« recette sans ingrédient d'origine animale »). Règle ajoutée dans « Comment nous classons ». Aucune note ne change.
### Vérifié
- 773 tests (6 nouveaux : `test/taurine-espece.test.js`, `test/alternatives-vegetales.test.js`, en échec sans les corrections). Build sans avertissement, vocabulaire conforme.
- Relevé de 325 aliments parmi les plus scannés (chien et chat, monde, France, Allemagne, Royaume-Uni) : un seul est vu comme recette végétale (Peamutt Butter, cacahuètes et huile de palme), à juste titre. Aucun aliment à la viande pris pour végétal.
- Captures 390 et 1280 px : fiche Ultima Mini Senior (taurine avec sa nouvelle source), fiche Peamutt Butter (plus d'aliments à la viande proposés), page « Comment nous classons » : rien de coupé, pas de débordement. Pas de relecture indépendante (changements limités, relecture complète prévue le 30/12).
### Décisions
- La règle végétale ne vaut que pour les aliments pour chien et chat : pour un lapin ou un rongeur, presque tout est végétal, et une friandise végétale (bâtonnet à mâcher) n'est pas forcément choisie pour cela.
- Les étiquettes « vegan » d'Open Pet Food Facts ne sont pas utilisées : remplies par les contributeurs, parfois fausses (une friandise « goût saumon » marquée vegan).
- Natuli' Green Dogs ne change pas : deux lignes restent inconnues (« fortykningsmiddel », « surhetsregulerende middel »), on ne sait donc pas si la recette est végétale.
### Prochaine tâche
- Relecture indépendante complète de l'appli déployée le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 7 h 40 (séance programmée de 6 h 49) — Relecture indépendante anticipée et corrections (méthode 2.59-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 6 h 08 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Relecture indépendante
Pour arriver au 30/12 avec moins de défauts, j'ai lancé dès aujourd'hui un sous-agent qui n'a pas écrit le code. Mission : tester l'appli comme un utilisateur sur mobile (390 px), avec création de compte, profil chat allergique au poulet, profils lapin et chien, 25 produits de toutes espèces et familles, tous les écrans, pages légales, vocabulaire. Il a testé la version construite locale : le site GitHub Pages et Supabase ne sont pas joignables depuis la machine de travail. Il n'a trouvé aucun mot interdit, aucun point-virgule, aucun débordement, et les mentions sont sur toutes les fiches. Il a relevé 15 points.
### Corrigé (et vérifié)
- **Grave, profil de l'animal** : la touche Entrée du clavier (« OK » sur téléphone) enregistrait le profil dès l'étape 1. L'âge et les allergies n'étaient jamais demandés. Entrée passe maintenant à l'étape suivante. Vérifié avec Playwright : après Entrée, « Étape 2 sur 4 ».
- **Fiabilité, litière** (3596710547340, « 88 % bois résineux ») : 100/100 « Excellent » et « Rien à signaler » alors que la fiche ne dit pas de quoi sont faits les 12 % restants. Une litière dont la composition donnée fait moins de 95 % est limitée à 74/100, et le parfum n'est plus « Rien à signaler » (« Le reste (12 %) n'est pas décrit »). Valeur dans `rules.js` (`litter.partConnueMin`).
- **Contradiction, huiles essentielles** (3760080533535) : l'encadré du chat les signalait, mais la note était limitée pour « un ingrédient que nous ne connaissons pas : Huiles essentielles ». Elles sont maintenant reconnues dans un aliment comme un nom vague (on ne sait pas lesquelles). Source PDSA, celle déjà utilisée pour l'encadré. Une huile nommée (« huile essentielle de romarin ») n'est pas prise pour cette catégorie. La fiche passe de 74 à 88/100.
- **Allergies** : un chat allergique au poulet qui scanne un aliment pour chien au poulet ne voyait que « destiné au chien ». L'allergène est maintenant dit aussi quand le produit est fait pour une autre espèce, ou quand on ne sait pas pour quelle espèce. Rien de rassurant (« absent ») n'est dit dans ce cas.
- **Mots étrangers en rouge** : « Løk — Signalé comme toxique pour le chien ». Le titre devient « Løk (oignon) » (ail, oignon, poireau, ciboulette, échalote, raisin, dans les langues déjà reconnues). Le texte garde le mot lu sur l'étiquette.
- **Produit pour humains** : « Burrata in foglia » (8002626020013), rangé par erreur dans Open Pet Food Facts, avait une fiche complète. Quand toutes ses catégories sont des catégories humaines et que son nom n'évoque aucun animal, la fiche dit « Pas un produit pour animal ? », comme pour Open Products Facts. Le texte nomme maintenant la bonne base.
- Même libellé « Produit sans nom » sur la fiche, l'historique, les favoris et le comparateur.
- Mes animaux : la race est écrite en gris, et non plus dans le brun des points de santé. « Nu ou presque » n'est plus proposé pour un lapin. Intro, écran 3 : titre « Pour votre animal » au lieu de « Recommandations ».
- Rappels : « Réessayez avec une connexion internet » seulement hors connexion, sinon « La liste ne répond pas pour le moment ».
- Classements : un rayon sans produit n'a plus de flèche et ne s'ouvre plus.
- Page Méthode : version 2.59-provisoire et entrée dans l'historique.
### Vérifié
- Avant / après sur 1 782 fiches parmi les plus scannées (France, Belgique, Suisse, Pologne, Portugal, Autriche, Irlande, Canada), sans profil, chien, chat allergique au poulet, lapin. Aucune note, aucun statut, aucune alerte ne change. Seul changement : 156 analyses « chat allergique au poulet » sur des produits d'une autre espèce ou d'espèce inconnue gagnent la ligne « Ses allergies ».
- 780 tests (7 nouveaux, `test/relecture-29-12.test.js`, dont 4 en échec sans les corrections). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : litière Auchan, Natuli' Green Dogs, Ydolo, Burrata, classements, profil lapin étape 2, Mes animaux. Rien de coupé, pas de débordement.
### Non retenu (vérifié ou décidé)
- « L'aide renvoie vers une option qui n'existe pas » : faux. « Compléter la fiche avec mes photos » est bien dans « Un problème sur ce produit ? » des fiches sans note (vérifié avec Playwright sur 5425007388084).
- Rappels et classements presque vides : le fichier des rappels et les bases des classements sont fabriqués au déploiement, ils manquent seulement dans la version locale testée.
- Texte parasite pris pour un ingrédient (« Hupple www.hupple.com… », fautes de lecture des photos) : la fiche reste sans note, ce qui est honnête. Correction plus profonde à étudier plus tard.
- Noms d'ingrédients étrangers dans « Ce qu'il y a dedans » (« Rapsolje », « Fresh anchovies ») : à traduire progressivement, pas cette séance.
- Source O'Connell et al. (2026) sur les bois résineux : je n'ai toujours pas pu la relire (page refusée par l'outil de lecture). Rien de plus ne lui est attribué.
### Questions pour Chloé (non bloquantes, au rapport du 31/12)
- Tant que le paiement Premium n'est pas ouvert, personne ne peut enregistrer un deuxième animal (1 profil en gratuit, cahier des charges). Faut-il l'autoriser jusqu'à l'ouverture du paiement ?
- « Mon compte » ne permet pas de modifier son prénom, son nom ou son e-mail (le mot de passe passe par « Mot de passe oublié »). À ajouter avec le module PrestaShop (phase B) ?
- Une croquette de supermarché (3222270494083) a 98/100 : la note mesure surtout la clarté de l'étiquette et l'analyse. La page Méthode le dit, la fiche non. À regarder ensemble.
### Prochaine tâche
- Relecture indépendante complète le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.
- Déploiement de 7 h 36 (dernier commit de la séance) réussi.

## 29 décembre 2026, 10 h 15 (séance programmée de 9 h 47) — Nom français des ingrédients écrits dans une autre langue, caramel colorant, sucres (méthode 2.62-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 7 h 36 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Point laissé par la relecture de 7 h 40 : sur une étiquette étrangère, « Ce qu'il y a dedans » affichait « Rapsolje » ou « Chicken broth » sans dire ce que c'est.
- Relevé de 413 fiches (Norvège, Allemagne, France, Royaume-Uni, et les fiches d'Open Pet Food Facts qui citent du caramel). En montrant le nom français, des lignes mal reconnues sont apparues : « chicken broth » et « bouillon de poulet » lus comme de la viande, « vegetable glycerin » comme un légume, « lososovo ulje » (huile de saumon, croate) comme du cartilage, « Fleisch und tierische Nebenprodukte » comme de la viande au lieu de la catégorie, « May also contain nuts and milk » et « davon » comme des ingrédients.
- **Défaut de fiabilité** : « colorant : caramel », « Colour (Caramel) », « caramel color » étaient comptés comme du sucre ajouté (« Contient du sucre ajouté : caramel. », points retirés). Le caramel cité comme colorant est un additif colorant.
- **Incohérence** : « Various sugars » (anglais) était lu comme un sucre précis, alors que « sucres » (français) est la catégorie d'étiquetage. Même étiquette, deux notes différentes.
### Fait
- `normalize.js` : langue de la liste d'ingrédients (`ingredientsLang`, d'après la base : liste française, ou langue de la fiche). `composition.js` et `fiche-blocs.js` : quand la liste n'est pas en français, le nom français de l'entrée reconnue est écrit à côté du mot lu, en maigre (« **Rapsolje** (huile végétale) », « **Chicken broth** (bouillon) »), avec l'attribut `lang` pour les lecteurs d'écran. Rien n'est ajouté pour une liste française, une langue inconnue, un ingrédient inconnu, une catégorie (déjà traduite), ou si le mot lu partage un mot avec le nom français.
- `ingredients.js` : bouillon placé avant les viandes et poissons, « vegetable glycerin » lu comme glycérine, « lososovo ulje » et « riblje ulje » comme huile de poisson, « various sugars » et « verschiedene Zuckerarten » comme la catégorie « sucres ». Motif `caramelColorant` (caramel cité comme colorant) : retiré avant la recherche des sucres ajoutés (fiche et règle « diabétique » du profil), affiché comme « Colorant » avec les substances ajoutées (source : règlement (CE) n° 1831/2003). Le caramel seul (« poulet, riz, caramel ») reste un sucre : on ne devine pas.
- `rules.js` : « Fleisch und tierische Nebenprodukte » (et « pflanzliche Nebenprodukte ») lus comme les catégories, « Oils », « Öle », « aceites » seuls comme la catégorie « huiles et graisses » (comme « huiles » seul en français), titre « acids (…) » reconnu. `composition.js` : « may also contain », « davon … » et le renvoi « *Chunk typically 40% of product » ne sont plus des ingrédients.
- Page Méthode : versions 2.60, 2.61 et 2.62-provisoire, chacune avec son entrée dans l'historique.
### Vérifié
- Avant / après sur les 413 fiches, sans profil, chien, et chat allergique au poulet : aucun statut ni aucune alerte ne change. Une seule note change : la friandise Bakers Whirlers (7613036968829, « Various sugars ») passe de 51 à 49/100 (Bon → Médiocre). C'est la note qu'elle a avec la même étiquette écrite en français (vérifié par un test).
- 793 tests (13 nouveaux : `test/nom-francais.test.js`, `test/caramel-colorant.test.js`, tous en échec sans les corrections). Un test existant (`etiquettes-americaines`) attendait « various sugars » lu comme un sucre précis : il attend maintenant la catégorie. Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : aliment norvégien pour chat Vetivo (7032069725986, 11 ingrédients avec leur nom français), Chicken broth (5060605830018), friandise australienne au caramel colorant (9319185009700), Whiskas Duo (4008429156632), Bakers Whirlers, page Méthode. Rien de coupé, pas de débordement. Déploiements des quatre commits de code réussis. Pas de relecture indépendante (changements limités, relecture complète prévue le 30/12).
### Décisions
- Le nom français montré est celui de l'entrée du glossaire (« Fiskemel (viande ou poisson déshydraté) »), jamais une traduction devinée mot à mot : c'est ce que l'appli a reconnu, et le détail « C'est quoi ? » dit la même chose.
- La langue vient de la base. Si la base se trompe (liste française marquée « de »), le pire cas est une précision en trop (« Poulet (viande) »), jamais une erreur.
- Fiches gardées sur le téléphone avant cette version : pas de nom français tant que la copie locale n'est pas renouvelée (une semaine au plus). La clé de la copie n'est pas changée, pour ne pas vider les fiches gardées hors connexion.
- Non corrigés, notés : « insuline (0,1 %) » sur une friandise (sans doute « inuline », on ne devine pas), « Natural ingredients » dans une liste anglaise (reste inconnu), « malic acid » (pas de source lue), « Meats & Meat Co-products » lu comme viande.
### Prochaine tâche
- Relecture indépendante complète de l'appli déployée le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 13 h 00 (séance programmée de 12 h 49) — Rein, rate et os dans d'autres langues (méthode 2.63-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de 10 h 12 réussi. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 1 416 fiches parmi les plus scannées (Royaume-Uni, États-Unis, Espagne, Italie, Pays-Bas, Pologne) et décompte des lignes inconnues. La plupart sont du texte parasite lu sur les photos (« Keep apart from food », phrases publicitaires).
- « Kidney », « Spleen », « Bone » (aliment cru britannique), « ground bone », « Nieren », « Milz », « riñones », « bazo » étaient comptés comme des ingrédients inconnus, alors que « rein », « rate » et « os » sont reconnus en français.
- **Défaut de fiabilité** : « British & Irish Farmed (Beef 23 %, Chicken 16 %, Lamb 11 %, Kidney 5 %) » aurait été lu comme des abats (l'abat cité en dernier passait avant la viande citée en premier). « Dried Herbs (Parsley, …, Glucosamine) » était lu comme de la glucosamine.
### Fait
- `ingredients.js` : rein et rate en anglais, allemand et espagnol ajoutés aux abats. « Bone », « bones », « ground bone », « organic beef bones » lus comme « Peau, os ou tendon » (seulement quand la ligne n'est que de l'os : « Duck with Ground Bone » reste de la viande, « bone broth » reste un bouillon, « bone meal » et « bone marrow » restent inconnus, on ne devine pas). Texte de l'entrée rendu juste aussi pour un os dans un aliment cru : « Une partie d'animal : peau, os, oreille, tendon… », « Apporte des protéines. » (avant : « à mâcher… s'use en mâchant »).
- `composition.js` : un nom inconnu suivi d'une parenthèse est lu d'après le premier élément de la parenthèse, avant le texte entier.
- `rules.js` : version 2.63-provisoire et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 1 416 fiches, sans profil, chien, et chat allergique au poulet : aucune note, aucun statut, aucune alerte, aucune compatibilité ne change. 7 fiches changent d'affichage, vérifiées une par une (Butchers Grain Free : « British & Irish Farmed (viande) » et une ligne en double en moins, Duck with potato : « Dried Herbs (plante) », aliment cru Durham, Human Grade Food, organic beef bones, Mega Chewy Duck Twist pour le nouveau texte).
- 797 tests (4 nouveaux, `test/abats-os-langues.test.js`, 3 en échec sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`). Déploiement de 5686ba8 réussi.
- Captures 390 et 1280 px regardées : aliment cru Durham (5060027592532), Butchers (5011792008889), page Méthode. Rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- « Mono- and diglycerides of fatty acids » (E471) reste inconnu : je n'ai trouvé que les avis de l'EFSA sur son usage dans l'alimentation humaine, pas de source lue sur son autorisation pour les animaux.
- « Natural ingredients » reste inconnu : ce n'est pas une catégorie légale, on ne sait pas ce que c'est.
- Fiches sans catégorie qui semblent humaines (« Energy Drink », « Taco Seasoning Mix ») : elles restent « Pas de note », on ne devine pas d'après le nom.
- La ligne « (70% Meat, 10% Bone, 10% Offal, 30% Heart) » de l'aliment Durham reste lue comme des abats (inchangé, l'étiquette elle-même est incohérente : 120 %).
### Prochaine tâche
- Relecture indépendante complète de l'appli déployée le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 16 h 40 (séance programmée de 15 h 47) — Sous-produits et graisses de volaille en anglais (méthode 2.64-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de 12 h 00 réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 508 fiches parmi les plus scannées en Australie, Nouvelle-Zélande, Royaume-Uni, États-Unis, Irlande et Canada, plus 566 fiches européennes (France, Belgique, Allemagne, Espagne, Italie, Suisse) pour contrôle.
- **Défaut de fiabilité** : « Chicken by-product meal », « poultry by-products », « Chicken and poultry co-products », « Beef by-product » étaient lus comme de la viande, donc comme un nom précis. On sait de quel animal ils viennent, mais pas quels morceaux. Des croquettes américaines avaient ainsi 88 à 92/100. « Meat by-products » seul était aussi lu comme de la viande, alors que « Meat & meat by-products » comptait déjà comme un nom flou (méthode 2.27).
- **Défaut de fiabilité** : « poultry fat », « poultry oil », « poultry tallow », « duck fat », « beef tallow » étaient lus comme de la viande (le mot « poultry » est traduit en « volaille » avant la recherche, et « volaille fat » n'était pas reconnu).
- « Colour (non-artificial) » était un ingrédient inconnu : la parenthèse dit l'origine, pas un nom.
### Fait
- `ingredients.js` : nouvelle entrée « Sous-produits animaux » pour les sous-produits d'un animal nommé (anglais et français). Elle compte comme un nom flou (« Étiquette floue »), comme une catégorie, mais le mot de l'étiquette reste affiché avec son nom français : « **Chicken by-product meal** (sous-produits animaux) ». Texte : « Des morceaux de l'animal nommé : viande, abats, os ou autres morceaux. L'étiquette ne dit pas lesquels. » Même note que la catégorie (étude Chuppava 2023). Sans animal nommé (« meat by-products », « Meats & Meat Co-products », « Meat by-product & Meat »), lu comme la catégorie « viandes et sous-produits animaux ». « Fish by-products » lu comme « poissons et sous-produits de poissons ». « By-products » tout seul reste inconnu (animal ou plante, on ne sait pas).
- Graisse, huile ou suif d'un animal nommé (anglais, et « huile de volaille ») lus comme « Graisse animale ». « Chicken liver oil » reste un abat.
- `composition.js` : drapeau `garderNom` (catégorie floue dont on garde le mot lu). Rôle d'additif suivi de « (non-artificial) » ou « (natural) » : le rôle seul est lu, avec les substances ajoutées.
- « Lucerne » (luzerne, comme le foin) et « capsicum » (poivron, comme les légumes) reconnus.
- Page Méthode : version 2.64-provisoire et entrée dans l'historique.
### Vérifié
- Avant / après sur les 1 074 fiches, sans profil, chien, chat allergique au poulet : aucune fiche européenne ne change. Aucun statut, aucune alerte, aucune compatibilité ne change. 5 notes changent, toutes des croquettes américaines dont le premier ingrédient est un sous-produit : 92 → 86, 91 → 82, 89 → 80, 88 → 77. Toutes restent « Excellent ». Les autres changements sont des noms affichés (sous-produits, graisse de volaille sur 20 fiches australiennes et thaïlandaises, colorant).
- 805 tests (8 nouveaux, `test/sous-produits-anglais.test.js`, 5 en échec sans la correction). Un test existant ne vérifie plus le numéro exact de version (seulement son entrée dans l'historique). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : croquette chiot américaine (0030111493255, liste et points de vigilance), Purina One Australie (9300605157248, 9300605153899 : « Poultry Oil (graisse animale) », colorant avec les substances ajoutées), page Méthode. Rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture complète prévue le 30/12).
### Décisions
- L'entrée « Sous-produits animaux » n'a pas de source pour son texte : c'est une description en mots simples, qui ne dit que ce que dit l'étiquette (l'animal) et ce qu'elle ne dit pas (les morceaux). Je n'ai pas de texte légal européen qui définisse « by-product » ou « co-product ».
- Non corrigés, notés : « canola meal » (tourteau de colza) et « cassava root flour » (farine de manioc) restent inconnus, je préfère une entrée propre avec source plutôt que de les ranger dans une famille approchante. « Colour (brown HT) » reste inconnu (colorant E155, autorisation à vérifier dans le registre européen avant de le nommer).
### Prochaine tâche
- Relecture indépendante complète de l'appli déployée le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 19 h 10 (séance programmée de 18 h 49) — Allergies sur les étiquettes croates, portugaises et bulgares, sucres (méthode 2.65-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de 16 h réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 1 134 fiches parmi les plus scannées dans 18 pays peu étudiés (Croatie, Roumanie, Bulgarie, Brésil, Mexique, Pays-Bas, pays nordiques, Europe centrale, Inde, Afrique du Sud…), et 1 800 fiches européennes pour contrôle (France, Belgique, Allemagne, Espagne, Italie, Royaume-Uni, Portugal, Pologne, Suisse).
- **Défaut de sécurité, allergies** : une grande famille d'ingrédients écrite dans une autre langue (« meso i proizvodi životinjskog porijekla », « carne e subprodutos animais ») n'était pas vérifiée pour les allergies. Pour un chien allergique au poulet, l'appli pouvait écrire « Pas trouvé : du poulet » alors que l'étiquette ne dit pas de quelles viandes il s'agit. En français, la même étiquette donne bien « L'étiquette ne dit pas tout… Demandez au fabricant ». Trouvé sur des fiches hongroises et croates déjà notées.
- **Défaut de sécurité, allergies** : « pileća mast » (graisse de poulet en croate), « govedine », « ribe », et en portugais « peixe », « bovino », « suíno » n'étaient pas reconnus comme allergènes. Le croate change la fin des mots, seules quelques formes étaient dans la liste.
- **Contradiction, sucre** : « glukozni sirup » était nommé « Sucre » dans la liste des ingrédients, mais la fiche disait « Pas de sucre ajouté ». Même chose possible pour « honing », « dekstrose », « druesukker », « xylose ».
- Mots croates, portugais et bulgares courants inconnus (piletina, riža, krumpir, jetra, losos, kolagen, miúdo, milheto, feijão, vitaminas, minerais, catégories bulgares…), et « triticale » même en français.
### Fait
- `engine.js` : pour les allergies, une catégorie reconnue (quelle que soit sa langue) est vérifiée avec son nom français, comme la même catégorie écrite en français.
- `rules.js` : allergènes complétés (formes croates déclinées, portugais, bulgare). `addedSugars` aligné sur l'entrée « Sucre » du glossaire, mots affichés en français (« Sirop »). Catégories croates, bulgares et « fats and oils » ajoutées.
- `ingredients.js` : mots croates et portugais ajoutés aux entrées existantes (viande, abats, poisson, céréales, légumes, levure, collagène, graisse animale, huiles, algues, glucosamine, fibres, additifs sans nom). « Meso » seul n'est pas lu comme une viande nommée : c'est souvent l'abréviation d'une catégorie (« Meso i prer. živ. podrijetla »). « Grasa » (espagnol) reste une graisse.
- Page Méthode : version 2.65-provisoire et entrée dans l'historique.
### Vérifié
- Avant / après sur les 2 900 fiches, sans profil, chien, chat allergique au poulet, lapin, chien allergique au poulet, au bœuf et au poisson. Aucune note de fiche à liste française ne change. 7 fiches croates passent de « Pas de note » à une note (61 à 80/100). 2 notes croates baissent (74 → 69, 54 → 51) : ce sont les notes de la même étiquette écrite en français (vérifié). Changements d'allergies vérifiés un par un : 13 nouvelles alertes justes (mot présent sur l'étiquette), 8 lignes « Pas trouvé » ou « On ne sait pas » devenues « À vérifier » ou « Contient ». Aucune alerte ne disparaît.
- 814 tests (9 nouveaux, `test/croate-portugais-allergies.test.js`, 3 en échec sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`). Déploiement de ac4450b réussi.
- Captures 390 et 1280 px regardées, avec un profil de chien allergique au poulet et au bœuf : friandise croate Sport snacks (4002064500126, « À vérifier »), Salmon skin & coat (8595602508372, « Sucre ajouté : Sirop »), Chew'n snack (5400274880011, « Contient du bœuf »), page Méthode. Rien de coupé, pas de débordement. Pas de relecture indépendante (relecture complète prévue le 30/12).
### Décisions
- Pas de nouvelle entrée sans source : seuls des mots ont été ajoutés à des entrées déjà sourcées. « Regulador de acidez », « aditivo acidificante », « xilose », « triguilho », « srčenica » restent inconnus.
- Liste mal lue (« pačje meso pileće meso Pšenični protein ») : la ligne est lue d'après son premier mot, comme une liste française sans virgules.
- « Ovo » (œuf en portugais, mais « ceci » en croate) n'est pas pris seul. Seuls « ovos », « ovo em pó », « ovo desidratado », « ovo inteiro » comptent.
### Prochaine tâche
- Relecture indépendante complète de l'appli déployée le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 29 décembre 2026, 22 h 45 (séance programmée de 21 h 47) — Contrôle de santé avant la relecture du 30/12, manioc en anglais (méthode 2.66-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de 19 h réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Relevé de 2 847 fiches parmi les plus scannées dans 17 pays (France, Belgique, Allemagne, Royaume-Uni, Espagne, Italie, Pays-Bas, Pologne, Suisse, Australie, Brésil, Grèce, États-Unis, Mexique, Japon, Irlande, Suède), lues avec les mêmes champs que l'appli, plus 1 066 fiches d'autres pays (Russie, Ukraine, Serbie, Amérique latine).
- 2 274 fiches n'ont aucune liste d'ingrédients dans la base, et la plupart des autres fiches sans note n'ont pas d'analyse ou ont des chiffres impossibles (« protéines 1,1 % » sur une pâtée). C'est un manque de données, pas un défaut de l'appli : la fiche le dit et propose « Compléter la fiche avec mes photos ».
- Les lignes inconnues restantes sont presque toutes du texte parasite ou des mots isolés. Seul ajout sûr : « cassava » (manioc en anglais) était inconnu alors que « manioc » et « tapioca » sont reconnus.
### Fait
- `ingredients.js` : « cassava » ajouté à l'entrée « Amidon ou fécule » (déjà sourcée, règlement (UE) n° 68/2013). `rules.js` : version 2.66-provisoire et entrée dans l'historique.
### Vérifié
- Avant / après sur les 2 847 fiches : aucune note, aucun statut, aucune liste ne change.
- 816 tests (2 nouveaux, `test/manioc-anglais.test.js`). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`). Capture 390 et 1280 px de la page Méthode : pas de débordement.
### Non retenu
- Nouvelle entrée « Tourteau » (« canola meal », « pasta de oleaginosas », « tourteau de soja ») : je n'ai pas pu relire le règlement (UE) n° 68/2013 sur EUR-Lex cette séance (page refusée par l'outil de lecture). Pas d'entrée sans source relue, ces lignes restent inconnues.
- « Yuca » seul : en espagnol c'est le manioc, mais sur les étiquettes il désigne souvent le yucca (« extracto de yuca »). On ne devine pas.
- « Binders (derived from Beef…) » des étiquettes australiennes : liant qui peut être d'origine animale, il reste inconnu (utile pour les allergies de ne pas le ranger dans les additifs).
- Listes en russe et en ukrainien (catégories « мясо и субпродукты »…) : presque aucune de ces fiches n'a d'analyse, l'ajout ne donnerait pas de note. Plus tard si besoin.
### Prochaine tâche
- Relecture indépendante complète de l'appli déployée le 30/12, corrections, puis rapport le 31/12.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 4 h 45 (séance programmée de 3 h 49) — Relecture indépendante obligatoire du 30/12, corrections (méthode 2.67-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiement de la veille réussi. Phase A : il ne reste que le rapport final du 31/12.
### Relecture indépendante
- Un sous-agent qui n'a pas écrit le code a testé l'appli comme un utilisateur sur téléphone (390 px, quelques écrans en 1280 px) : intro, compte complet (création, connexion, mot de passe oublié, suppression), 39 codes-barres (chat, chien, lapin, rongeur, oiseau, poisson, cheval, litières, soins, jouet, antiparasitaire, codes inconnus), 3 profils, toutes les pages du menu.
- Limite : le réseau de la session refuse `greenpattes-marketplace.github.io`, Supabase et les photos des bases. Il a donc testé une construction locale du même commit (d613243). Classements, rappels, paiement et envoi d'un ajout de produit n'ont pas pu être testés pour cette raison (fichiers fabriqués au déploiement).
- Bon : parcours de compte, questionnaire, vitesse (0,25 à 1,3 s par fiche), aucun débordement, aucune erreur JavaScript, mentions présentes partout, pas de mot interdit.
- Puis contre-vérification par un second sous-agent sur la version corrigée : les 7 points sont corrigés. Il a trouvé 3 nouveaux défauts, corrigés aussi (voir plus bas).
### Fait (sécurité et fiabilité)
- **Allergies, fausses alertes** : « porc 30 % (viandes 20 %…) » et « viande d'agneau » faisaient écrire « il peut y avoir du bœuf ». Le mot « viande » qui désigne un animal nommé n'est plus lu comme une viande d'origine inconnue (`sansViandesNommees` dans `engine.js`, listes dans `rules.js`).
- **Allergies, fausses assurances** : foie, abats, « huiles et graisses », facteurs d'appétence, sans animal nommé, sont maintenant « à vérifier » (ils peuvent venir du poulet ou du bœuf). Buffle, bison et yak : « Comme le bœuf, c'est un bovin… demandez à votre vétérinaire » pour un chien allergique au bœuf. On ne parle pas d'allergie croisée (pas de source lue).
- **Alternatives et besoins** : un produit dont les allergies ne peuvent pas être vérifiées (ingrédient illisible), ou dont l'analyse pour l'animal dit « Attention » ou « À vérifier » (protéines trop basses…), n'est plus proposé comme « sans alerte ».
- **Historique et favoris** : mêmes badges que l'encadré de la fiche (`badgesDe`).
- **Liste mal recopiée notée 74/100** (Purina One 7613287162151) : au moins deux parenthèses jamais refermées = texte coupé, pas de note.
- **« Conservateurs et antioxygènes : extrait de tocophérol, extrait de romarin »** : la ligne « Conservateurs : l'étiquette ne dit pas lesquels » n'est plus affichée (Atavik 3760260843812, la note de 100 était juste, l'affichage non).
- « inuline (prébiotique) » : la fonction annoncée par la marque n'est plus reprise dans « Ce que précise l'étiquette » (règl. 767/2009, art. 13).
### Fait (textes)
- Confidentialité : §6 et §7 disent maintenant que l'IA de vision (Anthropic, États-Unis) ne sert qu'à l'ajout de produit par photos. Le §4 dit que le compte reste sur le téléphone pendant la démonstration.
- CGU : 4.1 (compte de démonstration enregistré sur le téléphone), 3.5 (classements tirés des bases ouvertes et du catalogue, plus « les plus scannés »).
- Aide : le score « regarde surtout ce que dit l'étiquette » et « ne dit pas qu'un aliment est meilleur pour la santé », comme la page Méthode.
- Fiche : ingrédients inconnus dits une seule fois quand la note est limitée pour cette raison. « Nom repris tel quel de la fiche en polonais » au lieu de « Nom d'origine, en polonais ». Litière : « La matière de la litière n'est pas indiquée » (encadré, onglet, sources). « Il manque » ne cite que ce qui manque vraiment. Alternatives : la fiche dit quand elle ne sait pas s'il s'agit de croquettes ou de pâtée (et la page « Comment nous classons »).
- « Stérilisée » pour une femelle dans « Besoins ». Yucca « Ajouté ». Fruit : plus de « souvent en petite quantité ». Code-barres fait de zéros refusé.
- `scripts/shots.mjs` : variable `PROFIL` pour les captures avec un animal enregistré.
### Vérifié
- Avant / après sur 1 001 fiches parmi les plus scannées (France, Belgique, Allemagne, Royaume-Uni, Espagne, Italie, Pays-Bas, Pologne, Suisse), sans profil, chat allergique au poulet, chien allergique au bœuf, au blé et au poisson, lapin : aucune note ne change, aucune liste de substances ajoutées ne change. 49 lignes d'allergies changent : presque toutes ajoutent « huiles et graisses » ou « foie » à une ligne déjà « à vérifier ». 3 verdicts changent, vérifiés un par un (« Viande de poulet » ne fait plus croire à du bœuf, etc.).
- 827 tests (11 nouveaux, `test/relecture-30-12.test.js`, 6 sur les 7 premiers en échec sans les corrections). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées avec un chien allergique au bœuf et au blé, puis une chatte stérilisée allergique au poulet : Atavik au buffle, Ultra Premium Direct, Purina One, Pro Plan, litière Top Budget, Confidentialité, Aide. Rien de coupé, pas de débordement.
### Non retenu (vérifié ou décidé)
- Propylène glycol dans une mousse pour chat (Disane) non signalé : voulu depuis la méthode 2.3. La source (21 CFR 589.1001) ne vise que les aliments du chat.
- Vitakraft Drops (4008239257888) « destiné aux rongeurs, pas à Caramel » : l'étiquette dit « pour tous les rongeurs », et le lapin n'est pas un rongeur. On suit l'étiquette.
- « Vinaigre de cidre de pomme » lu comme un fruit : pas de source relue pour une entrée « vinaigre ». À faire.
- Texte parasite d'une photo (« Additivi tecnologia ») expliqué comme un ingrédient sur une fiche sans note : connu, plus tard.
- « Antipoison » (centre antipoison) : nom officiel, gardé. Le contrôle du vocabulaire ne le refuse pas.
- Message « Un chiffre semble erroné » pour 0000000000000 : un peu inexact mais sans conséquence.
### Questions pour Chloé (non bloquantes, au rapport du 31/12)
- Les trois niveaux de l'encadré (« Attention », « À vérifier », « Nous ne pouvons pas tout vérifier ») : le relecteur trouve les deux derniers trop proches pour un non-spécialiste. Garder ou fusionner ?
- « Besoins » d'une chatte stérilisée allergique au poulet : aucun produit proposé (63 écartés car « à vérifier »). C'est prudent mais la page est vide. À regarder ensemble.
- Une friandise dont tous les ingrédients sont des catégories (Creamy 4008429170737) a 61/100 « Bon ». La règle actuelle plafonne ce cas à 74. Faut-il plus sévère ?
- Ajout de produit par photos : la confidentialité dit que les garanties du transfert vers Anthropic (États-Unis) seront précisées avant l'ouverture. Le bouton est déjà visible, l'envoi dépend de tes clés. À confirmer avec ton avocat avant l'ouverture.
### Prochaine tâche
- 31/12 : relecture indépendante finale sur l'appli déployée, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 7 h 25 (séance programmée de 6 h 49) — Vinaigre et sources du glossaire vérifiées (méthodes 2.68 et 2.69-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de la nuit réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Point noté à la séance précédente : « vinaigre de cidre de pomme » était lu comme un fruit (« Pomme »), « rice vinegar » comme une céréale. L'entrée « Vinaigre » existait mais passait après le fruit.
- **Défaut de source** : cette entrée citait le catalogue européen des matières premières (règlement (UE) n° 68/2013). Un sous-agent a relu la partie C en entier (version remplacée par le règlement (UE) 2017/1017, legislation.gov.uk) : ni « vinegar » ni « acetic » n'y figurent.
- Contrôle des autres entrées qui citent ce catalogue (25 points vérifiés dans le texte) : MSM (13.9.1), yucca (7.12.1), chondroïtine (13.12.2), glucosamine (13.2.8), collagène (9.10.1), gélatine (9.12.1), farine de plumes (9.11.1), cretons (9.13.1 « Greaves »), insectes (9.16), pulpes de fruits (5.4, 5.13, 5.22), carotte et épinard (4.3, 7.11.1), chicorée et inuline (4.4), FOS (4.1.14), produits de boulangerie (13.1.1), maltodextrine (13.3.6), algues (7.1), glycérine (13.8), propylène glycol (13.11.1), sels de potassium (11.5), bicarbonate (11.4.2), lin (2.8.1), alpiste (5.8.1), foin et luzerne (6.6.1, 6.10.1), herbes (13.1.9). Tout y est. Seuls manquent par leur nom, dans des entrées qui regroupent plusieurs ingrédients : chia (entrée « lin »), MOS (entrée « fibres spéciales »), fléole, et les baies comme la canneberge (le catalogue parle de pulpes de fruits). Gardé : la source vaut pour l'entrée, pas pour chaque mot.
### Fait
- `ingredients.js` : « Vinaigre » placé en tête du glossaire (vinaigre, vinegar, aceto, Essig, azijn, vinagre), sans source (on ne cite plus un texte qui ne le dit pas). Commentaire dans le code.
- Mots ajoutés à des entrées déjà sourcées, trouvés sur des fiches espagnoles et allemandes : « gelatina », « jarabe de glucosa », « aromas », « pectina », « Citronensäure ».
- `rules.js` : versions 2.68 et 2.69-provisoire, entrées dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 669 fiches parmi les plus scannées (France, Allemagne, Italie, Espagne, Pays-Bas, Royaume-Uni, Belgique) et toutes les fiches des deux bases marquées « vinegar », sans profil, chatte allergique au poulet, chien allergique au bœuf, au blé et au poisson : aucune note, aucun statut, aucune alerte, aucune compatibilité ne change. 4 fiches changent d'affichage (vinaigre, mots espagnols), vérifiées.
- 833 tests (6 nouveaux, `test/vinaigre.test.js`, 4 en échec sans la correction du vinaigre). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : Freshpet small dog chicken (0627975012045, ligne « Vinegar (vinaigre) » ouverte, sans source affichée), fiche espagnole hors animaux (8402001021374), page Méthode (version 2.69). Rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture finale le 31/12).
### Non retenu
- « Farbstoff (Pflanzenkohle) » (E153) et « Überzugsmittel (Carnaubawachs) » (E903) restent inconnus : autorisation pour les animaux non relue dans le registre européen des additifs.
### Prochaine tâche
- 31/12 : relecture indépendante finale sur l'appli déployée, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 10 h 10 (séance programmée de 9 h 47) — Tourteaux de soja, de colza et de tournesol (méthode 2.70-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de la nuit réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Point noté le 29/12 : « canola meal » était inconnu. En regardant de plus près, **défaut d'explication** : « tourteau de colza », « tourteau de tournesol », « sunflower meal », « rapeseed meal » étaient lus comme une « Graine riche en huile, apporte surtout des graisses ». C'est faux : un tourteau est ce qui reste de la graine après qu'on en a retiré l'huile. « Soybean meal » et « tourteau de soja » étaient lus comme une graine de soja entière, et « Sojaextraktionsschrot » ou « Rapskuchen » étaient inconnus.
### Source relue
- Un sous-agent a relu le catalogue européen des matières premières (règlement (UE) n° 68/2013 modifié par le règlement (UE) 2017/1017, copie FAOLEX, partie B relue aussi sur legislation.gov.uk) : 2.14.2 « Rape seed, expeller » et 2.14.3 « Rape seed meal », 2.18.2 et 2.18.3 (soja), 2.19.2 et 2.19.3 (tournesol) : « Product of oil manufacture, obtained by pressing / by extraction », avec déclaration des protéines brutes. Le mot « canola » n'y figure pas (c'est une variété de colza).
### Fait
- `ingredients.js` : entrée « Tourteau (graine sans son huile) », groupe « Protéines de plantes », source catalogue européen : « Ce qui reste des graines de soja, de colza ou de tournesol quand on en a retiré l'huile. Apporte surtout des protéines. » Seules ces trois graines sont lues (lin, coton, palmiste non relus : « linseed meal » reste au lin, les autres restent inconnus).
- `rules.js` : version 2.70-provisoire et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 1 519 fiches parmi les plus scannées (France, Allemagne, Royaume-Uni, États-Unis, Espagne, Italie, Pays-Bas, Pologne, Belgique) et les fiches marquées « soybean meal », sans profil, chien allergique au soja et au bœuf, chatte stérilisée allergique au poulet, lapin : aucune note, aucun statut, aucune alerte, aucune compatibilité, aucune qualité ni point de vigilance ne change. 2 fiches changent seulement le nom d'une ligne (« legumineuse » → « tourteau »). L'alerte d'allergie au soja reste sur « tourteau de soja ».
- 839 tests (6 nouveaux, `test/tourteau.test.js`). Un test existant attendait « soybean meal » en légumineuse : mis à jour. Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées avec un chien allergique au soja : Dog Chow (0017800101851, « Soybean meal (tourteau) — Apporte surtout des protéines », « Contient du soja »), page Méthode (2.70). Rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture finale le 31/12).
### Prochaine tâche
- 31/12 : relecture indépendante finale sur l'appli déployée, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 13 h 20 (séance programmée de 12 h 49) — Relecture des classements, badges des listes, alternatives des friandises (méthode 2.71-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements du matin réussis. Phase A : il ne reste que le rapport final du 31/12.
### Relecture indépendante (complément de celle de 4 h 45)
- Ce matin, classements, rappels et Premium n'avaient pas pu être testés (fichiers fabriqués au déploiement). J'ai fabriqué les classements ici avec le script du déploiement (`scripts/classements.mjs --lire`, bases ouvertes en lecture). Le catalogue greenpattes.com et RappelConso restent inaccessibles depuis cette session (réseau), donc non testés.
- Un sous-agent qui n'a pas écrit le code a testé en 390 px (et 1280 px) : compte, profil, tous les rayons et toutes les espèces des classements, 16 fiches ouvertes depuis les listes, favoris, Premium, CGV, Mon compte, suppression du compte, codes-barres variés.
- Bon : tri par note juste partout, note identique entre liste et fiche sur les 16 fiches, environ 1 s par liste et 1,6 s par fiche, aucun débordement, aucune erreur JavaScript, mentions présentes, aucun mot interdit.
### Fait
- **Badge différent entre la liste et la fiche** : Medica Hypoallergénique n'avait aucun badge dans le classement, mais « À vérifier pour Minou » sur sa fiche (chat en surpoids). Les listes (classements, recherche) ne regardaient que la compatibilité, pas l'analyse pour l'animal. Une seule règle maintenant, `src/scoring/badges.js`, pour la fiche, l'historique, les favoris, les classements et la recherche.
- **« Aucun produit mieux noté » faux pour une friandise** : des baguettes pour oiseaux à 49/100 ne voyaient pas deux friandises à 51/100 du même rayon. Seules les baguettes écrivaient « aliment complémentaire » sur l'étiquette, ce qui les séparait des autres. Pour les friandises, on ne sépare plus que les vrais aliments complémentaires (levure, huile, plantes, sans note).
- **Soins du cheval, des rongeurs, des oiseaux** : le message « Aucun produit mieux noté trouvé dans cette catégorie » était inexact (un onguent pour sabots à 92 et un savon à 100 dans le même rayon). J'ai d'abord essayé de proposer tout le rayon, mais un shampoing proposé à la place d'un onguent n'aide personne : retiré. La fiche dit maintenant « Même espèce, même usage » et « Aucun soin du même usage mieux noté trouvé pour l'instant ».
- Huiles essentielles : « Certaines sont signalées comme toxiques pour les animaux » (avant : « sont toxiques »), comme le tableau Vocabulaire.
- `rules.js` : version 2.71-provisoire et entrée dans l'historique. Aucune note ne change.
### Vérifié
- 841 tests (2 nouveaux, `test/relecture-30-12-apm.test.js`, les 2 en échec sans la correction). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : classement Chat > Tous les repas avec un chat adulte en surpoids (badges présents sur les produits concernés), baguettes Cora 3257980617842 (les deux Kräcker à 51/100 proposés), onguent sabots humides (nouveau message). Rien de coupé, pas de débordement.
### Non retenu (vérifié ou décidé)
- Paiement Premium « Bientôt disponible » : voulu (décision notée plus haut, paiement pas encore ouvert). Le récapitulatif avant paiement reste visible à l'adresse `#/premium/souscrire`, à indiquer à Chloé dans le rapport.
- Rayon Alimentation des chevaux et oiseaux qui ouvre directement les friandises : voulu, l'onglet « Aliments » est vide et le dit.
- Onglet « Tout » d'Hygiène et soins du chat sans les litières : les litières ont un classement noté à part, avec son propre onglet. À revoir avec Chloé si elle le souhaite.
- Dog Chow : « Contient du poulet » pour « Egg and chicken flavor » (arôme). Pour un animal allergique, je garde l'alerte la plus prudente.
- « Salt », « Potassium chloride » sans traduction entre parenthèses : bien reconnus (sel, minéraux), seul l'affichage diffère. Plus tard.
### Questions pour Chloé (au rapport du 31/12, non bloquantes)
- Confirmé par ce relecteur : pour un chat en surpoids ou avec des troubles urinaires, la page « Besoins » et les alternatives sont presque toujours vides. Presque tous les aliments ont un point « à vérifier » pour ce profil, et ils sont écartés. Même un profil simple (allergie au poulet) n'a aucun produit pour « Stérilisé » (63 écartés). Proposition : montrer ces produits avec leur badge orange « À vérifier », plutôt qu'une page vide. À décider avec toi.
### Prochaine tâche
- 31/12 : relecture indépendante finale, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 16 h 30 (séance programmée de 15 h 47) — Nom français des ingrédients courts, chia et vitamine C mal reconnus (méthode 2.72-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements du matin réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Point noté à 13 h 20 : dans une liste écrite dans une autre langue, « Salt », « Water » et « Potassium chloride » restaient sans nom français. « Sel » et « eau » sont trop courts pour la règle (mots de 4 lettres et plus). « Potassium » est commun aux deux langues, donc la ligne passait pour déjà traduite.
- Le relevé avant / après a montré deux erreurs de reconnaissance déjà présentes : « Dried Trichoderma longibrachiatum fermentation extract » lu comme du chia (le mot « chia » est dans « longibrachiatum »), « L-ascorbyl-2-polyphosphate » (vitamine C) lu comme un phosphate de calcium.
### Fait
- `composition.js` : un nom français d'un seul mot de 3 lettres compte (« Salt (sel) », « Water (eau) », « Natriumchlorid (sel) »). Un mot en commun ne suffit plus si le mot lu n'est pas écrit en français et ne contient pas tous les mots du nom français (« Potassium chloride (chlorure de potassium) »). « huile de colza » dans une liste allemande reste sans ajout.
- `ingredients.js` : « chia » seulement en début de mot, et l'entrée « phosphate de calcium » ne prend plus les lignes « ascorbyl » (elles restent lues comme vitamine C par la liste des substances ajoutées).
- `rules.js` : version 2.72-provisoire et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 1 355 fiches parmi les plus scannées (Allemagne, Royaume-Uni, Espagne, Italie, Pays-Bas, Pologne, États-Unis, Belgique), sans profil, chien allergique au bœuf et au blé, chatte allergique au poulet : aucune note, aucun statut, aucune alerte ne change. 67 lignes gagnent un nom français, toutes relues (sel, eau, chlorure de potassium, carbonate de calcium, gluten de céréale, phosphate de sodium…). 2 fiches américaines changent un peu plus : l'extrait de Trichoderma est maintenant dit « nous ne connaissons pas » (au lieu de « graine de lin ou de chia »), c'est exact.
- 845 tests (4 nouveaux, `test/nom-francais-court.test.js`). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : Dog Chow (0017800101851), composition dépliée (« Salt (sel) », « Potassium chloride (chlorure de potassium) »), page Méthode. Rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture finale le 31/12, deux relectures déjà faites aujourd'hui à 4 h 45 et 13 h 20).
### Prochaine tâche
- 31/12 : relecture indépendante finale sur l'appli déployée, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 19 h 45 (séance programmée de 18 h 47) — Huiles et graisses dans les listes en néerlandais, polydextrose (méthode 2.73-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de l'après-midi réussis. Phase A : il ne reste que le rapport final du 31/12.
### Constat
- Contrôle sur 2 061 fiches Open Pet Food Facts (les plus scannées de 12 pays, plus des fiches en néerlandais) : je cherche les ingrédients reconnus par un mot trouvé à l'intérieur d'un mot plus long (comme « chia » dans « longibrachiatum » hier).
- **Défauts trouvés** : « zonnebloemolie » (huile de tournesol) lu comme une « Graine riche en huile », « zalmolie » (huile de saumon) lu comme un poisson, « gevogeltevet » (graisse de volaille) lu comme une viande. « koolzaadolie », « olijfolie », « visolie », « kippenvet », « rundervet » restaient inconnus. « Polydextrose » était lu comme du sucre (le mot « dextrose » est dedans).
- Le reste du relevé est juste : mots allemands composés (« Wildfleisch », « Hühnerleber »), « whitefish meal », « fructooligosaccharides ». « Curcumina » est lu par le mot « cumin », mais c'est la même entrée (« Plante ou extrait de plante »), l'affichage ne change pas.
### Fait
- `ingredients.js` : mots néerlandais ajoutés aux entrées déjà sourcées « Huile végétale », « Huile de poisson » et « Graisse animale ». « Polydextrose » n'est plus du sucre : il est dit « nous ne connaissons pas » (pas de source relue pour l'expliquer).
- `rules.js` : version 2.73-provisoire et entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 2 061 fiches, avec trois profils (sans profil, chatte stérilisée allergique au poulet, chien allergique au bœuf, au blé et au poisson) : aucune note et aucun statut ne change. 4 lignes de composition changent, relues, toutes justes. Un seul résultat change pour un profil : pour le chien allergique, Frosty Paws (0072554001918) cite maintenant aussi « polydextrose » parmi les ingrédients non reconnus, ce qui est exact. Un test vérifie que l'alerte d'allergie au poulet reste sur « kippenvet ».
- 849 tests (4 nouveaux, `test/huiles-neerlandais.test.js`, 3 en échec sans la correction). Build sans avertissement, vocabulaire conforme. `npm run a11y` non relancé (aucun changement d'écran).
- Captures regardées : Kivo Verse Zalm (8718858301546) en 390 et 1280 px, composition dépliée (« Gevogeltevet (graisse animale) », « Zalmolie (huile de poisson) »), et Naturo Natural Pet Food (5010708791464) en 390 px (« Zonnebloemolie (huile végétale) »). Rien de coupé, pas de débordement. Pas de relecture indépendante (changement limité, relecture finale demain).
### Non retenu
- Naturo (5010708791464) affiche « Nom repris tel quel de la fiche en anglais » alors que la liste est en néerlandais : la langue vient de la fiche de la base. Déjà comme ça avant, à regarder plus tard.
### Prochaine tâche
- 31/12 : relecture indépendante finale sur l'appli, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 30 décembre 2026, 22 h 40 (séance programmée de 21 h 47) — Ingrédient signalé marqué dans la composition (méthode 2.74-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de la journée réussis. Phase A : il ne reste que le rapport final du 31/12. Les deux relectures indépendantes obligatoires du 30/12 ont été faites à 4 h 45 et 13 h 20.
### Constat
- En préparant les captures du rapport, j'ai relu les fiches d'aliments qui contiennent une substance signalée. **Défaut d'affichage** : dans « Ce qu'il y a dedans », « ail en poudre », « aglio » ou « oignon » étaient présentés comme un légume ordinaire (« Apporte des fibres, souvent en petite quantité »), alors que la fiche signale l'ail comme toxique pour le chien plus haut. « Garlic powder » et « Garlic oil » étaient « Nous préférons ne rien en dire ». Ce n'était pas faux, mais un propriétaire pouvait lire deux messages contraires.
### Fait
- `engine.js` : une ligne de la composition qui contient une substance signalée pour l'espèce reçoit `signale` (substance, texte de l'alerte, source). Copie des lignes : la lecture partagée n'est pas modifiée. Les substances vues seulement dans le nom du produit ne marquent aucune ligne.
- `fiche-blocs.js` : la ligne affiche en rouge « Substance signalée pour le chien » (le rouge est bien réservé à ce qui ne va pas). En l'ouvrant : « Pourquoi c'est signalé ? » avec le texte et la source de l'alerte, puis « C'est quoi ? ». « À quoi ça sert ? » n'est plus affiché pour cette ligne.
- `rules.js` : version 2.74-provisoire et entrée dans l'historique de la page Méthode. Aucune note ne change (seul l'affichage de la composition change).
### Vérifié
- 854 tests (5 nouveaux, `test/ligne-signalee.test.js` : ail, oignon, raisin en français, anglais et italien, « sans ail » non marqué, rendu de la fiche, lecture partagée intacte). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées : Pro Plan Veterinary Diets HA (0038100138521, « Garlic oil » en rouge, détail ouvert), et pour le rapport de demain : accueil, Atavik au buffle avec un chien allergique au bœuf, Kivo Verse Zalm, Premium, classements. Rien de coupé, pas de débordement.
- Les classements restent vides dans une construction locale (fichiers fabriqués au déploiement) et l'adresse publique reste inaccessible depuis cette session : la relecture de demain testera une construction locale avec les classements fabriqués, comme le 30/12 à 13 h 20.
### Non retenu
- Pro Plan HA : « Guar gum salt choline chloride (sel) » est une seule ligne (virgules absentes dans la fiche de la base). Déjà comme ça avant, plus tard.
- Naturo (5010708791464) : « Nom repris tel quel de la fiche en anglais » est exact (nom anglais « Natural Pet Food » de la base). Rien à corriger.
### Prochaine tâche
- 31/12 : relecture indépendante finale, puis rapport de fin de phase A dans ce journal.
### À faire par Chloé
- Rien de nouveau.

## 31 décembre 2026, 1 h 40 (séance programmée de 0 h 49) — Relecture indépendante finale et corrections (méthode 2.75-provisoire)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements du 30/12 réussis.
### Relecture indépendante
- L'adresse publique et les fichiers du déploiement restent inaccessibles depuis cette session (réseau). Comme le 30/12, j'ai construit l'appli ici avec les classements fabriqués par le script du déploiement (bases ouvertes lues en direct). Seuls le catalogue greenpattes.com et les rappels RappelConso manquaient.
- Un sous-agent qui n'a pas écrit le code a testé en 390 px tactile et en 1280 px : intro, création du compte, questionnaire, déconnexion, reconnexion, mot de passe oublié, suppression du compte, 26 fiches (chien, chat, lapin, rongeur, oiseau, poisson, cheval, aliments, friandises, soins, litières, jouets, médicaments, produit inconnu), historique, favoris, recherche, classements, comparateur, Premium, Mes animaux, toutes les pages du menu, ajout d'un produit.
- Bon : aucun débordement, aucun texte coupé, aucune erreur JavaScript, mentions obligatoires sur toutes les fiches, aucun mot interdit, aucun point-virgule, aucune note environnementale, aucun effet santé attribué à un ingrédient. Alertes pour l'animal pertinentes.
### Fait (tout ce qu'il a trouvé et qui relève d'une correction)
- **Sources d'une autre espèce** : « Pas de fibres longues en premier » du cheval citait un livre sur le lapin, le sucre des friandises du cheval, du lapin et des oiseaux citait un article sur le chien et le chat. Le cheval cite maintenant le NRC (2007), le cobaye Keeble (2023), le furet Fox et Marini (2014). Le lapin et les oiseaux citent de nouveau leur source (une erreur de code renvoyait toujours celle du chien et du chat). Quand la seule source trouvée porte sur une autre espèce (rongeur, poisson, reptile pour le sucre, sel pour les animaux autres que le chien et le chat), la fiche le dit : « Cette source porte sur le chien et le chat : nous n'en avons pas trouvé pour le rongeur. »
- **Vitamines et minéraux** : pour les animaux autres que le chien et le chat, la source est le règlement européen des additifs (CE) n° 1831/2003, plus la FEDIAF.
- **Chocolat** pour le lapin, le cobaye, le chinchilla, les rongeurs, le furet, les oiseaux et le cheval : l'avis de l'EFSA (2008) n'a pas été relu pour ces animaux. Même texte prudent que pour le chat (Merck : « touche surtout le chien, mais beaucoup d'espèces y sont sensibles », dose inconnue), note plafonnée à 49 au lieu de 10. Page Méthode mise à jour. Seule note qui change dans les classements : baguettes Cora au chocolat pour rongeurs (3257980617897), 10 → 49.
- **Contradiction** : la fiche disait que les additifs non nommés « ne comptent pas dans la note », alors que la note est limitée à 74. La fiche dit maintenant « la note ne dépasse donc pas 74/100 », comme la Méthode.
- **Médicaments et biocides** (Frontline, Seresto) : l'onglet Composition était vide. Il explique maintenant pourquoi la composition n'est pas analysée. « Méthode de notation » dit que les médicaments et biocides ne sont jamais notés (au lieu de la phrase générale).
- **Même badge partout** : « Attention pour Minou » dans l'historique, les favoris, la recherche et le comparateur, comme sur la fiche (avant : « Ne convient pas à Minou »). Aide mise à jour.
- Mention ODbL sur la page Favoris.
- Phrases plus claires : additifs non précisés (« Certaines peuvent être sur notre liste, comme du xylitol : regardez l'emballage »), huiles essentielles (phrase sans sujet), « À quoi ça sert ? » des champignons, du yucca, du citrate de zinc (« Le fabricant l'ajoute pour un effet qu'il annonce. L'appli n'évalue pas cet effet. »).
- `rules.js` : version 2.75-provisoire du 31/12 et entrée dans l'historique de la page Méthode.
### Vérifié
- 860 tests (6 nouveaux, `test/sources-especes.test.js`, plus le test du chocolat pour rongeurs mis à jour). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Avant / après sur les 254 produits des classements : une seule note change (chocolat pour rongeurs, voulu).
- Captures 390 et 1280 px regardées : chocolat pour rongeurs, friandises cheval, Frontline, Hill's, Atavik avec un chien, page Méthode, accueil, classements, Premium, Mes animaux, Scanner. Rien de coupé, pas de débordement.
- **Contre-vérification** par le même relecteur indépendant sur la nouvelle construction : les 8 points corrigés sont réglés, aucune régression. Ses trois dernières remarques : page Méthode sur le chocolat (corrigée ensuite), sel du cheval (corrigé ensuite), titre « Chocolat, chocolate » en double (laissé, voir plus bas).
### Non retenu (décisions à prendre avec Chloé, voir le rapport)
- Alternatives et page « Besoins » vides pour un animal avec un souci de santé (déjà noté le 30/12).
- Aliments diététiques vétérinaires (Hill's r/d…) notés et classés comme les autres.
- « Besoins » : un mot du nom (« maxi ») suffit à proposer un produit pour un chien de grand gabarit.
- Beaucoup de notes entre 98 et 100 parmi les croquettes : conforme à la méthode publiée, mais elle distingue peu les produits.
- Petits défauts gardés pour janvier : « Chocolat, chocolate » en double dans un titre, Frontline « Chat & Furet » présenté pour le chat seulement, litière « pour animaux familiers » présentée pour le chat, trois « Non indiqué » dans l'onglet Environnement des fiches vides, « Mon compte » sans changement de nom ou d'e-mail (viendra avec le module PrestaShop), mot de passe oublié de démonstration (remplacé par le vrai parcours du module).
- Le produit inconnu 3760999999996 a montré « Partager » et « Favori » au relecteur. Dans le code, ces boutons restent cachés quand le produit est introuvable : non reproduit.

## 31 décembre 2026 — RAPPORT DE FIN DE PHASE A
**Adresse de l'appli : https://greenpattes-marketplace.github.io/greenpattes-scan/** (à ouvrir sur téléphone, puis « Sur l'écran d'accueil » pour l'installer).
Captures du jour (390 px) : `docs/rapport-phase-a/` (accueil, fiche, classements, Premium, Mes animaux, Scanner, et la fiche en 1280 px).

### Ce qui marche (vérifié par moi et par un relecteur indépendant les 30 et 31/12)
- Intro en 3 écrans, compte obligatoire (création, connexion, mot de passe oublié, Mon compte, suppression du compte), en **version de démonstration** : le compte est enregistré sur le téléphone seulement, avec un bandeau qui le dit. Case d'accord pour les offres séparée et non précochée.
- Profil de l'animal en 4 étapes, pour 11 espèces. 1 animal en gratuit.
- Scan du code-barres par la caméra, saisie du code à la main, recherche par nom ou marque (tolérante aux fautes).
- Fiche produit dans l'ordre demandé : note /100 et mot, analyse pour l'animal, onglets Composition (ou Matières) et Environnement, qualités en vert, points de vigilance en rouge, alternatives mieux notées, Méthode de notation, sources, « Un problème sur ce produit ? », mentions obligatoires et ODbL.
- Alimentation, friandises, soins et hygiène, litières, jouets et accessoires (matières, sans note), médicaments et biocides (sans note), produits inconnus (« Ajouter ce produit »).
- Classements par rayon et par espèce, recalculés à chaque déploiement. Historique (30 scans), favoris, partage d'une fiche.
- Alertes de rappel RappelConso pour tous (liste relue chaque nuit).
- Catalogue greenpattes.com relu chaque nuit (lecture seule) : « Disponible sur GREENPATTES · Voir le produit » seulement sur le produit scanné.
- Pages : Méthode (version 2.75-provisoire, historique complet), Comment nous classons, Aide, Mentions légales, Confidentialité, CGU, CGV Premium, Contact fabricants (droit de réponse sous 15 jours ouvrés).
- Appli installable (PWA), fonctionne aussi hors connexion pour les fiches déjà vues. Accessibilité contrôlée automatiquement (WCAG 2.1 AA).

### Ce qui reste « Bientôt » dans l'appli
- **Paiement Premium** : la page Premium, les prix, les CGV et le récapitulatif avant paiement sont en place (adresse directe du récapitulatif : `#/premium/souscrire`), le bouton affiche « Bientôt disponible » tant que Stripe n'est pas branché.
- **Envoi des photos d'un produit ajouté** : le formulaire est prêt, l'envoi affiche « Bientôt disponible » tant que les secrets Supabase ne sont pas posés. Même chose pour les e-mails Brevo et l'écran de validation.
- **Reconnaissance d'un produit par photo** (décision le 4 janvier).
- **Connexion avec Google**.
- **Vrais comptes** greenpattes.com : arrivent en phase B avec le module PrestaShop.

### Ce que Chloé doit vérifier pour valider l'application
1. Sur ton iPhone (Safari) et sur un Android (Chrome) : ouvrir l'adresse, installer l'appli sur l'écran d'accueil, vérifier qu'elle s'ouvre en plein écran avec la bonne icône.
2. Faire le parcours complet : intro, création du compte, profil de ton animal, puis scanner 5 à 10 produits que tu as chez toi (dont au moins un vendu sur GREENPATTES, un soin, un jouet).
3. Sur chaque fiche : la note te paraît-elle juste, les textes sont-ils clairs pour un propriétaire, l'analyse pour ton animal a-t-elle du sens ?
4. Vérifier qu'un produit vendu sur greenpattes.com affiche bien « Disponible sur GREENPATTES » et le bon lien.
5. Relire la page Méthode, Comment nous classons, CGU, CGV Premium, Confidentialité et Mentions légales (adresse, SIRET, hébergeur, contact). Une relecture par un avocat reste conseillée avant le lancement.
6. Le design : couleurs, logo, tailles de texte, ordre de la fiche. Dis-moi ce que tu veux changer.
7. Trois décisions à prendre :
   - pour un animal avec un souci de santé (surpoids, troubles urinaires), faut-il montrer les alternatives avec un badge orange « À vérifier » plutôt qu'une liste vide ?
   - les aliments diététiques vétérinaires (Hill's r/d, Pro Plan Veterinary Diets…) doivent-ils être notés comme les autres, ou signalés « à donner sur avis vétérinaire » et retirés des classements ?
   - beaucoup de croquettes ont 98 à 100/100 : veux-tu une méthode plus sévère (par exemple sur les céréales en tête de liste), sachant que chaque nouvelle règle doit avoir sa source ?
8. Écrire ta validation (ou tes corrections) dans le journal ou par message : la phase B (module PrestaShop) ne commence qu'après.

### À faire par Chloé (rien ne bloque la validation)
- Ouvrir le compte Stripe de GREENPATTES, puis suivre `docs/premium-stripe.md` : clés Stripe et secret du webhook dans les secrets Supabase, `SUPABASE_ACCESS_TOKEN` dans les secrets GitHub.
- Pour l'ajout de produits : clé d'une IA de vision et clé Brevo dans les secrets Supabase (`docs/ajout-produits.md`), et ton accès à l'écran de validation.
- Jamais de clé dans un message : tu les poses toi-même dans Supabase et GitHub.
### Prochaine tâche
- Corrections demandées par Chloé, puis, après sa validation écrite, phase B (module PrestaShop).

## 31 décembre 2026, 3 h 55 (séance programmée de 3 h 49) — Deux petits défauts de la relecture corrigés
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de la nuit réussis. Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité, seulement deux petits défauts notés par la relecture indépendante de 1 h 40.
### Fait
- **« Chocolat, chocolate » en double** dans le titre d'une alerte : le chocolat et le cacao écrits dans une autre langue (« chocolate », « Schokolade », « cocoa », « Kakao »…) sont maintenant nommés en français dans les alertes (« Chocolat, cacao »). Les traductions vivent dans `rules.js` (`displayFrSubstances`), dans un dictionnaire à part : la lecture de la composition garde le mot d'origine, pour que « cocoa butter » reste reconnu comme du beurre de cacao (pas d'alerte). Aucune note ne change.
- **Trois « Non indiqué »** dans l'onglet Environnement d'une fiche qui ne dit rien : une seule ligne « Fabrication, origine, emballage · Non indiqué · La fiche n'en dit rien. Regardez l'étiquette. » Dès qu'un fait est donné, les autres restent listés un par un comme avant.
### Vérifié
- 864 tests (4 nouveaux, `test/petits-defauts-3112.test.js`, dont « cocoa butter » sans alerte). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées (base ouverte simulée, car elle reste injoignable depuis cette session) : fiche sans aucune information environnementale, friandise pour rongeur au chocolat. Rien de coupé, pas de débordement, aucune erreur JavaScript.
- Pas de nouvelle relecture indépendante complète : celle du jour a été faite à 1 h 40, et ces deux corrections ne touchent ni les notes ni les parcours.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, les autres petits défauts gardés pour janvier (Frontline « Chat & Furet », litière « pour animaux familiers »). Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 31 décembre 2026, 7 h 00 (séance programmée de 6 h 49) — Antiparasitaires « Chat & Furet »
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de la nuit réussis. Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité, seulement un petit défaut gardé par la relecture de 1 h 40.
### Fait
- **Frontline « Chat & Furet »** était présenté pour le chat seulement : avec un furet enregistré, la fiche disait « Ce produit est destiné au chat, pas à Filou ». Les mots « chat et furet », « chats & furets », « cat and ferret »… sont ajoutés aux produits pour plusieurs espèces (`multiSpecies` dans `rules.js`). La fiche dit maintenant « Ce produit est fait pour les furets ». Le produit reste sans note (médicament ou biocide). Aucune note ne change.
### Décision
- Litière « pour animaux familiers » présentée pour le chat : laissée telle quelle. C'est ce qui permet au classement « Litières pour chat » de montrer les 42 litières françaises étiquetées ainsi (décision du journal, ligne « un seul produit »). À revoir avec Chloé si elle le souhaite.
### Vérifié
- 866 tests (2 nouveaux dans `test/petits-defauts-3112.test.js`). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées (base ouverte simulée, toujours injoignable depuis cette session) : Frontline Combo Chat & Furet avec un furet enregistré. Rien de coupé, pas de débordement, aucune erreur JavaScript.
### Petit défaut noté pour janvier
- Sur un médicament, l'analyse pour l'animal affiche encore « Ce qu'il doit éviter · La liste des ingrédients manque ». Sans gravité, mais inutile pour un produit dont on n'analyse pas la composition.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 31 décembre 2026, 10 h 15 (séance programmée de 9 h 47) — Analyse pour l'animal d'un médicament
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Déploiements de la nuit réussis. Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité, seulement le petit défaut noté à 7 h.
### Fait
- **Médicaments et biocides** : l'encadré pour l'animal disait « Ce qu'il doit éviter · La liste des ingrédients manque : impossible à vérifier », alors que nous n'analysons jamais leur composition. Il dit maintenant « Pour un médicament ou un biocide, nous n'analysons pas la composition. Suivez la notice et demandez conseil à votre vétérinaire ou à votre pharmacien. » Le titre de l'encadré reste « Nous ne pouvons pas tout vérifier pour [nom] » (jamais « Rien de gênant » sur un produit non analysé). Texte dans `rules.js` (`substancesMedicament`). Aucune note ne change.
### Vérifié
- 867 tests (1 nouveau dans `test/petits-defauts-3112.test.js`). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées (base ouverte simulée, toujours injoignable depuis cette session) : Frontline Combo Chat & Furet avec un furet enregistré. Rien de coupé, pas de débordement, aucune erreur JavaScript.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 31 décembre 2026, 12 h 55 (séance programmée de 12 h 49) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement, vocabulaire conforme. Dernier déploiement GitHub Pages réussi (ece67b7).
- Tous les petits défauts notés par la relecture de 1 h 40 sont corrigés, sauf ceux qui attendent le module PrestaShop (« Mon compte » sans changement de nom ou d'e-mail, mot de passe oublié de démonstration). Litière « pour animaux familiers » : laissée telle quelle (décision de 7 h).
### Décision
- Pas de changement de code pour cette séance. Mieux vaut laisser à Chloé une appli stable pendant sa validation que d'ajouter des retouches sans demande.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 31 décembre 2026, 15 h 55 (séance programmée de 15 h 47) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement, vocabulaire conforme. Dernier déploiement GitHub Pages réussi (34c395a).
### Décision
- Pas de changement de code. L'appli reste stable pendant la validation de Chloé.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 31 décembre 2026, 18 h 55 (séance programmée de 18 h 47) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement (après réinstallation des dépendances avec `npm ci`, la session repartait sans `node_modules`), vocabulaire conforme. Dernier déploiement GitHub Pages réussi (cc1e855).
### Décision
- Pas de changement de code. L'appli reste stable pendant la validation de Chloé.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 31 décembre 2026, 21 h 55 (séance programmée de 21 h 47) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Le rapport de fin de phase A est déjà écrit (plus haut) : pas de nouvelle fonctionnalité.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement, vocabulaire conforme. Dernier déploiement GitHub Pages réussi (417e593).
### Décision
- Pas de changement de code. L'appli reste stable pendant la validation de Chloé.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A).

## 1er janvier 2027, 0 h 55 (séance programmée de 0 h 49) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B (module PrestaShop) attend.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement, vocabulaire conforme. Dernier déploiement GitHub Pages réussi (4de07de).
### Décision
- Pas de changement de code. L'appli reste stable pendant la validation de Chloé.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12).

## 1er janvier 2027, 3 h 55 (séance programmée de 3 h 49) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B (module PrestaShop) attend.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement, vocabulaire conforme. Dernier déploiement GitHub Pages réussi (be2738f).
### Décision
- Pas de changement de code. L'appli reste stable pendant la validation de Chloé.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12).

## 1er janvier 2027, 6 h 55 (séance programmée de 6 h 49) — Contrôle de santé
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B (module PrestaShop) attend.
### Fait
- Contrôle de `main` : 867 tests réussis, build sans avertissement, vocabulaire conforme. Dernier déploiement GitHub Pages réussi (70d3485).
### Décision
- Pas de changement de code. L'appli reste stable pendant la validation de Chloé.
### Prochaine tâche
- Corrections demandées par Chloé. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12).

## 1er janvier 2027, 10 h 15 (séance programmée de 9 h 49) — Ingrédients réels non reconnus (méthode 2.76)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Comme le prévoit le backlog, une amélioration vérifiée en attendant.
### Fait
- Open Pet Food Facts répond de nouveau depuis la session. J'ai relu les bases (505 produits des classements) et listé les ingrédients que l'appli ne reconnaît pas. La plupart sont des étiquettes mal lues (texte illisible) : il est juste de ne pas les noter. Six vrais manques limitaient à tort la note à 74/100 :
  - « substances miné­rales » écrit avec une césure invisible (copiée d'une mise en page) : la césure et les espaces sans largeur sont retirés à la lecture (`src/scoring/texte.js`) ;
  - « Oméga 3 », « Oméga 6 » (constituants analytiques) pris pour des noms commerciaux : « omega » ajouté aux exceptions (`rules.js`, `nomCommercialSauf`) ;
  - titre de rubrique « OLIGO-ÉLÉMENTS » écrit seul, comme « VITAMINES », et « potassium » seul : reconnus (`ingredients.js`) ;
  - « glycine » : un acide aminé. « lard » en tête de ligne : une graisse animale (déjà compté comme porc pour les allergies).
- Défaut trouvé en chemin : « chélate de zinc de glycine » ou « chélate de fer d'acides aminés » ajoutait « Acides aminés » aux substances ajoutées. C'est un oligo-élément : ce n'est plus compté comme acide aminé.
- Méthode **2.76-provisoire**, entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 505 produits : 7 notes remontent (74 → 91 à 99, dont la pâtée William's et les croquettes Ultima), aucune ne baisse. 7 autres fiches perdent un « Acides aminés » inventé, sans changement de note.
- 874 tests (7 nouveaux, `test/couverture-0101.test.js`, dont un vrai nom commercial toujours signalé et une vraie DL-méthionine toujours comptée à côté d'un chélate). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées, avec les vraies données cette fois : pâtée William's (96/100) et croquettes Ultima (99/100) avec un chat enregistré. Rien de coupé, pas de débordement.
- Pas de relecture indépendante complète : petite correction de reconnaissance, aucun parcours ni texte d'écran touché.
### Décisions
- « rose 0,03 % » (une recette Lily's Kitchen) laissé inconnu : on ne sait pas s'il s'agit de pétales ou d'autre chose. On ne devine pas.
- « natural ingredients » laissé inconnu : ce n'est pas un nom d'ingrédient.
- Le gros fichier principal (191 ko compressés, surtout le moteur de notation) n'est pas découpé pendant la validation : trop de changements au démarrage pour un gain faible, et le service worker le garde en cache.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12).

## 1er janvier 2027, 13 h 00 (séance programmée de 12 h 49) — Ingrédients encore inconnus, pas d'eau supposée sans repère (méthode 2.77)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Relecture des 505 produits des classements (bases ouvertes relues depuis la session). Vrais ingrédients encore inconnus, maintenant reconnus (`src/scoring/ingredients.js`) :
  - chitosane (une fibre tirée de carapaces de crustacés ou de champignons, sans effet annoncé repris) ;
  - malt et extrait de malt (céréale). Le malt peut venir du blé : ajouté aux mots de céréale imprécis (`rules.js`), donc un animal allergique au blé reçoit « à vérifier », jamais « pas trouvé » ;
  - baobab (fruit), « Früchte » et « Saaten » (allemand : fruits, graines), grit pour oiseaux (petits cailloux) ;
  - proies entières pour reptiles (souris, rats, poussins) et insectes nommés (grillons, criquets, vers de farine, vers à soie). Un poussin compte comme du poulet pour les allergies ;
  - « vit b1 » (vitamine B) et « huiles graisses » / « huiles de graisses » (faute de frappe de la catégorie légale « Huiles et graisses »).
- Défaut trouvé en chemin : pour une espèce sans repère publié (reptiles, oiseaux…), quand l'eau n'est pas indiquée, la fiche affichait un calcul « hors eau » sur une eau supposée de 10 %, faux pour des souris congelées. Cela ne comptait pas dans la note, mais c'était une affirmation incertaine. La fiche donne maintenant la valeur de l'étiquette (« Protéines : 19,9 % d'après l'étiquette »). Chien et chat : inchangé.
- Méthode **2.77-provisoire**, entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 505 produits : aucune note ne change. Les souris Blijkie reçoivent une note (74/100, plafond habituel « substances ajoutées non indiquées »), elles n'en avaient pas. Une terrine Whiskas affiche « Vitamines : B » en plus.
- 881 tests (7 nouveaux, `test/couverture-0101-midi.test.js`). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées, avec les vraies données : souris Blijkie (reptile) et croquettes Tonivet (chat). Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : petite correction de reconnaissance, aucun parcours ni écran touché.
### Décisions
- « saule 2 % » (friandise rongeur Vadigran) laissé inconnu : l'étiquette ne dit pas si ce sont des branches, des feuilles ou de l'écorce. L'écorce de saule reste reconnue à part.
- Fautes de frappe des étiquettes (« Petit poids », « Marc de raison », « extrait de thé ver ») laissées inconnues : on ne devine pas.
- Pas de source citée pour les nouvelles entrées : elles disent seulement ce qu'est l'ingrédient, sans règle pénalisante.
- Produit fait d'un seul ingrédient sans « 100 % » écrit : règle existante gardée (quantité non indiquée, plafond à 74/100).
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12).

## 1er janvier 2027, 16 h 10 (séance programmée de 15 h 47) — Mots de préparation seuls, explications d'ingrédients corrigées (méthode 2.78)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Les 505 produits des classements ont déjà été passés en revue deux fois aujourd'hui, et la base française ne donne que 18 fiches de plus. J'ai donc relu 498 fiches chien et chat d'autres pays (importations, étiquettes allemandes, anglaises, italiennes, espagnoles), que l'appli lit aussi au scan.
- **Découpage de la composition** (`src/scoring/texte.js`) : un morceau fait seulement d'un mot de préparation (« séchée », « dessucrée », « hydrolysée », « getrocknet », « dried »…) reste avec l'ingrédient d'avant. Sur la recette Belcando, « protéine de volaille, pauvre en cendres, séchée (15%) » perdait ses 15 % (partis sur un faux ingrédient « séchée »), et « hydrolysée » devenait un ingrédient animal à part. La fiche passe de 26 à 20 lignes, toutes justes.
- **Explications fausses corrigées** (visibles aussi sur des fiches françaises des classements) :
  - coquilles d'œufs : décrites comme de l'œuf qui « apporte des protéines et des graisses ». Nouvelle entrée : du calcium ;
  - pépins de raisin : décrits comme « un fruit frais ou séché ». Nouvelle entrée : les pépins, pas le fruit (toujours aucune alerte raisin, règle inchangée) ;
  - caroube : décrite comme « un légume ». Nouvelle entrée : la gousse d'un arbre ;
  - gomme de caroube (E410) : présentée comme un légume, et « locust bean gum » comme un insecte (« locust » = criquet). C'est maintenant un additif de texture, comme la gomme de guar.
- **Allergie à l'œuf** : « Eierschalen », « eggshell » donnaient « pas trouvé », alors que « coquilles d'œufs » donnait « Contient de l'œuf ». Aligné (`rules.js`).
- Mots ajoutés à des entrées existantes : Bohnenmehl, Muskelmagen, Seealgenmehl, algae, Insekten, Barsch, merlu, hake, catfish, pflanzliche Fasern, Dicalciumphosphat, turnip, saskatoon, « semi » (graines), « whole grain » (céréales sans précision), cloruro di sodio / sódico / potásico, fosfato monosodico, solfato di calcio, farro (déjà compté comme blé pour les allergies), psillio, fruttoligosaccaridi, mandioca, carnitina.
- Méthode **2.78-provisoire**, entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur 1 406 fiches (classements et fiches étrangères) : une seule note change, à la hausse (Zignature Catfish, « En cours d'analyse » → 92/100). Aucune ne baisse. 38 fiches ont des lignes de composition plus justes, relues une par une.
- 888 tests (7 nouveaux, `test/couverture-0101-apres-midi.test.js`, dont « poulet, œufs séchés » qui reste deux ingrédients et « locusts » qui reste un insecte). Un test ajusté : « ljuske jaja » (croate) est maintenant reconnu comme coquille d'œuf, plus précis que « carbonate de calcium ». Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées avec les vraies données : Belcando Adult Active (chien allergique à l'œuf) et Leonardo Huhn mit Thunfischfilet (chat allergique à l'œuf, l'alerte apparaît bien). Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : corrections de lecture de la composition, aucun parcours ni écran touché.
### Décisions
- Étiquettes en russe laissées de côté : produits quasi absents en France.
- Fautes de frappe (« mackarel », « lignocellullose », « huile de carthage ») laissées inconnues : on ne devine pas.
- « nucleotides » et « bone marrow » non ajoutés : une fiche chacun, à reprendre si on les retrouve sur des produits vendus en France.
- La liste des mots de préparation vit dans `texte.js` : c'est un outil de lecture, pas une valeur de la méthode, rien n'est noté avec.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 1er janvier 2027, 19 h 25 (séance programmée de 18 h 49) — Analyses en espagnol et en croate, ingrédients anglais (méthode 2.79)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 888 tests, build sans avertissement, vocabulaire conforme, dernier déploiement GitHub Pages réussi.
- Relecture de 588 fiches Open Pet Food Facts pas encore vues (pages 6 à 10 des chiens et chats les plus scannés dans le monde, et 88 aliments pour lapins, rongeurs, oiseaux et poissons). Presque tous les mots inconnus sont des étiquettes mal lues ou en russe et ukrainien (laissées de côté, comme décidé ce matin).
- **Constituants analytiques en espagnol** (`rules.js`, `lectureAnalyse`) : « aceites y grasas brutos », « fibras brutas » et « materia inorgánica » n'étaient pas reconnus (seul le singulier « grasa » l'était). Tout le bloc « COMPONENTES ANALÍTICOS » devenait des ingrédients inconnus (« humedad », « calcio », « fósforo »…) et la fiche n'avait pas de note.
- **Constituants analytiques en croate** : « Analitički sastav », « bjelančevine », « masti », « vlaknina », « pepeo », « udio vode » reconnus.
- **Ingrédients reconnus** (`ingredients.js`), en disant seulement ce qu'ils sont : nucléotides, DHA (un acide gras oméga 3), polydextrose (une fibre), mono- et diglycérides d'acides gras (E471, additif de texture, registre européen des additifs), baies de genièvre et racine de réglisse (plantes, comme les autres plantes de la liste).
- Méthode **2.79-provisoire**, entrée dans l'historique de la page Méthode.
### Vérifié
- Avant / après sur les 505 produits des classements : aucune note ne change. Sur les 588 fiches relues, trois aliments sans note en reçoivent une, avec des valeurs identiques à l'étiquette : Feral Cats (74/100, plafond « ingrédient inconnu » pour « prebióticos »), une friandise croate au poulet (61/100), une pâtée vendue en Roumanie et Croatie (74/100).
- 894 tests (6 nouveaux, `test/couverture-0101-soir.test.js`, dont « proteínas vegetales 10 % » qui reste un ingrédient). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées, avec les vraies données : Feral Cats súper premium et Earthborn Wild Sea Catch. Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : petite correction de lecture, aucun parcours ni écran touché.
### Décisions
- Polydextrose : le 25/12, il était laissé inconnu pour ne plus être compté comme du sucre. Il est maintenant reconnu comme une fibre (toujours jamais comme un sucre). Le test du 25/12 est adapté dans ce sens.
- « prebióticos », « ingredientes naturales » et les extraits de fermentation (Aspergillus, Trichoderma) laissés inconnus : ce ne sont pas des noms d'ingrédients précis.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 1er janvier 2027, 22 h 20 (séance programmée de 21 h 49) — Recherche : ne plus accuser la connexion quand une base refuse
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 894 tests, build sans avertissement, vocabulaire conforme, trois derniers déploiements GitHub Pages réussis.
- Relecture de l'audit du catalogue greenpattes.com (journal du déploiement de 5 h) : 457 produits, 13 notés. Les autres sont des jouets (sans note par principe), des soins dont la base n'est pas détaillée et des aliments complémentaires (sans note par principe). Rien d'anormal. Les fleurs de Bach Velbecia ont bien leurs fleurs traduites, « Urgence » reste inconnu (décision du 21/12 gardée).
- **Défaut trouvé** : depuis cette séance, Open Pet Food Facts refuse sa recherche par catégorie aux « utilisateurs non identifiés » (page d'erreur « heavy abuse from robots »). La recherche par nom utilisée par l'appli répond toujours normalement, et la lecture de nuit de GitHub a marché à 5 h. Mais si une base refusait un jour la recherche de l'appli, celle-ci aurait affiché « Hors connexion » ou « Vérifiez votre connexion internet » à un téléphone bien connecté. C'est faux.
- Correction (`src/data/recherche.js`, `src/ui.js`, écrans Recherche et « Selon ses besoins ») : quand une base répond par un refus ou une page d'erreur, l'appli dit « Base de produits indisponible. Une des bases de produits ne répond pas pour le moment. Réessayez dans quelques instants. » S'il y a des résultats du catalogue, des classements ou des fiches déjà vues, ils restent affichés avec une phrase qui le dit. Une vraie coupure de réseau garde « Hors connexion » et « Connexion impossible ».
### Vérifié
- 897 tests (3 nouveaux, `test/bases-refusent.test.js` : page d'erreur, refus 403, vraie coupure). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées, avec les bases simulées en refus : résultats avec la phrase d'explication, et message « Base de produits indisponible ». Rien de coupé, pas de débordement.
- Pas de relecture indépendante complète : message d'erreur seulement, aucun parcours ni fiche touché.
### Décisions
- Je ne contourne pas le refus d'Open Pet Food Facts (pas de faux navigateur) : ce serait contraire à leurs règles.
- À surveiller : si la lecture de nuit des classements (`node scripts/classements.mjs --lire`) est refusée aussi, la dernière liste publiée reste en place (garde-fou existant). Il faudrait alors un compte Open Food Facts au nom de GREENPATTES, que seule Chloé peut créer. Pas besoin pour l'instant.
- Pas de nouvelle version de la méthode : aucune règle de notation ne change.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 1 h 35 (séance programmée de 0 h 49) — Désodorisant pour litière présenté comme une litière (méthode 2.80)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 897 tests, build sans avertissement, vocabulaire conforme, cinq derniers déploiements GitHub Pages réussis.
- Fiches relues au téléphone avec un chat et un lapin enregistrés (désodorisant, friandises chat, mélange lapin, foin, bonbons rongeur).
- **Défaut trouvé** : le « Désodorisant pour litière » Carrefour (3270190696711, sépiolite parfumée) était présenté comme une litière (« Litière parfumée ») et ses « Alternatives mieux notées » étaient des litières (Catsan, Cocoon, Auchan…). Ce n'est pas le même usage : on ne remplace pas un désodorisant par un sac de litière.
- Correction : un produit dont le nom dit « désodorisant pour litière » (et quelques équivalents en anglais et en allemand, liste dans `rules.js`, `litter.additifWords`) garde exactement les mêmes règles que les litières (parfum, poussière, matière), mais :
  - la fiche dit « Produit parfumé » au lieu de « Litière parfumée » ;
  - il n'est comparé qu'aux autres désodorisants (« Même usage », sinon « Aucun autre désodorisant pour litière mieux noté trouvé pour l'instant ») ;
  - il n'entre plus dans le classement « Litières pour chat ».
- Une litière « désodorisante » reste une litière (test).
- Méthode **2.80-provisoire**, entrée dans l'historique de la page Méthode.
### Vérifié
- 900 tests (3 nouveaux, `test/desodorisant-litiere.test.js`). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées avec les vraies données : le désodorisant Carrefour et la litière végétale Auchan (inchangée, 100/100). Rien de coupé, pas de débordement, structure de fiche respectée.
- Note inchangée pour le désodorisant (65/100) : seule la présentation et les comparaisons changent.
- Pas de relecture indépendante complète : petite correction, aucun parcours touché.
### Décisions
- Reconnaissance par le nom seulement, avec des expressions entières : le mot « désodorisant » seul aurait fait sortir des litières « désodorisantes ».
- Le fichier principal de l'appli était à 599,8 ko pour un seuil d'avertissement de 600 ko. J'ai raccourci mon ajout plutôt que de relever le seuil, puis allégé ce fichier (voir plus bas).
- Les classements publiés ne sont pas lisibles depuis cette séance (accès réseau au site déployé refusé ici) : vérification sur les fiches, avec les bases ouvertes.
### Ensuite, dans la même séance : fichier principal allégé
- L'historique des versions de la méthode (84 entrées, 44 ko) était chargé à chaque ouverture de l'appli, alors qu'il ne sert que sur la page Méthode. Il vit maintenant dans `src/scoring/versions.js`, chargé seulement quand on ouvre cette page (et gardé par le service worker pour le hors connexion).
- Fichier principal : 600 ko → 554 ko (195 → 180 ko compressés). Ouverture de l'appli un peu plus rapide sur un téléphone lent.
- Au passage, la page Méthode affichait « Version 2.80-provisoire du 30/12/2026 » : la date n'était plus mise à jour. Elle est maintenant prise dans l'historique (02/01/2027). Un test vérifie que la version en cours y figure avec la même date.
- Vérifié : 901 tests, build sans avertissement, vocabulaire conforme, accessibilité sans problème. Page Méthode ouverte en 390 et 1280 px, « Les versions de la méthode » dépliée : 84 versions, la plus récente en tête, aucune erreur dans la page.
- Règle pour les séances suivantes : une nouvelle version de la méthode s'ajoute dans `versions.js` (plus dans `rules.js`), et `rules.date` prend la même date.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 4 h 15 (séance programmée de 3 h 49) — Bac à litière et sacs pour bac rangés avec les accessoires (méthode 2.81)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 901 tests, build sans avertissement, vocabulaire conforme, cinq derniers déploiements GitHub Pages réussis.
- Relecture d'une centaine de fiches Open Products Facts d'accessoires et de soins (litières, jouets, colliers, shampoings, gamelles, bacs).
- **Défaut trouvé** : un bac à litière (« Cat Litter Pan », 0079441004007, catégorie « Cat Litter Boxes ») et des sacs pour bac (« 10 sachet bac à litière », 3250391428946) étaient pris pour des litières. La fiche disait « En cours d'analyse » faute de matière de litière, avec l'invitation à ajouter le produit, et ils étaient traités comme des litières.
- Correction (`rules.js`, `accessoiresLitiere`, et `engine.js`, `accessoireLitiere`) : bac, maison de toilette, sacs ou sachets pour bac, pelle et tapis de litière (en français, anglais, allemand, néerlandais, espagnol) sont des accessoires : « Pas de note », matières expliquées, comme les autres accessoires. Reconnus par le nom du produit (sans la marque) ou par la catégorie. Si le nom parle encore de litière une fois ces mots retirés (« Litière agglomérante pour bac à litière »), c'est toujours une litière.
- Méthode **2.81-provisoire**, entrée dans `versions.js`.
### Vérifié
- Avant / après sur les fiches relues : seuls ces deux produits changent de famille. Aucune note ne change (ils n'en avaient pas).
- 905 tests (4 nouveaux, `test/accessoires-litiere.test.js` : bac, sacs, litière qui parle du bac, marque « World's Best Cat Litter », classement des litières). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées avec les vraies données : les deux fiches affichent « Pas de note », l'onglet « Matières » et les mentions. Rien de coupé, pas de débordement.
- Pas de relecture indépendante complète : petite correction de rangement, aucun parcours ni écran touché.
### Décisions
- « Cat Litter Packaging » (Tesco) laissé en litière : c'est l'emballage d'une litière, la fiche décrit la litière.
- Pas de purge des copies locales des classements et alternatives : un accessoire n'a jamais de note, il n'y entrait donc pas.
- Les données publiées (classements, catalogue) ne sont toujours pas lisibles depuis cette séance (accès réseau au site déployé refusé ici). Vérification sur les bases ouvertes.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 7 h 40 (séance programmée de 6 h 49) — Ingrédients italiens, allemands et espagnols reconnus (méthode 2.82)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 905 tests, build sans avertissement, vocabulaire conforme, cinq derniers déploiements GitHub Pages réussis.
- Relecture de 1 400 fiches Open Pet Food Facts modifiées le plus récemment (500 vendues en France, 300 en Italie, 300 en Allemagne, 300 en Espagne). Les fiches françaises sont presque toutes bien lues (6 mots inconnus sur 500 fiches). Les autres langues laissaient des ingrédients courants inconnus.
- **« olio », « grassi », « Fette », « grasas », « fats », « vetten », « olej », « tłuszcze » écrits seuls** (`rules.js`, `displayFrMotSeul`) : la catégorie « huiles et graisses », comme « huiles » seul en français. Les singuliers courts (« fat », « Fett ») restent de côté : ce sont aussi des constituants analytiques.
- **Ingrédients reconnus dans des entrées existantes** (`ingredients.js`), sans rien changer aux règles : « Ei » (œuf), « Wildlachs » et « baccalà » (poisson), « Karotte » et « pomodori » (légumes), « Bohne » et « Bohnenmehl » (légumineuse), « Flohsamen » (psyllium), amarante (céréale), « Euter » et « rumine » (abats), « Frischkäse » (lait), fibre et cosse de pois en italien et espagnol, huiles de carthame (italien) et de navette (espagnol), « dextrosa », « sal yodada », cassis (« Johannisbeeren »), grenade (« granada »), pissenlit (« dente di leone »), thé vert (« té verde ») et feuilles de plantes en italien (« foglie di », rangées avec les plantes, pas avec les fruits).
- Allergies : « ei » et « baccalà » ajoutés aux mots de l'œuf et du poisson, pour que la fiche qui nomme l'œuf déclenche bien l'alerte d'allergie.
- Méthode **2.82-provisoire**, entrée dans `versions.js`.
### Vérifié
- Avant / après sur les 1 400 fiches : 18 fiches perdent des ingrédients inconnus. Deux reçoivent une note : Chips di baccalà (Arquivet, 100/100, 92 % de morue) et Kulinarischer Wildlachs (Mjamjam, 74/100). Une perd 2 points : une croquette italienne, car « olio, grassi » ne disent pas quelles huiles (même règle qu'en français). Aucune autre note ne change.
- 911 tests (6 nouveaux, `test/couverture-0201.test.js`, dont l'alerte d'allergie à l'œuf pour « Ei » et l'absence d'effet annoncé dans les textes). Build sans avertissement, vocabulaire conforme, accessibilité sans problème (`npm run a11y`).
- Captures 390 et 1280 px regardées avec les vraies données et un chien allergique à l'œuf : Kulinarischer Wildlachs (alerte « Contient de l'œuf » et alerte d'espèce, produit pour chat) et Chips di baccalà. Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : petite correction de lecture, aucun parcours ni écran touché.
### Décisions
- « girofle » (clou de girofle, 0,04 % dans une friandise Canichef) laissé inconnu : son huile essentielle est déjà signalée pour le chat, et je n'ai pas de source vérifiée sur l'épice elle-même. Mieux vaut « on ne sait pas » qu'un « Rien de gênant » non prouvé.
- Laissés de côté : fautes de frappe (« araxhides », « molluschie »), mots vagues (« interiora aromatizzanti », « Distillat »), « Hals » seul (animal non nommé), et une fiche espagnole de bonbons pour humains rangée par erreur chez les animaux.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 10 h 25 (séance programmée de 9 h 49) — Émulsifiants non nommés et ingrédients d'Europe du Nord et du Portugal (méthode 2.83)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 911 tests, build sans avertissement, vocabulaire conforme, cinq derniers déploiements GitHub Pages réussis (dont le commit de 6 h 57).
- Relecture de 1 491 fiches Open Pet Food Facts modifiées le plus récemment (300 par pays : Royaume-Uni, Belgique, Pays-Bas, Pologne, Portugal). La lecture est déjà très bonne : 39 fiches sur 1 491 gardent un mot inconnu, presque toujours un morceau d'étiquette mal lu par la photo (« kcal 84/100g », « input by hadi »).
- **« émulsifiants » écrit sans nom** (« emulsifiers », « Emulgatoren », « emulsionantes », « emulsionanti ») : c'était un ingrédient inconnu. C'est maintenant une substance ajoutée non détaillée, « Pour la texture », comme les épaississants : « Aident l'eau et les graisses à se mélanger. L'étiquette ne dit pas lesquels, et c'est autorisé : vous pouvez le demander au fabricant. » Si l'étiquette les nomme (« Émulsifiants : lécithine de soja », « lécithine (émulsifiant) »), seul le nom précis reste (`composition.js`).
- **Reconnus dans des entrées existantes** (`ingredients.js`) : « herbs » et « mixed herbs » (herbes non détaillées), chicorée en allemand (« Chicoréwurzel ») et en espagnol (« achicoria »), basilic (« albahaca ») et ortie (« ortiga ») en espagnol, églantier (« rosa mosqueta », rangé en fruit comme « cynorhodon »), « Maisschrot » (maïs concassé).
- Méthode **2.83-provisoire**, entrée dans `versions.js`.
### Vérifié
- Avant / après sur les 1 491 fiches : 5 fiches perdent des ingrédients inconnus (James Wellbeloved, deux Naturo, Purina One Bifensis, Smectite Easypill). Aucune note ne change.
- 916 tests (5 nouveaux, `test/couverture-0201-matin.test.js`, dont l'absence d'effet annoncé dans le nouveau texte). Build sans avertissement, vocabulaire conforme.
- Captures 390 et 1280 px regardées avec les vraies données et un chien enregistré : Smectite Easypill (lécithine affichée seule, pas de doublon « Émulsifiants ») et Naturo (74/100, inchangé). Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : petite correction de lecture, aucun parcours ni écran touché.
### Décisions
- « maçã » (pomme en portugais) laissé inconnu : sans accents, le mot devient « maca », qui est aussi une racine du Pérou. Je ne peux pas les distinguer de façon sûre.
- « Natural ingredients » laissé inconnu. Dans certaines listes c'est un renvoi en bas de page, dans d'autres (Vitakraft, Nordic Waters) un vrai élément trop vague. L'étoile du renvoi est retirée avant la lecture, donc impossible de les séparer sans risque : mieux vaut « on ne sait pas ».
- Laissés de côté : « inositol » (pas de source vérifiée sur son statut pour les animaux, et la fiche était une boisson pour humains), « Autolysat » seul (on ne sait pas de quoi), « sauce végétarienne » (vague), fautes de lecture.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 13 h 20 (séance programmée de 12 h 49) — Recherche : les produits pour l'animal enregistré d'abord
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 916 tests, build sans avertissement, vocabulaire conforme, trois derniers déploiements GitHub Pages réussis.
- Relecture visuelle des écrans secondaires en 390 et 1280 px (accueil, compte, Premium, classements, aide, fabricants, vétérinaires, animaux, besoins, rappels, favoris, photo, CGV, recherche). Rien de coupé, pas de débordement.
- **Défaut trouvé** : avec un chien enregistré, la recherche « croquettes » affichait d'abord 18 produits pour chat, tous marqués « Attention pour Rex ». Les 4 produits pour chien n'arrivaient qu'en bas de la liste.
- Correction (`src/data/recherche.js`, `ordrePourAnimal`) : quand un animal est enregistré et que la recherche ne nomme pas d'espèce, les produits annoncés pour son espèce passent d'abord (y compris « chien et chat »), puis ceux dont l'espèce n'est pas lue sur l'étiquette, puis ceux des autres espèces. Dans chaque groupe, l'ordre reste celui des notes. Une phrase l'explique sous les filtres : « Produits pour Rex en premier, puis les autres. Dans chaque groupe, du mieux noté au moins bien noté. »
### Vérifié
- 919 tests (3 nouveaux, `test/recherche-ordre-animal.test.js` : ordre des groupes, notes jamais modifiées, rien ne bouge sans animal ou quand la requête nomme une espèce, filtres qui gardent l'ordre). Build sans avertissement, vocabulaire conforme.
- Captures 390 et 1280 px avec les vraies données et un chien enregistré : « croquettes » (produits pour chien en tête, phrase lisible) et « croquettes chat » (inchangé, pas de phrase). Rien de coupé, pas de débordement.
- Pas de relecture indépendante complète : petite correction d'ordre, aucun parcours touché.
### Décisions
- Ordre neutre envers les marques : la même règle vaut pour tous les produits, GREENPATTES compris. Aucune note ne change.
- Les produits des autres espèces restent visibles (pas de filtre imposé) : le propriétaire peut chercher pour un autre animal.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 16 h 20 (séance programmée de 15 h 49) — Espèce reconnue par la gamme : Fido, Adventuros, Dogmio, Carny, Cuni (méthode 2.84)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 919 tests, build sans avertissement, vocabulaire conforme, cinq derniers déploiements GitHub Pages réussis.
- Relecture des 300 produits les plus scannés en France sur Open Pet Food Facts (ceux que les utilisateurs verront le plus). 42 ont une note, 258 sont « Pas de note ». Ce n'est pas un défaut de l'appli : la liste des ingrédients manque (206), les taux de protéines et de graisses manquent (181), ou les chiffres sont impossibles (27, par exemple « protéines 0,35 % » pour des croquettes, sans doute 35 % saisi en fraction). J'ai laissé ces fiches sans note : deviner l'unité serait affirmer une chose dont on n'est pas sûr.
- **Défaut trouvé** : 93 de ces produits n'avaient pas d'espèce, dont des gammes qui n'existent que pour une espèce (« Fido croq mix purina », « Adventuros Nuggets », « Animonda Carny Rind + Lamm », « Versele-laga Cuni Sensitive », « Mark nuggets » de Dogmio). Avec un chat enregistré, la fiche Fido ne disait pas qu'elle est faite pour le chien.
- Correction (`rules.js`, `gammesEspece`) : Fido, Adventuros, Dogmio (chien), Carny (chat), Cuni (lapin). Même règle que Whiskas, Pedigree ou Felix : la gamme sert seulement quand la catégorie et l'étiquette ne disent pas l'espèce.
- Méthode **2.84-provisoire**, entrée dans `versions.js`.
### Vérifié
- Chaque gamme vérifiée sur Open Pet Food Facts avant l'ajout (recherche par nom) : 9 fiches Fido, 12 Adventuros, 3 Dogmio, 48 Carny, 4 Cuni, aucune d'une autre espèce. Toutes reçoivent la bonne espèce.
- Avant / après sur les 300 produits : 5 fiches reçoivent leur espèce, aucune note ne change.
- 924 tests (5 nouveaux, `test/gammes-espece-0201.test.js`, dont « l'étiquette passe avant la gamme » et Canaillou non retenu). Build sans avertissement, vocabulaire conforme.
- Captures 390 et 1280 px avec un chat enregistré : Fido croq mix (alerte « Ce produit est destiné au chien, pas à Mina ») et Animonda Carny (« Ce produit est fait pour les chats »). Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : petite correction de lecture, aucun parcours ni écran touché.
### Décisions
- **Canaillou écarté** : je le croyais réservé au chien, mais la base montre des terrines et croquettes Canaillou pour chat. Vérifier avant d'ajouter a évité une fausse alerte.
- Chappi, Perfect Fit, Friskies, Gourmet seul, Dentalife, Carnilove, Brit Care non ajoutés : pas de fiche pour vérifier, ou la marque fait plusieurs espèces selon les pays.
- Le test de la séance de 9 h 49 ne fige plus la version en cours (il vérifie que la 2.83 reste dans l'historique).
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.

## 2 janvier 2027, 19 h 40 (séance programmée de 18 h 49) — Nourriture pour poissons et tortues : petits animaux d'eau reconnus (méthode 2.85)
Aucune nouvelle demande de Chloé (journal, backlog, `docs/`, tickets du dépôt). Pas encore de validation écrite de la phase A : la phase B attend. Une amélioration vérifiée en attendant, comme le prévoit le backlog.
### Fait
- Contrôle de santé d'abord : 924 tests, build sans avertissement (après `npm ci`, les dépendances manquaient dans cette copie), vocabulaire conforme, cinq derniers déploiements GitHub Pages réussis.
- Relecture de 335 produits vendus en France sur Open Pet Food Facts, au-delà des 300 plus scannés relus à 15 h 49, et de 37 produits pour poissons et tortues. Les mots inconnus restants sont presque tous des morceaux d'étiquette mal lus par la photo.
- **Défaut trouvé** : un aliment pour poissons rouges fait d'un seul ingrédient (« Daphnies. », Carrefour, 3609231842778) affichait un ingrédient inconnu. Même chose pour les gammares, artémias, mysis et tubifex, courants dans la nourriture pour poissons et tortues.
- Correction (`ingredients.js`) : nouvelle entrée « Petits animaux d'eau » (daphnies, gammares, artémias, mysis, tubifex, en français, anglais et latin), rangée en produit animal : « De petits animaux d'eau, souvent séchés ou congelés… Apporte des protéines. » Vers de vase, larves de chironomes et « bloodworms » rangés avec les insectes (ce sont des larves d'insectes). Définition seulement, aucune règle ni point.
- Méthode **2.85-provisoire**, entrée dans `versions.js`.
### Vérifié
- Avant / après sur les 370 fiches relues : aucune note ne change.
- 929 tests (5 nouveaux, `test/petits-animaux-eau.test.js`, dont l'armoise « artemisia » pas prise pour des artémias et l'absence d'effet annoncé dans le texte). Build sans avertissement, vocabulaire conforme.
- Captures 390 et 1280 px de la fiche « Goldfish » (Daphnies) : l'ingrédient est reconnu (« 1 produit animal », « Apporte des protéines »), « Pas de note » car les taux manquent. Rien de coupé, pas de débordement, structure de fiche respectée.
- Pas de relecture indépendante complète : petite correction de lecture, aucun parcours ni écran touché.
### Décisions
- Pas de source réglementaire citée pour cette entrée : la page EUR-Lex du catalogue européen (règlement (UE) n° 68/2013) n'a pas pu être lue depuis cette séance. Le texte se limite donc à dire ce que sont ces animaux, sans renvoi à une règle, comme pour le vinaigre. À compléter quand la page sera lisible.
- Les fiches de ces produits restent « Pas de note » quand les taux de protéines et de graisses manquent : c'est le cas de la plupart.
### Prochaine tâche
- Corrections demandées par Chloé. Sinon, une autre amélioration vérifiée. Phase B seulement après sa validation écrite.
### À faire par Chloé
- Rien de nouveau (voir le rapport de fin de phase A du 31/12) : valider l'appli ou noter tes corrections.
