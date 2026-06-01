import React, { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout";
import ProtectedRoute from "./ProtectedRoute";
import { PageLoader } from "../components/common";
import { USER_ROLES } from "../constants";

// ─── Public pages ─────────────────────────────────────────────────────────────
const HomePage = lazy(() => import("../pages/public/HomePage"));
const AboutPage = lazy(() => import("../pages/public/AboutPage"));
const AcademicsPage = lazy(() => import("../pages/public/AcademicsPage"));
const AdmissionsPage = lazy(() => import("../pages/public/AdmissionsPage"));
const GalleryPage = lazy(() => import("../pages/public/GalleryPage"));
const LoginPage = lazy(() => import("../pages/public/LoginPage"));
const SignUpPage = lazy(() => import("../pages/public/SignUpPage"));
const ForgotPasswordPage = lazy(
  () => import("../pages/public/ForgotPasswordPage"),
);
const ResetPasswordPage = lazy(
  () => import("../pages/public/ResetPasswordPage"),
);
const NewsPage = lazy(() =>
  import("../pages/public/NewsPage").then((m) => ({ default: m.NewsPage })),
);
const NewsDetailPage = lazy(() =>
  import("../pages/public/NewsPage").then((m) => ({
    default: m.NewsDetailPage,
  })),
);
const EventsPage = lazy(() =>
  import("../pages/public/OtherPages").then((m) => ({ default: m.EventsPage })),
);
const StaffPage = lazy(() =>
  import("../pages/public/OtherPages").then((m) => ({ default: m.StaffPage })),
);
const FAQPage = lazy(() =>
  import("../pages/public/OtherPages").then((m) => ({ default: m.FAQPage })),
);
const ContactPage = lazy(() =>
  import("../pages/public/OtherPages").then((m) => ({
    default: m.ContactPage,
  })),
);

// ─── Admin pages ──────────────────────────────────────────────────────────────
const AdminDashboard = lazy(() => import("../pages/admin/AdminDashboard"));
const AdminStudents = lazy(() => import("../pages/admin/AdminStudents"));
const AdminResults = lazy(() => import("../pages/admin/AdminResults"));
const AdminAttendance = lazy(() => import("../pages/admin/AdminAttendance"));
const AdminClasses = lazy(() => import("../pages/admin/AdminClasses"));
const AdminSettings = lazy(() => import("../pages/admin/AdminSettings"));
const AdminAdmissions = lazy(() =>
  import("../pages/admin/AdminSubPages").then((m) => ({
    default: m.AdminAdmissions,
  })),
);
const AdminFees = lazy(() =>
  import("../pages/admin/AdminSubPages").then((m) => ({
    default: m.AdminFees,
  })),
);
const AdminBlog = lazy(() =>
  import("../pages/admin/AdminSubPages").then((m) => ({
    default: m.AdminBlog,
  })),
);
const AdminGallery = lazy(() =>
  import("../pages/admin/AdminSubPages").then((m) => ({
    default: m.AdminGallery,
  })),
);
const AdminTeachers = lazy(() =>
  import("../pages/admin/AdminMorePages").then((m) => ({
    default: m.AdminTeachers,
  })),
);
const AdminAnnouncements = lazy(() =>
  import("../pages/admin/AdminMorePages").then((m) => ({
    default: m.AdminAnnouncements,
  })),
);
const AdminEvents = lazy(() =>
  import("../pages/admin/AdminMorePages").then((m) => ({
    default: m.AdminEvents,
  })),
);
const AdminTimetable = lazy(() =>
  import("../pages/admin/AdminMorePages").then((m) => ({
    default: m.AdminTimetable,
  })),
);

// ─── Parent pages ─────────────────────────────────────────────────────────────
const ParentDashboard = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentDashboard,
  })),
);
const ParentAttendance = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentAttendance,
  })),
);
const ParentResults = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentResults,
  })),
);
const ParentFees = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentFees,
  })),
);
const ParentHomework = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentHomework,
  })),
);
const ParentTimetable = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentTimetable,
  })),
);
const ParentNotices = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentNotices,
  })),
);
const ParentReportCards = lazy(() =>
  import("../pages/parent/ParentPages").then((m) => ({
    default: m.ParentReportCards,
  })),
);

// ─── Student pages ────────────────────────────────────────────────────────────
const StudentDashboard = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentDashboard,
  })),
);
const StudentSubjects = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentSubjects,
  })),
);
const StudentAssignments = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentAssignments,
  })),
);
const StudentResults = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentResults,
  })),
);
const StudentAttendance = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentAttendance,
  })),
);
const StudentTimetable = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentTimetable,
  })),
);
const StudentNotices = lazy(() =>
  import("../pages/student/StudentPages").then((m) => ({
    default: m.StudentNotices,
  })),
);

