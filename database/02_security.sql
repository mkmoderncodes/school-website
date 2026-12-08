-- ============================================================================
-- AWUTUMAN PREPARATORY SCHOOL - DATABASE (Supabase)
-- SCRIPT 2 OF 5: SIGN-UP, ROLES AND SECURITY RULES (Row Level Security)
--
-- Run AFTER script 1. Safe to run again.
-- ============================================================================

-- ── HELPERS: who is asking? ─────────────────────────────────────────────────
-- SECURITY DEFINER = these read the profiles/students tables without being
-- blocked by the security rules themselves (avoids endless loops).

create or replace function public.get_user_role()
returns text
language sql stable security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select coalesce((select role in ('admin','teacher') from public.profiles where id = auth.uid()), false);
$$;

-- Is the signed-in person a parent/guardian of this student?
create or replace function public.is_parent_of(sid uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.students s where s.id = sid and s.parent_id = auth.uid())
      or exists (select 1 from public.parent_student_links l where l.student_id = sid and l.parent_id = auth.uid());
$$;

-- Is this student the signed-in person?
create or replace function public.is_my_student(sid uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.students s where s.id = sid and s.profile_id = auth.uid());
$$;

-- Does the signed-in student/parent have a child in this class?
create or replace function public.can_see_class(cid uuid)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.students s
    where s.class_id = cid
      and (s.profile_id = auth.uid()
           or s.parent_id = auth.uid()
           or exists (select 1 from public.parent_student_links l
                      where l.student_id = s.id and l.parent_id = auth.uid()))
  );
$$;

-- ── SIGN-UP: create the profile automatically ───────────────────────────────
-- * Visitors who sign up become "parent" or "student" (what they chose).
-- * If the e-mail was invited by the admin (staff_invitations) the person
--   becomes "teacher" or "admin" instead, and the teacher record is linked.
-- * Nobody can make themselves admin/teacher through the sign-up form.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  inv        public.staff_invitations%rowtype;
  v_email    text := lower(btrim(new.email));
  v_role     text;
  v_name     text;
  v_phone    text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), '');
  v_linked   integer;
begin
  select * into inv
  from public.staff_invitations
  where email = v_email and used = false and expires_at > now()
  limit 1;

  if found then
    v_role := inv.role;
    v_name := coalesce(nullif(btrim(inv.full_name), ''), nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 'Staff Member');
    update public.staff_invitations set used = true where id = inv.id;
  else
    v_role := coalesce(new.raw_user_meta_data ->> 'role', 'parent');
    if v_role not in ('parent','student') then v_role := 'parent'; end if;
    v_name := coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 'New User');
  end if;

  insert into public.profiles (id, full_name, email, phone, role)
  values (new.id, v_name, v_email, v_phone, v_role)
  on conflict (id) do update
    set full_name = excluded.full_name, role = excluded.role;

  if v_role = 'teacher' then
    -- attach to the teacher record the admin created, or make one
    update public.teachers
       set profile_id = new.id
     where lower(email) = v_email and profile_id is null;
    get diagnostics v_linked = row_count;
    if v_linked = 0 and not exists (select 1 from public.teachers where profile_id = new.id) then
      insert into public.teachers (profile_id, full_name, email, phone, department, role_title, status)
      values (new.id, v_name, v_email, v_phone, inv.department, 'Teacher', 'active');
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Deleting a profile also removes the login, so the e-mail can be reused.
create or replace function public.delete_auth_user_with_profile()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  delete from auth.users where id = old.id;
  return old;
end;
$$;

drop trigger if exists trg_profile_delete_auth on public.profiles;
create trigger trg_profile_delete_auth
  after delete on public.profiles
  for each row execute function public.delete_auth_user_with_profile();

-- ── PROTECTION: columns that RLS cannot guard ───────────────────────────────
-- Only an admin may change someone's role. (The SQL Editor is allowed too.)
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'You are not allowed to change a role.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_role on public.profiles;
create trigger trg_profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();

-- A student can hand in homework but cannot give themselves a grade.
create or replace function public.protect_submission_grade()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null and not public.is_staff() then
    if tg_op = 'INSERT' then
      new.grade := null;
      new.feedback := null;
      new.status := case when new.status = 'late' then 'late' else 'submitted' end;
    else
      new.grade := old.grade;
      new.feedback := old.feedback;
      if new.status = 'graded' then new.status := old.status; end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_submissions_protect_grade on public.assignment_submissions;
create trigger trg_submissions_protect_grade
  before insert or update on public.assignment_submissions
  for each row execute function public.protect_submission_grade();

-- ── ENABLE ROW LEVEL SECURITY ON EVERY TABLE ────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','parents','user_settings','teachers','classes','students','subjects',
    'attendance','results','fees','payments','admissions','announcements','faqs',
    'blog_posts','gallery','events','timetable','contact_messages','assignments',
    'assignment_submissions','newsletter_subscriptions','staff_invitations',
    'documents','parent_student_links'
  ] loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ── REMOVE OLD POLICIES (so this script can be re-run) ──────────────────────
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- ── POLICIES ────────────────────────────────────────────────────────────────

