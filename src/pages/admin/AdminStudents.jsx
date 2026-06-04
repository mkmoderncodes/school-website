import React, { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Search, Edit, Trash2, Eye, RefreshCw, Link } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Table from "../../components/tables/Table";
import Modal, { ConfirmModal } from "../../components/modals/Modal";
import { Input, Select } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { Badge, Avatar } from "../../components/common";
import Pagination from "../../components/ui/Pagination";
import { ADMIN_NAV, TEACHER_NAV } from "../../constants";
import {
  studentService,
  classService,
  parentLinkService,
} from "../../services/supabaseService";
import { supabase } from "../../lib/supabase";
import { useSearch, usePagination } from "../../hooks";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

// ─── Student Form Modal ───────────────────────────────────────────────────────

const EMPTY_FORM = {
  full_name: "",
  date_of_birth: "",
  gender: "",
  class_id: "",
  parent_name: "",
  parent_email: "",
  parent_phone: "",
  address: "",
};

const StudentFormModal = ({ isOpen, onClose, student, classes, onSave }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (student) {
      setForm({
        full_name: student.full_name || student.name || "",
        date_of_birth: student.date_of_birth || "",
        gender: student.gender || "",
        class_id: student.class_id || "",
        parent_name: student.parent_name || "",
        parent_email: student.parent_email || "",
        parent_phone: student.parent_phone || "",
        address: student.address || "",
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [student, isOpen]);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error("Full name is required.");
      return;
    }
    if (!form.class_id) {
      toast.error("Please select a class.");
      return;
    }
    if (!form.gender) {
      toast.error("Please select a gender.");
      return;
    }

    setLoading(true);
    try {
      let saved;
      if (student) {
        const updates = {
          date_of_birth: form.date_of_birth || null,
          gender: form.gender || null,
          class_id: form.class_id,
          address: form.address || null,
          full_name: form.full_name,
          parent_name: form.parent_name || null,
          parent_email: form.parent_email || null,
          parent_phone: form.parent_phone || null,
        };
        saved = await studentService.update(student.id, updates);
      } else {
        saved = await studentService.create(form);
      }
      toast.success(
        student
          ? "Student updated successfully."
          : "Student added successfully.",
      );
      onSave(saved);
      onClose();
    } catch (err) {
      console.error("Student save error:", err);
      toast.error(err.message || "Operation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={student ? "Edit Student" : "Add New Student"}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="p-6">
        {!student && (
          <div className="bg-blue-50 border border-blue-200 rounded-sm p-3 mb-5">
            <p className="font-sans text-xs text-blue-700">
              <strong>Parent linking:</strong> If the parent's email matches an
              existing parent account, they will be linked automatically.
              Otherwise, the parent details are stored and linked when the
              parent signs up using the exact email you provide.
            </p>
          </div>
        )}

        <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-4">
          Student Details
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
          <Input
            label="Full Name"
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            required
            placeholder="Student's full name"
            className="md:col-span-2"
          />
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
          <div className="mb-4 md:col-span-2">
            <label className="label-field">
              Class <span className="text-red-500">*</span>
            </label>
            <select
              name="class_id"
              value={form.class_id}
              onChange={handleChange}
              required
              className="input-field"
            >
              <option value="">— Select a class —</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Address (optional)"
            name="address"
            value={form.address}
            onChange={handleChange}
            placeholder="Student's home address"
            className="md:col-span-2"
          />
        </div>

        <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-4 mt-4">
          Parent / Guardian
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
          <Input
            label="Parent Name"
            name="parent_name"
            value={form.parent_name}
            onChange={handleChange}
            placeholder="Parent/Guardian full name"
            className="md:col-span-2"
          />
          <Input
            label="Parent Email"
            name="parent_email"
            type="email"
            value={form.parent_email}
            onChange={handleChange}
            placeholder="parent@email.com"
            hint="Parent must sign up with this exact email to see their child's data"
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

        <div className="flex gap-3 justify-end mt-6">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {student ? "Update Student" : "Add Student"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

// ─── Link Parent Modal ────────────────────────────────────────────────────────
const LinkParentModal = ({ isOpen, onClose, student, onLinked }) => {
  const [parentProfiles, setParentProfiles] = useState([]);
  const [selectedParentId, setSelectedParentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingParents, setLoadingParents] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    setLoadingParents(true);
    parentLinkService
      .getAllParentProfiles()
      .then(setParentProfiles)
      .catch(() => toast.error("Failed to load parent accounts."))
      .finally(() => setLoadingParents(false));
  }, [isOpen]);

  const handleLink = async () => {
    if (!selectedParentId) {
      toast.error("Please select a parent.");
      return;
    }
    setLoading(true);
    try {
      await parentLinkService.linkParentToStudent(selectedParentId, student.id);
      toast.success(
        "Parent linked successfully. They can now see this child in their portal.",
      );
      onLinked();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to link parent.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Link Parent to ${student?.full_name || student?.name}`}
      size="sm"
    >
      <div className="p-6 space-y-4">
        <div className="bg-amber-50 border border-amber-200 rounded-sm p-3">
          <p className="font-sans text-xs text-amber-700">
            Select the parent account to link to this student. The parent must
            have already signed up at <strong>/signup</strong> with the parent
            role. Once linked, the parent will see this child in their portal.
          </p>
        </div>

        {loadingParents ? (
          <p className="font-sans text-sm text-gray-400">
            Loading parent accounts…
          </p>
        ) : parentProfiles.length === 0 ? (
          <div className="text-center py-4">
            <p className="font-sans text-sm text-gray-500 font-semibold">
              No parent accounts found
            </p>
            <p className="font-sans text-xs text-gray-400 mt-1">
              The parent must sign up first using the <strong>/signup</strong>{" "}
              page with "parent" role.
            </p>
          </div>
        ) : (
          <div>
            <label className="label-field">Select Parent Account</label>
            <select
              value={selectedParentId}
              onChange={(e) => setSelectedParentId(e.target.value)}
              className="input-field"
            >
              <option value="">— Select a parent —</option>
              {parentProfiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.email})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleLink}
            loading={loading}
            disabled={!selectedParentId || parentProfiles.length === 0}
          >
            Link Parent
          </Button>
        </div>
      </div>
    </Modal>
  );
};

// ─── Student Detail Modal ─────────────────────────────────────────────────────
const StudentDetailModal = ({ isOpen, onClose, student }) => {
  if (!student) return null;
  const displayName = student.full_name || student.name || "—";
  const className = student.class_name || student.classes?.name || "—";
  const fields = [
    ["Full Name", displayName],
    ["Student ID", student.student_id || "—"],
    ["Class", className],
    ["Gender", student.gender || "—"],
    ["Date of Birth", student.date_of_birth || "—"],
    ["Status", student.status || "active"],
    ["Date Enrolled", student.date_enrolled || "—"],
    ["Address", student.address || "—"],
    ["Parent Name", student.parent_name || "—"],
    ["Parent Email", student.parent_email || "—"],
    ["Parent Phone", student.parent_phone || "—"],
    [
      "Parent Linked",
      student.parent_id ? "✅ Yes" : "❌ Not yet (parent needs to sign up)",
    ],
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Student Details" size="md">
      <div className="p-6 grid grid-cols-2 gap-4">
        {fields.map(([label, value]) => (
          <div key={label}>
            <p className="font-sans text-xs text-gray-400 uppercase tracking-wide">
              {label}
            </p>
            <p className="font-sans text-sm text-navy-900 mt-0.5">
              {value || "—"}
            </p>
          </div>
        ))}
      </div>
    </Modal>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const AdminStudents = () => {
  const { isTeacher, user } = useAuth();
  const canModify = !isTeacher;

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showLinkParent, setShowLinkParent] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [classFilter, setClassFilter] = useState("");
  const channelRef = useRef(null);

  const loadClasses = useCallback(async () => {
    try {
      const data = await classService.getAll();
      setClasses(data || []);
    } catch (err) {
      console.error("Load classes error:", err);
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setLoadingData(true);
    try {
      const filters = classFilter ? { class_id: classFilter } : {};
      const data = await studentService.getAll(filters);
      setStudents(data);
    } catch (err) {
      console.error("Load students error:", err);
      toast.error("Failed to load students.");
    } finally {
      setLoadingData(false);
    }
  }, [classFilter]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);
  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // Realtime subscription
  useEffect(() => {
    if (channelRef.current) supabase.removeChannel(channelRef.current);
    channelRef.current = supabase
      .channel(`students-admin-realtime-${Date.now()}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "students" },
        () => loadStudents(),
      )
      .subscribe();
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [loadStudents]);

  const { query, setQuery, filtered } = useSearch(students, [
    "full_name",
    "name",
    "student_id",
    "class_name",
    "parent_name",
    "parent_email",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  const handleSaved = (saved) => {
    if (!saved) {
      loadStudents();
      return;
    }
    setStudents((prev) => {
      const idx = prev.findIndex((s) => s.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...prev[idx], ...saved };
        return next;
      }
      return [saved, ...prev];
    });
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await studentService.delete(deleteTarget.id);
      setStudents((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      toast.success("Student removed successfully.");
    } catch (err) {
      console.error("Delete student error:", err);
      toast.error("Failed to delete student. Please try again.");
    } finally {
      setDeleting(false);
      setShowDelete(false);
      setDeleteTarget(null);
    }
  };

  const columns = [
    {
      key: "full_name",
      label: "Student",
      sortable: true,
      render: (v, row) => {
        const name = v || row.name || "Unknown";
        return (
          <div className="flex items-center gap-3">
            <Avatar name={name} size="sm" />
            <div>
              <p className="font-sans text-sm font-semibold text-navy-900">
                {name}
              </p>
              <p className="font-sans text-xs text-gray-400">
                {row.student_id}
              </p>
            </div>
          </div>
        );
      },
    },
    {
      key: "class_name",
      label: "Class",
      sortable: true,
      render: (v, row) => v || row.classes?.name || "—",
    },
    {
      key: "gender",
      label: "Gender",
      render: (v) => <span className="capitalize">{v || "—"}</span>,
    },
    {
      key: "parent_name",
      label: "Parent",
      render: (v, row) => (
        <div>
          <p className="font-sans text-xs text-navy-800">{v || "—"}</p>
          {!row.parent_id && v && (
            <p className="font-sans text-xs text-amber-600">Not yet linked</p>
          )}
          {row.parent_id && (
            <p className="font-sans text-xs text-green-600">✓ Linked</p>
          )}
        </div>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (v) => (
        <Badge variant={v === "active" ? "success" : "warning"}>
          {v || "active"}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="flex items-center gap-1">
          <button
            title="View"
            onClick={() => {
              setSelectedStudent(row);
              setShowDetail(true);
            }}
            className="p-1.5 text-gray-400 hover:text-navy-700 transition-colors"
          >
            <Eye size={15} />
          </button>
          {canModify && (
            <>
              <button
                title="Edit"
                onClick={() => {
                  setSelectedStudent(row);
                  setShowForm(true);
                }}
                className="p-1.5 text-gray-400 hover:text-gold-600 transition-colors"
              >
                <Edit size={15} />
              </button>
              <button
                title="Link Parent"
                onClick={() => {
                  setSelectedStudent(row);
                  setShowLinkParent(true);
                }}
                className="p-1.5 text-gray-400 hover:text-blue-600 transition-colors"
              >
                <Link size={15} />
              </button>
              <button
                title="Delete"
                onClick={() => {
                  setDeleteTarget(row);
                  setShowDelete(true);
                }}
                className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
              >
                <Trash2 size={15} />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      navItems={isTeacher ? TEACHER_NAV : ADMIN_NAV}
      role={isTeacher ? "teacher" : "admin"}
      title="Students"
    >
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Student Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {loadingData
                ? "Loading…"
                : `${students.length} students enrolled`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadStudents}
              title="Refresh"
              className="p-2 border border-gray-300 rounded-sm text-gray-500 hover:text-navy-700 hover:border-navy-700 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loadingData ? "animate-spin" : ""}
              />
            </button>
            {canModify && (
              <Button
                icon={<Plus size={16} />}
                onClick={() => {
                  setSelectedStudent(null);
                  setShowForm(true);
                }}
              >
                Add Student
              </Button>
            )}
          </div>
        </div>

        {/* How to link parents — info banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-sm p-4">
          <p className="font-sans text-xs text-blue-800 font-semibold mb-1">
            How to connect a parent to their child
          </p>
          <ol className="font-sans text-xs text-blue-700 space-y-1 list-decimal list-inside">
            <li>Add the student with the parent's email filled in.</li>
            <li>
              Ask the parent to sign up at <strong>/signup</strong> using{" "}
              <strong>exactly</strong> that email with role "Parent".
            </li>
            <li>
              Once signed up, click the <strong>🔗 Link</strong> button on the
              student row to manually connect them.
            </li>
            <li>
              The parent will immediately see their child in the parent portal.
            </li>
          </ol>
        </div>

        <div className="dashboard-card">
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search students…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input-field pl-9 py-2 text-sm"
              />
            </div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="input-field mb-0 w-52 py-2 text-sm"
            >
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {loadingData ? (
            <div className="text-center py-16 text-gray-400 font-sans text-sm">
              Loading students…
            </div>
          ) : (
            <>
              <Table
                columns={columns}
                data={currentItems}
                emptyMessage="No students found. Add your first student above."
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

      <StudentFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
        classes={classes}
        onSave={handleSaved}
      />

      <StudentDetailModal
        isOpen={showDetail}
        onClose={() => {
          setShowDetail(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
      />

      <LinkParentModal
        isOpen={showLinkParent}
        onClose={() => {
          setShowLinkParent(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
        onLinked={loadStudents}
      />

      <ConfirmModal
        isOpen={showDelete}
        onClose={() => {
          setShowDelete(false);
          setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Student"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Are you sure you want to remove ${deleteTarget?.full_name || deleteTarget?.name}? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
};

export default AdminStudents;
