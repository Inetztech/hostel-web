import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  getHostels,
  fetchAllPages,

  getHostelImagesBatch,
  getPublicStartingPrices,
  getPublicRoomTypesForHostel,
} from "@/lib/store";
import api from "@/lib/api";
import {
  HOSTEL_TYPE_LABELS,
  normalizeHostelType,
  PublicHostel,
  resolvePublicImageUrl,
} from "@/lib/publicHostels";
import Navbar from "@/components/Navbar";
import BrandLogo from "@/components/BrandLogo";
import PublicHostelCard from "@/components/public/PublicHostelCard";
import HostelBookingModal from "@/components/public/HostelBookingModal";
import SolutionPathwaysSection from "@/components/home/SolutionPathwaysSection";
import PlatformBentoSection from "@/components/home/PlatformBentoSection";
import CommunityShowcaseSection from "@/components/home/CommunityShowcaseSection";
import TribeReviewsSection from "@/components/home/TribeReviewsSection";
import EcosystemSection from "@/components/home/EcosystemSection";
import FaqSection from "@/components/home/FaqSection";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ArrowRight,
  Phone,
  ShieldCheck,
  Compass,
  Building2,
  Users,
  MessageCircle,
  LocateFixed,
} from "lucide-react";

export type Hostel = PublicHostel;

const DEFAULT_IMAGE = "/images/pathway-management.jpg";

