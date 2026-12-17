-- Premium GREENPATTES Scan : abonnements Stripe (région UE, formule gratuite de Supabase).
-- Lecture et écriture uniquement par les Edge Functions (clé de service) : RLS activée, aucune politique publique.

create table if not exists public.abonnements (
  compte_ref text primary key,                 -- « ps:<e-mail> » (compte greenpattes.com) ou « demo:<e-mail> » (démonstration, Stripe en test)
  email text not null,
  stripe_client text,
  stripe_abonnement text unique,
  formule text check (formule in ('mensuel', 'annuel')),
  statut text not null,                        -- statut Stripe : active, trialing, past_due, canceled, incomplete…
  fin_periode timestamptz,
  resiliation_fin_periode boolean not null default false,
  mode text not null check (mode in ('test', 'live')),
  renonciation_retractation timestamptz,       -- accès immédiat demandé et renonciation au droit de rétractation (L221-28)
  maj timestamptz not null default now()
);

create table if not exists public.evenements_stripe (
  id text primary key,
  type text not null,
  recu timestamptz not null default now()
);

alter table public.abonnements enable row level security;
alter table public.evenements_stripe enable row level security;
revoke all on public.abonnements from anon, authenticated;
revoke all on public.evenements_stripe from anon, authenticated;

comment on table public.abonnements is 'Abonnements Premium GREENPATTES Scan (Stripe). Écrit par le webhook Stripe.';
