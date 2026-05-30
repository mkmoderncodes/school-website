import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, CheckCircle } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import Button from "../../components/ui/Button";
import { supabase } from "../../lib/supabase";
import toast from "react-hot-toast";

const ResetPasswordPage = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Supabase sends the user back with a hash fragment containing the token.
    // onAuthStateChange fires with SIGNED_IN after the token is exchanged.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setSessionReady(true);
      }
      if (event === "SIGNED_IN" && session) {
        setSessionReady(true);
      }
    });

    // Also check if already in a recovery session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setSessionReady(true);
      else {
        // Give it a moment for the hash to be processed
        setTimeout(() => {
          supabase.auth.getSession().then(({ data: { session: s } }) => {
            if (s) setSessionReady(true);
            else setSessionError(true);
          });
        }, 1500);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const validate = () => {
    const errs = {};
    if (!password || password.length < 8)
      errs.password = "Password must be at least 8 characters";
    if (password !== confirm) errs.confirm = "Passwords do not match";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
      toast.success("Password updated successfully!");
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      toast.error(
        err.message ||
          "Failed to update password. Please request a new reset link.",
      );
    } finally {
      setLoading(false);
    }
  };

  // Invalid / expired link
  if (sessionError) {
    return (
      <AuthLayout
        title="Link Expired"
        subtitle="This reset link is no longer valid"
      >
        <div className="text-center py-6">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <Lock size={30} className="text-red-500" />
          </div>
          <p className="font-sans text-sm text-gray-500 mb-6 leading-relaxed">
            This password reset link has expired or is invalid. Reset links are
            only valid for 1 hour. Please request a new one.
          </p>
          <button
            onClick={() => navigate("/forgot-password")}
            className="btn-primary w-full justify-center"
          >
            Request New Reset Link
          </button>
        </div>
      </AuthLayout>
    );
  }

  // Success
  if (success) {
    return (
      <AuthLayout
        title="Password Updated"
        subtitle="Your password has been changed"
      >
        <div className="text-center py-6">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={40} className="text-green-600" />
          </div>
          <h3 className="font-serif text-2xl text-navy-900 mb-3">All Done</h3>
          <p className="font-sans text-sm text-gray-500 mb-6">
            Your password has been updated. Redirecting you to the sign in page…
          </p>
          <button
            onClick={() => navigate("/login")}
            className="btn-primary w-full justify-center"
          >
            Sign In Now
          </button>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Set New Password"
      subtitle="Choose a strong password for your account"
    >
      {!sessionReady ? (
        <div className="text-center py-8">
          <div className="w-8 h-8 border-2 border-gray-200 border-t-navy-800 rounded-full animate-spin mx-auto mb-4" />
          <p className="font-sans text-sm text-gray-400">
            Verifying your reset link…
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          {/* New password */}
          <div className="mb-4">
            <label className="label-field">
              New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="new-password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                autoComplete="new-password"
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((p) => ({ ...p, password: "" }));
                }}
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
              Confirm New Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="confirm-password"
                name="confirm_password"
                type={showConfirm ? "text" : "password"}
                value={confirm}
                autoComplete="new-password"
                onChange={(e) => {
                  setConfirm(e.target.value);
                  setErrors((p) => ({ ...p, confirm: "" }));
                }}
                placeholder="Repeat your new password"
                className={`input-field pr-10 ${errors.confirm ? "border-red-400" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.confirm && (
              <p className="mt-1 text-xs text-red-500">{errors.confirm}</p>
            )}
          </div>

          {/* Strength hints */}
          <ul className="space-y-1 mb-5">
            {[
              ["At least 8 characters", password.length >= 8],
              ["Contains a number", /\d/.test(password)],
              ["Contains a letter", /[a-zA-Z]/.test(password)],
            ].map(([hint, met]) => (
              <li
                key={hint}
                className="flex items-center gap-2 font-sans text-xs"
              >
                <div
                  className={`w-1.5 h-1.5 rounded-full ${met ? "bg-green-500" : "bg-gray-300"}`}
                />
                <span className={met ? "text-green-600" : "text-gray-400"}>
                  {hint}
                </span>
              </li>
            ))}
          </ul>

          <Button
            type="submit"
            loading={loading}
            fullWidth
            size="lg"
            icon={<Lock size={16} />}
          >
            Update Password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
};

export default ResetPasswordPage;
