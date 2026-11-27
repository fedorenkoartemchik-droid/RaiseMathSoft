-- Limits and housekeeping for saved companies. Run after 001_projects.sql (Supabase > SQL editor). Safe to run twice.
--
-- Why: the browser talks to this table directly with the public anon key (row-level security keeps users apart), so
-- the browser's own checks (name length, one save a second) can be skipped by anyone with a script. These rules hold
-- whatever the client does.

-- 1. Size limits. A saved company is a few KB of numbers; 256 KB leaves plenty of room and stops someone using the
--    table as free file storage.
alter table public.projects drop constraint if exists projects_name_length;
alter table public.projects add constraint projects_name_length check (char_length(name) between 1 and 80);
alter table public.projects drop constraint if exists projects_data_size;
alter table public.projects add constraint projects_data_size check (octet_length(data::text) <= 262144);

-- 2. At most 50 saved companies per user (the app lists the newest 50). The error text "limit_reached" is what the
--    app looks for to tell the user (src/lib/projects.ts).
create or replace function public.projects_per_user_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- one user's inserts are serialised, so two tabs saving at once can't both slip past the count
  perform pg_advisory_xact_lock(hashtext('projects:' || new.user_id::text));
  if (select count(*) from public.projects where user_id = new.user_id) >= 50 then
    raise exception 'limit_reached: at most 50 saved companies per account' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists projects_per_user_limit on public.projects;
create trigger projects_per_user_limit before insert on public.projects
  for each row execute function public.projects_per_user_limit();

-- 3. Timestamps come from the database clock, not the browser's, and a row can't be moved to another user.
create or replace function public.projects_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
  else
    new.created_at := old.created_at;
    new.user_id := old.user_id;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists projects_touch on public.projects;
create trigger projects_touch before insert or update on public.projects
  for each row execute function public.projects_touch();

-- 4. Row-level security, rewritten the way Supabase recommends for speed: (select auth.uid()) is worked out once per
--    query instead of once per row, and the policies apply to signed-in users only.
drop policy if exists "read own projects"   on public.projects;
drop policy if exists "insert own projects" on public.projects;
drop policy if exists "update own projects" on public.projects;
drop policy if exists "delete own projects" on public.projects;
create policy "read own projects"   on public.projects for select to authenticated using ((select auth.uid()) = user_id);
create policy "insert own projects" on public.projects for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own projects" on public.projects for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own projects" on public.projects for delete to authenticated using ((select auth.uid()) = user_id);

-- 5. Signed-out visitors have no business with this table at all (RLS already returns nothing; this is belt and braces).
revoke all on public.projects from anon;
