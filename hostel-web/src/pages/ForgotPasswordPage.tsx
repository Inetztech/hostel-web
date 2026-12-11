import { useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import AuthSplitLayout from "@/components/AuthSplitLayout";
import { forgotPassword } from "@/lib/store";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "w-full h-11 bg-[#F4F5F7] border border-transparent focus:bg-white focus:border-[#00AEEF] focus:ring-2 focus:ring-[#00AEEF]/15 rounded-xl px-4 text-xs sm:text-sm text-[#343434] placeholder-slate-400 font-medium outline-none transition-all";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      await forgotPassword(trimmedEmail);
      setEmail(trimmedEmail);
      setSent(true);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Something went wrong. Please try again.");
      } else {
        setError("Something went wrong. Please try again.");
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
      heroDescription="Recover access to your ZayoStays workspace in seconds and keep managing room occupancy, rent billing, and daily operations seamlessly."
    >
      <div className="text-center space-y-1.5">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7FE] text-[#0095CE] text-[11px] font-bold tracking-wide uppercase mb-1">
          <Mail className="w-3.5 h-3.5" />
          <span>Account Recovery</span>
        </div>
        <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#111827]">
          Reset password
        </h1>
        <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
          Enter the email linked to your account and we&apos;ll send you a link to reset your password.
        </p>
      </div>

      {sent ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-2.5 bg-[#EEF8EC] border border-[#BBE0B5] text-[#2F5A2B] rounded-xl px-4 py-3 text-xs font-medium leading-relaxed"
          >
            <CheckCircle2 className="w-4 h-4 text-[#4F8A4A] shrink-0 mt-0.5" />
            <span>
              A password reset link has been sent to <strong>{email}</strong>. Please check your
              inbox (and spam folder). The link is valid for 30 minutes.
            </span>
          </div>

          <Link
            to="/login"
            className="w-full h-11 rounded-xl bg-[#0B0F17] hover:bg-[#00AEEF] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors flex items-center justify-center"
          >
            Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div>
            <label htmlFor="email" className="sr-only">
              Email address
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Your email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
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
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#0B0F17] hover:bg-[#00AEEF] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 mt-1"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <span>Send Reset Link</span>
            )}
          </button>

          <div className="text-center pt-1">
            <Link
              to="/login"
              className="text-xs font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
            >
              Back to Sign In
            </Link>
          </div>
        </form>
      )}

    </AuthSplitLayout>
  );
}