// Access rules – the replacement for Postgres row-level security.
// Every table lists who may read / insert / update / delete which rows.
//
//   read(user)            → { sql, params } condition added to every SELECT
//   update(user)/delete(user) → condition for UPDATE/DELETE, or null = forbidden
//   insert(user, row, db) → the (possibly sanitised) row to insert, or null = forbidden
//   updateCols(user)      → optional whitelist of columns this user may change
//   checkUpdate(user, values, db) → optional extra validation, return false to forbid
//
// `user` is null for anonymous visitors, otherwise { id, email, role }.

const isAdmin = (u) => !!u && u.role === "admin";
const isStaff = (u) => !!u && (u.role === "admin" || u.role === "teacher");

const ALL = { sql: "1=1", params: [] };
const NONE = { sql: "0", params: [] };
const cond = (sql, ...params) => ({ sql, params });

// ids of students that belong to a parent (direct link or parent_student_links)
const KIDS = `(SELECT id FROM students WHERE parent_id = ? UNION SELECT student_id FROM parent_student_links WHERE parent_id = ?)`;
const MY_STUDENT = `(SELECT id FROM students WHERE profile_id = ?)`;

const authed = (u) => (u ? ALL : NONE);
const adminOnly = (u) => (isAdmin(u) ? ALL : NONE);
const adminOrNull = (u) => (isAdmin(u) ? ALL : null);
const staffOrNull = (u) => (isStaff(u) ? ALL : null);

const pick = (row, keys) => Object.fromEntries(keys.filter((k) => row[k] !== undefined).map((k) => [k, row[k]]));

// A table only the admin can write; `read` decides who can see it.
const adminWrites = (read, stamp) => ({
  read,
  update: adminOrNull,
  delete: adminOrNull,
  insert: (u, row) => (isAdmin(u) ? { ...row, ...(stamp ? stamp(u) : {}) } : null),
});
const staffWrites = (read, stamp) => ({
  read,
  update: staffOrNull,
  delete: staffOrNull,
  insert: (u, row) => (isStaff(u) ? { ...row, ...(stamp ? stamp(u) : {}) } : null),
});

const parentChildRead = (col) => (u) => {
  if (isStaff(u)) return ALL;
  if (!u) return NONE;
  if (u.role === "parent") return cond(`${col} IN ${KIDS}`, u.id, u.id);
  if (u.role === "student") return cond(`${col} IN ${MY_STUDENT}`, u.id);
  return NONE;
};

