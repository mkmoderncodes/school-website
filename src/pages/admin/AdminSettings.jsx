import React, { useState, useEffect } from "react";
import {
  Save,
  Eye,
  EyeOff,
  School,
  Lock,
  Bell,
  Users,
  Globe,
  Shield,
  UserPlus,
  Loader2,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Input, Select, Textarea } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import StaffInvitationsManager from "../../components/dashboard/StaffInvitationsManager";
import { ADMIN_NAV, SCHOOL } from "../../constants";
import { useAuth } from "../../context/AuthContext";
import { userSettingsService } from "../../services/supabaseService";
import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

const TABS = [
  { id: "school", label: "School Info", icon: School },
  { id: "staff", label: "Staff Access", icon: UserPlus },
  { id: "account", label: "My Account", icon: Users },
  { id: "security", label: "Security", icon: Lock },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "academic", label: "Academic Year", icon: Globe },
  { id: "system", label: "System", icon: Shield },
];

const DEFAULT_NOTIFICATIONS = {
  emailAdmissions: true,
  emailFees: true,
  emailResults: false,
  smsAttendance: true,
  smsAnnouncements: false,
};

const AdminSettings = () => {
  const { profile, updatePassword } = useAuth();
  const [activeTab, setActiveTab] = useState("school");

  // ── School info ──────────────────────────────────────────────────────────────
  const [schoolInfo, setSchoolInfo] = useState({
    name: SCHOOL.name,
    tagline: SCHOOL.tagline,
    email: SCHOOL.email,
    phone: SCHOOL.phone[0],
    address: SCHOOL.address,
    founded: SCHOOL.founded,
    mission: SCHOOL.mission,
    vision: SCHOOL.vision,
  });
  const [savingSchool, setSavingSchool] = useState(false);

  // ── Account ──────────────────────────────────────────────────────────────────
  const [accountForm, setAccountForm] = useState({
    full_name: profile?.full_name || "",
    email: profile?.email || "",
    phone: profile?.phone || "",
  });
  const [savingAccount, setSavingAccount] = useState(false);

  // ── Password ─────────────────────────────────────────────────────────────────
  const [pwForm, setPwForm] = useState({ current: "", newPw: "", confirm: "" });
  const [showPw, setShowPw] = useState({
    current: false,
    newPw: false,
    confirm: false,
  });
  const [savingPw, setSavingPw] = useState(false);

  // ── Academic year ────────────────────────────────────────────────────────────
  const [academicYear, setAcademicYear] = useState({
    current: "2024/2025",
    term: "Term 1",
    term1Start: "2024-09-02",
    term1End: "2024-12-13",
    term2Start: "2025-01-13",
    term2End: "2025-04-11",
    term3Start: "2025-04-28",
    term3End: "2025-08-01",
  });
  const [savingAcademic, setSavingAcademic] = useState(false);

  // ── Notifications ────────────────────────────────────────────────────────────
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [savingNotifs, setSavingNotifs] = useState(false);

  // Load persisted notifications from Supabase on mount / tab switch
  useEffect(() => {
    if (activeTab !== "notifications") return;

    let cancelled = false;
    const load = async () => {
      setLoadingNotifs(true);
      try {
        const saved = await userSettingsService.get();
        if (!cancelled && saved?.notifications) {
          setNotifications({
            ...DEFAULT_NOTIFICATIONS,
            ...saved.notifications,
          });
        }
      } catch {
        /* silently ignore – defaults are fine */
      } finally {
        if (!cancelled) setLoadingNotifs(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleSchoolChange = (e) =>
    setSchoolInfo((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleAccountChange = (e) =>
    setAccountForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handlePwChange = (e) =>
    setPwForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  const handleAcademicChange = (e) =>
    setAcademicYear((p) => ({ ...p, [e.target.name]: e.target.value }));

  const toggleNotification = (key) =>
    setNotifications((p) => ({ ...p, [key]: !p[key] }));

  // ── Save handlers ─────────────────────────────────────────────────────────────
  const saveSchool = async (e) => {
    e.preventDefault();
    setSavingSchool(true);
    await new Promise((r) => setTimeout(r, 400));
    setSavingSchool(false);
    toast.success(
      "School information updated (session only). Edit src/constants/index.js to persist.",
    );
  };

  const saveAccount = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update display name & phone in profiles table
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: accountForm.full_name,
          phone: accountForm.phone,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (profileError) throw profileError;

      // If email changed, update auth email (triggers verification email)
      if (accountForm.email && accountForm.email !== profile?.email) {
        const { error: emailError } = await supabase.auth.updateUser({
          email: accountForm.email,
        });
        if (emailError) throw emailError;
        toast.success(
          "Profile updated. Check your new email address to confirm the change.",
        );
      } else {
        toast.success("Profile updated successfully.");
      }
    } catch (err) {
      toast.error(err.message || "Failed to update profile.");
    } finally {
      setSavingAccount(false);
    }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPw !== pwForm.confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    if (pwForm.newPw.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    setSavingPw(true);
    try {
      await updatePassword(pwForm.newPw);
      setPwForm({ current: "", newPw: "", confirm: "" });
      toast.success("Password changed successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to update password.");
    } finally {
      setSavingPw(false);
    }
  };

  const saveAcademic = async (e) => {
    e.preventDefault();
    setSavingAcademic(true);
    try {
      // Persist in user_settings under "academic" key
      const existing = await userSettingsService.get();
      await userSettingsService.save({ ...existing, academic: academicYear });
      toast.success("Academic calendar saved.");
    } catch (err) {
      toast.error(err.message || "Failed to save academic calendar.");
    } finally {
      setSavingAcademic(false);
    }
  };

  const saveNotifications = async () => {
    setSavingNotifs(true);
    try {
      // Merge with any other existing settings keys
      const existing = await userSettingsService.get();
      await userSettingsService.save({ ...existing, notifications });
      toast.success("Notification preferences saved.");
    } catch (err) {
      toast.error(err.message || "Failed to save preferences.");
    } finally {
      setSavingNotifs(false);
    }
  };

  return (
    <DashboardLayout navItems={ADMIN_NAV} role="admin" title="Settings">
      <div className="space-y-5">
        <div>
          <h2 className="font-serif text-2xl text-navy-900">Settings</h2>
          <p className="font-sans text-sm text-gray-500">
            Manage school information, account, and system preferences
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* ── Tab nav ── */}
          <aside className="lg:w-56 flex-shrink-0">
            <div className="dashboard-card p-2 space-y-0.5">
              {TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-sm text-left font-sans text-sm font-medium transition-colors ${
                    activeTab === id
                      ? "bg-navy-900 text-white"
                      : "text-gray-600 hover:bg-gray-100 hover:text-navy-900"
                  }`}
                >
                  <Icon
                    size={16}
                    className={
                      activeTab === id ? "text-gold-400" : "text-gray-400"
                    }
                  />
                  {label}
                </button>
              ))}
            </div>
          </aside>

          {/* ── Tab content ── */}
          <div className="flex-1">
            {/* Staff Access */}
            {activeTab === "staff" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-6">
                  Staff Access &amp; Invitations
                </h3>
                <StaffInvitationsManager />
              </div>
            )}

            {/* School Info */}
            {activeTab === "school" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-6">
                  School Information
                </h3>
                <form onSubmit={saveSchool}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <Input
                      label="School Name"
                      name="name"
                      value={schoolInfo.name}
                      onChange={handleSchoolChange}
                      required
                      className="md:col-span-2"
                    />
                    <Input
                      label="Tagline / Motto"
                      name="tagline"
                      value={schoolInfo.tagline}
                      onChange={handleSchoolChange}
                      className="md:col-span-2"
                    />
                    <Input
                      label="Email Address"
                      name="email"
                      type="email"
                      value={schoolInfo.email}
                      onChange={handleSchoolChange}
                      required
                    />
                    <Input
                      label="Phone Number"
                      name="phone"
                      value={schoolInfo.phone}
                      onChange={handleSchoolChange}
                      required
                    />
                    <Input
                      label="Year Founded"
                      name="founded"
                      value={schoolInfo.founded}
                      onChange={handleSchoolChange}
                      className="md:col-span-2"
                    />
                    <Input
                      label="Physical Address"
                      name="address"
                      value={schoolInfo.address}
                      onChange={handleSchoolChange}
                      required
                      className="md:col-span-2"
                    />
                    <Textarea
                      label="Mission Statement"
                      name="mission"
                      value={schoolInfo.mission}
                      onChange={handleSchoolChange}
                      rows={3}
                      className="md:col-span-2"
                    />
                    <Textarea
                      label="Vision Statement"
                      name="vision"
                      value={schoolInfo.vision}
                      onChange={handleSchoolChange}
                      rows={3}
                      className="md:col-span-2"
                    />
                  </div>
                  <p className="font-sans text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-sm p-3 mt-2">
                    Note: These changes apply to the current session only. To
                    make them permanent, update{" "}
                    <code className="font-mono">src/constants/index.js</code>.
                  </p>
                  <div className="flex justify-end mt-4">
                    <Button
                      type="submit"
                      loading={savingSchool}
                      icon={<Save size={16} />}
                    >
                      Save School Info
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* Account */}
            {activeTab === "account" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-6">
                  My Account
                </h3>
                <form onSubmit={saveAccount}>
                  <Input
                    label="Full Name"
                    name="full_name"
                    value={accountForm.full_name}
                    onChange={handleAccountChange}
                    required
                  />
                  <Input
                    label="Email Address"
                    name="email"
                    type="email"
                    value={accountForm.email}
                    onChange={handleAccountChange}
                    required
                    hint="Changing your email will send a verification link to the new address."
                  />
                  <Input
                    label="Phone Number"
                    name="phone"
                    type="tel"
                    value={accountForm.phone}
                    onChange={handleAccountChange}
                    placeholder="+233 XX XXX XXXX"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      loading={savingAccount}
                      icon={<Save size={16} />}
                    >
                      Update Profile
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* Security */}
            {activeTab === "security" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-6">
                  Change Password
                </h3>
                <form onSubmit={savePassword}>
                  {["current", "newPw", "confirm"].map((field) => (
                    <div key={field} className="mb-4">
                      <label className="label-field">
                        {field === "current"
                          ? "Current Password"
                          : field === "newPw"
                            ? "New Password"
                            : "Confirm New Password"}
                      </label>
                      <div className="relative">
                        <input
                          id={field}
                          type={showPw[field] ? "text" : "password"}
                          name={field}
                          value={pwForm[field]}
                          autoComplete={
                            field === "current"
                              ? "current-password"
                              : "new-password"
                          }
                          onChange={handlePwChange}
                          className="input-field pr-10"
                          placeholder="••••••••"
                          required
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowPw((p) => ({ ...p, [field]: !p[field] }))
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                          {showPw[field] ? (
                            <EyeOff size={16} />
                          ) : (
                            <Eye size={16} />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                  <p className="font-sans text-xs text-gray-400 mb-4">
                    Minimum 8 characters. Use a mix of letters, numbers, and
                    symbols.
                  </p>
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      loading={savingPw}
                      icon={<Lock size={16} />}
                    >
                      Change Password
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* Notifications */}
            {activeTab === "notifications" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-2">
                  Notification Preferences
                </h3>
                <p className="font-sans text-xs text-gray-400 mb-6">
                  Your preferences are saved to your account and persist across
                  devices.
                </p>

                {loadingNotifs ? (
                  <div className="flex items-center gap-2 text-gray-400 font-sans text-sm py-8 justify-center">
                    <Loader2 size={16} className="animate-spin" />
                    Loading preferences…
                  </div>
                ) : (
                  <div className="space-y-4">
                    {[
                      {
                        key: "emailAdmissions",
                        label: "Email: New admission applications",
                        desc: "Receive an email when a new application is submitted",
                      },
                      {
                        key: "emailFees",
                        label: "Email: Fee payment alerts",
                        desc: "Get notified when a fee payment is recorded or overdue",
                      },
                      {
                        key: "emailResults",
                        label: "Email: Results upload alerts",
                        desc: "Notify when results are uploaded for a class",
                      },
                      {
                        key: "smsAttendance",
                        label: "SMS: Daily attendance summary",
                        desc: "Receive a daily SMS with attendance statistics",
                      },
                      {
                        key: "smsAnnouncements",
                        label: "SMS: School announcements",
                        desc: "Get SMS notifications when new announcements are posted",
                      },
                    ].map(({ key, label, desc }) => (
                      <div
                        key={key}
                        className="flex items-start justify-between gap-4 p-4 border border-gray-200 rounded-sm"
                      >
                        <div>
                          <p className="font-sans text-sm font-semibold text-navy-900">
                            {label}
                          </p>
                          <p className="font-sans text-xs text-gray-400 mt-0.5">
                            {desc}
                          </p>
                        </div>
                        <button
                          onClick={() => toggleNotification(key)}
                          className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-navy-500 ${
                            notifications[key] ? "bg-navy-800" : "bg-gray-300"
                          }`}
                          role="switch"
                          aria-checked={notifications[key]}
                        >
                          <span
                            className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                              notifications[key] ? "translate-x-5" : ""
                            }`}
                          />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-end mt-6">
                  <Button
                    onClick={saveNotifications}
                    loading={savingNotifs}
                    disabled={loadingNotifs}
                    icon={<Save size={16} />}
                  >
                    Save Preferences
                  </Button>
                </div>
              </div>
            )}

            {/* Academic Year */}
            {activeTab === "academic" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-6">
                  Academic Calendar
                </h3>
                <form onSubmit={saveAcademic}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6">
                    <Select
                      label="Current Academic Year"
                      name="current"
                      value={academicYear.current}
                      onChange={handleAcademicChange}
                      options={["2024/2025", "2025/2026", "2023/2024"]}
                    />
                    <Select
                      label="Current Term"
                      name="term"
                      value={academicYear.term}
                      onChange={handleAcademicChange}
                      options={["Term 1", "Term 2", "Term 3"]}
                    />
                  </div>
                  {[1, 2, 3].map((t) => (
                    <div key={t} className="mb-5">
                      <p className="font-sans text-xs text-gold-700 uppercase tracking-widest mb-3">
                        Term {t}
                      </p>
                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="Start Date"
                          name={`term${t}Start`}
                          type="date"
                          value={academicYear[`term${t}Start`]}
                          onChange={handleAcademicChange}
                        />
                        <Input
                          label="End Date"
                          name={`term${t}End`}
                          type="date"
                          value={academicYear[`term${t}End`]}
                          onChange={handleAcademicChange}
                        />
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      loading={savingAcademic}
                      icon={<Save size={16} />}
                    >
                      Save Academic Calendar
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* System */}
            {activeTab === "system" && (
              <div className="dashboard-card">
                <h3 className="font-serif text-xl text-navy-900 mb-6">
                  System Information
                </h3>
                <div className="space-y-4">
                  {[
                    ["Platform", "Awutuman Preparatory School Management System"],
                    ["Version", "1.0.0"],
                    ["Framework", "React 18 + Tailwind CSS 3"],
                    ["Database", "Supabase (PostgreSQL)"],
                    ["Deployment", "Vercel"],
                    ["Last Build", new Date().toLocaleDateString()],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0"
                    >
                      <span className="font-sans text-sm text-gray-500">
                        {label}
                      </span>
                      <span className="font-sans text-sm font-semibold text-navy-900">
                        {value}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-sm">
                  <p className="font-sans text-xs text-amber-700 font-semibold mb-1">
                    Data Management
                  </p>
                  <p className="font-sans text-xs text-amber-600">
                    All student data is stored securely in Supabase with Row
                    Level Security enabled. Regular backups are managed by
                    Supabase automatically.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;
