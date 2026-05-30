import React from 'react';
import { motion } from 'framer-motion';

const variants = {
  primary: 'bg-gold-600 text-white hover:bg-gold-700 border-2 border-gold-600 hover:border-gold-700',
  secondary: 'bg-navy-900 text-white hover:bg-navy-800 border-2 border-navy-900',
  outline: 'bg-transparent text-navy-900 border-2 border-navy-900 hover:bg-navy-900 hover:text-white',
  outlineWhite: 'bg-transparent text-white border-2 border-white hover:bg-white hover:text-navy-900',
  ghost: 'bg-transparent text-navy-800 hover:bg-gray-100 border-2 border-transparent',
  danger: 'bg-red-600 text-white hover:bg-red-700 border-2 border-red-600',
};

const sizes = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-6 py-3 text-sm',
  lg: 'px-8 py-3.5 text-sm',
  xl: 'px-10 py-4 text-base',
};

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  fullWidth = false,
  icon,
  iconRight,
  onClick,
  type = 'button',
  ...props
}) => {
  return (
    <motion.button
      whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
      whileTap={{ scale: disabled || loading ? 1 : 0.98 }}
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2 font-sans font-500
        tracking-wide uppercase rounded-sm transition-all duration-300
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Processing...
        </span>
      ) : (
        <>
          {icon && <span className="flex-shrink-0">{icon}</span>}
          {children}
          {iconRight && <span className="flex-shrink-0">{iconRight}</span>}
        </>
      )}
    </motion.button>
  );
};

export default Button;
