import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Bell,
  Calendar,
  RefreshCw,
  Mail,
  UserCheck,
} from "lucide-react";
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
import { MOCK_EVENTS } from "../../data/mockData";
import toast from "react-hot-toast";

// ─── Admin Teachers ───────────────────────────────────────────────────────────
export const AdminTeachers = () => {
  const [teachers, setTeachers] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);

  const EMPTY_FORM = {
    name: "",
    role: "",
    department: "",
    qualification: "",
    email: "",
    phone: "",
  };
  const [form, setForm] = useState(EMPTY_FORM);

  // ── Load ────────────────────────────────────────────────────────────────────
  const loadTeachers = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await teacherService.getAll();
      setTeachers(data);
    } catch (err) {
      console.error("Load teachers error:", err);
      toast.error("Failed to load teachers.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadTeachers();
  }, [loadTeachers]);

  const { query, setQuery, filtered } = useSearch(teachers, [
    "name",
    "role",
    "department",
    "email",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  // ── Submit ──────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    if (!editing && !form.email.trim()) {
      toast.error("Email address is required so the teacher can log in.");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        // Update existing record only
        const updated = await teacherService.update(editing.id, form);
        setTeachers((prev) =>
          prev.map((t) =>
            t.id === editing.id
              ? {
                  ...t,
                  ...updated,
                  name: updated.full_name || form.name,
                  role: updated.role_title || form.role,
                }
              : t,
          ),
        );
        toast.success("Teacher updated successfully.");
        setShowForm(false);
        setEditing(null);
        setForm(EMPTY_FORM);
      } else {
        // Create new auth account + teacher record via Edge Function
        const created = await teacherService.create(form);
        setTeachers((prev) => [
          {
            ...created,
            name: created.full_name || form.name,
            role: created.role_title || form.role,
          },
          ...prev,
        ]);
        // Show success banner
        setSuccessInfo({ name: form.name, email: form.email });
        setShowForm(false);
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      console.error("Save teacher error:", err);
      toast.error(err.message || "Operation failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ──────────────────────────────────────────────────────────────────
  const handleDelete = async () => {
    setDeleting(true);
    try {
      await teacherService.delete(delTarget.id);
      setTeachers((prev) => prev.filter((t) => t.id !== delTarget.id));
      toast.success("Teacher removed.");
    } catch (err) {
      toast.error(err.message || "Failed to delete teacher.");
    } finally {
      setDeleting(false);
      setDelTarget(null);
    }
  };

  // ── Columns ─────────────────────────────────────────────────────────────────
  const columns = [
    {
      key: "name",
      label: "Teacher",
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <Avatar src={row.image} name={v} size="sm" />
          <div>
            <p className="font-sans text-sm font-semibold text-navy-900">{v}</p>
            <p className="font-sans text-xs text-gray-400">
              {row.email || row.employee_id}
            </p>
          </div>
        </div>
      ),
    },
    { key: "role", label: "Role / Position" },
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
                name: row.name || row.full_name || "",
                role: row.role || row.role_title || "",
                department: row.department || "",
                qualification: row.qualification || "",
                email: row.email || "",
                phone: row.phone || "",
              });
              setShowForm(true);
            }}
            className="p-1.5 text-gray-400 hover:text-gold-600 transition-colors"
          >
            <Edit size={15} />
          </button>
          <button
            onClick={() => setDelTarget(row)}
            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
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
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Teacher Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {loadingData ? "Loading…" : `${teachers.length} staff members`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadTeachers}
              title="Refresh"
              className="p-2 border border-gray-300 rounded-sm text-gray-500 hover:text-navy-700 hover:border-navy-700 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loadingData ? "animate-spin" : ""}
              />
            </button>
            <Button
              icon={<Plus size={16} />}
              onClick={() => {
                setEditing(null);
                setForm(EMPTY_FORM);
                setShowForm(true);
              }}
            >
              Add Teacher
            </Button>
          </div>
        </div>

        {/* Success banner shown after a new teacher is created */}
        {successInfo && (
          <div className="bg-green-50 border border-green-200 rounded-sm p-4 flex items-start gap-3">
            <UserCheck
              size={20}
              className="text-green-600 flex-shrink-0 mt-0.5"
            />
            <div className="flex-1">
              <p className="font-sans text-sm font-semibold text-green-800">
                Teacher account created successfully!
              </p>
              <p className="font-sans text-xs text-green-700 mt-1">
                <strong>{successInfo.name}</strong> has been added to the
                system. A password-setup email has been sent to{" "}
                <strong>{successInfo.email}</strong>. They should check their
                inbox (and spam folder) to set their password and log in.
              </p>
            </div>
            <button
              onClick={() => setSuccessInfo(null)}
              className="text-green-400 hover:text-green-600 text-xl leading-none flex-shrink-0"
            >
              ×
            </button>
          </div>
        )}

        {/* Table */}
        <div className="dashboard-card">
          <div className="relative max-w-sm mb-5">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search teachers…"
              className="input-field pl-9 py-2 text-sm"
            />
          </div>
          {loadingData ? (
            <div className="text-center py-12 text-gray-400 font-sans text-sm">
              Loading teachers…
            </div>
          ) : (
            <>
              <Table
                columns={columns}
                data={currentItems}
                emptyMessage="No teachers found. Add your first teacher above."
              />
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={goToPage}
              />
            </>
          )}
        </div>
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditing(null);
          setForm(EMPTY_FORM);
        }}
        title={editing ? "Edit Teacher" : "Add New Teacher"}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6">
          {/* Info banner — only for new teachers */}
          {!editing && (
            <div className="bg-blue-50 border border-blue-200 rounded-sm p-3 mb-5 flex items-start gap-2">
              <Mail size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="font-sans text-xs text-blue-700">
                A login account will be created for this teacher automatically.
                They will receive a <strong>password-setup email</strong> so
                they can log in to their dashboard right away.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            <Input
              label="Full Name"
              name="name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
              placeholder="e.g. Mrs. Grace Osei"
              className="md:col-span-2"
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((p) => ({ ...p, email: e.target.value }))
              }
              required={!editing}
              placeholder="teacher@honeypotacademy.edu.gh"
              hint={!editing ? "This will be their login email" : undefined}
              className="md:col-span-2"
            />
            <Input
              label="Role / Position"
              name="role"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              required
              placeholder="e.g. Class Teacher, Head of Department"
            />
            <Input
              label="Department"
              name="department"
              value={form.department}
              onChange={(e) =>
                setForm((p) => ({ ...p, department: e.target.value }))
              }
              placeholder="e.g. Mathematics, JHS"
            />
            <Input
              label="Qualification"
              name="qualification"
              value={form.qualification}
              onChange={(e) =>
                setForm((p) => ({ ...p, qualification: e.target.value }))
              }
              placeholder="e.g. B.Ed Mathematics"
              className="md:col-span-2"
            />
            <Input
              label="Phone (optional)"
              name="phone"
              type="tel"
              value={form.phone}
              onChange={(e) =>
                setForm((p) => ({ ...p, phone: e.target.value }))
              }
              placeholder="+233 XX XXX XXXX"
            />
          </div>

          <div className="flex gap-3 justify-end mt-4">
            <Button
              variant="ghost"
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Update Teacher" : "Add Teacher & Send Login Email"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm */}
      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Teacher"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Remove ${delTarget?.name} from the system? Their login account will also be removed.`}
      />
    </DashboardLayout>
  );
};

