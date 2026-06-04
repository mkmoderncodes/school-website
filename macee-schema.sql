-- ============================================================
-- HONEYPOT ACADEMY – COMPREHENSIVE SUPABASE SCHEMA
-- Author: Macee (Generated with idempotent safety)
-- This file combines all core and additional schemas with RLS
-- Can be safely re-run multiple times without conflicts
-- ============================================================

-- ─── ENABLE EXTENSIONS ────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- HELPER FUNCTIONS (must exist before RLS policies)
-- ============================================================

-- Get current user's role from profiles
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Update updated_at timestamp on row modification
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- CORE TABLES (all with IF NOT EXISTS for safety)
-- ============================================================

-- ─── PROFILES (linked to auth.users) ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher','parent','student')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PARENTS (non-auth parent accounts) ───────────────────────────────────────
-- Used for managing parent records separate from auth.users
CREATE TABLE IF NOT EXISTS parents (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── USER SETTINGS (store user preferences/settings) ────────────────────────────
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  settings JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CLASSES ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS classes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2024/2025',
  teacher_id UUID,
  capacity INTEGER DEFAULT 35,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TEACHERS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS teachers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  employee_id TEXT UNIQUE,
  department TEXT,
  qualification TEXT,
  role_title TEXT,
  is_leadership BOOLEAN DEFAULT FALSE,
  join_date DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','on_leave')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teachers' AND column_name = 'role_title'
  ) THEN
    ALTER TABLE teachers ADD COLUMN role_title TEXT;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'teachers' AND column_name = 'is_leadership'
  ) THEN
    ALTER TABLE teachers ADD COLUMN is_leadership BOOLEAN DEFAULT FALSE;
  END IF;
END $$;

-- Add foreign key constraint for classes if not already present
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE table_name = 'classes' AND constraint_name = 'fk_class_teacher'
  ) THEN
    ALTER TABLE classes ADD CONSTRAINT fk_class_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id);
  END IF;
END $$;

-- ─── STUDENTS ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS students (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  student_id TEXT UNIQUE NOT NULL,
  class_id UUID REFERENCES classes(id),
  parent_id UUID REFERENCES profiles(id),
  date_of_birth DATE,
  gender TEXT CHECK (gender IN ('male','female')),
  address TEXT,
  medical_notes TEXT,
  previous_school TEXT,
  date_enrolled DATE DEFAULT CURRENT_DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','transferred','graduated')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── SUBJECTS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subjects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  level TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ATTENDANCE ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  class_id UUID REFERENCES classes(id) NOT NULL,
  date DATE NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('present','absent','late','excused')),
  reason TEXT,
  academic_year TEXT DEFAULT '2024/2025',
  term TEXT DEFAULT 'Term 1',
  recorded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, date)
);

-- ─── RESULTS ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS results (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  class_id UUID REFERENCES classes(id) NOT NULL,
  subject_id UUID REFERENCES subjects(id) NOT NULL,
  class_score NUMERIC(5,2) DEFAULT 0 CHECK (class_score >= 0 AND class_score <= 40),
  exam_score NUMERIC(5,2) DEFAULT 0 CHECK (exam_score >= 0 AND exam_score <= 60),
  total_score NUMERIC(5,2) GENERATED ALWAYS AS (class_score + exam_score) STORED,
  term TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2024/2025',
  remark TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, subject_id, term, academic_year)
);

-- ─── FEES ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fees (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  class_id UUID REFERENCES classes(id),
  fee_type TEXT NOT NULL,
  description TEXT,
  amount NUMERIC(10,2) NOT NULL,
  amount_paid NUMERIC(10,2) DEFAULT 0,
  status TEXT DEFAULT 'unpaid' CHECK (status IN ('paid','unpaid','partial','overdue','waived')),
  term TEXT NOT NULL,
  academic_year TEXT DEFAULT '2024/2025',
  due_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── PAYMENTS ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  fee_id UUID REFERENCES fees(id) ON DELETE CASCADE NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash','mobile_money','bank_transfer','cheque')),
  reference_number TEXT,
  paid_at TIMESTAMPTZ DEFAULT NOW(),
  received_by UUID REFERENCES profiles(id),
  notes TEXT
);

