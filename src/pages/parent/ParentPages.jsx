import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  BarChart2,
  CreditCard,
  BookOpen,
  Clock,
  TrendingUp,
  CheckCircle,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { StatCard, Badge } from "../../components/common";
import Table from "../../components/tables/Table";
import { PARENT_NAV, DAYS_OF_WEEK, PERIODS } from "../../constants";
import {
  formatDate,
  formatCurrency,
  getPaymentStatusColor,
  getGrade,
} from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";

// ─── Mock data scoped to parent ───────────────────────────────────────────────
const MOCK_CHILDREN = [
  {
    id: "c1",
    name: "Kwame Asante Jr.",
    class: "JHS 3A",
    studentId: "BLA-2024-0101",
    avatar: null,
  },
  {
    id: "c2",
    name: "Akua Asante",
    class: "Primary 5B",
    studentId: "BLA-2024-0102",
    avatar: null,
  },
];

const MOCK_ATTENDANCE = [
  { id: 1, date: "2024-11-25", status: "present", subject: "All Day" },
  { id: 2, date: "2024-11-22", status: "present", subject: "All Day" },
  {
    id: 3,
    date: "2024-11-21",
    status: "absent",
    subject: "All Day",
    reason: "Sick",
  },
  { id: 4, date: "2024-11-20", status: "present", subject: "All Day" },
  { id: 5, date: "2024-11-19", status: "present", subject: "All Day" },
  { id: 6, date: "2024-11-18", status: "late", subject: "All Day" },
  { id: 7, date: "2024-11-15", status: "present", subject: "All Day" },
];

const MOCK_RESULTS = [
  {
    id: 1,
    subject: "Mathematics",
    classScore: 28,
    examScore: 58,
    total: 86,
    term: "Term 1",
    year: "2024",
  },
  {
    id: 2,
    subject: "English Language",
    classScore: 25,
    examScore: 55,
    total: 80,
    term: "Term 1",
    year: "2024",
  },
  {
    id: 3,
    subject: "Integrated Science",
    classScore: 30,
    examScore: 60,
    total: 90,
    term: "Term 1",
    year: "2024",
  },
  {
    id: 4,
    subject: "Social Studies",
    classScore: 22,
    examScore: 52,
    total: 74,
    term: "Term 1",
    year: "2024",
  },
  {
    id: 5,
    subject: "ICT",
    classScore: 27,
    examScore: 56,
    total: 83,
    term: "Term 1",
    year: "2024",
  },
  {
    id: 6,
    subject: "French",
    classScore: 18,
    examScore: 45,
    total: 63,
    term: "Term 1",
    year: "2024",
  },
  {
    id: 7,
    subject: "RME",
    classScore: 24,
    examScore: 54,
    total: 78,
    term: "Term 1",
    year: "2024",
  },
];

const MOCK_FEES_PARENT = [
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
    subject: "English Language",
    title: "Essay: My Future Career Goals",
    dueDate: "2024-12-08",
    status: "submitted",
    teacher: "Ms. Bonsu",
  },
  {
    id: 3,
    subject: "Integrated Science",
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
      "Students are to resume on Monday, 13th January 2025. All fees must be cleared before resumption.",
    date: "2024-12-10",
    priority: "high",
  },
  {
    id: 2,
    title: "Speech & Prize Giving Day – 28th March 2025",
    content:
      "You are cordially invited to attend the Annual Speech & Prize Giving Day. Venue: School Auditorium. Time: 10:00 AM.",
    date: "2024-12-05",
    priority: "medium",
  },
  {
    id: 3,
    title: "End of Term Examinations",
    content:
      "End of Term 1 examinations will commence from 2nd December to 13th December 2024. Please ensure students are adequately prepared.",
    date: "2024-11-25",
    priority: "medium",
  },
];

