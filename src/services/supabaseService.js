import { supabase } from "../lib/supabase";

// ─── HELPERS ─────────────────────────────────────────────────────────────────

const generateStudentId = () => {
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 9000) + 1000);
  return `APS-${year}-${rand}`;
};

function isUUID(str) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    str,
  );
}

// Unique channel names prevent "cannot add callbacks after subscribe()" error
const uid = () => Date.now();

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
      .select(
        `
        id, student_id, date_of_birth, gender, address, medical_notes,
        date_enrolled, status, created_at, class_id, parent_id,
        full_name, class_name, parent_name, parent_email, parent_phone,
        profiles!students_profile_id_fkey ( full_name, email, phone ),
        classes ( id, name )
      `,
      )
      .order("created_at", { ascending: false });

    if (filters.class_id) query = query.eq("class_id", filters.class_id);
    if (filters.class_name) {
      const { data: classData } = await supabase
        .from("classes")
        .select("id")
        .eq("name", filters.class_name);
      if (classData?.length)
        query = query.in(
          "class_id",
          classData.map((c) => c.id),
        );
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data || []).map((s) => ({
      ...s,
      full_name: s.profiles?.full_name || s.full_name || "Unknown",
      email: s.profiles?.email || s.email || "",
      phone: s.profiles?.phone || s.phone || "",
      class_name: s.classes?.name || s.class_name || "",
      name: s.profiles?.full_name || s.full_name || "Unknown",
      studentId: s.student_id,
    }));
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from("students")
      .select(
        `*, profiles!students_profile_id_fkey ( full_name, email, phone, avatar_url ), classes ( id, name )`,
      )
      .eq("id", id)
      .single();
    if (error) throw error;
    return {
      ...data,
      full_name: data.profiles?.full_name || data.full_name || "Unknown",
      class_name: data.classes?.name || data.class_name || "",
    };
  },

  getByClass: async (classId) => {
    const { data, error } = await supabase
      .from("students")
      .select(
        `
        id, student_id, date_of_birth, gender, status, full_name,
        profiles!students_profile_id_fkey ( full_name, avatar_url )
      `,
      )
      .eq("class_id", classId)
      .eq("status", "active")
      .order("created_at");
    if (error) throw error;

    return (data || []).map((s) => ({
      ...s,
      full_name: s.profiles?.full_name || s.full_name || "Unknown",
      name: s.profiles?.full_name || s.full_name || "Unknown",
      avatar_url: s.profiles?.avatar_url || null,
      studentId: s.student_id,
    }));
  },

  create: async (studentData) => {
    let classId = studentData.class_id;
    if (classId && !isUUID(classId)) {
      const { data: cls } = await supabase
        .from("classes")
        .select("id")
        .eq("name", classId)
        .maybeSingle();
      classId = cls?.id || null;
    }

    // parent_id references profiles(id) — only set if parent has signed up
    let parentProfileId = null;
    if (studentData.parent_email) {
      const { data: parentProfile } = await supabase
        .from("profiles")
        .select("id")
        .eq("email", studentData.parent_email.toLowerCase().trim())
        .eq("role", "parent")
        .maybeSingle();
      parentProfileId = parentProfile?.id || null;
    }

    const payload = {
      student_id: generateStudentId(),
      class_id: classId,
      parent_id: parentProfileId, // null if parent hasn't signed up yet
      date_of_birth: studentData.date_of_birth || null,
      gender: studentData.gender || null,
      status: "active",
      date_enrolled: new Date().toISOString().split("T")[0],
      // Flat display fields (stored on student row for easy querying)
      full_name: studentData.full_name || null,
      parent_name: studentData.parent_name || null,
      parent_email: studentData.parent_email || null,
      parent_phone: studentData.parent_phone || null,
      address: studentData.address || null,
    };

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
    if (payload.class_id && !isUUID(payload.class_id)) {
      const { data: cls } = await supabase
        .from("classes")
        .select("id")
        .eq("name", payload.class_id)
        .maybeSingle();
      payload.class_id = cls?.id || payload.class_id;
    }
    delete payload.name;
    delete payload.studentId;
    delete payload.profiles;
    delete payload.classes;
    delete payload.class_name;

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
      .select(
        `id, student_id, full_name, profiles!students_profile_id_fkey ( full_name, avatar_url ), classes ( name )`,
      )
      .eq("parent_id", parentId);
    if (error) throw error;
    return (data || []).map((s) => ({
      ...s,
      full_name: s.profiles?.full_name || s.full_name || "Unknown",
      class_name: s.classes?.name || "",
    }));
  },

  // Link a parent profile to a student (called after parent signs up)
  linkParent: async (studentId, parentEmail) => {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", parentEmail.toLowerCase().trim())
      .eq("role", "parent")
      .maybeSingle();
    if (!profile)
      throw new Error(
        "No parent account found. The parent must sign up first.",
      );
    const { data, error } = await supabase
      .from("students")
      .update({ parent_id: profile.id })
      .eq("id", studentId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  subscribe: (classId, callback) => {
    const config = classId
      ? {
          event: "*",
          schema: "public",
          table: "students",
          filter: `class_id=eq.${classId}`,
        }
      : { event: "*", schema: "public", table: "students" };
    return supabase
      .channel(`students-${classId || "all"}-${uid()}`)
      .on("postgres_changes", config, callback)
      .subscribe();
  },
};

// ─── PARENT LINK SERVICE ─────────────────────────────────────────────────────

export const parentLinkService = {
  getAllParentProfiles: async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "parent")
      .order("full_name");
    if (error) throw error;
    return data || [];
  },

  linkParentToStudent: async (
    parentProfileId,
    studentId,
    relationship = "parent",
  ) => {
    // Insert into parent_student_links
    await supabase
      .from("parent_student_links")
      .upsert(
        { parent_id: parentProfileId, student_id: studentId, relationship },
        { onConflict: "parent_id,student_id" },
      );
    // Also update students.parent_id
    const { data, error } = await supabase
      .from("students")
      .update({ parent_id: parentProfileId })
      .eq("id", studentId)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
};

