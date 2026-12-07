import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Receipt,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MaintenancePageNotice from "@/components/MaintenancePageNotice";
import PublicFooter from "@/components/PublicFooter";

const OWNER_MODULES = [
  {
    icon: BedDouble,
    title: "Room & Bed Inventory",
    description:
      "Organize floors, sharing types, and live bed availability across Ladies, Gents, and Co-Living hostels in real time.",
    points: ["Floor & room hierarchy", "Instant vacancy tracking", "Multi-branch switching"],
  },
  {
    icon: Receipt,
    title: "Automated Rent & EB Billing",
    description:
      "Record electricity meter readings, calculate monthly dues automatically, and track collected or pending rent.",
    points: ["Auto EB & unit split", "Receipt & payment logs", "Pending dues alerts"],
  },
  {
    icon: Wallet,
    title: "Expenses, Damages & Payouts",
    description:
      "Log property expenses, track damage deductions, manage notice periods, and generate clear checkout settlement reports.",
    points: ["Categorized expenses", "Checkout PDF reports", "Security deposit tracking"],
  },
  {
    icon: TrendingUp,
    title: "Marketplace & Direct Leads",
    description:
      "Showcase verified rooms, photos, and tariffs on ZayoStays to attract high-intent tenant and working-professional enquiries.",
    points: ["Public hostel storefront", "Tour & pre-registration", "Zero middleman fees"],
  },
  {
    icon: ShieldCheck,
    title: "Resident Verification Access",
    description:
      "Screen prospective tenants by phone or ID proof before admission to reduce rent defaults and property misconduct.",
    points: ["Cross-hostel fraud check", "Absconded flag alerts", "Proof-backed reports"],
  },
  {
    icon: ClipboardCheck,
    title: "Warden, Complaints & Meals",
    description:
      "Coordinate daily staff operations including visitor logs, resident tickets, weekly food timetables, and announcements.",
    points: ["Role-based permissions", "Maintenance & tickets", "Daily meal schedules"],
  },
];

const ONBOARDING_STEPS = [
  {
    step: "01",
    title: "Set Up Your Hostel Profile",
    description:
      "Add your branches, room sharing options, monthly pricing, and photos with help from the ZayoStays onboarding team.",
  },
  {
    step: "02",
    title: "Enable Billing & Team Roles",
    description:
      "Assign wardens or managers custom permissions, automate rent & EB reminders, and verify incoming tenants.",
  },
  {
    step: "03",
    title: "Fill Beds & Track Growth",
    description:
      "Go live on the ZayoStays marketplace to receive tour bookings, online pre-registrations, and clean monthly revenue reports.",
  },
];

