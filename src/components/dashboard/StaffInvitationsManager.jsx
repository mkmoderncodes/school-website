import React, { useState, useEffect } from "react";
import {
  Plus,
  Copy,
  Trash2,
  CheckCircle,
  Clock,
  RefreshCw,
  Mail,
  Send,
} from "lucide-react";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { Input, Select } from "../forms/FormFields";
import Button from "../ui/Button";
import { Badge } from "../common";
import { formatDate } from "../../utils/helpers";
import toast from "react-hot-toast";

const StaffInvitationsManager = () => {
  const [invitations, setInvitations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [form, setForm] = useState({
    email: "",
    role: "teacher",
    full_name: "",
    department: "",
  });
  const [errors, setErrors] = useState({});

  const signupUrl = `${window.location.origin}/signup`;

  useEffect(() => {
    fetchInvitations();
  }, []);

  const fetchInvitations = async () => {
    setFetching(true);
    try {
      if (isSupabaseConfigured) {
        const { data, error } = await supabase
          .from("staff_invitations")
          .select("*")
          .order("created_at", { ascending: false });
        if (error) throw error;
        if (data) setInvitations(data);
      }
    } catch (err) {
      console.error("Could not fetch invitations:", err);
    } finally {
      setFetching(false);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email))
      e.email = "Valid email required";
    if (!form.full_name.trim()) e.full_name = "Full name required";
    if (!form.role) e.role = "Role required";
    if (!form.department.trim()) e.department = "Department required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Build a mailto: link so the admin can send the invite from their own email ──
  const buildMailtoLink = (invitation) => {
    const name = invitation.full_name || "Staff Member";
    const role = invitation.role === "admin" ? "Admin / Management" : "Teacher";
    const department = invitation.department || "";

    const subject = encodeURIComponent(
      `Your Honeypot Academy Staff Account Invitation`,
    );

    const body = encodeURIComponent(
      `Dear ${name},\n\n` +
        `You have been invited to join Honeypot Academy's staff portal as a ${role}${department ? ` in the ${department} department` : ""}.\n\n` +
        `To set up your account, please follow these steps:\n\n` +
        `1. Click the link below (or copy it into your browser):\n` +
        `   ${signupUrl}\n\n` +
        `2. Register using EXACTLY this email address:\n` +
        `   ${invitation.email}\n\n` +
        `3. Once registered, you will automatically have access to the ${role} dashboard.\n\n` +
        `IMPORTANT: You must use the email address above — using a different email will not grant you access.\n\n` +
        `If you have any questions, please contact the school administrator.\n\n` +
        `Regards,\n` +
        `Honeypot Academy Administration\n` +
        `${window.location.origin}`,
    );

    return `mailto:${invitation.email}?subject=${subject}&body=${body}`;
  };

  // ── Send invite email via mailto ──────────────────────────────────────────────
  const sendInviteEmail = (invitation) => {
    const mailto = buildMailtoLink(invitation);
    window.location.href = mailto;
    toast.success(`Opening email to ${invitation.email}…`);
  };

  // ── Copy signup link ──────────────────────────────────────────────────────────
  const copySignupLink = () => {
    navigator.clipboard.writeText(signupUrl).then(() => {
      toast.success("Signup link copied to clipboard");
    });
  };

  // ── Copy a personalised message for WhatsApp / SMS ────────────────────────────
  const copyWhatsAppMessage = (invitation) => {
    const msg =
      `Hi ${invitation.full_name || ""},\n\n` +
      `You've been invited to join Honeypot Academy's staff portal as a ${invitation.role}.\n\n` +
      `👉 Register here: ${signupUrl}\n\n` +
      `⚠️ You MUST register using this exact email address:\n${invitation.email}\n\n` +
      `Once registered, log in and you'll have immediate access to your dashboard.`;

    navigator.clipboard.writeText(msg).then(() => {
      toast.success(
        "WhatsApp/SMS message copied to clipboard — paste it to send",
      );
    });
  };

  // ── Create invitation ─────────────────────────────────────────────────────────
  const handleCreate = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      let created;
      if (isSupabaseConfigured) {
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        const { data, error } = await supabase
          .from("staff_invitations")
          .insert([
            {
              email: form.email.toLowerCase().trim(),
              role: form.role,
              full_name: form.full_name.trim(),
              department: form.department.trim(),
              expires_at: expiresAt.toISOString(),
              used: false,
            },
          ])
          .select()
          .single();

        if (error) {
          if (error.code === "23505")
            throw new Error("An invitation for this email already exists.");
          throw error;
        }
        created = data;
        setInvitations((prev) => [data, ...prev]);
      } else {
        created = {
          id: Date.now().toString(),
          ...form,
          used: false,
          created_at: new Date().toISOString().split("T")[0],
          expires_at: "",
        };
        setInvitations((prev) => [created, ...prev]);
      }

      toast.success(`Invitation created for ${form.email}`);

      // Immediately offer to send the email
      const shouldSend = window.confirm(
        `Invitation created!\n\nWould you like to open your email app now to send the invite to ${form.email}?`,
      );
      if (shouldSend) sendInviteEmail(created);

      setShowForm(false);
      setForm({ email: "", role: "teacher", full_name: "", department: "" });
    } catch (err) {
      toast.error(err.message || "Failed to create invitation");
    } finally {
      setLoading(false);
    }
  };

  // ── Delete invitation ─────────────────────────────────────────────────────────
  const handleDelete = async (id, email) => {
    try {
      if (isSupabaseConfigured) {
        const { error } = await supabase
          .from("staff_invitations")
          .delete()
          .eq("id", id);
        if (error) throw error;
      }
      setInvitations((prev) => prev.filter((inv) => inv.id !== id));
      toast.success(`Invitation for ${email} removed`);
    } catch {
      toast.error("Failed to delete invitation");
    }
  };

  return (
    <div>
      {/* ── How it works ── */}
      <div className="bg-navy-50 border border-navy-200 rounded-sm p-5 mb-6">
        <h4 className="font-serif text-base text-navy-900 mb-3">
          How Staff Registration Works
        </h4>
        <ol className="space-y-2">
          {[
            "Create an invitation below with the staff email, name and department.",
            "Click 'Send Email' to open your email app — the message is pre-written for you.",
            "Or copy the WhatsApp message and send it via WhatsApp / SMS.",
            "The staff member registers using exactly the email you specified.",
            "The system automatically assigns them the correct role and they can log in immediately.",
          ].map((step, i) => (
            <li
              key={i}
              className="flex items-start gap-3 font-sans text-xs text-navy-800"
            >
              <span className="w-5 h-5 bg-navy-900 text-white rounded-full flex items-center justify-center flex-shrink-0 font-bold text-xs">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>

        {/* Signup link display */}
        <div className="mt-4 flex items-center gap-3">
          <div className="flex-1 bg-white border border-navy-200 rounded-sm px-3 py-2 font-mono text-xs text-navy-700 truncate">
            {signupUrl}
          </div>
          <button
            onClick={copySignupLink}
            className="flex items-center gap-2 bg-navy-900 text-white font-sans text-xs px-4 py-2 rounded-sm hover:bg-navy-800 transition-colors flex-shrink-0"
          >
            <Copy size={13} /> Copy Link
          </button>
        </div>
      </div>

      {/* ── Actions bar ── */}
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-serif text-lg text-navy-900">Staff Invitations</h4>
        <div className="flex gap-2">
          <button
            onClick={fetchInvitations}
            disabled={fetching}
            className="p-2 text-gray-400 hover:text-navy-700 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={15} className={fetching ? "animate-spin" : ""} />
          </button>
          <Button
            size="sm"
            icon={<Plus size={14} />}
            onClick={() => setShowForm(!showForm)}
          >
            New Invitation
          </Button>
        </div>
      </div>

      {/* ── Create form ── */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-gray-50 border border-gray-200 rounded-sm p-5 mb-5"
        >
          <p className="font-sans text-xs text-gray-500 mb-4">
            Enter the staff details. They must register using{" "}
            <strong>exactly this email address</strong>.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            <Input
              label="Full Name"
              name="full_name"
              value={form.full_name}
              onChange={(e) =>
                setForm((p) => ({ ...p, full_name: e.target.value }))
              }
              error={errors.full_name}
              required
              placeholder="e.g. Mrs. Grace Osei"
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((p) => ({ ...p, email: e.target.value }))
              }
              error={errors.email}
              required
              placeholder="teacher@honeypotacademy.edu.gh"
            />
            <Select
              label="Role"
              name="role"
              value={form.role}
              onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              error={errors.role}
              required
              options={[
                { value: "teacher", label: "Teacher" },
                { value: "admin", label: "Admin / Management" },
              ]}
            />
            <Input
              label="Department"
              name="department"
              value={form.department}
              onChange={(e) =>
                setForm((p) => ({ ...p, department: e.target.value }))
              }
              error={errors.department}
              required
              placeholder="e.g. JHS Department"
            />
          </div>
          <div className="flex gap-3 justify-end">
            <Button
              variant="ghost"
              type="button"
              size="sm"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              loading={loading}
              icon={<Send size={13} />}
            >
              Create &amp; Send Invitation
            </Button>
          </div>
        </form>
      )}

      {/* ── Invitations list ── */}
      <div className="space-y-3">
        {fetching ? (
          <p className="font-sans text-sm text-gray-400 text-center py-8">
            Loading invitations…
          </p>
        ) : invitations.length === 0 ? (
          <p className="font-sans text-sm text-gray-400 text-center py-8">
            No invitations yet. Create one above.
          </p>
        ) : (
          invitations.map((inv) => (
            <div
              key={inv.id}
              className={`flex items-center gap-4 p-4 border rounded-sm ${
                inv.used
                  ? "border-gray-200 bg-gray-50 opacity-70"
                  : "border-navy-200 bg-white"
              }`}
            >
              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                  <p className="font-sans text-sm font-semibold text-navy-900 truncate">
                    {inv.full_name || inv.email}
                  </p>
                  <Badge
                    variant={inv.role === "admin" ? "navy" : "info"}
                    className="capitalize"
                  >
                    {inv.role}
                  </Badge>
                  {inv.used ? (
                    <Badge variant="success">
                      <CheckCircle size={10} className="inline mr-1" />
                      Registered
                    </Badge>
                  ) : (
                    <Badge variant="warning">
                      <Clock size={10} className="inline mr-1" />
                      Pending
                    </Badge>
                  )}
                </div>
                <p className="font-sans text-xs text-gray-500">{inv.email}</p>
                <p className="font-sans text-xs text-gray-400">
                  {inv.department} · Created {formatDate(inv.created_at)}
                  {inv.expires_at && !inv.used && (
                    <span className="ml-2 text-amber-600">
                      · Expires {formatDate(inv.expires_at)}
                    </span>
                  )}
                </p>
              </div>

              {/* Actions — only for pending invitations */}
              {!inv.used && (
                <div className="flex items-center gap-1 flex-shrink-0">
                  {/* Send email */}
                  <button
                    onClick={() => sendInviteEmail(inv)}
                    title="Send invite via email"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-sans font-medium text-navy-700 border border-navy-300 rounded-sm hover:bg-navy-50 transition-colors"
                  >
                    <Mail size={13} /> Email
                  </button>

                  {/* Copy WhatsApp message */}
                  <button
                    onClick={() => copyWhatsAppMessage(inv)}
                    title="Copy WhatsApp / SMS message"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-sans font-medium text-green-700 border border-green-300 rounded-sm hover:bg-green-50 transition-colors"
                  >
                    <Copy size={13} /> WhatsApp
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(inv.id, inv.email)}
                    title="Delete invitation"
                    className="p-1.5 text-gray-300 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* ── Footer note ── */}
      <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-sm">
        <p className="font-sans text-xs font-semibold text-amber-800 mb-1">
          First Admin Setup
        </p>
        <p className="font-sans text-xs text-amber-700">
          The very first admin account must be created in Supabase Dashboard →
          Authentication → Users. After creating the user there, run the SQL in{" "}
          <code className="font-mono bg-amber-100 px-1 rounded">
            supabase-admin-bootstrap.sql
          </code>{" "}
          to assign the admin role. All subsequent admins and teachers can use
          the invitation system above.
        </p>
      </div>
    </div>
  );
};

export default StaffInvitationsManager;
