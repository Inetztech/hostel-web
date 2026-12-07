import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Search,
  X,
  MapPin,
  ArrowRight,
  Building2,
  ShieldCheck,
  Sparkles,
  Wifi,
  Utensils,
  BedDouble,
  Clock,
  Phone,
  CheckCircle2,
  Compass,
  SlidersHorizontal,
  MessageCircle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import MaintenancePageNotice from "@/components/MaintenancePageNotice";
import BrandLogo from "@/components/BrandLogo";
import HostelCardImage from "@/components/HostelCardImage";
import PublicRegisterForm from "@/components/PublicRegistrationForm";
import { getPublicRoomTypesForHostel, publicRegisterTenant } from "@/lib/store";
import { FraudCheckResponse } from "@/lib/types";
import {
  DEFAULT_HOSTEL_IMAGE,
  fetchPublicHostels,
  HOSTEL_TYPE_BADGE_CLASSES,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

type SortMode = "FEATURED" | "PRICE_ASC" | "PRICE_DESC";

const INCLUSION_HIGHLIGHTS = [
  {
    icon: BedDouble,
    title: "Move-In Ready Furnished Suites",
    description:
      "Clean twin, triple, and private rooms equipped with beds, storage wardrobes, study desks, and fresh linens.",
  },
  {
    icon: Utensils,
    title: "Homely Dining & Kitchen Access",
    description:
      "Hygienic daily meals, filtered drinking water, and resident dining lounges built around busy tenant and work routines.",
  },
  {
    icon: Wifi,
    title: "High-Speed Wi-Fi & Backup",
    description:
      "Reliable high-bandwidth fiber internet across rooms and common study zones, backed by inverter and power support.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Community & Security",
    description:
      "CCTV coverage in common areas, digital resident screening, and responsive warden/concierge assistance.",
  },
];

const BOOKING_STEPS = [
  {
    step: "01",
    title: "Browse & Compare Hostels",
    description:
      "Filter all available ZayoStays properties by neighborhood, stay category (Ladies, Gents, Co-Living), and monthly budget.",
  },
  {
    step: "02",
    title: "Schedule a Guided Visit",
    description:
      "Pick a convenient date and time slot on any hostel card to tour the rooms, dining area, and neighborhood in person.",
  },
  {
    step: "03",
    title: "Pre-Register Online",
    description:
      "Reserve your bed digitally with transparent monthly pricing, zero middleman brokerage, and direct concierge confirmation.",
  },
];

const STAY_GUIDELINES = [
  {
    title: "Transparent Monthly Rent",
    detail:
      "Displayed starting prices reflect real room sharing tariffs per month with clear breakdowns shared during your tour or pre-registration.",
  },
  {
    title: "Zero Brokerage Discovery",
    detail:
      "Browse, schedule visits, and connect directly with verified residence teams without paying hidden agent commissions.",
  },
  {
    title: "Flexible Support & Check-In",
    detail:
      "Reach our concierge desk daily for room availability, multi-branch transfers, or quick onboarding assistance.",
  },
];

export default function FindHostelsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [hostels, setHostels] = useState<PublicHostel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>(
    () => searchParams.get("q") || ""
  );
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>(
    () => searchParams.get("type") || "ALL"
  );
  const [selectedLocation, setSelectedLocation] = useState<string>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("FEATURED");

  const [selectedHostel, setSelectedHostel] = useState<PublicHostel | null>(null);
  const [activeTab, setActiveTab] = useState<"VISIT" | "REGISTER">("VISIT");
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("10:00 AM");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const loadAllHostels = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const enriched = await fetchPublicHostels();
      setHostels(enriched);
    } catch (err) {
      console.error("[FindHostelsPage] loadAllHostels failed:", err);
      if (!silent) toast.error("Failed to load hostels directory");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const IS_UNDER_MAINTENANCE = true;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    if (IS_UNDER_MAINTENANCE) return;
    loadAllHostels();
  }, [loadAllHostels]);

  const distinctLocations = useMemo(() => {
    const seen = new Set<string>();
    hostels.forEach((h) => {
      const loc = (h.city || h.location || "").trim();
      if (loc) seen.add(loc);
    });
    return Array.from(seen);
  }, [hostels]);

  const normalize = (v?: string) => (v || "").toLowerCase().trim();

  const filteredHostels = useMemo(() => {
    const q = normalize(searchQuery);
    const list = hostels.filter((h) => {
      const matchesType =
        selectedTypeFilter === "ALL" || h.type === selectedTypeFilter;
      if (!matchesType) return false;

      if (selectedLocation !== "ALL") {
        const locStr = normalize(h.city || h.location);
        if (locStr !== normalize(selectedLocation)) return false;
      }

      if (!q) return true;
      const haystack = [h.name, h.location, h.city, h.address, h.description]
        .map(normalize)
        .join(" ");
      return haystack.includes(q);
    });

    if (sortMode === "PRICE_ASC") {
      return [...list].sort(
        (a, b) => (a.startingPrice ?? Number.MAX_SAFE_INTEGER) - (b.startingPrice ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sortMode === "PRICE_DESC") {
      return [...list].sort(
        (a, b) => (b.startingPrice ?? -1) - (a.startingPrice ?? -1)
      );
    }
    return list;
  }, [hostels, searchQuery, selectedTypeFilter, selectedLocation, sortMode]);

  const handleOpenDetail = async (hostel: PublicHostel) => {
    setSelectedHostel(hostel);
    setActiveTab("VISIT");

    if (!hostel.roomTypes || hostel.roomTypes.length === 0) {
      try {
        const roomTypes = await getPublicRoomTypesForHostel(hostel.id);
        setSelectedHostel((prev) =>
          prev && String(prev.id) === String(hostel.id) ? { ...prev, roomTypes } : prev
        );
        setHostels((prev) =>
          prev.map((h) => (String(h.id) === String(hostel.id) ? { ...h, roomTypes } : h))
        );
      } catch (err) {
        console.error(`[FindHostelsPage] getPublicRoomTypesForHostel(${hostel.id}) failed`, err);
      }
    }
  };

  const handleVisitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(
      `Visit scheduled for ${selectedHostel?.name} on ${visitDate} at ${visitTime}!`
    );
    setVisitDate("");
    setFullName("");
    setPhone("");
    setSelectedHostel(null);
  };

  const handleRegisterSubmit = async (formData: FormData) => {
    try {
      const newTenant = await publicRegisterTenant(formData);
      const fraudCheck: FraudCheckResponse | null =
        (newTenant as any)?.fraudCheck ?? null;

      if (fraudCheck?.fraud) {
        toast.warning(
          "Reservation received. Our concierge team will verify credentials during review."
        );
      } else {
        toast.success(
          `Reservation submitted for ${selectedHostel?.name}! Your booking is now PENDING review.`
        );
      }
      setSelectedHostel(null);
    } catch (e: any) {
      toast.error(
        e?.response?.data?.message ||
          e?.message ||
          "Reservation submission failed. Please try again."
      );
      throw e;
    }
  };

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedTypeFilter("ALL");
    setSelectedLocation("ALL");
    setSortMode("FEATURED");
  };

  if (IS_UNDER_MAINTENANCE) {
    return <MaintenancePageNotice />;
  }

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white">
      <Navbar />

      {/* ── Directory Hero & Overview Header ── */}
      <section className="relative bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white pt-10 sm:pt-14 pb-10 px-4 sm:px-8 border-b border-[#DEF4FC] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-[380px] h-[380px] rounded-full bg-[#CAF1FF]/55 blur-3xl"
        />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl space-y-4">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#CAF1FF] text-[11px] font-bold tracking-wide text-[#343434] uppercase shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-[#00AEEF]" />
                ZayoStays Verified Residences Directory
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-tight text-[#343434] leading-[1.15]">
                Find Your Ideal{" "}
                <span className="text-[#00AEEF]">Hostel &amp; Co-Living Stay</span>
              </h1>

              <p className="text-sm sm:text-base text-[#575454] font-medium leading-relaxed max-w-2xl">
                Browse every verified ZayoStays property in one place — compare monthly room pricing, inspect real photos, filter by Ladies, Gents or Co-Living residences, and book your guided tour directly.
              </p>
            </div>

            {/* Quick Directory Summary Pills */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="bg-white rounded-2xl border border-[#DEF4FC] px-4 py-3.5 shadow-xs text-center">
                <div className="text-xl sm:text-2xl font-extrabold text-[#00AEEF]">
                  {loading ? "—" : hostels.length}
                </div>
                <div className="text-[11px] font-semibold text-[#575454] mt-0.5">
                  All Hostels
                </div>
              </div>
              <div className="bg-[#FFFBEB] rounded-2xl border border-[#FDE68A] px-4 py-3.5 shadow-xs text-center">
                <div className="text-xl sm:text-2xl font-extrabold text-[#D97706]">
                  {loading ? "—" : Math.max(1, distinctLocations.length)}
                </div>
                <div className="text-[11px] font-semibold text-[#575454] mt-0.5">
                  Areas Covered
                </div>
              </div>
              <div className="bg-[#FFF4F4] rounded-2xl border border-[#FECACA] px-4 py-3.5 shadow-xs text-center">
                <div className="text-xl sm:text-2xl font-extrabold text-[#E05252]">
                  0%
                </div>
                <div className="text-[11px] font-semibold text-[#575454] mt-0.5">
                  Brokerage
                </div>
              </div>
            </div>
          </div>

          {/* Search, Stay Category Tabs, Area Chips & Sort Toolbar */}
          <div className="mt-8 bg-white rounded-2xl border border-[#DEF4FC] shadow-[0_14px_38px_rgba(0,174,239,0.09)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              {/* Search Box */}
              <div className="flex-1 flex items-center gap-2.5 bg-[#F7F7F7] focus-within:bg-white rounded-xl border border-[#F1F1F1] focus-within:border-[#00AEEF] px-3.5 py-2.5 transition-colors">
                <Search className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by hostel name, area, street, or description..."
                  className="w-full bg-transparent text-xs sm:text-sm text-[#343434] placeholder-[#808080] font-medium outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="text-[#808080] hover:text-[#343434] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Stay Type Category Pills */}
              <div className="flex items-center gap-1 bg-[#F7F7F7] p-1.5 rounded-xl border border-[#F1F1F1] overflow-x-auto">
                {["ALL", "LADIES", "GENTS", "CO-LIVING"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSelectedTypeFilter(tab)}
                    className={`px-3.5 py-1.5 text-[11px] font-bold tracking-wide rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      selectedTypeFilter === tab
                        ? "bg-[#00AEEF] text-white shadow-xs"
                        : "text-[#575454] hover:text-[#00AEEF]"
                    }`}
                  >
                    {tab === "ALL" ? "All Stays" : HOSTEL_TYPE_LABELS[tab] ?? tab}
                  </button>
                ))}
              </div>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-2 bg-[#F7F7F7] border border-[#F1F1F1] rounded-xl px-3 py-2 shrink-0">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#00AEEF]" />
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  aria-label="Sort hostels"
                  className="bg-transparent text-xs font-semibold text-[#343434] outline-none cursor-pointer"
                >
                  <option value="FEATURED">Sort: Featured</option>
                  <option value="PRICE_ASC">Price: Low to High</option>
                  <option value="PRICE_DESC">Price: High to Low</option>
                </select>
              </div>
            </div>

            {/* Area Filter Chips + Count */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#F1F1F1]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#808080] mr-1">
                  Areas:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedLocation("ALL")}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    selectedLocation === "ALL"
                      ? "bg-[#DEF4FC] text-[#0095CE] border-[#00AEEF]/40"
                      : "bg-[#F7F7F7] text-[#575454] border-[#F1F1F1] hover:text-[#00AEEF]"
                  }`}
                >
                  All Areas
                </button>
                {distinctLocations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setSelectedLocation(loc)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer flex items-center gap-1 ${
                      selectedLocation === loc
                        ? "bg-[#DEF4FC] text-[#0095CE] border-[#00AEEF]/40"
                        : "bg-[#F7F7F7] text-[#575454] border-[#F1F1F1] hover:text-[#00AEEF]"
                    }`}
                  >
                    <MapPin className="w-3 h-3 text-[#00AEEF]" />
                    <span>{loc}</span>
                  </button>
                ))}
              </div>

              <div className="text-xs font-semibold text-[#575454]">
                Showing{" "}
                <span className="font-extrabold text-[#00AEEF]">
                  {filteredHostels.length}
                </span>{" "}
                of {hostels.length} hostels
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Complete Hostels Catalog Grid ── */}
      <section className="py-12 sm:py-16 px-4 sm:px-8 bg-[#F7F7F7]">
        <div className="max-w-7xl mx-auto">
          {loading ? (
            <div className="py-24 text-center text-[#808080]">
              <span className="w-8 h-8 border-2 border-[#CAF1FF] border-t-[#00AEEF] rounded-full animate-spin inline-block mb-3" />
              <div className="text-xs font-bold tracking-wider uppercase text-[#575454]">
                Loading All Hostels...
              </div>
            </div>
          ) : filteredHostels.length === 0 ? (
            <div className="py-20 text-center bg-white rounded-2xl border border-dashed border-[#CAF1FF] p-8">
              <Compass className="w-9 h-9 text-[#00AEEF] mx-auto mb-3" />
              <h2 className="text-lg font-bold text-[#343434]">
                No hostels match these filters
              </h2>
              <p className="text-xs sm:text-sm text-[#575454] mt-1">
                Clear active area or stay category filters to view all ZayoStays properties.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 text-xs font-bold text-white bg-[#00AEEF] hover:bg-[#0095CE] px-5 py-2.5 rounded-xl transition-colors cursor-pointer"
              >
                Show All Hostels
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredHostels.map((hostel) => {
                const amenitiesList =
                  hostel.amenities && hostel.amenities.length > 0
                    ? hostel.amenities.slice(0, 3)
                    : ["High-Speed Wi-Fi", "Housekeeping", "Verified Stay"];

                return (
                  <div
                    key={hostel.id}
                    className="bg-white rounded-2xl border border-[#F1F1F1] shadow-xs hover:shadow-xl hover:border-[#00AEEF]/60 transition-all duration-300 flex flex-col group overflow-hidden"
                  >
                    {/* Photo Carousel */}
                    <div className="relative h-60 overflow-hidden bg-[#343434]">
                      <HostelCardImage
                        images={
                          hostel.gallery && hostel.gallery.length > 0
                            ? hostel.gallery
                            : hostel.image
                              ? [hostel.image]
                              : []
                        }
                        alt={hostel.name}
                        fallback={DEFAULT_HOSTEL_IMAGE}
                      />

                      {hostel.type && (
                        <span
                          className={`absolute top-3.5 left-3.5 backdrop-blur-md text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border pointer-events-none ${
                            HOSTEL_TYPE_BADGE_CLASSES[hostel.type] ||
                            "bg-[#343434]/85 text-white border-white/15"
                          }`}
                        >
                          {HOSTEL_TYPE_LABELS[hostel.type] || hostel.type}
                        </span>
                      )}
                    </div>

                    {/* Card Details */}
                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        {hostel.location && (
                          <div className="text-[11px] font-semibold text-[#00AEEF] mb-1.5 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-[#00AEEF]" />
                            <span>{hostel.location}</span>
                            {hostel.city && hostel.city !== hostel.location && (
                              <span className="text-[#808080]">, {hostel.city}</span>
                            )}
                          </div>
                        )}

                        <h2 className="text-xl font-bold text-[#343434] mb-2 leading-snug group-hover:text-[#00AEEF] transition-colors">
                          {hostel.name}
                        </h2>

                        <p className="text-xs sm:text-[13px] text-[#575454] line-clamp-2 mb-4 font-normal leading-relaxed">
                          {hostel.description ||
                            "A premier boutique residence with high-speed fiber Wi-Fi, chef dining, and comfortable daily conveniences."}
                        </p>

                        {/* Quick Feature Pills */}
                        <div className="flex flex-wrap gap-1.5 mb-5">
                          {amenitiesList.map((amenity) => (
                            <span
                              key={amenity}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F7F7] border border-[#F1F1F1] text-[10px] font-semibold text-[#575454]"
                            >
                              <CheckCircle2 className="w-3 h-3 text-[#00AEEF]" />
                              <span>{amenity}</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Pricing & Actions */}
                      <div className="pt-4 border-t border-[#F1F1F1] flex items-center justify-between gap-3">
                        <div>
                          <span className="block text-[10px] text-[#808080] uppercase tracking-wider font-bold">
                            {hostel.startingPrice ? "Starting from" : "Inquire"}
                          </span>
                          {hostel.startingPrice ? (
                            <span className="text-xl font-extrabold text-[#343434]">
                              ₹{hostel.startingPrice.toLocaleString()}
                              <span className="text-[11px] font-medium text-[#575454] ml-1">
                                /month
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-[#575454]">
                              Contact Concierge
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(hostel)}
                            className="px-3.5 py-2 text-xs font-semibold text-[#343434] hover:text-[#00AEEF] border border-slate-200 hover:border-[#00AEEF] rounded-xl transition-colors cursor-pointer"
                          >
                            Book Visit
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/property/${hostel.id}`)}
                            className="px-4 py-2 bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-semibold rounded-xl transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <span>Details</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── Basic Details: What's Included in Every ZayoStays Residence ── */}
      <section className="py-16 px-4 sm:px-8 bg-white border-t border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Standard Amenities & Care</span>
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#343434] tracking-tight">
              What You Get With{" "}
              <span className="text-[#00AEEF]">Every ZayoStays Hostel</span>
            </h2>
            <p className="text-sm text-[#575454] mt-3 leading-relaxed">
              Every listed hostel follows standardized hygiene, comfort, and resident support benchmarks so tenants and working professionals can settle in smoothly from day one.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {INCLUSION_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-[#F7F7F7] rounded-2xl border border-[#F1F1F1] p-6 space-y-3 hover:border-[#00AEEF]/40 transition-colors"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center">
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

      {/* ── Basic Details: How Booking & Stay Policies Work ── */}
      <section className="py-16 px-4 sm:px-8 bg-[#F2FBFF] border-t border-[#DEF4FC]">
        <div className="max-w-7xl mx-auto space-y-12">
          <div>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] mb-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Simple Onboarding</span>
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#343434]">
                  How Finding &amp; Booking Your Hostel Works
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate("/")}
                className="inline-flex items-center gap-2 text-xs font-bold text-[#0095CE] hover:text-[#00AEEF] cursor-pointer"
              >
                <span>Back to Homepage Overview</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {BOOKING_STEPS.map((step, idx) => {
                const stepThemes = [
                  { card: "bg-white border-[#CAF1FF]", badge: "bg-[#00AEEF]" },
                  { card: "bg-[#FFFBEB] border-[#FDE68A]", badge: "bg-[#F59E0B]" },
                  { card: "bg-[#FFF4F4] border-[#FECACA]", badge: "bg-[#F26B6B]" },
                ];
                const theme = stepThemes[idx % stepThemes.length];
                return (
                  <div
                    key={step.step}
                    className={`rounded-2xl border p-6 shadow-xs space-y-3 ${theme.card}`}
                  >
                    <span className={`inline-flex w-9 h-9 rounded-xl text-white font-extrabold text-xs items-center justify-center ${theme.badge}`}>
                      {step.step}
                    </span>
                    <h3 className="text-lg font-extrabold text-[#343434]">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Key Stay Guidelines */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STAY_GUIDELINES.map((guide) => (
              <div
                key={guide.title}
                className="bg-white/90 rounded-2xl border border-[#DEF4FC] p-5 space-y-1.5"
              >
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#343434]">
                  <Building2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                  <span>{guide.title}</span>
                </div>
                <p className="text-xs text-[#575454] leading-relaxed">
                  {guide.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Schedule Visit & Pre-Register Modal ── */}
      {selectedHostel && (
        <div className="fixed inset-0 z-50 bg-[#343434]/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] sm:max-h-[85vh] h-full flex flex-col shadow-2xl border border-[#F1F1F1] overflow-hidden relative text-[#343434]">
            {/* Modal Header */}
            <div className="bg-[#00AEEF] text-white px-6 sm:px-8 py-5 flex items-center justify-between shrink-0">
              <div>
                <span className="text-[10px] font-bold tracking-[0.2em] text-[#CAF1FF] uppercase block mb-1">
                  Private Reservation
                </span>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                  {selectedHostel.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedHostel(null)}
                className="bg-white/20 text-white hover:bg-white/30 w-9 h-9 rounded-full flex items-center justify-center text-sm transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 items-start">
              {/* Left Column */}
              <div className="lg:col-span-5 p-6 sm:p-8 lg:sticky lg:top-0 space-y-5 bg-[#F7F7F7] border-r border-[#F1F1F1]">
                <div className="h-52 sm:h-60 rounded-xl overflow-hidden relative shadow-inner bg-[#343434]">
                  <HostelCardImage
                    images={
                      selectedHostel.gallery && selectedHostel.gallery.length > 0
                        ? selectedHostel.gallery
                        : selectedHostel.image
                          ? [selectedHostel.image]
                          : []
                    }
                    alt={selectedHostel.name}
                    fallback={DEFAULT_HOSTEL_IMAGE}
                  />
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] mb-1.5">
                    Residence Overview
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed font-normal">
                    {selectedHostel.description ||
                      "A verified luxury boutique residence offering maximum serenity, study comfort, and complete peace of mind."}
                  </p>
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex border-b border-[#F1F1F1] pb-3 mb-6 gap-6">
                    <button
                      type="button"
                      onClick={() => setActiveTab("VISIT")}
                      className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${
                        activeTab === "VISIT"
                          ? "text-[#00AEEF]"
                          : "text-[#808080] hover:text-[#343434]"
                      }`}
                    >
                      Book Tour
                      {activeTab === "VISIT" && (
                        <span className="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-[#00AEEF]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("REGISTER")}
                      className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${
                        activeTab === "REGISTER"
                          ? "text-[#00AEEF]"
                          : "text-[#808080] hover:text-[#343434]"
                      }`}
                    >
                      Pre-Register
                      {activeTab === "REGISTER" && (
                        <span className="absolute bottom-[-13px] left-0 right-0 h-0.5 bg-[#00AEEF]" />
                      )}
                    </button>
                  </div>

                  {activeTab === "VISIT" ? (
                    <form onSubmit={handleVisitSubmit} className="space-y-4">
                      <div>
                        <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your full name"
                          className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                          Contact Number
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98848 25258"
                          className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                            Visit Date
                          </label>
                          <input
                            type="date"
                            required
                            value={visitDate}
                            onChange={(e) => setVisitDate(e.target.value)}
                            className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold tracking-wider uppercase text-[#575454] mb-1.5">
                            Time Slot
                          </label>
                          <select
                            value={visitTime}
                            onChange={(e) => setVisitTime(e.target.value)}
                            className="w-full bg-[#F7F7F7] border border-slate-200 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#343434] outline-none focus:border-[#00AEEF] focus:bg-white transition-colors"
                          >
                            <option>10:00 AM</option>
                            <option>01:00 PM</option>
                            <option>04:00 PM</option>
                            <option>06:00 PM</option>
                          </select>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full mt-2 bg-[#00AEEF] hover:bg-[#0095CE] text-white font-semibold text-xs sm:text-sm tracking-wide py-3.5 rounded-xl transition-all active:scale-[0.99] shadow-sm cursor-pointer"
                      >
                        Confirm Tour Reservation
                      </button>
                    </form>
                  ) : (
                    <PublicRegisterForm
                      hostelName={selectedHostel.name}
                      roomTypes={selectedHostel.roomTypes}
                      onSubmit={handleRegisterSubmit}
                      onCancel={() => setSelectedHostel(null)}
                    />
                  )}
                </div>

                <p className="text-[11px] text-[#808080] text-center mt-6">
                  🔒 Encrypted and managed directly via ZayoStays Managed Residences.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ZayoStays Sky-Blue Footer ── */}
      <footer className="bg-[#CAF1FF] text-[#575454] pt-14 pb-10 px-4 sm:px-8 border-t border-[#9FE2FB]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-10 pb-10 border-b border-[#00AEEF]/20 text-center lg:text-left">
            <div className="max-w-sm flex flex-col items-center lg:items-start">
              <BrandLogo variant="resort" size="lg" />
              <p className="text-xs sm:text-[13px] text-[#575454] mt-4 leading-relaxed">
                Explore verified Ladies, Gents &amp; Co-Living residences across top neighborhoods with direct visits and instant pre-registration.
              </p>
              <a
                href="tel:+919884825258"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-[#343434] bg-white/85 hover:bg-white px-3.5 py-2 rounded-lg border border-white shadow-2xs transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#00AEEF]" />
                <span>Concierge Desk: +91 98848 25258</span>
              </a>
            </div>

            <div className="flex flex-wrap justify-center lg:justify-end gap-12 text-xs">
              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">
                  Stay Types
                </h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTypeFilter("LADIES");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Ladies Residence
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTypeFilter("GENTS");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Gents Residence
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTypeFilter("CO-LIVING");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Co-Living Suites
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">
                  Quick Links
                </h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Home
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/login")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Resident &amp; Owner Portal
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#575454]">
            <p>&copy; {new Date().getFullYear()} ZayoStays Managed Residences. All rights reserved.</p>
            <div className="flex items-center gap-6 mt-4 sm:mt-0">
              <span>Verified Properties</span>
              <span>Zero Brokerage</span>
              <span>24/7 Support</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating Concierge Call FAB */}
      <div className="fixed bottom-5 left-5 z-40 flex flex-col gap-3">
        <a
          href="tel:+919884825258"
          aria-label="Call Concierge Desk"
          className="w-12 h-12 rounded-full bg-[#0095CE] hover:bg-[#007EB0] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <Phone className="w-5 h-5" />
        </a>
      </div>
    </div>
  );
}
