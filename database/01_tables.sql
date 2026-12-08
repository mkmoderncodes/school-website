-- ============================================================================
-- AWUTUMAN PREPARATORY SCHOOL - DATABASE (Supabase)
-- SCRIPT 1 OF 5: TABLES
--
-- How to run: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run.
-- Safe to run again: it only creates what is missing.
-- ============================================================================

-- Keeps the "updated_at" column fresh on every change.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Lower-cases and trims e-mail columns so "Ama@Mail.com" and "ama@mail.com"
-- are the same person. Usage: trigger ... execute function lowercase_columns('email')
create or replace function public.lowercase_columns()
returns trigger
language plpgsql
as $$
declare
  col text;
  patch jsonb := '{}'::jsonb;
  j jsonb := to_jsonb(new);
begin
  foreach col in array tg_argv loop
    if j ->> col is not null then
      patch := patch || jsonb_build_object(col, lower(btrim(j ->> col)));
    end if;
  end loop;
  new := jsonb_populate_record(new, patch);
  return new;
end;
$$;

-- ── PROFILES (one per login; id = auth.users.id) ────────────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null,
  email       text not null unique,
  phone       text,
  avatar_url  text,
  role        text not null check (role in ('admin','teacher','parent','student')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── PARENTS (parent records kept by the office; need no login) ──────────────
create table if not exists public.parents (
  id          uuid primary key default gen_random_uuid(),
  full_name   text not null,
  email       text not null unique,
  phone       text,
  address     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── USER SETTINGS ───────────────────────────────────────────────────────────
create table if not exists public.user_settings (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  settings    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ── TEACHERS (profile_id stays empty until the teacher registers) ───────────
create table if not exists public.teachers (
  id             uuid primary key default gen_random_uuid(),
  profile_id     uuid unique references public.profiles (id) on delete cascade,
  employee_id    text unique,
  full_name      text,
  email          text,
  phone          text,
  department     text,
  qualification  text,
  role_title     text,
  is_leadership  boolean not null default false,
  join_date      date,
  status         text not null default 'active' check (status in ('active','inactive','on_leave')),
  created_at     timestamptz not null default now()
);

-- ── CLASSES ─────────────────────────────────────────────────────────────────
create table if not exists public.classes (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  level          text not null,
  academic_year  text not null default '2024/2025',
  teacher_id     uuid references public.teachers (id) on delete set null,
  capacity       integer default 35,
  created_at     timestamptz not null default now()
);

-- ── STUDENTS ────────────────────────────────────────────────────────────────
create table if not exists public.students (
  id               uuid primary key default gen_random_uuid(),
  profile_id       uuid unique references public.profiles (id) on delete cascade,
  student_id       text not null unique,
  class_id         uuid references public.classes (id),
  parent_id        uuid references public.profiles (id) on delete set null,
  full_name        text,
  class_name       text,
  parent_name      text,
  parent_email     text,
  parent_phone     text,
  date_of_birth    date,
  gender           text check (gender in ('male','female')),
  address          text,
  medical_notes    text,
  previous_school  text,
  date_enrolled    date default current_date,
  status           text not null default 'active' check (status in ('active','inactive','transferred','graduated')),
  created_at       timestamptz not null default now()
);

-- ── SUBJECTS ────────────────────────────────────────────────────────────────
create table if not exists public.subjects (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  code        text not null unique,
  level       text not null,
  created_at  timestamptz not null default now()
);

-- ── ATTENDANCE ──────────────────────────────────────────────────────────────
create table if not exists public.attendance (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students (id) on delete cascade,
  class_id       uuid not null references public.classes (id),
  date           date not null,
  status         text not null check (status in ('present','absent','late','excused')),
  reason         text,
  academic_year  text default '2024/2025',
  term           text default 'Term 1',
  recorded_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  unique (student_id, date)
);

-- ── RESULTS ─────────────────────────────────────────────────────────────────
create table if not exists public.results (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students (id) on delete cascade,
  class_id       uuid not null references public.classes (id),
  subject_id     uuid not null references public.subjects (id),
  class_score    numeric(5,2) default 0 check (class_score >= 0 and class_score <= 40),
  exam_score     numeric(5,2) default 0 check (exam_score >= 0 and exam_score <= 60),
  total_score    numeric(5,2) generated always as (coalesce(class_score,0) + coalesce(exam_score,0)) stored,
  term           text not null,
  academic_year  text not null default '2024/2025',
  remark         text,
  created_at     timestamptz not null default now(),
  unique (student_id, subject_id, term, academic_year)
);

-- ── FEES ────────────────────────────────────────────────────────────────────
create table if not exists public.fees (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references public.students (id) on delete cascade,
  class_id       uuid references public.classes (id),
  fee_type       text not null,
  description    text,
  amount         numeric(10,2) not null,
  amount_paid    numeric(10,2) default 0,
  status         text not null default 'unpaid' check (status in ('paid','unpaid','partial','overdue','waived')),
  term           text not null,
  academic_year  text default '2024/2025',
  due_date       date,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- ── PAYMENTS ────────────────────────────────────────────────────────────────
create table if not exists public.payments (
  id                uuid primary key default gen_random_uuid(),
  fee_id            uuid not null references public.fees (id) on delete cascade,
  amount            numeric(10,2) not null,
  payment_method    text default 'cash' check (payment_method in ('cash','mobile_money','bank_transfer','cheque')),
  reference_number  text,
  paid_at           timestamptz not null default now(),
  received_by       uuid default auth.uid() references public.profiles (id) on delete set null,
  notes             text
);

-- ── ADMISSIONS (public application form) ────────────────────────────────────
create table if not exists public.admissions (
  id                uuid primary key default gen_random_uuid(),
  applicant_name    text not null,
  child_first_name  text,
  child_last_name   text,
  date_of_birth     date,
  gender            text,
  programme         text not null,
  previous_school   text,
  parent_name       text not null,
  parent_email      text not null,
  parent_phone      text not null,
  relationship      text,
  address           text,
  additional_info   text,
  status            text not null default 'pending' check (status in ('pending','approved','rejected','waitlisted','enrolled')),
  admin_notes       text,
  reviewed_by       uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ── ANNOUNCEMENTS ───────────────────────────────────────────────────────────
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  content     text not null,
  audience    text[] default array['all'],
  priority    text default 'medium' check (priority in ('high','medium','low')),
  created_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  is_active   boolean not null default true,
  expires_at  timestamptz,
  created_at  timestamptz not null default now()
);

-- ── FAQS ────────────────────────────────────────────────────────────────────
create table if not exists public.faqs (
  id            uuid primary key default gen_random_uuid(),
  question      text not null,
  answer        text not null,
  category      text default 'general' check (category in ('admissions','academics','fees','general')),
  is_published  boolean not null default true,
  order_index   integer default 0,
  created_at    timestamptz not null default now()
);

-- ── BLOG POSTS / NEWS ───────────────────────────────────────────────────────
create table if not exists public.blog_posts (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  slug          text not null unique,
  excerpt       text,
  content       text,
  image         text,
  category      text not null,
  author        text not null,
  is_published  boolean not null default false,
  featured      boolean not null default false,
  published_at  timestamptz,
  created_by    uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ── GALLERY ─────────────────────────────────────────────────────────────────
create table if not exists public.gallery (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  image        text not null,
  category     text not null,
  uploaded_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);

-- ── EVENTS ──────────────────────────────────────────────────────────────────
create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  date         date not null,
  time         text,
  location     text,
  category     text,
  image        text,
  created_by   uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now()
);

-- ── TIMETABLE ───────────────────────────────────────────────────────────────
create table if not exists public.timetable (
  id             uuid primary key default gen_random_uuid(),
  class_id       uuid not null references public.classes (id) on delete cascade,
  subject_id     uuid not null references public.subjects (id),
  teacher_id     uuid references public.teachers (id) on delete set null,
  day            text not null check (day in ('Monday','Tuesday','Wednesday','Thursday','Friday')),
  period         integer not null check (period between 1 and 9),
  academic_year  text default '2024/2025',
  created_at     timestamptz not null default now(),
  unique (class_id, day, period, academic_year)
);

-- ── CONTACT MESSAGES ────────────────────────────────────────────────────────
create table if not exists public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  phone       text,
  subject     text not null,
  message     text not null,
  is_read     boolean not null default false,
  created_at  timestamptz not null default now()
);

-- ── ASSIGNMENTS / HOMEWORK ──────────────────────────────────────────────────
create table if not exists public.assignments (
  id             uuid primary key default gen_random_uuid(),
  class_id       uuid not null references public.classes (id),
  subject_id     uuid not null references public.subjects (id),
  teacher_id     uuid not null references public.teachers (id),
  title          text not null,
  description    text,
  due_date       date not null,
  term           text not null,
  academic_year  text default '2024/2025',
  created_at     timestamptz not null default now()
);

create table if not exists public.assignment_submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments (id) on delete cascade,
  student_id     uuid not null references public.students (id) on delete cascade,
  submitted_at   timestamptz not null default now(),
  status         text default 'submitted' check (status in ('submitted','graded','late')),
  grade          numeric(5,2),
  feedback       text,
  unique (assignment_id, student_id)
);

-- ── NEWSLETTER ──────────────────────────────────────────────────────────────
create table if not exists public.newsletter_subscriptions (
  id             uuid primary key default gen_random_uuid(),
  email          text not null unique,
  subscribed_at  timestamptz not null default now(),
  is_active      boolean not null default true
);

-- ── STAFF INVITATIONS ───────────────────────────────────────────────────────
create table if not exists public.staff_invitations (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,
  role        text not null check (role in ('admin','teacher')),
  full_name   text,
  department  text,
  invited_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  used        boolean not null default false,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default (now() + interval '7 days')
);

-- ── DOCUMENTS ───────────────────────────────────────────────────────────────
create table if not exists public.documents (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  file_url     text not null,
  file_type    text,
  category     text default 'general' check (category in ('prospectus','circular','policy','result','form','other','general')),
  audience     text[] default array['all'],
  uploaded_by  uuid default auth.uid() references public.profiles (id) on delete set null,
  is_public    boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ── PARENT <-> STUDENT LINKS ────────────────────────────────────────────────
create table if not exists public.parent_student_links (
  id            uuid primary key default gen_random_uuid(),
  parent_id     uuid not null references public.profiles (id) on delete cascade,
  student_id    uuid not null references public.students (id) on delete cascade,
  relationship  text default 'parent' check (relationship in ('father','mother','guardian','parent','other')),
  is_primary    boolean not null default false,
  created_at    timestamptz not null default now(),
  unique (parent_id, student_id)
);

-- ── INDEXES (speed) ─────────────────────────────────────────────────────────
create index if not exists idx_students_class      on public.students (class_id);
create index if not exists idx_students_parent     on public.students (parent_id);
create index if not exists idx_attendance_class    on public.attendance (class_id, date);
create index if not exists idx_results_class       on public.results (class_id);
create index if not exists idx_results_student     on public.results (student_id);
create index if not exists idx_fees_student        on public.fees (student_id);
create index if not exists idx_payments_fee        on public.payments (fee_id);
create index if not exists idx_assignments_class   on public.assignments (class_id);
create index if not exists idx_submissions_assign  on public.assignment_submissions (assignment_id);
create index if not exists idx_timetable_class     on public.timetable (class_id);
create index if not exists idx_links_student       on public.parent_student_links (student_id);
create index if not exists idx_teachers_email      on public.teachers (lower(email));

-- ── TRIGGERS: updated_at ────────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['profiles','parents','user_settings','fees','admissions','blog_posts'] loop
    execute format('drop trigger if exists trg_%1$s_updated_at on public.%1$I', t);
    execute format('create trigger trg_%1$s_updated_at before update on public.%1$I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ── TRIGGERS: lower-case e-mails ────────────────────────────────────────────
do $$
declare r record;
begin
  for r in select * from (values
      ('profiles','email'), ('parents','email'), ('teachers','email'),
      ('students','parent_email'), ('admissions','parent_email'),
      ('contact_messages','email'), ('newsletter_subscriptions','email'),
      ('staff_invitations','email')
  ) as v(tbl, col) loop
    execute format('drop trigger if exists trg_%1$s_lc on public.%1$I', r.tbl);
    execute format('create trigger trg_%1$s_lc before insert or update on public.%1$I for each row execute function public.lowercase_columns(%2$L)', r.tbl, r.col);
  end loop;
end $$;

-- Done. Now run script 2.
