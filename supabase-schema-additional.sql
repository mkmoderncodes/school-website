-- ============================================================
-- BRIGHTLAND ACADEMY – ADDITIONAL SCHEMA (Run AFTER supabase-schema.sql)
-- ============================================================

-- ─── NEWSLETTER SUBSCRIPTIONS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

ALTER TABLE newsletter_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can subscribe" ON newsletter_subscriptions FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage subscriptions" ON newsletter_subscriptions FOR ALL USING (get_user_role() = 'admin');

-- ─── STAFF INVITATIONS (admin-created teacher/staff accounts) ─────────────────
-- Admins use this table to pre-register staff emails with a role.
-- When a teacher signs up with that email, the trigger auto-assigns the role.
CREATE TABLE IF NOT EXISTS staff_invitations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher')),
  full_name TEXT,
  department TEXT,
  invited_by UUID REFERENCES profiles(id),
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days')
);

ALTER TABLE staff_invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can manage invitations" ON staff_invitations FOR ALL USING (get_user_role() = 'admin');
CREATE POLICY "Anyone can check if their email is invited" ON staff_invitations
  FOR SELECT USING (email = (SELECT email FROM profiles WHERE id = auth.uid()));

-- ─── UPDATE THE SIGNUP TRIGGER TO CHECK INVITATIONS ──────────────────────────
-- This replaces the original handle_new_user trigger.
-- If the new user's email is in staff_invitations, they get the staff role.
-- Otherwise they get the role from metadata (parent or student from signup form).

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
  v_full_name TEXT;
  v_invitation staff_invitations%ROWTYPE;
BEGIN
  -- Check if this email has a staff invitation
  SELECT * INTO v_invitation
  FROM staff_invitations
  WHERE email = NEW.email AND used = FALSE AND expires_at > NOW();

  IF FOUND THEN
    v_role := v_invitation.role;
    v_full_name := COALESCE(v_invitation.full_name, NEW.raw_user_meta_data->>'full_name', 'Staff Member');
    -- Mark invitation as used
    UPDATE staff_invitations SET used = TRUE WHERE id = v_invitation.id;
  ELSE
    -- Regular signup – use role from metadata (parent or student)
    v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'parent');
    v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User');
    -- Only allow parent and student through self-signup
    IF v_role NOT IN ('parent', 'student') THEN
      v_role := 'parent';
    END IF;
  END IF;

  INSERT INTO profiles (id, full_name, email, role)
  VALUES (NEW.id, v_full_name, NEW.email, v_role)
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- The trigger is already created from the first schema run (on_auth_user_created).
-- If you need to recreate it:
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── SCHOOL DOCUMENTS / RESOURCES ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_type TEXT,
  category TEXT DEFAULT 'general' CHECK (category IN ('prospectus','circular','policy','result','form','other','general')),
  audience TEXT[] DEFAULT ARRAY['all'],
  uploaded_by UUID REFERENCES profiles(id),
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public documents visible to all" ON documents FOR SELECT USING (is_public = TRUE);
CREATE POLICY "Authenticated users can view non-public docs" ON documents FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage documents" ON documents FOR ALL USING (get_user_role() = 'admin');

-- ─── PARENT-STUDENT LINK TABLE ────────────────────────────────────────────────
-- Allows one parent to be linked to multiple students properly.
-- (The students table already has parent_id, but this provides a many-to-many
--  alternative for families with students in different classes.)
CREATE TABLE IF NOT EXISTS parent_student_links (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  parent_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  relationship TEXT DEFAULT 'parent' CHECK (relationship IN ('father','mother','guardian','parent','other')),
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, student_id)
);

ALTER TABLE parent_student_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parents can view own links" ON parent_student_links FOR SELECT USING (parent_id = auth.uid());
CREATE POLICY "Admins can manage links" ON parent_student_links FOR ALL USING (get_user_role() = 'admin');

-- ─── SUPABASE AUTH CONFIGURATION (via Dashboard) ─────────────────────────────
-- These cannot be set via SQL — do them in the Supabase Dashboard:
--
-- 1. Authentication > Settings:
--    - Site URL: https://your-vercel-domain.vercel.app
--    - Redirect URLs: https://your-vercel-domain.vercel.app/reset-password
--                     http://localhost:3000/reset-password  (for local dev)
--
-- 2. Authentication > Email Templates:
--    - Confirm signup: customise with your school branding
--    - Reset password: customise with your school branding
--    - The redirect URL in "Reset Password" template should point to /reset-password
--
-- 3. Authentication > Providers:
--    - Email: ENABLED (default)
--    - "Confirm email" toggle: ON (recommended for production)
--      Set to OFF only if you want instant access without email verification.

-- ─── HOW TO CREATE STAFF ACCOUNTS (without typing in Supabase Auth UI) ───────
--
-- Instead of manually creating users in Supabase Auth > Users,
-- use staff_invitations to pre-register staff:
--
-- Step 1: Insert an invitation from the Admin Settings page (or via SQL):
INSERT INTO staff_invitations (email, role, full_name, department)
VALUES
  ('principal@brightlandacademy.edu.gh', 'admin',   'Prof. Samuel K. Addo',  'Leadership'),
  ('grace.osei@brightlandacademy.edu.gh','teacher',  'Mrs. Grace Osei',       'Leadership'),
  ('daniel.quaye@brightlandacademy.edu.gh','teacher','Mr. Daniel Quaye',      'Administration')
ON CONFLICT (email) DO NOTHING;
--
-- Step 2: Share the /signup link with the staff member.
-- Step 3: They register with that exact email — the trigger auto-assigns their role.
-- Step 4: They can then log in and access the admin/teacher dashboard.

-- ─── DEMO USER SETUP (quick start) ───────────────────────────────────────────
-- Instead of creating users manually in Auth > Users, you can now:
-- 1. Go to /signup on your live site
-- 2. Register with admin@brightland.edu.gh (after inserting the invitation above)
-- 3. Register with parent@brightland.edu.gh (role: parent — self-register)
-- 4. Register with student@brightland.edu.gh (role: student — self-register)
-- All will get the correct roles automatically.

-- ─── STORAGE POLICIES ────────────────────────────────────────────────────────
-- Run these in SQL Editor after creating the buckets in Storage > Buckets

-- Avatars bucket (public read, authenticated write)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('gallery', 'gallery', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies
CREATE POLICY "Public avatars are viewable" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

CREATE POLICY "Authenticated users can upload avatars" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

CREATE POLICY "Users can update own avatar" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Public gallery is viewable" ON storage.objects
  FOR SELECT USING (bucket_id = 'gallery');

CREATE POLICY "Admins can upload to gallery" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'gallery' AND get_user_role() = 'admin');

CREATE POLICY "Admins can delete from gallery" ON storage.objects
  FOR DELETE USING (bucket_id = 'gallery' AND get_user_role() = 'admin');

CREATE POLICY "Authenticated users can view documents" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents' AND auth.role() = 'authenticated');

CREATE POLICY "Admins can manage documents" ON storage.objects
  FOR ALL USING (bucket_id = 'documents' AND get_user_role() = 'admin');
