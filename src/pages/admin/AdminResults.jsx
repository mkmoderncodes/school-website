import React, { useState } from "react";
import { Search, Save, Download, BarChart2 } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Badge } from "../../components/common";
import { ADMIN_NAV, GRADE_SCALE } from "../../constants";
import { resultsService } from "../../services/supabaseService";
import { getGrade } from "../../utils/helpers";
import toast from "react-hot-toast";

const CLASSES = [
  "JHS 3A",
  "JHS 3B",
  "JHS 2A",
  "JHS 2B",
  "JHS 1A",
  "Primary 6A",
  "Primary 5A",
  "Primary 4A",
];

const SUBJECTS_BY_LEVEL = {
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
};

const TERMS = ["Term 1", "Term 2", "Term 3"];
const YEARS = ["2024/2025", "2023/2024"];

const getSubjectsForClass = (cls) =>
  cls.startsWith("JHS") ? SUBJECTS_BY_LEVEL.JHS : SUBJECTS_BY_LEVEL.Primary;

const MOCK_STUDENTS_FOR_RESULTS = {
  "JHS 3A": [
    { id: "s1", name: "Kwame Asante Jr.", studentId: "BLA-0101" },
    { id: "s2", name: "Abena Mensah", studentId: "BLA-0102" },
    { id: "s3", name: "Kofi Boateng", studentId: "BLA-0103" },
    { id: "s4", name: "Akosua Frimpong", studentId: "BLA-0104" },
    { id: "s5", name: "Yaw Darko", studentId: "BLA-0105" },
    { id: "s6", name: "Efua Quaye", studentId: "BLA-0106" },
  ],
};

const buildEmptyGrid = (students, subjects) =>
  students.map((student) => ({
    ...student,
    scores: Object.fromEntries(
      subjects.map((sub) => [sub, { classScore: "", examScore: "" }]),
    ),
  }));

