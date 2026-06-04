import React, { useState, useEffect } from "react";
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
import { StatCard, Badge, Spinner } from "../../components/common";
import Table from "../../components/tables/Table";
import { PARENT_NAV, DAYS_OF_WEEK, PERIODS } from "../../constants";
import {
  formatDate,
  formatCurrency,
  getPaymentStatusColor,
  getGrade,
} from "../../utils/helpers";
import { useAuth } from "../../context/AuthContext";
import {
  useParentChildren,
  useChildAttendance,
  useChildResults,
  useChildFees,
  useChildHomework,
  useSchoolNotices,
} from "../../hooks/useParentPortal";

// ─── Normalise helpers (handle both live and legacy field names) ──────────────

const normaliseResult = (r) => ({
  id: r.id,
  subject: r.subject_name || r.subjects?.name || r.subject || "—",
  classScore: r.class_score ?? r.classScore ?? 0,
  examScore: r.exam_score ?? r.examScore ?? 0,
  total: r.total_score ?? r.total ?? 0,
  term: r.term,
  year: r.academic_year,
});

const normaliseAttendance = (a) => ({
  id: a.id,
  date: a.date,
  status: a.status,
  reason: a.reason || null,
});

const normaliseFee = (f) => ({
  id: f.id,
  description: f.description || f.fee_type || "—",
  term: f.term,
  amount: Number(f.amount) || 0,
  amount_paid: Number(f.amount_paid) || 0,
  status: f.status,
  paid_date: f.paid_date || null,
  due_date: f.due_date || null,
});

