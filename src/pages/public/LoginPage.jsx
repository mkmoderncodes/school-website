import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import { Input } from "../../components/forms/FormFields";
import Button from "../../components/ui/Button";
import { useAuth } from "../../context/AuthContext";
import toast from "react-hot-toast";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const { signIn, getDashboardPath } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!email || !/\S+@\S+\.\S+/.test(email))
      e.email = "Valid email is required";
    if (!password || password.length < 6)
      e.password = "Password must be at least 6 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Welcome back!");
      navigate(getDashboardPath());
    } catch (err) {
      const msg = err.message?.includes("Invalid login")
        ? "Invalid email or password."
        : err.message || "Login failed. Please try again.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to your portal to continue"
    >
      <form onSubmit={handleSubmit} noValidate>
        <Input
          label="Email Address"
          name="email"
          type="email"
          value={email}
          autoComplete="email"
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((p) => ({ ...p, email: "" }));
          }}
          error={errors.email}
          required
          placeholder="your@email.com"
        />

        <div className="mb-6">
          <div className="flex items-center justify-between mb-1.5">
            <label className="label-field mb-0">
              Password <span className="text-red-500">*</span>
            </label>
            <Link
              to="/forgot-password"
              className="font-sans text-xs text-gold-700 hover:text-gold-800 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={password}
              autoComplete="current-password"
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((p) => ({ ...p, password: "" }));
              }}
              placeholder="Enter your password"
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

        <Button
          type="submit"
          loading={loading}
          fullWidth
          size="lg"
          icon={<LogIn size={16} />}
        >
          Sign In
        </Button>
      </form>

      <div className="mt-6 text-center">
        <p className="font-sans text-sm text-gray-500">
          New parent or student?{" "}
          <Link
            to="/signup"
            className="text-gold-700 font-semibold hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>

      <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-sm">
        <p className="font-sans text-xs text-gray-500 text-center mb-3 font-600">
          Demo Credentials
        </p>
        <div className="space-y-2">
          {[
            { role: "Admin", email: "admin@brightland.edu.gh" },
            { role: "Parent", email: "parent@brightland.edu.gh" },
            { role: "Student", email: "student@brightland.edu.gh" },
          ].map((d) => (
            <button
              key={d.role}
              onClick={() => {
                setEmail(d.email);
                setPassword("password123");
              }}
              className="w-full text-left px-3 py-2 rounded-sm hover:bg-white border border-transparent hover:border-gray-200 transition-colors"
            >
              <span className="font-sans text-xs font-600 text-navy-800">
                {d.role}:
              </span>
              <span className="font-sans text-xs text-gray-500 ml-2">
                {d.email}
              </span>
            </button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
