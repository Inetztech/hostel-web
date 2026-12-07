import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { getUserRole } from "@/lib/auth";
import { loginUser } from "@/lib/store";
import { registerCustomer } from "@/lib/customerApi";

type Mode = "login" | "register";

// Where each role lands after sign-in. A new customer's only unlocked page is the Absconded List.
const homeFor = (role: string): string =>
  role === "SUPER_ADMIN" ? "/super-admin" : role === "CUSTOMER" ? "/absconded" : "/dashboard";

const inputClass =
  "w-full h-11 bg-[#F4F5F7] border border-transparent focus:bg-white focus:border-[#00AEEF] focus:ring-2 focus:ring-[#00AEEF]/15 rounded-xl px-4 text-xs sm:text-sm text-[#343434] placeholder-slate-400 font-medium outline-none transition-all";

export default function Login({ initialMode = "login" }: { initialMode?: Mode }) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [confirm, setConfirm] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const role = getUserRole();
    if (!role) return;

    navigate(homeFor(role), { replace: true });
  }, [navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
    setNotice("");
    setPassword("");
    setConfirm("");
    setShowPassword(false);
  };

  const validateRegistration = (): string => {
    if (name.trim().length < 2) return "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Please enter a valid email address.";
    if (!/^[6-9]\d{9}$/.test(phone.trim())) return "Phone must be a valid 10-digit mobile number.";
    if (password.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Password must contain at least one letter and one number.";
    if (password !== confirm) return "Passwords do not match.";
    return "";
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    const problem = validateRegistration();
    if (problem) {
      setError(problem);
      return;
    }
    setLoading(true);
    try {
      await registerCustomer({ name: name.trim(), email: email.trim(), phone: phone.trim(), password });
      // Back to sign-in with the email filled in, so the new customer can log in straight away.
      setMode("login");
      setPassword("");
      setConfirm("");
      setShowPassword(false);
      setNotice("Account created. Please sign in with your email and password.");
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Registration failed. Please try again.");
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await loginUser(email, password);
      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("refreshToken", data.refreshToken);
      sessionStorage.setItem("role", data.role);
      if (data.branchId) {
        sessionStorage.setItem("branchId", String(data.branchId));
      }

      if (data.role === "ADMIN" && data.subscriptionExpired) {
        navigate("/subscription", { replace: true });
      } else {
        navigate(homeFor(data.role), { replace: true });
      }
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.message || "Login failed. Please try again.");
      } else {
        setError("Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const PasswordToggle = () => (
    <button
      type="button"
      onClick={() => setShowPassword((v) => !v)}
      aria-label={showPassword ? "Hide password" : "Show password"}
      aria-pressed={showPassword}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#00AEEF] transition-colors cursor-pointer"
    >
      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
    </button>
  );

  const ErrorBanner = () =>
    error ? (
      <div
        role="alert"
        className="flex items-start gap-2 bg-[#FFF4F4] border border-[#FECACA] text-[#B91C1C] rounded-xl px-3.5 py-2.5 text-xs font-medium"
      >
        <AlertCircle className="w-4 h-4 text-[#E05252] shrink-0 mt-0.5" />
        <span>{error}</span>
      </div>
    ) : null;

  const isLogin = mode === "login";

  return (
    <div className="min-h-screen md:h-screen bg-[#E9EFF4] p-2 sm:p-3.5 font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex items-center justify-center md:overflow-hidden selection:bg-[#00AEEF] selection:text-white">
      <div className="w-full h-full max-w-[1440px] rounded-[22px] sm:rounded-[26px] bg-white shadow-[0_24px_65px_rgba(15,41,66,0.12)] border border-white/80 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Clean Minimalist White Auth Column (scrolls when the register form is taller than the screen) */}
        <div className="md:col-span-5 bg-white px-6 sm:px-10 lg:px-12 py-5 sm:py-7 flex flex-col justify-between md:min-h-0 md:overflow-y-auto">
          {/* Top Brand Header Row */}
          <div className="flex items-center justify-between gap-3 shrink-0">
            <BrandLogo variant="resort" size="sm" showSubtitle={false} />
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#575454] hover:text-[#00AEEF] px-2.5 py-1.5 rounded-lg hover:bg-[#F4F5F7] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>
          </div>

          {/* Center Auth Form */}
          <div className="w-full max-w-[330px] mx-auto my-auto py-6 space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#111827]">
                {isLogin ? "Welcome back!" : "Create your account"}
              </h1>
              <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
                {isLogin
                  ? "Sign in to manage your ZayoStays hostel operations and resident portal."
                  : "Register to check absconded tenants and explore the platform."}
              </p>
            </div>

            {notice && isLogin && (
              <div
                role="status"
                className="flex items-start gap-2 bg-[#EEF8EC] border border-[#BBE0B5] text-[#2F5A2B] rounded-xl px-3.5 py-2.5 text-xs font-medium"
              >
                <CheckCircle2 className="w-4 h-4 text-[#4F8A4A] shrink-0 mt-0.5" />
                <span>{notice}</span>
              </div>
            )}

            {isLogin ? (
              <form onSubmit={handleLogin} className="space-y-3.5">
                <div>
                  <label htmlFor="email" className="sr-only">
                    Your email address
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

                <div className="relative">
                  <label htmlFor="password" className="sr-only">
                    Your password
                  </label>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className={`${inputClass} pr-10`}
                  />
                  <PasswordToggle />
                </div>

                <div className="pt-0.5 text-left">
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <ErrorBanner />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-xl bg-[#0B0F17] hover:bg-[#00AEEF] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 mt-1"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <span>Sign In</span>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} noValidate className="space-y-3.5">
                <div>
                  <label htmlFor="reg-name" className="sr-only">
                    Full name
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    maxLength={100}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="reg-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder="Your email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    maxLength={150}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="reg-phone" className="sr-only">
                    Phone number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    inputMode="numeric"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    autoComplete="tel-national"
                    maxLength={10}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="relative">
                    <label htmlFor="reg-password" className="sr-only">
                      Password
                    </label>
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="At least 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      maxLength={72}
                      required
                      className={`${inputClass} pr-10`}
                    />
                    <PasswordToggle />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1.5 px-1">Use letters and numbers.</p>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="sr-only">
                    Confirm password
                  </label>
                  <input
                    id="reg-confirm"
                    type={showPassword ? "text" : "password"}
                    placeholder="Re-enter password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                    maxLength={72}
                    required
                    className={inputClass}
                  />
                </div>

                <ErrorBanner />

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 rounded-xl bg-[#0B0F17] hover:bg-[#00AEEF] disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2 mt-1"
                >
                  {loading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/35 border-t-white rounded-full animate-spin" />
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <span>Create Account</span>
                  )}
                </button>
              </form>
            )}

            {/* Switch between sign in / register */}
            <div className="text-center text-xs text-[#575454]">
              {isLogin ? (
                <>
                  New here?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors cursor-pointer"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>

            <div className="text-center text-xs text-slate-400 leading-relaxed pt-1">
              <div>Don&apos;t hesitate to contact us at</div>
              <div className="flex items-center justify-center gap-2 mt-0.5">
                <a
                  href="tel:+919884825258"
                  className="font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                >
                  +91 98848 25258
                </a>
                <span className="text-slate-300">·</span>
                <Link
                  to="/contact"
                  className="font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                >
                  Support Desk
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Centered Copyright */}
          <div className="text-center text-[11px] text-slate-400 shrink-0">
            All rights reserved &middot; ZayoStays Managed Residences {new Date().getFullYear()}
          </div>
        </div>

        {/* Right Full-Bleed Hostel Home With Tenants Photo + Frosted Glass Overlay */}
        <div className="hidden md:flex md:col-span-7 relative overflow-hidden bg-[#1E293B] items-center justify-center p-8 lg:p-12">
          <img
            src="/images/login-home-students.jpg"
            alt="ZayoStays Hostel Residence with Tenants"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/35 via-transparent to-[#0F2942]/15 pointer-events-none" />

          {/* Centered Frosted Glass Highlight Card */}
          <div className="relative z-10 max-w-[380px] rounded-2xl backdrop-blur-md bg-[#18222D]/50 border border-white/25 p-7 sm:p-8 text-white shadow-[0_20px_50px_rgba(0,0,0,0.22)] space-y-4">
            <span
              aria-hidden="true"
              className="inline-block w-7 h-7 rounded-full border-[2.5px] border-white/85 border-t-transparent"
            />
            <h2 className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-white">
              Smart hostel living and operations built for modern tenant communities
            </h2>
            <p className="text-xs text-slate-200/90 leading-relaxed">
              Manage room occupancy, automated rent and EB billing, resident verification screening, and admission leads seamlessly from one workspace.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}