// ─── ChildSelector ────────────────────────────────────────────────────────────
const ChildSelector = ({ children, loading, selected, onSelect }) => {
  if (loading) {
    return (
      <div className="flex items-center gap-3 mb-6">
        <Spinner size="sm" />
        <span className="font-sans text-sm text-gray-400">
          Loading children…
        </span>
      </div>
    );
  }

  if (!children || children.length === 0) {
    return (
      <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-sm">
        <p className="font-sans text-sm font-semibold text-amber-800 mb-1">
          No children linked to your account
        </p>
        <p className="font-sans text-xs text-amber-700">
          Please contact the school administration to link your child's record
          to your account. Once linked, their details will appear here
          automatically.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-3 mb-6">
      {children.map((child) => (
        <button
          key={child.id}
          onClick={() => onSelect(child)}
          className={`flex items-center gap-3 px-4 py-3 rounded-sm border transition-all ${
            selected?.id === child.id
              ? "bg-navy-900 text-white border-navy-900"
              : "bg-white border-gray-200 text-navy-800 hover:border-navy-400"
          }`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-serif text-sm font-semibold ${
              selected?.id === child.id
                ? "bg-white/20 text-white"
                : "bg-navy-100 text-navy-800"
            }`}
          >
            {(child.name || "U")[0].toUpperCase()}
          </div>
          <div className="text-left">
            <p className="font-sans text-sm font-semibold">{child.name}</p>
            <p
              className={`font-sans text-xs ${selected?.id === child.id ? "text-gray-300" : "text-gray-500"}`}
            >
              {child.class_name || child.class}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
};

// ─── Parent Dashboard ─────────────────────────────────────────────────────────
export const ParentDashboard = () => {
  const { profile } = useAuth();
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  const childId = selectedChild?.id;
  const { records: attendance } = useChildAttendance(childId);
  const { results } = useChildResults(childId);
  const { fees } = useChildFees(childId);
  const { homework } = useChildHomework(childId);
  const { notices } = useSchoolNotices();

  const normResults = results.map(normaliseResult);
  const normAttendance = attendance.map(normaliseAttendance);
  const normFees = fees.map(normaliseFee);

  const attendancePct = normAttendance.length
    ? Math.round(
        (normAttendance.filter((a) => a.status === "present").length /
          normAttendance.length) *
          100,
      )
    : 0;
  const avgScore = normResults.length
    ? Math.round(
        normResults.reduce((s, r) => s + r.total, 0) / normResults.length,
      )
    : 0;
  const unpaidFees = normFees
    .filter((f) => f.status !== "paid")
    .reduce((s, f) => s + (f.amount - f.amount_paid), 0);
  const pendingHW = homework.filter(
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
            {children.length > 1 ? "children's" : "child's"} academic progress.
          </p>
        </div>

        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />

        {selectedChild && (
          <>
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
                  {normResults.length === 0 ? (
                    <p className="font-sans text-xs text-gray-400 text-center py-4">
                      No results recorded yet.
                    </p>
                  ) : (
                    normResults.slice(0, 5).map((r) => {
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
                            <span className="font-sans text-sm font-semibold text-navy-900">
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
                    })
                  )}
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
                  {notices.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-sm border-l-4 ${n.priority === "high" ? "bg-red-50 border-l-red-400" : "bg-yellow-50 border-l-yellow-400"}`}
                    >
                      <p className="font-sans text-sm font-semibold text-navy-900">
                        {n.title}
                      </p>
                      <p className="font-sans text-xs text-gray-500 mt-0.5">
                        {formatDate(n.date || n.created_at)}
                      </p>
                    </div>
                  ))}
                  {notices.length === 0 && (
                    <p className="font-sans text-xs text-gray-400 text-center py-4">
                      No notices at this time.
                    </p>
                  )}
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
                  {homework.length === 0 ? (
                    <p className="font-sans text-xs text-gray-400 text-center py-4">
                      No assignments yet.
                    </p>
                  ) : (
                    homework.slice(0, 4).map((hw) => (
                      <div
                        key={hw.id}
                        className="flex items-start justify-between gap-3 py-2 border-b border-gray-100 last:border-0"
                      >
                        <div>
                          <p className="font-sans text-xs font-semibold text-navy-900">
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
                    ))
                  )}
                </div>
              </div>

              {/* Fee summary */}
              <div className="dashboard-card">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-serif text-lg text-navy-900">
                    Fee Summary
                  </h3>
                  <Link
                    to="/parent/fees"
                    className="font-sans text-xs text-navy-700 hover:text-gold-600"
                  >
                    View All →
                  </Link>
                </div>
                <div className="space-y-3">
                  {normFees.length === 0 ? (
                    <p className="font-sans text-xs text-gray-400 text-center py-4">
                      No fee records found.
                    </p>
                  ) : (
                    normFees.slice(0, 4).map((fee) => (
                      <div
                        key={fee.id}
                        className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                      >
                        <div>
                          <p className="font-sans text-xs font-semibold text-navy-800">
                            {fee.description}
                          </p>
                          <p className="font-sans text-xs text-gray-400">
                            {fee.term}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-sans text-xs font-semibold text-navy-900">
                            {formatCurrency(fee.amount)}
                          </p>
                          <Badge className={getPaymentStatusColor(fee.status)}>
                            {fee.status}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Attendance ────────────────────────────────────────────────────────
export const ParentAttendance = () => {
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  const { records: rawAttendance, loading: attLoading } = useChildAttendance(
    selectedChild?.id,
  );
  const attendance = rawAttendance.map(normaliseAttendance);

  const present = attendance.filter((a) => a.status === "present").length;
  const absent = attendance.filter((a) => a.status === "absent").length;
  const late = attendance.filter((a) => a.status === "late").length;
  const pct = attendance.length
    ? Math.round((present / attendance.length) * 100)
    : 0;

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
        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />
        {selectedChild && (
          <>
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
                Attendance History – {selectedChild.name}
              </h3>
              {attLoading ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : attendance.length === 0 ? (
                <p className="font-sans text-sm text-gray-400 text-center py-8">
                  No attendance records found for this term.
                </p>
              ) : (
                <Table
                  columns={columns}
                  data={attendance}
                  emptyMessage="No attendance records found."
                />
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Results ───────────────────────────────────────────────────────────
export const ParentResults = () => {
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);
  const [selectedTerm, setSelectedTerm] = useState("Term 1");
  const [selectedYear, setSelectedYear] = useState("2024/2025");

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  const { results: rawResults, loading: resultsLoading } = useChildResults(
    selectedChild?.id,
    selectedTerm,
    selectedYear,
  );
  const results = rawResults.map(normaliseResult);
  const avg = results.length
    ? Math.round(results.reduce((s, r) => s + r.total, 0) / results.length)
    : 0;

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
      render: (v) => <span className="font-semibold">{v}%</span>,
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
        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />

        {selectedChild && (
          <>
            {/* Term / year filter */}
            <div className="flex gap-3">
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="input-field mb-0 w-32 py-2 text-sm"
              >
                {["Term 1", "Term 2", "Term 3"].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="input-field mb-0 w-32 py-2 text-sm"
              >
                {["2024/2025", "2023/2024"].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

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
                value={results.length}
                icon={<BookOpen size={20} />}
                color="blue"
              />
            </div>

            <div className="dashboard-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-lg text-navy-900">
                  {selectedTerm} Results – {selectedChild.name}
                </h3>
              </div>
              {resultsLoading ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : results.length === 0 ? (
                <p className="font-sans text-sm text-gray-400 text-center py-8">
                  No results recorded for this term yet.
                </p>
              ) : (
                <>
                  <Table
                    columns={columns}
                    data={results}
                    emptyMessage="No results recorded yet."
                  />
                  <div className="mt-4 p-4 bg-navy-50 rounded-sm flex items-center justify-between">
                    <span className="font-sans text-sm font-semibold text-navy-900">
                      Term Average
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="font-serif text-xl text-navy-900">
                        {avg}%
                      </span>
                      <Badge
                        variant={
                          avg >= 70
                            ? "success"
                            : avg >= 50
                              ? "warning"
                              : "danger"
                        }
                      >
                        {getGrade(avg).grade} – {getGrade(avg).remark}
                      </Badge>
                    </div>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Fees ──────────────────────────────────────────────────────────────
export const ParentFees = () => {
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  const { fees: rawFees, loading: feesLoading } = useChildFees(
    selectedChild?.id,
  );
  const fees = rawFees.map(normaliseFee);

  const total = fees.reduce((s, f) => s + f.amount, 0);
  const paid = fees
    .filter((f) => f.status === "paid")
    .reduce((s, f) => s + f.amount, 0);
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
        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />

        {selectedChild && (
          <>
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
                Fee Records – {selectedChild.name}
              </h3>
              {feesLoading ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : fees.length === 0 ? (
                <p className="font-sans text-sm text-gray-400 text-center py-8">
                  No fee records found.
                </p>
              ) : (
                <>
                  <Table
                    columns={columns}
                    data={fees}
                    emptyMessage="No fee records found."
                  />
                  {outstanding > 0 && (
                    <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-sm">
                      <p className="font-sans text-sm text-red-800 font-semibold">
                        Outstanding Balance: {formatCurrency(outstanding)}
                      </p>
                      <p className="font-sans text-xs text-red-600 mt-1">
                        Please settle outstanding fees before the resumption
                        date. Contact the finance office for payment
                        arrangements.
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Homework ──────────────────────────────────────────────────────────
export const ParentHomework = () => {
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  const { homework, loading: hwLoading } = useChildHomework(selectedChild?.id);

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Homework">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">
          Homework & Assignments
        </h2>
        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />

        {selectedChild && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <StatCard
                label="Total Assigned"
                value={homework.length}
                icon={<BookOpen size={20} />}
                color="navy"
              />
              <StatCard
                label="Submitted"
                value={homework.filter((h) => h.status === "submitted").length}
                icon={<CheckCircle size={20} />}
                color="green"
              />
              <StatCard
                label="Overdue"
                value={homework.filter((h) => h.status === "overdue").length}
                icon={<Clock size={20} />}
                color="red"
              />
            </div>

            {hwLoading ? (
              <div className="flex justify-center py-8">
                <Spinner />
              </div>
            ) : homework.length === 0 ? (
              <div className="dashboard-card text-center py-10 text-gray-400 font-sans text-sm">
                No assignments found.
              </div>
            ) : (
              <div className="space-y-3">
                {homework.map((hw) => (
                  <div
                    key={hw.id}
                    className={`dashboard-card border-l-4 ${
                      hw.status === "overdue"
                        ? "border-l-red-500"
                        : hw.status === "submitted"
                          ? "border-l-green-500"
                          : "border-l-yellow-500"
                    }`}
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
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Timetable ─────────────────────────────────────────────────────────
export const ParentTimetable = () => {
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  // Note: timetable for parents is read from the timetable table (same as admin view)
  // For now shows a placeholder — a full hook can be added later
  const days = DAYS_OF_WEEK || [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
  ];
  const periods = PERIODS || [];

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Timetable">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Class Timetable</h2>
        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />

        {selectedChild && (
          <div className="dashboard-card overflow-x-auto">
            <p className="font-sans text-sm text-gray-500 mb-4">
              Timetable for {selectedChild.name} –{" "}
              {selectedChild.class_name || selectedChild.class}
            </p>
            <table className="w-full border-collapse min-w-[700px]">
              <thead>
                <tr>
                  <th className="table-header text-left w-28">Period</th>
                  {days.map((d) => (
                    <th key={d} className="table-header text-left">
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((period) => (
                  <tr
                    key={period.id}
                    className={period.isBreak ? "bg-gray-50" : ""}
                  >
                    <td className="table-cell">
                      <p className="font-sans text-xs font-semibold text-navy-800">
                        {period.label}
                      </p>
                      <p className="font-sans text-xs text-gray-400">
                        {period.start}–{period.end}
                      </p>
                    </td>
                    {days.map((day) => (
                      <td key={day} className="table-cell">
                        {period.isBreak ? (
                          <span className="font-sans text-xs text-gray-400 italic">
                            {period.label}
                          </span>
                        ) : (
                          <span className="font-sans text-xs text-gray-300">
                            —
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="font-sans text-xs text-gray-400 mt-3 text-center">
              Contact the school office for the full class timetable.
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Notices ───────────────────────────────────────────────────────────
export const ParentNotices = () => {
  const { notices, loading } = useSchoolNotices();

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Notices">
      <div className="space-y-5">
        <h2 className="font-serif text-2xl text-navy-900">School Notices</h2>
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner />
          </div>
        ) : notices.length === 0 ? (
          <div className="dashboard-card text-center py-12 text-gray-400 font-sans text-sm">
            No notices at this time.
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className={`dashboard-card border-l-4 ${notice.priority === "high" ? "border-l-red-500" : "border-l-yellow-500"}`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Badge
                      variant={
                        notice.priority === "high" ? "danger" : "warning"
                      }
                      className="mb-2 capitalize"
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
                    {formatDate(notice.date || notice.created_at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

// ─── Parent Report Cards ──────────────────────────────────────────────────────
export const ParentReportCards = () => {
  const { children, loading: childrenLoading } = useParentChildren();
  const [selectedChild, setSelectedChild] = useState(null);
  const [selectedTerm, setSelectedTerm] = useState("Term 1");
  const [selectedYear, setSelectedYear] = useState("2024/2025");

  useEffect(() => {
    if (children.length > 0 && !selectedChild) setSelectedChild(children[0]);
  }, [children, selectedChild]);

  const { results: rawResults, loading: resultsLoading } = useChildResults(
    selectedChild?.id,
    selectedTerm,
    selectedYear,
  );
  const results = rawResults.map(normaliseResult);
  const avg = results.length
    ? Math.round(results.reduce((s, r) => s + r.total, 0) / results.length)
    : 0;

  return (
    <DashboardLayout navItems={PARENT_NAV} role="parent" title="Report Cards">
      <div className="space-y-6">
        <h2 className="font-serif text-2xl text-navy-900">Report Cards</h2>
        <ChildSelector
          children={children}
          loading={childrenLoading}
          selected={selectedChild}
          onSelect={setSelectedChild}
        />

        {selectedChild && (
          <>
            {/* Term/year selector */}
            <div className="flex gap-3">
              <select
                value={selectedTerm}
                onChange={(e) => setSelectedTerm(e.target.value)}
                className="input-field mb-0 w-32 py-2 text-sm"
              >
                {["Term 1", "Term 2", "Term 3"].map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="input-field mb-0 w-32 py-2 text-sm"
              >
                {["2024/2025", "2023/2024"].map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="dashboard-card">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="font-serif text-xl text-navy-900">
                    {selectedChild.name}
                  </h3>
                  <p className="font-sans text-sm text-gray-500">
                    {selectedChild.class_name || selectedChild.class} ·{" "}
                    {selectedTerm}, {selectedYear}
                  </p>
                </div>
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
                  <p className="font-sans text-xs text-gray-500 mb-1">
                    Subjects
                  </p>
                  <p className="font-serif text-2xl text-navy-900">
                    {results.length}
                  </p>
                </div>
              </div>

              {resultsLoading ? (
                <div className="flex justify-center py-8">
                  <Spinner />
                </div>
              ) : results.length === 0 ? (
                <p className="font-sans text-sm text-gray-400 text-center py-6">
                  No results recorded for this term yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {results.map((r) => {
                    const grade = getGrade(r.total);
                    return (
                      <div key={r.id} className="flex items-center gap-4">
                        <span className="font-sans text-sm text-navy-800 w-44 flex-shrink-0 truncate">
                          {r.subject}
                        </span>
                        <div className="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${r.total >= 70 ? "bg-green-500" : r.total >= 50 ? "bg-yellow-500" : "bg-red-500"}`}
                            style={{ width: `${r.total}%` }}
                          />
                        </div>
                        <span className="font-sans text-sm font-semibold text-navy-900 w-12 text-right">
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
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
