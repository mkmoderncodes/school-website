import React, { useState, useEffect, useCallback } from "react";
import { Plus, Edit, Trash2, Users, BookOpen } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import Table from "../../components/tables/Table";
import Modal, { ConfirmModal } from "../../components/modals/Modal";
import { Input, Select } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { Badge } from "../../components/common";
import { ADMIN_NAV } from "../../constants";
import { classService } from "../../services/supabaseService";
import { useSearch } from "../../hooks";
import toast from "react-hot-toast";

const LEVELS = [
  "Crèche",
  "Nursery",
  "Kindergarten",
  "Primary 1",
  "Primary 2",
  "Primary 3",
  "Primary 4",
  "Primary 5",
  "Primary 6",
  "JHS 1",
  "JHS 2",
  "JHS 3",
];

const ClassFormModal = ({ isOpen, onClose, cls, onSave }) => {
  const [form, setForm] = useState(
    cls
      ? {
          name: cls.name,
          level: cls.level,
          teacher: cls.teacher,
          capacity: cls.capacity,
          year: cls.year,
        }
      : { name: "", level: "", teacher: "", capacity: 35, year: "2024/2025" },
  );
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    setForm(
      cls
        ? {
            name: cls.name,
            level: cls.level,
            teacher: cls.teacher,
            capacity: cls.capacity,
            year: cls.year,
          }
        : { name: "", level: "", teacher: "", capacity: 35, year: "2024/2025" },
    );
  }, [cls]);

  const handleChange = (e) =>
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.level) {
      toast.error("Class name and level are required.");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        level: form.level,
        capacity: Number(form.capacity) || 35,
        academic_year: form.year,
      };
      if (cls) await classService.update(cls.id, payload);
      else await classService.create(payload);
      toast.success(cls ? "Class updated." : "Class created.");
      onSave();
      onClose();
    } catch (err) {
      console.error("Class operation error:", err);
      toast.error(err.message || "Operation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={cls ? "Edit Class" : "Add New Class"}
    >
      <form onSubmit={handleSubmit} className="p-6">
        <Input
          label="Class Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          required
          placeholder="e.g. JHS 3A"
          hint="Use a short, clear identifier"
        />
        <Select
          label="Level"
          name="level"
          value={form.level}
          onChange={handleChange}
          required
          options={LEVELS}
          placeholder="Select level"
        />
        <Input
          label="Class Teacher"
          name="teacher"
          value={form.teacher}
          onChange={handleChange}
          placeholder="Teacher's full name"
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Capacity"
            name="capacity"
            type="number"
            value={form.capacity}
            onChange={handleChange}
            min={1}
            max={60}
          />
          <Select
            label="Academic Year"
            name="year"
            value={form.year}
            onChange={handleChange}
            options={["2024/2025", "2025/2026", "2023/2024"]}
          />
        </div>
        <div className="flex gap-3 justify-end mt-2">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            {cls ? "Update Class" : "Create Class"}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const AdminClasses = () => {
  const [classes, setClasses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [delTarget, setDelTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const { query, setQuery, filtered } = useSearch(classes, [
    "name",
    "level",
    "teacher",
  ]);

  const loadClasses = useCallback(async () => {
    try {
      const data = await classService.getAll();
      const mapped = data.map((cls) => ({
        ...cls,
        teacher:
          cls.teachers?.profiles?.full_name ||
          (Array.isArray(cls.teachers)
            ? cls.teachers[0]?.profiles?.full_name
            : "") ||
          cls.teacher ||
          "",
        students: cls.students || 0,
      }));
      setClasses(mapped);
    } catch (err) {
      console.error("Load classes error:", err);
      toast.error("Unable to load classes.");
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await classService.delete(delTarget.id);
      setClasses((p) => p.filter((c) => c.id !== delTarget.id));
      toast.success("Class removed.");
    } catch (err) {
      console.error("Delete class error:", err);
      toast.error(err.message || "Failed to delete class. Please try again.");
    } finally {
      setDeleting(false);
      setDelTarget(null);
    }
  };

  const columns = [
    {
      key: "name",
      label: "Class Name",
      sortable: true,
      render: (v, row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-navy-900 rounded-sm flex items-center justify-center flex-shrink-0">
            <BookOpen size={14} className="text-gold-400" />
          </div>
          <div>
            <p className="font-sans text-sm font-semibold text-navy-900">{v}</p>
            <p className="font-sans text-xs text-gray-400">{row.year}</p>
          </div>
        </div>
      ),
    },
    { key: "level", label: "Level", sortable: true },
    { key: "teacher", label: "Class Teacher", render: (v) => v || "—" },
    {
      key: "students",
      label: "Enrolment",
      render: (v, row) => (
        <div className="flex items-center gap-2">
          <Users size={14} className="text-gray-400" />
          <span className="font-sans text-sm text-navy-900">
            {v} / {row.capacity}
          </span>
          <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${v / row.capacity >= 0.95 ? "bg-red-500" : "bg-green-500"}`}
              style={{ width: `${Math.min(100, (v / row.capacity) * 100)}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "capacity",
      label: "Status",
      render: (v, row) => (
        <Badge
          variant={
            row.students / v >= 1
              ? "danger"
              : row.students / v >= 0.9
                ? "warning"
                : "success"
          }
        >
          {row.students / v >= 1
            ? "Full"
            : row.students / v >= 0.9
              ? "Almost Full"
              : "Available"}
        </Badge>
      ),
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditing(row);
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
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Classes">
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-navy-900">
              Class Management
            </h2>
            <p className="font-sans text-sm text-gray-500">
              {classes.length} classes ·{" "}
              {classes.reduce((s, c) => s + c.students, 0)} students enrolled
            </p>
          </div>
          <Button
            icon={<Plus size={16} />}
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            Add Class
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Total Classes", classes.length],
            [
              "JHS Classes",
              classes.filter((c) => c.level.startsWith("JHS")).length,
            ],
            [
              "Primary Classes",
              classes.filter((c) => c.level.startsWith("Primary")).length,
            ],
            [
              "Early Years",
              classes.filter((c) =>
                ["Crèche", "Nursery", "Kindergarten"].includes(c.level),
              ).length,
            ],
          ].map(([label, val]) => (
            <div key={label} className="dashboard-card text-center">
              <p className="font-serif text-3xl text-navy-900">{val}</p>
              <p className="font-sans text-xs text-gray-400 uppercase tracking-wide mt-1">
                {label}
              </p>
            </div>
          ))}
        </div>

        <div className="dashboard-card">
          <div className="relative max-w-sm mb-5">
            <input
              type="text"
              placeholder="Search classes…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-field py-2 text-sm pl-4"
            />
          </div>
          <Table
            columns={columns}
            data={filtered}
            emptyMessage="No classes found."
          />
        </div>
      </div>

      <ClassFormModal
        isOpen={showForm}
        onClose={() => {
          setShowForm(false);
          setEditing(null);
        }}
        cls={editing}
        onSave={loadClasses}
      />
      <ConfirmModal
        isOpen={!!delTarget}
        onClose={() => setDelTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Class"
        confirmLabel="Remove"
        confirmVariant="danger"
        message={`Remove class "${delTarget?.name}"? All associated records will remain but the class will be unlisted.`}
      />
    </DashboardLayout>
  );
};

export default AdminClasses;
