import { useState, useEffect, useCallback, useRef } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

// ─── Mock fallback data — used ONLY when Supabase is not configured ───────────
const MOCK_CHILDREN = [
  {
    id: "mock-c1",
    name: "Kwame Asante Jr.",
    class_name: "JHS 3A",
    student_id: "BLA-2024-0101",
    avatar_url: null,
  },
  {
    id: "mock-c2",
    name: "Akua Asante",
    class_name: "Primary 5B",
    student_id: "BLA-2024-0102",
    avatar_url: null,
  },
];
const MOCK_ATTENDANCE = [
  { id: 1, date: "2024-11-25", status: "present", reason: null },
  { id: 2, date: "2024-11-22", status: "present", reason: null },
  { id: 3, date: "2024-11-21", status: "absent", reason: "Sick" },
  { id: 4, date: "2024-11-20", status: "present", reason: null },
  { id: 5, date: "2024-11-19", status: "present", reason: null },
  { id: 6, date: "2024-11-18", status: "late", reason: null },
  { id: 7, date: "2024-11-15", status: "present", reason: null },
  { id: 8, date: "2024-11-14", status: "present", reason: null },
];
const MOCK_RESULTS = [
  {
    id: 1,
    subject_name: "Mathematics",
    class_score: 28,
    exam_score: 58,
    total_score: 86,
    term: "Term 1",
    academic_year: "2024/2025",
  },
  {
    id: 2,
    subject_name: "English Language",
    class_score: 25,
    exam_score: 55,
    total_score: 80,
    term: "Term 1",
    academic_year: "2024/2025",
  },
  {
    id: 3,
    subject_name: "Integrated Science",
    class_score: 30,
    exam_score: 60,
    total_score: 90,
    term: "Term 1",
    academic_year: "2024/2025",
  },
  {
    id: 4,
    subject_name: "Social Studies",
    class_score: 22,
    exam_score: 52,
    total_score: 74,
    term: "Term 1",
    academic_year: "2024/2025",
  },
  {
    id: 5,
    subject_name: "ICT",
    class_score: 27,
    exam_score: 56,
    total_score: 83,
    term: "Term 1",
    academic_year: "2024/2025",
  },
  {
    id: 6,
    subject_name: "French",
    class_score: 18,
    exam_score: 45,
    total_score: 63,
    term: "Term 1",
    academic_year: "2024/2025",
  },
  {
    id: 7,
    subject_name: "RME",
    class_score: 24,
    exam_score: 54,
    total_score: 78,
    term: "Term 1",
    academic_year: "2024/2025",
  },
];
const MOCK_FEES = [
  {
    id: 1,
    description: "Tuition Fee – Term 2",
    fee_type: "Tuition",
    amount: 2500,
    amount_paid: 2500,
    status: "paid",
    term: "Term 2",
    due_date: null,
  },
  {
    id: 2,
    description: "Activity Fee – Term 2",
    fee_type: "Activity Fee",
    amount: 500,
    amount_paid: 500,
    status: "paid",
    term: "Term 2",
    due_date: null,
  },
  {
    id: 3,
    description: "Development Levy – Term 2",
    fee_type: "Development Levy",
    amount: 300,
    amount_paid: 0,
    status: "unpaid",
    term: "Term 2",
    due_date: "2025-01-15",
  },
  {
    id: 4,
    description: "Bus Fee – Term 2",
    fee_type: "Bus Fee",
    amount: 800,
    amount_paid: 400,
    status: "partial",
    term: "Term 2",
    due_date: "2025-01-15",
  },
];
const MOCK_HOMEWORK = [
  {
    id: 1,
    subject: "Mathematics",
    title: "Quadratic Equations – Exercise 4",
    dueDate: "2024-12-10",
    status: "pending",
    teacher: "Mr. Amponsah",
  },
  {
    id: 2,
    subject: "English",
    title: "Essay: My Future Career Goals",
    dueDate: "2024-12-08",
    status: "submitted",
    teacher: "Ms. Bonsu",
  },
  {
    id: 3,
    subject: "Science",
    title: "Lab Report: Osmosis Experiment",
    dueDate: "2024-12-12",
    status: "pending",
    teacher: "Ms. Frimpong",
  },
  {
    id: 4,
    subject: "Social Studies",
    title: "Map Work – West African Countries",
    dueDate: "2024-12-05",
    status: "overdue",
    teacher: "Mr. Quaye",
  },
];
const MOCK_NOTICES = [
  {
    id: 1,
    title: "Term 2 Reopening Date",
    content:
      "Students resume on Monday, 13th January 2025. All fees must be cleared before resumption.",
    date: "2024-12-10",
    priority: "high",
  },
  {
    id: 2,
    title: "Speech & Prize Giving Day",
    content:
      "You are cordially invited to the Annual Speech & Prize Giving Day on 28th March 2025.",
    date: "2024-12-05",
    priority: "medium",
  },
  {
    id: 3,
    title: "End of Term Examinations",
    content:
      "End of Term 1 examinations will run from 2nd December to 13th December 2024.",
    date: "2024-11-25",
    priority: "medium",
  },
];

