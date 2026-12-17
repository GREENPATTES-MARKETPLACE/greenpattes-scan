# Backlog GREENPATTES Scan — V1 du 4 janvier 2027

Prendre toujours la première tâche non cochée. Une tâche n'est cochée que lorsqu'elle respecte la « Définition de fini » de `CLAUDE.md`.

## Étape 0 — Fondations (16–18 décembre)
- [x] Projet Vite + PWA (manifest, icônes à partir du logo GREENPATTES, service worker), scripts `dev`, `build`, `test`, `lint:textes`, `shots` (captures Playwright 390 px et 1280 px)
- [x] Déploiement GitHub Pages par GitHub Actions ; noter l'adresse publique dans `JOURNAL.md` — https://greenpattes-marketplace.github.io/greenpattes-scan/
- [x] `src/scoring/rules.js` : méthode complète et sourcée (voir `docs/cahier-des-charges.md` et `docs/cadre-juridique.md`) — grilles par famille, référentiels par espèce, additifs, substances toxiques par espèce avec source de chaque entrée, version `1.0-provisoire`
- [x] `src/scoring/engine.js` + tests : règles de sécurité (toxique pour l'espèce → alerte et score plafonné, non adapté à l'espèce, médicament non noté, additif interdit, données insuffisantes → « En cours d'analyse »), grilles des 4 familles, compatibilité avec le profil (âge, allergies), informations environnementales factuelles
- [x] `lint:textes` : script qui échoue si un mot interdit du tableau Vocabulaire apparaît dans `src/`

## Étape 1 — Le cœur (19–27 décembre)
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
- [ ] Module PrestaShop 9 `greenpattesscan` : comptes (email + mot de passe, clients greenpattes.com), profils d'animaux, favoris ; API pour l'appli (jeton signé, limitation des tentatives, CORS) ; testé sur un PrestaShop 9 local ; notice d'installation pour Chloé
- [ ] Comptes dans l'appli — **compte obligatoire** (décision du 17/12) : après l'intro, écran « Créer mon compte / J'ai déjà un compte » ; inscription (prénom, nom, e-mail, mot de passe, case CGU, **case d'accord séparée et non précochée pour les offres par e-mail, réservée aux 18 ans et plus**), connexion (mot de passe enregistrable par le téléphone), mot de passe oublié, synchronisation des profils et favoris avec le module, **suppression du compte depuis l'appli** ; tant que le module n'est pas installé : écran de compte « Bientôt » et appli utilisable ; connexion Google « Bientôt » (si Google est proposé, « Se connecter avec Apple » sera exigé sur l'App Store)
- [ ] E-mails Brevo via le module : contact créé ou mis à jour dans une liste Brevo « GREENPATTES Scan » à l'inscription (attributs : espèce, âge, besoins de l'animal, accord offres oui/non), e-mail de bienvenue ; désinscription respectée ; clé API Brevo posée par Chloé dans la configuration du module ; aucun envoi d'offre sans accord
- [x] Alternatives mieux notées : même catégorie, même espèce, triées par note uniquement
- [x] Fiche « médicament vétérinaire » sans note ; fiche « En cours d'analyse » avec invitation à ajouter le produit
- [x] Pages : Méthode (publique, sourcée), Comment nous classons, Mentions légales, Confidentialité, CGU, Contact fabricants (droit de réponse sous 15 jours ouvrés)
- [x] Historique (30 derniers scans) et favoris

## Étape 2 — Lien GREENPATTES (28 décembre – 1er janvier)
- [ ] Catalogue GREENPATTES : récupération nocturne du catalogue public de greenpattes.com (nom, marque, lien, prix) par GitHub Actions → JSON publié avec l'appli ; correspondance marque + nom
- [ ] Encart « Disponible sur GREENPATTES · Voir le produit » sur la fiche du produit scanné uniquement
- [ ] Écran « Reconnaissance par photo : bientôt » propre (décision de Chloé du 16/12 : V1 au code-barres seulement ; l'IA de vision sera décidée le 4 janvier)

## Étape 3 — Finition et vérification (2–3 janvier)
- [ ] Relecture indépendante complète par un sous-agent (parcours réel sur mobile, 20 produits variés de toutes espèces et familles), corrections
- [ ] Contrôle juridique : `lint:textes`, mentions, page Méthode, ODbL, aucune note environnementale
- [ ] Performance (fiche en moins de 2 s), accessibilité (contrastes, libellés), installation PWA iPhone et Android
- [ ] Rapport final pour Chloé : adresse de l'appli, ce qui marche, captures, ce qui reste « Bientôt »

## Après le lancement (mi-janvier) — Applications App Store et Google Play
- [ ] Emballage natif avec Capacitor (iOS et Android) : scanner natif (ML Kit / AVFoundation), icônes et écrans de démarrage, liens profonds, build par GitHub Actions
- [ ] Conformité stores : suppression du compte dans l'appli, fiche « Confidentialité » Apple et « Sécurité des données » Google, captures et textes des fiches, compte de démonstration pour la relecture Apple
- [ ] À faire par Chloé : comptes Apple Developer (99 $/an) et Google Play Console (25 $), au nom de GREENPATTES
- [ ] Reconnaissance par photo (Edge Function Supabase + IA de vision, clé posée par Chloé, quota 10/mois en gratuit) — si Chloé valide le 4 janvier
- [ ] Ajout de produit par 4 photos + back-office de validation (agent du Bureau, validation en un clic par Chloé)
- [ ] Comptes utilisateurs et Premium Stripe (1,99 €/mois ou 14,99 €/an), résiliation en 3 clics
- [ ] Espace « Marques partenaires » (mention « Partenaire », note minimale 50/100, aucun effet sur les notes)
