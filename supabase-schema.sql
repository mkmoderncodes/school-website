-- ============================================================
-- BRIGHTLAND ACADEMY – SUPABASE DATABASE SCHEMA
-- Run this in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── PROFILES (linked to auth.users) ─────────────────────────────────────────
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher','parent','student')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── CLASSES ─────────────────────────────────────────────────────────────────
CREATE TABLE classes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  level TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2024/2025',
  teacher_id UUID,
  capacity INTEGER DEFAULT 35,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── TEACHERS ────────────────────────────────────────────────────────────────
CREATE TABLE teachers (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE UNIQUE,
  employee_id TEXT UNIQUE,
  department TEXT,
  qualification TEXT,
  join_date DATE,
  status TEXT DEFAULT 'active' CHECK (status IN ('active','inactive','on_leave')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE classes ADD CONSTRAINT fk_class_teacher FOREIGN KEY (teacher_id) REFERENCES teachers(id);

-- ─── STUDENTS ────────────────────────────────────────────────────────────────
CREATE TABLE students (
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

-- ─── SUBJECTS ────────────────────────────────────────────────────────────────
CREATE TABLE subjects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  level TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ATTENDANCE ───────────────────────────────────────────────────────────────
CREATE TABLE attendance (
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

-- ─── RESULTS ─────────────────────────────────────────────────────────────────
CREATE TABLE results (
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
CREATE TABLE fees (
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

-- ─── PAYMENTS ────────────────────────────────────────────────────────────────
CREATE TABLE payments (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  fee_id UUID REFERENCES fees(id) ON DELETE CASCADE NOT NULL,
  amount NUMERIC(10,2) NOT NULL,
  payment_method TEXT DEFAULT 'cash' CHECK (payment_method IN ('cash','mobile_money','bank_transfer','cheque')),
  reference_number TEXT,
  paid_at TIMESTAMPTZ DEFAULT NOW(),
  received_by UUID REFERENCES profiles(id),
  notes TEXT
);

-- ─── ADMISSIONS ──────────────────────────────────────────────────────────────
CREATE TABLE admissions (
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

-- ─── ANNOUNCEMENTS ───────────────────────────────────────────────────────────
CREATE TABLE announcements (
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

-- ─── BLOG POSTS ───────────────────────────────────────────────────────────────
CREATE TABLE blog_posts (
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

-- ─── GALLERY ─────────────────────────────────────────────────────────────────
CREATE TABLE gallery (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  image TEXT NOT NULL,
  category TEXT NOT NULL,
  uploaded_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── EVENTS ──────────────────────────────────────────────────────────────────
CREATE TABLE events (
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

-- ─── TIMETABLE ───────────────────────────────────────────────────────────────
CREATE TABLE timetable (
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

-- ─── CONTACT MESSAGES ────────────────────────────────────────────────────────
CREATE TABLE contact_messages (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── ASSIGNMENTS ─────────────────────────────────────────────────────────────
CREATE TABLE assignments (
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
CREATE TABLE assignment_submissions (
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
-- TRIGGERS: auto-update updated_at
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_fees_updated_at BEFORE UPDATE ON fees FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_admissions_updated_at BEFORE UPDATE ON admissions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_blog_posts_updated_at BEFORE UPDATE ON blog_posts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- TRIGGER: auto-create profile on signup
-- ============================================================
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    NEW.email,
    NULLIF(NEW.raw_user_meta_data->>'phone',''),
    COALESCE(NEW.raw_user_meta_data->>'role', 'parent')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE results ENABLE ROW LEVEL SECURITY;
ALTER TABLE fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE admissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignment_submissions ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ─── profiles ─────────────────────────────────────────────────────────────────
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON profiles FOR SELECT USING (get_user_role() IN ('admin','teacher'));
CREATE POLICY "Admins can manage profiles" ON profiles FOR ALL USING (get_user_role() = 'admin');

-- ─── students ─────────────────────────────────────────────────────────────────
CREATE POLICY "Admins and teachers can view all students" ON students FOR SELECT USING (get_user_role() IN ('admin','teacher'));
CREATE POLICY "Admins can manage students" ON students FOR ALL USING (get_user_role() = 'admin');
CREATE POLICY "Parents can view own children" ON students FOR SELECT USING (parent_id = auth.uid());
CREATE POLICY "Students can view own record" ON students FOR SELECT USING (profile_id = auth.uid());

-- ─── teachers ─────────────────────────────────────────────────────────────────
CREATE POLICY "Anyone authenticated can view teachers" ON teachers FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage teachers" ON teachers FOR ALL USING (get_user_role() = 'admin');

-- ─── classes ──────────────────────────────────────────────────────────────────
CREATE POLICY "Anyone authenticated can view classes" ON classes FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage classes" ON classes FOR ALL USING (get_user_role() = 'admin');

-- ─── subjects ─────────────────────────────────────────────────────────────────
CREATE POLICY "Anyone authenticated can view subjects" ON subjects FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage subjects" ON subjects FOR ALL USING (get_user_role() = 'admin');

-- ─── attendance ───────────────────────────────────────────────────────────────
CREATE POLICY "Admins and teachers can manage attendance" ON attendance FOR ALL USING (get_user_role() IN ('admin','teacher'));
CREATE POLICY "Parents can view children attendance" ON attendance FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = attendance.student_id AND parent_id = auth.uid())
);
CREATE POLICY "Students can view own attendance" ON attendance FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = attendance.student_id AND profile_id = auth.uid())
);

-- ─── results ──────────────────────────────────────────────────────────────────
CREATE POLICY "Admins and teachers can manage results" ON results FOR ALL USING (get_user_role() IN ('admin','teacher'));
CREATE POLICY "Parents can view children results" ON results FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = results.student_id AND parent_id = auth.uid())
);
CREATE POLICY "Students can view own results" ON results FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = results.student_id AND profile_id = auth.uid())
);

-- ─── fees ─────────────────────────────────────────────────────────────────────
CREATE POLICY "Admins can manage fees" ON fees FOR ALL USING (get_user_role() = 'admin');
CREATE POLICY "Parents can view own children fees" ON fees FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE id = fees.student_id AND parent_id = auth.uid())
);

-- ─── admissions ───────────────────────────────────────────────────────────────
CREATE POLICY "Anyone can submit admission" ON admissions FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage admissions" ON admissions FOR ALL USING (get_user_role() = 'admin');

-- ─── announcements ────────────────────────────────────────────────────────────
CREATE POLICY "Authenticated users can view announcements" ON announcements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage announcements" ON announcements FOR ALL USING (get_user_role() = 'admin');

-- ─── blog_posts ───────────────────────────────────────────────────────────────
CREATE POLICY "Anyone can view published posts" ON blog_posts FOR SELECT USING (is_published = true);
CREATE POLICY "Admins can manage all posts" ON blog_posts FOR ALL USING (get_user_role() = 'admin');

-- ─── gallery ──────────────────────────────────────────────────────────────────
CREATE POLICY "Anyone can view gallery" ON gallery FOR SELECT USING (true);
CREATE POLICY "Admins can manage gallery" ON gallery FOR ALL USING (get_user_role() = 'admin');

-- ─── events ───────────────────────────────────────────────────────────────────
CREATE POLICY "Anyone can view events" ON events FOR SELECT USING (true);
CREATE POLICY "Admins can manage events" ON events FOR ALL USING (get_user_role() = 'admin');

-- ─── timetable ────────────────────────────────────────────────────────────────
CREATE POLICY "Authenticated users can view timetable" ON timetable FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage timetable" ON timetable FOR ALL USING (get_user_role() = 'admin');

-- ─── contact_messages ─────────────────────────────────────────────────────────
CREATE POLICY "Anyone can submit contact message" ON contact_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins can manage messages" ON contact_messages FOR ALL USING (get_user_role() = 'admin');

-- ─── assignments ──────────────────────────────────────────────────────────────
CREATE POLICY "Admins and teachers can manage assignments" ON assignments FOR ALL USING (get_user_role() IN ('admin','teacher'));
CREATE POLICY "Students can view own class assignments" ON assignments FOR SELECT USING (
  EXISTS (SELECT 1 FROM students WHERE class_id = assignments.class_id AND profile_id = auth.uid())
);
CREATE POLICY "Parents can view children assignments" ON assignments FOR SELECT USING (
  EXISTS (SELECT 1 FROM students s WHERE s.class_id = assignments.class_id AND s.parent_id = auth.uid())
);

-- ─── assignment_submissions ────────────────────────────────────────────────────
CREATE POLICY "Students can manage own submissions" ON assignment_submissions FOR ALL USING (
  EXISTS (SELECT 1 FROM students WHERE id = assignment_submissions.student_id AND profile_id = auth.uid())
);
CREATE POLICY "Teachers can view and grade submissions" ON assignment_submissions FOR ALL USING (get_user_role() IN ('admin','teacher'));

-- ============================================================
-- STORAGE BUCKETS (run in Supabase Dashboard > Storage)
-- Or via the API after setup:
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('gallery', 'gallery', true);
-- INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false);

-- ============================================================
-- SEED DATA: Demo users (create in Auth > Users, then update profiles)
-- ============================================================
-- After creating users in Supabase Auth with emails below,
-- run these updates to set their roles:
--
-- UPDATE profiles SET role = 'admin', full_name = 'Administrator'
-- WHERE email = 'admin@brightland.edu.gh';
--
-- UPDATE profiles SET role = 'parent', full_name = 'Mr. Kofi Asante'
-- WHERE email = 'parent@brightland.edu.gh';
--
-- UPDATE profiles SET role = 'student', full_name = 'Kwame Asante Jr.'
-- WHERE email = 'student@brightland.edu.gh';
