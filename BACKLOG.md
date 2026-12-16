# Backlog GREENPATTES Scan — V1 du 4 janvier 2027

Prendre toujours la première tâche non cochée. Une tâche n'est cochée que lorsqu'elle respecte la « Définition de fini » de `CLAUDE.md`.

## Étape 0 — Fondations (16–18 décembre)
- [ ] Projet Vite + PWA (manifest, icônes à partir du logo GREENPATTES, service worker), scripts `dev`, `build`, `test`, `lint:textes`, `shots` (captures Playwright 390 px et 1280 px)
- [ ] Déploiement GitHub Pages par GitHub Actions ; noter l'adresse publique dans `JOURNAL.md`
- [ ] `src/scoring/rules.js` : méthode complète et sourcée (voir `docs/cahier-des-charges.md` et `docs/cadre-juridique.md`) — grilles par famille, référentiels par espèce, additifs, substances toxiques par espèce avec source de chaque entrée, version `1.0-provisoire`
- [ ] `src/scoring/engine.js` + tests : règles de sécurité (toxique pour l'espèce → alerte et score plafonné, non adapté à l'espèce, médicament non noté, additif interdit, données insuffisantes → « En cours d'analyse »), grilles des 4 familles, compatibilité avec le profil (âge, allergies), informations environnementales factuelles
- [ ] `lint:textes` : script qui échoue si un mot interdit du tableau Vocabulaire apparaît dans `src/`

## Étape 1 — Le cœur (19–27 décembre)
- [ ] Accueil fidèle à la maquette : choix de l'animal actif, bouton Scanner, derniers scans
- [ ] Scanner caméra (BarcodeDetector puis ZXing), saisie manuelle du code en secours, lampe torche si disponible
- [ ] Lecture produit Open Pet Food Facts puis Open Products Facts, normalisation des données, cache local
- [ ] Fiche produit : score Santé, niveau et couleur doublée d'un mot, décomposition par critère, points forts et faibles expliqués, alertes, informations environnementales factuelles, sources, mentions obligatoires
- [ ] Profils d'animaux (espèce, âge, poids, stérilisation, allergies) : 1 profil en gratuit, stockage local
- [ ] Recherche par nom ou marque, tolérante aux fautes
- [ ] Alternatives mieux notées : même catégorie, même espèce, triées par note uniquement
- [ ] Fiche « médicament vétérinaire » sans note ; fiche « En cours d'analyse » avec invitation à ajouter le produit
- [ ] Pages : Méthode (publique, sourcée), Comment nous classons, Mentions légales, Confidentialité, CGU, Contact fabricants (droit de réponse sous 15 jours ouvrés)
- [ ] Historique (30 derniers scans) et favoris

## Étape 2 — Photo et GREENPATTES (28 décembre – 1er janvier)
- [ ] Catalogue GREENPATTES : récupération nocturne du catalogue public de greenpattes.com (nom, marque, lien, prix) → JSON publié avec l'appli ; correspondance marque + nom
- [ ] Encart « Disponible sur GREENPATTES · Voir le produit » sur la fiche du produit scanné uniquement
- [ ] Reconnaissance par photo : fonction Supabase (Edge Function) qui appelle l'IA de vision avec la clé `ANTHROPIC_API_KEY` posée par Chloé ; extraction marque, nom, ingrédients, analyse, origine, labels ; écran « Informations lues par une IA : vérifiez-les » ; quota 10 photos par mois en gratuit — *bloqué tant que Supabase et la clé ne sont pas prêts*

## Étape 3 — Finition et vérification (2–3 janvier)
- [ ] Relecture indépendante complète par un sous-agent (parcours réel sur mobile, 20 produits variés de toutes espèces et familles), corrections
- [ ] Contrôle juridique : `lint:textes`, mentions, page Méthode, ODbL, aucune note environnementale
- [ ] Performance (fiche en moins de 2 s), accessibilité (contrastes, libellés), installation PWA iPhone et Android
- [ ] Rapport final pour Chloé : adresse de l'appli, ce qui marche, captures, ce qui reste « Bientôt »

## Après le lancement (mi-janvier)
- [ ] Ajout de produit par 4 photos + back-office de validation (agent du Bureau, validation en un clic par Chloé)
- [ ] Comptes utilisateurs et Premium Stripe (1,99 €/mois ou 14,99 €/an), résiliation en 3 clics
- [ ] Espace « Marques partenaires » (mention « Partenaire », note minimale 50/100, aucun effet sur les notes)
