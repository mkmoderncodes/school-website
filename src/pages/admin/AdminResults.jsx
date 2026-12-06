import React, { useCallback, useEffect, useRef, useState } from "react";
import { Search, Save, Download, BarChart2, RefreshCw } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Badge } from "../../components/common";
import { ADMIN_NAV, GRADE_SCALE } from "../../constants";
import {
  resultsService,
  classService,
  studentService,
  subjectsService,
} from "../../services/supabaseService";
import { supabase } from "../../lib/supabase";
import { getGrade } from "../../utils/helpers";
import toast from "react-hot-toast";

const TERMS = ["Term 1", "Term 2", "Term 3"];
const YEARS = ["2024/2025", "2023/2024"];

// Fallback subjects if DB has none seeded yet
const FALLBACK_SUBJECTS = {
  JHS: [
    "Mathematics",
    "English Language",
    "Integrated Science",
    "Social Studies",
    "ICT",
    "French",
    "RME",
    "Career Technology",
    "Ghanaian Language",
  ],
  Primary: [
    "Mathematics",
    "English Language",
    "Science",
    "Our World & Our People",
    "ICT",
    "Creative Arts",
    "RME",
    "French",
    "Physical Education",
  ],
  KG: ["Numeracy", "Literacy", "Creative Arts", "Physical Education"],
};

const getLevelFromClassName = (name = "") => {
  if (name.startsWith("JHS")) return "JHS";
  if (
    name.startsWith("KG") ||
    name.startsWith("Pre") ||
    name.startsWith("Kindergarten") ||
    name.startsWith("Nursery") ||
    name.startsWith("Crèche")
  )
    return "KG";
  return "Primary";
};