// ─── 404 / Unauthorized ───────────────────────────────────────────────────────
const NotFoundPage = () => (
  <PublicLayout>
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <p className="font-sans text-xs text-gold-600 uppercase tracking-widest mb-4">
        Error 404
      </p>
      <h1 className="font-serif text-8xl text-gray-200 mb-4">404</h1>
      <h2 className="font-serif text-3xl text-navy-900 mb-4">Page Not Found</h2>
      <p className="font-sans text-gray-500 mb-8 max-w-md">
        The page you are looking for does not exist or has been moved.
      </p>
      <a href="/" className="btn-primary">
        Return to Home
      </a>
    </div>
  </PublicLayout>
);

const UnauthorizedPage = () => (
  <PublicLayout>
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <p className="font-sans text-xs text-red-500 uppercase tracking-widest mb-4">
        Error 403
      </p>
      <h1 className="font-serif text-8xl text-gray-200 mb-4">403</h1>
      <h2 className="font-serif text-3xl text-navy-900 mb-4">Access Denied</h2>
      <p className="font-sans text-gray-500 mb-8 max-w-md">
        You do not have permission to view this page. Please sign in with an
        account that has the required access level.
      </p>
      <a href="/login" className="btn-primary">
        Go to Sign In
      </a>
    </div>
  </PublicLayout>
);

const ADMIN_ROLES = [USER_ROLES.ADMIN, USER_ROLES.TEACHER];

const AppRoutes = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      {/* ── Public ─────────────────────────────────────────────────────── */}
      <Route
        path="/"
        element={
          <PublicLayout>
            <HomePage />
          </PublicLayout>
        }
      />
      <Route
        path="/about"
        element={
          <PublicLayout>
            <AboutPage />
          </PublicLayout>
        }
      />
      <Route
        path="/academics"
        element={
          <PublicLayout>
            <AcademicsPage />
          </PublicLayout>
        }
      />
      <Route
        path="/academics/:slug"
        element={
          <PublicLayout>
            <AcademicsPage />
          </PublicLayout>
        }
      />
      <Route
        path="/admissions"
        element={
          <PublicLayout>
            <AdmissionsPage />
          </PublicLayout>
        }
      />
      <Route
        path="/gallery"
        element={
          <PublicLayout>
            <GalleryPage />
          </PublicLayout>
        }
      />
      <Route
        path="/news"
        element={
          <PublicLayout>
            <NewsPage />
          </PublicLayout>
        }
      />
      <Route
        path="/news/:slug"
        element={
          <PublicLayout>
            <NewsDetailPage />
          </PublicLayout>
        }
      />
      <Route
        path="/events"
        element={
          <PublicLayout>
            <EventsPage />
          </PublicLayout>
        }
      />
      <Route
        path="/staff"
        element={
          <PublicLayout>
            <StaffPage />
          </PublicLayout>
        }
      />
      <Route
        path="/faq"
        element={
          <PublicLayout>
            <FAQPage />
          </PublicLayout>
        }
      />
      <Route
        path="/contact"
        element={
          <PublicLayout>
            <ContactPage />
          </PublicLayout>
        }
      />

      {/* ── Auth ───────────────────────────────────────────────────────── */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignUpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />

      {/* ── Admin ──────────────────────────────────────────────────────── */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminStudents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students/new"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminStudents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/teachers"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminTeachers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/teachers/new"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminTeachers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/classes"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminClasses />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/admissions"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminAdmissions />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/attendance"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminAttendance />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/results"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/fees"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminFees />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminAnnouncements />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/announcements/new"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminAnnouncements />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/blog"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminBlog />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/gallery"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminGallery />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/events"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminEvents />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/timetable"
        element={
          <ProtectedRoute allowedRoles={ADMIN_ROLES}>
            <AdminTimetable />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]}>
            <AdminSettings />
          </ProtectedRoute>
        }
      />

      {/* ── Parent ─────────────────────────────────────────────────────── */}
      <Route
        path="/parent"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/children"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/attendance"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentAttendance />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/results"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/fees"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentFees />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/homework"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentHomework />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/timetable"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentTimetable />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/notices"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentNotices />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/reports"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.PARENT]}>
            <ParentReportCards />
          </ProtectedRoute>
        }
      />

      {/* ── Student ────────────────────────────────────────────────────── */}
      <Route
        path="/student"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/subjects"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentSubjects />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/assignments"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentAssignments />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/results"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentResults />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/attendance"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentAttendance />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/timetable"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentTimetable />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/notices"
        element={
          <ProtectedRoute allowedRoles={[USER_ROLES.STUDENT]}>
            <StudentNotices />
          </ProtectedRoute>
        }
      />

      {/* ── Fallback ───────────────────────────────────────────────────── */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  </Suspense>
);

export default AppRoutes;