-- ─── ADMISSIONS ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admissions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  applicant_name TEXT NOT NULL,
  child_first_name TEXT,
  child_last_name TEXT,
  date_of_birth DATE,
  gender TEXT,
  programme TEXT NOT NULL,
  previous_school TEXT,
  parent_name TEXT NOT NULL,
  parent_email TEXT NOT NULL,
  parent_phone TEXT NOT NULL,
  relationship TEXT,
  address TEXT,
  additional_info TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','waitlisted','enrolled')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ANNOUNCEMENTS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS announcements (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  audience TEXT[] DEFAULT ARRAY['all'],
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('high','medium','low')),
  created_by UUID REFERENCES profiles(id),
  is_active BOOLEAN DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── FAQS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS faqs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT DEFAULT 'general' CHECK (category IN ('admissions','academics','fees','general')),
  is_published BOOLEAN DEFAULT TRUE,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE IF EXISTS faqs ENABLE ROW LEVEL SECURITY;

-- ─── BLOG POSTS ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS blog_posts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  excerpt TEXT,
  content TEXT,
  image TEXT,
  category TEXT NOT NULL,
  author TEXT NOT NULL,
  is_published BOOLEAN DEFAULT FALSE,
  featured BOOLEAN DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── GALLERY ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gallery (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  category TEXT NOT NULL,
  uploaded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EVENTS ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS events (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  time TEXT,
  location TEXT,
  category TEXT,
  image TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TIMETABLE ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS timetable (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  class_id UUID REFERENCES classes(id) ON DELETE CASCADE NOT NULL,
  subject_id UUID REFERENCES subjects(id) NOT NULL,
  teacher_id UUID REFERENCES teachers(id),
  day TEXT NOT NULL CHECK (day IN ('Monday','Tuesday','Wednesday','Thursday','Friday')),
  period INTEGER NOT NULL CHECK (period BETWEEN 1 AND 9),
  academic_year TEXT DEFAULT '2024/2025',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(class_id, day, period, academic_year)
);

-- ─── CONTACT MESSAGES ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ASSIGNMENTS ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS assignments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  class_id UUID REFERENCES classes(id) NOT NULL,
  subject_id UUID REFERENCES subjects(id) NOT NULL,
  teacher_id UUID REFERENCES teachers(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  due_date DATE NOT NULL,
  term TEXT NOT NULL,
  academic_year TEXT DEFAULT '2024/2025',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ASSIGNMENT SUBMISSIONS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS assignment_submissions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  assignment_id UUID REFERENCES assignments(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'submitted' CHECK (status IN ('submitted','graded','late')),
  grade NUMERIC(5,2),
  feedback TEXT,
  UNIQUE(assignment_id, student_id)
);

-- ============================================================
-- ADDITIONAL TABLES
-- ============================================================

-- ─── NEWSLETTER SUBSCRIPTIONS ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS newsletter_subscriptions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  subscribed_at TIMESTAMPTZ DEFAULT NOW(),
  is_active BOOLEAN DEFAULT TRUE
);

-- ─── STAFF INVITATIONS ────────────────────────────────────────────────────────
-- Admin pre-registers staff emails; trigger checks this on signup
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

-- ─── DOCUMENTS ────────────────────────────────────────────────────────────────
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

-- ─── PARENT-STUDENT LINKS ────────────────────────────────────────────────────
-- Allows one parent to link to multiple students
CREATE TABLE IF NOT EXISTS parent_student_links (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  parent_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  student_id UUID REFERENCES students(id) ON DELETE CASCADE NOT NULL,
  relationship TEXT DEFAULT 'parent' CHECK (relationship IN ('father','mother','guardian','parent','other')),
  is_primary BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(parent_id, student_id)
);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================
ALTER TABLE IF EXISTS profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS parents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS students ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS results ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS newsletter_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS staff_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS parent_student_links ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- TRIGGERS FOR AUTO-UPDATE OF updated_at TIMESTAMPS
-- ============================================================

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_parents_updated_at ON parents;
CREATE TRIGGER update_parents_updated_at BEFORE UPDATE ON parents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_settings_updated_at ON user_settings;
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_fees_updated_at ON fees;
CREATE TRIGGER update_fees_updated_at BEFORE UPDATE ON fees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_admissions_updated_at ON admissions;
CREATE TRIGGER update_admissions_updated_at BEFORE UPDATE ON admissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_blog_posts_updated_at ON blog_posts;
CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON blog_posts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- SIGNUP TRIGGER: handle_new_user (with staff invitation check)
-- ============================================================

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_role TEXT;
  v_full_name TEXT;
  v_invitation staff_invitations%ROWTYPE;
BEGIN
  -- Check if this email has a valid staff invitation
  SELECT * INTO v_invitation
  FROM staff_invitations
  WHERE email = NEW.email AND used = FALSE AND expires_at > NOW();

  IF FOUND THEN
    -- Assign staff role from invitation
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

-- Drop and recreate trigger to ensure it uses latest function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

-- ─── profiles ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (get_user_role() IN ('admin','teacher'));

DROP POLICY IF EXISTS "Admins can manage profiles" ON profiles;
CREATE POLICY "Admins can manage profiles" ON profiles FOR ALL USING (get_user_role() = 'admin');

-- ─── parents ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can manage parents" ON parents;
CREATE POLICY "Admins can manage parents" ON parents FOR ALL USING (get_user_role() = 'admin');

DROP POLICY IF EXISTS "Anyone can view parents" ON parents;
CREATE POLICY "Anyone can view parents" ON parents FOR SELECT USING (auth.role() = 'authenticated');

-- ─── user_settings ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view own settings" ON user_settings;
CREATE POLICY "Users can view own settings" ON user_settings FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own settings" ON user_settings;
CREATE POLICY "Users can manage own settings" ON user_settings FOR ALL USING (auth.uid() = user_id);

-- ─── students ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins and teachers can view students" ON students;
CREATE POLICY "Admins and teachers can view students" ON students FOR SELECT USING (get_user_role() IN ('admin','teacher'));

DROP POLICY IF EXISTS "Admins can manage students" ON students;
CREATE POLICY "Admins can manage students" ON students FOR ALL USING (get_user_role() = 'admin');

DROP POLICY IF EXISTS "Parents can view own children" ON students;
CREATE POLICY "Parents can view own children" ON students FOR SELECT USING (parent_id = auth.uid());

DROP POLICY IF EXISTS "Students can view own record" ON students;
CREATE POLICY "Students can view own record" ON students FOR SELECT USING (profile_id = auth.uid());

-- ─── teachers ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Authenticated users can view teachers" ON teachers;
CREATE POLICY "Authenticated users can view teachers" ON teachers FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage teachers" ON teachers;
CREATE POLICY "Admins can manage teachers" ON teachers FOR ALL USING (get_user_role() = 'admin');

-- ─── classes ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Authenticated users can view classes" ON classes;
CREATE POLICY "Authenticated users can view classes" ON classes FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage classes" ON classes;
CREATE POLICY "Admins can manage classes" ON classes FOR ALL USING (get_user_role() = 'admin');

-- ─── subjects ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Authenticated users can view subjects" ON subjects;
CREATE POLICY "Authenticated users can view subjects" ON subjects FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage subjects" ON subjects;
CREATE POLICY "Admins can manage subjects" ON subjects FOR ALL USING (get_user_role() = 'admin');

-- ─── attendance ───────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins and teachers can manage attendance" ON attendance;
CREATE POLICY "Admins and teachers can manage attendance" ON attendance FOR ALL USING (get_user_role() IN ('admin','teacher'));

DROP POLICY IF EXISTS "Parents can view children attendance" ON attendance;
CREATE POLICY "Parents can view children attendance" ON attendance FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = attendance.student_id AND parent_id = auth.uid())
);

