import React, { useState, useEffect } from "react";
import { Plus, Search, Edit, Trash2, Eye } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Table from "../../components/tables/Table";
import Modal, { ConfirmModal } from "../../components/modals/Modal";
import { Input, Select } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { Badge, Avatar } from "../../components/common";
import Pagination from "../../components/ui/Pagination";
import { ADMIN_NAV } from "../../constants";
import { studentService } from "../../services/supabaseService";
import { useSearch, usePagination } from "../../hooks";
import toast from "react-hot-toast";

const MOCK_STUDENTS = Array.from({ length: 20 }, (_, i) => ({
  id: `s${i + 1}`,
  full_name: [
    "Kwame Asante",
    "Abena Mensah",
    "Kofi Boateng",
    "Akosua Frimpong",
    "Yaw Darko",
    "Efua Quaye",
    "Nana Amponsah",
    "Ama Asiedu",
  ][i % 8],
  student_id: `BLA-2024-${String(i + 101).padStart(4, "0")}`,
  class_name: [
    "JHS 3A",
    "JHS 2B",
    "Primary 6A",
    "Primary 5B",
    "KG 2",
    "Nursery A",
  ][i % 6],
  gender: i % 2 === 0 ? "Male" : "Female",
  status: i % 7 === 0 ? "inactive" : "active",
  parent_name:
    "Mr. & Mrs. " + ["Asante", "Mensah", "Boateng", "Frimpong", "Darko"][i % 5],
  date_enrolled: "2024-09-01",
}));

const StudentFormModal = ({ isOpen, onClose, student, onSave }) => {
  const [form, setForm] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    class_id: "",
    parent_name: "",
    parent_email: "",
    parent_phone: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (student)
      setForm({
        full_name: student.full_name || "",
        date_of_birth: "",
        gender: student.gender || "",
        class_id: "",
        parent_name: student.parent_name || "",
        parent_email: "",
        parent_phone: "",
      });
    else
      setForm({
        full_name: "",
        date_of_birth: "",
        gender: "",
        class_id: "",
        parent_name: "",
        parent_email: "",
        parent_phone: "",
      });
  }, [student]);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (student) await studentService.update(student.id, form);
      else await studentService.create(form);
      toast.success(student ? "Student updated." : "Student added.");
      onSave();
      onClose();
    } catch {
      toast.error("Operation failed. Please try again.");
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
          />
          <Input
            label="Date of Birth"
            name="date_of_birth"
            type="date"
            value={form.date_of_birth}
            onChange={handleChange}
            required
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
              "Crèche",
              "Nursery A",
              "KG 1",
              "KG 2",
              "P1",
              "P2",
              "P3",
              "P4",
              "P5",
              "P6",
              "JHS 1",
              "JHS 2",
              "JHS 3",
            ].map((c) => ({ value: c, label: c }))}
          />
        </div>
        <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-4 mt-2">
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
            required
            placeholder="parent@email.com"
          />
          <Input
            label="Parent Phone"
            name="parent_phone"
            type="tel"
            value={form.parent_phone}
            onChange={handleChange}
            required
            placeholder="+233 XX XXX XXXX"
          />
        </div>
        <div className="flex gap-3 justify-end mt-4">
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

const AdminStudents = () => {
  const [students, setStudents] = useState(MOCK_STUDENTS);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { query, setQuery, filtered } = useSearch(students, [
    "full_name",
    "student_id",
    "class_name",
  ]);
  const { currentPage, totalPages, currentItems, goToPage } = usePagination(
    filtered,
    10,
  );

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await studentService.delete(deleteTarget.id);
      setStudents((p) => p.filter((s) => s.id !== deleteTarget.id));
      toast.success("Student removed.");
    } catch {
      toast.error("Failed to delete student.");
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
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <Avatar name={v} size="sm" />
          <div>
            <p className="font-sans text-sm font-600 text-navy-900">{v}</p>
            <p className="font-sans text-xs text-gray-400">{row.student_id}</p>
          </div>
        </div>
      ),
    },
    { key: "class_name", label: "Class", sortable: true },
    { key: "gender", label: "Gender" },
    { key: "parent_name", label: "Parent / Guardian" },
    {
      key: "status",
      label: "Status",
      render: (v) => (
        <Badge variant={v === "active" ? "success" : "warning"}>{v}</Badge>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <button
            title="View"
            className="p-1.5 text-gray-400 hover:text-navy-700 transition-colors"
          >
            <Eye size={15} />
          </button>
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
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Students">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Student Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {students.length} students enrolled
            </p>
          </div>
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setSelectedStudent(null);
              setShowForm(true);
            }}
          >
            Add Student
          </Button>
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
                placeholder="Search students..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="input-field pl-9 py-2 text-sm"
              />
            </div>
            <Select
              name="classFilter"
              value=""
              onChange={() => {}}
              className="mb-0 w-40"
              options={[
                "All Classes",
                "JHS 3",
                "JHS 2",
                "JHS 1",
                "Primary 6",
                "Primary 5",
                "Primary 4",
              ].map((c) => ({ value: c, label: c }))}
            />
          </div>

          <Table
            columns={columns}
            data={currentItems}
            emptyMessage="No students found."
          />
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={goToPage}
          />
        </div>
      </div>

      <StudentFormModal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        student={selectedStudent}
        onSave={() => {}}
      />
      <ConfirmModal
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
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
