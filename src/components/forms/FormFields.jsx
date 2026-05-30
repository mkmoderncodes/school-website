import React from "react";

export const Input = ({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  required,
  disabled,
  className = "",
  hint,
  icon,
  autoComplete,
  ...props
}) => (
  <div className={`mb-4 ${className}`}>
    {label && (
      <label htmlFor={name} className="label-field">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
    )}
    <div className="relative">
      {icon && (
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
          {icon}
        </div>
      )}
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        required={required}
        autoComplete={
          autoComplete ||
          (type === "email"
            ? "email"
            : type === "tel"
              ? "tel"
              : type === "password"
                ? "current-password"
                : "off")
        }
        className={`
          input-field
          ${icon ? "pl-10" : ""}
          ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500" : ""}
          ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}
        `}
        {...props}
      />
    </div>
    {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export const Select = ({
  label,
  name,
  value,
  onChange,
  onBlur,
  error,
  required,
  disabled,
  options = [],
  placeholder = "Select an option",
  className = "",
  ...props
}) => (
  <div className={`mb-4 ${className}`}>
    {label && (
      <label htmlFor={name} className="label-field">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
    )}
    <select
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      required={required}
      autoComplete="off"
      className={`
        input-field appearance-none bg-white
        ${error ? "border-red-400" : ""}
        ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}
      `}
      {...props}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt.value ?? opt} value={opt.value ?? opt}>
          {opt.label ?? opt}
        </option>
      ))}
    </select>
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export const Textarea = ({
  label,
  name,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  required,
  disabled,
  rows = 4,
  className = "",
  ...props
}) => (
  <div className={`mb-4 ${className}`}>
    {label && (
      <label htmlFor={name} className="label-field">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
    )}
    <textarea
      id={name}
      name={name}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      required={required}
      rows={rows}
      className={`
        input-field resize-none
        ${error ? "border-red-400" : ""}
        ${disabled ? "bg-gray-100 cursor-not-allowed" : ""}
      `}
      {...props}
    />
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export const Checkbox = ({
  label,
  name,
  checked,
  onChange,
  error,
  className = "",
}) => (
  <div className={`flex items-start gap-3 ${className}`}>
    <input
      id={name}
      name={name}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="mt-1 h-4 w-4 rounded border-gray-300 text-navy-700 focus:ring-navy-600"
    />
    {label && (
      <label
        htmlFor={name}
        className="font-sans text-sm text-gray-700 cursor-pointer"
      >
        {label}
      </label>
    )}
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);

export const FileInput = ({
  label,
  name,
  onChange,
  accept,
  error,
  required,
  hint,
  className = "",
}) => (
  <div className={`mb-4 ${className}`}>
    {label && (
      <label htmlFor={name} className="label-field">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
    )}
    <input
      id={name}
      name={name}
      type="file"
      accept={accept}
      onChange={onChange}
      required={required}
      className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-sm file:border-0 file:text-xs file:font-600 file:bg-navy-900 file:text-white hover:file:bg-navy-800 cursor-pointer border border-gray-300 rounded-sm p-2"
    />
    {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
);