DROP POLICY IF EXISTS "Students can view own attendance" ON attendance;
CREATE POLICY "Students can view own attendance" ON attendance FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = attendance.student_id AND profile_id = auth.uid())
);

-- ─── results ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins and teachers can manage results" ON results;
CREATE POLICY "Admins and teachers can manage results" ON results FOR ALL USING (get_user_role() IN ('admin','teacher'));

DROP POLICY IF EXISTS "Parents can view children results" ON results;
CREATE POLICY "Parents can view children results" ON results FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = results.student_id AND parent_id = auth.uid())
);

DROP POLICY IF EXISTS "Students can view own results" ON results;
CREATE POLICY "Students can view own results" ON results FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = results.student_id AND profile_id = auth.uid())
);

-- ─── fees ─────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can manage fees" ON fees;
CREATE POLICY "Admins can manage fees" ON fees FOR ALL USING (get_user_role() = 'admin');

DROP POLICY IF EXISTS "Parents can view own children fees" ON fees;
CREATE POLICY "Parents can view own children fees" ON fees FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = fees.student_id AND parent_id = auth.uid())
);

-- ─── payments ─────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can manage payments" ON payments;
CREATE POLICY "Admins can manage payments" ON payments FOR ALL USING (get_user_role() = 'admin');

-- ─── admissions ───────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Anyone can submit admission" ON admissions;
CREATE POLICY "Anyone can submit admission" ON admissions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage admissions" ON admissions;
CREATE POLICY "Admins can manage admissions" ON admissions FOR ALL USING (get_user_role() = 'admin');

