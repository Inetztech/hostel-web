import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck2,
  Lock,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MaintenancePageNotice from "@/components/MaintenancePageNotice";
import PublicFooter from "@/components/PublicFooter";
import { checkFraud } from "@/lib/store";
import { FraudCheckResponse } from "@/lib/types";

const VERIFICATION_PILLARS = [
  {
    icon: Search,
    title: "Pre-Admission Phone & ID Screening",
    description:
      "Check prospective resident phone numbers and government ID proofs before bed allotment—both manually in the portal and automatically during online pre-registration.",
  },
  {
    icon: FileCheck2,
    title: "Evidence-Backed Incident Records",
    description:
      "Participating hostel owners document unpaid rent defaults, absconding checkouts, or rule violations with verifiable proof and pending amount details.",
  },
  {
    icon: UserCheck,
    title: "Cross-Hostel Coordination",
    description:
      "When a flagged match appears, reviewing admins can view the reporting residence name and reach its branch contact via call or WhatsApp before deciding.",
  },
  {
    icon: Lock,
    title: "Protected Access & Fair Clearance",
    description:
      "Lookup data is restricted to authorized hostel admins and wardens, ensuring resident privacy while updating cleared records once dues are settled.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Screen Before Admission",
    description:
      "Enter a resident's phone number or ID number on walk-in, or rely on automated screening attached to every public pre-registration.",
  },
  {
    step: "02",
    title: "Inspect Match Context",
    description:
      "See whether a prospect has a clean record or any pending balance, prior stay dates, status flag, and reporting hostel contact.",
  },
  {
    step: "03",
    title: "Prevent Defaults & Damages",
    description:
      "Avoid repeat rent defaults, sudden absconding, and unapproved damages by admitting verified, accountable residents across the network.",
  },
];