const MOCK_TIMETABLE_PARENT = [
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

// ─── Child Selector ───────────────────────────────────────────────────────────
const ChildSelector = ({ selected, onSelect }) => (
  <div className="flex gap-3 mb-6">
    {MOCK_CHILDREN.map((child) => (
      <button
        key={child.id}
        onClick={() => onSelect(child)}
        className={`flex items-center gap-3 px-4 py-3 rounded-sm border transition-all ${selected?.id === child.id ? "bg-navy-900 text-white border-navy-900" : "bg-white border-gray-200 text-navy-800 hover:border-navy-400"}`}
      >
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center font-serif text-sm font-600 ${selected?.id === child.id ? "bg-white/20 text-white" : "bg-navy-100 text-navy-800"}`}
        >
          {child.name[0]}
        </div>
        <div className="text-left">
          <p className="font-sans text-sm font-600">{child.name}</p>
          <p
            className={`font-sans text-xs ${selected?.id === child.id ? "text-gray-300" : "text-gray-500"}`}
          >
            {child.class}
          </p>
        </div>
      </button>
    ))}
  </div>
);

// ─── Parent Dashboard ─────────────────────────────────────────────────────────
export const ParentDashboard = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);
  const { profile } = useAuth();

  const attendancePct = Math.round(
    (MOCK_ATTENDANCE.filter((a) => a.status === "present").length /
      MOCK_ATTENDANCE.length) *
      100,
  );
  const avgScore = Math.round(
    MOCK_RESULTS.reduce((s, r) => s + r.total, 0) / MOCK_RESULTS.length,
  );
  const unpaidFees = MOCK_FEES_PARENT.filter((f) => f.status !== "paid").reduce(
    (s, f) => s + (f.amount - (f.amount_paid || 0)),
    0,
  );
  const pendingHW = MOCK_HOMEWORK.filter(
    (h) => h.status === "pending" || h.status === "overdue",
  ).length;

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Parent Portal">
      <div className="space-y-6">
        <div className="bg-navy-900 text-white rounded-sm p-6">
          <h2 className="font-serif text-2xl mb-1">
            Welcome, {profile?.full_name?.split(" ")[0] || "Parent"}
          </h2>
          <p className="font-sans text-sm text-gray-400">
            Here is an overview of your{" "}
            {MOCK_CHILDREN.length > 1 ? "children's" : "child's"} academic
            progress.
          </p>
        </div>

        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Attendance Rate"
            value={`${attendancePct}%`}
            icon={<CalendarCheck size={20} />}
            color="green"
          />
          <StatCard
            label="Average Score"
            value={`${avgScore}%`}
            icon={<BarChart2 size={20} />}
            color="navy"
          />
          <StatCard
            label="Outstanding Fees"
            value={formatCurrency(unpaidFees)}
            icon={<CreditCard size={20} />}
            color="gold"
          />
          <StatCard
            label="Pending Tasks"
            value={pendingHW}
            icon={<BookOpen size={20} />}
            color="blue"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent results */}
          <div className="dashboard-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                Recent Results
              </h3>
              <Link
                to="/parent/results"
                className="font-sans text-xs text-navy-700 hover:text-gold-600"
              >
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {MOCK_RESULTS.slice(0, 5).map((r) => {
                const grade = getGrade(r.total);
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                  >
                    <span className="font-sans text-sm text-navy-800">
                      {r.subject}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-sans text-sm font-600 text-navy-900">
                        {r.total}%
                      </span>
                      <Badge
                        variant={
                          r.total >= 70
                            ? "success"
                            : r.total >= 50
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

          {/* Notices */}
          <div className="dashboard-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                Latest Notices
              </h3>
              <Link
                to="/parent/notices"
                className="font-sans text-xs text-navy-700 hover:text-gold-600"
              >
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {MOCK_NOTICES.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-sm border-l-4 ${n.priority === "high" ? "bg-red-50 border-l-red-400" : "bg-yellow-50 border-l-yellow-400"}`}
                >
                  <p className="font-sans text-sm font-600 text-navy-900">
                    {n.title}
                  </p>
                  <p className="font-sans text-xs text-gray-500 mt-0.5">
                    {formatDate(n.date)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Homework */}
          <div className="dashboard-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-lg text-navy-900">
                Homework & Assignments
              </h3>
              <Link
                to="/parent/homework"
                className="font-sans text-xs text-navy-700 hover:text-gold-600"
              >
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {MOCK_HOMEWORK.map((hw) => (
                <div
                  key={hw.id}
                  className="flex items-start justify-between gap-3 py-2 border-b border-gray-100 last:border-0"
                >
                  <div>
                    <p className="font-sans text-xs font-600 text-navy-900">
                      {hw.title}
                    </p>
                    <p className="font-sans text-xs text-gray-400">
                      {hw.subject} · Due: {formatDate(hw.dueDate)}
                    </p>
                  </div>
                  <Badge
                    variant={
                      hw.status === "submitted"
                        ? "success"
                        : hw.status === "overdue"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {hw.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Fee summary */}
          <div className="dashboard-card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-serif text-lg text-navy-900">Fee Summary</h3>
              <Link
                to="/parent/fees"
                className="font-sans text-xs text-navy-700 hover:text-gold-600"
              >
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {MOCK_FEES_PARENT.map((fee) => (
                <div
                  key={fee.id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <div>
                    <p className="font-sans text-xs font-600 text-navy-800">
                      {fee.description}
                    </p>
                    <p className="font-sans text-xs text-gray-400">
                      {fee.term}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-sans text-xs font-600 text-navy-900">
                      {formatCurrency(fee.amount)}
                    </p>
                    <Badge className={getPaymentStatusColor(fee.status)}>
                      {fee.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Attendance ────────────────────────────────────────────────────────
export const ParentAttendance = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);
  const present = MOCK_ATTENDANCE.filter((a) => a.status === "present").length;
  const absent = MOCK_ATTENDANCE.filter((a) => a.status === "absent").length;
  const late = MOCK_ATTENDANCE.filter((a) => a.status === "late").length;
  const pct = Math.round((present / MOCK_ATTENDANCE.length) * 100);

  const columns = [
    { key: "date", label: "Date", render: (v) => formatDate(v) },
    {
      key: "status",
      label: "Status",
      render: (v) => (
        <Badge
          variant={
            v === "present" ? "success" : v === "absent" ? "danger" : "warning"
          }
          className="capitalize"
        >
          {v}
        </Badge>
      ),
    },
    { key: "reason", label: "Reason / Note", render: (v) => v || "—" },
  ];

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Attendance">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Attendance Record</h2>
        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Attendance Rate"
            value={`${pct}%`}
            icon={<CalendarCheck size={20} />}
            color={pct >= 90 ? "green" : pct >= 75 ? "gold" : "red"}
          />
          <StatCard
            label="Days Present"
            value={present}
            icon={<CheckCircle size={20} />}
            color="green"
          />
          <StatCard
            label="Days Absent"
            value={absent}
            icon={<CalendarCheck size={20} />}
            color="red"
          />
          <StatCard
            label="Days Late"
            value={late}
            icon={<Clock size={20} />}
            color="gold"
          />
        </div>

        <div className="dashboard-card">
          <h3 className="font-serif text-lg text-navy-900 mb-4">
            Attendance History – Term 1, 2024
          </h3>
          <Table columns={columns} data={MOCK_ATTENDANCE} />
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Results ───────────────────────────────────────────────────────────
export const ParentResults = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);
  const avg = Math.round(
    MOCK_RESULTS.reduce((s, r) => s + r.total, 0) / MOCK_RESULTS.length,
  );

  const columns = [
    { key: "subject", label: "Subject" },
    {
      key: "classScore",
      label: "Class Score (40%)",
      render: (v) => `${v} / 40`,
    },
    { key: "examScore", label: "Exam Score (60%)", render: (v) => `${v} / 60` },
    {
      key: "total",
      label: "Total (%)",
      render: (v) => <span className="font-600">{v}%</span>,
    },
    {
      key: "grade",
      label: "Grade",
      render: (_, row) => {
        const g = getGrade(row.total);
        return (
          <Badge
            variant={
              row.total >= 70
                ? "success"
                : row.total >= 50
                  ? "warning"
                  : "danger"
            }
          >
            {g.grade} – {g.remark}
          </Badge>
        );
      },
    },
  ];

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Results">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Academic Results</h2>
        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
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
            label="Subjects Taken"
            value={MOCK_RESULTS.length}
            icon={<BookOpen size={20} />}
            color="blue"
          />
        </div>

        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-serif text-lg text-navy-900">
              Term 1 Results – 2024
            </h3>
            <button className="btn-outline text-xs">
              Download Report Card
            </button>
          </div>
          <Table columns={columns} data={MOCK_RESULTS} />
          <div className="mt-4 p-4 bg-navy-50 rounded-sm flex items-center justify-between">
            <span className="font-sans text-sm font-600 text-navy-900">
              Term Average
            </span>
            <div className="flex items-center gap-3">
              <span className="font-serif text-xl text-navy-900">{avg}%</span>
              <Badge
                variant={
                  avg >= 70 ? "success" : avg >= 50 ? "warning" : "danger"
                }
              >
                {getGrade(avg).grade} – {getGrade(avg).remark}
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Fees ──────────────────────────────────────────────────────────────
export const ParentFees = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);
  const total = MOCK_FEES_PARENT.reduce((s, f) => s + f.amount, 0);
  const paid = MOCK_FEES_PARENT.filter((f) => f.status === "paid").reduce(
    (s, f) => s + f.amount,
    0,
  );
  const outstanding = total - paid;

  const columns = [
    { key: "description", label: "Description" },
    { key: "term", label: "Term" },
    { key: "amount", label: "Amount", render: (v) => formatCurrency(v) },
    {
      key: "status",
      label: "Status",
      render: (v) => <Badge className={getPaymentStatusColor(v)}>{v}</Badge>,
    },
    {
      key: "paid_date",
      label: "Payment Date",
      render: (v, row) =>
        v
          ? formatDate(v)
          : row.due_date
            ? `Due: ${formatDate(row.due_date)}`
            : "—",
    },
  ];

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Fees">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Fee Statements</h2>
        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            label="Total Fees"
            value={formatCurrency(total)}
            icon={<CreditCard size={20} />}
            color="navy"
          />
          <StatCard
            label="Amount Paid"
            value={formatCurrency(paid)}
            icon={<CheckCircle size={20} />}
            color="green"
          />
          <StatCard
            label="Outstanding"
            value={formatCurrency(outstanding)}
            icon={<CreditCard size={20} />}
            color={outstanding > 0 ? "red" : "green"}
          />
        </div>

        <div className="dashboard-card">
          <h3 className="font-serif text-lg text-navy-900 mb-4">
            Fee Records – Term 2, 2024
          </h3>
          <Table columns={columns} data={MOCK_FEES_PARENT} />
          {outstanding > 0 && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-sm">
              <p className="font-sans text-sm text-red-800 font-600">
                Outstanding Balance: {formatCurrency(outstanding)}
              </p>
              <p className="font-sans text-xs text-red-600 mt-1">
                Please settle outstanding fees before the resumption date.
                Contact the finance office for payment arrangements.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Homework ──────────────────────────────────────────────────────────
export const ParentHomework = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Homework">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">
          Homework & Assignments
        </h2>
        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard
            label="Total Assigned"
            value={MOCK_HOMEWORK.length}
            icon={<BookOpen size={20} />}
            color="navy"
          />
          <StatCard
            label="Submitted"
            value={MOCK_HOMEWORK.filter((h) => h.status === "submitted").length}
            icon={<CheckCircle size={20} />}
            color="green"
          />
          <StatCard
            label="Overdue"
            value={MOCK_HOMEWORK.filter((h) => h.status === "overdue").length}
            icon={<Clock size={20} />}
            color="red"
          />
        </div>

        <div className="space-y-3">
          {MOCK_HOMEWORK.map((hw) => (
            <div
              key={hw.id}
              className={`dashboard-card border-l-4 ${hw.status === "overdue" ? "border-l-red-500" : hw.status === "submitted" ? "border-l-green-500" : "border-l-yellow-500"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-sans text-xs text-gold-700 uppercase tracking-wide mb-1">
                    {hw.subject}
                  </p>
                  <h4 className="font-serif text-lg text-navy-900 mb-1">
                    {hw.title}
                  </h4>
                  <div className="flex items-center gap-3">
                    <span className="font-sans text-xs text-gray-400">
                      Set by: {hw.teacher}
                    </span>
                    <span className="font-sans text-xs text-gray-400">
                      Due: {formatDate(hw.dueDate)}
                    </span>
                  </div>
                </div>
                <Badge
                  variant={
                    hw.status === "submitted"
                      ? "success"
                      : hw.status === "overdue"
                        ? "danger"
                        : "warning"
                  }
                  className="capitalize flex-shrink-0"
                >
                  {hw.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Timetable ─────────────────────────────────────────────────────────
export const ParentTimetable = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);
  const getEntry = (day, periodId) =>
    MOCK_TIMETABLE_PARENT.find((t) => t.day === day && t.period === periodId);

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Timetable">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Class Timetable</h2>
        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />
        <div className="dashboard-card overflow-x-auto">
          <p className="font-sans text-sm text-gray-500 mb-4">
            Timetable for {selectedChild.name} – {selectedChild.class}
          </p>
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

// ─── Parent Notices ───────────────────────────────────────────────────────────
export const ParentNotices = () => (
  <DashboardLayout navItems={PARENT_NAV} role="parent" title="Notices">
    <div className="space-y-5">
      <h2 className="font-serif text-2xl text-navy-900">School Notices</h2>
      <div className="space-y-4">
        {MOCK_NOTICES.map((notice) => (
          <div
            key={notice.id}
            className={`dashboard-card border-l-4 ${notice.priority === "high" ? "border-l-red-500" : "border-l-yellow-500"}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <Badge
                  variant={notice.priority === "high" ? "danger" : "warning"}
                  className="mb-2"
                >
                  {notice.priority} priority
                </Badge>
                <h3 className="font-serif text-xl text-navy-900 mb-2">
                  {notice.title}
                </h3>
                <p className="font-sans text-sm text-gray-600 leading-relaxed">
                  {notice.content}
                </p>
              </div>
              <span className="font-sans text-xs text-gray-400 flex-shrink-0">
                {formatDate(notice.date)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  </DashboardLayout>
);

// ─── Parent Report Cards ──────────────────────────────────────────────────────
export const ParentReportCards = () => {
  const [selectedChild, setSelectedChild] = useState(MOCK_CHILDREN[0]);
  const avg = Math.round(
    MOCK_RESULTS.reduce((s, r) => s + r.total, 0) / MOCK_RESULTS.length,
  );

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Report Cards">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Report Cards</h2>
        <ChildSelector selected={selectedChild} onSelect={setSelectedChild} />
        <div className="dashboard-card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-serif text-xl text-navy-900">
                {selectedChild.name}
              </h3>
              <p className="font-sans text-sm text-gray-500">
                {selectedChild.class} · Term 1, 2024
              </p>
            </div>
            <button className="btn-primary text-xs">Download PDF</button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-navy-50 rounded-sm">
            <div className="text-center">
              <p className="font-sans text-xs text-gray-500 mb-1">
                Term Average
              </p>
              <p className="font-serif text-2xl text-navy-900">{avg}%</p>
            </div>
            <div className="text-center">
              <p className="font-sans text-xs text-gray-500 mb-1">
                Overall Grade
              </p>
              <p className="font-serif text-2xl text-gold-700">
                {getGrade(avg).grade}
              </p>
            </div>
            <div className="text-center">
              <p className="font-sans text-xs text-gray-500 mb-1">Attendance</p>
              <p className="font-serif text-2xl text-navy-900">92%</p>
            </div>
          </div>

          <div className="space-y-2">
            {MOCK_RESULTS.map((r) => {
              const grade = getGrade(r.total);
              const width = r.total;
              return (
                <div key={r.id} className="flex items-center gap-4">
                  <span className="font-sans text-sm text-navy-800 w-40 flex-shrink-0">
                    {r.subject}
                  </span>
                  <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${r.total >= 70 ? "bg-green-500" : r.total >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                      style={{ width: `${width}%` }}
                    />
                  </div>
                  <span className="font-sans text-sm font-600 text-navy-900 w-12 text-right">
                    {r.total}%
                  </span>
                  <Badge
                    variant={
                      r.total >= 70
                        ? "success"
                        : r.total >= 50
                          ? "warning"
                          : "danger"
                    }
                    className="w-16 justify-center"
                  >
                    {grade.grade}
                  </Badge>
                </div>
              );
            })}
          </div>

          <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-sm">
            <p className="font-sans text-xs text-gray-500 uppercase tracking-wide mb-1">
              Class Teacher's Remark
            </p>
            <p className="font-sans text-sm text-gray-700 italic">
              "Kwame has shown commendable dedication this term. His performance
              in Science is particularly impressive. We encourage him to work
              harder on French to bring his average up further. An excellent
              student."
            </p>
            <p className="font-sans text-xs text-gray-400 mt-2">
              — Ms. Akosua Frimpong, Class Teacher
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