-- ─── announcements ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Authenticated users can view announcements" ON announcements;
CREATE POLICY "Authenticated users can view announcements" ON announcements FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage announcements" ON announcements;
CREATE POLICY "Admins can manage announcements" ON announcements FOR ALL USING (get_user_role() = 'admin');
-- --- faqs --------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can view FAQs" ON faqs;
CREATE POLICY "Anyone can view FAQs" ON faqs FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS "Admins can manage FAQs" ON faqs;
CREATE POLICY "Admins can manage FAQs" ON faqs FOR ALL USING (get_user_role() = 'admin');

-- ─── blog_posts ───────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Anyone can view published posts" ON blog_posts;
CREATE POLICY "Anyone can view published posts" ON blog_posts FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS "Admins can manage all posts" ON blog_posts;
CREATE POLICY "Admins can manage all posts" ON blog_posts FOR ALL USING (get_user_role() = 'admin');

-- ─── gallery ──────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Anyone can view gallery" ON gallery;
CREATE POLICY "Anyone can view gallery" ON gallery FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage gallery" ON gallery;
CREATE POLICY "Admins can manage gallery" ON gallery FOR ALL USING (get_user_role() = 'admin');

-- ─── events ───────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Anyone can view events" ON events;
CREATE POLICY "Anyone can view events" ON events FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage events" ON events;
CREATE POLICY "Admins can manage events" ON events FOR ALL USING (get_user_role() = 'admin');

-- ─── timetable ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Authenticated users can view timetable" ON timetable;
CREATE POLICY "Authenticated users can view timetable" ON timetable FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage timetable" ON timetable;
CREATE POLICY "Admins can manage timetable" ON timetable FOR ALL USING (get_user_role() = 'admin');

-- ─── contact_messages ─────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Anyone can submit contact message" ON contact_messages;
CREATE POLICY "Anyone can submit contact message" ON contact_messages FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage messages" ON contact_messages;
CREATE POLICY "Admins can manage messages" ON contact_messages FOR ALL USING (get_user_role() = 'admin');

-- ─── assignments ──────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins and teachers can manage assignments" ON assignments;
CREATE POLICY "Admins and teachers can manage assignments" ON assignments FOR ALL USING (get_user_role() IN ('admin','teacher'));

DROP POLICY IF EXISTS "Students can view own class assignments" ON assignments;
CREATE POLICY "Students can view own class assignments" ON assignments FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE class_id = assignments.class_id AND profile_id = auth.uid())
);

DROP POLICY IF EXISTS "Parents can view children assignments" ON assignments;
CREATE POLICY "Parents can view children assignments" ON assignments FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.class_id = assignments.class_id AND s.parent_id = auth.uid())
);

-- ─── assignment_submissions ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Students can manage own submissions" ON assignment_submissions;
CREATE POLICY "Students can manage own submissions" ON assignment_submissions FOR ALL USING (
  EXISTS (SELECT 1 FROM students WHERE id = assignment_submissions.student_id AND profile_id = auth.uid())
);

DROP POLICY IF EXISTS "Teachers can view and grade submissions" ON assignment_submissions;
CREATE POLICY "Teachers can view and grade submissions" ON assignment_submissions FOR ALL USING (get_user_role() IN ('admin','teacher'));

-- ─── newsletter_subscriptions ──────────────────────────────────────────────────
DROP POLICY IF EXISTS "Anyone can subscribe" ON newsletter_subscriptions;
CREATE POLICY "Anyone can subscribe" ON newsletter_subscriptions FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can manage subscriptions" ON newsletter_subscriptions;
CREATE POLICY "Admins can manage subscriptions" ON newsletter_subscriptions FOR ALL USING (get_user_role() = 'admin');

-- ─── staff_invitations ────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can manage invitations" ON staff_invitations;
CREATE POLICY "Admins can manage invitations" ON staff_invitations FOR ALL USING (get_user_role() = 'admin');

DROP POLICY IF EXISTS "Anyone can check if email is invited" ON staff_invitations;
CREATE POLICY "Anyone can check if email is invited" ON staff_invitations
  FOR SELECT USING (email = (SELECT email FROM profiles WHERE id = auth.uid()));

-- ─── documents ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Public documents visible to all" ON documents;
CREATE POLICY "Public documents visible to all" ON documents FOR SELECT USING (is_public = TRUE);

DROP POLICY IF EXISTS "Authenticated users can view non-public docs" ON documents;
CREATE POLICY "Authenticated users can view non-public docs" ON documents FOR SELECT USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage documents" ON documents;
CREATE POLICY "Admins can manage documents" ON documents FOR ALL USING (get_user_role() = 'admin');