const policies = {
  profiles: {
    read: (u) => (isStaff(u) ? ALL : u ? cond("id = ?", u.id) : NONE),
    update: (u) => (isAdmin(u) ? ALL : u ? cond("id = ?", u.id) : null),
    delete: adminOrNull,
    insert: () => null, // profiles are created by the auth endpoints only
    // Nobody can change their own role – that is how privilege escalation happens.
    updateCols: (u) => (isAdmin(u) ? undefined : ["full_name", "phone", "avatar_url", "updated_at"]),
  },
  parents: adminWrites((u) => (isStaff(u) ? ALL : NONE)),
  user_settings: {
    read: (u) => (u ? cond("user_id = ?", u.id) : NONE),
    update: (u) => (u ? cond("user_id = ?", u.id) : null),
    delete: (u) => (u ? cond("user_id = ?", u.id) : null),
    insert: (u, row) => (u ? { ...row, user_id: u.id } : null),
    updateCols: () => ["settings", "updated_at"],
  },
  // Public: the staff page shows teachers to everyone (email/phone are redacted for non-staff).
  teachers: adminWrites(() => ALL),
  classes: adminWrites(authed),
  subjects: adminWrites(authed),
  timetable: adminWrites(authed),
  students: adminWrites((u) => {
    if (isStaff(u)) return ALL;
    if (!u) return NONE;
    if (u.role === "parent")
      return cond(`(parent_id = ? OR id IN (SELECT student_id FROM parent_student_links WHERE parent_id = ?))`, u.id, u.id);
    if (u.role === "student") return cond("profile_id = ?", u.id);
    return NONE;
  }),
  attendance: staffWrites(parentChildRead("student_id"), (u) => ({ recorded_by: u.id })),
  results: staffWrites(parentChildRead("student_id")),
  fees: adminWrites((u) => {
    if (isAdmin(u)) return ALL;
    if (u && u.role === "parent") return cond(`student_id IN ${KIDS}`, u.id, u.id);
    return NONE;
  }),
  payments: adminWrites(adminOnly, (u) => ({ received_by: u.id })),
  admissions: {
    read: adminOnly,
    update: adminOrNull,
    delete: adminOrNull,
    // The public application form – visitors can only create "pending" applications.
    insert: (u, row) =>
      isAdmin(u)
        ? row
        : {
            ...pick(row, [
              "applicant_name", "child_first_name", "child_last_name", "date_of_birth", "gender", "programme",
              "previous_school", "parent_name", "parent_email", "parent_phone", "relationship", "address", "additional_info",
            ]),
            status: "pending",
          },
  },
  announcements: adminWrites(authed, (u) => ({ created_by: u.id })),
  faqs: adminWrites((u) => (isAdmin(u) ? ALL : cond("is_published = 1"))),
  blog_posts: adminWrites((u) => (isAdmin(u) ? ALL : cond("is_published = 1")), (u) => ({ created_by: u.id })),
  gallery: adminWrites(() => ALL, (u) => ({ uploaded_by: u.id })),
  events: adminWrites(() => ALL, (u) => ({ created_by: u.id })),
  contact_messages: {
    read: adminOnly,
    update: adminOrNull,
    delete: adminOrNull,
    insert: (u, row) =>
      isAdmin(u) ? row : { ...pick(row, ["name", "email", "phone", "subject", "message"]), is_read: false },
  },
  assignments: staffWrites((u) => {
    if (isStaff(u)) return ALL;
    if (!u) return NONE;
    if (u.role === "parent")
      return cond(`class_id IN (SELECT class_id FROM students WHERE id IN ${KIDS})`, u.id, u.id);
    if (u.role === "student") return cond(`class_id IN (SELECT class_id FROM students WHERE profile_id = ?)`, u.id);
    return NONE;
  }),
  assignment_submissions: {
    read: parentChildRead("student_id"),
    update: (u) => (isStaff(u) ? ALL : u && u.role === "student" ? cond(`student_id IN ${MY_STUDENT} AND status != 'graded'`, u.id) : null),
    delete: staffOrNull,
    insert: (u, row, db) => {
      if (isStaff(u)) return row;
      if (!u || u.role !== "student") return null;
      if (!db.prepare("SELECT 1 FROM students WHERE id = ? AND profile_id = ?").get(row.student_id, u.id)) return null;
      return { ...pick(row, ["assignment_id", "student_id", "submitted_at"]), status: "submitted" };
    },
    updateCols: (u) => (isStaff(u) ? undefined : ["submitted_at", "status"]),
    checkUpdate: (u, values) => isStaff(u) || values.status === undefined || ["submitted", "late"].includes(values.status),
  },
  newsletter_subscriptions: {
    read: adminOnly,
    update: adminOrNull,
    delete: adminOrNull,
    insert: (u, row) => (isAdmin(u) ? row : { email: row.email, is_active: true }),
  },
  staff_invitations: adminWrites(adminOnly, (u) => ({ invited_by: u.id })),
  documents: adminWrites(
    (u) => (u ? ALL : cond("is_public = 1")),
    (u) => ({ uploaded_by: u.id }),
  ),
  parent_student_links: adminWrites((u) => {
    if (isStaff(u)) return ALL;
    if (u && u.role === "parent") return cond("parent_id = ?", u.id);
    return NONE;
  }),
};

// Columns hidden from people who should not see them.
function redact(table, row, user) {
  if (isStaff(user)) return row;
  if (table === "profiles" && (!user || row.id !== user.id)) {
    delete row.email; delete row.phone; delete row.role;
  }
  if (table === "teachers") {
    delete row.email; delete row.phone;
  }
  return row;
}

module.exports = { policies, redact, isAdmin, isStaff, ALL, NONE };
