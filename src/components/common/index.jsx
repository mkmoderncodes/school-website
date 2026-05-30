import React from 'react';
import { getInitials } from '../../utils/helpers';

export const Badge = ({ children, variant = 'default', className = '' }) => {
  const variants = {
    default: 'bg-gray-100 text-gray-700',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-yellow-100 text-yellow-700',
    danger: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
    navy: 'bg-navy-100 text-navy-800',
    gold: 'bg-gold-100 text-gold-800',
  };
  return (
    <span className={`badge ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

export const Spinner = ({ size = 'md', className = '' }) => {
  const sizes = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return (
    <div className={`animate-spin rounded-full border-2 border-gray-200 border-t-navy-800 ${sizes[size]} ${className}`} />
  );
};

export const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-white">
    <div className="text-center">
      <Spinner size="lg" className="mx-auto mb-4" />
      <p className="font-sans text-sm text-gray-400">Loading...</p>
    </div>
  </div>
);

export const Avatar = ({ src, name, size = 'md', className = '' }) => {
  const sizes = {
    xs: 'h-6 w-6 text-xs',
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-20 w-20 text-xl',
    '2xl': 'h-28 w-28 text-2xl',
  };
  return src ? (
    <img
      src={src}
      alt={name || 'Avatar'}
      className={`rounded-full object-cover ${sizes[size]} ${className}`}
    />
  ) : (
    <div className={`rounded-full bg-navy-800 text-white font-serif font-600 flex items-center justify-center flex-shrink-0 ${sizes[size]} ${className}`}>
      {getInitials(name)}
    </div>
  );
};

export const EmptyState = ({ icon, title, message, action }) => (
  <div className="flex flex-col items-center justify-center py-20 text-center px-4">
    {icon && <div className="text-gray-300 mb-4">{icon}</div>}
    <h3 className="font-serif text-xl text-gray-500 mb-2">{title}</h3>
    {message && <p className="font-sans text-sm text-gray-400 max-w-xs">{message}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const SectionLoader = ({ rows = 3 }) => (
  <div className="space-y-4">
    {[...Array(rows)].map((_, i) => (
      <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
    ))}
  </div>
);

export const StatCard = ({ label, value, icon, trend, color = 'navy' }) => {
  const colors = {
    navy: 'bg-navy-900 text-white',
    gold: 'bg-gold-600 text-white',
    green: 'bg-green-600 text-white',
    blue: 'bg-blue-600 text-white',
    red: 'bg-red-600 text-white',
  };
  return (
    <div className="dashboard-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-sans text-xs text-gray-500 uppercase tracking-widest mb-2">{label}</p>
          <p className="font-serif text-3xl text-navy-900">{value}</p>
          {trend && (
            <p className={`font-sans text-xs mt-1 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend >= 0 ? '+' : ''}{trend}% from last term
            </p>
          )}
        </div>
        {icon && (
          <div className={`p-3 rounded-sm ${colors[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};

export const AlertMessage = ({ type = 'info', message, onClose }) => {
  const styles = {
    info: 'bg-blue-50 border-blue-300 text-blue-800',
    success: 'bg-green-50 border-green-300 text-green-800',
    warning: 'bg-yellow-50 border-yellow-300 text-yellow-800',
    error: 'bg-red-50 border-red-300 text-red-800',
  };
  return (
    <div className={`border rounded-sm p-4 font-sans text-sm flex items-start justify-between gap-3 ${styles[type]}`}>
      <span>{message}</span>
      {onClose && (
        <button onClick={onClose} className="flex-shrink-0 font-bold text-lg leading-none opacity-60 hover:opacity-100">×</button>
      )}
    </div>
  );
};