export default function HomePage() {
  const navigate = useNavigate();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");
  const [selectedHostel, setSelectedHostel] = useState<Hostel | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeHighlight, setActiveHighlight] = useState<string | null>(null);

  const [heroSlideIndex, setHeroSlideIndex] = useState<number>(0);
  const [heroSliderPaused, setHeroSliderPaused] = useState<boolean>(false);

  const loadHostels = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const rawList = await fetchAllPages<Hostel>(
        (pg, size) => getHostels(pg, size),
        10
      );

      const hList: Hostel[] = await Promise.all(
        rawList.map(async (h) => {
          const rawCategory = h as Hostel & {
            hostelCategory?: string;
            hostel_category?: string;
          };
          let type = normalizeHostelType(
            (h.type as string | undefined) ??
              rawCategory.hostelCategory ??
              rawCategory.hostel_category
          );

          if (!type) {
            try {
              const res = await api.get(`/hostels/${h.id}/profile`);
              type = normalizeHostelType(res.data?.data?.hostelCategory);
            } catch {
              /* profile is optional */
            }
          }
          return { ...h, type };
        })
      );

      let imagesByHostelId: Record<number, import("@/lib/types").HostelImageDTO[]> = {};
      try {
        imagesByHostelId = await getHostelImagesBatch(hList.map((h) => Number(h.id)));
      } catch (err) {
        console.error("[HomePage] getHostelImagesBatch failed", err);
      }

      let minPriceByHostelId: Record<number, number> = {};
      try {
        minPriceByHostelId = await getPublicStartingPrices(hList.map((h) => Number(h.id)));
      } catch (err) {
        console.error("[HomePage] Failed to fetch public starting prices.", err);
      }

      const hListWithImages = hList.map((h) => {
        const images = imagesByHostelId[Number(h.id)];
        const minPrice = minPriceByHostelId[Number(h.id)];
        const withPrice = minPrice != null ? { ...h, startingPrice: minPrice } : h;

        if (!images || images.length === 0) return withPrice;

        const primary = images.find((img) => img.isPrimary) ?? images[0];
        const gallery = images
          .map((img) => resolvePublicImageUrl(img.imageUrl))
          .filter((u): u is string => !!u);

        return {
          ...withPrice,
          image: resolvePublicImageUrl(primary.imageUrl) || withPrice.image,
          gallery,
        };
      });

      setHostels(hListWithImages);
    } catch (err) {
      console.error("[HomePage] loadHostels failed:", err);
      if (!silent) toast.error("Failed to load residences");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHostels();

    const onFocus = () => loadHostels(true);
    const onVisibility = () => {
      if (document.visibilityState === "visible") loadHostels(true);
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [loadHostels]);

  const handleOpenDetail = async (hostel: Hostel) => {
    setSelectedHostel(hostel);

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
        console.error(`[HomePage] getPublicRoomTypesForHostel(${hostel.id}) failed`, err);
      }
    }
  };

  const normalize = (v?: string) => (v || "").toLowerCase().trim();

  const filteredHostels = useMemo(() => {
    const q = normalize(searchQuery);
    return hostels.filter((h) => {
      const matchesType = selectedTypeFilter === "ALL" || h.type === selectedTypeFilter;
      if (!matchesType) return false;
      if (!q) return true;

      const haystack = [
        h.name,
        h.location,
        h.city,
        h.address,
        h.type ? HOSTEL_TYPE_LABELS[h.type] : "",
      ]
        .map(normalize)
        .join(" ");

      return haystack.includes(q);
    });
  }, [hostels, selectedTypeFilter, searchQuery]);

  const distinctLocations = useMemo(() => {
    const set = new Set<string>();
    hostels.forEach((h) => {
      const loc = h.city || h.location;
      if (loc) set.add(loc);
    });
    return Array.from(set).slice(0, 8);
  }, [hostels]);

  const heroSlides = useMemo(() => {
    const slides = hostels.map((h) => ({
      image: h.image || h.gallery?.[0] || DEFAULT_IMAGE,
      hostel: h as Hostel | null,
    }));
    if (slides.length === 0) {
      slides.push({ image: "/images/hero-residence.jpg", hostel: null });
    }
    return slides;
  }, [hostels]);

  const safeHeroSlideIndex = heroSlides.length > 0 ? heroSlideIndex % heroSlides.length : 0;
  const activeHeroSlide = heroSlides[safeHeroSlideIndex];

  useEffect(() => {
    if (heroSlides.length <= 1 || heroSliderPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, heroSliderPaused]);

  const handleFooterLinkClick = (location: string, type?: string) => {
    setSearchQuery(location);
    setSelectedTypeFilter(type ?? "ALL");
    document.getElementById("rooms")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleNavClick = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setActiveHighlight(sectionId);
      setTimeout(() => setActiveHighlight(null), 2500);
    }
  };

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white">
      <Navbar onNavClick={handleNavClick} />

      {/* ── Architectural Editorial Split Hero + Bottom Solution Dock ── */}
      <section
        id="hero"
        className="relative bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white pt-7 sm:pt-10 lg:pt-12 pb-8 sm:pb-10 px-4 sm:px-8 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-[420px] h-[420px] rounded-full bg-[#CAF1FF]/55 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 -right-12 w-[260px] h-[260px] rounded-full bg-[#FFE8E8]/55 blur-3xl"
        />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-7 sm:space-y-8">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#CAF1FF] text-[11px] font-bold tracking-wide text-[#343434] uppercase shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-[#00AEEF] animate-pulse" />
                All-in-One Hostel Platform
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-[52px] font-extrabold tracking-[-0.01em] text-[#343434] leading-[1.38]">
                Manage, List &amp; Grow{" "}
                <span className="block mt-4 sm:mt-5 text-[#00AEEF]">Your Hostel Business</span>
              </h1>

              <p className="text-sm sm:text-base text-[#575454] font-medium leading-[1.9] max-w-2xl">
                A complete platform for hostel owners and residents — management software and a high-intent hostel marketplace with admission leads.
              </p>

              <div className="pt-2 space-y-4 max-w-2xl">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleNavClick("rooms");
                  }}
                  className="bg-white rounded-2xl shadow-[0_16px_40px_rgba(0,174,239,0.12)] border border-[#DEF4FC] p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                >
                  <div className="flex-1 flex items-center gap-3 px-3 py-1.5">
                    <Search className="w-4 h-4 text-[#00AEEF] shrink-0" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search location or room..."
                      className="w-full bg-transparent text-sm text-[#343434] placeholder-[#808080] font-medium outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="text-[#808080] hover:text-[#343434]"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleNavClick("rooms")}
                      title="Browse locations"
                      aria-label="Browse locations"
                      className="w-10 h-10 rounded-xl bg-[#DEF4FC] hover:bg-[#CAF1FF] text-[#00AEEF] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                    >
                      <LocateFixed className="w-4 h-4" />
                    </button>

                    <button
                      type="submit"
                      className="flex-1 sm:flex-initial bg-[#00AEEF] hover:bg-[#0095CE] active:scale-[0.99] text-white text-xs sm:text-sm font-semibold px-5 py-3 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-xs cursor-pointer group"
                    >
                      <span>Explore Hostels</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                    </button>
                  </div>
                </form>

                {/* Live Location Quick Pills (always reserve row height to prevent layout shift) */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5 min-h-[30px]">
                  {distinctLocations.length > 0 ? (
                    <>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#808080]">
                        Popular:
                      </span>
                      {distinctLocations.slice(0, 4).map((loc) => (
                        <button
                          key={loc}
                          type="button"
                          onClick={() => handleFooterLinkClick(loc)}
                          className="px-3 py-1 rounded-full bg-white hover:bg-[#DEF4FC] text-[11px] font-semibold text-[#343434] hover:text-[#00AEEF] border border-[#F1F1F1] hover:border-[#00AEEF]/40 shadow-2xs transition-all cursor-pointer flex items-center gap-1"
                        >
                          <MapPin className="w-3 h-3 text-[#00AEEF]" />
                          <span>{loc}</span>
                        </button>
                      ))}
                    </>
                  ) : loading ? (
                    <>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#808080]">
                        Popular:
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-[27px] w-24 rounded-full bg-white/80 border border-[#E5F4FB] animate-pulse"
                      />
                    </>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Right Zone: All-Hostels Auto-Sliding Photo Showcase */}
            <div className="lg:col-span-5 relative">
              <div
                onMouseEnter={() => setHeroSliderPaused(true)}
                onMouseLeave={() => setHeroSliderPaused(false)}
                className="group relative rounded-[28px] overflow-hidden h-[290px] sm:h-[345px] border-4 border-white shadow-[0_24px_60px_rgba(52,52,52,0.12)] bg-[#DEF4FC]"
              >
                {heroSlides.map((slide, idx) => {
                  const isActive = idx === safeHeroSlideIndex;
                  return (
                    <img
                      key={`${slide.hostel?.id ?? "fallback"}-${idx}`}
                      src={slide.image}
                      alt={slide.hostel?.name || "ZayoStays Managed Residences Architecture"}
                      onError={(e) => {
                        if (!e.currentTarget.src.endsWith("/images/hero-residence.jpg")) {
                          e.currentTarget.src = "/images/hero-residence.jpg";
                        }
                      }}
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${
                        isActive ? "opacity-100 scale-100 z-0" : "opacity-0 scale-105 pointer-events-none z-0"
                      }`}
                    />
                  );
                })}
                <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/55 via-transparent to-transparent pointer-events-none z-10" />

                <div className="absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-xs shadow-sm text-[11px] font-bold text-[#343434]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00AEEF]" />
                  <span>
                    {hostels.length > 0 ? `${hostels.length} Verified Stays` : "10+ Verified Partners"}
                  </span>
                </div>

                {heroSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroSlideIndex((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)
                      }
                      aria-label="Previous hostel image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-[#343434] shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length)}
                      aria-label="Next hostel image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-[#343434] shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                <div className="absolute bottom-3 left-3 right-3 z-20 bg-white/95 backdrop-blur-md rounded-xl px-3.5 py-2.5 shadow-lg border border-white flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#00AEEF] truncate leading-tight">
                      {activeHeroSlide?.hostel?.location || distinctLocations[0] || "Chennai"} ·{" "}
                      {activeHeroSlide?.hostel?.type
                        ? HOSTEL_TYPE_LABELS[activeHeroSlide.hostel.type] || "Featured Stay"
                        : "Featured Stay"}
                    </div>
                    <div className="text-xs sm:text-[13px] font-extrabold text-[#343434] truncate mt-0.5 leading-tight">
                      {activeHeroSlide?.hostel?.name || "ZayoStays Managed Residences"}
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-2.5">
                    {activeHeroSlide?.hostel?.startingPrice ? (
                      <div className="text-right leading-none">
                        <span className="text-xs sm:text-[13px] font-extrabold text-[#0095CE]">
                          ₹{activeHeroSlide.hostel.startingPrice.toLocaleString()}
                        </span>
                        <span className="block text-[9px] font-semibold text-[#575454] mt-0.5">
                          /month
                        </span>
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={() =>
                        activeHeroSlide?.hostel
                          ? handleOpenDetail(activeHeroSlide.hostel)
                          : handleNavClick("rooms")
                      }
                      className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00AEEF] hover:bg-[#0095CE] text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                    >
                      <span>{activeHeroSlide?.hostel ? "Book Visit" : "Explore"}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom 3-Column Horizontal Solution Launchpad Dock */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-10 sm:mt-12">
            {[
              {
                targetId: "solution-software",
                step: "01 · Software",
                title: "Explore Software",
                subtitle: "Hostel Management Software",
                image: "/images/dock-software.jpg",
                alt: "Hostel Management Software Dashboard",
              },
              {
                targetId: "solution-leads",
                step: "02 · Marketplace",
                title: "Get Leads",
                subtitle: "Hostel Marketplace & Leads",
                image: "/images/dock-marketplace.jpg",
                alt: "Hostel Marketplace and Rooms",
              },
              {
                targetId: "solution-community",
                step: "03 · Community",
                title: "Connect with Residents",
                subtitle: "Friendly Roommates & Community",
                image: "/images/login-home-students.jpg",
                alt: "Tenant Community and Roommates",
              },
            ].map((item) => (
              <button
                key={item.targetId}
                type="button"
                onClick={() => handleNavClick(item.targetId)}
                className="group relative rounded-2xl border bg-[#F2FBFF] hover:bg-[#E6F7FE] border-[#00AEEF]/60 hover:border-[#00AEEF] p-4 flex items-center justify-between gap-3 text-left shadow-md hover:shadow-lg -translate-y-0.5 hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#00AEEF]">
                    {item.step}
                  </span>
                  <h3 className="text-base font-extrabold leading-snug text-[#0095CE] group-hover:text-[#007EB0] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[#343434]/85 font-medium truncate">
                    {item.subtitle}
                  </p>
                </div>

                <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-[#F7F7F7] border border-[#CAF1FF] shrink-0">
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <span className="w-8 h-8 rounded-full bg-[#00AEEF] group-hover:bg-[#0095CE] text-white shadow-xs flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats & Trust Strip ── */}
      <section id="availability" className="bg-[#F7F7F7] border-y border-[#F1F1F1] py-6 sm:py-7 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-center">
          {[
            { icon: Building2, value: "10+", label: "Hostel Partners" },
            { icon: Users, value: "1000+", label: "Happy Residents" },
            { icon: MapPin, value: "5+", label: "Locations (Chennai)" },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="flex items-center justify-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#DEF4FC] border border-[#CAF1FF] flex items-center justify-center text-[#0095CE] shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-2xl font-extrabold text-[#007EB0] leading-none">
                    {stat.value}
                  </div>
                  <div className="text-xs text-[#343434] font-semibold mt-1">{stat.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SolutionPathwaysSection
        activeHighlight={activeHighlight}
        primaryLocation={distinctLocations[0]}
        featuredHostel={hostels[0]}
        onScrollToSection={handleNavClick}
        onOpenHostelDetail={handleOpenDetail}
        onNavigateContact={() => navigate("/contact")}
      />

      <PlatformBentoSection
        onNavigateLogin={() => navigate("/login")}
        onExploreRooms={() => handleNavClick("rooms")}
      />

      {/* ── Our Rooms & Properties Catalog (#rooms) ── */}
      <section id="rooms" className="scroll-mt-24 py-16 sm:py-20 px-4 sm:px-8 bg-[#F7F7F7] border-t border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 pb-6 border-b border-slate-200/80 gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#00AEEF] mb-1.5">
                Hostel Marketplace
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#343434] tracking-tight">
                Verified Hostels &amp; PG Residences
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative flex items-center bg-white rounded-xl border border-[#F1F1F1] px-3.5 py-2.5 w-full sm:w-64 shadow-2xs focus-within:border-[#00AEEF] transition-colors">
                <Search className="w-4 h-4 text-[#00AEEF] mr-2.5 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search location or room..."
                  className="w-full bg-transparent text-xs text-[#343434] placeholder-[#808080] font-medium outline-none"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery("")} aria-label="Clear search">
                    <X className="w-3.5 h-3.5 text-[#808080] hover:text-[#343434]" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 bg-white p-1.5 rounded-full border border-[#F1F1F1] shadow-2xs overflow-x-auto">
                {["ALL", "LADIES", "GENTS", "CO-LIVING"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setSelectedTypeFilter(tab)}
                    className={`px-3.5 py-1.5 text-[11px] font-bold tracking-wide rounded-full transition-all whitespace-nowrap cursor-pointer ${
                      selectedTypeFilter === tab
                        ? "bg-[#00AEEF] text-white shadow-xs"
                        : "text-[#575454] hover:text-[#00AEEF]"
                    }`}
                  >
                    {tab === "ALL" ? "All" : HOSTEL_TYPE_LABELS[tab] ?? tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-24 text-center text-[#808080]">
              <span className="w-8 h-8 border-2 border-[#CAF1FF] border-t-[#00AEEF] rounded-full animate-spin inline-block mb-3" />
              <div className="text-xs font-bold tracking-wider uppercase text-[#575454]">
                Loading Accommodations...
              </div>
            </div>
          ) : filteredHostels.length === 0 ? (
            <div className="py-20 text-center bg-white rounded-2xl border border-dashed border-[#CAF1FF] p-8">
              <Compass className="w-9 h-9 text-[#00AEEF] mx-auto mb-3" />
              <h3 className="text-lg font-bold text-[#343434]">No residences match your criteria</h3>
              <p className="text-xs sm:text-sm text-[#575454] mt-1">
                Try searching for another area or clear active filters.
              </p>
              {(searchQuery || selectedTypeFilter !== "ALL") && (
                <button
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedTypeFilter("ALL");
                  }}
                  className="mt-4 text-xs font-bold text-white bg-[#00AEEF] hover:bg-[#0095CE] px-5 py-2.5 rounded-xl transition-colors"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredHostels.map((hostel) => (
                <PublicHostelCard
                  key={hostel.id}
                  hostel={hostel}
                  fallbackImage={DEFAULT_IMAGE}
                  onBookVisit={handleOpenDetail}
                  onViewDetails={(h) => navigate(`/property/${h.id}`)}
                />
              ))}
            </div>
          )}

          {!loading && filteredHostels.length > 0 && (
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 bg-white rounded-2xl border border-[#DEF4FC] p-5 shadow-2xs">
              <div>
                <div className="text-sm font-extrabold text-[#343434]">
                  Want to compare pricing, room sharing, or area availability?
                </div>
                <p className="text-xs text-[#575454] mt-0.5">
                  Open our full searchable directory to filter all ZayoStays properties and book directly with 0% brokerage.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate("/find-hostels")}
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <span>View All Hostels Directory</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      <CommunityShowcaseSection
        distinctLocations={distinctLocations}
        onFilterSelect={handleFooterLinkClick}
        onExploreRooms={() => handleNavClick("rooms")}
      />

      <TribeReviewsSection />

      <EcosystemSection onNavigate={navigate} />

      <FaqSection onOpenContact={() => navigate("/contact")} />

      <HostelBookingModal
        hostel={selectedHostel}
        fallbackImage={DEFAULT_IMAGE}
        onClose={() => setSelectedHostel(null)}
      />

      {/* ── Footer ── */}
      <footer id="contact" className="bg-[#CAF1FF] text-[#575454] pt-16 pb-10 px-4 sm:px-8 border-t border-[#9FE2FB]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-12 pb-12 border-b border-[#00AEEF]/20 text-center lg:text-left">
            <div className="max-w-sm flex flex-col items-center lg:items-start">
              <BrandLogo variant="resort" size="lg" />
              <p className="text-xs sm:text-[13px] text-[#575454] mt-4 leading-relaxed font-normal">
                A complete platform for hostel owners and residents — management software and a high-intent hostel marketplace with admission leads.
              </p>
              <div className="mt-4 flex flex-wrap justify-center lg:justify-start gap-2.5">
                <a
                  href="tel:+919884825258"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#343434] bg-white/85 hover:bg-white px-3.5 py-2 rounded-lg border border-white shadow-2xs transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#00AEEF]" />
                  <span>+91 98848 25258</span>
                </a>
                <a
                  href="https://wa.me/919884825258"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#B45309] bg-[#FFFBEB] hover:bg-[#FEF3C7] px-3.5 py-2 rounded-lg border border-[#FDE68A] shadow-2xs transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            <div className="flex flex-wrap justify-center lg:justify-end gap-12 text-xs">
              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">Platform</h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  <li><button type="button" onClick={() => navigate("/find-hostels")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">Find Hostels</button></li>
                  <li><button type="button" onClick={() => navigate("/for-hostel-owners")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">For Hostel Owners</button></li>
                  <li><button type="button" onClick={() => navigate("/contact")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">Contact Support</button></li>
                </ul>
              </div>

              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">Locations</h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  {distinctLocations.slice(0, 4).map((loc) => (
                    <li key={loc}>
                      <button type="button" onClick={() => handleFooterLinkClick(loc)} className="hover:text-[#00AEEF] transition-colors cursor-pointer">
                        {loc}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">Portals</h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  <li><button type="button" onClick={() => navigate("/login")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">Resident Portal</button></li>
                  <li><button type="button" onClick={() => navigate("/login")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">Hostel Owner Admin</button></li>
                </ul>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#575454]">
            <p>&copy; {new Date().getFullYear()} ZayoStays Managed Residences. All rights reserved.</p>
            <div className="flex items-center gap-6 mt-4 sm:mt-0">
              <button type="button" onClick={() => navigate("/find-hostels")} className="hover:text-[#00AEEF] cursor-pointer transition-colors">All Hostels</button>
              <button type="button" onClick={() => navigate("/contact")} className="hover:text-[#00AEEF] cursor-pointer transition-colors">Help &amp; Support</button>
            </div>
          </div>
        </div>
      </footer>

      {/* ── Floating Support Call FAB ── */}
      <div className="fixed bottom-5 left-5 z-40 flex flex-col gap-3">
        <a
          href="tel:+919884825258"
          aria-label="Call Help Desk"
          className="w-12 h-12 rounded-full bg-[#0095CE] hover:bg-[#007EB0] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        >
          <Phone className="w-5 h-5" />
        </a>
      </div>
    </div>
  );
}