-- profiles: you see yourself; staff see everyone; only admin can add/delete.
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated
  using (public.is_admin());

-- parents: office records, staff only.
create policy parents_select on public.parents for select to authenticated using (public.is_staff());
create policy parents_write  on public.parents for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- user_settings: each person's own.
create policy settings_all on public.user_settings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- teachers / classes / subjects / timetable: signed-in users read, admin writes.
-- (The public website gets the staff list through get_public_staff() - script 3.)
create policy teachers_select on public.teachers for select to authenticated using (true);
create policy teachers_write  on public.teachers for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy classes_select on public.classes for select to authenticated using (true);
create policy classes_write  on public.classes for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy subjects_select on public.subjects for select to authenticated using (true);
create policy subjects_write  on public.subjects for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy timetable_select on public.timetable for select to authenticated using (true);
create policy timetable_write  on public.timetable for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- students: staff see all; a parent sees own children; a student sees themself.
create policy students_select on public.students for select to authenticated
  using (public.is_staff() or parent_id = auth.uid() or profile_id = auth.uid() or public.is_parent_of(id));
create policy students_write on public.students for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- attendance & results: staff manage; parents/students read their own.
create policy attendance_select on public.attendance for select to authenticated
  using (public.is_staff() or public.is_parent_of(student_id) or public.is_my_student(student_id));
create policy attendance_write on public.attendance for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy results_select on public.results for select to authenticated
  using (public.is_staff() or public.is_parent_of(student_id) or public.is_my_student(student_id));
create policy results_write on public.results for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- fees: admin manages; parents see their children's fees. payments: admin only.
create policy fees_select on public.fees for select to authenticated
  using (public.is_admin() or public.is_parent_of(student_id));
create policy fees_write on public.fees for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy payments_all on public.payments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- admissions: anyone can apply (always "pending"); only admin can read/change.
create policy admissions_insert on public.admissions for insert to anon, authenticated
  with check (status = 'pending' and admin_notes is null and reviewed_by is null);
create policy admissions_admin on public.admissions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- announcements: signed-in users read; admin writes.
create policy announcements_select on public.announcements for select to authenticated using (true);
create policy announcements_write  on public.announcements for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- faqs & blog: the public sees published items; admin sees/edits everything.
create policy faqs_select on public.faqs for select to anon, authenticated
  using (is_published or public.is_admin());
create policy faqs_write on public.faqs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy blog_select on public.blog_posts for select to anon, authenticated
  using (is_published or public.is_admin());
create policy blog_write on public.blog_posts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- gallery & events: public to read; admin writes.
create policy gallery_select on public.gallery for select to anon, authenticated using (true);
create policy gallery_write  on public.gallery for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy events_select on public.events for select to anon, authenticated using (true);
create policy events_write  on public.events for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- contact messages: anyone can send; only admin can read.
create policy contact_insert on public.contact_messages for insert to anon, authenticated
  with check (is_read = false);
create policy contact_admin on public.contact_messages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- newsletter: anyone can subscribe; only admin can read.
create policy newsletter_insert on public.newsletter_subscriptions for insert to anon, authenticated
  with check (is_active = true);
create policy newsletter_admin on public.newsletter_subscriptions for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- assignments (homework): staff manage; students/parents of that class read.
create policy assignments_select on public.assignments for select to authenticated
  using (public.is_staff() or public.can_see_class(class_id));
create policy assignments_write on public.assignments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- submissions: students hand in their own; staff grade; parents read.
create policy submissions_select on public.assignment_submissions for select to authenticated
  using (public.is_staff() or public.is_parent_of(student_id) or public.is_my_student(student_id));
create policy submissions_insert on public.assignment_submissions for insert to authenticated
  with check (public.is_staff() or public.is_my_student(student_id));
create policy submissions_update on public.assignment_submissions for update to authenticated
  using (public.is_staff() or (public.is_my_student(student_id) and status is distinct from 'graded'))
  with check (public.is_staff() or public.is_my_student(student_id));
create policy submissions_delete on public.assignment_submissions for delete to authenticated
  using (public.is_staff());

-- staff invitations: admin only.
create policy invitations_admin on public.staff_invitations for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- documents: public ones for everyone; signed-in users see the rest; admin writes.
create policy documents_select_public on public.documents for select to anon using (is_public);
create policy documents_select_auth   on public.documents for select to authenticated using (true);
create policy documents_write on public.documents for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- parent <-> student links: parents see their own; admin manages.
create policy links_select on public.parent_student_links for select to authenticated
  using (public.is_staff() or parent_id = auth.uid());
create policy links_write on public.parent_student_links for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Done. Now run script 3.
