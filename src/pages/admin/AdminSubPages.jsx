import React, { useState, useEffect } from "react";
import { Plus, Search, Eye, Check, X, Edit, Trash2 } from "lucide-react";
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
} from "../../services/supabaseService";
import { useSearch, usePagination } from "../../hooks";
import {
  formatDate,
  formatCurrency,
  getAdmissionStatusColor,
  getPaymentStatusColor,
  slugify,
} from "../../utils/helpers";
import { MOCK_BLOG_POSTS, MOCK_GALLERY } from "../../data/mockData";
import toast from "react-hot-toast";

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_ADMISSIONS = Array.from({ length: 12 }, (_, i) => ({
  id: `a${i + 1}`,
  applicant_name: [
    "Kwame Asante Jr.",
    "Abena Osei",
    "Kofi Mensah",
    "Ama Darko",
    "Nana Boateng",
  ][i % 5],
  programme: ["JHS 1", "Primary 4", "KG 2", "Nursery", "Crèche"][i % 5],
  parent_name: "Mr. " + ["Asante", "Osei", "Mensah", "Darko", "Boateng"][i % 5],
  parent_email: `parent${i}@email.com`,
  parent_phone: "+233 24 000 0" + String(i).padStart(3, "0"),
  status: ["pending", "approved", "rejected", "pending", "waitlisted"][i % 5],
  created_at: "2024-11-" + String(i + 1).padStart(2, "0"),
}));

const MOCK_FEES = Array.from({ length: 15 }, (_, i) => ({
  id: `f${i + 1}`,
  student_name: [
    "Kwame Asante",
    "Abena Mensah",
    "Kofi Boateng",
    "Akosua Frimpong",
  ][i % 4],
  class_name: ["JHS 3A", "Primary 6B", "JHS 1A", "Primary 4C"][i % 4],
  fee_type: ["Tuition", "Activity Fee", "Bus Fee", "Development Levy"][i % 4],
  amount: [2500, 500, 800, 300][i % 4],
  status: ["paid", "unpaid", "partial", "overdue"][i % 4],
  due_date: "2024-12-31",
  term: "Term 2",
}));