export default function VerificationNetworkPage() {
  const navigate = useNavigate();

  const [phoneQuery, setPhoneQuery] = useState("");
  const [idQuery, setIdQuery] = useState("");
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<FraudCheckResponse | null>(null);
  const [authRequired, setAuthRequired] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const handleRunLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneQuery.trim();
    const cleanId = idQuery.trim();

    if (!cleanPhone && !cleanId) {
      toast.error("Please enter a phone number or ID proof number to verify.");
      return;
    }

    setChecking(true);
    setAuthRequired(false);
    setResult(null);

    try {
      const res = await checkFraud(cleanPhone || undefined, cleanId || undefined);
      setResult(res);
      if (res.fraud) {
        toast.warning(`Found ${res.records.length} flagged record(s) in network.`);
      } else {
        toast.success("No flagged incidents found for these details.");
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        setAuthRequired(true);
        toast.info("Partner login is required to access live resident history.");
      } else {
        toast.error(
          err?.response?.data?.message ||
            "Unable to run verification lookup right now."
        );
      }
    } finally {
      setChecking(false);
    }
  };

  const IS_UNDER_MAINTENANCE = true;

  if (IS_UNDER_MAINTENANCE) {
    return <MaintenancePageNotice />;
  }

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white">
      <Navbar />

      {/* ── Hero Section ── */}
      <section className="relative bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white pt-10 sm:pt-14 pb-14 px-4 sm:px-8 border-b border-[#DEF4FC] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-[400px] h-[400px] rounded-full bg-[#CAF1FF]/55 blur-3xl"
        />

        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#CAF1FF] text-[11px] font-bold tracking-wide text-[#343434] uppercase shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#00AEEF]" />
              ZayoStays Trust &amp; Safety
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-tight text-[#343434] leading-[1.15]">
              Responsible Resident{" "}
              <span className="block mt-1.5 text-[#00AEEF]">Verification Network</span>
            </h1>

            <p className="text-sm sm:text-base text-[#575454] font-medium leading-relaxed max-w-2xl">
              Protect your hostel community and rental income with verified resident screening—helping ZayoStays partners identify past rent defaults, absconding history, and documented misconduct before check-in.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#verification-lookup"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-sm transition-all group"
              >
                <span>Check Resident History</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#DEF4FC] text-[#343434] hover:text-[#0095CE] border border-[#CAF1FF] text-xs sm:text-sm font-bold shadow-2xs transition-colors cursor-pointer"
              >
                <span>Partner Portal Login</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-[28px] overflow-hidden h-[320px] sm:h-[380px] border-4 border-white shadow-[0_24px_60px_rgba(0,174,239,0.14)] bg-[#F7F7F7]">
              <img
                src="/images/hero-card-verify.jpg"
                alt="ZayoStays Resident Verification Shield"
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/45 via-transparent to-transparent pointer-events-none" />

              <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-xs shadow-sm text-[11px] font-bold text-[#343434]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00AEEF]" />
                <span>Verified Screening Desk</span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#00AEEF]">
                    Trusted Cross-Hostel Protection
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#343434] mt-0.5">
                    Phone Check · ID Screening · Proof Records
                  </div>
                </div>
                <span className="w-9 h-9 rounded-xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Interactive Resident Verification Lookup ── */}
      <section
        id="verification-lookup"
        className="scroll-mt-24 py-14 sm:py-18 px-4 sm:px-8 bg-[#F7F7F7]"
      >
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-3xl border border-[#DEF4FC] shadow-sm p-6 sm:p-10 space-y-6">
            <div className="text-center max-w-xl mx-auto space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[10px] font-bold uppercase tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Instant Screening Tool</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#343434]">
                Run a Resident Verification Check
              </h2>
              <p className="text-xs sm:text-sm text-[#575454] leading-relaxed">
                Authorized ZayoStays hostel owners and wardens can look up a prospective resident by mobile number or ID proof before confirming check-in.
              </p>
            </div>

            <form
              onSubmit={handleRunLookup}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
            >
              <div className="sm:col-span-5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneQuery}
                  onChange={(e) => setPhoneQuery(e.target.value)}
                  placeholder="+91 98848 25258"
                  className="w-full bg-[#F7F7F7] border border-[#F1F1F1] rounded-xl px-4 py-3 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                  ID Proof Number (Optional)
                </label>
                <input
                  type="text"
                  value={idQuery}
                  onChange={(e) => setIdQuery(e.target.value)}
                  placeholder="Aadhaar / PAN / ID"
                  className="w-full bg-[#F7F7F7] border border-[#F1F1F1] rounded-xl px-4 py-3 text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                />
              </div>

              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={checking}
                  className="w-full bg-[#00AEEF] hover:bg-[#0095CE] disabled:opacity-60 text-white font-bold text-xs sm:text-sm py-3.5 px-5 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                >
                  <Search className="w-4 h-4" />
                  <span>{checking ? "Checking..." : "Verify"}</span>
                </button>
              </div>
            </form>

            {/* Auth Prompt when unauthenticated */}
            {authRequired && (
              <div className="rounded-2xl bg-[#F2FBFF] border border-[#CAF1FF] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#00AEEF] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#343434]">
                      Partner Sign-In Required for Live Records
                    </h3>
                    <p className="text-xs text-[#575454] mt-0.5 leading-relaxed">
                      To protect resident privacy, live history lookups require an authenticated ZayoStays hostel admin or warden session.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="shrink-0 px-5 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Login to Verify
                </button>
              </div>
            )}

            {/* Verification Response */}
            {result && !result.fraud && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex items-center gap-3.5">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                <div>
                  <h3 className="text-sm font-extrabold text-emerald-900">
                    Clean Verification Record
                  </h3>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    No absconding flags, unpaid defaults, or incident alerts were found in the ZayoStays Verification Network.
                  </p>
                </div>
              </div>
            )}

            {result && result.fraud && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-4">
                <div className="flex items-center gap-2.5 text-amber-900">
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
                  <h3 className="text-sm font-extrabold">
                    Caution: {result.records.length} Verification Alert(s) Found
                  </h3>
                </div>

                <div className="space-y-3">
                  {result.records.map((rec, idx) => (
                    <div
                      key={`${rec.branchName}-${idx}`}
                      className="bg-white rounded-xl border border-amber-200 p-4 text-xs text-[#343434] space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-sm">
                          {rec.branchName}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px] uppercase">
                          {rec.status} · Matched on {rec.matchedOn}
                        </span>
                      </div>
                      <p className="text-[#575454]">
                        Pending Dues:{" "}
                        <strong className="text-[#343434]">
                          ₹{rec.pendingAmount.toFixed(2)}
                        </strong>{" "}
                        · Stay: {rec.checkInDate} → {rec.checkOutDate ?? "Open"}
                      </p>
                      {rec.reason && (
                        <p className="text-[#575454]">
                          Note: <span className="font-medium text-[#343434]">{rec.reason}</span>
                        </p>
                      )}
                      {rec.branchContact && (
                        <a
                          href={`tel:${rec.branchContact}`}
                          className="inline-flex items-center gap-1 text-[#00AEEF] font-bold hover:underline pt-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Contact Reporting Hostel: {rec.branchContact}</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Core Safeguards Grid ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A] text-[11px] font-bold tracking-wider uppercase mb-3">
              <AlertTriangle className="w-3.5 h-3.5 text-[#D97706]" />
              <span>Safer Admissions</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#343434] tracking-tight">
              Built to Protect{" "}
              <span className="text-[#00AEEF]">Owners &amp; Genuine Residents</span>
            </h2>
            <p className="text-sm text-[#575454] mt-3 leading-relaxed">
              Responsible verification creates calmer hostels for good tenants while helping operators stop repeat defaults before check-in.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {VERIFICATION_PILLARS.map((item, idx) => {
              const Icon = item.icon;
              const badgeThemes = [
                "bg-[#DEF4FC] text-[#00AEEF]",
                "bg-[#FFE8E8] text-[#E05252]",
                "bg-[#FEF3C7] text-[#D97706]",
                "bg-[#DEF4FC] text-[#00AEEF]",
              ];
              return (
                <div
                  key={item.title}
                  className="bg-[#F7F7F7] rounded-2xl border border-[#F1F1F1] p-6 space-y-3 hover:border-[#00AEEF]/40 transition-colors"
                >
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${badgeThemes[idx % badgeThemes.length]}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-extrabold text-[#343434]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 3-Step Verification Process ── */}
      <section className="py-16 px-4 sm:px-8 bg-[#F2FBFF] border-t border-[#DEF4FC]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] block mb-1.5">
                How Screening Works
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#343434]">
                Simple 3-Step Verification Workflow
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate("/for-hostel-owners")}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#0095CE] hover:text-[#00AEEF] cursor-pointer"
            >
              <span>Explore Full Owner Platform</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {WORKFLOW_STEPS.map((item, idx) => {
              const stepThemes = [
                { card: "bg-white border-[#CAF1FF]", badge: "bg-[#00AEEF]" },
                { card: "bg-[#FFFBEB] border-[#FDE68A]", badge: "bg-[#F59E0B]" },
                { card: "bg-[#FFF4F4] border-[#FECACA]", badge: "bg-[#F26B6B]" },
              ];
              const theme = stepThemes[idx % stepThemes.length];
              return (
                <div
                  key={item.step}
                  className={`rounded-2xl border p-6 shadow-xs space-y-3 ${theme.card}`}
                >
                  <span className={`inline-flex w-9 h-9 rounded-xl text-white font-extrabold text-xs items-center justify-center ${theme.badge}`}>
                    {item.step}
                  </span>
                  <h3 className="text-lg font-extrabold text-[#343434]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
