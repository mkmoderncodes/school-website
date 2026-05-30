import { supabase } from '../lib/supabase';

// ─── AUTH SERVICES ───────────────────────────────────────────────────────────

export const authService = {
  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },
  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },
};

// ─── STUDENT SERVICES ────────────────────────────────────────────────────────

export const studentService = {
  getAll: async (filters = {}) => {
    let query = supabase.from('students').select(`*, classes(name, level), profiles(full_name, email, avatar_url)`).order('created_at', { ascending: false });
    if (filters.class_id) query = query.eq('class_id', filters.class_id);
    if (filters.search) query = query.ilike('profiles.full_name', `%${filters.search}%`);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  getById: async (id) => {
    const { data, error } = await supabase.from('students').select(`*, classes(name, level), profiles(full_name, email, avatar_url, phone)`).eq('id', id).single();
    if (error) throw error;
    return data;
  },

  create: async (studentData) => {
    const { data, error } = await supabase.from('students').insert([studentData]).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('students').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) throw error;
  },

  getByParent: async (parentId) => {
    const { data, error } = await supabase.from('students').select(`*, classes(name, level), profiles(full_name, avatar_url)`).eq('parent_id', parentId);
    if (error) throw error;
    return data;
  },
};

// ─── TEACHER SERVICES ────────────────────────────────────────────────────────

