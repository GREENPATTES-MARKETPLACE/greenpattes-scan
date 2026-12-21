# Ajout de produits par les utilisateurs : mise en route (marche à suivre pour Chloé)

État au 17 décembre 2026 : code prêt et testé avec des doublures (envoi, lecture IA, validation, publication, e-mail). Il se déploie avec le workflow « Déploiement Supabase » dès que les secrets GitHub de `docs/premium-stripe.md` (étape 3) sont posés. **Jamais de clé dans un message** : chaque clé se colle uniquement dans Supabase → Edge Functions → Secrets.

## Le parcours
1. L'utilisateur scanne un produit introuvable (ou « En cours d'analyse ») → « Ajouter ce produit » → 3 photos guidées → case d'accord (photos CC-BY-SA, données ODbL) → envoi (5 par compte et par jour).
2. Les photos sont gardées dans Supabase (UE), compartiment privé `contributions`.
3. Si une clé d'IA est posée, l'étiquette est lue automatiquement à l'ouverture de l'écran de validation (sinon, saisie à la main depuis les photos).
4. **Chloé valide** sur `https://greenpattes-marketplace.github.io/greenpattes-scan/#/validation` : photos à côté des informations (signalées « lues par une IA » le cas échéant), score calculé en direct avec les mêmes règles, « Publier » ou « Refuser » (raison au choix).
5. Publié : la fiche est disponible pour tous au scan du code-barres (consultée avant les bases ouvertes), seule la photo de face est gardée, le contributeur reçoit un e-mail. Refusé : toutes les photos sont supprimées, e-mail avec la raison.

## Secrets à poser (Supabase → Edge Functions → Secrets)
| Secret | Rôle | Obligatoire |
| --- | --- | --- |
| `VALIDATION_CLE` | Mot de passe de l'écran de validation : une longue phrase choisie par Chloé (20 caractères au moins), à saisir sur l'écran `#/validation` | Oui |
| `BREVO_CLE` | Clé API Brevo (compte GREENPATTES) pour les e-mails aux contributeurs et les e-mails de rappel officiel (Premium) | Pour les e-mails |
| `RAPPELS_DEMO` | Pour essayer l'e-mail de rappel avant l'ouverture : l'adresse du compte de démonstration autorisé à en recevoir | Non |
| `BREVO_EXPEDITEUR` | Adresse d'expédition validée dans Brevo (par défaut contact@greenpattes.com) | Non |
| `IA_CLE` | Clé de l'IA de vision qui lit les étiquettes (le code utilise l'API Claude d'Anthropic ; quelques centimes par produit) | Non (sans elle : saisie à la main) |
| `IA_MODELE` | Modèle d'IA à utiliser (par défaut claude-haiku-5-5) | Non |

## Plus tard
- Partage des fiches publiées avec Open Pet Food Facts / Open Products Facts (licence ODbL) : à prévoir avec un compte contributeur GREENPATTES sur Open Food Facts.
