import { useState } from "react";
import axios from "axios";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound } from "lucide-react";
import AuthSplitLayout from "@/components/AuthSplitLayout";
import { resetPassword } from "@/lib/store";

const inputClass =
  "w-full h-11 bg-[#F4F5F7] border border-transparent focus:bg-white focus:border-[#00AEEF] focus:ring-2 focus:ring-[#00AEEF]/15 rounded-xl px-4 text-xs sm:text-sm text-[#343434] placeholder-slate-400 font-medium outline-none transition-all";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("This reset link is invalid. Please request a new one.");
      return;
    }
    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setDone(true);
      setTimeout(() => navigate("/login", { replace: true }), 2500);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Could not reset password. Please try again.");
      } else {
        setError("Could not reset password. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      topLinkTo="/login"
      topLinkLabel="Back to Sign In"
      heroImage="/images/login-home-students.jpg"
      heroAlt="ZayoStays Hostel Residence"
      heroTitle="Smart hostel living and operations built for modern tenant communities"
      heroDescription="Set a strong new password to protect your ZayoStays hostel dashboard, billing records, and property operations."
    >
      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7FE] text-[#0095CE] text-[11px] font-bold tracking-wide uppercase mb-1">
          <KeyRound className="w-3.5 h-3.5" />
          <span>Security Update</span>
        </div>
        <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#111827]">
          Set new password
        </h1>
        <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
          {token
            ? "Choose a new password for your account."
            : "This link is missing a reset token — please request a new one."}
        </p>
      </div>

      {done ? (
        <div
          role="status"
          className="flex items-start gap-2.5 bg-[#EEF8EC] border border-[#BBE0B5] text-[#2F5A2B] rounded-xl px-4 py-3 text-xs font-medium leading-relaxed"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4F8A4A] shrink-0 mt-0.5" />
          <span>Your password has been updated. Redirecting you to sign in…</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div className="relative">
            <label htmlFor="newPassword" className="sr-only">
              New password
            </label>
            <input
              id="newPassword"
              type={showPassword ? "text" : "password"}
              placeholder="New password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
              className={`${inputClass} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#00AEEF] transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div>
            <label htmlFor="confirmPassword" className="sr-only">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              type={showPassword ? "text" : "password"}
              placeholder="Confirm password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
              className={inputClass}
            />
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 bg-[#FFF4F4] border border-[#FECACA] text-[#B91C1C] rounded-xl px-3.5 py-2.5 text-xs font-medium"
            >
              <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !token}
            className="w-full h-11 rounded-xl bg-[#0B0F17] hover:bg-[#00AEEF] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 mt-1"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                <span>Updating...</span>
              </>
            ) : (
              <span>Update Password</span>
            )}
          </button>

          <div className="text-center pt-1">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
            >
              Request a new link
            </Link>
          </div>
        </form>
      )}

    </AuthSplitLayout>
  );
}