-- ============================================================================
-- AWUTUMAN PREPARATORY SCHOOL - DATABASE (Supabase)
-- SCRIPT 3 OF 5: STAFF FUNCTIONS, FILE STORAGE, LIVE UPDATES
--
-- Run AFTER script 2. Safe to run again.
-- ============================================================================

-- ── PUBLIC STAFF LIST ───────────────────────────────────────────────────────
-- The public "About / Staff" pages call this. It returns names and roles only -
-- never e-mail addresses or phone numbers.
create or replace function public.get_public_staff()
returns table (
  id uuid,
  employee_id text,
  full_name text,
  department text,
  qualification text,
  role_title text,
  is_leadership boolean,
  join_date date,
  status text,
  avatar_url text,
  created_at timestamptz
)
language sql stable security definer
set search_path = public
as $$
  select t.id, t.employee_id,
         coalesce(p.full_name, t.full_name) as full_name,
         t.department, t.qualification, t.role_title, t.is_leadership,
         t.join_date, t.status, p.avatar_url, t.created_at
  from public.teachers t
  left join public.profiles p on p.id = t.profile_id
  where t.status = 'active'
  order by t.created_at desc;
$$;

revoke all on function public.get_public_staff() from public;
grant execute on function public.get_public_staff() to anon, authenticated;

-- ── ADMIN: ADD A TEACHER ────────────────────────────────────────────────────
-- Creates the teacher record and an invitation. The teacher then registers on
-- the website with the SAME e-mail and is linked automatically as a teacher.
create or replace function public.admin_create_teacher(
  p_full_name     text,
  p_email         text,
  p_phone         text default null,
  p_role_title    text default 'Teacher',
  p_department    text default null,
  p_qualification text default null
)
returns public.teachers
language plpgsql security definer
set search_path = public
as $$
declare
  v_email   text := lower(btrim(p_email));
  v_name    text := btrim(p_full_name);
  v_teacher public.teachers;
begin
  if not public.is_admin() then
    raise exception 'Only an administrator can add teachers.' using errcode = '42501';
  end if;
  if v_name is null or v_name = '' or v_email is null or v_email = '' then
    raise exception 'Name and email are required.' using errcode = '22023';
  end if;
  if exists (select 1 from public.profiles where email = v_email)
     or exists (select 1 from public.teachers where lower(email) = v_email) then
    raise exception 'A user with email % already exists.', v_email using errcode = '23505';
  end if;

  insert into public.teachers (full_name, email, phone, role_title, department, qualification, status)
  values (v_name, v_email, nullif(btrim(p_phone), ''), coalesce(nullif(btrim(p_role_title), ''), 'Teacher'),
          nullif(btrim(p_department), ''), nullif(btrim(p_qualification), ''), 'active')
  returning * into v_teacher;

  insert into public.staff_invitations (email, role, full_name, department, invited_by, used, expires_at)
  values (v_email, 'teacher', v_name, nullif(btrim(p_department), ''), auth.uid(), false, now() + interval '7 days')
  on conflict (email) do update
    set role = 'teacher', full_name = excluded.full_name, department = excluded.department,
        invited_by = excluded.invited_by, used = false, expires_at = excluded.expires_at;

  return v_teacher;
end;
$$;

revoke all on function public.admin_create_teacher(text, text, text, text, text, text) from public;
grant execute on function public.admin_create_teacher(text, text, text, text, text, text) to authenticated;

-- ── FILE STORAGE (photos and documents) ─────────────────────────────────────
-- avatars   : profile photos       (public to view, any signed-in user may upload)
-- gallery   : gallery photos       (public to view, admin uploads)
-- events    : event pictures       (public to view, admin uploads)
-- documents : circulars, forms...  (public to view, admin uploads)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',   'avatars',   true,  3145728,  array['image/jpeg','image/png','image/gif','image/webp']),
  ('gallery',   'gallery',   true,  5242880,  array['image/jpeg','image/png','image/gif','image/webp']),
  ('events',    'events',    true,  5242880,  array['image/jpeg','image/png','image/gif','image/webp']),
  ('documents', 'documents', true,  10485760, array['application/pdf','image/jpeg','image/png','application/msword',
     'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
     'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "aps_avatars_read"    on storage.objects;
drop policy if exists "aps_avatars_insert"  on storage.objects;
drop policy if exists "aps_avatars_update"  on storage.objects;
drop policy if exists "aps_avatars_delete"  on storage.objects;
drop policy if exists "aps_admin_files_read"   on storage.objects;
drop policy if exists "aps_admin_files_insert" on storage.objects;
drop policy if exists "aps_admin_files_update" on storage.objects;
drop policy if exists "aps_admin_files_delete" on storage.objects;

create policy "aps_avatars_read" on storage.objects for select
  using (bucket_id = 'avatars');
create policy "aps_avatars_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars');
create policy "aps_avatars_update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and owner_id = auth.uid()::text);
create policy "aps_avatars_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and owner_id = auth.uid()::text);

create policy "aps_admin_files_read" on storage.objects for select
  using (bucket_id in ('gallery','events','documents'));
create policy "aps_admin_files_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('gallery','events','documents') and public.is_admin());
create policy "aps_admin_files_update" on storage.objects for update to authenticated
  using (bucket_id in ('gallery','events','documents') and public.is_admin());
create policy "aps_admin_files_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('gallery','events','documents') and public.is_admin());

-- ── LIVE UPDATES (Realtime) ─────────────────────────────────────────────────
-- Lets the dashboards refresh by themselves when data changes.
do $$
declare t text;
begin
  foreach t in array array[
    'students','teachers','attendance','results','fees','admissions',
    'announcements','assignments','assignment_submissions','parent_student_links'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Done. Now run script 4.
