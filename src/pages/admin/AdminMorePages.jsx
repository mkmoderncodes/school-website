import React, { useState } from "react";
import { Plus, Search, Edit, Trash2, Bell, Calendar } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Table from "../../components/tables/Table";
import Modal, { ConfirmModal } from "../../components/modals/Modal";
import { Input, Select, Textarea } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { Badge, Avatar } from "../../components/common";
import Pagination from "../../components/ui/Pagination";
import { ADMIN_NAV, DAYS_OF_WEEK, PERIODS } from "../../constants";
import {
  teacherService,
  announcementsService,
  eventsService,
} from "../../services/supabaseService";
import { useSearch, usePagination } from "../../hooks";
import { formatDate } from "../../utils/helpers";
import { MOCK_STAFF, MOCK_EVENTS } from "../../data/mockData";
import toast from "react-hot-toast";

const MOCK_TEACHERS = MOCK_STAFF.map((s, i) => ({
  ...s,
  employee_id: `BLA-T-${String(i + 1).padStart(3, "0")}`,
  subjects: ["Mathematics", "English", "Science", "ICT"][i % 4],
  status: "active",
}));

const MOCK_ANNOUNCEMENTS = [
  {
    id: 1,
    title: "Term 2 Reopening Date",
    content:
      "Students are to resume on Monday, 13th January 2025. Please ensure all fees are paid before resumption.",
    audience: ["parents", "students"],
    created_at: "2024-12-10",
    priority: "high",
  },
  {
    id: 2,
    title: "Speech & Prize Giving Day",
    content:
      "Parents and guardians are cordially invited to the Annual Speech & Prize Giving Day on 28th March 2025.",
    audience: ["parents"],
    created_at: "2024-12-05",
    priority: "medium",
  },
  {
    id: 3,
    title: "Staff Professional Development Day",
    content:
      "There will be no classes on Friday 17th January. Staff will be attending a professional development workshop.",
    audience: ["parents", "students", "teachers"],
    created_at: "2024-12-01",
    priority: "medium",
  },
];

const MOCK_TIMETABLE = [
  {
    id: 1,
    day: "Monday",
    period: 1,
    subject: "Mathematics",
    teacher: "Mr. Amponsah",
    class: "JHS 3A",
  },
  {
    id: 2,
    day: "Monday",
    period: 2,
    subject: "English Language",
    teacher: "Ms. Bonsu",
    class: "JHS 3A",
  },
  {
    id: 3,
    day: "Monday",
    period: 5,
    subject: "Integrated Science",
    teacher: "Ms. Frimpong",
    class: "JHS 3A",
  },
  {
    id: 4,
    day: "Tuesday",
    period: 1,
    subject: "ICT",
    teacher: "Mr. Acheampong",
    class: "JHS 3A",
  },
  {
    id: 5,
    day: "Tuesday",
    period: 3,
    subject: "Social Studies",
    teacher: "Mr. Amponsah",
    class: "JHS 3A",
  },
];

