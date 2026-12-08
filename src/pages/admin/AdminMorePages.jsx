import React, { useState, useEffect, useCallback, useRef } from "react";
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
  Upload,
  Image,
  Users,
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
  timetableService,
  classService,
  subjectsService,
  studentService,
  galleryService,
} from "../../services/supabaseService";
import { supabase } from "../../lib/supabase";
import { useSearch, usePagination } from "../../hooks";
import { useAuth } from "../../context/AuthContext";
import { formatDate } from "../../utils/helpers";
import toast from "react-hot-toast";

// ─── Image Upload Field ───────────────────────────────────────────────────────
const ImageUploadField = ({ label, value, onChange, bucket = "events" }) => {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await galleryService.uploadFile(file, bucket);
      onChange(url);
      toast.success("Image uploaded.");
    } catch (err) {
      toast.error(err.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="mb-4">
      <label className="label-field">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste URL or upload from laptop →"
          className="input-field flex-1"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="flex items-center gap-2 px-4 py-2 border border-navy-300 text-navy-700 text-xs font-sans rounded-sm hover:bg-navy-50 transition-colors disabled:opacity-50 flex-shrink-0"
        >
          <Upload size={14} /> {uploading ? "Uploading…" : "Upload"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      </div>
      {value && (
        <img
          src={value}
          alt="Preview"
          className="mt-2 h-24 w-full object-cover rounded-sm border border-gray-200"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      )}
    </div>
  );
};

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
  const channelRef = useRef(null);

  const EMPTY_FORM = {
    name: "",
    role: "",
    department: "",
    qualification: "",
    email: "",
    phone: "",
  };
  const [form, setForm] = useState(EMPTY_FORM);

  const loadTeachers = useCallback(async () => {
    setLoadingData(true);
    try {
      setTeachers(await teacherService.getAll());
    } catch (err) {
      console.error(err);
      toast.error("Failed to load teachers.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadTeachers();
    // CORRECT pattern — teacherService.subscribe() already uses .on().subscribe()
    channelRef.current = teacherService.subscribe(() => loadTeachers());
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    if (!editing && !form.email.trim()) {
      toast.error("Email is required.");
      return;
    }
    if (!editing && !form.role.trim()) {
      toast.error("Role / Position is required.");
      return;
    }

    setSaving(true);
    try {
      if (editing) {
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
        const created = await teacherService.create(form);
        setTeachers((prev) => [
          {
            ...created,
            name: created.full_name || form.name,
            role: created.role_title || form.role,
          },
          ...prev,
        ]);
        setSuccessInfo({
          name: form.name,
          email: form.email,
          setupLink: created.setup_link,
          emailSent: created.email_sent,
        });
        setShowForm(false);
        setForm(EMPTY_FORM);
      }
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Operation failed.");
    } finally {
      setSaving(false);
    }
  };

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

  const columns = [
    {
      key: "name",
      label: "Teacher",
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <Avatar src={row.avatar_url || undefined} name={v} size="sm" />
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

        {successInfo && (
          <div className="bg-green-50 border border-green-200 rounded-sm p-4 flex items-start gap-3">
            <UserCheck
              size={20}
              className="text-green-600 flex-shrink-0 mt-0.5"
            />
            <div className="flex-1">
              <p className="font-sans text-sm font-semibold text-green-800">
                Teacher account created!
              </p>
              <p className="font-sans text-xs text-green-700 mt-1">
                <strong>{successInfo.name}</strong> has been added.{" "}
                {successInfo.emailSent ? (
                  <>
                    A password-setup email was sent to{" "}
                    <strong>{successInfo.email}</strong>.
                  </>
                ) : (
                  <>
                    Please send <strong>{successInfo.email}</strong> this link.
                    They must register with that exact email address, and will
                    then be signed in as a teacher (valid for 7 days):
                  </>
                )}
              </p>
              {!successInfo.emailSent && successInfo.setupLink && (
                <input
                  readOnly
                  value={successInfo.setupLink}
                  onFocus={(e) => e.target.select()}
                  className="mt-2 w-full font-mono text-xs border border-green-300 rounded-sm px-2 py-1 bg-white"
                />
              )}
            </div>
            <button
              onClick={() => setSuccessInfo(null)}
              className="text-green-400 hover:text-green-600 text-xl leading-none flex-shrink-0"
            >
              ×
            </button>
          </div>
        )}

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
                emptyMessage="No teachers found."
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
          {!editing && (
            <div className="bg-blue-50 border border-blue-200 rounded-sm p-3 mb-5 flex items-start gap-2">
              <Mail size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="font-sans text-xs text-blue-700">
                A login account will be created automatically. The teacher will
                receive a <strong>password-setup email</strong>.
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
              placeholder="teacher@school.edu.gh"
              hint={!editing ? "This will be their login email" : undefined}
              className="md:col-span-2"
            />
            <Input
              label="Role / Position"
              name="role"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              required
              placeholder="e.g. Class Teacher"
            />
            <Input
              label="Department"
              name="department"
              value={form.department}
              onChange={(e) =>
                setForm((p) => ({ ...p, department: e.target.value }))
              }
              placeholder="e.g. Mathematics"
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
  const channelRef = useRef(null);

  const loadAnnouncements = useCallback(async () => {
    setLoadingData(true);
    try {
      setNotices(await announcementsService.getAll());
    } catch {
      toast.error("Failed to load announcements.");
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadAnnouncements();
    channelRef.current = announcementsService.subscribe(() =>
      loadAnnouncements(),
    );
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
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
      await announcementsService.create({
        ...form,
        audience: [form.audience],
        is_active: true,
      });
      toast.success("Announcement posted.");
      setShowForm(false);
      setForm({ title: "", content: "", audience: "all", priority: "medium" });
      loadAnnouncements();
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
      toast.error("Failed to delete.");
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
              No announcements yet.
            </p>
          </div>
        ) : (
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

  const EMPTY = {
    title: "",
    date: "",
    time: "",
    location: "",
    category: "academic",
    description: "",
    image: "",
  };
  const [form, setForm] = useState(EMPTY);

  const loadEvents = useCallback(async () => {
    setLoadingData(true);
    try {
      setEvents((await eventsService.getAll()) || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load events.");
      setEvents([]);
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
      setForm(EMPTY);
    } catch (err) {
      toast.error(err.message || "Failed to save event.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await eventsService.delete(delTarget.id);
      setEvents((prev) => prev.filter((e) => e.id !== delTarget.id));
      toast.success("Event removed.");
    } catch {
      toast.error("Failed to delete event.");
    } finally {
      setDelTarget(null);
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
                setForm(EMPTY);
                setShowForm(true);
              }}
            >
              Add Event
            </Button>
          </div>
        </div>

        {loadingData ? (
          <div className="text-center py-12 text-gray-400 font-sans text-sm">
            Loading events…
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.length === 0 && (
              <div className="col-span-3 text-center py-12 text-gray-400 font-sans text-sm">
                No events yet.
              </div>
            )}
            {events.map((event) => (
              <div
                key={event.id}
                className="dashboard-card hover:shadow-md transition-shadow"
              >
                {event.image ? (
                  <img
                    src={event.image}
                    alt={event.title}
                    className="w-full h-32 object-cover rounded-sm mb-3"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-full h-32 bg-gray-100 rounded-sm mb-3 flex items-center justify-center">
                    <Image size={24} className="text-gray-300" />
                  </div>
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
                        setForm({ ...EMPTY, ...event });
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
        )}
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
          {/* Image field supports both URL and local upload */}
          <ImageUploadField
            label="Event Image"
            value={form.image}
            onChange={(url) => setForm((p) => ({ ...p, image: url }))}
            bucket="events"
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
        onConfirm={handleDelete}
        title="Remove Event"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Remove "${delTarget?.title}"?`}
      />
    </DashboardLayout>
  );
};

// ─── Admin Timetable ──────────────────────────────────────────────────────────
export const AdminTimetable = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [timetableEntries, setTimetableEntries] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    day: "",
    period: "",
    subject_id: "",
    teacher_id: "",
    start_time: "",
    end_time: "",
  });

  const days = DAYS_OF_WEEK || [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
  ];
  const periods = PERIODS || [];

  const loadClasses = useCallback(async () => {
    try {
      const data = await classService.getAll();
      setClasses(data);
      if (data.length > 0) setSelectedClass(data[0].id);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load classes");
    }
  }, []);

  const loadTimetable = useCallback(async () => {
    if (!selectedClass) return;
    setLoading(true);
    try {
      setTimetableEntries(
        (await timetableService.getByClass(selectedClass)) || [],
      );
    } catch (err) {
      console.error(err);
      toast.error("Failed to load timetable");
      setTimetableEntries([]);
    } finally {
      setLoading(false);
    }
  }, [selectedClass]);

  useEffect(() => {
    loadClasses();
    Promise.all([subjectsService.getAll(), teacherService.getAll()])
      .then(([subs, tchers]) => {
        setSubjects(subs || []);
        setTeachers(tchers || []);
      })
      .catch(console.error);
  }, [loadClasses]);

  useEffect(() => {
    loadTimetable();
  }, [loadTimetable]);

  const handleSaveEntry = async () => {
    if (!editForm.day || !editForm.period || !editForm.subject_id) {
      toast.error("Day, period, and subject are required.");
      return;
    }
    setSaving(true);
    try {
      if (editingEntry?.id && !editingEntry.isNew)
        await timetableService.delete(editingEntry.id);
      const newEntries = await timetableService.upsert([
        {
          ...editForm,
          class_id: selectedClass,
          period: Number(editForm.period),
          academic_year: "2024/2025",
        },
      ]);
      setTimetableEntries((prev) => [
        ...prev.filter(
          (e) =>
            !(e.day === editForm.day && e.period === Number(editForm.period)),
        ),
        ...(newEntries || []),
      ]);
      toast.success("Timetable updated");
      setEditingEntry(null);
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to save entry");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await timetableService.delete(id);
      setTimetableEntries((prev) => prev.filter((e) => e.id !== id));
      toast.success("Entry removed");
    } catch {
      toast.error("Failed to delete entry");
    }
  };

  const getEntry = (day, period) =>
    timetableEntries.find((t) => t.day === day && t.period === period);

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Timetable">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Class Timetable
            </h2>
            <p className="font-sans text-xs text-gray-400 mt-1">
              Click any cell to add/edit. Hover over filled cells to edit or
              remove.
            </p>
          </div>
          <select
            value={selectedClass || ""}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="input-field mb-0 w-40 text-sm py-2"
            disabled={loading}
          >
            <option value="">Select a class</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="dashboard-card text-center py-8 text-gray-400">
            Loading timetable…
          </div>
        ) : (
          <div className="dashboard-card overflow-x-auto">
            <table className="w-full border-collapse min-w-[700px]">
              <thead>
                <tr>
                  <th className="table-header text-left w-28">Period</th>
                  {days.map((day) => (
                    <th key={day} className="table-header text-left">
                      {day}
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
                    {days.map((day) => {
                      const entry = getEntry(day, period.id);
                      return (
                        <td
                          key={`${day}-${period.id}`}
                          className="table-cell relative group"
                        >
                          {period.isBreak ? (
                            <span className="font-sans text-xs text-gray-400 italic">
                              {period.label}
                            </span>
                          ) : entry ? (
                            <div className="bg-navy-50 border border-navy-200 px-2 py-1.5 rounded-sm">
                              <p className="font-sans text-xs font-semibold text-navy-900">
                                {entry.subjects?.name ||
                                  entry.subject_name ||
                                  "Subject"}
                              </p>
                              <p className="font-sans text-xs text-gray-400">
                                {entry.teachers?.profiles?.full_name ||
                                  entry.teacher_name ||
                                  "—"}
                              </p>
                              <div className="absolute right-0 top-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
                                <button
                                  onClick={() => {
                                    setEditingEntry(entry);
                                    setEditForm({
                                      day,
                                      period: period.id,
                                      subject_id: entry.subject_id,
                                      teacher_id: entry.teacher_id || "",
                                      start_time:
                                        entry.start_time || period.start || "",
                                      end_time:
                                        entry.end_time || period.end || "",
                                    });
                                  }}
                                  className="p-1 bg-gold-600 text-white rounded-sm text-xs hover:bg-gold-700"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteEntry(entry.id)}
                                  className="p-1 bg-red-500 text-white rounded-sm text-xs hover:bg-red-600"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setEditingEntry({ isNew: true });
                                setEditForm({
                                  day,
                                  period: period.id,
                                  subject_id: "",
                                  teacher_id: "",
                                  start_time: period.start || "",
                                  end_time: period.end || "",
                                });
                              }}
                              className="w-full text-center font-sans text-xs text-gray-300 hover:text-gold-600 hover:bg-gold-50 py-3 rounded-sm transition-colors"
                            >
                              + Add
                            </button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={!!editingEntry}
        onClose={() => setEditingEntry(null)}
        title="Edit Timetable Entry"
        size="sm"
      >
        <div className="p-6 space-y-4">
          <div>
            <label className="label-field">Day</label>
            <select
              value={editForm.day}
              onChange={(e) =>
                setEditForm({ ...editForm, day: e.target.value })
              }
              className="input-field"
            >
              <option value="">Select day</option>
              {days.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Period</label>
            <select
              value={editForm.period}
              onChange={(e) =>
                setEditForm({ ...editForm, period: Number(e.target.value) })
              }
              className="input-field"
            >
              <option value="">Select period</option>
              {periods
                .filter((p) => !p.isBreak)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} ({p.start}–{p.end})
                  </option>
                ))}
            </select>
          </div>
          {/* Allow custom time override */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-field">Start Time (optional)</label>
              <input
                type="time"
                value={editForm.start_time}
                onChange={(e) =>
                  setEditForm({ ...editForm, start_time: e.target.value })
                }
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">End Time (optional)</label>
              <input
                type="time"
                value={editForm.end_time}
                onChange={(e) =>
                  setEditForm({ ...editForm, end_time: e.target.value })
                }
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Subject</label>
            <select
              value={editForm.subject_id}
              onChange={(e) =>
                setEditForm({ ...editForm, subject_id: e.target.value })
              }
              className="input-field"
            >
              <option value="">Select subject</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-field">Teacher (optional)</label>
            <select
              value={editForm.teacher_id}
              onChange={(e) =>
                setEditForm({ ...editForm, teacher_id: e.target.value })
              }
              className="input-field"
            >
              <option value="">Select teacher</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name || t.full_name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-3 justify-end">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setEditingEntry(null)}
            >
              Cancel
            </Button>
            <Button onClick={handleSaveEntry} loading={saving}>
              Save Entry
            </Button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

// ─── Teacher's Student Manager (teacher adds students to their own class) ──────
export const TeacherStudents = () => {
  const { user } = useAuth();
  const [myClass, setMyClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [, setClasses] = useState([]);
  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    parent_name: "",
    parent_email: "",
    parent_phone: "",
    address: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const init = async () => {
      if (!user) return;
      try {
        const cls = await teacherService.getMyClass(user.id);
        setMyClass(cls);
        if (cls) {
          const studs = await studentService.getByClass(cls.id);
          setStudents(studs);
          setClasses([cls]);
        }
      } catch (err) {
        console.error(err);
        toast.error("Failed to load your class.");
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [user]);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    if (!myClass) {
      toast.error("No class assigned to you yet.");
      return;
    }
    setSaving(true);
    try {
      const saved = await studentService.create({
        ...form,
        class_id: myClass.id,
      });
      setStudents((prev) => [
        { ...saved, name: form.full_name, full_name: form.full_name },
        ...prev,
      ]);
      toast.success("Student added to your class.");
      setShowForm(false);
      setForm({
        full_name: "",
        date_of_birth: "",
        gender: "",
        parent_name: "",
        parent_email: "",
        parent_phone: "",
        address: "",
      });
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to add student.");
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <DashboardLayout navItems={[]} role="teacher" title="My Students">
        <div className="text-center py-16 text-gray-400 font-sans text-sm">
          Loading your class…
        </div>
      </DashboardLayout>
    );

  if (!myClass)
    return (
      <DashboardLayout navItems={[]} role="teacher" title="My Students">
        <div className="dashboard-card text-center py-16">
          <Users size={40} className="text-gray-200 mx-auto mb-3" />
          <p className="font-sans text-sm text-gray-500 font-semibold">
            No class assigned yet
          </p>
          <p className="font-sans text-xs text-gray-400 mt-2">
            Ask the admin to assign a class to your teacher profile.
          </p>
        </div>
      </DashboardLayout>
    );

  return (
    <DashboardLayout navItems={[]} role="teacher" title="My Students">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              My Class — {myClass.name}
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {students.length} students enrolled
            </p>
          </div>
          <Button icon={<Plus size={16} />} onClick={() => setShowForm(true)}>
            Add Student
          </Button>
        </div>

        <div className="dashboard-card">
          {students.length === 0 ? (
            <div className="text-center py-12 text-gray-400 font-sans text-sm">
              No students in your class yet.
            </div>
          ) : (
            <div className="space-y-2">
              {students.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center gap-3 p-3 border border-gray-200 rounded-sm"
                >
                  <div className="w-8 h-8 bg-navy-900 rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="font-serif text-sm text-gold-400 font-bold">
                      {(s.full_name || s.name || "?")[0]}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-sans text-sm font-semibold text-navy-900">
                      {s.full_name || s.name}
                    </p>
                    <p className="font-sans text-xs text-gray-400">
                      {s.student_id} · {s.gender || "—"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title="Add Student to My Class"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <div className="bg-blue-50 border border-blue-200 rounded-sm p-3 mb-4">
            <p className="font-sans text-xs text-blue-700">
              Student will be added to <strong>{myClass.name}</strong>. Parent
              account link will be established when the parent signs up using
              the email provided.
            </p>
          </div>
          <Input
            label="Full Name"
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            required
            placeholder="Student's full name"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Date of Birth"
              name="date_of_birth"
              type="date"
              value={form.date_of_birth}
              onChange={handleChange}
            />
            <Select
              label="Gender"
              name="gender"
              value={form.gender}
              onChange={handleChange}
              required
              options={[
                { value: "male", label: "Male" },
                { value: "female", label: "Female" },
              ]}
            />
          </div>
          <Input
            label="Address (optional)"
            name="address"
            value={form.address}
            onChange={handleChange}
            placeholder="Home address"
          />
          <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-3 mt-2">
            Parent / Guardian
          </p>
          <Input
            label="Parent Name"
            name="parent_name"
            value={form.parent_name}
            onChange={handleChange}
            placeholder="Parent's full name"
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Parent Email"
              name="parent_email"
              type="email"
              value={form.parent_email}
              onChange={handleChange}
              placeholder="parent@email.com"
              hint="Parent must sign up with this exact email"
            />
            <Input
              label="Parent Phone"
              name="parent_phone"
              type="tel"
              value={form.parent_phone}
              onChange={handleChange}
              placeholder="+233 XX XXX XXXX"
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
              Add Student
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};
