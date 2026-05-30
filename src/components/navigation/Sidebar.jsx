import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, GraduationCap, BookOpen, ClipboardList,
  CalendarCheck, BarChart2, CreditCard, Bell, FileText, Image, Calendar,
  Clock, Settings, LogOut, Menu, X, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../common';
import { SCHOOL } from '../../constants';
import toast from 'react-hot-toast';

const ICON_MAP = {
  LayoutDashboard, Users, GraduationCap, BookOpen, ClipboardList,
  CalendarCheck, BarChart2, CreditCard, Bell, FileText, Image, Calendar,
  Clock, Settings,
};

const SidebarLink = ({ item, collapsed }) => {
  const Icon = ICON_MAP[item.icon] || LayoutDashboard;
  return (
    <NavLink
      to={item.path}
      end={item.path.split('/').length === 2}
      className={({ isActive }) =>
        `sidebar-link ${collapsed ? 'justify-center px-2' : ''} ${
          isActive
            ? 'bg-navy-800 text-white'
            : 'text-gray-400 hover:bg-navy-800/50 hover:text-white'
        }`
      }
      title={collapsed ? item.label : ''}
    >
      <Icon size={18} className="flex-shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
};

const Sidebar = ({ navItems, role }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
      toast.success('Signed out successfully');
    } catch {
      toast.error('Error signing out');
    }
  };

  const SidebarContent = () => (
    <div className="h-full flex flex-col bg-navy-950">
      {/* Logo */}
      <div className={`flex items-center gap-3 p-4 border-b border-white/10 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-9 h-9 bg-gold-600 rounded-sm flex items-center justify-center flex-shrink-0">
          <GraduationCap size={20} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="font-serif text-sm font-700 text-white leading-tight">{SCHOOL.name}</div>
            <div className="font-sans text-xs text-gold-500 capitalize">{role} Portal</div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="ml-auto hidden lg:flex p-1 text-gray-500 hover:text-white transition-colors"
        >
          <ChevronRight size={16} className={`transition-transform ${collapsed ? '' : 'rotate-180'}`} />
        </button>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {navItems.map((item) => (
          <SidebarLink key={item.path} item={item} collapsed={collapsed} />
        ))}
      </nav>

      {/* Profile + logout */}
      <div className="border-t border-white/10 p-3">
        {!collapsed && (
          <div className="flex items-center gap-3 px-2 py-3 mb-2">
            <Avatar src={profile?.avatar_url} name={profile?.full_name || user?.email} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-sans text-xs font-600 text-white truncate">{profile?.full_name || 'User'}</p>
              <p className="font-sans text-xs text-gray-500 truncate">{user?.email}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleSignOut}
          className={`sidebar-link text-gray-400 hover:bg-red-900/30 hover:text-red-400 w-full ${collapsed ? 'justify-center px-2' : ''}`}
          title={collapsed ? 'Sign Out' : ''}
        >
          <LogOut size={18} />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex flex-col transition-all duration-300 flex-shrink-0 ${collapsed ? 'w-16' : 'w-64'}`}>
        <SidebarContent />
      </aside>

      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2.5 bg-navy-900 text-white rounded-sm shadow-lg"
      >
        <Menu size={20} />
      </button>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/60 z-40"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="lg:hidden fixed left-0 top-0 bottom-0 w-72 z-50"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white z-10"
              >
                <X size={20} />
              </button>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
