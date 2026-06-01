import React, { useState, useEffect, useCallback } from "react";
import { Plus, Search, Edit, Trash2, Eye, RefreshCw } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Table from "../../components/tables/Table";
import Modal, { ConfirmModal } from "../../components/modals/Modal";
import { Input, Select } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { Badge, Avatar } from "../../components/common";
import Pagination from "../../components/ui/Pagination";
import { ADMIN_NAV, TEACHER_NAV } from "../../constants";
import { studentService } from "../../services/supabaseService";
import { useSearch, usePagination } from "../../hooks";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

// ─── Student Form Modal ───────────────────────────────────────────────────────

const EMPTY_FORM = {
  full_name: "",
  date_of_birth: "",
  gender: "",
  class_id: "", // maps to class_name in DB via the service
  parent_name: "",
  parent_email: "",
  parent_phone: "",
};

const StudentFormModal = ({ isOpen, onClose, student, onSave }) => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (student) {
      setForm({
        full_name: student.full_name || "",
        date_of_birth: student.date_of_birth || "",
        gender: student.gender || "",
        class_id: student.class_name || "", // pre-fill from DB field
        parent_name: student.parent_name || "",
        parent_email: student.parent_email || "",
        parent_phone: student.parent_phone || "",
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

    setLoading(true);
    try {
      const saved = student
        ? await studentService.update(student.id, form)
        : await studentService.create(form);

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
          <Select
            label="Class"
            name="class_id"
            value={form.class_id}
            onChange={handleChange}
            required
            options={[
              "Crèche A",
              "Nursery A",
              "KG 1A",
              "KG 2A",
              "Primary 1A",
              "Primary 2A",
              "Primary 3A",
              "Primary 4A",
              "Primary 5A",
              "Primary 6A",
              "JHS 1A",
              "JHS 1B",
              "JHS 2A",
              "JHS 2B",
              "JHS 3A",
              "JHS 3B",
            ].map((c) => ({ value: c, label: c }))}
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
            required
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

// ─── Student Detail Modal ─────────────────────────────────────────────────────

const StudentDetailModal = ({ isOpen, onClose, student }) => {
  if (!student) return null;
  const fields = [
    ["Full Name", student.full_name],
    ["Student ID", student.student_id],
    ["Class", student.class_name],
    ["Gender", student.gender],
    ["Date of Birth", student.date_of_birth || "—"],
    ["Status", student.status],
    ["Date Enrolled", student.date_enrolled || "—"],
    ["Parent Name", student.parent_name || "—"],
    ["Parent Email", student.parent_email || "—"],
    ["Parent Phone", student.parent_phone || "—"],
  ];
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Student Details" size="md">
      <div className="p-6 grid grid-cols-2 gap-4">
        {fields.map(([label, value]) => (
          <div key={label}>
            <p className="font-sans text-xs text-gray-400 uppercase tracking-wide">
              {label}
            </p>
            <p className="font-sans text-sm text-navy-900 mt-0.5 capitalize">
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
  const { isTeacher } = useAuth();
  const canModify = !isTeacher;

  const [students, setStudents] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [classFilter, setClassFilter] = useState("");

  // ── Load from Supabase ──────────────────────────────────────────────────────
  const loadStudents = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await studentService.getAll(
        classFilter ? { class_name: classFilter } : {},
      );
      setStudents(data);
    } catch (err) {
      console.error("Load students error:", err);
      toast.error("Failed to load students.");
    } finally {
      setLoadingData(false);
    }
  }, [classFilter]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // ── Search + Pagination ─────────────────────────────────────────────────────
  const { query, setQuery, filtered } = useSearch(students, [
    "full_name",
    "student_id",
    "class_name",
    "parent_name",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  // ── Handlers ────────────────────────────────────────────────────────────────
  const handleSaved = (saved) => {
    if (!saved) {
      loadStudents();
      return;
    }
    setStudents((prev) => {
      const idx = prev.findIndex((s) => s.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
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

  // ── Table columns ────────────────────────────────────────────────────────────
  const columns = [
    {
      key: "full_name",
      label: "Student",
      sortable: true,
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <Avatar name={v} size="sm" />
          <div>
            <p className="font-sans text-sm font-semibold text-navy-900">{v}</p>
            <p className="font-sans text-xs text-gray-400">{row.student_id}</p>
          </div>
        </div>
      ),
    },
    { key: "class_name", label: "Class", sortable: true },
    {
      key: "gender",
      label: "Gender",
      render: (v) => <span className="capitalize">{v}</span>,
    },
    { key: "parent_name", label: "Parent / Guardian" },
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
        <div className="flex items-center gap-2">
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

  const classOptions = [
    "All Classes",
    "JHS 3A",
    "JHS 3B",
    "JHS 2A",
    "JHS 2B",
    "JHS 1A",
    "JHS 1B",
    "Primary 6A",
    "Primary 5A",
    "Primary 4A",
    "Primary 3A",
    "Primary 2A",
    "Primary 1A",
    "KG 2A",
    "KG 1A",
    "Nursery A",
    "Crèche A",
  ];

  return (
    <DashboardLayout
      navItems={isTeacher ? TEACHER_NAV : ADMIN_NAV}
      role={isTeacher ? "teacher" : "admin"}
      title="Students"
    >
      <div className="space-y-5">
        {/* Header */}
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

        {/* Table card */}
        <div className="dashboard-card">
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            {/* Search */}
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
            {/* Class filter */}
            <select
              value={classFilter}
              onChange={(e) =>
                setClassFilter(
                  e.target.value === "All Classes" ? "" : e.target.value,
                )
              }
              className="input-field mb-0 w-44 py-2 text-sm"
            >
              {classOptions.map((c) => (
                <option key={c} value={c === "All Classes" ? "" : c}>
                  {c}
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

      {/* Modals */}
      <StudentFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setSelectedStudent(null);
        }}
        student={selectedStudent}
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
        message={`Are you sure you want to remove ${deleteTarget?.full_name}? This action cannot be undone.`}
      />
    </DashboardLayout>
  );
};

export default AdminStudents;
