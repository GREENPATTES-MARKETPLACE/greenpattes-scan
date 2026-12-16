# Module PrestaShop 9 « greenpattesscan » — notice d'installation (brouillon)

État au 16 décembre 2026 : **code écrit, non encore testé sur un PrestaShop 9 réel**. Ne pas installer sur la boutique en production avant le test sur une copie (voir « Avant l'installation »).

## Ce que fait le module
- Les comptes de l'appli sont les **comptes clients de greenpattes.com** (même e-mail, même mot de passe).
- Il ajoute une adresse d'API pour l'appli : inscription, connexion, profils d'animaux et favoris.
- « Mot de passe oublié » renvoie vers la page habituelle de la boutique.
- Sécurité : jeton signé valable 30 jours (invalidé si le mot de passe change), 5 tentatives par quart d'heure par adresse IP et par e-mail, seules les adresses de l'appli autorisées peuvent appeler l'API.
- RGPD : les données de l'appli sont supprimées avec le compte client et incluses dans l'export du module RGPD officiel de PrestaShop. Aucune inscription à la newsletter.
- Aucune clé dans le code : la clé de signature est créée à l'installation, dans la base de la boutique.

## Avant l'installation (à faire par Chloé)
1. Indiquer à Fred la version exacte de PrestaShop 9 et l'hébergeur (pour tester dans les mêmes conditions).
2. Idéalement, une copie de test de la boutique (préproduction) chez l'hébergeur.

## Installation (sur la copie de test d'abord)
1. Télécharger le dossier `prestashop/greenpattesscan` du dépôt et le compresser en `greenpattesscan.zip` (le zip doit contenir le dossier `greenpattesscan`).
2. Back-office → Modules → Gestionnaire de modules → « Installer un module » → choisir le zip.
3. Cliquer sur « Configurer » : noter l'adresse de l'API affichée et vérifier que l'adresse de l'appli (`https://greenpattes-marketplace.github.io`) est bien dans la liste des adresses autorisées.
4. Envoyer à Fred l'adresse de l'API (ce n'est pas un secret).

## Points à vérifier pendant le test
- Inscription depuis l'appli : le client apparaît dans Clients, sans newsletter.
- Connexion avec un compte client existant de la boutique.
- Mauvais mot de passe 6 fois de suite : message « trop de tentatives ».
- Changement du mot de passe sur la boutique : l'appli demande de se reconnecter.
- Suppression du client : ses profils et favoris disparaissent.