const AdminResults = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedClassName, setSelectedClassName] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("Term 1");
  const [selectedYear, setSelectedYear] = useState("2024/2025");
  const [selectedSubjectKey, setSelectedSubjectKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [viewMode, setViewMode] = useState("entry");
  const [grid, setGrid] = useState([]);
  // subjects: array of { key (UUID or name), name, id (UUID or null) }
  const [subjects, setSubjects] = useState([]);
  const channelRef = useRef(null);

  // ── Load subjects for a class level ────────────────────────────────────────
  const loadSubjectsForClass = useCallback(async (className) => {
    const level = getLevelFromClassName(className);
    try {
      const dbSubjects = await subjectsService.getByLevel(level);
      if (dbSubjects.length) {
        const mapped = dbSubjects.map((s) => ({
          key: s.id,
          name: s.name,
          id: s.id,
        }));
        setSubjects(mapped);
        return mapped;
      }
    } catch (err) {
      console.error("loadSubjectsForClass error:", err);
    }
    // Fallback to hardcoded names
    const names = FALLBACK_SUBJECTS[level] || FALLBACK_SUBJECTS.Primary;
    const fallback = names.map((n) => ({ key: n, name: n, id: null }));
    setSubjects(fallback);
    return fallback;
  }, []);

  // ── Build score grid from students + existing results ──────────────────────
  const buildGrid = useCallback(async (classId, term, year, subs) => {
    if (!classId || !subs?.length) return;
    setLoadingGrid(true);
    try {
      const [studs, existing] = await Promise.all([
        studentService.getByClass(classId),
        resultsService.getByClass(classId, { term, year }),
      ]);

      // Build lookup: "studentId__subjectId" -> scores
      const lookup = {};
      for (const r of existing) {
        const key = `${r.student_id}__${r.subject_id}`;
        lookup[key] = {
          classScore: r.class_score ?? "",
          examScore: r.exam_score ?? "",
        };
      }

      setGrid(
        (studs || []).map((student) => ({
          ...student,
          name: student.full_name || student.name || "Unknown",
          scores: Object.fromEntries(
            subs.map((sub) => {
              const k = `${student.id}__${sub.key}`;
              return [sub.key, lookup[k] || { classScore: "", examScore: "" }];
            }),
          ),
        })),
      );
    } catch (err) {
      console.error("buildGrid error:", err);
      setGrid([]);
    } finally {
      setLoadingGrid(false);
    }
  }, []);

  // ── Handle class selection ──────────────────────────────────────────────────
  const handleClassChange = useCallback(
    async (clsId) => {
      const cls = classes.find((c) => c.id === clsId);
      const name = cls?.name || "";
      setSelectedClass(clsId);
      setSelectedClassName(name);
      setSelectedSubjectKey(null);

      const subs = await loadSubjectsForClass(name);
      await buildGrid(clsId, selectedTerm, selectedYear, subs);

      // Realtime subscription
      if (channelRef.current) supabase.removeChannel(channelRef.current);
      channelRef.current = resultsService.subscribe(clsId, () => {
        buildGrid(clsId, selectedTerm, selectedYear, subs);
      });
    },
    [classes, selectedTerm, selectedYear, loadSubjectsForClass, buildGrid],
  );

  // ── Initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const c = await classService.getAll();
        if (!mounted) return;
        setClasses(c || []);
        if (c?.length) {
          const first = c[0];
          setSelectedClass(first.id);
          setSelectedClassName(first.name);
          const subs = await loadSubjectsForClass(first.name);
          await buildGrid(first.id, "Term 1", "2024/2025", subs);
          if (channelRef.current) supabase.removeChannel(channelRef.current);
          channelRef.current = resultsService.subscribe(first.id, () => {
            buildGrid(first.id, selectedTerm, selectedYear, subs);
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

  // ── Reload grid when term/year changes ─────────────────────────────────────
  useEffect(() => {
    if (selectedClass && subjects.length) {
      buildGrid(selectedClass, selectedTerm, selectedYear, subjects);
    }
  }, [selectedTerm, selectedYear]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Score helpers ───────────────────────────────────────────────────────────
  const updateScore = (studentId, subKey, field, value) => {
    const max = field === "classScore" ? 40 : 60;
    const num = value === "" ? "" : Math.min(max, Math.max(0, Number(value)));
    setGrid((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              scores: {
                ...s.scores,
                [subKey]: { ...s.scores[subKey], [field]: num },
              },
            }
          : s,
      ),
    );
  };

  const getTotal = (scores, subKey) =>
    Number(scores[subKey]?.classScore || 0) +
    Number(scores[subKey]?.examScore || 0);

  const getAvg = (scores) => {
    const totals = subjects.map((sub) => getTotal(scores, sub.key));
    const filled = totals.filter((t) => t > 0);
    return filled.length
      ? Math.round(filled.reduce((a, b) => a + b, 0) / filled.length)
      : 0;
  };

  // ── Save results ────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!selectedClass) return;
    setSaving(true);
    try {
      const records = [];
      grid.forEach((student) => {
        subjects.forEach((sub) => {
          const cs = Number(student.scores[sub.key]?.classScore || 0);
          const es = Number(student.scores[sub.key]?.examScore || 0);
          if (cs > 0 || es > 0) {
            records.push({
              student_id: student.id,
              class_id: selectedClass,
              subject_id: sub.id || sub.name, // service resolves name → UUID
              class_score: cs,
              exam_score: es,
              term: selectedTerm,
              academic_year: selectedYear,
            });
          }
        });
      });

      if (!records.length) {
        toast.error("No scores entered yet.");
        return;
      }

      await resultsService.upsert(records);
      const className =
        classes.find((c) => c.id === selectedClass)?.name || "Class";
      toast.success(
        `Results saved — ${records.length} records for ${className}, ${selectedTerm}`,
      );
    } catch (err) {
      console.error("Save results error:", err);
      toast.error(err.message || "Failed to save results. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // ── Export CSV ──────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const header = [
      "Student",
      "ID",
      ...subjects.map((s) => s.name),
      "Average",
      "Grade",
    ];
    const rows = grid.map((s) => {
      const avg = getAvg(s.scores);
      return [
        s.name,
        s.student_id,
        ...subjects.map((sub) => getTotal(s.scores, sub.key)),
        avg,
        getGrade(avg).grade,
      ];
    });
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${v}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `results_${selectedClass}_${selectedTerm}_${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Results exported as CSV");
  };

  const filteredGrid = grid.filter(
    (s) =>
      !searchQuery ||
      (s.name || "").toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const displaySubjects = selectedSubjectKey
    ? subjects.filter((s) => s.key === selectedSubjectKey)
    : subjects;

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Results">
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Results Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              Enter and manage student academic results
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() =>
                selectedClass &&
                buildGrid(selectedClass, selectedTerm, selectedYear, subjects)
              }
              title="Refresh"
              className="p-2 border border-gray-300 rounded-sm text-gray-500 hover:text-navy-700 hover:border-navy-700 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loadingGrid ? "animate-spin" : ""}
              />
            </button>
            <button
              onClick={() =>
                setViewMode(viewMode === "entry" ? "summary" : "entry")
              }
              className="inline-flex items-center gap-2 border border-gray-300 text-gray-600 font-sans text-xs px-4 py-2.5 rounded-sm hover:border-navy-700 hover:text-navy-700 transition-colors"
            >
              <BarChart2 size={14} />{" "}
              {viewMode === "entry" ? "Summary View" : "Entry Mode"}
            </button>
            <button
              onClick={exportCSV}
              disabled={!grid.length}
              className="inline-flex items-center gap-2 border border-gray-300 text-gray-600 font-sans text-xs px-4 py-2.5 rounded-sm hover:border-navy-700 hover:text-navy-700 transition-colors disabled:opacity-40"
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !grid.length}
              className="btn-primary text-xs px-5 py-2.5 disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Save size={14} /> {saving ? "Saving…" : "Save Results"}
            </button>
          </div>
        </div>

        {/* How to enter results info */}
        <div className="bg-navy-50 border border-navy-200 rounded-sm p-4">
          <p className="font-sans text-xs text-navy-700 font-semibold mb-1">
            How to enter results
          </p>
          <ol className="font-sans text-xs text-navy-600 space-y-0.5 list-decimal list-inside">
            <li>Select the class, term, and academic year.</li>
            <li>
              For each student, enter their{" "}
              <strong>Class Score (max 40)</strong> and{" "}
              <strong>Exam Score (max 60)</strong> per subject.
            </li>
            <li>The system automatically calculates the total and grade.</li>
            <li>
              Click <strong>Save Results</strong> when done — only filled scores
              are saved.
            </li>
          </ol>
        </div>

        {/* Filters */}
        <div className="dashboard-card">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="label-field">Class</label>
              <select
                value={selectedClass || ""}
                onChange={(e) => handleClassChange(e.target.value)}
                className="input-field"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Term</label>
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="input-field"
              >
                {TERMS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Academic Year</label>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="input-field"
              >
                {YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-field">Filter Subject</label>
              <select
                value={selectedSubjectKey || ""}
                onChange={(e) => setSelectedSubjectKey(e.target.value || null)}
                className="input-field"
              >
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-4 relative max-w-sm">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              placeholder="Search student…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input-field pl-9 py-2 text-sm"
            />
          </div>
        </div>

        {/* Grade scale */}
        {GRADE_SCALE && (
          <div className="dashboard-card">
            <h3 className="font-serif text-sm text-navy-900 mb-3">
              Grade Scale Reference
            </h3>
            <div className="flex flex-wrap gap-2">
              {GRADE_SCALE.map((g) => (
                <span
                  key={g.grade}
                  className="font-sans text-xs px-3 py-1 bg-gray-100 rounded-sm text-navy-800"
                >
                  <strong>{g.grade}</strong> ({g.min}–{g.max}%) – {g.remark}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* No subjects warning */}
        {!loadingGrid && subjects.length === 0 && (
          <div className="dashboard-card bg-amber-50 border border-amber-200">
            <p className="font-sans text-sm text-amber-800 font-semibold">
              No subjects found for this class level.
            </p>
            <p className="font-sans text-xs text-amber-700 mt-1">
              Run the SQL patch to seed subjects, or add them via Admin →
              Subjects.
            </p>
          </div>
        )}

        {/* Results grid */}
        {loadingGrid ? (
          <div className="dashboard-card text-center py-12 text-gray-400 font-sans text-sm">
            Loading results…
          </div>
        ) : viewMode === "entry" ? (
          <div className="dashboard-card overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                {selectedClassName} — {selectedTerm}, {selectedYear}
              </h3>
              <p className="font-sans text-xs text-gray-400">
                Class score: max 40 · Exam score: max 60
              </p>
            </div>

            {filteredGrid.length === 0 ? (
              <p className="font-sans text-sm text-gray-400 text-center py-8">
                No students found for this class.
              </p>
            ) : (
              <table className="w-full border-collapse min-w-[900px]">
                <thead>
                  <tr>
                    <th className="table-header text-left sticky left-0 z-10 w-44">
                      Student
                    </th>
                    {displaySubjects.map((sub) => (
                      <th
                        key={sub.key}
                        className="table-header text-center"
                        colSpan={2}
                      >
                        <div className="text-xs">{sub.name}</div>
                        <div className="flex justify-center gap-4 text-gray-400 font-normal text-xs mt-0.5">
                          <span>CS/40</span>
                          <span>ES/60</span>
                        </div>
                      </th>
                    ))}
                    <th className="table-header text-center">Avg</th>
                    <th className="table-header text-center">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGrid.map((student) => {
                    const avg = getAvg(student.scores);
                    const grade = getGrade(avg);
                    return (
                      <tr
                        key={student.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="table-cell sticky left-0 bg-white z-10">
                          <p className="font-sans text-sm font-semibold text-navy-900">
                            {student.name}
                          </p>
                          <p className="font-sans text-xs text-gray-400">
                            {student.student_id}
                          </p>
                        </td>
                        {displaySubjects.map((sub) => (
                          <React.Fragment key={sub.key}>
                            <td className="table-cell text-center px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                max={40}
                                value={
                                  student.scores[sub.key]?.classScore ?? ""
                                }
                                onChange={(e) =>
                                  updateScore(
                                    student.id,
                                    sub.key,
                                    "classScore",
                                    e.target.value,
                                  )
                                }
                                className="w-14 text-center border border-gray-300 rounded-sm px-1 py-1 text-xs font-sans focus:outline-none focus:border-navy-600 focus:ring-1 focus:ring-navy-600"
                                placeholder="0"
                              />
                            </td>
                            <td className="table-cell text-center px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                max={60}
                                value={student.scores[sub.key]?.examScore ?? ""}
                                onChange={(e) =>
                                  updateScore(
                                    student.id,
                                    sub.key,
                                    "examScore",
                                    e.target.value,
                                  )
                                }
                                className="w-14 text-center border border-gray-300 rounded-sm px-1 py-1 text-xs font-sans focus:outline-none focus:border-navy-600 focus:ring-1 focus:ring-navy-600"
                                placeholder="0"
                              />
                            </td>
                          </React.Fragment>
                        ))}
                        <td className="table-cell text-center font-semibold text-navy-900">
                          {avg > 0 ? `${avg}%` : "—"}
                        </td>
                        <td className="table-cell text-center">
                          {avg > 0 && (
                            <Badge
                              variant={
                                avg >= 70
                                  ? "success"
                                  : avg >= 50
                                    ? "warning"
                                    : "danger"
                              }
                            >
                              {grade.grade}
                            </Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        ) : (
          // Summary view
          <div className="dashboard-card overflow-x-auto">
            <h3 className="font-serif text-lg text-navy-900 mb-4">
              Results Summary — {selectedClassName}, {selectedTerm}{" "}
              {selectedYear}
            </h3>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="table-header text-left">Student</th>
                  {subjects.map((s) => (
                    <th
                      key={s.key}
                      className="table-header text-center text-xs"
                    >
                      {s.name.split(" ")[0]}
                    </th>
                  ))}
                  <th className="table-header text-center">Average</th>
                  <th className="table-header text-center">Grade</th>
                  <th className="table-header text-center">Position</th>
                </tr>
              </thead>
              <tbody>
                {[...filteredGrid]
                  .sort((a, b) => getAvg(b.scores) - getAvg(a.scores))
                  .map((student, idx) => {
                    const avg = getAvg(student.scores);
                    const grade = getGrade(avg);
                    const suffix = ["st", "nd", "rd"][idx] || "th";
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="table-cell">
                          <p className="font-sans text-sm font-semibold text-navy-900">
                            {student.name}
                          </p>
                          <p className="font-sans text-xs text-gray-400">
                            {student.student_id}
                          </p>
                        </td>
                        {subjects.map((sub) => {
                          const t = getTotal(student.scores, sub.key);
                          return (
                            <td
                              key={sub.key}
                              className="table-cell text-center"
                            >
                              <span
                                className={`font-sans text-xs font-semibold ${t >= 70 ? "text-green-700" : t >= 50 ? "text-yellow-700" : t > 0 ? "text-red-600" : "text-gray-300"}`}
                              >
                                {t > 0 ? `${t}%` : "—"}
                              </span>
                            </td>
                          );
                        })}
                        <td className="table-cell text-center font-semibold text-navy-900">
                          {avg > 0 ? `${avg}%` : "—"}
                        </td>
                        <td className="table-cell text-center">
                          {avg > 0 && (
                            <Badge
                              variant={
                                avg >= 70
                                  ? "success"
                                  : avg >= 50
                                    ? "warning"
                                    : "danger"
                              }
                            >
                              {grade.grade}
                            </Badge>
                          )}
                        </td>
                        <td className="table-cell text-center">
                          {avg > 0 && (
                            <span className="font-sans text-sm font-bold text-navy-900">
                              {idx + 1}
                              {suffix}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AdminResults;
