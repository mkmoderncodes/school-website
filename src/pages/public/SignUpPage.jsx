import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, UserPlus, CheckCircle } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import { Input } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import toast from "react-hot-toast";

const ROLE_OPTIONS = [
  {
    value: "parent",
    label: "Parent / Guardian",
    description:
      "Access your child's academic records, attendance, fees and notices.",
  },
  {
    value: "student",
    label: "Student",
    description:
      "View your timetable, assignments, results and school notices.",
  },
];

const initialForm = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
  confirm_password: "",
  role: "parent",
};

const validate = (values) => {
  const errors = {};
  if (!values.full_name.trim()) errors.full_name = "Full name is required";
  if (!values.email || !/\S+@\S+\.\S+/.test(values.email))
    errors.email = "A valid email address is required";
  if (!values.phone.trim()) errors.phone = "Phone number is required";
  if (!values.password || values.password.length < 8)
    errors.password = "Password must be at least 8 characters";
  if (values.password !== values.confirm_password)
    errors.confirm_password = "Passwords do not match";
  if (!values.role) errors.role = "Please select your role";
  return errors;
};

const SignUpPage = () => {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!isSupabaseConfigured) {
      toast.error(
        "Supabase is not configured yet. Add the keys to your environment variables.",
        { duration: 8000 },
      );
      return;
    }

    setLoading(true);
    try {
      const { data: signUpData, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.full_name,
            phone: form.phone,
            role: form.role,
          },
        },
      });

      if (error) throw error;

      // Profile fields are created by the DB trigger from signup metadata.

      // When Supabase does not require email confirmation it signs the user in
      // straight away; otherwise they must click the emailed link first.
      if (signUpData?.session) {
        toast.success("Account created! Welcome.");
        navigate("/");
        return;
      }
      setSuccess(true);
      toast.success(
        "Account created! Please check your email to verify your account.",
      );
    } catch (err) {
      const message = err.message?.includes("already registered")
        ? "An account with this email already exists. Please log in instead."
        : err.message || "Registration failed. Please try again.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <AuthLayout
        title="Check Your Email"
        subtitle="One last step before you get started"
      >
        <div className="text-center py-4">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle size={40} className="text-green-600" />
          </div>
          <h3 className="font-serif text-2xl text-navy-900 mb-3">
            Registration Successful
          </h3>
          <p className="font-sans text-sm text-gray-500 leading-relaxed mb-6">
            We've sent a verification link to <strong>{form.email}</strong>.
            Click the link in your email to activate your account, then sign in.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => navigate("/login")}
              className="btn-primary w-full justify-center"
            >
              Go to Sign In
            </button>
            <p className="font-sans text-xs text-gray-400">
              Didn't receive the email?{" "}
              <button
                onClick={async () => {
                  await supabase.auth.resend({
                    type: "signup",
                    email: form.email,
                  });
                  toast.success("Verification email resent.");
                }}
                className="text-gold-700 hover:underline"
              >
                Resend it
              </button>
            </p>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Create an Account"
      subtitle="Register to access your school portal"
    >
      {/* Role selector */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        {ROLE_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setForm((prev) => ({ ...prev, role: option.value }))}
            className={`p-4 rounded-sm border-2 text-left transition-all ${
              form.role === option.value
                ? "border-navy-800 bg-navy-50"
                : "border-gray-200 hover:border-gray-300"
            }`}
          >
            <div
              className={`w-3 h-3 rounded-full mb-2 ${
                form.role === option.value ? "bg-navy-800" : "bg-gray-300"
              }`}
            />
            <p className="font-sans text-xs font-semibold text-navy-900">
              {option.label}
            </p>
            <p className="font-sans text-xs text-gray-400 mt-1 leading-relaxed">
              {option.description}
            </p>
          </button>
        ))}
      </div>
      {errors.role && (
        <p className="text-xs text-red-500 -mt-4 mb-4">{errors.role}</p>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <Input
          label="Full Name"
          name="full_name"
          value={form.full_name}
          onChange={handleChange}
          error={errors.full_name}
          required
          placeholder="Your full name"
        />
        <Input
          label="Email Address"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          required
          placeholder="email@example.com"
        />
        <Input
          label="Phone Number"
          name="phone"
          type="tel"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
          required
          placeholder="+233 XX XXX XXXX"
        />

        {/* Password */}
        <div className="mb-4">
          <label className="label-field">
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              value={form.password}
              autoComplete="new-password"
              onChange={handleChange}
              placeholder="Minimum 8 characters"
              className={`input-field pr-10 ${errors.password ? "border-red-400" : ""}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-xs text-red-500">{errors.password}</p>
          )}
        </div>

        {/* Confirm password */}
        <div className="mb-6">
          <label className="label-field">
            Confirm Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              id="confirm_password"
              type={showConfirm ? "text" : "password"}
              name="confirm_password"
              value={form.confirm_password}
              autoComplete="new-password"
              onChange={handleChange}
              placeholder="Repeat your password"
              className={`input-field pr-10 ${errors.confirm_password ? "border-red-400" : ""}`}
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.confirm_password && (
            <p className="mt-1 text-xs text-red-500">
              {errors.confirm_password}
            </p>
          )}
        </div>

        <Button
          type="submit"
          loading={loading}
          fullWidth
          size="lg"
          icon={<UserPlus size={16} />}
        >
          Create Account
        </Button>

        <p className="font-sans text-xs text-gray-400 text-center mt-3 leading-relaxed">
          By registering you agree to our{" "}
          <Link to="#" className="text-navy-700 hover:underline">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link to="#" className="text-navy-700 hover:underline">
            Terms of Use
          </Link>
          .
        </p>
      </form>

      <div className="mt-6 text-center">
        <p className="font-sans text-sm text-gray-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-gold-700 font-semibold hover:underline"
          >
            Sign In
          </Link>
        </p>
      </div>

      {/* Admin note */}
      <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-sm">
        <p className="font-sans text-xs text-amber-700">
          <strong>Note for staff:</strong> Teacher and Admin accounts are
          created by the school administrator. Please contact the school office
          if you need staff access.
        </p>
      </div>
    </AuthLayout>
  );
};

export default SignUpPage;
