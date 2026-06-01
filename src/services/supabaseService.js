import { supabase } from "../lib/supabase";

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const generateStudentId = () => {
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `BLA-${year}-${rand}`;
};

// ─── AUTH SERVICES ───────────────────────────────────────────────────────────

export const authService = {
  signIn: async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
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
    let query = supabase
      .from("students")
      .select("*")
      .order("created_at", { ascending: false });
    if (filters.class_name) query = query.eq("class_name", filters.class_name);
    if (filters.search) query = query.ilike("full_name", `%${filters.search}%`);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },

  create: async (studentData) => {
    const payload = {
      full_name: studentData.full_name,
      class_name: studentData.class_id || studentData.class_name || "",
      gender: studentData.gender,
      parent_name: studentData.parent_name,
      parent_email: studentData.parent_email,
      parent_phone: studentData.parent_phone,
      student_id: generateStudentId(),
      status: "active",
      date_enrolled: new Date().toISOString().split("T")[0],
    };
    if (studentData.date_of_birth)
      payload.date_of_birth = studentData.date_of_birth;
    const { data, error } = await supabase
      .from("students")
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const payload = { ...updates };
    if (payload.class_id !== undefined) {
      payload.class_name = payload.class_id;
      delete payload.class_id;
    }
    const { data, error } = await supabase
      .from("students")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("students").delete().eq("id", id);
    if (error) throw error;
  },

  getByParent: async (parentId) => {
    const { data, error } = await supabase
      .from("students")
      .select("*")
      .eq("parent_id", parentId);
    if (error) throw error;
    return data || [];
  },
};

// ─── TEACHER SERVICES ────────────────────────────────────────────────────────