// ─── Admin Admissions ─────────────────────────────────────────────────────────
export const AdminAdmissions = () => {
  const [applications, setApplications] = useState(MOCK_ADMISSIONS);
  const [selected, setSelected] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const { query, setQuery, filtered } = useSearch(applications, [
    "applicant_name",
    "programme",
    "parent_name",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  const updateStatus = async (id, status) => {
    setStatusLoading(true);
    try {
      await admissionsService.updateStatus(id, status);
      setApplications((p) =>
        p.map((a) => (a.id === id ? { ...a, status } : a)),
      );
      setShowDetail(false);
      toast.success(`Application ${status}.`);
    } catch {
      toast.error("Update failed.");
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
          <p className="font-sans text-sm font-600 text-navy-900">{v}</p>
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
          <Table columns={columns} data={currentItems} />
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
  const [fees, setFees] = useState(MOCK_FEES);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    student_name: "",
    fee_type: "",
    amount: "",
    term: "Term 1",
    due_date: "",
  });
  const [loading, setLoading] = useState(false);
  const { query, setQuery, filtered } = useSearch(fees, [
    "student_name",
    "class_name",
    "fee_type",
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
      await feesService.create(form);
      toast.success("Fee record created.");
      setShowForm(false);
    } catch {
      toast.error("Failed to create fee record.");
    } finally {
      setLoading(false);
    }
  };

  const markPaid = async (id) => {
    try {
      await feesService.update(id, {
        status: "paid",
        paid_at: new Date().toISOString(),
      });
      setFees((p) =>
        p.map((f) => (f.id === id ? { ...f, status: "paid" } : f)),
      );
      toast.success("Marked as paid.");
    } catch {
      toast.error("Update failed.");
    }
  };

  const columns = [
    {
      key: "student_name",
      label: "Student",
      render: (v, row) => (
        <div>
          <p className="font-sans text-sm font-600 text-navy-900">{v}</p>
          <p className="font-sans text-xs text-gray-400">{row.class_name}</p>
        </div>
      ),
    },
    { key: "fee_type", label: "Fee Type" },
    { key: "term", label: "Term" },
    { key: "amount", label: "Amount", render: (v) => formatCurrency(v) },
    { key: "due_date", label: "Due Date", render: (v) => formatDate(v) },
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
            className="font-sans text-xs text-green-700 hover:text-green-800 font-600"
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
        onClose={() => setShowForm(false)}
        title="Add Fee Record"
      >
        <form onSubmit={handleSubmit} className="p-6">
          <Input
            label="Student Name"
            name="student_name"
            value={form.student_name}
            onChange={handleChange}
            required
          />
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
            ]}
          />
          <Input
            label="Amount (GHS)"
            name="amount"
            type="number"
            value={form.amount}
            onChange={handleChange}
            required
          />
          <Select
            label="Term"
            name="term"
            value={form.term}
            onChange={handleChange}
            options={["Term 1", "Term 2", "Term 3"]}
          />
          <Input
            label="Due Date"
            name="due_date"
            type="date"
            value={form.due_date}
            onChange={handleChange}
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
  const [posts, setPosts] = useState(MOCK_BLOG_POSTS);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: "news",
    excerpt: "",
    content: "",
    image: "",
    author: "",
    is_published: true,
  });

  useEffect(() => {
    if (editing)
      setForm({
        title: editing.title,
        category: editing.category,
        excerpt: editing.excerpt,
        content: editing.content || "",
        image: editing.image,
        author: editing.author,
        is_published: true,
      });
    else
      setForm({
        title: "",
        category: "news",
        excerpt: "",
        content: "",
        image: "",
        author: "",
        is_published: true,
      });
  }, [editing]);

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
      if (editing) await blogService.update(editing.id, payload);
      else await blogService.create(payload);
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
            {posts.map((post) => (
              <div
                key={post.id}
                className="flex items-center gap-4 p-4 border border-gray-200 rounded-sm hover:bg-gray-50"
              >
                <img
                  src={post.image}
                  alt={post.title}
                  className="w-16 h-12 object-cover rounded-sm flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-sans text-sm font-600 text-navy-900 truncate">
                    {post.title}
                  </p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="font-sans text-xs text-gray-400">
                      {formatDate(post.publishedAt)}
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
              options={BLOG_CATEGORIES.filter((c) => c.id !== "all").map(
                (c) => ({ value: c.id, label: c.label }),
              )}
            />
            <Input
              label="Author"
              name="author"
              value={form.author}
              onChange={handleChange}
              required
            />
          </div>
          <Input
            label="Featured Image URL"
            name="image"
            value={form.image}
            onChange={handleChange}
            placeholder="https://..."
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
  const [images, setImages] = useState(MOCK_GALLERY);
  const [showForm, setShowForm] = useState(false);
  const [delTarget, setDelTarget] = useState(null);
  const [form, setForm] = useState({
    title: "",
    category: "campus",
    image: "",
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const data = await galleryService.create({
        ...form,
        created_at: new Date().toISOString(),
      });
      setImages((p) => [{ id: data?.id || Date.now(), ...form }, ...p]);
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
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((img) => (
              <div
                key={img.id}
                className="relative group overflow-hidden rounded-sm border border-gray-200"
              >
                <img
                  src={img.image}
                  alt={img.title}
                  className="w-full h-32 object-cover"
                />
                <div className="absolute inset-0 bg-navy-950/0 group-hover:bg-navy-950/60 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                  <button
                    onClick={() => setDelTarget(img)}
                    className="p-2 bg-red-600 rounded-sm text-white hover:bg-red-700"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="p-2 bg-white">
                  <p className="font-sans text-xs text-navy-900 font-500 truncate">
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
            options={GALLERY_CATEGORIES.filter((c) => c.id !== "all").map(
              (c) => ({ value: c.id, label: c.label }),
            )}
          />
          <Input
            label="Image URL"
            name="image"
            value={form.image}
            onChange={handleChange}
            required
            placeholder="https://..."
            hint="Paste a direct image URL or upload to Supabase Storage"
          />
          {form.image && (
            <img
              src={form.image}
              alt="Preview"
              className="mt-2 h-32 w-full object-cover rounded-sm"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          )}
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
