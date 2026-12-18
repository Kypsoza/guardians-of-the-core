-- Guardians of the Core — schéma Neon (Postgres)
-- Déjà appliqué sur le projet Neon "guardians-of-the-core" (branche main, base "guardians").
-- Conservé ici pour la reproductibilité (ex. recréer le schéma sur une autre branche/projet).
--
-- Prérequis déjà en place sur le projet Neon :
--   - Neon Auth (fournisseur "stack") activé sur cette base -> crée neon_auth.users_sync
--   - Neon Data API activé sur cette base, auth_provider = neon_auth
--     -> crée le rôle "authenticated" et la fonction auth.user_id()

create table if not exists public.saves (
  user_id        text primary key references neon_auth.users_sync(id) on delete cascade,
  schema_version integer not null default 1,
  game_state     jsonb not null default '{}'::jsonb,
  updated_at     timestamptz not null default now()
);

alter table public.saves enable row level security;

drop policy if exists saves_owner_select on public.saves;
create policy saves_owner_select on public.saves
  for select to authenticated
  using ((select auth.user_id()) = user_id);

drop policy if exists saves_owner_insert on public.saves;
create policy saves_owner_insert on public.saves
  for insert to authenticated
  with check ((select auth.user_id()) = user_id);

drop policy if exists saves_owner_update on public.saves;
create policy saves_owner_update on public.saves
  for update to authenticated
  using ((select auth.user_id()) = user_id)
  with check ((select auth.user_id()) = user_id);

drop policy if exists saves_owner_delete on public.saves;
create policy saves_owner_delete on public.saves
  for delete to authenticated
  using ((select auth.user_id()) = user_id);

-- Le rôle "authenticated" a déjà reçu les droits de lecture/écriture sur les tables du
-- schéma public (y compris celles créées après coup) via l'option "add_default_grants"
-- du Neon Data API. Les policies RLS ci-dessus restent le seul rempart réel : elles
-- garantissent qu'un joueur ne peut lire/écrire que sa propre ligne.

-- Note pour l'avenir (post-MVP, Classement entre joueurs / Collection) : prévoir des
-- tables séparées (ex. public.leaderboard_entries) plutôt que d'étendre "saves", pour
-- garder le JSONB de sauvegarde strictement privé au joueur.
