# Cahier des charges validé — 16 décembre 2026

Source : dossier projet « GREENPATTES Scan » de Chloé (Bureau GREENPATTES). Ce fichier prime sur tout autre document en cas de contradiction.

## Décisions
| Sujet | Décision |
| --- | --- |
| Objectifs | Faire connaître GREENPATTES, amener des ventes, créer un revenu propre (Premium), rester cohérent avec l'indice de transparence de greenpattes.com |
| Format | Appli web installable (PWA) iOS et Android, sans stores ; code sur GitHub `GREENPATTES-MARKETPLACE/greenpattes-scan` |
| Public et date | Grand public, V1 le 4 janvier 2027 |
| Espèces | Toutes : chiens, chats, lapins, cobayes, chinchillas, rongeurs, furets, oiseaux, poissons, reptiles, chevaux |
| Familles | Alimentation et friandises, soins et hygiène, litières, jouets et accessoires ; sans données suffisantes → « En cours d'analyse » + ajout par photos |
| Reconnaissance | Code-barres (gratuit, illimité) ; photo du paquet par IA de vision (10 par mois en gratuit, illimité en Premium, plafond d'usage raisonnable 200/mois) |
| Analyse | Score /100 (composition, additifs, qualité nutritionnelle) ; adaptation au profil (espèce, âge, allergies, alerte si toxique) ; informations environnementales **factuelles** (pas de note A à E) |
| Méthode | Publique, sourcée, versionnée, marquée provisoire ; pas de comité vétérinaire ; « Ne remplace pas l'avis d'un vétérinaire » |
| Lien greenpattes.com | Discret ; « Disponible sur GREENPATTES · Voir le produit » seulement si le produit scanné est vendu sur le site ; rien sur les alternatives |
| Catalogue GREENPATTES | Mis à jour chaque nuit depuis le site public ; correspondance marque + nom (pas d'EAN dans PrestaShop) |
| Données | Open Pet Food Facts, Open Products Facts (ODbL), catalogue vendeurs, photos utilisateurs, fiches fabricants |
| Validation des ajouts | Un agent du Bureau prépare, Chloé valide en un clic |
| Modèle | Freemium ; Premium 1,99 €/mois ou 14,99 €/an via Stripe, **prêt pour le 31/12/2026** (décision du 17/12) ; dans les futures applications des stores : achat intégré Apple / Google ou lien vers le paiement web |
| Partenaires | Espace « Marques partenaires » séparé, mention « Partenaire », note minimale 50/100, aucun effet sur notes et classements |
| Budget | Gratuit au début (GitHub Pages, Supabase gratuit UE) ; IA de vision payée à l'usage |

## Gratuit et Premium
| | Gratuit | Premium |
| --- | --- | --- |
| Prix | 0 € | 1,99 €/mois ou 14,99 €/an |
| Scan code-barres | Illimité | Illimité |
| Analyse photo | 10/mois | Illimitée (plafond 200/mois) |
| Profils d'animaux | 1 | Illimités |
| Fiche, alertes, alternatives, recherche | Oui | Oui |
| Comparateur | Non | Oui |
| Alertes de rappel dans l'appli (RappelConso) | Oui | Oui |
| E-mail en cas de rappel officiel | Non | Oui |
| Historique et favoris | 30 derniers scans | Illimités, synchronisés |

~~Au lancement du 4 janvier, le Premium et l'ajout par photos s'affichent « Bientôt »~~ → **Premium prêt pour le 31/12** (décision du 17/12) ; l'analyse photo et l'ajout par photos restent « Bientôt ».

## Parcours principal
1. L'appli s'ouvre sur l'accueil ; l'utilisateur choisit l'animal actif et touche « Scanner ».
2. Il vise le code-barres (ou, étape 2, photographie le paquet).
3. La fiche s'affiche en moins de 2 secondes : score, niveau, alertes pour son animal, informations environnementales.
4. Il ouvre le détail : points forts, points faibles, ingrédients et additifs expliqués avec leurs sources.
5. Il voit les alternatives mieux notées (même catégorie, même espèce, triées par note).
6. Produit inconnu : « En cours d'analyse » et invitation à l'ajouter.

## Méthode de notation (à sourcer règle par règle dans `rules.js`)
Lecture : 75–100 Excellent (vert foncé), 50–74 Bon (vert clair), 25–49 Médiocre (orange), 0–24 Mauvais (rouge) ; la couleur est toujours doublée du mot.

Règles de sécurité, appliquées avant la grille :
1. Substance toxique pour l'espèce du profil → alerte factuelle (substance, espèce, source), score plafonné à 10.
2. Produit non destiné à l'espèce → alerte « Non adapté à [nom] ».
3. Médicament vétérinaire (AMM) → pas de score ; statut, ordonnance, espèces autorisées, notice officielle, renvoi au vétérinaire.
4. Additif ou substance non autorisé(e) dans l'UE → score plafonné à 24, avec explication.
5. Données insuffisantes → pas de note, « En cours d'analyse ».

Grilles :
- Alimentation (aliments complets) : qualité nutritionnelle 50 (écart de l'analyse déclarée, en matière sèche, au référentiel de l'espèce), composition 30 (ingrédient principal adapté, ingrédients nommés, pourcentages déclarés, pas de sucres ajoutés), additifs 20.
- Friandises : composition 45, sucres/sel/graisses 35, additifs 20.
- Soins et hygiène (hors médicaments) : ingrédients à risque 60, adaptation à l'espèce 20, transparence de l'étiquette 20 ; biocides : « efficacité non évaluée ».
- Litières : santé respiratoire 40 (poussière, parfum), adaptation à l'espèce 40 (agglomérante déconseillée lapins/rongeurs, résineux non traités déconseillés rongeurs), transparence 20.
- Jouets et accessoires : matériaux 50, risques physiques 30, transparence 20.

Référentiels par espèce : chien et chat (recommandations FEDIAF ; taurine et glucides estimés pour le chat), lapin/cobaye/chinchilla (fibres élevées, foin en premier, mélanges de graines pénalisés, vitamine C pour le cobaye), rongeurs et furet (furet carnivore strict), oiseaux (mélanges de graines grasses pénalisés, extrudés complets valorisés), poissons et reptiles (adéquation au régime), chevaux (fibres, amidon, sucres).

Personnalisation : le score reste le même pour tous ; le profil ajoute une ligne « Compatibilité avec [nom] » (âge minimum, allergène, non adapté).

Informations environnementales (factuelles, sans note) : emballage déclaré (recyclable, recharge, vrac), pays de fabrication, labels officiels reconnus (AB, Ecocert, FSC…), matières renouvelables déclarées.

## Décisions de Chloé du 17 décembre 2026 (priment sur les précédentes)
- **Application web terminée pour le 31 décembre 2026** (au lieu du 4 janvier) ; début janvier, transformation en application mobile. Chloé guide le design et teste chaque nouvelle fonctionnalité.
- **Premium prêt pour le 31 décembre 2026**, pour gagner de l'argent au plus vite : paiement Stripe (Checkout et portail client hébergés par Stripe), 1,99 €/mois ou 14,99 €/an TTC. Contenu au lancement : profils d'animaux illimités, historique et favoris illimités et synchronisés, comparateur de produits, alertes de rappel de produits (RappelConso), recherche par nom ; analyse photo « Bientôt ». Construit et testé en mode test Stripe pendant la phase A ; encaissements réels dès que Chloé a ouvert son compte Stripe et que les vrais comptes sont en place.
- **Ajout de produits par les utilisateurs pour le 31/12** : produit introuvable → l'utilisateur photographie la face avant, la composition et le code-barres ; une IA lit l'étiquette, le score est calculé avec les mêmes règles ; Chloé valide en un clic ; la fiche est publiée et l'utilisateur reçoit un e-mail (Brevo). But : remplir au maximum la base grâce aux utilisateurs.
- **Une belle base de produits dès le départ** : en plus des bases ouvertes, les produits du catalogue public de greenpattes.com sont analysés avec les mêmes règles quand leur composition est publiée sur le site.
- **Compte obligatoire, comme Yuka** : l'utilisateur crée son compte (compte client greenpattes.com, module PrestaShop 9.0.3) après l'intro, avant d'utiliser l'appli.
- **Finalité des données** : faire fonctionner l'appli et proposer à l'utilisateur des **offres adaptées au profil de son animal** ; rien d'autre, aucune revente.
- **E-mails avec Brevo** (compte GREENPATTES existant) : e-mails de compte (bienvenue) et e-mails d'offres. Les e-mails d'offres partent uniquement aux utilisateurs qui ont coché la case d'accord (non précochée, RGPD art. 7.4 et L34-5 du CPCE), avec désinscription en un clic.
- **Objectif final : une vraie application sur l'App Store et Google Play.** La V1 du 4 janvier reste l'appli web installable ; la publication dans les stores suit (même code, emballé en application native avec Capacitor, scanner natif). Comptes développeur Apple (99 $/an) et Google Play (25 $ une fois) à créer par Chloé.

## Décisions de Chloé du 16 décembre 2026 (soir)
- Intro en 3 écrans au premier lancement, puis profil de l'animal et compte.
- **Comptes dès le 4 janvier** (email + mot de passe ; Google plus tard), **stockés dans PrestaShop 9 via un module dédié** (`greenpattesscan`), prêt pour le 4 janvier 2027. ~~Le compte reste facultatif~~ → compte obligatoire depuis le 17/12 (voir plus haut).
- Barre du haut : logo (accueil), favoris, classements, menu ⋯ (Compte, Aide, autres options).
- Onglet Scanner : caméra, saisie du code, recherche par nom. **Recherche gratuite au lancement, puis Premium** quand le paiement sera en place.
- Mes animaux : besoins déclarés et recommandations **sans conseil médical** (produits dont l'étiquette annonce l'usage, triés par score, renvoi au vétérinaire). Premium mis en avant pour plusieurs animaux.
- Sur chaque fiche : informations issues de bases ouvertes, erreurs possibles ; contact fabricants pour envoyer une fiche technique complète.

## Précisions de Chloé du 21 décembre 2026
- Langage clair, simple et compréhensible pour des propriétaires non spécialistes ; sources gardées partout ; présentation claire et transparente ; le plus fiable possible. Ne jamais dire une chose dont on n'est pas sûr.
- Alimentation : évaluation complète de la recette, et origine. Accessoires : matières, en lien avec la planète et le recyclage. Soins, cosmétiques et hygiène : évaluation complète de la composition (dermatologie vétérinaire), et origine.
- Fiche adaptée à l'animal enregistré, avec une analyse spécialement pour lui.
- Appliqué ainsi : l'origine et les matières sont des informations, sans effet sur la note (origine presque toujours absente des fiches ; pas de note environnementale, voir `cadre-juridique.md`). Huile essentielle déconseillée au chat par le PDSA, sans dose indiquée : 49/100 au plus (la règle 1, à 10, reste pour les autres substances signalées).
- Classements : tous les rayons, avec les titres du menu de greenpattes.com. Un appui sur un rayon ouvre sa liste. Les rayons sans note (accessoires, certains aliments complémentaires, certains soins) sont rangés par ordre alphabétique, avec les matières.
- Alertes de rappel officielles dans l'appli : gratuites pour tous. **Premium : un e-mail en plus** (demande de Chloé, 21/12).
- **Fiche produit (Chloé, 21/12, d'après Yuka)** : partage et favori, titre, marque, note /100 et pastille, analyse pour l'animal (rien sans animal), onglets « Composition » ou « Matières » et « Environnement », « Les qualités » en vert, « Les points de vigilance » en rouge, « Méthode de notation », « Nos sources pour cette fiche », « Un problème sur ce produit ? », mentions. Plus de « Score Santé » ni de version sur la fiche.
