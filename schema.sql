-- =====================================================================
-- Simboard — CC Sims 4 : schéma complet Supabase (phase 1)
-- À coller en une fois dans Supabase > SQL Editor > New query > Run.
-- Idempotent dans la mesure du raisonnable : réexécutable sans casser
-- les données (create if not exists / on conflict do nothing).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid unique references auth.users (id) on delete set null,
  username text unique not null check (username ~ '^[a-z0-9_.-]{3,30}$'),
  display_name text not null default '',
  bio text not null default '',
  avatar_color text not null default '#7c5cff',
  avatar_url text,
  role text not null default 'player' check (role in ('player', 'creator', 'admin')),
  is_pro boolean not null default false,
  tiktok_url text,
  website_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.creations (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  title_en text not null default '',
  description text not null default '',
  description_en text not null default '',
  type text not null default 'cc' check (type in ('cc', 'mod', 'lot')),
  category text not null default 'mobilier',
  tags text[] not null default '{}',
  colors text[] not null default '{}',
  style text not null default '',
  access text not null default 'free' check (access in ('free', 'early_access')),
  price_cents integer not null default 0 check (price_cents >= 0),
  free_release_date date,
  download_kind text not null default 'none' check (download_kind in ('none', 'file', 'external')),
  file_path text,
  external_url text,
  payment_url text,
  terms text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'pending', 'published', 'rejected')),
  featured boolean not null default false,
  downloads_count integer not null default 0,
  likes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.creation_images (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations (id) on delete cascade,
  image_url text not null,
  sort integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  creation_id uuid not null references public.creations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, creation_id)
);

