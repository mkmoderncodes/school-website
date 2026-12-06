import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, ChevronDown, Phone, GraduationCap } from 'lucide-react';
import { useScrollPosition } from '../../hooks';
import { SCHOOL, NAV_LINKS } from '../../constants';
import { useAuth } from '../../context/AuthContext';

const DropdownMenu = ({ items, isOpen }) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.15 }}
        className="absolute top-full left-0 mt-2 w-56 bg-white shadow-xl border border-gray-100 rounded-sm z-50 overflow-hidden"
      >
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className="block px-5 py-3 font-sans text-sm text-navy-800 hover:bg-navy-50 hover:text-gold-700 transition-colors border-b border-gray-50 last:border-0"
          >
            {item.label}
          </NavLink>
        ))}
      </motion.div>
    )}
  </AnimatePresence>
);

const Navbar = () => {
  const { scrolled } = useScrollPosition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const { user, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  return (
    <>
      {/* Top bar */}
      <div className="hidden md:block bg-navy-950 text-white py-2 px-4">
        <div className="container-max flex items-center justify-between">
          <div className="flex items-center gap-6">
            <a href={`tel:${SCHOOL.phone[0]}`} className="flex items-center gap-1.5 font-sans text-xs text-gray-300 hover:text-gold-400 transition-colors">
              <Phone size={12} /> {SCHOOL.phone[0]}
            </a>
            {SCHOOL.email && (
              <a href={`mailto:${SCHOOL.email}`} className="font-sans text-xs text-gray-300 hover:text-gold-400 transition-colors">
                {SCHOOL.email}
              </a>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="font-sans text-xs text-gray-400">{SCHOOL.officeHours.weekdays}</span>
            {user ? (
              <button
                onClick={() => navigate(getDashboardPath())}
                className="font-sans text-xs text-gold-400 hover:text-gold-300 transition-colors"
              >
                My Dashboard →
              </button>
            ) : (
              <Link to="/login" className="font-sans text-xs text-gold-400 hover:text-gold-300 transition-colors">
                Portal Login →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Main navbar */}
      <header className={`sticky top-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white shadow-lg' : 'bg-white'}`}>
        <nav className="container-max flex items-center justify-between h-20 px-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 flex-shrink-0">
            <div className="w-12 h-12 bg-navy-900 rounded-sm flex items-center justify-center">
              <GraduationCap className="text-gold-500" size={26} />
            </div>
            <div>
              <div className="font-serif text-lg font-700 text-navy-900 leading-tight">{SCHOOL.name}</div>
              <div className="font-sans text-xs text-gold-600 tracking-widest uppercase">Excellence in Education</div>
            </div>
          </Link>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <div
                key={link.path}
                className="relative"
                onMouseEnter={() => link.children && setActiveDropdown(link.path)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                {link.children ? (
                  <button className="nav-link flex items-center gap-1 px-3 py-2 rounded-sm hover:bg-gray-50">
                    {link.label}
                    <ChevronDown size={14} className={`transition-transform ${activeDropdown === link.path ? 'rotate-180' : ''}`} />
                  </button>
                ) : (
                  <NavLink
                    to={link.path}
                    className={({ isActive }) =>
                      `nav-link px-3 py-2 rounded-sm hover:bg-gray-50 block ${isActive ? 'text-gold-600' : ''}`
                    }
                  >
                    {link.label}
                  </NavLink>
                )}
                {link.children && (
                  <DropdownMenu items={link.children} isOpen={activeDropdown === link.path} />
                )}
              </div>
            ))}
          </div>

          {/* CTA */}
          <div className="hidden lg:flex items-center gap-3">
            <Link to="/admissions" className="btn-primary text-xs px-6 py-3">
              Apply Now
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="lg:hidden p-2 text-navy-900 hover:text-gold-600 transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </nav>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-white border-t border-gray-100 overflow-hidden"
            >
              <div className="px-4 py-4 space-y-1">
                {NAV_LINKS.map((link) => (
                  <div key={link.path}>
                    <NavLink
                      to={link.path}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `block px-4 py-3 font-sans text-sm font-500 rounded-sm transition-colors ${
                          isActive ? 'text-gold-600 bg-gold-50' : 'text-navy-800 hover:bg-gray-50'
                        }`
                      }
                    >
                      {link.label}
                    </NavLink>
                    {link.children && (
                      <div className="ml-4 mt-1 space-y-1">
                        {link.children.map((child) => (
                          <NavLink
                            key={child.path}
                            to={child.path}
                            onClick={() => setMobileOpen(false)}
                            className="block px-4 py-2 font-sans text-xs text-gray-600 hover:text-gold-600 transition-colors"
                          >
                            {child.label}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                <div className="pt-3 border-t border-gray-100">
                  <Link to="/admissions" onClick={() => setMobileOpen(false)} className="btn-primary w-full text-center text-xs py-3">
                    Apply for Admission
                  </Link>
                </div>
                {!user ? (
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="block text-center py-3 font-sans text-sm text-navy-700 hover:text-gold-600">
                    Portal Login
                  </Link>
                ) : (
                  <button onClick={() => { navigate(getDashboardPath()); setMobileOpen(false); }} className="w-full text-center py-3 font-sans text-sm text-navy-700 hover:text-gold-600">
                    My Dashboard →
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
};

export default Navbar;
