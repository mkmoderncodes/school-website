import React from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  CalendarCheck,
  BarChart2,
  ClipboardList,
  TrendingUp,
  CheckCircle,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { StatCard, Badge } from "../../components/common";
import { STUDENT_NAV, DAYS_OF_WEEK, PERIODS } from "../../constants";
import { formatDate, getGrade } from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";

// ─── Mock student data ────────────────────────────────────────────────────────
const STUDENT_INFO = {
  name: "Kwame Asante Jr.",
  class: "JHS 3A",
  studentId: "BLA-2024-0101",
  term: "Term 1",
  year: "2024",
};

const MY_SUBJECTS = [
  {
    id: 1,
    name: "Mathematics",
    teacher: "Mr. Amponsah",
    code: "MTH301",
    score: 86,
  },
  {
    id: 2,
    name: "English Language",
    teacher: "Ms. Bonsu",
    code: "ENG301",
    score: 80,
  },
  {
    id: 3,
    name: "Integrated Science",
    teacher: "Ms. Frimpong",
    code: "SCI301",
    score: 90,
  },
  {
    id: 4,
    name: "Social Studies",
    teacher: "Mr. Quaye",
    code: "SST301",
    score: 74,
  },
  { id: 5, name: "ICT", teacher: "Mr. Acheampong", code: "ICT301", score: 83 },
  { id: 6, name: "French", teacher: "Mrs. Osei", code: "FRE301", score: 63 },
  { id: 7, name: "RME", teacher: "Mr. Asante", code: "RME301", score: 78 },
];

const MY_ASSIGNMENTS = [
  {
    id: 1,
    subject: "Mathematics",
    title: "Quadratic Equations – Exercise 4",
    dueDate: "2024-12-10",
    status: "pending",
    teacher: "Mr. Amponsah",
    description:
      "Complete all questions in Exercise 4 on page 87 of your textbook.",
  },
  {
    id: 2,
    subject: "English Language",
    title: "Essay: My Future Career Goals",
    dueDate: "2024-12-08",
    status: "submitted",
    teacher: "Ms. Bonsu",
    description: "Write a 500-word essay on your future career aspirations.",
  },
  {
    id: 3,
    subject: "Integrated Science",
    title: "Lab Report: Osmosis Experiment",
    dueDate: "2024-12-12",
    status: "pending",
    teacher: "Ms. Frimpong",
    description:
      "Write a full lab report on the osmosis experiment conducted in class.",
  },
  {
    id: 4,
    subject: "Social Studies",
    title: "Map Work – West African Countries",
    dueDate: "2024-12-05",
    status: "overdue",
    teacher: "Mr. Quaye",
    description:
      "Label all 16 West African countries on the blank map provided.",
  },
];

const MY_ATTENDANCE = [
  { id: 1, date: "2024-11-25", status: "present" },
  { id: 2, date: "2024-11-22", status: "present" },
  { id: 3, date: "2024-11-21", status: "absent", reason: "Sick" },
  { id: 4, date: "2024-11-20", status: "present" },
  { id: 5, date: "2024-11-19", status: "present" },
  { id: 6, date: "2024-11-18", status: "late" },
  { id: 7, date: "2024-11-15", status: "present" },
  { id: 8, date: "2024-11-14", status: "present" },
];

const MY_RESULTS = MY_SUBJECTS.map((s) => ({
  ...s,
  classScore: Math.floor(s.score * 0.32),
  examScore: Math.floor(s.score * 0.68),
}));

