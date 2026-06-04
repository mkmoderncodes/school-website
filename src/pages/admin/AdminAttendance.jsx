import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarCheck,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  Download,
  Users,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/common";
import { ADMIN_NAV } from "../../constants";
import {
  attendanceService,
  classService,
  studentService,
} from "../../services/supabaseService";
import { supabase } from "../../lib/supabase";
import { formatDate } from "../../utils/helpers";
import toast from "react-hot-toast";

const STATUS_OPTIONS = ["present", "absent", "late", "excused"];

const statusMeta = {
  present: {
    icon: CheckCircle,
    color: "text-green-600",
    bg: "bg-green-100",
    label: "Present",
  },
  absent: {
    icon: XCircle,
    color: "text-red-600",
    bg: "bg-red-100",
    label: "Absent",
  },
  late: {
    icon: Clock,
    color: "text-yellow-600",
    bg: "bg-yellow-100",
    label: "Late",
  },
  excused: {
    icon: CalendarCheck,
    color: "text-blue-600",
    bg: "bg-blue-100",
    label: "Excused",
  },
};

const AdminAttendance = () => {
  const today = new Date().toISOString().split("T")[0];
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedDate, setSelectedDate] = useState(today);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const channelRef = useRef(null);

  // ── Load existing attendance and merge into student list ──────────────────
  const loadStudentsWithAttendance = useCallback(async (clsId, date) => {
    if (!clsId) return;
    setLoadingStudents(true);
    try {
      const [studs, existing] = await Promise.all([
        studentService.getByClass(clsId),
        attendanceService.getByClass(clsId, date),
      ]);
      const map = {};
      existing.forEach((r) => {
        map[r.student_id] = r;
      });

      setStudents(
        (studs || []).map((st) => ({
          ...st,
          name: st.full_name || st.name || "Unknown",
          studentId: st.student_id,
          status: map[st.id]?.status || "present",
          reason: map[st.id]?.reason || "",
        })),
      );
    } catch (err) {
      console.error("loadStudentsWithAttendance error:", err);
      setStudents([]);
      toast.error("Failed to load students for this class.");
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  // ── Handle class selection ────────────────────────────────────────────────
  const handleClassChange = useCallback(
    async (clsId) => {
      if (!clsId) return;
      setSelectedClass(clsId);
      setSaved(false);
      await loadStudentsWithAttendance(clsId, selectedDate);

      // Clean up previous channel
      if (channelRef.current) supabase.removeChannel(channelRef.current);

      // Subscribe to live attendance changes for this class
      channelRef.current = attendanceService.subscribe(clsId, () => {
        loadStudentsWithAttendance(clsId, selectedDate);
      });
    },
    [selectedDate, loadStudentsWithAttendance],
  );

  // ── Initial load ──────────────────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const c = await classService.getAll();
        if (!mounted) return;
        setClasses(c || []);
        if (c?.length) {
          setSelectedClass(c[0].id);
          await loadStudentsWithAttendance(c[0].id, today);
          // Subscribe
          if (channelRef.current) supabase.removeChannel(channelRef.current);
          channelRef.current = attendanceService.subscribe(c[0].id, () => {
            loadStudentsWithAttendance(c[0].id, selectedDate);
          });
        }
      } catch (err) {
        console.error("Initial load error:", err);
      }
    })();
    return () => {
      mounted = false;
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Reload when date changes ──────────────────────────────────────────────
  const handleDateChange = async (newDate) => {
    setSelectedDate(newDate);
    setSaved(false);
    if (selectedClass) {
      await loadStudentsWithAttendance(selectedClass, newDate);
    }
  };

  const setStatus = (studentId, status) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status } : s)),
    );
    setSaved(false);
  };

  const setReason = (studentId, reason) => {
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, reason } : s)),
    );
  };

  const markAll = (status) => {
    setStudents((prev) => prev.map((s) => ({ ...s, status })));
    setSaved(false);
  };

  const handleSave = async () => {
    if (!selectedClass || !students.length) return;
    setSaving(true);
    try {
      const records = students.map((s) => ({
        student_id: s.id,
        class_id: selectedClass,
        date: selectedDate,
        status: s.status,
        reason: s.reason || null,
        academic_year: "2024/2025",
        term: "Term 1",
      }));
      await attendanceService.upsert(records);
      setSaved(true);
      const className =
        classes.find((c) => c.id === selectedClass)?.name || "Class";
      toast.success(
        `Attendance saved for ${className} on ${formatDate(selectedDate)}`,
      );
    } catch (err) {
      console.error("Save attendance error:", err);
      toast.error(
        err.message || "Failed to save attendance. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    const rows = [
      ["Student ID", "Name", "Class", "Date", "Status", "Reason"],
      ...students.map((s) => [
        s.studentId,
        s.name,
        classes.find((c) => c.id === selectedClass)?.name || "",
        selectedDate,
        s.status,
        s.reason || "",
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance_${selectedClass}_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Attendance exported as CSV");
  };

  const filtered = students.filter(
    (s) =>
      !searchQuery ||
      (s.name || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const presentCount = students.filter((s) => s.status === "present").length;
  const absentCount = students.filter((s) => s.status === "absent").length;
  const lateCount = students.filter((s) => s.status === "late").length;
  const totalStudents = students.length;
  const attendancePct = totalStudents
    ? Math.round((presentCount / totalStudents) * 100)
    : 0;

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Attendance">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Attendance Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              Mark and track daily student attendance
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportCSV}
              disabled={!students.length}
              className="inline-flex items-center gap-2 border border-gray-300 text-gray-600 font-sans text-xs px-4 py-2.5 rounded-sm hover:border-navy-700 hover:text-navy-700 transition-colors disabled:opacity-40"
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !students.length}
              className="btn-primary text-xs px-5 py-2.5 disabled:opacity-50"
            >
              {saving ? "Saving…" : saved ? "Saved ✓" : "Save Attendance"}
            </button>
          </div>
        </div>

        {/* How attendance works */}
        <div className="bg-navy-50 border border-navy-200 rounded-sm p-4">
          <p className="font-sans text-xs text-navy-700 font-semibold mb-1">
            How to record attendance
          </p>
          <ol className="font-sans text-xs text-navy-600 space-y-0.5 list-decimal list-inside">
            <li>Select the class and date above.</li>
            <li>For each student, click Present / Absent / Late / Excused.</li>
            <li>For absent or excused students, optionally enter a reason.</li>
            <li>
              Click <strong>Save Attendance</strong> when done.
            </li>
          </ol>
        </div>

        {/* Filters */}
        <div className="dashboard-card">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-field">Class</label>
              <select
                value={selectedClass || ""}
                onChange={(e) => handleClassChange(e.target.value)}
                className="input-field"
              >
                {classes.length === 0 && (
                  <option value="">No classes found</option>
                )}
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Date</label>
              <input
                type="date"
                value={selectedDate}
                max={today}
                onChange={(e) => handleDateChange(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Search Student</label>
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="Search by name…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="input-field pl-9"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Summary stats */}
        {students.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <StatCard
              label="Total Students"
              value={totalStudents}
              icon={<Users size={18} />}
              color="navy"
            />
            <StatCard
              label="Present"
              value={presentCount}
              icon={<CheckCircle size={18} />}
              color="green"
            />
            <StatCard
              label="Absent"
              value={absentCount}
              icon={<XCircle size={18} />}
              color="red"
            />
            <StatCard
              label="Late"
              value={lateCount}
              icon={<Clock size={18} />}
              color="gold"
            />
            <StatCard
              label="Rate"
              value={`${attendancePct}%`}
              icon={<CalendarCheck size={18} />}
              color={attendancePct >= 90 ? "green" : "gold"}
            />
          </div>
        )}

        {/* Bulk actions */}
        {students.length > 0 && (
          <div className="flex items-center gap-3 flex-wrap">
            <span className="font-sans text-xs text-gray-500">
              Mark all as:
            </span>
            {STATUS_OPTIONS.map((status) => {
              const meta = statusMeta[status];
              return (
                <button
                  key={status}
                  onClick={() => markAll(status)}
                  className={`font-sans text-xs px-3 py-1.5 rounded-sm border transition-colors capitalize ${meta.bg} ${meta.color} border-current/20 hover:opacity-80`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Roster */}
        {loadingStudents ? (
          <div className="dashboard-card text-center py-12">
            <p className="font-sans text-sm text-gray-400">Loading students…</p>
          </div>
        ) : students.length === 0 ? (
          <div className="dashboard-card text-center py-16">
            <Users size={40} className="text-gray-200 mx-auto mb-3" />
            <p className="font-sans text-sm text-gray-400">
              No students found for this class.
            </p>
            <p className="font-sans text-xs text-gray-300 mt-1">
              Select a class with enrolled students to begin.
            </p>
          </div>
        ) : (
          <div className="dashboard-card overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                {classes.find((c) => c.id === selectedClass)?.name || "Class"} —{" "}
                {formatDate(selectedDate)}
              </h3>
              <span className="font-sans text-xs text-gray-400">
                {filtered.length} students
              </span>
            </div>

            <div className="space-y-2">
              {filtered.map((student) => (
                <div
                  key={student.id}
                  className={`flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-sm border transition-all ${
                    student.status === "present"
                      ? "border-green-200 bg-green-50/50"
                      : student.status === "absent"
                        ? "border-red-200 bg-red-50/50"
                        : student.status === "late"
                          ? "border-yellow-200 bg-yellow-50/50"
                          : "border-blue-200 bg-blue-50/50"
                  }`}
                >
                  {/* Student info */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-9 h-9 bg-navy-900 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="font-serif text-sm text-gold-400 font-bold">
                        {(student.name || "?")[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-sans text-sm font-semibold text-navy-900 truncate">
                        {student.name}
                      </p>
                      <p className="font-sans text-xs text-gray-400">
                        {student.studentId}
                      </p>
                    </div>
                  </div>

                  {/* Status buttons */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {STATUS_OPTIONS.map((status) => {
                      const sm = statusMeta[status];
                      const SIcon = sm.icon;
                      return (
                        <button
                          key={status}
                          onClick={() => setStatus(student.id, status)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-sans font-semibold border-2 transition-all capitalize ${
                            student.status === status
                              ? `${sm.bg} ${sm.color} border-current`
                              : "bg-white text-gray-400 border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <SIcon size={12} /> {sm.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Reason input */}
                  {(student.status === "absent" ||
                    student.status === "excused") && (
                    <input
                      type="text"
                      placeholder="Reason (optional)"
                      value={student.reason}
                      onChange={(e) => setReason(student.id, e.target.value)}
                      className="input-field text-xs py-1.5 w-full sm:w-44 flex-shrink-0"
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-gray-100 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn-primary text-xs px-8 py-3 disabled:opacity-50"
              >
                {saving ? "Saving…" : saved ? "Saved ✓" : "Save Attendance"}
              </button>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminAttendance;