// ─── Admin Teachers ───────────────────────────────────────────────────────────
export const AdminTeachers = () => {
  const [teachers, setTeachers] = useState(MOCK_TEACHERS);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "",
    department: "",
    qualification: "",
    email: "",
    phone: "",
  });

  const { query, setQuery, filtered } = useSearch(teachers, [
    "name",
    "role",
    "department",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing) await teacherService.update(editing.id, form);
      else await teacherService.create(form);
      toast.success(editing ? "Teacher updated." : "Teacher added.");
      setShowForm(false);
      setEditing(null);
    } catch {
      toast.error("Operation failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await teacherService.delete(delTarget.id);
      setTeachers((p) => p.filter((t) => t.id !== delTarget.id));
      toast.success("Teacher removed.");
    } catch {
      toast.error("Delete failed.");
    } finally {
      setDelTarget(null);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Teacher",
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <Avatar src={row.image} name={v} size="sm" />
          <div>
            <p className="font-sans text-sm font-600 text-navy-900">{v}</p>
            <p className="font-sans text-xs text-gray-400">{row.employee_id}</p>
          </div>
        </div>
      ),
    },
    { key: "role", label: "Role" },
    { key: "department", label: "Department" },
    { key: "qualification", label: "Qualification" },
    {
      key: "status",
      label: "Status",
      render: (v) => <Badge variant="success">{v || "active"}</Badge>,
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setEditing(row);
              setForm({
                name: row.name,
                role: row.role,
                department: row.department,
                qualification: row.qualification,
                email: "",
                phone: "",
              });
              setShowForm(true);
            }}
            className="p-1.5 text-gray-400 hover:text-gold-600"
          >
            <Edit size={15} />
          </button>
          <button
            onClick={() => setDelTarget(row)}
            className="p-1.5 text-gray-400 hover:text-red-500"
          >
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Teachers">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">
            Teacher Management
          </h2>
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            Add Teacher
          </Button>
        </div>
        <div className="dashboard-card">
          <div className="relative max-w-sm mb-5">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search teachers..."
              className="input-field pl-9 py-2 text-sm"
            />
          </div>
          <Table columns={columns} data={currentItems} />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </div>
      </div>
      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditing(null);
        }}
        title={editing ? "Edit Teacher" : "Add Teacher"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            <Input
              label="Full Name"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="md:col-span-2"
            />
            <Input
              label="Role / Position"
              name="role"
              value={form.role}
              onChange={handleChange}
              required
            />
            <Input
              label="Department"
              name="department"
              value={form.department}
              onChange={handleChange}
              required
            />
            <Input
              label="Qualification"
              name="qualification"
              value={form.qualification}
              onChange={handleChange}
              required
              className="md:col-span-2"
            />
            <Input
              label="Email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
            />
            <Input
              label="Phone"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={handleChange}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {editing ? "Update" : "Add Teacher"}
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
        title="Remove Teacher"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Remove ${delTarget?.name} from the staff directory?`}
      />
    </DashboardLayout>
  );
};

// ─── Admin Announcements ──────────────────────────────────────────────────────
export const AdminAnnouncements = () => {
  const [notices, setNotices] = useState(MOCK_ANNOUNCEMENTS);
  const [showForm, setShowForm] = useState(false);
  const [delTarget, setDelTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    audience: "all",
    priority: "medium",
  });

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await announcementsService.create({
        ...form,
        audience: [form.audience],
        created_at: new Date().toISOString(),
      });
      setNotices((p) => [
        {
          id: Date.now(),
          ...form,
          created_at: new Date().toISOString().split("T")[0],
        },
        ...p,
      ]);
      toast.success("Announcement posted.");
      setShowForm(false);
      setForm({ title: "", content: "", audience: "all", priority: "medium" });
    } catch {
      toast.error("Failed to post announcement.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Announcements">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">Announcements</h2>
          <Button icon={<Bell size={16} />} onClick={() => setShowForm(true)}>
            Post Announcement
          </Button>
        </div>
        <div className="space-y-4">
          {notices.map((notice) => (
            <div
              key={notice.id}
              className={`dashboard-card border-l-4 ${notice.priority === "high" ? "border-l-red-500" : notice.priority === "medium" ? "border-l-gold-500" : "border-l-gray-300"}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-serif text-lg text-navy-900">
                      {notice.title}
                    </h3>
                    <Badge
                      variant={
                        notice.priority === "high"
                          ? "danger"
                          : notice.priority === "medium"
                            ? "warning"
                            : "default"
                      }
                    >
                      {notice.priority}
                    </Badge>
                  </div>
                  <p className="font-sans text-sm text-gray-600 leading-relaxed mb-2">
                    {notice.content}
                  </p>
                  <div className="flex items-center gap-3">
                    <span className="font-sans text-xs text-gray-400">
                      {formatDate(notice.created_at)}
                    </span>
                    <span className="font-sans text-xs text-navy-600 bg-navy-50 px-2 py-0.5 rounded-full capitalize">
                      {Array.isArray(notice.audience)
                        ? notice.audience.join(", ")
                        : notice.audience}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setDelTarget(notice)}
                  className="p-2 text-gray-300 hover:text-red-500 flex-shrink-0"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title="Post Announcement"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <Input
            label="Title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />
          <Textarea
            label="Content"
            name="content"
            value={form.content}
            onChange={handleChange}
            rows={4}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Audience"
              name="audience"
              value={form.audience}
              onChange={handleChange}
              options={[
                { value: "all", label: "Everyone" },
                { value: "parents", label: "Parents" },
                { value: "students", label: "Students" },
                { value: "teachers", label: "Teachers" },
              ]}
            />
            <Select
              label="Priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              options={[
                { value: "high", label: "High" },
                { value: "medium", label: "Medium" },
                { value: "low", label: "Low" },
              ]}
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Post Announcement
            </Button>
          </div>
        </form>
      </Modal>
      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => {
          setNotices((p) => p.filter((n) => n.id !== delTarget.id));
          setDelTarget(null);
          toast.success("Deleted.");
        }}
        title="Delete Announcement"
        confirmLabel="Delete"
        confirmVariant="danger"
        message={`Delete "${delTarget?.title}"?`}
      />
    </DashboardLayout>
  );
};