const AdminResults = () => {
  const [selectedClass, setSelectedClass] = useState("JHS 3A");
  const [selectedTerm, setSelectedTerm] = useState("Term 1");
  const [selectedYear, setSelectedYear] = useState("2024/2025");
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState("entry"); // 'entry' | 'summary'

  const subjects = getSubjectsForClass(selectedClass);
  const students = MOCK_STUDENTS_FOR_RESULTS[selectedClass] || [];
  const [grid, setGrid] = useState(() => buildEmptyGrid(students, subjects));

  const handleClassChange = (cls) => {
    setSelectedClass(cls);
    const subs = getSubjectsForClass(cls);
    const studs = MOCK_STUDENTS_FOR_RESULTS[cls] || [];
    setGrid(buildEmptyGrid(studs, subs));
    setSelectedSubject(null);
  };

  const updateScore = (studentId, subject, field, value) => {
    const num =
      value === ""
        ? ""
        : Math.min(
            field === "classScore" ? 40 : 60,
            Math.max(0, Number(value)),
          );
    setGrid((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              scores: {
                ...s.scores,
                [subject]: { ...s.scores[subject], [field]: num },
              },
            }
          : s,
      ),
    );
  };

  const getTotal = (scores, sub) => {
    const cs = Number(scores[sub]?.classScore || 0);
    const es = Number(scores[sub]?.examScore || 0);
    return cs + es;
  };

  const getAvg = (scores) => {
    const totals = subjects.map((sub) => getTotal(scores, sub));
    const filled = totals.filter((t) => t > 0);
    if (!filled.length) return 0;
    return Math.round(filled.reduce((a, b) => a + b, 0) / filled.length);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const records = [];
      grid.forEach((student) => {
        subjects.forEach((subject) => {
          const cs = Number(student.scores[subject]?.classScore || 0);
          const es = Number(student.scores[subject]?.examScore || 0);
          if (cs > 0 || es > 0) {
            records.push({
              student_id: student.id,
              class_id: selectedClass,
              subject_id: subject,
              class_score: cs,
              exam_score: es,
              term: selectedTerm,
              academic_year: selectedYear,
            });
          }
        });
      });
      await resultsService.upsert(records);
      toast.success(
        `Results saved — ${records.length} records for ${selectedClass}, ${selectedTerm}`,
      );
    } catch {
      toast.error("Failed to save results. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const exportCSV = () => {
    const header = ["Student", "ID", ...subjects, "Average", "Grade"];
    const rows = grid.map((s) => {
      const avg = getAvg(s.scores);
      return [
        s.name,
        s.studentId,
        ...subjects.map((sub) => getTotal(s.scores, sub)),
        avg,
        getGrade(avg).grade,
      ];
    });
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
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
      !searchQuery || s.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const displaySubjects = selectedSubject ? [selectedSubject] : subjects;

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
                setViewMode(viewMode === "entry" ? "summary" : "entry")
              }
              className="inline-flex items-center gap-2 border border-gray-300 text-gray-600 font-sans text-xs px-4 py-2.5 rounded-sm hover:border-navy-700 hover:text-navy-700 transition-colors"
            >
              <BarChart2 size={14} />{" "}
              {viewMode === "entry" ? "Summary View" : "Entry Mode"}
            </button>
            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-2 border border-gray-300 text-gray-600 font-sans text-xs px-4 py-2.5 rounded-sm hover:border-navy-700 hover:text-navy-700 transition-colors"
            >
              <Download size={14} /> Export CSV
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary text-xs px-5 py-2.5 disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Save size={14} /> {saving ? "Saving…" : "Save Results"}
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="dashboard-card">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="label-field">Class</label>
              <select
                value={selectedClass}
                onChange={(e) => handleClassChange(e.target.value)}
                className="input-field"
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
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
                value={selectedSubject || ""}
                onChange={(e) => setSelectedSubject(e.target.value || null)}
                className="input-field"
              >
                <option value="">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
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

        {/* Grade scale reference */}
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

        {/* Results grid */}
        {viewMode === "entry" ? (
          <div className="dashboard-card overflow-x-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                {selectedClass} — {selectedTerm}, {selectedYear}
              </h3>
              <p className="font-sans text-xs text-gray-400">
                Class score: max 40 · Exam score: max 60
              </p>
            </div>

            <table className="w-full border-collapse min-w-[900px]">
              <thead>
                <tr>
                  <th className="table-header text-left sticky left-0 z-10 w-44">
                    Student
                  </th>
                  {displaySubjects.map((sub) => (
                    <th
                      key={sub}
                      className="table-header text-center"
                      colSpan={2}
                    >
                      <div className="text-xs">{sub}</div>
                      <div className="flex justify-center gap-4 text-gray-400 font-normal text-xs mt-0.5">
                        <span>CS/40</span>
                        <span>ES/60</span>
                      </div>
                    </th>
                  ))}
                  <th className="table-header text-center">Total</th>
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
                          {student.studentId}
                        </p>
                      </td>
                      {displaySubjects.map((sub) => {
                        const total = getTotal(student.scores, sub);
                        return (
                          <React.Fragment key={sub}>
                            <td className="table-cell text-center px-2 py-2">
                              <input
                                type="number"
                                min={0}
                                max={40}
                                value={student.scores[sub]?.classScore ?? ""}
                                onChange={(e) =>
                                  updateScore(
                                    student.id,
                                    sub,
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
                                value={student.scores[sub]?.examScore ?? ""}
                                onChange={(e) =>
                                  updateScore(
                                    student.id,
                                    sub,
                                    "examScore",
                                    e.target.value,
                                  )
                                }
                                className="w-14 text-center border border-gray-300 rounded-sm px-1 py-1 text-xs font-sans focus:outline-none focus:border-navy-600 focus:ring-1 focus:ring-navy-600"
                                placeholder="0"
                              />
                            </td>
                          </React.Fragment>
                        );
                      })}
                      <td className="table-cell text-center font-semibold text-navy-900">
                        {displaySubjects.length === 1
                          ? getTotal(student.scores, displaySubjects[0])
                          : subjects.reduce(
                              (s, sub) => s + getTotal(student.scores, sub),
                              0,
                            )}
                      </td>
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
          </div>
        ) : (
          /* Summary view */
          <div className="dashboard-card overflow-x-auto">
            <h3 className="font-serif text-lg text-navy-900 mb-4">
              Results Summary — {selectedClass}, {selectedTerm} {selectedYear}
            </h3>
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="table-header text-left">Student</th>
                  {subjects.map((s) => (
                    <th key={s} className="table-header text-center text-xs">
                      {s.split(" ")[0]}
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
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="table-cell">
                          <p className="font-sans text-sm font-semibold text-navy-900">
                            {student.name}
                          </p>
                          <p className="font-sans text-xs text-gray-400">
                            {student.studentId}
                          </p>
                        </td>
                        {subjects.map((sub) => {
                          const t = getTotal(student.scores, sub);
                          return (
                            <td key={sub} className="table-cell text-center">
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
                              {["st", "nd", "rd"][idx] || "th"}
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
