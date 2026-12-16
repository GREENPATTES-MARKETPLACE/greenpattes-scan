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