const MY_TIMETABLE = [
  { day: "Monday", period: 1, subject: "Mathematics" },
  { day: "Monday", period: 2, subject: "English Language" },
  { day: "Monday", period: 5, subject: "Integrated Science" },
  { day: "Monday", period: 6, subject: "Social Studies" },
  { day: "Tuesday", period: 1, subject: "ICT" },
  { day: "Tuesday", period: 2, subject: "Mathematics" },
  { day: "Tuesday", period: 5, subject: "French" },
  { day: "Tuesday", period: 6, subject: "RME" },
  { day: "Wednesday", period: 1, subject: "English Language" },
  { day: "Wednesday", period: 2, subject: "Integrated Science" },
  { day: "Wednesday", period: 5, subject: "Social Studies" },
  { day: "Wednesday", period: 6, subject: "Mathematics" },
  { day: "Thursday", period: 1, subject: "French" },
  { day: "Thursday", period: 2, subject: "ICT" },
  { day: "Thursday", period: 5, subject: "English Language" },
  { day: "Thursday", period: 6, subject: "Integrated Science" },
  { day: "Friday", period: 1, subject: "RME" },
  { day: "Friday", period: 2, subject: "Physical Education" },
  { day: "Friday", period: 5, subject: "Mathematics" },
  { day: "Friday", period: 6, subject: "Social Studies" },
];

const MY_NOTICES = [
  {
    id: 1,
    title: "End of Term Examinations",
    content:
      "End of Term 1 exams commence from 2nd December. Please ensure you study all topics covered this term.",
    date: "2024-11-25",
    priority: "high",
  },
  {
    id: 2,
    title: "Mathematics Extra Classes",
    content:
      "Extra mathematics lessons will be held every Wednesday from 3:00 PM – 4:30 PM in Room 12.",
    date: "2024-11-20",
    priority: "medium",
  },
  {
    id: 3,
    title: "Debate Society Tryouts",
    content:
      "The Debate Society is holding tryouts for new members. Interested JHS 2 and 3 students should report to Room 8 on Friday.",
    date: "2024-11-18",
    priority: "low",
  },
];