export default function ForHostelOwnersPage() {
  const navigate = useNavigate();

  const [hostelName, setHostelName] = useState("");
  const [cityArea, setCityArea] = useState("");
  const [totalBeds, setTotalBeds] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const handleOwnerInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(
      `Thanks! Our partner team will contact ${hostelName || "you"} at ${ownerPhone} shortly.`
    );
    setHostelName("");
    setCityArea("");
    setTotalBeds("");
    setOwnerPhone("");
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
              For Hostel Owners &amp; Operators
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-tight text-[#343434] leading-[1.15]">
              Manage, Fill &amp; Protect{" "}
              <span className="block mt-1.5 text-[#00AEEF]">Your Hostel Business</span>
            </h1>

            <p className="text-sm sm:text-base text-[#575454] font-medium leading-relaxed max-w-2xl">
              Streamline rooms, rent, electricity billing, expenses, and staff workflows while growing admissions through the ZayoStays marketplace and safeguarding every stay with our Verification Network.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer group"
              >
                <span>Open Owner Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <a
                href="#owner-onboarding"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-[#DEF4FC] text-[#343434] hover:text-[#0095CE] border border-[#CAF1FF] text-xs sm:text-sm font-bold shadow-2xs transition-colors"
              >
                <span>Request Partner Demo</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-lg pt-2">
              <div className="bg-white rounded-2xl border border-[#DEF4FC] p-3.5 text-center shadow-2xs">
                <div className="text-xl font-extrabold text-[#00AEEF]">10+</div>
                <div className="text-[11px] font-semibold text-[#575454] mt-0.5">
                  Hostel Partners
                </div>
              </div>
              <div className="bg-[#FFFBEB] rounded-2xl border border-[#FDE68A] p-3.5 text-center shadow-2xs">
                <div className="text-xl font-extrabold text-[#D97706]">100%</div>
                <div className="text-[11px] font-semibold text-[#575454] mt-0.5">
                  Digital Billing
                </div>
              </div>
              <div className="bg-[#FFF4F4] rounded-2xl border border-[#FECACA] p-3.5 text-center shadow-2xs">
                <div className="text-xl font-extrabold text-[#E05252]">24/7</div>
                <div className="text-[11px] font-semibold text-[#575454] mt-0.5">
                  Partner Desk
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative rounded-[28px] overflow-hidden h-[320px] sm:h-[380px] border-4 border-white shadow-[0_24px_60px_rgba(0,174,239,0.14)] bg-[#F7F7F7]">
              <img
                src="/images/hero-card-software.jpg"
                alt="ZayoStays Hostel Operations Console"
                className="w-full h-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/50 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-4 shadow-lg border border-white flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#00AEEF]">
                    All-in-One Operations Suite
                  </div>
                  <div className="text-xs sm:text-sm font-extrabold text-[#343434] mt-0.5">
                    Rooms · Rent · EB · Verification · Leads
                  </div>
                </div>
                <span className="w-9 h-9 rounded-xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Platform Capabilities for Owners ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-[#F7F7F7]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Owner Suite</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#343434] tracking-tight">
              Everything You Need to{" "}
              <span className="text-[#00AEEF]">Operate Effortlessly</span>
            </h2>
            <p className="text-sm text-[#575454] mt-3 leading-relaxed">
              Built specifically for hostel owners, multi-branch PG operators, and wardens—replacing scattered spreadsheets with one fast workflow.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {OWNER_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="bg-white rounded-2xl border border-[#F1F1F1] hover:border-[#00AEEF]/60 p-6 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-extrabold text-[#343434]">
                      {mod.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
                      {mod.description}
                    </p>
                  </div>

                  <ul className="space-y-2 pt-3 border-t border-[#F1F1F1]">
                    {mod.points.map((pt) => (
                      <li
                        key={pt}
                        className="flex items-center gap-2 text-xs font-semibold text-[#343434]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#00AEEF] shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── How Partner Onboarding Works + Callback Form ── */}
      <section id="owner-onboarding" className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Onboarding Steps */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] mb-2">
                <Building2 className="w-3.5 h-3.5" />
                <span>Fast Partner Setup</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#343434]">
                Go Live With ZayoStays in 3 Simple Steps
              </h2>
              <p className="text-sm text-[#575454] mt-2 leading-relaxed">
                Whether you manage a single residence or multiple branches across the city, getting started takes less than a day.
              </p>
            </div>

            <div className="space-y-4">
              {ONBOARDING_STEPS.map((item, idx) => {
                const stepStyles = [
                  { box: "bg-[#F2FBFF] border-[#CAF1FF]", badge: "bg-[#00AEEF]" },
                  { box: "bg-[#FFFBEB] border-[#FDE68A]", badge: "bg-[#F59E0B]" },
                  { box: "bg-[#FFF4F4] border-[#FECACA]", badge: "bg-[#F26B6B]" },
                ];
                const theme = stepStyles[idx % stepStyles.length];
                return (
                  <div
                    key={item.step}
                    className={`border rounded-2xl p-5 flex items-start gap-4 ${theme.box}`}
                  >
                    <span className={`w-10 h-10 rounded-xl text-white font-extrabold text-xs flex items-center justify-center shrink-0 ${theme.badge}`}>
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-[#343434]">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-[#575454] mt-1 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Partner Callback Form */}
          <div className="lg:col-span-6">
            <div className="bg-[#F7F7F7] rounded-3xl border border-[#F1F1F1] p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00AEEF]">
                    List Your Property
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[#343434] mt-0.5">
                    Request Owner Onboarding
                  </h3>
                </div>
                <span className="w-10 h-10 rounded-2xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </span>
              </div>

              <form onSubmit={handleOwnerInquiry} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Hostel / Residence Name
                  </label>
                  <input
                    type="text"
                    required
                    value={hostelName}
                    onChange={(e) => setHostelName(e.target.value)}
                    placeholder="e.g. ZayoStays Grand Residency"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                      City / Area
                    </label>
                    <input
                      type="text"
                      required
                      value={cityArea}
                      onChange={(e) => setCityArea(e.target.value)}
                      placeholder="e.g. Velachery, Chennai"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                      Total Capacity (Beds)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={totalBeds}
                      onChange={(e) => setTotalBeds(e.target.value)}
                      placeholder="e.g. 60"
                      className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Owner Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="+91 98848 25258"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#00AEEF] hover:bg-[#0095CE] text-white font-bold text-sm py-3.5 rounded-xl transition-colors cursor-pointer shadow-xs"
                >
                  Request Onboarding Call
                </button>
              </form>

              <p className="text-[11px] text-[#575454] text-center mt-4">
                Prefer instant chat? Reach our partner desk on WhatsApp or call{" "}
                <a
                  href="tel:+919884825258"
                  className="font-bold text-[#00AEEF] hover:underline"
                >
                  +91 98848 25258
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
