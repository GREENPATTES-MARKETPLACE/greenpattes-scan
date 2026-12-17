-- Ajout de produits par les utilisateurs : photos (Storage, UE), lecture de l'étiquette, validation de Chloé, publication.
-- Accès uniquement par les Edge Functions (clé de service) : RLS activée, aucune politique publique.

create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  code text not null check (code ~ '^[0-9]{8,14}$'),
  compte_ref text not null,
  email text not null,
  statut text not null default 'recue' check (statut in ('recue', 'analysee', 'publiee', 'refusee')),
  photos jsonb not null default '{}'::jsonb,         -- chemins dans le compartiment « contributions »
  lecture_ia jsonb,                                  -- informations lues par l'IA (signalées comme telles jusqu'à validation)
  donnees jsonb,                                     -- informations validées par Chloé
  raison_refus text,
  accord_licences timestamptz not null,              -- photos CC-BY-SA et données ODbL acceptées à l'envoi
  cree timestamptz not null default now(),
  maj timestamptz not null default now()
);
create index if not exists contributions_compte_cree on public.contributions (compte_ref, cree desc);
create index if not exists contributions_statut on public.contributions (statut, cree);

create table if not exists public.produits_publies (
  code text primary key check (code ~ '^[0-9]{8,14}$'),
  donnees jsonb not null,
  contribution_id uuid references public.contributions (id) on delete set null,
  publie timestamptz not null default now()
);

alter table public.contributions enable row level security;
alter table public.produits_publies enable row level security;
revoke all on public.contributions from anon, authenticated;
revoke all on public.produits_publies from anon, authenticated;

-- Compartiment privé pour les photos (5 Mo par fichier au plus, images seulement)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contributions', 'contributions', false, 5242880, array['image/jpeg', 'image/webp', 'image/png'])
on conflict (id) do nothing;
