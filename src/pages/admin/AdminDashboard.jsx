import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  GraduationCap,
  ClipboardList,
  CreditCard,
  TrendingUp,
  Bell,
  BookOpen,
  Calendar,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/common";
import { ADMIN_NAV, TEACHER_NAV } from "../../constants";
import { useAuth } from "../../context/AuthContext";
import {
  dashboardService,
  eventsService,
  blogService,
} from "../../services/supabaseService";
import { formatDate } from "../../utils/helpers";

const mockStats = {
  totalStudents: 1247,
  totalTeachers: 87,
  pendingAdmissions: 24,
  totalFees: 485000,
  collectedFees: 412000,
  feeCollection: 85,
};

const AdminDashboard = () => {
  const { isTeacher } = useAuth();
  const [stats, setStats] = useState(mockStats);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [latestPosts, setLatestPosts] = useState([]);

  useEffect(() => {
    dashboardService
      .getAdminStats()
      .then((data) => {
        if (data.totalStudents > 0) setStats(data);
      })
      .catch(() => {});

    const loadDashboardContent = async () => {
      try {
        const [events, posts] = await Promise.all([
          eventsService.getAll({ upcoming: true, limit: 4 }),
          blogService.getAll({ published: true, limit: 4 }),
        ]);
        setUpcomingEvents(events || []);
        setLatestPosts(posts || []);
      } catch (err) {
        console.error("Dashboard content load error:", err);
      }
    };

    loadDashboardContent();
  }, []);

  const recentActivity = [
    {
      text: "New admission application from Kwame Asante",
      time: "2 hours ago",
      type: "admission",
    },
    {
      text: "JHS 2A attendance recorded for today",
      time: "3 hours ago",
      type: "attendance",
    },
    {
      text: "Term 2 exam results uploaded for Primary 5",
      time: "5 hours ago",
      type: "results",
    },
    {
      text: "Fee payment received – Abena Mensah (JHS 1)",
      time: "6 hours ago",
      type: "payment",
    },
    {
      text: "New notice posted: School Closing Ceremony",
      time: "1 day ago",
      type: "notice",
    },
  ];

  const navItems = isTeacher ? TEACHER_NAV : ADMIN_NAV;
  const pageRole = isTeacher ? "teacher" : "admin";
  const pageTitle = isTeacher ? "Teacher Dashboard" : "Admin Dashboard";
  const greeting = isTeacher
    ? "Good morning, Teacher"
    : "Good morning, Administrator";
  const shouldShowAdminActions = !isTeacher;
  const dashboardCards = [
    {
      label: "Total Students",
      value: stats.totalStudents.toLocaleString(),
      icon: <Users size={20} />,
      color: "navy",
    },
    {
      label: "Teaching Staff",
      value: stats.totalTeachers.toLocaleString(),
      icon: <GraduationCap size={20} />,
      color: "gold",
    },
  ];
  if (shouldShowAdminActions) {
    dashboardCards.push(
      {
        label: "Pending Admissions",
        value: stats.pendingAdmissions.toLocaleString(),
        icon: <ClipboardList size={20} />,
        color: "blue",
      },
      {
        label: "Fee Collection",
        value: `${stats.feeCollection}%`,
        icon: <CreditCard size={20} />,
        color: "green",
      },
    );
  }

  const quickLinks = shouldShowAdminActions
    ? [
        {
          label: "Add Student",
          path: "/admin/students/new",
          icon: Users,
        },
        {
          label: "Add Teacher",
          path: "/admin/teachers/new",
          icon: GraduationCap,
        },
        {
          label: "Post Notice",
          path: "/admin/announcements/new",
          icon: Bell,
        },
        {
          label: "Record Fees",
          path: "/admin/fees",
          icon: CreditCard,
        },
        {
          label: "Upload Results",
          path: "/admin/results",
          icon: BookOpen,
        },
        {
          label: "Add Event",
          path: "/admin/events",
          icon: Calendar,
        },
      ]
    : [
        {
          label: "Post Notice",
          path: "/admin/announcements/new",
          icon: Bell,
        },
        {
          label: "Upload Results",
          path: "/admin/results",
          icon: BookOpen,
        },
        {
          label: "View Timetable",
          path: "/admin/timetable",
          icon: Calendar,
        },
      ];

  return (
    <DashboardLayout navItems={navItems} role={pageRole} title={pageTitle}>
      <div className="space-y-6">
        {/* Welcome bar */}
        <div className="bg-navy-900 text-white rounded-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl mb-1">{greeting}</h2>
            <p className="font-sans text-sm text-gray-400">
              Here's what's happening at Awutuman Preparatory School today.
            </p>
          </div>
          <div className="flex gap-3">
            {shouldShowAdminActions && (
              <Link to="/admin/admissions" className="btn-primary text-xs">
                Review Admissions
              </Link>
            )}
            <Link
              to="/admin/announcements"
              className="border border-white/30 text-white font-sans text-xs px-5 py-2.5 rounded-sm hover:bg-white/10 transition-colors"
            >
              Post Notice
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {dashboardCards.map((card) => (
            <StatCard
              key={card.label}
              label={card.label}
              value={card.value}
              icon={card.icon}
              color={card.color}
            />
          ))}
        </div>

        {/* Middle row */}
        <div
          className={
            shouldShowAdminActions
              ? "grid grid-cols-1 lg:grid-cols-3 gap-6"
              : "grid grid-cols-1 lg:grid-cols-2 gap-6"
          }
        >
          {shouldShowAdminActions && (
            <div className="dashboard-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-lg text-navy-900">
                  Fee Collection
                </h3>
                <TrendingUp size={16} className="text-green-500" />
              </div>
              <div className="mb-3">
                <div className="flex justify-between font-sans text-xs text-gray-500 mb-1">
                  <span>Collected</span>
                  <span>{stats.feeCollection}%</span>
                </div>
                <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-navy-800 rounded-full transition-all"
                    style={{ width: `${stats.feeCollection}%` }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-green-50 p-3 rounded-sm">
                  <p className="font-sans text-xs text-gray-500">Collected</p>
                  <p className="font-serif text-lg text-navy-900">
                    GHS {(stats.collectedFees / 1000).toFixed(0)}K
                  </p>
                </div>
                <div className="bg-red-50 p-3 rounded-sm">
                  <p className="font-sans text-xs text-gray-500">Outstanding</p>
                  <p className="font-serif text-lg text-navy-900">
                    GHS{" "}
                    {((stats.totalFees - stats.collectedFees) / 1000).toFixed(
                      0,
                    )}
                    K
                  </p>
                </div>
              </div>
              <Link
                to="/admin/fees"
                className="mt-4 block text-center font-sans text-xs text-navy-700 hover:text-gold-600 transition-colors"
              >
                View Fee Details →
              </Link>
            </div>
          )}

          {/* Quick links */}
          <div className="dashboard-card">
            <h3 className="font-serif text-lg text-navy-900 mb-4">
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {quickLinks.map(({ label, path, icon: Icon }) => (
                <Link
                  key={path}
                  to={path}
                  className="flex items-center gap-2 p-3 bg-gray-50 border border-gray-200 rounded-sm hover:bg-navy-50 hover:border-navy-200 transition-all font-sans text-xs text-navy-800 font-500"
                >
                  <Icon size={14} className="text-gold-600" />
                  {label}
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming events */}
          <div className="dashboard-card">
            <h3 className="font-serif text-lg text-navy-900 mb-4">
              Upcoming Events
            </h3>
            <div className="space-y-3">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0 last:pb-0"
                  >
                    <div className="bg-navy-900 text-white text-center px-2 py-1.5 rounded-sm min-w-[44px]">
                      <div className="font-serif text-sm leading-tight">
                        {new Date(event.date).getDate()}
                      </div>
                      <div className="font-sans text-xs">
                        {new Date(event.date).toLocaleString("en", {
                          month: "short",
                        })}
                      </div>
                    </div>
                    <div>
                      <p className="font-sans text-xs font-600 text-navy-900">
                        {event.title}
                      </p>
                      <p className="font-sans text-xs text-gray-400">
                        {event.location}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="font-sans text-sm text-gray-500">
                  No upcoming events found.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Bottom row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent activity */}
          <div className="dashboard-card">
            <h3 className="font-serif text-lg text-navy-900 mb-4">
              Recent Activity
            </h3>
            <div className="space-y-4">
              {recentActivity.map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-gold-500 mt-1.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-sans text-sm text-navy-800">
                      {item.text}
                    </p>
                    <p className="font-sans text-xs text-gray-400 mt-0.5">
                      {item.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Latest news */}
          <div className="dashboard-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg text-navy-900">Latest Posts</h3>
              <Link
                to="/admin/blog"
                className="font-sans text-xs text-navy-700 hover:text-gold-600 transition-colors"
              >
                Manage →
              </Link>
            </div>
            <div className="space-y-3">
              {latestPosts.length > 0 ? (
                latestPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-0 last:pb-0"
                  >
                    <img
                      src={post.image}
                      alt={post.title}
                      className="w-14 h-10 object-cover rounded-sm flex-shrink-0"
                    />
                    <div>
                      <p className="font-sans text-xs font-600 text-navy-900 leading-snug">
                        {post.title}
                      </p>
                      <p className="font-sans text-xs text-gray-400 mt-0.5">
                        {formatDate(post.published_at)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="font-sans text-sm text-gray-500">
                  No recent posts found.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