create table if not exists public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  creation_id uuid not null references public.creations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, creation_id)
);

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text not null default '',
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.board_items (
  board_id uuid not null references public.boards (id) on delete cascade,
  creation_id uuid not null references public.creations (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (board_id, creation_id)
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  creator_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, creator_id),
  check (follower_id <> creator_id)
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.downloads (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations (id) on delete cascade,
  profile_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

insert into public.site_settings (key, value)
values ('ads_enabled', 'false'::jsonb)
on conflict (key) do nothing;

create index if not exists creations_status_idx on public.creations (status, created_at desc);
create index if not exists creations_creator_idx on public.creations (creator_id);
create index if not exists creation_images_creation_idx on public.creation_images (creation_id, sort);
create unique index if not exists creation_images_unique_idx
  on public.creation_images (creation_id, image_url);
create index if not exists comments_creation_idx on public.comments (creation_id, created_at);
create index if not exists boards_owner_idx on public.boards (owner_id);

-- ---------------------------------------------------------------------
-- Fonctions d'aide (security definer pour éviter les récursions RLS)
-- ---------------------------------------------------------------------

create or replace function public.my_profile_id()
returns uuid language sql stable security definer set search_path = public as $$
  select id from public.profiles where owner_id = auth.uid()
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where owner_id = auth.uid() and role = 'admin'
  )
$$;

create or replace function public.owns_creation(cid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.creations c
    join public.profiles p on p.id = c.creator_id
    where c.id = cid and p.owner_id = auth.uid()
  )
$$;

-- Compteur de téléchargements + trace, appelable par visiteur ou membre.
create or replace function public.record_download(cid uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.creations
                 where id = cid and status = 'published') then
    return;
  end if;
  insert into public.downloads (creation_id, profile_id)
  values (cid, public.my_profile_id());
  update public.creations
     set downloads_count = downloads_count + 1
   where id = cid;
end $$;

-- ---------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists creations_touch on public.creations;
create trigger creations_touch before update on public.creations
  for each row execute function public.touch_updated_at();

create or replace function public.sync_likes_count()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.creations set likes_count = likes_count + 1 where id = new.creation_id;
    return new;
  else
    update public.creations set likes_count = greatest(likes_count - 1, 0) where id = old.creation_id;
    return old;
  end if;
end $$;

drop trigger if exists likes_sync on public.likes;
create trigger likes_sync after insert or delete on public.likes
  for each row execute function public.sync_likes_count();

-- Profil automatique à l'inscription (pseudo depuis les métadonnées,
-- sinon généré ; l'utilisatrice pourra le changer dans le site).
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base text;
  candidate text;
  n integer := 0;
begin
  base := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username',
             split_part(new.email, '@', 1), 'simmer'),
    '[^a-z0-9_.-]', '', 'g'));
  if char_length(base) < 3 then base := 'simmer_' || base; end if;
  candidate := left(base, 30);
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := left(base, 26) || '_' || n::text;
  end loop;
  insert into public.profiles (owner_id, username, display_name, role)
  values (new.id, candidate,
          coalesce(new.raw_user_meta_data ->> 'display_name', candidate),
          'creator')
  on conflict (owner_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.creations enable row level security;
alter table public.creation_images enable row level security;
alter table public.likes enable row level security;
alter table public.favorites enable row level security;
alter table public.boards enable row level security;
alter table public.board_items enable row level security;
alter table public.follows enable row level security;
alter table public.comments enable row level security;
alter table public.reports enable row level security;
alter table public.downloads enable row level security;
alter table public.site_settings enable row level security;

-- Profils : lecture publique, chacun modifie le sien, admin modère.
-- Le rôle ne peut pas être auto-promu : seul l'admin change role/is_pro
-- (vérifié par trigger ci-dessous).
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert
  with check (owner_id = auth.uid());
drop policy if exists profiles_delete_admin on public.profiles;
create policy profiles_delete_admin on public.profiles for delete
  using (public.is_admin());

create or replace function public.guard_profile_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  if (new.role is distinct from old.role or new.is_pro is distinct from old.is_pro)
     and not public.is_admin() then
    raise exception 'Seul un admin peut changer le rôle ou le statut Pro.';
  end if;
  return new;
end $$;

drop trigger if exists profiles_guard_role on public.profiles;
create trigger profiles_guard_role before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Créations : public = publiées ; brouillons privés (propriétaire/admin).
drop policy if exists creations_read on public.creations;
create policy creations_read on public.creations for select
  using (status = 'published' or public.owns_creation(id) or public.is_admin());
drop policy if exists creations_insert_own on public.creations;
create policy creations_insert_own on public.creations for insert
  with check (creator_id = public.my_profile_id());
drop policy if exists creations_update_own on public.creations;
create policy creations_update_own on public.creations for update
  using (public.owns_creation(id) or public.is_admin())
  with check (public.owns_creation(id) or public.is_admin());
drop policy if exists creations_delete_own on public.creations;
create policy creations_delete_own on public.creations for delete
  using (public.owns_creation(id) or public.is_admin());

-- Un créateur ne peut pas s'auto-publier ni se mettre en avant :
-- passage à "published"/featured réservé à l'admin (modération).
create or replace function public.guard_creation_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' and new.status = 'published' then
    new.status := 'pending';
  end if;
  if tg_op = 'UPDATE' then
    if new.status = 'published' and old.status is distinct from 'published' then
      new.status := 'pending';
    end if;
    new.featured := old.featured;
    new.downloads_count := old.downloads_count;
    new.likes_count := old.likes_count;
  end if;
  return new;
end $$;

drop trigger if exists creations_guard on public.creations;
create trigger creations_guard before insert or update on public.creations
  for each row execute function public.guard_creation_status();

-- Images : visibles si la création l'est ; gérées par le propriétaire.
drop policy if exists images_read on public.creation_images;
create policy images_read on public.creation_images for select
  using (exists (select 1 from public.creations c where c.id = creation_id
                 and (c.status = 'published' or public.owns_creation(c.id)
                      or public.is_admin())));
drop policy if exists images_write_own on public.creation_images;
create policy images_write_own on public.creation_images for all
  using (public.owns_creation(creation_id) or public.is_admin())
  with check (public.owns_creation(creation_id) or public.is_admin());

-- Likes / favoris : lecture publique des likes, écriture pour soi.
drop policy if exists likes_read on public.likes;
create policy likes_read on public.likes for select using (true);
drop policy if exists likes_write_own on public.likes;
create policy likes_write_own on public.likes for all
  using (user_id = public.my_profile_id())
  with check (user_id = public.my_profile_id()
    and exists (select 1 from public.creations c
                where c.id = creation_id and c.status = 'published'));

drop policy if exists favorites_own on public.favorites;
create policy favorites_own on public.favorites for all
  using (user_id = public.my_profile_id() or public.is_admin())
  with check (user_id = public.my_profile_id()
    and exists (select 1 from public.creations c
                where c.id = creation_id and c.status = 'published'));

-- Tableaux : publics lisibles, privés pour le propriétaire ; écriture à soi.
drop policy if exists boards_read on public.boards;
create policy boards_read on public.boards for select
  using (is_public or owner_id = public.my_profile_id() or public.is_admin());
drop policy if exists boards_write_own on public.boards;
create policy boards_write_own on public.boards for all
  using (owner_id = public.my_profile_id() or public.is_admin())
  with check (owner_id = public.my_profile_id() or public.is_admin());

drop policy if exists board_items_read on public.board_items;
create policy board_items_read on public.board_items for select
  using (exists (select 1 from public.boards b where b.id = board_id
                 and (b.is_public or b.owner_id = public.my_profile_id()
                      or public.is_admin())));
drop policy if exists board_items_write_own on public.board_items;
create policy board_items_write_own on public.board_items for all
  using (exists (select 1 from public.boards b where b.id = board_id
                 and (b.owner_id = public.my_profile_id() or public.is_admin())))
  with check (exists (select 1 from public.boards b where b.id = board_id
                 and (b.owner_id = public.my_profile_id() or public.is_admin()))
    and exists (select 1 from public.creations c where c.id = creation_id
                and (c.status = 'published' or public.owns_creation(c.id)
                     or public.is_admin())));

-- Abonnements : lecture publique, écriture pour soi.
drop policy if exists follows_read on public.follows;
create policy follows_read on public.follows for select using (true);
drop policy if exists follows_write_own on public.follows;
create policy follows_write_own on public.follows for all
  using (follower_id = public.my_profile_id())
  with check (follower_id = public.my_profile_id());

-- Commentaires : lecture publique, écriture pour soi, suppression
-- par l'auteur ou l'admin.
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select
  using (exists (select 1 from public.creations c where c.id = creation_id
                 and (c.status = 'published' or public.owns_creation(c.id)
                      or public.is_admin())));
drop policy if exists comments_insert_own on public.comments;
create policy comments_insert_own on public.comments for insert
  with check (author_id = public.my_profile_id()
    and exists (select 1 from public.creations c where c.id = creation_id
                and c.status = 'published'));
drop policy if exists comments_delete_own on public.comments;
create policy comments_delete_own on public.comments for delete
  using (author_id = public.my_profile_id() or public.is_admin());

-- Signalements : créés par les membres, lus/traités par l'admin.
drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports for insert
  with check (reporter_id = public.my_profile_id());
drop policy if exists reports_admin on public.reports;
create policy reports_admin on public.reports for select
  using (public.is_admin() or reporter_id = public.my_profile_id());
drop policy if exists reports_update_admin on public.reports;
create policy reports_update_admin on public.reports for update
  using (public.is_admin()) with check (public.is_admin());

-- Téléchargements : trace lisible par le créateur concerné et l'admin.
-- L'insertion passe par record_download() (security definer).
drop policy if exists downloads_read on public.downloads;
create policy downloads_read on public.downloads for select
  using (public.owns_creation(creation_id) or public.is_admin());

-- Réglages du site : lecture publique, écriture admin.
drop policy if exists settings_read on public.site_settings;
create policy settings_read on public.site_settings for select using (true);
drop policy if exists settings_write_admin on public.site_settings;
create policy settings_write_admin on public.site_settings for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------
-- Storage : images sur Supabase (petites, publiques).
-- Les fichiers CC (.package/.zip) vivent sur Cloudflare R2 (10 Go
-- gratuits, téléchargements gratuits), servis par les Pages Functions
-- /api/files/* après vérification JWT + droits. creations.file_path
-- stocke la clé R2, pas un chemin Supabase.
-- Chemins d'upload images imposés par le site : {auth.uid()}/{creation_id}/fichier
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('creation-images', 'creation-images', true, 10485760)
on conflict (id) do nothing;

drop policy if exists "images public read" on storage.objects;
create policy "images public read" on storage.objects for select
  using (bucket_id = 'creation-images');
drop policy if exists "images owner write" on storage.objects;
create policy "images owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'creation-images'
              and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "images owner update" on storage.objects;
create policy "images owner update" on storage.objects for update to authenticated
  using (bucket_id = 'creation-images'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
drop policy if exists "images owner delete" on storage.objects;
create policy "images owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'creation-images'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------------------------------------------------------------------
-- Seed : profil créateur à réclamer + les 2 premiers CC en brouillon
-- (aucun compteur inventé, rien de publié, aucun fichier déposé)
-- Réclamation par Léna après inscription (voir README-DEPLOIEMENT.md) :
--   update public.profiles set owner_id = 'SON-UUID-AUTH', role = 'admin'
--   where username = 'creatrice-simboard';
-- ---------------------------------------------------------------------

insert into public.profiles (id, username, display_name, bio, avatar_color, role, tiktok_url)
values (
  '11111111-1111-1111-1111-111111111111',
  'creatrice-simboard',
  'Créatrice Simboard',
  'Fondatrice de Simboard — CC Sims 4. Mobilier méditerranéen moderne et pièces réalistes.',
  '#ff5a76',
  'creator',
  'https://www.tiktok.com/@lena.brl0'
)
on conflict (id) do nothing;

insert into public.creations
  (id, creator_id, title, title_en, description, description_en, type, category,
   tags, colors, style, access, price_cents, download_kind, terms, status)
values
  (
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    'Table basse sphérique — 6 matières',
    'Spherical coffee table — 6 finishes',
    'Table basse ronde à pieds sphériques, style méditerranéen moderne. 6 matières : noyer foncé brillant, bois clair, chêne naturel, terracotta minéral, pierre beige, olive mat. Gratuite. Fichier .package à déposer avant publication.',
    'Round coffee table with spherical legs, modern Mediterranean style. 6 finishes: glossy dark walnut, light wood, natural oak, mineral terracotta, beige stone, matte olive. Free. .package file to be uploaded before publishing.',
    'cc', 'mobilier',
    array['table basse', 'coffee table', 'méditerranéen', 'mediterranean', 'bois', 'wood'],
    array['#5b3a29', '#d9b48f', '#b07d4f', '#c96f52', '#e6ddcf', '#8a9160'],
    'Méditerranéen moderne', 'free', 0, 'none',
    'Usage personnel dans Les Sims 4. Ne pas redistribuer ni revendre.',
    'draft'
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    '11111111-1111-1111-1111-111111111111',
    'Baskets basses crème et bordeaux',
    'Cream and burgundy low-top sneakers',
    'Baskets basses crème et bordeaux pour Sims ados et adultes. En préparation : version sans logos de marques à finaliser avant toute publication ou vente. Fichier .package à déposer.',
    'Cream and burgundy low-top sneakers for teen and adult Sims. In preparation: a version without brand logos must be finished before any release or sale. .package file to be uploaded.',
    'cc', 'chaussures',
    array['baskets', 'sneakers', 'chaussures', 'shoes', 'crème', 'bordeaux'],
    array['#f3ead8', '#7a2436', '#c99a5b'],
    'Réaliste', 'free', 0, 'none',
    'Usage personnel dans Les Sims 4. Ne pas redistribuer ni revendre.',
    'draft'
  )
on conflict (id) do nothing;

insert into public.creation_images (creation_id, image_url, sort) values
  ('22222222-2222-2222-2222-222222222222', '/seed/table-principale.jpg', 0),
  ('22222222-2222-2222-2222-222222222222', '/seed/table-01.jpg', 1),
  ('22222222-2222-2222-2222-222222222222', '/seed/table-02.jpg', 2),
  ('22222222-2222-2222-2222-222222222222', '/seed/table-03.jpg', 3),
  ('22222222-2222-2222-2222-222222222222', '/seed/table-04.jpg', 4),
  ('22222222-2222-2222-2222-222222222222', '/seed/table-05.jpg', 5),
  ('22222222-2222-2222-2222-222222222222', '/seed/table-06.jpg', 6),
  ('33333333-3333-3333-3333-333333333333', '/seed/baskets-01.jpg', 0)
on conflict do nothing;