// ─── Admin Announcements ──────────────────────────────────────────────────────
export const AdminAnnouncements = () => {
  const [notices, setNotices] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delTarget, setDelTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    content: "",
    audience: "all",
    priority: "medium",
  });

  const loadAnnouncements = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await announcementsService.getAll();
      setNotices(data);
    } catch {
      toast.error("Failed to load announcements.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error("Title and content are required.");
      return;
    }
    setSaving(true);
    try {
      const created = await announcementsService.create({
        ...form,
        audience: [form.audience],
        created_at: new Date().toISOString(),
      });
      setNotices((prev) => [
        created || {
          id: Date.now(),
          ...form,
          created_at: new Date().toISOString().split("T")[0],
        },
        ...prev,
      ]);
      toast.success("Announcement posted.");
      setShowForm(false);
      setForm({ title: "", content: "", audience: "all", priority: "medium" });
    } catch (err) {
      toast.error(err.message || "Failed to post announcement.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await announcementsService.delete(delTarget.id);
      setNotices((prev) => prev.filter((n) => n.id !== delTarget.id));
      toast.success("Announcement deleted.");
    } catch {
      toast.error("Failed to delete announcement.");
    } finally {
      setDelTarget(null);
    }
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Announcements">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">Announcements</h2>
            <p className="font-sans text-sm text-gray-500">
              {loadingData ? "Loading…" : `${notices.length} announcements`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadAnnouncements}
              title="Refresh"
              className="p-2 border border-gray-300 rounded-sm text-gray-500 hover:text-navy-700 hover:border-navy-700 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loadingData ? "animate-spin" : ""}
              />
            </button>
            <Button icon={<Bell size={16} />} onClick={() => setShowForm(true)}>
              Post Announcement
            </Button>
          </div>
        </div>

        {loadingData ? (
          <div className="text-center py-12 text-gray-400 font-sans text-sm">
            Loading announcements…
          </div>
        ) : notices.length === 0 ? (
          <div className="dashboard-card text-center py-16">
            <Bell size={36} className="text-gray-200 mx-auto mb-3" />
            <p className="font-sans text-sm text-gray-400">
              No announcements yet. Post your first one above.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {notices.map((notice) => (
              <div
                key={notice.id}
                className={`dashboard-card border-l-4 ${
                  notice.priority === "high"
                    ? "border-l-red-500"
                    : notice.priority === "medium"
                      ? "border-l-gold-500"
                      : "border-l-gray-300"
                }`}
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
        )}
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
          <div className="flex gap-3 justify-end mt-4">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Post Announcement
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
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
  const [events, setEvents] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const EMPTY_FORM = {
    title: "",
    date: "",
    time: "",
    location: "",
    category: "academic",
    description: "",
    image: "",
  };
  const [form, setForm] = useState(EMPTY_FORM);

  const loadEvents = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await eventsService.getAll();
      setEvents(data.length > 0 ? data : MOCK_EVENTS);
    } catch {
      setEvents(MOCK_EVENTS);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date) {
      toast.error("Title and date are required.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const updated = await eventsService.update(editing.id, form);
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === editing.id ? updated || { ...editing, ...form } : ev,
          ),
        );
        toast.success("Event updated.");
      } else {
        const created = await eventsService.create(form);
        setEvents((prev) => [...prev, created || { id: Date.now(), ...form }]);
        toast.success("Event created.");
      }
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    } catch (err) {
      toast.error(err.message || "Failed to save event.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (event) => {
    try {
      await eventsService.delete(event.id);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      toast.success("Event removed.");
    } catch {
      toast.error("Failed to delete event.");
    }
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Events">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Events Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {loadingData ? "Loading…" : `${events.length} events`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadEvents}
              title="Refresh"
              className="p-2 border border-gray-300 rounded-sm text-gray-500 hover:text-navy-700 hover:border-navy-700 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loadingData ? "animate-spin" : ""}
              />
            </button>
            <Button
              icon={<Calendar size={16} />}
              onClick={() => {
                setEditing(null);
                setForm(EMPTY_FORM);
                setShowForm(true);
              }}
            >
              Add Event
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.map((event) => (
            <div
              key={event.id}
              className="dashboard-card hover:shadow-md transition-shadow"
            >
              {event.image && (
                <img
                  src={event.image}
                  alt={event.title}
                  className="w-full h-32 object-cover rounded-sm mb-3"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              )}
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
                      setForm({ ...EMPTY_FORM, ...event });
                      setShowForm(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-gold-600"
                  >
                    <Edit size={14} />
                  </button>
                  <button
                    onClick={() => setDelTarget(event)}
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
            placeholder="https://…"
          />
          <Textarea
            label="Description"
            name="description"
            value={form.description}
            onChange={handleChange}
            rows={3}
            required
          />
          <div className="flex gap-3 justify-end mt-4">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Update Event" : "Add Event"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={() => {
          handleDelete(delTarget);
          setDelTarget(null);
        }}
        title="Remove Event"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Remove "${delTarget?.title}"?`}
      />
    </DashboardLayout>
  );
};

// ─── Admin Timetable ──────────────────────────────────────────────────────────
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
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="input-field mb-0 w-40 text-sm py-2"
          >
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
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
                      <p className="font-sans text-xs font-semibold text-navy-800">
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
                            <p className="font-sans text-xs font-semibold text-navy-900">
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