// ─── Student Dashboard ────────────────────────────────────────────────────────
export const StudentDashboard = () => {
  const { profile } = useAuth();
  const avg = Math.round(
    MY_SUBJECTS.reduce((s, sub) => s + sub.score, 0) / MY_SUBJECTS.length,
  );
  const attendancePct = Math.round(
    (MY_ATTENDANCE.filter((a) => a.status === "present").length /
      MY_ATTENDANCE.length) *
      100,
  );
  const pendingTasks = MY_ASSIGNMENTS.filter(
    (a) => a.status === "pending" || a.status === "overdue",
  ).length;
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const todayClasses = MY_TIMETABLE.filter((t) => t.day === today);

  return (
    <DashboardLayout
      navItems={STUDENT_NAV}
      role="student"
      title="Student Portal"
    >
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-navy-900 to-navy-800 text-white rounded-sm p-6">
          <p className="font-sans text-xs text-gold-400 uppercase tracking-widest mb-1">
            Welcome back
          </p>
          <h2 className="font-serif text-2xl mb-0.5">
            {profile?.full_name || STUDENT_INFO.name}
          </h2>
          <p className="font-sans text-sm text-gray-400">
            {STUDENT_INFO.class} · {STUDENT_INFO.studentId} ·{" "}
            {STUDENT_INFO.term}, {STUDENT_INFO.year}
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Term Average"
            value={`${avg}%`}
            icon={<BarChart2 size={20} />}
            color="navy"
          />
          <StatCard
            label="Attendance"
            value={`${attendancePct}%`}
            icon={<CalendarCheck size={20} />}
            color="green"
          />
          <StatCard
            label="Pending Tasks"
            value={pendingTasks}
            icon={<ClipboardList size={20} />}
            color={pendingTasks > 0 ? "gold" : "green"}
          />
          <StatCard
            label="Overall Grade"
            value={getGrade(avg).grade}
            icon={<TrendingUp size={20} />}
            color="gold"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's classes */}
          <div className="dashboard-card">
            <h3 className="font-serif text-lg text-navy-900 mb-4">
              Today's Classes ({today})
            </h3>
            {todayClasses.length > 0 ? (
              <div className="space-y-2">
                {todayClasses.map((cls) => {
                  const period = PERIODS.find((p) => p.id === cls.period);
                  return (
                    <div
                      key={cls.period}
                      className="flex items-center gap-3 p-3 bg-navy-50 border border-navy-100 rounded-sm"
                    >
                      <div className="w-16 text-center">
                        <p className="font-sans text-xs font-600 text-navy-900">
                          {period?.start}
                        </p>
                        <p className="font-sans text-xs text-gray-400">
                          {period?.end}
                        </p>
                      </div>
                      <div className="w-px h-8 bg-gold-400 flex-shrink-0" />
                      <p className="font-sans text-sm font-600 text-navy-900">
                        {cls.subject}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="font-sans text-sm text-gray-400 italic">
                No classes scheduled for today.
              </p>
            )}
          </div>

          {/* Pending assignments */}
          <div className="dashboard-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                Due Assignments
              </h3>
              <Link
                to="/student/assignments"
                className="font-sans text-xs text-navy-700 hover:text-gold-600"
              >
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {MY_ASSIGNMENTS.filter((a) => a.status !== "submitted").map(
                (hw) => (
                  <div
                    key={hw.id}
                    className={`p-3 rounded-sm border-l-4 ${hw.status === "overdue" ? "bg-red-50 border-l-red-400" : "bg-yellow-50 border-l-yellow-400"}`}
                  >
                    <p className="font-sans text-xs font-600 text-navy-900">
                      {hw.title}
                    </p>
                    <p className="font-sans text-xs text-gray-500 mt-0.5">
                      {hw.subject} · Due: {formatDate(hw.dueDate)}
                    </p>
                  </div>
                ),
              )}
            </div>
          </div>

          {/* Recent results */}
          <div className="dashboard-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                My Performance
              </h3>
              <Link
                to="/student/results"
                className="font-sans text-xs text-navy-700 hover:text-gold-600"
              >
                View All →
              </Link>
            </div>
            <div className="space-y-2">
              {MY_SUBJECTS.slice(0, 5).map((sub) => (
                <div key={sub.id} className="flex items-center gap-3">
                  <span className="font-sans text-xs text-navy-800 flex-1 truncate">
                    {sub.name}
                  </span>
                  <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${sub.score >= 70 ? "bg-green-500" : sub.score >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                      style={{ width: `${sub.score}%` }}
                    />
                  </div>
                  <span className="font-sans text-xs font-600 text-navy-900 w-10 text-right">
                    {sub.score}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Student Subjects ─────────────────────────────────────────────────────────
export const StudentSubjects = () => (
  <DashboardLayout navItems={STUDENT_NAV} role="student" title="My Subjects">
    <div className="space-y-5">
      <h2 className="font-serif text-2xl text-navy-900">My Subjects</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {MY_SUBJECTS.map((sub) => {
          const grade = getGrade(sub.score);
          return (
            <div
              key={sub.id}
              className="dashboard-card hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-navy-900 rounded-sm flex items-center justify-center">
                  <BookOpen size={18} className="text-gold-400" />
                </div>
                <Badge
                  variant={
                    sub.score >= 70
                      ? "success"
                      : sub.score >= 50
                        ? "warning"
                        : "danger"
                  }
                >
                  {grade.grade}
                </Badge>
              </div>
              <h3 className="font-serif text-lg text-navy-900 mb-1">
                {sub.name}
              </h3>
              <p className="font-sans text-xs text-gray-500 mb-3">
                {sub.teacher} · {sub.code}
              </p>
              <div className="flex items-center gap-3">
                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${sub.score >= 70 ? "bg-green-500" : sub.score >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                    style={{ width: `${sub.score}%` }}
                  />
                </div>
                <span className="font-sans text-sm font-600 text-navy-900">
                  {sub.score}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  </DashboardLayout>
);

// ─── Student Assignments ──────────────────────────────────────────────────────
export const StudentAssignments = () => (
  <DashboardLayout navItems={STUDENT_NAV} role="student" title="Assignments">
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-2xl text-navy-900">Assignments</h2>
        <div className="flex gap-2">
          {["All", "Pending", "Submitted", "Overdue"].map((f) => (
            <button
              key={f}
              className="font-sans text-xs px-3 py-1.5 rounded-sm border border-gray-300 text-gray-600 hover:border-navy-700 hover:text-navy-700 transition-all"
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4">
        {MY_ASSIGNMENTS.map((hw) => (
          <div
            key={hw.id}
            className={`dashboard-card border-l-4 ${hw.status === "overdue" ? "border-l-red-500" : hw.status === "submitted" ? "border-l-green-500" : "border-l-yellow-500"}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-sans text-xs text-gold-700 font-600 uppercase tracking-wide">
                    {hw.subject}
                  </span>
                  <Badge
                    variant={
                      hw.status === "submitted"
                        ? "success"
                        : hw.status === "overdue"
                          ? "danger"
                          : "warning"
                    }
                    className="capitalize"
                  >
                    {hw.status}
                  </Badge>
                </div>
                <h3 className="font-serif text-lg text-navy-900 mb-1">
                  {hw.title}
                </h3>
                <p className="font-sans text-sm text-gray-600 mb-2">
                  {hw.description}
                </p>
                <div className="flex items-center gap-4">
                  <span className="font-sans text-xs text-gray-400">
                    Teacher: {hw.teacher}
                  </span>
                  <span className="font-sans text-xs text-gray-400">
                    Due: {formatDate(hw.dueDate)}
                  </span>
                </div>
              </div>
              {hw.status !== "submitted" && (
                <button className="btn-outline text-xs flex-shrink-0">
                  Mark Complete
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  </DashboardLayout>
);

// ─── Student Results ──────────────────────────────────────────────────────────
export const StudentResults = () => {
  const avg = Math.round(
    MY_RESULTS.reduce((s, r) => s + r.score, 0) / MY_RESULTS.length,
  );
  return (
    <DashboardLayout navItems={STUDENT_NAV} role="student" title="Results">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Academic Results</h2>
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            label="Average Score"
            value={`${avg}%`}
            icon={<BarChart2 size={20} />}
            color="navy"
          />
          <StatCard
            label="Overall Grade"
            value={getGrade(avg).grade}
            icon={<TrendingUp size={20} />}
            color="gold"
          />
          <StatCard
            label="Subjects"
            value={MY_RESULTS.length}
            icon={<BookOpen size={20} />}
            color="blue"
          />
        </div>
        <div className="dashboard-card">
          <h3 className="font-serif text-lg text-navy-900 mb-4">
            Term 1 Results – 2024
          </h3>
          <div className="space-y-3">
            {MY_RESULTS.map((r) => {
              const grade = getGrade(r.score);
              return (
                <div
                  key={r.id}
                  className="grid grid-cols-12 gap-2 items-center py-3 border-b border-gray-100 last:border-0"
                >
                  <div className="col-span-4 font-sans text-sm font-600 text-navy-900">
                    {r.name}
                  </div>
                  <div className="col-span-2 font-sans text-xs text-gray-500 text-center">
                    {r.classScore}/40
                  </div>
                  <div className="col-span-2 font-sans text-xs text-gray-500 text-center">
                    {r.examScore}/60
                  </div>
                  <div className="col-span-2 text-center">
                    <div className="inline-flex items-center gap-1.5">
                      <div className="w-12 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${r.score >= 70 ? "bg-green-500" : r.score >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                          style={{ width: `${r.score}%` }}
                        />
                      </div>
                      <span className="font-sans text-xs font-600">
                        {r.score}%
                      </span>
                    </div>
                  </div>
                  <div className="col-span-2 text-center">
                    <Badge
                      variant={
                        r.score >= 70
                          ? "success"
                          : r.score >= 50
                            ? "warning"
                            : "danger"
                      }
                    >
                      {grade.grade}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Student Attendance ───────────────────────────────────────────────────────
export const StudentAttendance = () => {
  const present = MY_ATTENDANCE.filter((a) => a.status === "present").length;
  const pct = Math.round((present / MY_ATTENDANCE.length) * 100);
  return (
    <DashboardLayout navItems={STUDENT_NAV} role="student" title="Attendance">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">My Attendance</h2>
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            label="Attendance Rate"
            value={`${pct}%`}
            icon={<CalendarCheck size={20} />}
            color={pct >= 90 ? "green" : "gold"}
          />
          <StatCard
            label="Days Present"
            value={present}
            icon={<CheckCircle size={20} />}
            color="green"
          />
          <StatCard
            label="Days Absent"
            value={MY_ATTENDANCE.filter((a) => a.status === "absent").length}
            icon={<CalendarCheck size={20} />}
            color="red"
          />
        </div>
        <div className="dashboard-card">
          <h3 className="font-serif text-lg text-navy-900 mb-4">
            Attendance History
          </h3>
          <div className="space-y-2">
            {MY_ATTENDANCE.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between py-2.5 border-b border-gray-100 last:border-0"
              >
                <span className="font-sans text-sm text-navy-800">
                  {formatDate(rec.date)}
                </span>
                <div className="flex items-center gap-2">
                  {rec.reason && (
                    <span className="font-sans text-xs text-gray-400">
                      {rec.reason}
                    </span>
                  )}
                  <Badge
                    variant={
                      rec.status === "present"
                        ? "success"
                        : rec.status === "absent"
                          ? "danger"
                          : "warning"
                    }
                    className="capitalize"
                  >
                    {rec.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Student Timetable ────────────────────────────────────────────────────────
export const StudentTimetable = () => {
  const getEntry = (day, periodId) =>
    MY_TIMETABLE.find((t) => t.day === day && t.period === periodId);
  return (
    <DashboardLayout navItems={STUDENT_NAV} role="student" title="Timetable">
      <div className="space-y-5">
        <h2 className="font-serif text-2xl text-navy-900">
          My Timetable – {STUDENT_INFO.class}
        </h2>
        <div className="dashboard-card overflow-x-auto">
          <table className="w-full border-collapse min-w-[700px]">
            <thead>
              <tr>
                <th className="table-header text-left w-28">Period</th>
                {DAYS_OF_WEEK.map((d) => (
                  <th key={d} className="table-header text-left">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map((period) => (
                <tr
                  key={period.id}
                  className={period.isBreak ? "bg-gray-50" : ""}
                >
                  <td className="table-cell">
                    <p className="font-sans text-xs font-600 text-navy-800">
                      {period.label}
                    </p>
                    <p className="font-sans text-xs text-gray-400">
                      {period.start}–{period.end}
                    </p>
                  </td>
                  {DAYS_OF_WEEK.map((day) => {
                    const entry = getEntry(day, period.id);
                    return (
                      <td key={day} className="table-cell">
                        {period.isBreak ? (
                          <span className="font-sans text-xs text-gray-400 italic">
                            {period.label}
                          </span>
                        ) : entry ? (
                          <div className="bg-navy-50 border border-navy-100 px-2 py-1.5 rounded-sm">
                            <p className="font-sans text-xs font-600 text-navy-900">
                              {entry.subject}
                            </p>
                          </div>
                        ) : (
                          <span className="font-sans text-xs text-gray-300">
                            —
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Student Notices ──────────────────────────────────────────────────────────
export const StudentNotices = () => (
  <DashboardLayout navItems={STUDENT_NAV} role="student" title="Notices">
    <div className="space-y-5">
      <h2 className="font-serif text-2xl text-navy-900">School Notices</h2>
      <div className="space-y-4">
        {MY_NOTICES.map((notice) => (
          <div
            key={notice.id}
            className={`dashboard-card border-l-4 ${notice.priority === "high" ? "border-l-red-500" : notice.priority === "medium" ? "border-l-yellow-500" : "border-l-blue-400"}`}
          >
            <Badge
              variant={
                notice.priority === "high"
                  ? "danger"
                  : notice.priority === "medium"
                    ? "warning"
                    : "info"
              }
              className="mb-2 capitalize"
            >
              {notice.priority}
            </Badge>
            <h3 className="font-serif text-xl text-navy-900 mb-2">
              {notice.title}
            </h3>
            <p className="font-sans text-sm text-gray-600 leading-relaxed mb-2">
              {notice.content}
            </p>
            <p className="font-sans text-xs text-gray-400">
              {formatDate(notice.date)}
            </p>
          </div>
        ))}
      </div>
    </div>
  </DashboardLayout>
);