// ─── PARENT SERVICES ─────────────────────────────────────────────────────────

export const parentService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from("parents")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },
  getById: async (id) => {
    const { data, error } = await supabase
      .from("parents")
      .select("*")
      .eq("id", id)
      .single();
    if (error) throw error;
    return data;
  },
  getByEmail: async (email) => {
    const { data, error } = await supabase
      .from("parents")
      .select("*")
      .eq("email", email.toLowerCase().trim())
      .maybeSingle();
    if (error) throw error;
    return data;
  },
  create: async (parentData) => {
    const { data, error } = await supabase
      .from("parents")
      .insert([
        {
          full_name: parentData.full_name,
          email: parentData.email.toLowerCase().trim(),
          phone: parentData.phone || null,
        },
      ])
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  update: async (id, updates) => {
    const { data, error } = await supabase
      .from("parents")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  delete: async (id) => {
    const { error } = await supabase.from("parents").delete().eq("id", id);
    if (error) throw error;
  },
  getChildren: async (parentId) => {
    const { data, error } = await supabase
      .from("students")
      .select(
        `id, student_id, status, full_name, profiles!students_profile_id_fkey ( full_name, avatar_url ), classes ( name )`,
      )
      .eq("parent_id", parentId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data || []).map((s) => ({
      ...s,
      full_name: s.profiles?.full_name || s.full_name || "Unknown",
      class_name: s.classes?.name || "",
    }));
  },
};

// ─── TEACHER SERVICES ────────────────────────────────────────────────────────

export const teacherService = {
  getAll: async () => {
    // Visitors who are not signed in get a safe public list (no email/phone).
    const {
      data: { session },
    } = await supabase.auth.getSession();
    let rows;
    if (session) {
      const { data, error } = await supabase
        .from("teachers")
        .select(
          `id, employee_id, full_name, email, phone, department, qualification, role_title, is_leadership, join_date, status, profile_id, profiles ( id, full_name, email, phone, avatar_url )`,
        )
        .order("created_at", { ascending: false });
      if (error) throw error;
      rows = data || [];
    } else {
      const { data, error } = await supabase.rpc("get_public_staff");
      if (error) throw error;
      rows = (data || []).map((t) => ({
        ...t,
        profiles: { full_name: t.full_name, avatar_url: t.avatar_url },
      }));
    }
    return rows.map((t) => {
      const role = t.role_title || "Teacher";
      return {
        ...t,
        name: t.profiles?.full_name || t.full_name || "—",
        full_name: t.profiles?.full_name || t.full_name || "—",
        email: t.profiles?.email || t.email || "",
        phone: t.profiles?.phone || t.phone || "",
        avatar_url: t.profiles?.avatar_url || null,
        role,
        employee_id:
          t.employee_id || `APS-T-${String(t.id).slice(0, 6).toUpperCase()}`,
        isLeadership:
          Boolean(t.is_leadership) ||
          /principal|head|deputy|director|coordinator|supervisor|administrator/i.test(
            role,
          ),
      };
    });
  },

  getById: async (id) => {
    const { data, error } = await supabase
      .from("teachers")
      .select(`*, profiles ( full_name, email, phone, avatar_url )`)
      .eq("id", id)
      .single();
    if (error) throw error;
    return {
      ...data,
      name: data.profiles?.full_name || "—",
      full_name: data.profiles?.full_name || "—",
      email: data.profiles?.email || "",
    };
  },

  getMyRecord: async (profileId) => {
    const { data, error } = await supabase
      .from("teachers")
      .select("id, profile_id, department, role_title")
      .eq("profile_id", profileId)
      .maybeSingle();
    if (error) throw error;
    return data;
  },

  getMyClass: async (profileId) => {
    const { data: teacher } = await supabase
      .from("teachers")
      .select("id")
      .eq("profile_id", profileId)
      .maybeSingle();
    if (!teacher) return null;
    const { data: cls } = await supabase
      .from("classes")
      .select("id, name")
      .eq("teacher_id", teacher.id)
      .maybeSingle();
    return cls;
  },

  // Adds the teacher record and invites their email (admin only).
  // The teacher then registers on the website with the SAME email and is
  // linked automatically. `setup_link` is the page to send them.
  create: async (teacherData) => {
    const { data, error } = await supabase.rpc("admin_create_teacher", {
      p_full_name: teacherData.name || teacherData.full_name,
      p_email: teacherData.email,
      p_phone: teacherData.phone || null,
      p_role_title: teacherData.role || "Teacher",
      p_department: teacherData.department || null,
      p_qualification: teacherData.qualification || null,
    });
    if (error) throw error;
    return {
      ...data,
      setup_link: `${window.location.origin}/signup`,
      email_sent: false,
    };
  },

  update: async (id, updates) => {
    const payload = {
      role_title: updates.role || updates.role_title || undefined,
      department: updates.department ?? null,
      qualification: updates.qualification ?? null,
    };
    Object.keys(payload).forEach(
      (k) => payload[k] === undefined && delete payload[k],
    );
    const { data, error } = await supabase
      .from("teachers")
      .update(payload)
      .eq("id", id)
      .select("*, profiles ( full_name, email, phone )")
      .single();
    if (error) throw error;
    if (
      data?.profile_id &&
      (updates.name || updates.full_name || updates.phone)
    ) {
      await supabase
        .from("profiles")
        .update({
          full_name: updates.name || updates.full_name || undefined,
          phone: updates.phone || undefined,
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
    if (teacher?.profile_id)
      await supabase
        .from("profiles")
        .delete()
        .eq("id", teacher.profile_id)
        .catch(() => {});
  },

  // CORRECT pattern: .on().subscribe() with unique channel name
  subscribe: (callback) => {
    return supabase
      .channel(`teachers-realtime-${uid()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "teachers" },
        callback,
      )
      .subscribe();
  },
};

// ─── CLASS SERVICES ──────────────────────────────────────────────────────────

export const classService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from("classes")
      .select(`*, teachers ( id, profiles ( full_name ) )`)
      .order("level")
      .order("name");
    if (error) throw error;
    return data || [];
  },
  getById: async (id) => {
    const { data, error } = await supabase
      .from("classes")
      .select(`*, teachers ( id, profiles ( full_name ) )`)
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
      .select(
        `*, students ( id, student_id, full_name, profiles!students_profile_id_fkey ( full_name ) )`,
      )
      .eq("class_id", classId)
      .eq("date", date);
    if (error) throw error;
    return (data || []).map((a) => ({
      ...a,
      student_name:
        a.students?.profiles?.full_name || a.students?.full_name || "Unknown",
    }));
  },

  getByStudent: async (studentId, filters = {}) => {
    let query = supabase
      .from("attendance")
      .select("id, date, status, reason, term, academic_year")
      .eq("student_id", studentId)
      .order("date", { ascending: false });
    if (filters.term) query = query.eq("term", filters.term);
    if (filters.year) query = query.eq("academic_year", filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  upsert: async (records) => {
    const clean = records.map((r) => ({
      student_id: r.student_id,
      class_id: r.class_id,
      date: r.date,
      status: r.status,
      reason: r.reason || null,
      academic_year: r.academic_year || "2024/2025",
      term: r.term || "Term 1",
    }));
    const { data, error } = await supabase
      .from("attendance")
      .upsert(clean, { onConflict: "student_id,date" })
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

  subscribe: (classId, callback) => {
    return supabase
      .channel(`attendance-${classId}-${uid()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attendance",
          filter: `class_id=eq.${classId}`,
        },
        callback,
      )
      .subscribe();
  },

  subscribeForStudent: (studentId, callback) => {
    return supabase
      .channel(`attendance-student-${studentId}-${uid()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attendance",
          filter: `student_id=eq.${studentId}`,
        },
        callback,
      )
      .subscribe();
  },
};

// ─── RESULTS SERVICES ────────────────────────────────────────────────────────

export const resultsService = {
  getByStudent: async (studentId, filters = {}) => {
    let query = supabase
      .from("results")
      .select(`*, subjects ( name, code )`)
      .eq("student_id", studentId);
    if (filters.term) query = query.eq("term", filters.term);
    if (filters.year) query = query.eq("academic_year", filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((r) => ({
      ...r,
      subject_name: r.subjects?.name || "Unknown Subject",
    }));
  },

  getByClass: async (classId, filters = {}) => {
    let query = supabase
      .from("results")
      .select(
        `*, students ( id, student_id, full_name, profiles!students_profile_id_fkey ( full_name ) ), subjects ( name, code )`,
      )
      .eq("class_id", classId);
    if (filters.term) query = query.eq("term", filters.term);
    if (filters.year) query = query.eq("academic_year", filters.year);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  upsert: async (records) => {
    const subjectNames = [
      ...new Set(records.map((r) => r.subject_id).filter(Boolean)),
    ];
    const nonUUIDs = subjectNames.filter((s) => !isUUID(s));
    let nameToId = {};
    if (nonUUIDs.length) {
      const { data: subjects } = await supabase
        .from("subjects")
        .select("id, name")
        .in("name", nonUUIDs);
      (subjects || []).forEach((s) => {
        nameToId[s.name] = s.id;
      });
    }
    const clean = records
      .map((r) => ({
        student_id: r.student_id,
        class_id: r.class_id,
        subject_id: isUUID(r.subject_id)
          ? r.subject_id
          : nameToId[r.subject_id] || null,
        class_score: Number(r.class_score) || 0,
        exam_score: Number(r.exam_score) || 0,
        term: r.term,
        academic_year: r.academic_year || "2024/2025",
        remark: r.remark || null,
      }))
      .filter((r) => r.subject_id);
    if (!clean.length)
      throw new Error(
        "No valid subject IDs found. Ensure subjects are seeded in the database.",
      );
    const { data, error } = await supabase
      .from("results")
      .upsert(clean, { onConflict: "student_id,subject_id,term,academic_year" })
      .select();
    if (error) throw error;
    return data;
  },

  delete: async (id) => {
    const { error } = await supabase.from("results").delete().eq("id", id);
    if (error) throw error;
  },

  subscribe: (classId, callback) => {
    return supabase
      .channel(`results-${classId}-${uid()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "results",
          filter: `class_id=eq.${classId}`,
        },
        callback,
      )
      .subscribe();
  },

  subscribeForStudent: (studentId, callback) => {
    return supabase
      .channel(`results-student-${studentId}-${uid()}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "results",
          filter: `student_id=eq.${studentId}`,
        },
        callback,
      )
      .subscribe();
  },
};

// ─── FEES SERVICES ───────────────────────────────────────────────────────────

export const feesService = {
  getByStudent: async (studentId) => {
    const { data, error } = await supabase
      .from("fees")
      .select(
        "id, fee_type, description, amount, amount_paid, status, term, academic_year, due_date, created_at",
      )
      .eq("student_id", studentId)
      .order("due_date", { ascending: false });
    if (error) throw error;
    return data || [];
  },

  getAll: async (filters = {}) => {
    let query = supabase
      .from("fees")
      .select(
        `*, students ( id, student_id, full_name, profiles!students_profile_id_fkey ( full_name ) ), classes ( name )`,
      )
      .order("due_date", { ascending: false });
    if (filters.status) query = query.eq("status", filters.status);
    if (filters.class_id) query = query.eq("class_id", filters.class_id);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((f) => ({
      ...f,
      student_name:
        f.students?.profiles?.full_name || f.students?.full_name || "Unknown",
      class_name: f.classes?.name || "",
    }));
  },

  create: async (feeData) => {
    if (!feeData.student_id)
      throw new Error(
        "A valid student must be selected to create a fee record.",
      );
    const payload = {
      student_id: feeData.student_id,
      class_id: feeData.class_id || null,
      fee_type: feeData.fee_type,
      description: feeData.description || feeData.fee_type,
      amount: Number(feeData.amount),
      amount_paid: Number(feeData.amount_paid || 0),
      status: feeData.status || "unpaid",
      term: feeData.term,
      academic_year: feeData.academic_year || "2024/2025",
      due_date: feeData.due_date || null,
    };
    const { data, error } = await supabase
      .from("fees")
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  update: async (id, updates) => {
    const payload = { ...updates, updated_at: new Date().toISOString() };
    delete payload.students;
    delete payload.classes;
    delete payload.student_name;
    delete payload.class_name;
    const { data, error } = await supabase
      .from("fees")
      .update(payload)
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
    const { data: fee } = await supabase
      .from("fees")
      .select("amount, amount_paid")
      .eq("id", paymentData.fee_id)
      .single();
    if (fee) {
      const newPaid = (fee.amount_paid || 0) + paymentData.amount;
      await supabase
        .from("fees")
        .update({
          amount_paid: newPaid,
          status: newPaid >= fee.amount ? "paid" : "partial",
          updated_at: new Date().toISOString(),
        })
        .eq("id", paymentData.fee_id);
    }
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

  // CORRECT pattern with unique channel name
  subscribe: (studentId, callback) => {
    const key = studentId || "all";
    const config = studentId
      ? {
          event: "*",
          schema: "public",
          table: "fees",
          filter: `student_id=eq.${studentId}`,
        }
      : { event: "*", schema: "public", table: "fees" };
    return supabase
      .channel(`fees-${key}-${uid()}`)
      .on("postgres_changes", config, callback)
      .subscribe();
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
    // Visitors may submit but not read applications, so no .select() here.
    const { error } = await supabase.from("admissions").insert([applicationData]);
    if (error) throw error;
    return { ...applicationData, status: "pending" };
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

  subscribe: (callback) => {
    return supabase
      .channel(`admissions-realtime-${uid()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "admissions" },
        callback,
      )
      .subscribe();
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
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("announcements")
      .insert([{ ...announcementData, created_by: user?.id || null }])
      .select()
      .single();
    if (error) throw error;
    return data;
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

  subscribe: (callback) => {
    return supabase
      .channel(`announcements-realtime-${uid()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "announcements" },
        callback,
      )
      .subscribe();
  },
};

// ─── FAQ SERVICES ────────────────────────────────────────────────────────────

export const faqService = {
  getAll: async (filters = {}) => {
    let query = supabase
      .from("faqs")
      .select("*")
      .order("order_index", { ascending: true });
    if (filters.category) query = query.eq("category", filters.category);
    if (filters.published) query = query.eq("is_published", true);
    if (filters.limit) query = query.limit(filters.limit);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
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
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from("gallery")
      .insert([{ ...imageData, uploaded_by: user?.id || null }])
      .select()
      .single();
    if (error) throw error;
    return data;
  },
  delete: async (id) => {
    const { error } = await supabase.from("gallery").delete().eq("id", id);
    if (error) throw error;
  },
  // Upload a local file → returns public URL
  uploadFile: async (file, bucket = "gallery") => {
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["jpg", "jpeg", "png", "gif", "webp"].includes(ext))
      throw new Error("Only image files allowed (jpg, png, gif, webp).");
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, { cacheControl: "3600", upsert: false });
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
  uploadImage: async (file) => galleryService.uploadFile(file, "events"),
};

// ─── TIMETABLE SERVICES ──────────────────────────────────────────────────────

export const timetableService = {
  getByClass: async (classId) => {
    const { data, error } = await supabase
      .from("timetable")
      .select(
        `*, subjects ( name, code ), teachers ( id, profiles ( full_name ) )`,
      )
      .eq("class_id", classId)
      .order("day")
      .order("period");
    if (error) throw error;
    return (data || []).map((t) => ({
      ...t,
      teacher_name: t.teachers?.profiles?.full_name || "—",
      subject_name: t.subjects?.name || "—",
    }));
  },
  upsert: async (entries) => {
    const { data, error } = await supabase
      .from("timetable")
      .upsert(entries, { onConflict: "class_id,day,period,academic_year" })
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

// ─── STAFF INVITATIONS SERVICES ──────────────────────────────────────────────

export const staffInvitationService = {
  getAll: async () => {
    const { data, error } = await supabase
      .from("staff_invitations")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  },
  create: async (invitationData) => {
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session)
      throw new Error("You must be logged in to create invitations.");
    const payload = {
      email: invitationData.email.toLowerCase().trim(),
      role: invitationData.role,
      full_name: invitationData.full_name,
      department: invitationData.department,
      invited_by: session.user.id,
      used: false,
      expires_at: invitationData.expires_at,
    };
    const { data, error } = await supabase
      .from("staff_invitations")
      .insert([payload])
      .select()
      .single();
    if (error) {
      if (error.code === "23505")
        throw new Error("An invitation for this email already exists.");
      throw error;
    }
    return data;
  },
  delete: async (id) => {
    const { error } = await supabase
      .from("staff_invitations")
      .delete()
      .eq("id", id);
    if (error) throw error;
  },
};

// ─── CONTACT FORM SERVICE ─────────────────────────────────────────────────────

export const contactService = {
  submit: async (formData) => {
    const { error } = await supabase
      .from("contact_messages")
      .insert([formData]);
    if (error) throw error;
    return { ...formData, is_read: false };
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
      .maybeSingle();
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
