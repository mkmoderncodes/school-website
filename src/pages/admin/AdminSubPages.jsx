import React, { useState, useEffect, useRef } from "react";
import {
  Plus,
  Search,
  Eye,
  Check,
  X,
  Edit,
  Trash2,
  Upload,
  Image,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Table from "../../components/tables/Table";
import Modal, { ConfirmModal } from "../../components/modals/Modal";
import { Input, Select, Textarea } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { Badge } from "../../components/common";
import Pagination from "../../components/ui/Pagination";
import {
  ADMIN_NAV,
  GALLERY_CATEGORIES,
  BLOG_CATEGORIES,
} from "../../constants";
import {
  admissionsService,
  feesService,
  blogService,
  galleryService,
  studentService,
} from "../../services/supabaseService";
import { supabase } from "../../lib/supabase";
import { useSearch, usePagination } from "../../hooks";
import {
  formatDate,
  formatCurrency,
  getAdmissionStatusColor,
  getPaymentStatusColor,
  slugify,
} from "../../utils/helpers";
import toast from "react-hot-toast";

// ─── Image Upload Helper Component ───────────────────────────────────────────
const ImageUploadField = ({
  label,
  value,
  onChange,
  bucket = "gallery",
  hint,
}) => {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await galleryService.uploadFile(file, bucket);
      onChange(url);
      toast.success("Image uploaded successfully.");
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
          <Upload size={14} />
          {uploading ? "Uploading…" : "Upload"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />
      </div>
      {hint && <p className="font-sans text-xs text-gray-400 mt-1">{hint}</p>}
      {value && (
        <img
          src={value}
          alt="Preview"
          className="mt-2 h-28 w-full object-cover rounded-sm border border-gray-200"
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
      )}
    </div>
  );
};

// ─── Admin Admissions ─────────────────────────────────────────────────────────
export const AdminAdmissions = () => {
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const channelRef = useRef(null);

  const { query, setQuery, filtered } = useSearch(applications, [
    "applicant_name",
    "programme",
    "parent_name",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  const loadApplications = async () => {
    try {
      const data = await admissionsService.getAll();
      setApplications(data);
    } catch (err) {
      console.error(err);
      toast.error("Unable to load admissions.");
    }
  };

  useEffect(() => {
    loadApplications();
    // CORRECT pattern: .on().subscribe() — already correct inside admissionsService.subscribe()
    channelRef.current = admissionsService.subscribe(() => loadApplications());
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const updateStatus = async (id, status) => {
    setStatusLoading(true);
    try {
      await admissionsService.updateStatus(id, status);
      setApplications((p) =>
        p.map((a) => (a.id === id ? { ...a, status } : a)),
      );
      setShowDetail(false);
      toast.success(`Application ${status}.`);
    } catch (err) {
      toast.error(err.message || "Update failed.");
    } finally {
      setStatusLoading(false);
    }
  };

  const columns = [
    {
      key: "applicant_name",
      label: "Applicant",
      sortable: true,
      render: (v, row) => (
        <div>
          <p className="font-sans text-sm font-semibold text-navy-900">{v}</p>
          <p className="font-sans text-xs text-gray-400">{row.programme}</p>
        </div>
      ),
    },
    { key: "parent_name", label: "Parent / Guardian" },
    { key: "parent_email", label: "Email" },
    { key: "created_at", label: "Applied", render: (v) => formatDate(v) },
    {
      key: "status",
      label: "Status",
      render: (v) => <Badge className={getAdmissionStatusColor(v)}>{v}</Badge>,
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="flex gap-2">
          <button
            onClick={() => {
              setSelected(row);
              setShowDetail(true);
            }}
            className="p-1.5 text-gray-400 hover:text-navy-700"
          >
            <Eye size={15} />
          </button>
          {row.status === "pending" && (
            <>
              <button
                onClick={() => updateStatus(row.id, "approved")}
                className="p-1.5 text-gray-400 hover:text-green-600"
              >
                <Check size={15} />
              </button>
              <button
                onClick={() => updateStatus(row.id, "rejected")}
                className="p-1.5 text-gray-400 hover:text-red-500"
              >
                <X size={15} />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Admissions">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Admissions Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {applications.filter((a) => a.status === "pending").length}{" "}
              pending applications
            </p>
          </div>
          <div className="flex gap-2">
            {["all", "pending", "approved", "rejected"].map((s) => (
              <span
                key={s}
                className="font-sans text-xs px-3 py-1 rounded-full bg-gray-100 text-gray-600 capitalize"
              >
                {s}:{" "}
                {s === "all"
                  ? applications.length
                  : applications.filter((a) => a.status === s).length}
              </span>
            ))}
          </div>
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
              placeholder="Search applications..."
              className="input-field pl-9 py-2 text-sm"
            />
          </div>
          <Table
            columns={columns}
            data={currentItems}
            emptyMessage="No applications found."
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </div>
      </div>

      <Modal
        isOpen={showDetail}
        onClose={() => setShowDetail(false)}
        title="Application Details"
        size="lg"
      >
        {selected && (
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                ["Applicant", selected.applicant_name],
                ["Programme", selected.programme],
                ["Parent", selected.parent_name],
                ["Email", selected.parent_email],
                ["Phone", selected.parent_phone],
                ["Applied", formatDate(selected.created_at)],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="font-sans text-xs text-gray-400 uppercase tracking-wide">
                    {k}
                  </p>
                  <p className="font-sans text-sm text-navy-900 mt-0.5">{v}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-3 pt-4 border-t">
              {selected.status === "pending" && (
                <>
                  <Button
                    onClick={() => updateStatus(selected.id, "approved")}
                    loading={statusLoading}
                    size="sm"
                  >
                    Approve
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => updateStatus(selected.id, "rejected")}
                    loading={statusLoading}
                    size="sm"
                  >
                    Reject
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => updateStatus(selected.id, "waitlisted")}
                    loading={statusLoading}
                    size="sm"
                  >
                    Waitlist
                  </Button>
                </>
              )}
              <Badge className={getAdmissionStatusColor(selected.status)}>
                {selected.status}
              </Badge>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

// ─── Admin Fees ───────────────────────────────────────────────────────────────
export const AdminFees = () => {
  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const channelRef = useRef(null);

  const EMPTY_FORM = {
    student_id: "",
    fee_type: "",
    amount: "",
    term: "Term 1",
    academic_year: "2024/2025",
    due_date: "",
    description: "",
  };
  const [form, setForm] = useState(EMPTY_FORM);

  const { query, setQuery, filtered } = useSearch(fees, [
    "student_name",
    "class_name",
    "fee_type",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  const loadFees = async () => {
    try {
      setFees(await feesService.getAll());
    } catch (err) {
      console.error(err);
      toast.error("Unable to load fee records.");
    }
  };

  useEffect(() => {
    loadFees();
    studentService.getAll().then(setStudents).catch(console.error);
    // CORRECT pattern inside feesService.subscribe()
    channelRef.current = feesService.subscribe(null, () => loadFees());
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.student_id) {
      toast.error("Please select a student.");
      return;
    }
    if (!form.fee_type) {
      toast.error("Please select a fee type.");
      return;
    }
    if (!form.amount || Number(form.amount) <= 0) {
      toast.error("Please enter a valid amount.");
      return;
    }
    setLoading(true);
    try {
      const student = students.find((s) => s.id === form.student_id);
      await feesService.create({
        ...form,
        class_id: student?.class_id || null,
        amount: Number(form.amount),
        amount_paid: 0,
        status: "unpaid",
        description: form.description || form.fee_type,
      });
      await loadFees();
      toast.success("Fee record created.");
      setShowForm(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Failed to create fee record.");
    } finally {
      setLoading(false);
    }
  };

  const markPaid = async (id) => {
    try {
      const fee = fees.find((f) => f.id === id);
      await feesService.update(id, {
        status: "paid",
        amount_paid: fee?.amount || 0,
      });
      setFees((p) =>
        p.map((f) =>
          f.id === id ? { ...f, status: "paid", amount_paid: f.amount } : f,
        ),
      );
      toast.success("Marked as paid.");
    } catch (err) {
      toast.error(err.message || "Update failed.");
    }
  };

  const columns = [
    {
      key: "student_name",
      label: "Student",
      render: (v, row) => (
        <div>
          <p className="font-sans text-sm font-semibold text-navy-900">
            {v || "Unknown"}
          </p>
          <p className="font-sans text-xs text-gray-400">{row.class_name}</p>
        </div>
      ),
    },
    { key: "fee_type", label: "Fee Type" },
    { key: "term", label: "Term" },
    { key: "amount", label: "Amount", render: (v) => formatCurrency(v) },
    {
      key: "due_date",
      label: "Due Date",
      render: (v) => (v ? formatDate(v) : "—"),
    },
    {
      key: "status",
      label: "Status",
      render: (v) => <Badge className={getPaymentStatusColor(v)}>{v}</Badge>,
    },
    {
      key: "actions",
      label: "",
      render: (_, row) =>
        row.status !== "paid" && (
          <button
            onClick={() => markPaid(row.id)}
            className="font-sans text-xs text-green-700 hover:text-green-800 font-semibold"
          >
            Mark Paid
          </button>
        ),
    },
  ];

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Fees">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">Fee Management</h2>
          <Button icon={<Plus size={16} />} onClick={() => setShowForm(true)}>
            Add Fee Record
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Total", fees.length, "bg-gray-50"],
            [
              "Paid",
              fees.filter((f) => f.status === "paid").length,
              "bg-green-50",
            ],
            [
              "Unpaid",
              fees.filter((f) => f.status === "unpaid").length,
              "bg-red-50",
            ],
            [
              "Overdue",
              fees.filter((f) => f.status === "overdue").length,
              "bg-orange-50",
            ],
          ].map(([label, count, bg]) => (
            <div key={label} className={`dashboard-card ${bg} text-center`}>
              <p className="font-serif text-3xl text-navy-900">{count}</p>
              <p className="font-sans text-xs text-gray-500 uppercase tracking-wide mt-1">
                {label}
              </p>
            </div>
          ))}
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
              placeholder="Search fees..."
              className="input-field pl-9 py-2 text-sm"
            />
          </div>
          <Table
            columns={columns}
            data={currentItems}
            emptyMessage="No fee records found."
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </div>
      </div>

      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title="Add Fee Record"
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-1">
          <div className="mb-3">
            <label className="label-field">
              Student <span className="text-red-500">*</span>
            </label>
            <select
              name="student_id"
              value={form.student_id}
              onChange={handleChange}
              required
              className="input-field"
            >
              <option value="">— Select student —</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.full_name || s.name} ({s.student_id}){" "}
                  {s.class_name ? `· ${s.class_name}` : ""}
                </option>
              ))}
            </select>
          </div>
          <Select
            label="Fee Type"
            name="fee_type"
            value={form.fee_type}
            onChange={handleChange}
            required
            options={[
              "Tuition",
              "Activity Fee",
              "Bus Fee",
              "Development Levy",
              "Examination Fee",
              "PTA Levy",
              "Other",
            ]}
          />
          <Input
            label="Description (optional)"
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="e.g. Tuition – Term 1"
          />
          <Input
            label="Amount (GHS)"
            name="amount"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={handleChange}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Term"
              name="term"
              value={form.term}
              onChange={handleChange}
              options={["Term 1", "Term 2", "Term 3"]}
            />
            <Select
              label="Academic Year"
              name="academic_year"
              value={form.academic_year}
              onChange={handleChange}
              options={["2024/2025", "2023/2024"]}
            />
          </div>
          <Input
            label="Due Date"
            name="due_date"
            type="date"
            value={form.due_date}
            onChange={handleChange}
          />
          <div className="flex gap-3 justify-end pt-2">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Create Record
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

// ─── Admin Blog ───────────────────────────────────────────────────────────────
export const AdminBlog = () => {
  const [posts, setPosts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const EMPTY = {
    title: "",
    category: "news",
    excerpt: "",
    content: "",
    image: "",
    author: "",
    is_published: true,
  };
  const [form, setForm] = useState(EMPTY);

  useEffect(() => {
    blogService
      .getAll()
      .then(setPosts)
      .catch(() => toast.error("Unable to load blog posts."));
  }, []);

  useEffect(() => {
    setForm(
      editing
        ? {
            title: editing.title,
            category: editing.category,
            excerpt: editing.excerpt,
            content: editing.content || "",
            image: editing.image || "",
            author: editing.author,
            is_published: true,
          }
        : EMPTY,
    );
  }, [editing]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        slug: slugify(form.title),
        published_at: new Date().toISOString(),
      };
      const result = editing
        ? await blogService.update(editing.id, payload)
        : await blogService.create(payload);
      setPosts((prev) =>
        editing
          ? prev.map((p) => (p.id === result.id ? result : p))
          : [result, ...prev],
      );
      toast.success(editing ? "Post updated." : "Post published.");
      setShowForm(false);
      setEditing(null);
    } catch {
      toast.error("Failed to save post.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await blogService.delete(delTarget.id);
      setPosts((p) => p.filter((post) => post.id !== delTarget.id));
      toast.success("Post deleted.");
    } catch {
      toast.error("Delete failed.");
    } finally {
      setDelTarget(null);
    }
  };

  const blogCategoryOptions = BLOG_CATEGORIES
    ? BLOG_CATEGORIES.filter((c) => c.id !== "all").map((c) => ({
        value: c.id,
        label: c.label,
      }))
    : [{ value: "news", label: "News" }];

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Blog">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">Blog Management</h2>
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            New Post
          </Button>
        </div>
        <div className="dashboard-card">
          <div className="space-y-3">
            {posts.length === 0 && (
              <p className="font-sans text-sm text-gray-400 text-center py-8">
                No posts yet.
              </p>
            )}
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex items-center gap-4 p-4 border border-gray-200 rounded-sm hover:bg-gray-50"
              >
                {post.image ? (
                  <img
                    src={post.image}
                    alt={post.title}
                    className="w-16 h-12 object-cover rounded-sm flex-shrink-0"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-16 h-12 bg-gray-100 rounded-sm flex-shrink-0 flex items-center justify-center">
                    <Image size={18} className="text-gray-300" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-sans text-sm font-semibold text-navy-900 truncate">
                    {post.title}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="font-sans text-xs text-gray-400">
                      {formatDate(post.published_at)}
                    </span>
                    <Badge variant="info" className="capitalize">
                      {post.category}
                    </Badge>
                    {post.featured && <Badge variant="gold">Featured</Badge>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditing(post);
                      setShowForm(true);
                    }}
                    className="p-2 text-gray-400 hover:text-gold-600"
                  >
                    <Edit size={15} />
                  </button>
                  <button
                    onClick={() => setDelTarget(post)}
                    className="p-2 text-gray-400 hover:text-red-500"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditing(null);
        }}
        title={editing ? "Edit Post" : "New Blog Post"}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <Input
            label="Title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Category"
              name="category"
              value={form.category}
              onChange={handleChange}
              options={blogCategoryOptions}
            />
            <Input
              label="Author"
              name="author"
              value={form.author}
              onChange={handleChange}
              required
            />
          </div>
          <ImageUploadField
            label="Featured Image"
            value={form.image}
            onChange={(url) => setForm((p) => ({ ...p, image: url }))}
            bucket="gallery"
            hint="Upload from laptop or paste a URL"
          />
          <Textarea
            label="Excerpt"
            name="excerpt"
            value={form.excerpt}
            onChange={handleChange}
            rows={2}
            required
          />
          <Textarea
            label="Content"
            name="content"
            value={form.content}
            onChange={handleChange}
            rows={8}
            placeholder="Full article content..."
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
              {editing ? "Update Post" : "Publish Post"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
        title="Delete Post"
        confirmLabel="Delete"
        confirmVariant="danger"
        message={`Delete "${delTarget?.title}"? This cannot be undone.`}
      />
    </DashboardLayout>
  );
};

// ─── Admin Gallery ────────────────────────────────────────────────────────────
export const AdminGallery = () => {
  const [images, setImages] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [delTarget, setDelTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "campus",
    image: "",
  });

  useEffect(() => {
    galleryService
      .getAll()
      .then(setImages)
      .catch(() => toast.error("Unable to load gallery."));
  }, []);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.image) {
      toast.error("Please provide an image URL or upload a file.");
      return;
    }
    setLoading(true);
    try {
      const data = await galleryService.create(form);
      setImages((p) => [data, ...p]);
      toast.success("Image added to gallery.");
      setShowForm(false);
      setForm({ title: "", category: "campus", image: "" });
    } catch {
      toast.error("Failed to add image.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await galleryService.delete(delTarget.id);
      setImages((p) => p.filter((i) => i.id !== delTarget.id));
      toast.success("Image removed.");
    } catch {
      toast.error("Delete failed.");
    } finally {
      setDelTarget(null);
    }
  };

  const galleryCategoryOptions = GALLERY_CATEGORIES
    ? GALLERY_CATEGORIES.filter((c) => c.id !== "all").map((c) => ({
        value: c.id,
        label: c.label,
      }))
    : ["campus", "events", "sports", "academics"];

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Gallery">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl text-navy-900">
            Gallery Management
          </h2>
          <Button icon={<Plus size={16} />} onClick={() => setShowForm(true)}>
            Add Image
          </Button>
        </div>
        <div className="dashboard-card">
          {images.length === 0 && (
            <div className="text-center py-12 text-gray-400 font-sans text-sm">
              No images yet. Add your first image above.
            </div>
          )}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((img) => (
              <div
                key={img.id}
                className="relative group overflow-hidden rounded-sm border border-gray-200"
              >
                {img.image ? (
                  <img
                    src={img.image}
                    alt={img.title}
                    className="w-full h-32 object-cover"
                    onError={(e) => {
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-full h-32 bg-gray-100 flex items-center justify-center">
                    <Image size={24} className="text-gray-300" />
                  </div>
                )}
                <div className="absolute inset-0 bg-navy-950/0 group-hover:bg-navy-950/60 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <button
                    onClick={() => setDelTarget(img)}
                    className="p-2 bg-red-600 rounded-sm text-white hover:bg-red-700"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="p-2 bg-white">
                  <p className="font-sans text-xs text-navy-900 font-medium truncate">
                    {img.title}
                  </p>
                  <p className="font-sans text-xs text-gray-400 capitalize">
                    {img.category}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title="Add Gallery Image"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <Input
            label="Image Title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />
          <Select
            label="Category"
            name="category"
            value={form.category}
            onChange={handleChange}
            options={galleryCategoryOptions}
          />
          <ImageUploadField
            label="Image"
            value={form.image}
            onChange={(url) => setForm((p) => ({ ...p, image: url }))}
            bucket="gallery"
            hint="Upload a photo from your laptop, or paste an image URL"
          />
          <div className="flex gap-3 justify-end mt-4">
            <Button
              variant="ghost"
              type="button"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Add Image
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
        title="Remove Image"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Remove "${delTarget?.title}" from the gallery?`}
      />
    </DashboardLayout>
  );
};
