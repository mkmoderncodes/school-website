import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { SCHOOL } from '../constants';

const AuthLayout = ({ children, title, subtitle }) => (
  <div className="min-h-screen bg-gray-50 flex">
    {/* Left panel */}
    <div className="hidden lg:flex lg:w-1/2 xl:w-2/5 bg-navy-950 flex-col justify-between p-12 relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1200&q=80')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div className="relative z-10">
        <Link to="/" className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/10 rounded-sm flex items-center justify-center">
            <GraduationCap className="text-gold-500" size={26} />
          </div>
          <div>
            <div className="font-serif text-xl font-700 text-white">{SCHOOL.name}</div>
            {SCHOOL.founded && <div className="font-sans text-xs text-gold-500 tracking-widest uppercase">Est. {SCHOOL.founded}</div>}
          </div>
        </Link>
      </div>

      <div className="relative z-10">
        <blockquote className="mb-8">
          <p className="font-display text-3xl text-white italic leading-relaxed mb-4">
            "{SCHOOL.motto}"
          </p>
          <div className="w-12 h-0.5 bg-gold-600" />
        </blockquote>
        <p className="font-sans text-sm text-gray-400 leading-relaxed">
          {SCHOOL.tagline}
        </p>
      </div>

      <div className="relative z-10">
        <p className="font-sans text-xs text-gray-600">
          © {new Date().getFullYear()} {SCHOOL.name}
        </p>
      </div>
    </div>

    {/* Right panel */}
    <div className="flex-1 flex items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md"
      >
        <div className="lg:hidden flex items-center gap-3 mb-8">
          <div className="w-10 h-10 bg-navy-900 rounded-sm flex items-center justify-center">
            <GraduationCap className="text-gold-500" size={20} />
          </div>
          <div className="font-serif text-lg text-navy-900">{SCHOOL.name}</div>
        </div>

        <div className="mb-8">
          <h1 className="font-serif text-3xl text-navy-900 mb-2">{title}</h1>
          {subtitle && <p className="font-sans text-sm text-gray-500">{subtitle}</p>}
        </div>

        {children}

        <div className="mt-8 text-center">
          <Link to="/" className="font-sans text-xs text-gray-400 hover:text-navy-700 transition-colors">
            ← Back to main website
          </Link>
        </div>
      </motion.div>
    </div>
  </div>
);

export default AuthLayout;