// ─── Admin Events ─────────────────────────────────────────────────────────────
export const AdminEvents = () => {
  const [events, setEvents] = useState(MOCK_EVENTS);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    category: "academic",
    description: "",
    image: "",
  });

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editing) await eventsService.update(editing.id, form);
      else await eventsService.create(form);
      toast.success(editing ? "Event updated." : "Event created.");
      setShowForm(false);
      setEditing(null);
    } catch {
      toast.error("Failed to save event.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Events">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">
            Events Management
          </h2>
          <Button
            icon={<Calendar size={16} />}
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            Add Event
          </Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="dashboard-card hover:shadow-md transition-shadow"
            >
              <img
                src={event.image}
                alt={event.title}
                className="w-full h-32 object-cover rounded-sm mb-3"
              />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-sans text-xs text-gold-600 uppercase tracking-wide capitalize">
                    {event.category}
                  </p>
                  <h3 className="font-serif text-base text-navy-900 mt-0.5">
                    {event.title}
                  </h3>
                  <p className="font-sans text-xs text-gray-400 mt-1">
                    {formatDate(event.date)} · {event.time}
                  </p>
                  <p className="font-sans text-xs text-gray-400">
                    {event.location}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => {
                      setEditing(event);
                      setForm(event);
                      setShowForm(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-gold-600"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={() => {
                      setEvents((p) => p.filter((e) => e.id !== event.id));
                      toast.success("Event removed.");
                    }}
                    className="p-1.5 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditing(null);
        }}
        title={editing ? "Edit Event" : "Add Event"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <Input
            label="Event Title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Date"
              name="date"
              type="date"
              value={form.date}
              onChange={handleChange}
              required
            />
            <Input
              label="Time"
              name="time"
              value={form.time}
              onChange={handleChange}
              placeholder="10:00 AM"
              required
            />
            <Input
              label="Location"
              name="location"
              value={form.location}
              onChange={handleChange}
              required
            />
            <Select
              label="Category"
              name="category"
              value={form.category}
              onChange={handleChange}
              options={[
                "academic",
                "sports",
                "graduation",
                "admissions",
                "cultural",
              ].map((c) => ({ value: c, label: c }))}
            />
          </div>
          <Input
            label="Image URL"
            name="image"
            value={form.image}
            onChange={handleChange}
            placeholder="https://..."
          />
          <Textarea
            label="Description"
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            required
          />
          <div className="flex gap-3 justify-end">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              {editing ? "Update Event" : "Add Event"}
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

// ─── Admin Timetable ──────────────────────────────────────────────────────────
export const AdminTimetable = () => {
  const [selectedClass, setSelectedClass] = useState("JHS 3A");
  const classes = ["JHS 3A", "JHS 2B", "JHS 1A", "Primary 6A", "Primary 5B"];

  const getEntry = (day, periodId) =>
    MOCK_TIMETABLE.find(
      (t) =>
        t.day === day && t.period === periodId && t.class === selectedClass,
    );

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Timetable">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">Class Timetable</h2>
          <Select
            name="class"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="mb-0 w-40"
            options={classes.map((c) => ({ value: c, label: c }))}
          />
        </div>
        <div className="dashboard-card overflow-x-auto">
          <table className="w-full border-collapse min-w-[700px]">
            <thead>
              <tr>
                <th className="table-header text-left w-28">Period</th>
                {DAYS_OF_WEEK.map((day) => (
                  <th key={day} className="table-header text-left">
                    {day}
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
                    <div>
                      <p className="font-sans text-xs font-600 text-navy-800">
                        {period.label}
                      </p>
                      <p className="font-sans text-xs text-gray-400">
                        {period.start}–{period.end}
                      </p>
                    </div>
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
                          <div className="bg-navy-50 border border-navy-200 px-2 py-1.5 rounded-sm">
                            <p className="font-sans text-xs font-600 text-navy-900">
                              {entry.subject}
                            </p>
                            <p className="font-sans text-xs text-gray-400">
                              {entry.teacher}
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
