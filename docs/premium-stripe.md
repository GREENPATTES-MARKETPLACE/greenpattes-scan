# Premium : mise en route de Stripe et Supabase (marche à suivre pour Chloé)

État au 17 décembre 2026 : le code serveur est prêt et testé avec une doublure de Stripe (`node --test test/premium.test.js`). Il se déploie tout seul par GitHub Actions dès que les secrets ci-dessous sont posés. **Ne jamais envoyer une clé par message** : chaque clé se colle uniquement dans les pages indiquées.

## Ce qui existe
| Élément | Rôle |
| --- | --- |
| `supabase/migrations/…_premium_abonnements.sql` | Table `abonnements` (statut Premium de chaque compte) et journal des événements Stripe, inaccessibles depuis l'appli (RLS) |
| Edge Function `premium-paiement` | Crée la page de paiement Stripe Checkout (1,99 €/mois ou 14,99 €/an TTC) après acceptation des CGV et de l'accès immédiat |
| Edge Function `premium-webhook` | Reçoit les événements Stripe (signature vérifiée) et met à jour le statut |
| Edge Function `premium-statut` | Dit à l'appli si le compte connecté est Premium, jusqu'à quand, et si une résiliation est en cours |
| Edge Function `premium-portail` | Ouvre le portail client Stripe (moyen de paiement, factures, **résiliation**) |
| `.github/workflows/supabase.yml` | Déploie tout à chaque modification de `supabase/` |

Tant que le module PrestaShop n'est pas installé, seul un compte de **démonstration** peut s'abonner, et **seulement avec une clé Stripe de test** : aucun paiement réel n'est possible avant les vrais comptes.

## 1. Stripe (mode test d'abord)
1. Créer le compte Stripe de GREENPATTES sur stripe.com (gratuit), rester en **mode test** (interrupteur en haut à droite).
2. Développeurs → Clés API : copier la **clé secrète de test** (`sk_test_…`).
3. Développeurs → Webhooks → Ajouter une destination :
   - adresse : `https://lccrgjnncdzarxyfuxgi.supabase.co/functions/v1/premium-webhook`
   - événements : `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - copier le **secret de signature** (`whsec_…`).
4. Paramètres → Facturation → Portail client : activer, autoriser la **résiliation** (à la fin de la période), la mise à jour du moyen de paiement et l'historique des factures, puis enregistrer.
5. Paramètres → Facturation → Abonnements et e-mails : activer l'**e-mail de rappel avant le renouvellement**, envoyé **30 jours** avant (exigé pour l'abonnement annuel : entre 3 mois et 1 mois avant, article L215-1), les **reçus** et les e-mails de paiement échoué.

## 2. Supabase (secrets des fonctions)
Tableau de bord Supabase → projet `greenpattes-scan` → Edge Functions → Secrets :
- `STRIPE_SECRET_KEY` = la clé `sk_test_…`
- `STRIPE_WEBHOOK_SECRET` = le secret `whsec_…`
(`SUPABASE_URL` et la clé de service sont fournies automatiquement par Supabase.)

## 3. GitHub (déploiement)
Dépôt → Settings → Secrets and variables → Actions → New repository secret :
- `SUPABASE_ACCESS_TOKEN` : jeton personnel créé dans Supabase (Account → Access Tokens)
- `SUPABASE_DB_PASSWORD` : mot de passe de la base du projet (Project Settings → Database)

Puis Actions → « Déploiement Supabase (Premium) » → Run workflow. Prévenir Fred dans le journal : il vérifiera un abonnement de test de bout en bout (carte de test Stripe 4242 4242 4242 4242).

## 4. Plus tard : passage en réel
Après la validation de l'appli et l'installation du module (phase B) : remplacer `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` par les valeurs **live**, refaire le webhook en mode live, ajouter le secret `GPSCAN_API_URL` (adresse de l'API du module). Dès lors, seuls les vrais comptes greenpattes.com peuvent s'abonner.
