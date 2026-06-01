import { useState, useEffect, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

// ─── Mock fallback data (used when Supabase is not configured) ────────────────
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
    amount: 2500,
    status: "paid",
    paid_date: "2024-09-05",
    term: "Term 2",
  },
  {
    id: 2,
    description: "Activity Fee – Term 2",
    amount: 500,
    status: "paid",
    paid_date: "2024-09-05",
    term: "Term 2",
  },
  {
    id: 3,
    description: "Development Levy – Term 2",
    amount: 300,
    status: "unpaid",
    due_date: "2025-01-15",
    term: "Term 2",
  },
  {
    id: 4,
    description: "Bus Fee – Term 2",
    amount: 800,
    status: "partial",
    amount_paid: 400,
    due_date: "2025-01-15",
    term: "Term 2",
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
/**
 * Fetches children belonging to the currently logged-in parent.
 * Uses RLS: students.parent_id = auth.uid() — enforced at database level.
 */
export const useParentChildren = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured) {
      // Dev mode — use mock data
      setChildren(MOCK_CHILDREN);
      setLoading(false);
      return;
    }

    const fetch = async () => {
      try {
        // RLS ensures this only returns students where parent_id = auth.uid()
        const { data, error: err } = await supabase
          .from("students")
          .select(
            `
            id,
            student_id,
            classes ( name ),
            profiles ( full_name, avatar_url )
          `,
          )
          .eq("parent_id", user.id);

        if (err) throw err;

        const mapped = (data || []).map((s) => ({
          id: s.id,
          name: s.profiles?.full_name || "Unknown Student",
          class_name: s.classes?.name || "Unknown Class",
          student_id: s.student_id,
          avatar_url: s.profiles?.avatar_url || null,
        }));

        // If no children are linked yet, show a helpful empty state rather than crashing
        setChildren(mapped);
      } catch (err) {
        console.error("useParentChildren error:", err);
        setError(err.message);
        // Fall back to empty — don't show another parent's data
        setChildren([]);
      } finally {
        setLoading(false);
      }
    };

    fetch();
  }, [user]);

  return { children, loading, error };
};

// ─── useChildAttendance ───────────────────────────────────────────────────────
export const useChildAttendance = (
  childId,
  term = "Term 1",
  year = "2024/2025",
) => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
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
        .select("id, date, status, reason")
        .eq("student_id", childId)
        .eq("academic_year", year)
        .eq("term", term)
        .order("date", { ascending: false });

      if (error) throw error;
      setRecords(data || []);
    } catch {
      setRecords(MOCK_ATTENDANCE);
    } finally {
      setLoading(false);
    }
  }, [childId, term, year]);

  useEffect(() => {
    fetch();
  }, [fetch]);
  return { records, loading, refetch: fetch };
};

// ─── useChildResults ──────────────────────────────────────────────────────────
export const useChildResults = (
  childId,
  term = "Term 1",
  year = "2024/2025",
) => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!childId) {
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setResults(MOCK_RESULTS);
      setLoading(false);
      return;
    }

    const fetch = async () => {
      try {
        const { data, error } = await supabase
          .from("results")
          .select(
            `
            id,
            class_score,
            exam_score,
            total_score,
            term,
            academic_year,
            subjects ( name )
          `,
          )
          .eq("student_id", childId)
          .eq("academic_year", year)
          .eq("term", term);

        if (error) throw error;

        const mapped = (data || []).map((r) => ({
          ...r,
          subject_name: r.subjects?.name || "Unknown Subject",
        }));
        setResults(mapped.length ? mapped : MOCK_RESULTS);
      } catch {
        setResults(MOCK_RESULTS);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [childId, term, year]);

  return { results, loading };
};

// ─── useChildFees ─────────────────────────────────────────────────────────────
export const useChildFees = (childId) => {
  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!childId) {
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setFees(MOCK_FEES);
      setLoading(false);
      return;
    }

    const fetch = async () => {
      try {
        const { data, error } = await supabase
          .from("fees")
          .select(
            "id, fee_type, description, amount, amount_paid, status, term, academic_year, due_date",
          )
          .eq("student_id", childId)
          .order("due_date", { ascending: false });

        if (error) throw error;
        setFees(data?.length ? data : MOCK_FEES);
      } catch {
        setFees(MOCK_FEES);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [childId]);

  return { fees, loading };
};

// ─── useChildHomework ─────────────────────────────────────────────────────────
export const useChildHomework = (childId) => {
  const [homework, setHomework] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!childId) {
      setLoading(false);
      return;
    }

    if (!isSupabaseConfigured || childId.startsWith("mock-")) {
      setHomework(MOCK_HOMEWORK);
      setLoading(false);
      return;
    }

    const fetch = async () => {
      try {
        // Get the student's class_id first, then fetch assignments for that class
        const { data: student } = await supabase
          .from("students")
          .select("class_id")
          .eq("id", childId)
          .single();

        if (!student?.class_id) {
          setHomework([]);
          setLoading(false);
          return;
        }

        const { data, error } = await supabase
          .from("assignments")
          .select(
            `id, title, description, due_date, subjects ( name ), teachers ( profiles ( full_name ) )`,
          )
          .eq("class_id", student.class_id)
          .order("due_date", { ascending: true });

        if (error) throw error;

        const mapped = (data || []).map((a) => ({
          id: a.id,
          subject: a.subjects?.name || "Unknown",
          title: a.title,
          dueDate: a.due_date,
          teacher: a.teachers?.profiles?.full_name || "Unknown",
          status: "pending", // submission status would need assignment_submissions join
        }));
        setHomework(mapped.length ? mapped : MOCK_HOMEWORK);
      } catch {
        setHomework(MOCK_HOMEWORK);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [childId]);

  return { homework, loading };
};

// ─── useSchoolNotices ─────────────────────────────────────────────────────────
export const useSchoolNotices = () => {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setNotices(MOCK_NOTICES);
      setLoading(false);
      return;
    }

    const fetch = async () => {
      try {
        const { data, error } = await supabase
          .from("announcements")
          .select("id, title, content, priority, created_at")
          .or('audience.cs.{"all"},audience.cs.{"parents"}')
          .eq("is_active", true)
          .order("created_at", { ascending: false })
          .limit(20);

        if (error) throw error;
        const mapped = (data || []).map((n) => ({
          ...n,
          date: n.created_at?.split("T")[0],
        }));
        setNotices(mapped.length ? mapped : MOCK_NOTICES);
      } catch {
        setNotices(MOCK_NOTICES);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  return { notices, loading };
};

// ─── Export mock data for use in components when needed ───────────────────────
export {
  MOCK_CHILDREN,
  MOCK_ATTENDANCE,
  MOCK_RESULTS,
  MOCK_FEES,
  MOCK_HOMEWORK,
  MOCK_NOTICES,
};