export const teacherService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from("teachers")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map((t) => ({
      ...t,
      name: t.full_name || t.name || "—",
      role: t.role_title || t.role || "—",
      employee_id:
        t.employee_id || `BLA-T-${String(t.id).slice(0, 6).toUpperCase()}`,
    }));
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from("teachers")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * Creates a Supabase Auth account + profile + teacher record via Edge Function.
   * The teacher receives a password-setup email automatically.
   */
  create: async (teacherData) => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session)
      throw new Error(
        "You must be logged in as admin to create teacher accounts.",
      );

    const supabaseUrl = process.env.REACT_APP_SUPABASE_URL;
    const response = await fetch(`${supabaseUrl}/functions/v1/create-teacher`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        full_name: teacherData.name || teacherData.full_name,
        email: teacherData.email,
        phone: teacherData.phone || null,
        role_title: teacherData.role || "Teacher",
        department: teacherData.department || null,
        qualification: teacherData.qualification || null,
      }),
    });

    const result = await response.json();
    if (!response.ok)
      throw new Error(result.error || "Failed to create teacher account");
    return result.teacher;
  },

  update: async (id, updates) => {
    const payload = {
      full_name: updates.name || updates.full_name,
      role_title: updates.role || updates.role_title,
      department: updates.department || null,
      qualification: updates.qualification || null,
      email: updates.email || null,
      phone: updates.phone || null,
    };
    Object.keys(payload).forEach(
      (k) => payload[k] === undefined && delete payload[k],
    );

    const { data, error } = await supabase
      .from("teachers")
      .update(payload)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;

    // Sync profile name/phone if linked
    if (data?.profile_id) {
      await supabase
        .from("profiles")
        .update({
          full_name: payload.full_name,
          phone: payload.phone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", data.profile_id);
    }
    return data;
  },

  delete: async (id) => {
    const { data: teacher } = await supabase
      .from("teachers")
      .select("profile_id")
      .eq("id", id)
      .single();

    const { error } = await supabase.from("teachers").delete().eq("id", id);
    if (error) throw error;

    if (teacher?.profile_id) {
      await supabase
        .from("profiles")
        .delete()
        .eq("id", teacher.profile_id)
        .catch(() => {});
    }
  },
};

// ─── CLASS SERVICES ──────────────────────────────────────────────────────────

export const classService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(`*, teachers(id, profiles(full_name))`)
      .order("level")
      .order("name");
    if (error) throw error;
    return data || [];
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from("classes")
      .select(`*, teachers(id, profiles(full_name))`)
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },

  create: async (classData) => {
    const { data, error } = await supabase
      .from("classes")
      .insert([classData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase
      .from("classes")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("classes").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── ATTENDANCE SERVICES ─────────────────────────────────────────────────────

export const attendanceService = {
  getByClass: async (classId, date) => {
    const { data, error } = await supabase
      .from("attendance")
      .select(`*, students(id, full_name, student_id)`)
      .eq("class_id", classId)
      .eq("date", date);
    if (error) throw error;
    return data || [];
  },

  getByStudent: async (studentId, filters = {}) => {
    let query = supabase
      .from("attendance")
      .select("*")
      .eq("student_id", studentId)
      .order("date", { ascending: false });
    if (filters.term) query = query.eq("term", filters.term);
    if (filters.year) query = query.eq("academic_year", filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  upsert: async (records) => {
    const { data, error } = await supabase
      .from("attendance")
      .upsert(records, { onConflict: "student_id,date" })
      .select();
    if (error) throw error;
    return data;
  },

  getSummary: async (studentId, academicYear, term) => {
    const { data, error } = await supabase
      .from("attendance")
      .select("status")
      .eq("student_id", studentId)
      .eq("academic_year", academicYear)
      .eq("term", term);
    if (error) throw error;
    const total = data.length;
    const present = data.filter((r) => r.status === "present").length;
    return {
      total,
      present,
      absent: total - present,
      percentage: total ? Math.round((present / total) * 100) : 0,
    };
  },
};

// ─── RESULTS SERVICES ────────────────────────────────────────────────────────

export const resultsService = {
  getByStudent: async (studentId, filters = {}) => {
    let query = supabase
      .from("results")
      .select(`*, subjects(name, code)`)
      .eq("student_id", studentId);
    if (filters.term) query = query.eq("term", filters.term);
    if (filters.year) query = query.eq("academic_year", filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  getByClass: async (classId, filters = {}) => {
    let query = supabase
      .from("results")
      .select(`*, students(id, full_name, student_id), subjects(name, code)`)
      .eq("class_id", classId);
    if (filters.term) query = query.eq("term", filters.term);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  upsert: async (records) => {
    const { data, error } = await supabase
      .from("results")
      .upsert(records, {
        onConflict: "student_id,subject_id,term,academic_year",
      })
      .select();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("results").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── FEES SERVICES ───────────────────────────────────────────────────────────

export const feesService = {
  getByStudent: async (studentId) => {
    const { data, error } = await supabase
      .from("fees")
      .select("*")
      .eq("student_id", studentId)
      .order("due_date", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  getAll: async (filters = {}) => {
    let query = supabase
      .from("fees")
      .select(`*, students(id, full_name), classes(name)`)
      .order("due_date", { ascending: false });
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.class_id) query = query.eq("class_id", filters.class_id);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  create: async (feeData) => {
    const { data, error } = await supabase
      .from("fees")
      .insert([feeData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase
      .from("fees")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  recordPayment: async (paymentData) => {
    const { data, error } = await supabase
      .from("payments")
      .insert([paymentData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  getPayments: async (feeId) => {
    const { data, error } = await supabase
      .from("payments")
      .select("*")
      .eq("fee_id", feeId)
      .order("paid_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// ─── ADMISSIONS SERVICES ─────────────────────────────────────────────────────

export const admissionsService = {
  getAll: async (filters = {}) => {
    let query = supabase
      .from("admissions")
      .select("*")
      .order("created_at", { ascending: false });
    if (filters.status) query = query.eq("status", filters.status);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from("admissions")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },

  create: async (applicationData) => {
    const { data, error } = await supabase
      .from("admissions")
      .insert([applicationData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  updateStatus: async (id, status, notes = "") => {
    const { data, error } = await supabase
      .from("admissions")
      .update({
        status,
        admin_notes: notes,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ─── ANNOUNCEMENTS SERVICES ──────────────────────────────────────────────────

export const announcementsService = {
  getAll: async (filters = {}) => {
    let query = supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });
    if (filters.audience)
      query = query.contains("audience", [filters.audience]);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  create: async (announcementData) => {
    const { data: result, error } = await supabase
      .from("announcements")
      .insert([announcementData])
      .select()
      .single();
    if (error) throw error;
    return result;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase
      .from("announcements")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase
      .from("announcements")
      .delete()
      .eq("id", id);
    if (error) throw error;
  },
};

// ─── BLOG SERVICES ───────────────────────────────────────────────────────────

export const blogService = {
  getAll: async (filters = {}) => {
    let query = supabase
      .from("blog_posts")
      .select("*")
      .order("published_at", { ascending: false });
    if (filters.category) query = query.eq("category", filters.category);
    if (filters.featured) query = query.eq("featured", true);
    if (filters.published) query = query.eq("is_published", true);
    if (filters.limit) query = query.limit(filters.limit);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  getBySlug: async (slug) => {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .single();
    if (error) throw error;
    return data;
  },

  create: async (postData) => {
    const { data, error } = await supabase
      .from("blog_posts")
      .insert([postData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase
      .from("blog_posts")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("blog_posts").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── GALLERY SERVICES ────────────────────────────────────────────────────────

export const galleryService = {
  getAll: async (filters = {}) => {
    let query = supabase
      .from("gallery")
      .select("*")
      .order("created_at", { ascending: false });
    if (filters.category) query = query.eq("category", filters.category);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  create: async (imageData) => {
    const { data, error } = await supabase
      .from("gallery")
      .insert([imageData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("gallery").delete().eq("id", id);
    if (error) throw error;
  },

  uploadImage: async (file, bucket = "gallery") => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}.${fileExt}`;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);
    if (error) throw error;
    const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return data.publicUrl;
  },
};

// ─── EVENTS SERVICES ─────────────────────────────────────────────────────────

export const eventsService = {
  getAll: async (filters = {}) => {
    let query = supabase
      .from("events")
      .select("*")
      .order("date", { ascending: true });
    if (filters.upcoming)
      query = query.gte("date", new Date().toISOString().split("T")[0]);
    if (filters.limit) query = query.limit(filters.limit);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  create: async (eventData) => {
    const { data, error } = await supabase
      .from("events")
      .insert([eventData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const { data, error } = await supabase
      .from("events")
      .update(updates)
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("events").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── TIMETABLE SERVICES ──────────────────────────────────────────────────────

export const timetableService = {
  getByClass: async (classId) => {
    const { data, error } = await supabase
      .from("timetable")
      .select(`*, subjects(name, code), teachers(id, full_name)`)
      .eq("class_id", classId)
      .order("day")
      .order("period");
    if (error) throw error;
    return data || [];
  },

  upsert: async (entries) => {
    const { data, error } = await supabase
      .from("timetable")
      .upsert(entries, { onConflict: "class_id,day,period" })
      .select();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("timetable").delete().eq("id", id);
    if (error) throw error;
  },
};

// ─── SUBJECTS SERVICES ───────────────────────────────────────────────────────

export const subjectsService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .order("name");
    if (error) throw error;
    return data || [];
  },

  getByLevel: async (level) => {
    const { data, error } = await supabase
      .from("subjects")
      .select("*")
      .eq("level", level)
      .order("name");
    if (error) throw error;
    return data || [];
  },

  create: async (subjectData) => {
    const { data, error } = await supabase
      .from("subjects")
      .insert([subjectData])
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ─── CONTACT FORM SERVICE ─────────────────────────────────────────────────────

export const contactService = {
  submit: async (formData) => {
    const { data, error } = await supabase
      .from("contact_messages")
      .insert([{ ...formData, created_at: new Date().toISOString() }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  getAll: async () => {
    const { data, error } = await supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },
};

// ─── USER SETTINGS SERVICE ────────────────────────────────────────────────────

export const userSettingsService = {
  get: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return {};
    const { data, error } = await supabase
      .from("user_settings")
      .select("settings")
      .eq("user_id", user.id)
      .single();
    if (error && error.code !== "PGRST116") throw error;
    return data?.settings || {};
  },

  save: async (settings) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");
    const { data, error } = await supabase
      .from("user_settings")
      .upsert(
        { user_id: user.id, settings, updated_at: new Date().toISOString() },
        { onConflict: "user_id" },
      )
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ─── DASHBOARD STATS ─────────────────────────────────────────────────────────

export const dashboardService = {
  getAdminStats: async () => {
    const [students, teachers, admissions, fees] = await Promise.all([
      supabase.from("students").select("id", { count: "exact", head: true }),
      supabase.from("teachers").select("id", { count: "exact", head: true }),
      supabase
        .from("admissions")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase.from("fees").select("amount, status"),
    ]);
    const totalFees =
      fees.data?.reduce((sum, f) => sum + (f.amount || 0), 0) || 0;
    const collectedFees =
      fees.data
        ?.filter((f) => f.status === "paid")
        .reduce((sum, f) => sum + (f.amount || 0), 0) || 0;
    return {
      totalStudents: students.count || 0,
      totalTeachers: teachers.count || 0,
      pendingAdmissions: admissions.count || 0,
      totalFees,
      collectedFees,
      feeCollection: totalFees
        ? Math.round((collectedFees / totalFees) * 100)
        : 0,
    };
  },
};