export const teacherService = {
  getAll: async () => {
    const { data, error } = await supabase.from('teachers').select(`*, profiles(full_name, email, avatar_url, phone)`).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },

  getById: async (id) => {
    const { data, error } = await supabase.from('teachers').select(`*, profiles(full_name, email, avatar_url, phone)`).eq('id', id).single();
    if (error) throw error;
    return data;
  },

  create: async (teacherData) => {
    const { data, error } = await supabase.from('teachers').insert([teacherData]).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('teachers').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── CLASS SERVICES ──────────────────────────────────────────────────────────

export const classService = {
  getAll: async () => {
    const { data, error } = await supabase.from('classes').select(`*, teachers(id, profiles(full_name))`).order('level').order('name');
    if (error) throw error;
    return data;
  },

  getById: async (id) => {
    const { data, error } = await supabase.from('classes').select(`*, teachers(id, profiles(full_name))`).eq('id', id).single();
    if (error) throw error;
    return data;
  },

  create: async (classData) => {
    const { data, error } = await supabase.from('classes').insert([classData]).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('classes').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── ATTENDANCE SERVICES ──────────────────────────────────────────────────────

export const attendanceService = {
  getByClass: async (classId, date) => {
    const { data, error } = await supabase.from('attendance').select(`*, students(id, profiles(full_name))`).eq('class_id', classId).eq('date', date);
    if (error) throw error;
    return data;
  },

  getByStudent: async (studentId, filters = {}) => {
    let query = supabase.from('attendance').select('*').eq('student_id', studentId).order('date', { ascending: false });
    if (filters.term) query = query.eq('term', filters.term);
    if (filters.year) query = query.eq('academic_year', filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  upsert: async (records) => {
    const { data, error } = await supabase.from('attendance').upsert(records, { onConflict: 'student_id,date' }).select();
    if (error) throw error;
    return data;
  },

  getSummary: async (studentId, academicYear, term) => {
    const { data, error } = await supabase.from('attendance').select('status').eq('student_id', studentId).eq('academic_year', academicYear).eq('term', term);
    if (error) throw error;
    const total = data.length;
    const present = data.filter((r) => r.status === 'present').length;
    return { total, present, absent: total - present, percentage: total ? Math.round((present / total) * 100) : 0 };
  },
};

// ─── RESULTS SERVICES ────────────────────────────────────────────────────────

export const resultsService = {
  getByStudent: async (studentId, filters = {}) => {
    let query = supabase.from('results').select(`*, subjects(name, code)`).eq('student_id', studentId);
    if (filters.term) query = query.eq('term', filters.term);
    if (filters.year) query = query.eq('academic_year', filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  getByClass: async (classId, filters = {}) => {
    let query = supabase.from('results').select(`*, students(id, profiles(full_name)), subjects(name, code)`).eq('class_id', classId);
    if (filters.term) query = query.eq('term', filters.term);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  upsert: async (records) => {
    const { data, error } = await supabase.from('results').upsert(records, { onConflict: 'student_id,subject_id,term,academic_year' }).select();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('results').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── FEES SERVICES ───────────────────────────────────────────────────────────

export const feesService = {
  getByStudent: async (studentId) => {
    const { data, error } = await supabase.from('fees').select('*').eq('student_id', studentId).order('due_date', { ascending: false });
    if (error) throw error;
    return data;
  },

  getAll: async (filters = {}) => {
    let query = supabase.from('fees').select(`*, students(id, profiles(full_name)), classes(name)`).order('due_date', { ascending: false });
    if (filters.status) query = query.eq('status', filters.status);
    if (filters.class_id) query = query.eq('class_id', filters.class_id);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  create: async (feeData) => {
    const { data, error } = await supabase.from('fees').insert([feeData]).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('fees').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  recordPayment: async (paymentData) => {
    const { data, error } = await supabase.from('payments').insert([paymentData]).select().single();
    if (error) throw error;
    return data;
  },

  getPayments: async (feeId) => {
    const { data, error } = await supabase.from('payments').select('*').eq('fee_id', feeId).order('paid_at', { ascending: false });
    if (error) throw error;
    return data;
  },
};

// ─── ADMISSIONS SERVICES ──────────────────────────────────────────────────────

export const admissionsService = {
  getAll: async (filters = {}) => {
    let query = supabase.from('admissions').select('*').order('created_at', { ascending: false });
    if (filters.status) query = query.eq('status', filters.status);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  getById: async (id) => {
    const { data, error } = await supabase.from('admissions').select('*').eq('id', id).single();
    if (error) throw error;
    return data;
  },

  create: async (applicationData) => {
    const { data, error } = await supabase.from('admissions').insert([applicationData]).select().single();
    if (error) throw error;
    return data;
  },

  updateStatus: async (id, status, notes = '') => {
    const { data, error } = await supabase.from('admissions').update({ status, admin_notes: notes, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },
};

// ─── ANNOUNCEMENTS SERVICES ───────────────────────────────────────────────────

export const announcementsService = {
  getAll: async (filters = {}) => {
    let query = supabase.from('announcements').select('*').order('created_at', { ascending: false });
    if (filters.audience) query = query.contains('audience', [filters.audience]);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  create: async (data) => {
    const { data: result, error } = await supabase.from('announcements').insert([data]).select().single();
    if (error) throw error;
    return result;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('announcements').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── BLOG SERVICES ───────────────────────────────────────────────────────────

export const blogService = {
  getAll: async (filters = {}) => {
    let query = supabase.from('blog_posts').select('*').order('published_at', { ascending: false });
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.featured) query = query.eq('featured', true);
    if (filters.published) query = query.eq('is_published', true);
    if (filters.limit) query = query.limit(filters.limit);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  getBySlug: async (slug) => {
    const { data, error } = await supabase.from('blog_posts').select('*').eq('slug', slug).single();
    if (error) throw error;
    return data;
  },

  create: async (postData) => {
    const { data, error } = await supabase.from('blog_posts').insert([postData]).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('blog_posts').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('blog_posts').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── GALLERY SERVICES ────────────────────────────────────────────────────────

export const galleryService = {
  getAll: async (filters = {}) => {
    let query = supabase.from('gallery').select('*').order('created_at', { ascending: false });
    if (filters.category) query = query.eq('category', filters.category);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  create: async (imageData) => {
    const { data, error } = await supabase.from('gallery').insert([imageData]).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('gallery').delete().eq('id', id);
    if (error) throw error;
  },

  uploadImage: async (file, bucket = 'gallery') => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const { error } = await supabase.storage.from(bucket).upload(fileName, file);
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  },
};

// ─── EVENTS SERVICES ─────────────────────────────────────────────────────────

export const eventsService = {
  getAll: async (filters = {}) => {
    let query = supabase.from('events').select('*').order('date', { ascending: true });
    if (filters.upcoming) query = query.gte('date', new Date().toISOString().split('T')[0]);
    if (filters.limit) query = query.limit(filters.limit);
    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  create: async (eventData) => {
    const { data, error } = await supabase.from('events').insert([eventData]).select().single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase.from('events').update(updates).eq('id', id).select().single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── TIMETABLE SERVICES ───────────────────────────────────────────────────────

export const timetableService = {
  getByClass: async (classId) => {
    const { data, error } = await supabase.from('timetable').select(`*, subjects(name, code), teachers(id, profiles(full_name))`).eq('class_id', classId).order('day').order('period');
    if (error) throw error;
    return data;
  },

  upsert: async (entries) => {
    const { data, error } = await supabase.from('timetable').upsert(entries, { onConflict: 'class_id,day,period' }).select();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from('timetable').delete().eq('id', id);
    if (error) throw error;
  },
};

// ─── SUBJECTS SERVICES ────────────────────────────────────────────────────────

export const subjectsService = {
  getAll: async () => {
    const { data, error } = await supabase.from('subjects').select('*').order('name');
    if (error) throw error;
    return data;
  },

  getByLevel: async (level) => {
    const { data, error } = await supabase.from('subjects').select('*').eq('level', level).order('name');
    if (error) throw error;
    return data;
  },

  create: async (subjectData) => {
    const { data, error } = await supabase.from('subjects').insert([subjectData]).select().single();
    if (error) throw error;
    return data;
  },
};

// ─── CONTACT FORM SERVICE ─────────────────────────────────────────────────────

export const contactService = {
  submit: async (formData) => {
    const { data, error } = await supabase.from('contact_messages').insert([{ ...formData, created_at: new Date().toISOString() }]).select().single();
    if (error) throw error;
    return data;
  },

  getAll: async () => {
    const { data, error } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },
};

// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────

export const dashboardService = {
  getAdminStats: async () => {
    const [students, teachers, admissions, fees] = await Promise.all([
      supabase.from('students').select('id', { count: 'exact', head: true }),
      supabase.from('teachers').select('id', { count: 'exact', head: true }),
      supabase.from('admissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('fees').select('amount, status'),
    ]);
    const totalFees = fees.data?.reduce((sum, f) => sum + (f.amount || 0), 0) || 0;
    const collectedFees = fees.data?.filter((f) => f.status === 'paid').reduce((sum, f) => sum + (f.amount || 0), 0) || 0;
    return {
      totalStudents: students.count || 0,
      totalTeachers: teachers.count || 0,
      pendingAdmissions: admissions.count || 0,
      totalFees,
      collectedFees,
      feeCollection: totalFees ? Math.round((collectedFees / totalFees) * 100) : 0,
    };
  },
};
