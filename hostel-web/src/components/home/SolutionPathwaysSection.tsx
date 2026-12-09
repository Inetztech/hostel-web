import { ArrowRight, CheckCircle2, Search, Sparkles, Users } from "lucide-react";
import ScrollPathConnector from "@/components/home/ScrollPathConnector";
import type { PublicHostel } from "@/lib/publicHostels";

interface SolutionPathwaysSectionProps {
  activeHighlight: string | null;
  primaryLocation?: string;
  featuredHostel?: PublicHostel;
  onScrollToSection: (sectionId: string) => void;
  onOpenHostelDetail: (hostel: PublicHostel) => void;
  onNavigateContact: () => void;
}

/** Three-step interactive solution pathway cards connected by ScrollPathConnector. */
export default function SolutionPathwaysSection({
  activeHighlight,
  primaryLocation,
  featuredHostel,
  onScrollToSection,
  onOpenHostelDetail,
  onNavigateContact,
}: SolutionPathwaysSectionProps) {
  return (
    <section
      id="solutions"
      className="scroll-mt-24 pt-10 sm:pt-12 pb-16 sm:pb-20 px-4 sm:px-8 max-w-7xl mx-auto w-full overflow-hidden"
    >
      <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
          Designed for Tenants &amp; Residents
        </span>
        <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#343434] tracking-tight leading-tight">
          Find, Stay &amp; <span className="text-[#00AEEF]">Connect Easily</span>
        </h2>
        <p className="text-sm sm:text-[15px] text-[#575454] leading-relaxed font-normal mt-4">
          Search verified hostels effortlessly, live comfortably like home, and connect with friendly people from day one.
        </p>
      </div>

      {/* Pathway Milestone 01 */}
      <div
        id="solution-software"
        className={`scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-[#FFFBEB] p-5 sm:p-8 rounded-3xl border transition-all duration-300 ${
          activeHighlight === "solution-software"
            ? "ring-2 ring-[#00AEEF] border-[#00AEEF] shadow-lg"
            : "border-[#FDE68A]"
        }`}
      >
        <div className="lg:col-span-6 relative">
          <div className="rounded-2xl overflow-hidden shadow-md relative bg-[#F7F7F7] h-[290px] sm:h-[340px]">
            <img
              src="/images/hero-residence.jpg"
              alt="Easy to Search Hostel on ZayoStays"
              className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#343434]/35 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-xs px-3.5 py-1.5 rounded-full shadow-xs">
              <Search className="w-3.5 h-3.5 text-[#D97706]" />
              <span className="text-[10px] font-extrabold text-[#343434] uppercase tracking-wider">
                Smart Hostel Search · {primaryLocation || "Chennai"}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 bg-white px-4 py-3 rounded-2xl shadow-lg border border-[#F1F1F1] absolute -bottom-4 left-6">
            <span className="w-8 h-8 rounded-xl bg-[#FEF3C7] text-[#D97706] font-extrabold text-xs flex items-center justify-center">
              01
            </span>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#D97706]">
                Easy Discovery
              </div>
              <div className="text-xs font-bold text-[#343434]">
                Location · Budget · Room Filters
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#F59E0B] text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
              01
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#B45309]">
              Quick Hostel &amp; Area Search
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#343434] leading-snug">
            Easy to Search Hostel
          </h3>
          <p className="text-sm sm:text-base text-[#575454] leading-relaxed">
            Find verified Ladies, Gents, and Co-Living hostels near your college or coaching center in seconds — compare room types, real photos, and monthly tariffs with zero brokerage.
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              "Filter by Location & Area",
              "Ladies, Gents & Co-Living",
              "Transparent Monthly Pricing",
              "0% Brokerage · Direct Visits",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FDE68A]/80 shadow-2xs"
              >
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onScrollToSection("rooms")}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
            >
              <span>Search Hostels</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              type="button"
              onClick={onNavigateContact}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#FEF3C7]/60 text-[#343434] border border-[#FDE68A] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Ask Support</span>
            </button>
          </div>
        </div>
      </div>

      <ScrollPathConnector direction="rtl" fromLabel="01" toLabel="02" />

      {/* Pathway Milestone 02 */}
      <div
        id="solution-leads"
        className={`scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-[#FFF4F4] p-5 sm:p-8 rounded-3xl border transition-all duration-300 ${
          activeHighlight === "solution-leads"
            ? "ring-2 ring-[#00AEEF] border-[#00AEEF] shadow-lg"
            : "border-[#FECACA]"
        }`}
      >
        <div className="lg:col-span-6 space-y-5 order-2 lg:order-1">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#F26B6B] text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
              02
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#D13B3B]">
              Warm Comfort &amp; Daily Care
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#343434] leading-snug">
            Stay Like Home
          </h3>
          <p className="text-sm sm:text-base text-[#575454] leading-relaxed">
            Move right into sunlit furnished rooms with nutritious home-style meals, regular housekeeping, fast Wi-Fi, and peaceful study corners built so you never miss home.
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              "Move-In Ready Furnished Rooms",
              "Fresh Home-Style Daily Meals",
              "Housekeeping & High-Speed Wi-Fi",
              "Calm, Safe & Hygienic Stay",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FECACA]/80 shadow-2xs"
              >
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onScrollToSection("rooms")}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
            >
              <span>Explore Rooms</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              type="button"
              onClick={() =>
                featuredHostel ? onOpenHostelDetail(featuredHostel) : onScrollToSection("rooms")
              }
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#FFE8E8]/60 text-[#343434] border border-[#FECACA] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Schedule a Visit</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative order-1 lg:order-2">
          <div className="rounded-2xl overflow-hidden shadow-md relative bg-white h-[290px] sm:h-[340px]">
            <img
              src="/images/dock-marketplace.jpg"
              alt="Stay Like Home Cozy Furnished Hostel Room"
              className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/45 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-4 right-4 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-xs px-3.5 py-1.5 rounded-full shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-[#E05252]" />
              <span className="text-[10px] font-extrabold text-[#343434] uppercase tracking-wider">
                Homely Comfort ·{" "}
                {featuredHostel?.startingPrice
                  ? `From ₹${featuredHostel.startingPrice.toLocaleString()}/mo`
                  : "All-Inclusive"}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 bg-white px-4 py-3 rounded-2xl shadow-lg border border-[#F1F1F1] absolute -bottom-4 right-6">
            <span className="w-8 h-8 rounded-xl bg-[#FFE8E8] text-[#D13B3B] font-extrabold text-xs flex items-center justify-center">
              02
            </span>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#E05252]">
                Homely Living
              </div>
              <div className="text-xs font-bold text-[#343434]">
                Furnished Suites · Dining · Wi-Fi
              </div>
            </div>
          </div>
        </div>
      </div>

      <ScrollPathConnector direction="ltr" fromLabel="02" toLabel="03" />

      {/* Pathway Milestone 03 */}
      <div
        id="solution-community"
        className={`scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-[#F1F9FA] p-5 sm:p-8 rounded-3xl border transition-all duration-300 ${
          activeHighlight === "solution-community"
            ? "ring-2 ring-[#00AEEF] border-[#00AEEF] shadow-lg"
            : "border-[#BAD8DA]"
        }`}
      >
        <div className="lg:col-span-6 relative">
          <div className="rounded-2xl overflow-hidden shadow-md relative bg-[#EAF9FF] h-[290px] sm:h-[340px]">
            <img
              src="/images/login-home-students.jpg"
              alt="Tenants Connecting Easily at ZayoStays"
              className="w-full h-full object-cover object-center hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/45 via-transparent to-transparent pointer-events-none" />
            <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 bg-white/95 backdrop-blur-xs px-3.5 py-1.5 rounded-full shadow-xs border border-[#00AEEF]/30">
              <Users className="w-3.5 h-3.5 text-[#00AEEF]" />
              <span className="text-[10px] font-extrabold text-[#343434] uppercase tracking-wider">
                Tenant Community · 1000+ Residents
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 bg-white px-4 py-3 rounded-2xl shadow-lg border border-[#F1F1F1] absolute -bottom-4 left-6">
            <div className="w-8 h-8 rounded-xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0095CE]">
                Connect Easily
              </div>
              <div className="text-xs font-bold text-[#343434]">
                Roommates · Study Groups · Meetups
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-[#00AEEF] text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
              03
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-[#0095CE]">
              Vibrant Tenant Community
            </span>
          </div>

          <h3 className="text-2xl sm:text-3xl font-extrabold text-[#343434] leading-snug">
            Get Connected to People Easily
          </h3>
          <p className="text-sm sm:text-base text-[#575454] leading-relaxed">
            Moving to a new city feels welcoming when you meet like-minded roommates, bond over shared meals and weekend games, study together, and have instant help desk support.
          </p>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {[
              "Friendly Like-Minded Roommates",
              "Shared Lounges & Study Nooks",
              "Weekend Sports & Meetups",
              "24/7 Help Desk & Community Care",
            ].map((item) => (
              <li
                key={item}
                className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#BAD8DA]/80 shadow-2xs"
              >
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onScrollToSection("reviews")}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
            >
              <span>See Tenant Stories</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              type="button"
              onClick={onNavigateContact}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#DEF4FC] text-[#343434] border border-[#CAF1FF] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Talk to Support</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