// ─── useParentChildren ────────────────────────────────────────────────────────
export const useParentChildren = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const channelRef = useRef(null);

  const fetchChildren = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured) {
      setChildren(MOCK_CHILDREN);
      setLoading(false);
      return;
    }

    try {
      // Primary: students where parent_id matches the logged-in user's profile id
      const { data: direct, error: directErr } = await supabase
        .from("students")
        .select(
          `
          id, student_id,
          classes ( name ),
          profiles!students_profile_id_fkey ( full_name, avatar_url )
        `,
        )
        .eq("parent_id", user.id);

      if (directErr) throw directErr;

      let allChildren = (direct || []).map((s) => ({
        id: s.id,
        name: s.profiles?.full_name || "Unknown Student",
        class_name: s.classes?.name || "Unknown Class",
        student_id: s.student_id,
        avatar_url: s.profiles?.avatar_url || null,
      }));

      // Secondary: parent_student_links (explicit many-to-many links)
      const { data: linked } = await supabase
        .from("parent_student_links")
        .select(
          `
          student_id,
          students (
            id, student_id,
            classes ( name ),
            profiles!students_profile_id_fkey ( full_name, avatar_url )
          )
        `,
        )
        .eq("parent_id", user.id);

      if (linked?.length) {
        const linkedIds = new Set(allChildren.map((c) => c.id));
        for (const link of linked) {
          const s = link.students;
          if (s && !linkedIds.has(s.id)) {
            allChildren.push({
              id: s.id,
              name: s.profiles?.full_name || "Unknown Student",
              class_name: s.classes?.name || "Unknown Class",
              student_id: s.student_id,
              avatar_url: s.profiles?.avatar_url || null,
            });
            linkedIds.add(s.id);
          }
        }
      }

      setChildren(allChildren);
      setError(null);
    } catch (err) {
      console.error("useParentChildren error:", err);
      setError(err.message);
      setChildren([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchChildren();
    if (!isSupabaseConfigured || !user) return;

    if (channelRef.current) supabase.removeChannel(channelRef.current);

    channelRef.current = supabase
      .channel(`parent-children-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        fetchChildren,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "parent_student_links" },
        fetchChildren,
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [fetchChildren, user]);

  return { children, loading, error, refetch: fetchChildren };
};

// ─── useChildAttendance ───────────────────────────────────────────────────────
export const useChildAttendance = (
  childId,
  term = "Term 1",
  year = "2024/2025",
) => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const fetchAttendance = useCallback(async () => {
    if (!childId) {
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setRecords(MOCK_ATTENDANCE);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("attendance")
        .select("id, date, status, reason, term, academic_year")
        .eq("student_id", childId)
        .eq("academic_year", year)
        .eq("term", term)
        .order("date", { ascending: false });
      if (error) throw error;
      setRecords(data || []);
    } catch (err) {
      console.error("useChildAttendance error:", err);
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [childId, term, year]);

  useEffect(() => {
    setLoading(true);
    fetchAttendance();
    if (!isSupabaseConfigured || !childId || childId.startsWith("mock-"))
      return;

    if (channelRef.current) supabase.removeChannel(channelRef.current);
    channelRef.current = supabase
      .channel(`attendance-parent-${childId}-${term}-${year}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attendance",
          filter: `student_id=eq.${childId}`,
        },
        fetchAttendance,
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [fetchAttendance, childId, term, year]);

  return { records, loading, refetch: fetchAttendance };
};

// ─── useChildResults ──────────────────────────────────────────────────────────
export const useChildResults = (
  childId,
  term = "Term 1",
  year = "2024/2025",
) => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const fetchResults = useCallback(async () => {
    if (!childId) {
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setResults(MOCK_RESULTS);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("results")
        .select(
          "id, class_score, exam_score, total_score, term, academic_year, subjects ( name )",
        )
        .eq("student_id", childId)
        .eq("academic_year", year)
        .eq("term", term);
      if (error) throw error;
      setResults(
        (data || []).map((r) => ({
          ...r,
          subject_name: r.subjects?.name || "Unknown Subject",
        })),
      );
    } catch (err) {
      console.error("useChildResults error:", err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [childId, term, year]);

  useEffect(() => {
    setLoading(true);
    fetchResults();
    if (!isSupabaseConfigured || !childId || childId.startsWith("mock-"))
      return;

    if (channelRef.current) supabase.removeChannel(channelRef.current);
    channelRef.current = supabase
      .channel(`results-parent-${childId}-${term}-${year}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "results",
          filter: `student_id=eq.${childId}`,
        },
        fetchResults,
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [fetchResults, childId, term, year]);

  return { results, loading, refetch: fetchResults };
};

// ─── useChildFees ─────────────────────────────────────────────────────────────
export const useChildFees = (childId) => {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const fetchFees = useCallback(async () => {
    if (!childId) {
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setFees(MOCK_FEES);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("fees")
        .select(
          "id, fee_type, description, amount, amount_paid, status, term, academic_year, due_date, created_at",
        )
        .eq("student_id", childId)
        .order("due_date", { ascending: false });
      if (error) throw error;
      setFees(data || []);
    } catch (err) {
      console.error("useChildFees error:", err);
      setFees([]);
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    setLoading(true);
    fetchFees();
    if (!isSupabaseConfigured || !childId || childId.startsWith("mock-"))
      return;

    if (channelRef.current) supabase.removeChannel(channelRef.current);
    channelRef.current = supabase
      .channel(`fees-parent-${childId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "fees",
          filter: `student_id=eq.${childId}`,
        },
        fetchFees,
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [fetchFees, childId]);

  return { fees, loading, refetch: fetchFees };
};

// ─── useChildHomework ─────────────────────────────────────────────────────────
export const useChildHomework = (childId) => {
  const [homework, setHomework] = useState([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const fetchHomework = useCallback(async () => {
    if (!childId) {
      setLoading(false);
      return;
    }
    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setHomework(MOCK_HOMEWORK);
      setLoading(false);
      return;
    }
    try {
      const { data: student, error: studentErr } = await supabase
        .from("students")
        .select("class_id")
        .eq("id", childId)
        .single();
      if (studentErr) throw studentErr;
      if (!student?.class_id) {
        setHomework([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("assignments")
        .select(
          `
          id, title, description, due_date, term,
          subjects ( name ),
          teachers ( profiles ( full_name ) ),
          assignment_submissions ( id, status, submitted_at, grade, student_id )
        `,
        )
        .eq("class_id", student.class_id)
        .order("due_date", { ascending: true });
      if (error) throw error;

      const today = new Date().toISOString().split("T")[0];
      const mapped = (data || []).map((a) => {
        const submission = (a.assignment_submissions || []).find(
          (sub) => sub.student_id === childId,
        );
        let status = "pending";
        if (submission) {
          status = submission.status || "submitted";
        } else if (a.due_date && a.due_date < today) {
          status = "overdue";
        }
        return {
          id: a.id,
          subject: a.subjects?.name || "Unknown",
          title: a.title,
          description: a.description || "",
          dueDate: a.due_date,
          teacher: a.teachers?.profiles?.full_name || "Unknown",
          status,
          grade: submission?.grade || null,
        };
      });
      setHomework(mapped);
    } catch (err) {
      console.error("useChildHomework error:", err);
      setHomework([]);
    } finally {
      setLoading(false);
    }
  }, [childId]);

  useEffect(() => {
    setLoading(true);
    fetchHomework();
    if (!isSupabaseConfigured || !childId || childId.startsWith("mock-"))
      return;

    if (channelRef.current) supabase.removeChannel(channelRef.current);
    channelRef.current = supabase
      .channel(`homework-parent-${childId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "assignments" },
        fetchHomework,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "assignment_submissions" },
        fetchHomework,
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [fetchHomework, childId]);

  return { homework, loading, refetch: fetchHomework };
};

// ─── useSchoolNotices ─────────────────────────────────────────────────────────
export const useSchoolNotices = () => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef(null);

  const fetchNotices = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setNotices(MOCK_NOTICES);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from("announcements")
        .select("id, title, content, priority, created_at, audience")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;

      const filtered = (data || []).filter((n) => {
        const aud = Array.isArray(n.audience) ? n.audience : [n.audience];
        return aud.includes("all") || aud.includes("parents");
      });

      setNotices(
        filtered.map((n) => ({
          ...n,
          date: n.created_at?.split("T")[0] || "",
        })),
      );
    } catch (err) {
      console.error("useSchoolNotices error:", err);
      setNotices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotices();
    if (!isSupabaseConfigured) return;

    channelRef.current = supabase
      .channel("notices-parent")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "announcements" },
        fetchNotices,
      )
      .subscribe();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [fetchNotices]);

  return { notices, loading, refetch: fetchNotices };
};
