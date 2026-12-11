import { useState } from "react";
import { Building2, CheckCircle2, MessageCircle, ShieldCheck, Users } from "lucide-react";

interface EcosystemSectionProps {
  onNavigate: (path: string) => void;
}

const TENANT_STATS = [
  { icon: CheckCircle2, iconClass: "text-emerald-500", value: "0%", label: "Brokerage Fee" },
  { icon: Users, iconClass: "text-[#6366F1]", value: "1000+", label: "Happy Residents" },
];

const OWNER_STATS = [
  { icon: Building2, iconClass: "text-emerald-500", value: "10+", label: "Hostel Partners" },
  { icon: ShieldCheck, iconClass: "text-[#6366F1]", value: "5+", label: "Chennai Areas" },
];

const TENANT_FEATURES = [
  {
    title: "Location & Category Search",
    desc: "Filter Ladies, Gents, and Co-Living stays cleanly by area.",
  },
  {
    title: "Online Guided Visits",
    desc: "Schedule real property tour slots in seconds before moving in.",
  },
  {
    title: "Direct Hostel Pre-Register",
    desc: "Book rooms straight with owners at transparent monthly pricing.",
  },
  {
    title: "Instant WhatsApp Help Desk",
    desc: "Reach our support team anytime daily for quick assistance.",
  },
];

const OWNER_FEATURES = [
  {
    title: "Automated Rent & EB Billing",
    desc: "Calculate monthly room rent and electricity splits effortlessly.",
  },
  {
    title: "Room, Floor & Bed Inventory",
    desc: "Track live occupancy and vacancies across branches in real time.",
  },
  {
    title: "Direct Marketplace Tour Leads",
    desc: "Receive verified resident enquiries with zero middlemen.",
  },
  {
    title: "Role-Based Staff Portal",
    desc: "Manage branches, expenses, and warden access securely.",
  },
];

/** Role-tabbed ecosystem showcase for Tenants and Hostel Owners. */
export default function EcosystemSection({ onNavigate }: EcosystemSectionProps) {
  const [activeRole, setActiveRole] = useState<"tenant" | "owner">("tenant");
  const isTenant = activeRole === "tenant";
  const stats = isTenant ? TENANT_STATS : OWNER_STATS;
  const features = isTenant ? TENANT_FEATURES : OWNER_FEATURES;

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-8 bg-[#FAFBFD] border-t border-slate-200/70 text-[#0F172A]">
      <div className="max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111827] tracking-tight leading-tight">
            Built for <span className="text-[#00AEEF]">Tenants &amp; Hostel Owners</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#575454] mt-3 leading-relaxed max-w-2xl mx-auto">
            Whether you are finding a verified hostel stay or managing daily hostel operations, ZayoStays brings everything together cleanly.
          </p>
        </div>

        <div className="bg-white rounded-[28px] border border-slate-200/80 p-3 sm:p-4 shadow-[0_10px_35px_rgba(15,23,42,0.03)] grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          <div className="lg:col-span-8 bg-[#F7F8FA] rounded-[20px] p-7 sm:p-10 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-1 bg-white border border-slate-200/80 rounded-full p-1 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveRole("tenant")}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    isTenant
                      ? "bg-[#0F172A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#0F172A]"
                  }`}
                >
                  For Tenants
                </button>
                <button
                  type="button"
                  onClick={() => setActiveRole("owner")}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    !isTenant
                      ? "bg-[#0F172A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#0F172A]"
                  }`}
                >
                  For Hostel Owners
                </button>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#111827] tracking-tight leading-[1.14]">
                {isTenant ? "Verified stays made simple" : "Smart hostel operations tools"}
              </h2>

              <p className="text-xs sm:text-sm text-[#575454] leading-relaxed max-w-xl">
                {isTenant
                  ? "Finding a trusted hostel stay has never been easier. ZayoStays gives tenants verified Ladies, Gents, and Co-Living properties across Chennai with transparent monthly pricing, real room photos, Wi-Fi, dining, and guided visits."
                  : "Running a hostel business has never been smoother. Digitize tenant admissions, automated rent & EB billing, expenses, and multi-branch teams from one unified dashboard."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate(isTenant ? "/find-hostels" : "/for-hostel-owners")}
                className="text-sm font-bold text-[#111827] hover:text-[#00AEEF] underline underline-offset-4 decoration-[#111827]/70 hover:decoration-[#00AEEF] transition-colors cursor-pointer"
              >
                {isTenant ? "Get Started Now" : "Explore Owner Portal"}
              </button>

              {isTenant && (
                <a
                  href="https://wa.me/919884825258"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Support</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 rounded-[20px] bg-gradient-to-br from-[#F4F6FD] via-[#EEF1FC] to-[#E4E7FB] border border-[#E2E5F8] p-7 sm:p-8 flex flex-col justify-center gap-6 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-[#818CF8]/30 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 right-6 w-28 h-28 rounded-full bg-[#00AEEF]/15 blur-2xl"
            />

            {stats.map((stat) => {
              const StatIcon = stat.icon;
              return (
                <div key={stat.label} className="relative z-10 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white shadow-[0_6px_18px_rgba(15,23,42,0.06)] flex items-center justify-center shrink-0">
                    <StatIcon className={`w-5 h-5 ${stat.iconClass}`} />
                  </div>
                  <div>
                    <div className="text-2xl sm:text-[28px] font-bold text-[#111827] leading-none tracking-tight">
                      {stat.value}
                    </div>
                    <div className="text-xs font-medium text-[#64748B] mt-1.5">{stat.label}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center relative z-10 -mb-px">
            <div className="inline-flex items-center gap-2.5 bg-white border border-slate-200/80 border-b-white rounded-t-2xl px-5 py-2.5">
              <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#6366F1] to-[#00AEEF] ring-4 ring-[#6366F1]/15" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E293B]">
                Key Features
              </span>
            </div>
          </div>

          <div className="bg-white rounded-b-[26px] rounded-tr-[26px] border border-slate-200/80 p-6 sm:p-8 shadow-[0_10px_35px_rgba(15,23,42,0.03)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-slate-200/80">
              {features.map((feat) => (
                <div key={feat.title} className="lg:px-6 first:lg:pl-1 last:lg:pr-1">
                  <h3 className="text-base sm:text-[18px] font-semibold text-[#111827] leading-snug tracking-tight">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-2 leading-relaxed">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
