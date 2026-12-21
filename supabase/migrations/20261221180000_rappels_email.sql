-- E-mails de rappel officiel (Premium) : produits suivis par compte et envois déjà faits.
-- Lecture et écriture uniquement par les Edge Functions (clé de service) : RLS activée, aucune politique publique.
create table if not exists public.rappels_suivi (
  compte_ref text primary key,
  email text not null,
  produits jsonb not null default '[]'::jsonb, -- [{ code, nom }] : favoris et produits scannés
  maj timestamptz not null default now()
);
create table if not exists public.rappels_envoyes (
  compte_ref text not null,
  code text not null,
  lien text not null,                           -- fiche officielle : un nouveau rappel du même produit est envoyé à nouveau
  envoye timestamptz not null default now(),
  primary key (compte_ref, code, lien)
);
alter table public.rappels_suivi enable row level security;
alter table public.rappels_envoyes enable row level security;
revoke all on public.rappels_suivi from anon, authenticated;
revoke all on public.rappels_envoyes from anon, authenticated;