-- ─── parent_student_links ─────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Parents can view own links" ON parent_student_links;
CREATE POLICY "Parents can view own links" ON parent_student_links FOR SELECT USING (parent_id = auth.uid());

DROP POLICY IF EXISTS "Admins can manage links" ON parent_student_links;
CREATE POLICY "Admins can manage links" ON parent_student_links FOR ALL USING (get_user_role() = 'admin');

-- ============================================================
-- STORAGE BUCKET SETUP (via Supabase Dashboard or API)
-- ============================================================
-- Run the following to create storage buckets (safe, uses ON CONFLICT DO NOTHING)
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('avatars', 'avatars', true),
  ('gallery', 'gallery', true),
  ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies (idempotent via drop + create)
DROP POLICY IF EXISTS "Public avatars are viewable" ON storage.objects;
CREATE POLICY "Public avatars are viewable" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
CREATE POLICY "Authenticated users can upload avatars" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Users can update own avatar" ON storage.objects;
CREATE POLICY "Users can update own avatar" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

DROP POLICY IF EXISTS "Public gallery is viewable" ON storage.objects;
CREATE POLICY "Public gallery is viewable" ON storage.objects
  FOR SELECT USING (bucket_id = 'gallery');

DROP POLICY IF EXISTS "Admins can upload to gallery" ON storage.objects;
CREATE POLICY "Admins can upload to gallery" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'gallery' AND get_user_role() = 'admin');

DROP POLICY IF EXISTS "Admins can delete from gallery" ON storage.objects;
CREATE POLICY "Admins can delete from gallery" ON storage.objects
  FOR DELETE USING (bucket_id = 'gallery' AND get_user_role() = 'admin');

DROP POLICY IF EXISTS "Authenticated users can view documents" ON storage.objects;
CREATE POLICY "Authenticated users can view documents" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admins can manage documents storage" ON storage.objects;
CREATE POLICY "Admins can manage documents storage" ON storage.objects
  FOR ALL USING (bucket_id = 'documents' AND get_user_role() = 'admin');

-- ============================================================
-- OPTIONAL SEED DATA: Staff Invitations (idempotent)
-- ============================================================
-- Uncomment below to pre-populate staff invitations
-- Change email addresses and details as needed
-- These will be checked when staff members sign up via /signup
/*
INSERT INTO staff_invitations (email, role, full_name, department)
VALUES
  ('principal@brightlandacademy.edu.gh', 'admin',   'Prof. Samuel K. Addo',  'Leadership'),
  ('grace.osei@brightlandacademy.edu.gh', 'teacher', 'Mrs. Grace Osei',       'Mathematics'),
  ('daniel.quaye@brightlandacademy.edu.gh', 'teacher', 'Mr. Daniel Quaye',     'Science')
ON CONFLICT (email) DO NOTHING;
*/

-- ============================================================
-- IMPORTANT MANUAL SETUP STEPS (in Supabase Dashboard)
-- ============================================================
--
-- 1. Authentication > Settings:
--    - Site URL: https://your-vercel-domain.vercel.app (or localhost:3000 for dev)
--    - Redirect URLs: 
--      * https://your-vercel-domain.vercel.app/reset-password
--      * http://localhost:3000/reset-password (for local development)
--
-- 2. Authentication > Email Templates:
--    - Customize "Confirm signup" and "Reset password" templates with school branding
--    - Verify the redirect URL in "Reset Password" template points to /reset-password
--
-- 3. Authentication > Providers:
--    - Email: ENABLED (default)
--    - "Confirm email" toggle: ON (recommended for production)
--      Set to OFF only if you want instant access without email verification
--
-- 4. Storage > Buckets (if not auto-created above):
--    - Create buckets: avatars, gallery, documents
--    - Set avatars and gallery to public
--    - Set documents to private
--
-- 5. Database > Webhooks (optional):
--    - Set up webhooks to trigger notifications on new admissions, payments, etc.
--
-- ============================================================
-- MIGRATION NOTES
-- ============================================================
--
-- This script is idempotent and can be run multiple times:
-- - CREATE TABLE IF NOT EXISTS prevents duplicate table errors
-- - CREATE OR REPLACE FUNCTION updates functions safely
-- - DROP POLICY IF EXISTS + CREATE POLICY ensures policies are fresh
-- - ON CONFLICT DO NOTHING prevents insert errors on seed data
--
-- If you've already run supabase-schema.sql and supabase-schema-additional.sql:
-- - This script will recognize existing tables and skip recreation
-- - Triggers and policies will be updated to latest versions
-- - No data loss will occur
--
-- ============================================================
