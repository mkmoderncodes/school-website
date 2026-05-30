import React from "react";
import { motion } from "framer-motion";
import Sidebar from "../components/navigation/Sidebar";
import { Bell, Search } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Avatar } from "../components/common";

const DashboardLayout = ({ children, navItems, role, title }) => {
  const { profile, user } = useAuth();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar navItems={navItems} role={role} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-4">
            <div className="lg:hidden w-8" />{" "}
            {/* Spacer for mobile menu button */}
            {title && (
              <h1 className="font-serif text-xl text-navy-900 hidden sm:block">
                {title}
              </h1>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 bg-gray-100 rounded-sm px-3 py-2">
              <Search size={14} className="text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                className="bg-transparent font-sans text-sm text-gray-700 outline-none w-40 placeholder-gray-400"
              />
            </div>

            <button className="relative p-2 text-gray-500 hover:text-navy-900 hover:bg-gray-100 rounded-sm transition-colors">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-gold-500 rounded-full" />
            </button>

            <div className="flex items-center gap-2.5">
              <Avatar
                src={profile?.avatar_url}
                name={profile?.full_name || user?.email}
                size="sm"
              />
              <div className="hidden md:block">
                <p className="font-sans text-xs font-600 text-navy-900">
                  {profile?.full_name || "User"}
                </p>
                <p className="font-sans text-xs text-gray-400 capitalize">
                  {role}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <motion.main
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex-1 overflow-y-auto p-6"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
};

export default DashboardLayout;
