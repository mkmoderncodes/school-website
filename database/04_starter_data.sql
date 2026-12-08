-- ============================================================================
-- AWUTUMAN PREPARATORY SCHOOL - DATABASE (Supabase)
-- SCRIPT 4 OF 5: STARTER DATA (classes, subjects, FAQs)
--
-- Run AFTER script 3. Only fills tables that are EMPTY, so it never
-- overwrites anything you have already entered. Edit freely afterwards.
-- ============================================================================

-- Classes: Pre-School to JHS 3
insert into public.classes (name, level, academic_year, capacity)
select v.name, v.level, '2026/2027', 35
from (values
  ('Pre-School', 'Pre-School'),
  ('KG 1',       'Kindergarten'),
  ('KG 2',       'Kindergarten'),
  ('Primary 1',  'Primary 1'),
  ('Primary 2',  'Primary 2'),
  ('Primary 3',  'Primary 3'),
  ('Primary 4',  'Primary 4'),
  ('Primary 5',  'Primary 5'),
  ('Primary 6',  'Primary 6'),
  ('JHS 1',      'JHS 1'),
  ('JHS 2',      'JHS 2'),
  ('JHS 3',      'JHS 3')
) as v(name, level)
where not exists (select 1 from public.classes);

-- Subjects (level group is KG, Primary or JHS - the Results page uses it)
insert into public.subjects (name, code, level)
select s.name, s.level || '-' || upper(left(regexp_replace(s.name, '[^A-Za-z]+', '', 'g'), 8)), s.level
from (values
  ('KG', 'Numeracy'), ('KG', 'Literacy'), ('KG', 'Creative Arts'), ('KG', 'Physical Education'),
  ('Primary', 'Mathematics'), ('Primary', 'English Language'), ('Primary', 'Science'),
  ('Primary', 'Our World & Our People'), ('Primary', 'ICT'), ('Primary', 'Creative Arts'),
  ('Primary', 'RME'), ('Primary', 'French'), ('Primary', 'Physical Education'), ('Primary', 'Ghanaian Language'),
  ('JHS', 'Mathematics'), ('JHS', 'English Language'), ('JHS', 'Integrated Science'),
  ('JHS', 'Social Studies'), ('JHS', 'ICT'), ('JHS', 'French'), ('JHS', 'RME'),
  ('JHS', 'Career Technology'), ('JHS', 'Ghanaian Language')
) as s(level, name)
where not exists (select 1 from public.subjects);

-- Frequently asked questions (shown on the website)
insert into public.faqs (category, question, answer, order_index)
select v.category, v.question, v.answer, v.ord
from (values
  ('admissions', 'Which levels does the school offer?',
   'Awutuman Preparatory School offers Pre-School, Kindergarten, Primary and Junior High School.', 0),
  ('admissions', 'How do I enrol my child?',
   'Admission is in progress. Submit the application form on this website or call the school on 024 332 5434 or 059 528 8856, and our admissions team will guide you.', 1),
  ('fees', 'Can fees be paid in instalments?',
   'Yes. The school offers flexible payment. Please call the school to agree a plan that suits your family.', 2),
  ('general', 'Is there a school bus?',
   'Yes, school buses are available. Please call the school to confirm whether a bus covers your area.', 3),
  ('general', 'Are there extra-curricular activities?',
   'Yes. Pupils take part in a range of extra-curricular activities alongside their classroom learning.', 4)
) as v(category, question, answer, ord)
where not exists (select 1 from public.faqs);

-- Done. Now sign up on your website, then run script 5.
