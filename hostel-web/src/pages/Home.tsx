import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  getHostels,
  fetchAllPages,
  publicRegisterTenant,
  getHostelImagesBatch,
  getPublicStartingPrices,
  getPublicRoomTypesForHostel,
} from "@/lib/store";
import api from "@/lib/api";
import { HOSTEL_TYPE_BADGE_CLASSES } from "@/lib/publicHostels";
import { FraudCheckResponse, PublicRoomTypeSummary } from "@/lib/types";
import PublicRegisterForm from "@/components/PublicRegistrationForm";
import Navbar from "@/components/Navbar";
import BrandLogo from "@/components/BrandLogo";
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ArrowRight,
  Phone,
  Sparkles,
  ShieldCheck,
  Compass,
  Building2,
  Users,
  CheckCircle2,
  Smartphone,
  MessageCircle,
  LocateFixed,
  ChevronDown,
  Clock,
  HelpCircle,
  Lock,
} from "lucide-react";

interface ScrollPathConnectorProps {
  direction: "rtl" | "ltr";
  fromLabel: string;
  toLabel: string;
}

function ScrollPathConnector({ direction, fromLabel, toLabel }: ScrollPathConnectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [progress, setProgress] = useState(0);
  const [pathLength, setPathLength] = useState(860);
  const [dotPos, setDotPos] = useState<{ x: number; y: number }>(() =>
    direction === "rtl" ? { x: 960, y: 6 } : { x: 200, y: 6 }
  );

  const pathD =
    direction === "rtl"
      ? "M 960 6 C 960 92, 200 44, 200 130"
      : "M 200 6 C 200 92, 960 44, 960 130";

  const startX = direction === "rtl" ? 960 : 200;
  const endX = direction === "rtl" ? 200 : 960;
  const gradId = `pathwayGrad-${direction}`;

  useEffect(() => {
    let rafId: number | null = null;

    const updateProgress = () => {
      rafId = null;
      const el = containerRef.current;
      const pathEl = pathRef.current;
      if (!el || !pathEl) return;

      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const startY = vh * 0.85;
      const endY = vh * 0.32;
      const center = rect.top + rect.height * 0.5;
      const raw = (startY - center) / Math.max(1, startY - endY);
      const clamped = Math.max(0, Math.min(1, raw));

      const total = pathEl.getTotalLength();
      if (total > 0) {
        setPathLength(total);
        const pt = pathEl.getPointAtLength(clamped * total);
        setDotPos({ x: pt.x, y: pt.y });
      }
      setProgress(clamped);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [direction]);

  const midpointReached = progress >= 0.45;
  const targetReached = progress >= 0.92;

  return (
    <div ref={containerRef} className="relative flex flex-col items-center justify-center select-none pointer-events-none">
      {/* Desktop Wide Curved Scroll-Animated SVG Path */}
      <div className="hidden lg:flex w-full max-w-[1160px] justify-center my-0">
        <svg viewBox="0 0 1160 136" fill="none" className="w-full h-[136px] overflow-visible">
          {/* Base Dashed Guide Path */}
          <path
            d={pathD}
            stroke="#CAF1FF"
            strokeWidth="3"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />

          {/* Scroll-Drawn Solid Active Cyan Path */}
          <path
            ref={pathRef}
            d={pathD}
            stroke={`url(#${gradId})`}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={pathLength}
            strokeDashoffset={pathLength * (1 - progress)}
            style={{ transition: "stroke-dashoffset 60ms linear" }}
          />

          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00AEEF" />
              <stop offset="100%" stopColor="#5CCEF9" />
            </linearGradient>
          </defs>

          {/* Top Box Anchor Node */}
          <circle cx={startX} cy="6" r="6" fill="#00AEEF" />
          <circle cx={startX} cy="6" r="10" fill="#00AEEF" fillOpacity="0.22" />

          {/* Midpoint Waypoint Badge */}
          <g transform="translate(580, 68)">
            <rect
              x="-38"
              y="-15"
              width="76"
              height="30"
              rx="15"
              fill={midpointReached ? "#00AEEF" : "#FFFFFF"}
              stroke="#00AEEF"
              strokeWidth="2"
              style={{ transition: "fill 250ms ease" }}
            />
            <text
              x="0"
              y="4"
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="800"
              fill={midpointReached ? "#FFFFFF" : "#00AEEF"}
              style={{ transition: "fill 250ms ease" }}
            >
              {fromLabel} → {toLabel}
            </text>
          </g>

          {/* Target Box Arrival Node */}
          <circle
            cx={endX}
            cy="130"
            r={targetReached ? 7 : 5}
            fill={targetReached ? "#00AEEF" : "#CAF1FF"}
            stroke="#00AEEF"
            strokeWidth="2"
            style={{ transition: "all 250ms ease" }}
          />
          {targetReached && (
            <circle cx={endX} cy="130" r="13" fill="#00AEEF" fillOpacity="0.28" />
          )}

          {/* Travelling Pulse Beacon Along Path */}
          {progress > 0.02 && progress < 0.99 && (
            <g transform={`translate(${dotPos.x}, ${dotPos.y})`}>
              <circle r="13" fill="#5CCEF9" fillOpacity="0.32" />
              <circle r="7" fill="#00AEEF" stroke="#FFFFFF" strokeWidth="2.5" />
            </g>
          )}
        </svg>
      </div>

      {/* Mobile / Tablet Vertical Scroll-Animated Connector */}
      <div className="flex lg:hidden flex-col items-center py-2.5">
        <div className="relative w-1 h-24 rounded-full bg-[#DEF4FC] overflow-hidden">
          <div
            className="w-full bg-gradient-to-b from-[#00AEEF] to-[#5CCEF9] rounded-full transition-all duration-75"
            style={{ height: `${Math.round(progress * 100)}%` }}
          />
        </div>
        <span
          className={`mt-1.5 px-3 py-0.5 rounded-full text-[10px] font-extrabold border transition-colors duration-300 ${midpointReached
            ? "bg-[#00AEEF] text-white border-[#00AEEF]"
            : "bg-white text-[#00AEEF] border-[#00AEEF]"
            }`}
        >
          {fromLabel} → {toLabel}
        </span>
      </div>
    </div>
  );
}

export interface Hostel {
  id: string | number;
  name: string;
  type?: "GENTS" | "LADIES" | "CO-LIVING";
  location?: string;
  city?: string;
  address?: string;
  startingPrice?: number;
  rating?: number;
  reviewsCount?: number;
  image?: string;
  gallery?: string[];
  description?: string;
  amenities?: string[];
  roomTypes?: PublicRoomTypeSummary[];
}

/* ───────────── Hostel type: DB value -> UI label ─────────────
   DB (hostel_category): GENTS | LADIES | CO_LIVING
   UI tabs / badges:     Gents Residence | Ladies Residence | Co-Living Suites */
const TYPE_LABELS: Record<string, string> = {
  LADIES: "Ladies Residence",
  GENTS: "Gents Residence",
  "CO-LIVING": "Co-Living Suites",
};

// Accepts GENTS, Gents, ladies, CO_LIVING, co-living, "Co Living" ... and returns a filter key.
const normalizeType = (v?: string | null): Hostel["type"] | undefined => {
  if (!v) return undefined;
  const t = v.toUpperCase().trim().replace(/[\s_]+/g, "-");
  return t === "GENTS" || t === "LADIES" || t === "CO-LIVING" ? t : undefined;
};

// Text shown on a hostel card / modal when the owner hasn't written a description yet
// (also covers descriptions that are only spaces or line breaks).
const FALLBACK_KIND: Record<string, string> = {
  LADIES: "ladies residence",
  GENTS: "gents residence",
  "CO-LIVING": "co-living residence",
};

const getHostelBlurb = (h: Hostel): string => {
  const own = (h.description ?? "").trim();
  if (own) return own;
  const place = h.location || h.city;
  const kind = (h.type && FALLBACK_KIND[h.type]) || "residence";
  return `${h.name} is a ${kind}${place ? ` in ${place}` : ""} with clean, comfortable rooms, Wi-Fi, daily housekeeping and a safe, friendly environment. Transparent monthly pricing and easy move-in — book a visit to see it in person.`;
};

const resolveImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = api.defaults.baseURL || "";
  let origin: string;
  try {
    origin = new URL(base, window.location.origin).origin;
  } catch {
    origin = window.location.origin;
  }
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

interface HostelCardImageProps {
  images: string[];
  alt: string;
  fallback: string;
}

function HostelCardImage({ images, alt, fallback }: HostelCardImageProps) {
  const slides = images.length > 0 ? images : [fallback];
  const [index, setIndex] = useState(0);
  const [erroredSlides, setErroredSlides] = useState<Record<number, boolean>>({});

  const safeIndex = index % slides.length;
  const src = erroredSlides[safeIndex] ? fallback : slides[safeIndex];
  const hasMultiple = slides.length > 1;

  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIndex((i) => (i + 1) % slides.length);
  };
  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setIndex((i) => (i - 1 + slides.length) % slides.length);
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#343434]">
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onClick={hasMultiple ? goNext : undefined}
        onError={() =>
          setErroredSlides((prev) => (prev[safeIndex] ? prev : { ...prev, [safeIndex]: true }))
        }
        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out ${hasMultiple ? "cursor-pointer" : ""
          }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/70 via-transparent to-transparent pointer-events-none" />

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photo"
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#343434]/75 hover:bg-[#00AEEF] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs border border-white/20"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next photo"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#343434]/75 hover:bg-[#00AEEF] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-xs border border-white/20"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
            {slides.map((_, i) => (
              <span
                key={i}
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full cursor-pointer transition-all duration-300 ${i === safeIndex ? "bg-white w-3.5" : "bg-white/40 w-1.5"
                  }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

interface TribeReview {
  id: string;
  quote: string;
  author: string;
  location: string;
  cardBg: string;
  tiltClass: string;
  badgeColor: string;
}

const TRIBE_REVIEWS: TribeReview[] = [
  {
    id: "tribe-1",
    quote:
      "Haven't tried hunting for a flat yet. Been staying at ZayoStays though. Got a clean room, dining space, and super friendly roommates — there is always a meetup or weekend game happening, never really felt lonely here.",
    author: "Karthik_S98",
    location: "Velachery, Chennai",
    cardBg: "bg-[#FADADD]",
    tiltClass: "-rotate-2 hover:rotate-0",
    badgeColor: "bg-[#FF4500]",
  },
  {
    id: "tribe-2",
    quote:
      "For me the biggest issue was finding people with the same interests after moving cities. I love playing badminton, and finding a consistent group felt tough at first. Recently connected with residents right inside my ZayoStays stay and now we play every Friday evening. Smooth management, quick support, and a genuinely warm community.",
    author: "Priya_Nandhan",
    location: "Adyar, Chennai",
    cardBg: "bg-[#E5DCFC]",
    tiltClass: "rotate-1 hover:rotate-0",
    badgeColor: "bg-[#FF4500]",
  },
  {
    id: "tribe-3",
    quote:
      "Honestly, I've been staying here for a few months now, and overall it's been a really comfortable experience. Rooms are bright, housekeeping stays on schedule, and the management never imposes unnecessary restrictions.",
    author: "Aravind_Dev7",
    location: "T. Nagar, Chennai",
    cardBg: "bg-[#CDF5E4]",
    tiltClass: "-rotate-1 hover:rotate-0",
    badgeColor: "bg-[#FF4500]",
  },
  {
    id: "tribe-4",
    quote:
      "Location-wise, this has easily been one of the better stays I've tried around OMR. The property is well maintained, verified resident check-ins keep everything peaceful, and the online portal makes rent and requests effortless.",
    author: "Sneha_R24",
    location: "OMR, Chennai",
    cardBg: "bg-[#CFE6FF]",
    tiltClass: "rotate-2 hover:rotate-0",
    badgeColor: "bg-[#FF4500]",
  },
  {
    id: "tribe-5",
    quote:
      "Booked a tour in two clicks and moved in the very next day. Transparent pricing with zero surprise charges — feels calm, social, and dependable.",
    author: "Rohan_K05",
    location: "Anna Nagar, Chennai",
    cardBg: "bg-[#FFEBD1]",
    tiltClass: "-rotate-1 hover:rotate-0",
    badgeColor: "bg-[#00AEEF]",
  },
];

function TribeReviewsSection() {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const scrollerRef = useRef<HTMLDivElement>(null);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const scrollTrack = (dir: "left" | "right") => {
    if (!scrollerRef.current) return;
    const step = 320;
    scrollerRef.current.scrollBy({
      left: dir === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  return (
    <section
      id="reviews"
      className="bg-white border-t border-[#F1F1F1] py-16 sm:py-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-10 sm:mb-12">
          <div className="hidden sm:block w-20" />
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#343434] tracking-tight text-center">
            Hear from our{" "}
            <span className="italic text-[#00AEEF]">Users!</span>
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollTrack("left")}
              aria-label="Scroll reviews left"
              className="w-9 h-9 rounded-full border border-[#F1F1F1] bg-[#F7F7F7] hover:bg-[#DEF4FC] hover:border-[#00AEEF]/50 text-[#343434] hover:text-[#00AEEF] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack("right")}
              aria-label="Scroll reviews right"
              className="w-9 h-9 rounded-full border border-[#F1F1F1] bg-[#F7F7F7] hover:bg-[#DEF4FC] hover:border-[#00AEEF]/50 text-[#343434] hover:text-[#00AEEF] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Taped Sticky-Note Row */}
      <div
        ref={scrollerRef}
        className="max-w-[1380px] mx-auto px-6 sm:px-10 pt-6 pb-8 flex items-stretch gap-7 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x snap-mandatory"
      >
        {TRIBE_REVIEWS.map((review) => {
          const isLong = review.quote.length > 215;
          const isExpanded = !!expandedIds[review.id];
          const displayQuote =
            isLong && !isExpanded
              ? `${review.quote.slice(0, 212).trimEnd()}...`
              : review.quote;

          return (
            <article
              key={review.id}
              className={`relative snap-start shrink-0 w-[280px] sm:w-[305px] lg:w-[310px] min-h-[295px] p-6 pt-8 flex flex-col justify-between shadow-[0_10px_28px_rgba(52,52,52,0.08)] transition-all duration-300 hover:-translate-y-1 ${review.cardBg} ${review.tiltClass}`}
            >
              {/* Translucent Top Masking Tape */}
              <div
                aria-hidden="true"
                className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-gradient-to-br from-[#F7E7AD]/90 to-[#E7CC6C]/85 shadow-2xs -rotate-1 pointer-events-none"
              />

              <div>
                <p className="text-[13px] sm:text-sm text-[#343434] leading-relaxed font-normal">
                  {displayQuote}
                </p>
                {isLong && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(review.id)}
                    className="mt-1.5 text-xs font-semibold text-[#343434] hover:text-[#00AEEF] underline decoration-[#343434]/30 underline-offset-2 cursor-pointer transition-colors"
                  >
                    {isExpanded ? "Show less" : "Show more"}
                  </button>
                )}
              </div>

              <div className="pt-6 flex items-end justify-between gap-3">
                <div>
                  <div className="text-sm sm:text-[15px] font-extrabold text-[#343434] tracking-tight">
                    {review.author}
                  </div>
                  <div className="text-xs text-[#575454] font-medium mt-0.5">
                    {review.location}
                  </div>
                </div>

                <span
                  aria-hidden="true"
                  className={`w-6 h-6 rounded-full ${review.badgeColor} text-white flex items-center justify-center shrink-0 shadow-2xs`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>("ALL");
  const [selectedHostel, setSelectedHostel] = useState<Hostel | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Navigation target highlight
  const [activeHighlight, setActiveHighlight] = useState<string | null>(null);

  // Hero All-Hostels Auto-Slider
  const [heroSlideIndex, setHeroSlideIndex] = useState<number>(0);
  const [heroSliderPaused, setHeroSliderPaused] = useState<boolean>(false);

  // Homepage FAQ Accordion
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Built for Tenants & Hostel Owners Interactive Role Tab
  const [activeEcosystemRole, setActiveEcosystemRole] = useState<"tenant" | "owner">("tenant");

  // Tab State inside Modal
  const [activeTab, setActiveTab] = useState<"VISIT" | "REGISTER">("VISIT");

  // Schedule Visit Form State
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("10:00 AM");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const DEFAULT_IMAGE = "/images/pathway-management.jpg";

  const loadHostels = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const rawList = await fetchAllPages<Hostel>(
        (pg, size) => getHostels(pg, size),
        10
      );

      // Give every hostel a usable `type` from the DB column hostel_category
      // (GENTS / LADIES / CO_LIVING -> GENTS / LADIES / CO-LIVING).
      const hList: Hostel[] = await Promise.all(
        rawList.map(async (h) => {
          let type = normalizeType(
            (h.type as string | undefined) ??
              (h as any).hostelCategory ??
              (h as any).hostel_category
          );

          // Fallback: the list endpoint doesn't send it, so read it from the profile endpoint.
          if (!type) {
            try {
              const res = await api.get(`/hostels/${h.id}/profile`);
              type = normalizeType(res.data?.data?.hostelCategory);
            } catch {
              /* profile is optional */
            }
          }
          return { ...h, type };
        })
      );

      let imagesByHostelId: Record<number, import("@/lib/types").HostelImageDTO[]> = {};
      try {
        imagesByHostelId = await getHostelImagesBatch(
          hList.map((h) => Number(h.id))
        );
      } catch (err) {
        console.error("[HomePage] getHostelImagesBatch failed", err);
      }

      let minPriceByHostelId: Record<number, number> = {};
      try {
        minPriceByHostelId = await getPublicStartingPrices(
          hList.map((h) => Number(h.id))
        );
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
          .map((img) => resolveImageUrl(img.imageUrl))
          .filter((u): u is string => !!u);

        return {
          ...withPrice,
          image: resolveImageUrl(primary.imageUrl) || withPrice.image,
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
        console.error(`[HomePage] getPublicRoomTypesForHostel(${hostel.id}) failed`, err);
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
          "Reservation received. Our support team will verify credentials during review."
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

  const normalize = (v?: string) => (v || "").toLowerCase().trim();

  const filteredHostels = useMemo(() => {
    const q = normalize(searchQuery);
    return hostels.filter((h) => {
      const matchesType =
        selectedTypeFilter === "ALL" || h.type === selectedTypeFilter;

      if (!matchesType) return false;
      if (!q) return true;

      // Search also matches the type label (e.g. typing "gents" or "co-living")
      const haystack = [h.name, h.location, h.city, h.address, h.type ? TYPE_LABELS[h.type] : ""]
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

  // Hero slider: one slide per hostel (falls back to a single static photo)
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

  const safeHeroSlideIndex =
    heroSlides.length > 0 ? heroSlideIndex % heroSlides.length : 0;
  const activeHeroSlide = heroSlides[safeHeroSlideIndex];

  useEffect(() => {
    if (heroSlides.length <= 1 || heroSliderPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [heroSlides.length, heroSliderPaused]);

  const footerLocationColumns = useMemo(() => {
    const byLocation = new Map<string, Set<string>>();
    hostels.forEach((h) => {
      const loc = h.city || h.location;
      if (!loc) return;
      if (!byLocation.has(loc)) byLocation.set(loc, new Set());
      if (h.type) byLocation.get(loc)!.add(h.type);
    });

    return Array.from(byLocation.entries())
      .slice(0, 4)
      .map(([location, types]) => ({
        location,
        types: Array.from(types),
      }));
  }, [hostels]);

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
      {/* ── Clean White Top Navbar ── */}
      <Navbar onNavClick={handleNavClick} />

      {/* ── ZayoStays Architectural Editorial Split Hero + Bottom Solution Dock ── */}
      <section
        id="hero"
        className="relative bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white pt-7 sm:pt-10 lg:pt-12 pb-8 sm:pb-10 px-4 sm:px-8 overflow-hidden"
      >
        {/* Subtle decorative soft cyan glow */}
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
            {/* Left Zone: Wider Typography + Generous Line & Block Gaps */}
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
                A complete platform for hostel owners and residents — management software, responsible resident verification, and a high-intent hostel marketplace with admission leads.
              </p>

              {/* Elevated Search Bar */}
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

                {/* Live Location & Category Quick Pills */}
                {distinctLocations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
                  </div>
                )}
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
                      className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${isActive
                        ? "opacity-100 scale-100 z-0"
                        : "opacity-0 scale-105 pointer-events-none z-0"
                        }`}
                    />
                  );
                })}
                <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/55 via-transparent to-transparent pointer-events-none z-10" />

                {/* Top-Right Verified Network Pill */}
                <div className="absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-xs shadow-sm text-[11px] font-bold text-[#343434]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00AEEF]" />
                  <span>
                    {hostels.length > 0 ? `${hostels.length} Verified Stays` : "10+ Verified Partners"}
                  </span>
                </div>

                {/* Prev / Next Controls */}
                {heroSlides.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroSlideIndex(
                          (prev) => (prev - 1 + heroSlides.length) % heroSlides.length
                        )
                      }
                      aria-label="Previous hostel image"
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-[#343434] shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroSlideIndex((prev) => (prev + 1) % heroSlides.length)
                      }
                      aria-label="Next hostel image"
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/85 hover:bg-white text-[#343434] shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}

                {/* Bottom Floating Compact Residence Preview with Amount & CTA Button */}
                <div className="absolute bottom-3 left-3 right-3 z-20 bg-white/95 backdrop-blur-md rounded-xl px-3.5 py-2.5 shadow-lg border border-white flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#00AEEF] truncate leading-tight">
                      {activeHeroSlide?.hostel?.location || distinctLocations[0] || "Chennai"} ·{" "}
                      {activeHeroSlide?.hostel?.type
                        ? TYPE_LABELS[activeHeroSlide.hostel.type] || "Featured Stay"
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
                targetId: "solution-verification",
                step: "03 · Verification",
                title: "Verify a Resident",
                subtitle: "Resident Verification Network",
                image: "/images/dock-verify.jpg",
                alt: "Resident Verification Shield Check-In",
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

      {/* ── Clean Balanced Stats & Trust Strip ── */}
      <section id="availability" className="bg-[#F7F7F7] border-y border-[#F1F1F1] py-6 sm:py-7 px-4 sm:px-8">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 text-center">
          <div className="flex items-center justify-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#DEF4FC] border border-[#CAF1FF] flex items-center justify-center text-[#0095CE] shrink-0">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-extrabold text-[#007EB0] leading-none">
                10+
              </div>
              <div className="text-xs text-[#343434] font-semibold mt-1">
                Hostel Partners
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#DEF4FC] border border-[#CAF1FF] flex items-center justify-center text-[#0095CE] shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-extrabold text-[#007EB0] leading-none">
                1000+
              </div>
              <div className="text-xs text-[#343434] font-semibold mt-1">
                Verified Residents
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#DEF4FC] border border-[#CAF1FF] flex items-center justify-center text-[#0095CE] shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-2xl font-extrabold text-[#007EB0] leading-none">
                5+
              </div>
              <div className="text-xs text-[#343434] font-semibold mt-1">
                Locations (Chennai)
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── ZayoStays Step-Pathway Section (#solutions) ── */}
      <section id="solutions" className="scroll-mt-24 pt-10 sm:pt-12 pb-16 sm:pb-20 px-4 sm:px-8 max-w-7xl mx-auto w-full overflow-hidden">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
            Designed for Tenants &amp; Residents
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-[#343434] tracking-tight leading-tight">
            Find, Stay &amp;{" "}
            <span className="text-[#00AEEF]">
              Connect Easily
            </span>
          </h2>
          <p className="text-sm sm:text-[15px] text-[#575454] leading-relaxed font-normal mt-4">
            Search verified hostels effortlessly, live comfortably like home, and connect with friendly people from day one.
          </p>
        </div>

        {/* Pathway Milestone 01: Easy to Search Hostel (Light Yellow Accent) */}
        <div
          id="solution-software"
          className={`scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-[#FFFBEB] p-5 sm:p-8 rounded-3xl border transition-all duration-300 ${activeHighlight === "solution-software"
            ? "ring-2 ring-[#00AEEF] border-[#00AEEF] shadow-lg"
            : "border-[#FDE68A]"
            }`}
        >
          {/* Left Full-Bleed Visual: Modern Verified Hostel Architecture */}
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
                  Smart Hostel Search · {distinctLocations[0] || "Chennai"}
                </span>
              </div>
            </div>

            {/* Floating Summary Pill */}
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

          {/* Right Content Block */}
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
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FDE68A]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Filter by Location &amp; Area</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FDE68A]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Ladies, Gents &amp; Co-Living</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FDE68A]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Transparent Monthly Pricing</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FDE68A]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>0% Brokerage · Direct Visits</span>
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavClick("rooms")}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
              >
                <span>Search Hostels</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#FEF3C7]/60 text-[#343434] border border-[#FDE68A] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Ask Support</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scroll-Animated Curved Path Connector 01 -> 02 */}
        <ScrollPathConnector direction="rtl" fromLabel="01" toLabel="02" />

        {/* Pathway Milestone 02: Stay Like Home (Light Red Accent) */}
        <div
          id="solution-leads"
          className={`scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-[#FFF4F4] p-5 sm:p-8 rounded-3xl border transition-all duration-300 ${activeHighlight === "solution-leads"
            ? "ring-2 ring-[#00AEEF] border-[#00AEEF] shadow-lg"
            : "border-[#FECACA]"
            }`}
        >
          {/* Left Content Block */}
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
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FECACA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Move-In Ready Furnished Rooms</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FECACA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Fresh Home-Style Daily Meals</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FECACA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Housekeeping &amp; High-Speed Wi-Fi</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#FECACA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Calm, Safe &amp; Hygienic Stay</span>
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavClick("rooms")}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
              >
                <span>Explore Rooms</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() =>
                  hostels[0] ? handleOpenDetail(hostels[0]) : handleNavClick("rooms")
                }
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#FFE8E8]/60 text-[#343434] border border-[#FECACA] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Schedule a Visit</span>
              </button>
            </div>
          </div>

          {/* Right Full-Bleed Visual: Cozy Sunlit Furnished Tenant Room */}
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
                  Homely Comfort · {hostels[0]?.startingPrice ? `From ₹${hostels[0].startingPrice.toLocaleString()}/mo` : "All-Inclusive"}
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

        {/* Scroll-Animated Curved Path Connector 02 -> 03 */}
        <ScrollPathConnector direction="ltr" fromLabel="02" toLabel="03" />

        {/* Pathway Milestone 03: Get Connected to People Easily (Sky Cyan / Sage Teal Accent) */}
        <div
          id="solution-verification"
          className={`scroll-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-[#F1F9FA] p-5 sm:p-8 rounded-3xl border transition-all duration-300 ${activeHighlight === "solution-verification"
            ? "ring-2 ring-[#00AEEF] border-[#00AEEF] shadow-lg"
            : "border-[#BAD8DA]"
            }`}
        >
          {/* Left Full-Bleed Visual: Tenants Connecting & Chatting Happily */}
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

          {/* Right Content Block */}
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
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#BAD8DA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Friendly Like-Minded Roommates</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#BAD8DA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Shared Lounges &amp; Study Nooks</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#BAD8DA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>Weekend Sports &amp; Meetups</span>
              </li>
              <li className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#343434] bg-white p-3 rounded-xl border border-[#BAD8DA]/80 shadow-2xs">
                <CheckCircle2 className="w-4 h-4 text-[#00AEEF] shrink-0" />
                <span>24/7 Help Desk &amp; Community Care</span>
              </li>
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavClick("reviews")}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-semibold shadow-sm transition-all cursor-pointer group"
              >
                <span>See Tenant Stories</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/contact")}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-[#DEF4FC] text-[#343434] border border-[#CAF1FF] text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Talk to Support</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ── ZayoStays 2×2 Pastel Bento Platform Showcase ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1] text-[#343434]">
        <div className="max-w-6xl mx-auto">
          {/* Section Header */}
          <div className="text-center max-w-5xl mx-auto mb-10 sm:mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#F2FBFF] text-[#0095CE] text-[11px] font-bold tracking-wider uppercase mb-3 border border-[#CAF1FF] shadow-2xs">
              <Smartphone className="w-3.5 h-3.5 text-[#00AEEF]" />
              <span>ZayoStays Tenant Platform</span>
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-[#343434] sm:whitespace-nowrap">
              Software, Leads &amp;{" "}
              <span className="text-[#00AEEF]">Verified Tenant Stays</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#575454] mt-3 leading-relaxed max-w-2xl mx-auto">
              Explore how ZayoStays brings digital hostel software, instant tenant admission leads, and verified tenant safety together in one simple experience.
            </p>
          </div>

          {/* 2×2 Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 01 · Top-Left Card: Hostel Software */}
            <div className="bg-[#EAF1FA] rounded-3xl pt-7 px-6 sm:px-9 pb-0 overflow-hidden flex flex-col justify-between border border-[#DCE6F3]">
              <div className="text-center max-w-md mx-auto">
                <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight">
                  Hostel Software
                </h3>
                <p className="text-xs sm:text-[13px] text-[#475569] mt-2 leading-relaxed">
                  Stay on top of digital tenant check-ins, monthly rent &amp; EB bills, support tickets, and meal timetables.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {["Paperless Check-In", "Rent & EB Alerts", "Portal Access"].map((chip) => (
                    <span
                      key={chip}
                      className="px-2.5 py-1 rounded-full bg-white/75 border border-[#D4E2F2] text-[10px] font-bold text-[#334155]"
                    >
                      ✓ {chip}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-white hover:bg-[#00AEEF] text-[#0F528A] hover:text-white border border-[#BFD2E8] hover:border-[#00AEEF] text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <span>Learn more</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bottom Workflow Branch Visual */}
              <div className="mt-5 flex flex-col items-center select-none">
                {/* Root Node */}
                <div className="bg-white rounded-full px-5 py-2 shadow-[0_6px_20px_rgba(15,23,42,0.06)] border border-white flex items-center gap-2.5 z-10">
                  <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#00AEEF] to-[#60A5FA] flex items-center justify-center">
                    <span className="w-2 h-2 rounded-full bg-white" />
                  </span>
                  <span className="text-xs font-extrabold text-[#1E293B]">ZayoStays OS</span>
                </div>

                {/* Top Root Stem */}
                <div className="w-px h-3.5 bg-[#BFD2E8]" />

                {/* 3 Bottom Connected Sub-Cards */}
                <div className="w-full grid grid-cols-12 gap-3 items-stretch">
                  {/* Left: Check-In */}
                  <div className="col-span-3 relative pt-7 flex flex-col">
                    <div className="absolute top-0 left-1/2 -right-3 h-px bg-[#BFD2E8]" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-7 bg-[#BFD2E8]" />
                    <div className="w-full flex-1 bg-white/90 rounded-t-2xl border border-b-0 border-white p-3 min-h-[118px] shadow-2xs">
                      <div className="flex items-center gap-1.5 mb-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
                        <span className="text-[10px] font-bold text-[#334155] truncate">Check-In</span>
                      </div>
                      <div className="space-y-1.5 text-[9.5px] font-semibold text-[#64748B]">
                        <div className="flex items-center gap-1.5 bg-[#F8FAFC] rounded-md px-2 py-1 truncate">
                          <span className="text-[#10B981] font-bold">✓</span>
                          <span className="truncate">ID Proof</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-[#F8FAFC] rounded-md px-2 py-1 truncate">
                          <span className="text-[#10B981] font-bold">✓</span>
                          <span className="truncate">Bed #204</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Center: Rent & EB Billing */}
                  <div className="col-span-6 relative pt-2.5 flex flex-col">
                    <div className="absolute top-0 inset-x-0 h-px bg-[#BFD2E8]" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-2.5 bg-[#00AEEF]/75" />
                    <div className="w-full flex-1 bg-white rounded-t-2xl border border-b-0 border-white p-3.5 sm:p-4 min-h-[136px] shadow-[0_-4px_20px_rgba(15,23,42,0.05)] relative overflow-hidden">
                      <div className="absolute top-0 inset-x-6 h-0.5 bg-gradient-to-r from-transparent via-[#00AEEF] to-transparent" />
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] shrink-0" />
                        <span className="text-xs font-extrabold text-[#1E293B]">Rent &amp; EB Billing</span>
                      </div>
                      <div className="text-[10px] font-semibold text-[#64748B] mb-2.5 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full border border-[#00AEEF] inline-block shrink-0" />
                        <span className="truncate">Automated Monthly Ledger</span>
                      </div>
                      <div className="space-y-1.5 text-[10px] font-semibold">
                        <div className="flex items-center justify-between bg-[#F8FAFC] rounded-lg px-2.5 py-1 text-[#334155]">
                          <span className="truncate">Monthly Rent</span>
                          <span className="text-[9px] font-bold text-[#059669] bg-[#ECFDF5] px-1.5 py-0.5 rounded">Clear</span>
                        </div>
                        <div className="flex items-center justify-between bg-[#F8FAFC] rounded-lg px-2.5 py-1 text-[#334155]">
                          <span className="truncate">EB Meter Split</span>
                          <span className="text-[9px] font-bold text-[#0095CE] bg-[#F2FBFF] px-1.5 py-0.5 rounded">Auto</span>
                        </div>
                        <div className="flex items-center justify-between bg-[#F8FAFC] rounded-lg px-2.5 py-1 text-[#334155]">
                          <span className="truncate">Support Ticket</span>
                          <span className="text-[9px] font-bold text-[#64748B] bg-[#F1F5F9] px-1.5 py-0.5 rounded">Live</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Meals */}
                  <div className="col-span-3 relative pt-7 flex flex-col">
                    <div className="absolute top-0 -left-3 right-1/2 h-px bg-[#BFD2E8]" />
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-7 bg-[#BFD2E8]" />
                    <div className="w-full flex-1 bg-white/90 rounded-t-2xl border border-b-0 border-white p-3 min-h-[118px] shadow-2xs">
                      <div className="flex items-center gap-1.5 mb-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#8B5CF6] shrink-0" />
                        <span className="text-[10px] font-bold text-[#334155] truncate">Meals</span>
                      </div>
                      <div className="space-y-1.5 text-[9.5px] font-semibold text-[#64748B]">
                        <div className="bg-[#F8FAFC] rounded-md px-2 py-1 truncate">Breakfast · 8AM</div>
                        <div className="bg-[#F8FAFC] rounded-md px-2 py-1 truncate">Dinner · 8PM</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 02 · Top-Right Card: Tenant Leads & Enquiries */}
            <div className="bg-[#F3EFE0] rounded-3xl px-6 sm:px-9 py-7 flex flex-col justify-between gap-5 border border-[#E8E1CA]">
              {/* Top Avatar Arc + Pill Button */}
              <div className="flex flex-col items-center justify-center pt-1 select-none">
                <div className="flex items-center justify-center gap-3 sm:gap-5">
                  {[
                    { label: "OMR", bg: "bg-[#FDE68A] text-[#92400E]", offset: "translate-y-3", size: "w-9 h-9" },
                    { label: "Guindy", bg: "bg-[#BAE6FD] text-[#075985]", offset: "translate-y-1", size: "w-11 h-11" },
                    { label: "Tour", bg: "bg-[#00AEEF] text-white ring-4 ring-[#FDE68A]", offset: "-translate-y-1.5", size: "w-[54px] h-[54px]", active: true },
                    { label: "Adyar", bg: "bg-[#FBCFE8] text-[#9D174D]", offset: "translate-y-1", size: "w-11 h-11" },
                    { label: "Vel", bg: "bg-[#BBF7D0] text-[#166534]", offset: "translate-y-3", size: "w-9 h-9" },
                  ].map((item) => (
                    <div key={item.label} className={`relative flex flex-col items-center ${item.offset}`}>
                      <div
                        className={`${item.size} rounded-full ${item.bg} border-2 border-white shadow-sm flex items-center justify-center text-[10px] font-extrabold`}
                      >
                        {item.active ? <Users className="w-5 h-5" /> : item.label}
                      </div>
                      {item.active && (
                        <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#334155] shadow-xs border border-[#E2E8F0] whitespace-nowrap">
                          Tenant Lead
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="mt-4 px-5 py-2.5 rounded-full bg-white hover:bg-[#FFFBEB] text-xs font-extrabold text-[#334155] shadow-[0_6px_18px_rgba(15,23,42,0.06)] border border-white flex items-center gap-2 transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <span className="text-[#00AEEF] font-black text-sm leading-none">+</span>
                  <span>Book Guided Visit</span>
                </button>
              </div>

              {/* Bottom Copy */}
              <div className="text-center max-w-md mx-auto">
                <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight">
                  Tenant Leads &amp; Enquiries
                </h3>
                <p className="text-xs sm:text-[13px] text-[#57534E] mt-2 leading-relaxed">
                  Connect tenants directly with verified hostels for guided visits, instant bed availability, and 0% brokerage.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {["Live Bed Status", "Direct Hostel Call", "0% Brokerage"].map((chip) => (
                    <span
                      key={chip}
                      className="px-2.5 py-1 rounded-full bg-white/75 border border-[#E5DEC4] text-[10px] font-bold text-[#57534E]"
                    >
                      ✓ {chip}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-white hover:bg-[#00AEEF] text-[#334155] hover:text-white border border-[#DFD5B9] hover:border-[#00AEEF] text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <span>Learn more</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 03 · Bottom-Left Card: Verify Tenant */}
            <div className="bg-[#DCF0D5] rounded-3xl px-6 sm:px-9 py-7 flex flex-col justify-between gap-5 border border-[#CBE4C2] relative overflow-hidden">
              {/* Top Staggered Verification Pills over Vertical Grid */}
              <div className="relative py-4 w-full flex flex-col justify-center select-none">
                <div className="absolute inset-0 grid grid-cols-6 pointer-events-none">
                  <div className="border-r border-[#C4DFBA]/70 h-full" />
                  <div className="border-r border-[#C4DFBA]/70 h-full" />
                  <div className="border-r border-[#C4DFBA]/70 h-full" />
                  <div className="border-r border-[#C4DFBA]/70 h-full" />
                  <div className="border-r border-[#C4DFBA]/70 h-full" />
                  <div className="h-full" />
                </div>

                <div className="relative z-10 space-y-3.5">
                  <div className="flex justify-start pl-3 sm:pl-8">
                    <div className="px-4 py-2 rounded-full bg-[#DCF0D5]/95 border border-[#9EC690] shadow-2xs flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#F97316] to-[#FDBA74] ring-2 ring-white/70" />
                      <span className="text-xs font-bold text-[#143D1B]">Aadhaar &amp; Phone ID</span>
                    </div>
                  </div>
                  <div className="flex justify-end pr-2 sm:pr-6">
                    <div className="px-4 py-2 rounded-full bg-[#DCF0D5]/95 border border-[#9EC690] shadow-2xs flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#22C55E] to-[#86EFAC] ring-2 ring-white/70" />
                      <span className="text-xs font-bold text-[#143D1B]">Zero Pending Dues</span>
                    </div>
                  </div>
                  <div className="flex justify-center pl-4">
                    <div className="px-4 py-2 rounded-full bg-[#DCF0D5]/95 border border-[#9EC690] shadow-2xs flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-gradient-to-tr from-[#00AEEF] to-[#93C5FD] ring-2 ring-white/70" />
                      <span className="text-xs font-bold text-[#143D1B]">Safe Hostel Match</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Copy */}
              <div className="text-center max-w-md mx-auto">
                <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#113318] tracking-tight">
                  Verify Tenant
                </h3>
                <p className="text-xs sm:text-[13px] text-[#325938] mt-2 leading-relaxed">
                  Responsible phone &amp; ID verification plus peer safety insights for tenants and families alike.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {["1000+ Verified", "Clean Record Check", "Trusted Community"].map((chip) => (
                    <span
                      key={chip}
                      className="px-2.5 py-1 rounded-full bg-white/75 border border-[#BBDCAE] text-[10px] font-bold text-[#143D1B]"
                    >
                      ✓ {chip}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-white hover:bg-[#00AEEF] text-[#143D1B] hover:text-white border border-[#AED3A2] hover:border-[#00AEEF] text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <span>Learn more</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 04 · Bottom-Right Card: Zero-Brokerage Stays */}
            <div className="bg-[#FCEBF5] rounded-3xl pt-7 px-6 sm:px-9 pb-0 overflow-hidden flex flex-col justify-between gap-4 border border-[#F5D6E8]">
              <div className="text-center max-w-md mx-auto">
                <h3 className="text-2xl sm:text-[26px] font-extrabold text-[#1E293B] tracking-tight">
                  Zero-Brokerage Stays
                </h3>
                <p className="text-xs sm:text-[13px] text-[#644858] mt-2 leading-relaxed">
                  Give tenants crystal-clear monthly pricing, verified room photos, and standardized stay rules with direct owner visits.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                  {["10+ Partner Hostels", "No Middleman Fee", "Transparent Pricing"].map((chip) => (
                    <span
                      key={chip}
                      className="px-2.5 py-1 rounded-full bg-white/80 border border-[#F2CCE1] text-[10px] font-bold text-[#4A253A]"
                    >
                      ✓ {chip}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleNavClick("rooms")}
                  className="inline-flex items-center gap-2 mt-4 px-5 py-2 rounded-full bg-white hover:bg-[#00AEEF] text-[#4A253A] hover:text-white border border-[#EBC4DA] hover:border-[#00AEEF] text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  <span>Learn more</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Bottom 3 Clean Document Cards Peeking Up */}
              <div className="grid grid-cols-3 gap-3 items-end select-none">
                {[
                  {
                    accent: "via-[#FB923C]",
                    dot: "bg-[#FB923C]",
                    label: "Visit Pass",
                    sub: "Direct Booking",
                    items: ["0% Brokerage", "Instant Slot", "Guided Tour"],
                  },
                  {
                    accent: "via-[#00AEEF]",
                    dot: "bg-[#00AEEF]",
                    label: "Rent & EB",
                    sub: "No Surprises",
                    items: ["Fixed Monthly", "EB Meter Log", "PDF Receipt"],
                  },
                  {
                    accent: "via-[#EC4899]",
                    dot: "bg-[#EC4899]",
                    label: "House Rules",
                    sub: "Daily Comfort",
                    items: ["Wi-Fi 24/7", "Safe Entry", "Meal Timings"],
                  },
                ].map((doc) => (
                  <div
                    key={doc.label}
                    className="bg-white rounded-t-2xl border border-b-0 border-white p-3.5 pb-4 shadow-[0_-4px_18px_rgba(15,23,42,0.04)] relative overflow-hidden"
                  >
                    <div className={`absolute top-0 inset-x-3 h-0.5 bg-gradient-to-r from-transparent ${doc.accent} to-transparent`} />
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${doc.dot}`} />
                      <span className="text-[10px] font-extrabold text-[#334155] truncate">{doc.label}</span>
                    </div>
                    <div className="text-[8.5px] font-semibold text-[#94A3B8] mb-2 truncate">{doc.sub}</div>
                    <div className="space-y-1.5">
                      {doc.items.map((item) => (
                        <div key={item} className="flex items-center gap-1.5 text-[9.5px] font-semibold text-[#475569]">
                          <span className="w-1 h-1 rounded-full bg-[#00AEEF] shrink-0" />
                          <span className="truncate">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Our Rooms & Properties Catalog (#rooms) ── */}
      <section id="rooms" className="scroll-mt-24 py-16 sm:py-20 px-4 sm:px-8 bg-[#F7F7F7] border-t border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 pb-6 border-b border-slate-200/80 gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#00AEEF] mb-1.5">
                Hostel Marketplace
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#343434] tracking-tight">
                Verified Hostels & PG Residences
              </h2>
            </div>

            {/* Filter Tabs & Search */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Search */}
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

              {/* Category Filter Pills: All | Ladies Residence | Gents Residence | Co-Living Suites */}
              <div className="flex items-center gap-1 bg-white p-1.5 rounded-full border border-[#F1F1F1] shadow-2xs overflow-x-auto">
                {["ALL", "LADIES", "GENTS", "CO-LIVING"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setSelectedTypeFilter(tab)}
                    className={`px-3.5 py-1.5 text-[11px] font-bold tracking-wide rounded-full transition-all whitespace-nowrap cursor-pointer ${selectedTypeFilter === tab
                      ? "bg-[#00AEEF] text-white shadow-xs"
                      : "text-[#575454] hover:text-[#00AEEF]"
                      }`}
                  >
                    {tab === "ALL" ? "All" : TYPE_LABELS[tab] ?? tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Properties Grid */}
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
              <h3 className="text-lg font-bold text-[#343434]">
                No residences match your criteria
              </h3>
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
                      fallback={DEFAULT_IMAGE}
                    />

                    {/* Type badge: Ladies Residence / Gents Residence / Co-Living Suites */}
                    {hostel.type && (
                      <span
                        className={`absolute top-3.5 left-3.5 backdrop-blur-md text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full border pointer-events-none ${HOSTEL_TYPE_BADGE_CLASSES[hostel.type] ||
                          "bg-[#343434]/85 text-white border-white/15"
                          }`}
                      >
                        {TYPE_LABELS[hostel.type] || hostel.type}
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      {(hostel.location || hostel.city) && (
                        <div className="text-[11px] font-semibold text-[#00AEEF] mb-1.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#00AEEF]" />
                          <span>{hostel.location || hostel.city}</span>
                          {hostel.location && hostel.city && hostel.city !== hostel.location && (
                            <span className="text-[#808080]">, {hostel.city}</span>
                          )}
                        </div>
                      )}

                      <h3 className="text-xl font-bold text-[#343434] mb-2 leading-snug group-hover:text-[#00AEEF] transition-colors">
                        {hostel.name}
                      </h3>

                      <p className="text-xs sm:text-[13px] text-[#575454] line-clamp-2 min-h-[42px] mb-5 font-normal leading-relaxed">
                        {getHostelBlurb(hostel)}
                      </p>
                    </div>

                    {/* Bottom Pricing & Actions */}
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
                            Contact Support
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

      {/* ── ZayoStays Editorial Bento Showcase ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-2.5">
                ZayoStays Residences
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-[#343434] tracking-tight">
                Spaces Built for <span className="text-[#00AEEF]">Modern Living</span>
              </h2>
            </div>

            {distinctLocations.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {distinctLocations.slice(0, 5).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleFooterLinkClick(loc)}
                    className="px-3.5 py-1.5 rounded-full bg-[#F7F7F7] hover:bg-[#DEF4FC] text-xs font-semibold text-[#575454] hover:text-[#00AEEF] border border-[#F1F1F1] hover:border-[#00AEEF]/60 transition-colors cursor-pointer"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 12-Column Asymmetric Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Left Large Featured Card */}
            <button
              type="button"
              onClick={() => handleFooterLinkClick("", "CO-LIVING")}
              className="md:col-span-5 relative rounded-3xl overflow-hidden min-h-[320px] md:min-h-[420px] group text-left cursor-pointer shadow-xs"
            >
              <img
                src="/images/community-lounge.jpg"
                alt="Co-Living Suites"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/85 via-[#343434]/20 to-transparent" />
              <div className="relative z-10 h-full flex flex-col justify-end p-6 text-white">
                <span className="inline-block w-fit px-3 py-1 rounded-full bg-[#00AEEF] text-white text-[10px] font-bold uppercase tracking-wider mb-2">
                  {TYPE_LABELS["CO-LIVING"]}
                </span>
                <h3 className="text-xl sm:text-2xl font-extrabold leading-snug">
                  1000+ Verified Residents
                </h3>
                <p className="text-xs text-slate-200 mt-1">
                  Explore shared lounges, study corners, and verified co-living stays.
                </p>
              </div>
            </button>

            {/* Middle Stacked Pair */}
            <div className="md:col-span-4 grid grid-cols-1 gap-5">
              <button
                type="button"
                onClick={() => handleFooterLinkClick("", "LADIES")}
                className="relative rounded-3xl overflow-hidden min-h-[200px] group text-left cursor-pointer shadow-xs"
              >
                <img
                  src="/images/pathway-management.jpg"
                  alt="Ladies Residence"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/80 via-transparent to-transparent" />
                <div className="relative z-10 h-full flex flex-col justify-end p-5 text-white">
                  <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-[#FFE8E8]/95 text-[#D13B3B] text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    {TYPE_LABELS.LADIES}
                  </span>
                  <div className="text-base font-bold">10+ Hostel Partners</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleFooterLinkClick("", "GENTS")}
                className="relative rounded-3xl overflow-hidden min-h-[200px] group text-left cursor-pointer shadow-xs"
              >
                <img
                  src="/images/pathway-marketplace.jpg"
                  alt="Gents Residence"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/80 via-transparent to-transparent" />
                <div className="relative z-10 h-full flex flex-col justify-end p-5 text-white">
                  <span className="inline-block w-fit px-2.5 py-0.5 rounded-full bg-[#FEF3C7]/95 text-[#B45309] text-[10px] font-bold uppercase tracking-wider mb-1.5">
                    {TYPE_LABELS.GENTS}
                  </span>
                  <div className="text-base font-bold">5+ Locations (Chennai)</div>
                </div>
              </button>
            </div>

            {/* Right Tall Dining & Cafe Feature Card */}
            <button
              type="button"
              onClick={() => handleNavClick("rooms")}
              className="md:col-span-3 relative rounded-3xl overflow-hidden min-h-[320px] md:min-h-[420px] group text-left cursor-pointer shadow-xs"
            >
              <img
                src="/images/community-dining.jpg"
                alt="Verified Hostels & PG Residences"
                className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#343434]/85 via-[#343434]/15 to-transparent" />
              <div className="relative z-10 h-full flex flex-col justify-end p-6 text-white">
                <span className="inline-block w-fit px-3 py-1 rounded-full bg-[#FFFBEB]/95 text-[#B45309] text-[10px] font-bold uppercase tracking-wider mb-2">
                  Hostel Marketplace
                </span>
                <div className="text-lg font-extrabold leading-snug">
                  Verified Hostels & PG Residences
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5CCEF9] mt-2">
                  <span>Explore Hostels</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* ── Sticky-Note Tribe Reviews Section ── */}
      <TribeReviewsSection />

      {/* ── Built for Tenants & Hostel Owners · Clean Split Feature Card & Tabbed Key Features ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-[#FAFBFD] border-t border-slate-200/70 text-[#0F172A]">
        <div className="max-w-6xl mx-auto">
          {/* Section Heading */}
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#111827] tracking-tight leading-tight">
              Built for{" "}
              <span className="text-[#00AEEF]">Tenants &amp; Hostel Owners</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#575454] mt-3 leading-relaxed max-w-2xl mx-auto">
              Whether you are finding a verified hostel stay or managing daily hostel operations, ZayoStays brings everything together cleanly.
            </p>
          </div>

          {/* Top Two-Panel Showcase Card */}
          <div className="bg-white rounded-[28px] border border-slate-200/80 p-3 sm:p-4 shadow-[0_10px_35px_rgba(15,23,42,0.03)] grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
            {/* Left Soft Grey Content Panel */}
            <div className="lg:col-span-8 bg-[#F7F8FA] rounded-[20px] p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                {/* Clean Role Switcher Pills */}
                <div className="inline-flex items-center gap-1 bg-white border border-slate-200/80 rounded-full p-1 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setActiveEcosystemRole("tenant")}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${activeEcosystemRole === "tenant"
                      ? "bg-[#0F172A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#0F172A]"
                      }`}
                  >
                    For Tenants
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveEcosystemRole("owner")}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${activeEcosystemRole === "owner"
                      ? "bg-[#0F172A] text-white shadow-2xs"
                      : "text-slate-600 hover:text-[#0F172A]"
                      }`}
                  >
                    For Hostel Owners
                  </button>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#111827] tracking-tight leading-[1.14]">
                  {activeEcosystemRole === "tenant"
                    ? "Verified stays made simple"
                    : "Smart hostel operations tools"}
                </h2>

                <p className="text-xs sm:text-sm text-[#575454] leading-relaxed max-w-xl">
                  {activeEcosystemRole === "tenant"
                    ? "Finding a trusted hostel stay has never been easier. ZayoStays gives tenants verified Ladies, Gents, and Co-Living properties across Chennai with transparent monthly pricing, real room photos, Wi-Fi, dining, and guided visits."
                    : "Running a hostel business has never been smoother. Digitize tenant admissions, automated rent & EB billing, expenses, and multi-branch teams while screening prospective tenants across the ZayoStays partner network."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      activeEcosystemRole === "tenant"
                        ? "/find-hostels"
                        : "/for-hostel-owners"
                    )
                  }
                  className="text-sm font-bold text-[#111827] hover:text-[#00AEEF] underline underline-offset-4 decoration-[#111827]/70 hover:decoration-[#00AEEF] transition-colors cursor-pointer"
                >
                  {activeEcosystemRole === "tenant"
                    ? "Get Started Now"
                    : "Explore Owner Portal"}
                </button>

                {activeEcosystemRole === "tenant" ? (
                  <a
                    href="https://wa.me/919884825258"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp Support</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate("/verification-network")}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0095CE] hover:text-[#00AEEF] transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Verification Network</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Soft Glow Metric Box */}
            <div className="lg:col-span-4 rounded-[20px] bg-gradient-to-br from-[#F4F6FD] via-[#EEF1FC] to-[#E4E7FB] border border-[#E2E5F8] p-7 sm:p-8 flex flex-col justify-center gap-6 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-[#818CF8]/30 blur-2xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-4 right-6 w-28 h-28 rounded-full bg-[#00AEEF]/15 blur-2xl"
              />

              {(activeEcosystemRole === "tenant"
                ? [
                  {
                    icon: CheckCircle2,
                    iconClass: "text-emerald-500",
                    value: "0%",
                    label: "Brokerage Fee",
                  },
                  {
                    icon: Users,
                    iconClass: "text-[#6366F1]",
                    value: "1000+",
                    label: "Verified Tenants",
                  },
                ]
                : [
                  {
                    icon: Building2,
                    iconClass: "text-emerald-500",
                    value: "10+",
                    label: "Hostel Partners",
                  },
                  {
                    icon: ShieldCheck,
                    iconClass: "text-[#6366F1]",
                    value: "5+",
                    label: "Chennai Areas",
                  },
                ]
              ).map((stat) => {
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
                      <div className="text-xs font-medium text-[#64748B] mt-1.5">
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Folder-Tab Container: KEY FEATURES */}
          <div className="mt-5">
            {/* Folder Tab Notch */}
            <div className="flex items-center relative z-10 -mb-px">
              <div className="inline-flex items-center gap-2.5 bg-white border border-slate-200/80 border-b-white rounded-t-2xl px-5 py-2.5">
                <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-[#6366F1] to-[#00AEEF] ring-4 ring-[#6366F1]/15" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E293B]">
                  Key Features
                </span>
              </div>
            </div>

            {/* Wide White 4-Column Divided Body */}
            <div className="bg-white rounded-b-[26px] rounded-tr-[26px] border border-slate-200/80 p-6 sm:p-8 shadow-[0_10px_35px_rgba(15,23,42,0.03)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x divide-slate-200/80">
                {(activeEcosystemRole === "tenant"
                  ? [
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
                  ]
                  : [
                    {
                      title: "Automated Rent & EB Billing",
                      desc: "Calculate monthly room rent and electricity splits effortlessly.",
                    },
                    {
                      title: "Cross-Hostel ID Screening",
                      desc: "Verify prospective tenants by phone or ID across partners.",
                    },
                    {
                      title: "Direct Marketplace Tour Leads",
                      desc: "Receive verified resident enquiries with zero middlemen.",
                    },
                    {
                      title: "Role-Based Staff Portal",
                      desc: "Manage branches, expenses, and warden access securely.",
                    },
                  ]
                ).map((feat) => (
                  <div key={feat.title} className="lg:px-6 first:lg:pl-1 last:lg:pr-1">
                    <h3 className="text-base sm:text-[18px] font-semibold text-[#111827] leading-snug tracking-tight">
                      {feat.title}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-2 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Frequently Asked Questions · Clean Split Showcase + Direct Contact Card ── */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-slate-200/70 text-[#111827]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Heading + Direct Contact Support Card */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] mb-2">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Common Questions</span>
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-tight text-[#111827] leading-[1.12]">
                Frequently asked
                <br />
                questions
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mt-3 max-w-sm">
                Explore answers to common questions from ZayoStays tenants and partner hostel owners, or contact us directly.
              </p>
            </div>

            {/* Direct Contact Number & WhatsApp Support Card */}
            <div className="bg-gradient-to-br from-[#F2FBFF] via-[#FFFBEB]/85 to-[#FFF4F4]/70 rounded-2xl border border-[#CAF1FF] p-5 sm:p-6 shadow-2xs space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#FDE68A] text-[#B45309] text-[10px] font-extrabold uppercase tracking-wider">
                  <Clock className="w-3 h-3 text-[#D97706]" />
                  <span>Daily · 9:00 AM – 9:00 PM IST</span>
                </span>
              </div>

              <div className="space-y-2.5">
                <a
                  href="tel:+919884825258"
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white hover:bg-[#DEF4FC]/60 border border-[#DEF4FC] shadow-2xs transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                      <Phone className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#0095CE]">
                        Call Desk
                      </div>
                      <div className="text-sm font-extrabold text-[#111827]">
                        +91 98848 25258
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#00AEEF]" />
                </a>

                <a
                  href="https://wa.me/919884825258"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white hover:bg-[#FEF3C7]/60 border border-[#FDE68A] shadow-2xs transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </span>
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
                        WhatsApp Desk
                      </div>
                      <div className="text-sm font-extrabold text-[#111827]">
                        Chat on +91 98848 25258
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#D97706]" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => navigate("/contact")}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
              >
                <span>Open Full Contact &amp; Enquiry Page</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right 6-Row Crisp Accordion Stack Matched to Left Column Height */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            {[
              {
                q: "Are there any brokerage or middleman fees on ZayoStays?",
                a: "No. ZayoStays charges 0% brokerage to tenants and working professionals. You browse verified hostels, book guided tours, or pre-register directly with the residence.",
              },
              {
                q: "Which Chennai areas and stay categories do you cover?",
                a: "We currently partner with verified Ladies, Gents, and Co-Living residences across 5+ Chennai neighborhoods including Guindy, OMR, Velachery, Adyar, and Anna Nagar.",
              },
              {
                q: "How quickly can I schedule a hostel visit or reserve a bed?",
                a: "Click Book Visit on any residence card to pick a date and time slot in seconds, or message our support team directly on WhatsApp (+91 98848 25258) for immediate guidance.",
              },
              {
                q: "How does the ZayoStays Tenant Verification Network work?",
                a: "Authorized partner hostels can verify prospective tenants by phone number or ID proof before admission to check for prior pending dues, absconding flags, or proof-backed records.",
              },
              {
                q: "How can hostel owners list rooms and use the management software?",
                a: "Visit our For Hostel Owners page or open the Portal Login to get started. Our onboarding team sets up branches, room categories, automated rent/EB billing, and digital tenant check-ins.",
              },
              {
                q: "How can I contact the ZayoStays support team today?",
                a: "Our support team is available daily from 9:00 AM – 9:00 PM IST via call or WhatsApp at +91 98848 25258, or through our Contact page for room tours and onboarding help.",
              },
            ].map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={faq.q}
                  className={`rounded-xl border transition-all flex-1 flex flex-col justify-center ${isOpen
                    ? "bg-white border-[#93C5FD] shadow-[0_8px_24px_rgba(0,174,239,0.07)]"
                    : "bg-white border-slate-200/80 hover:border-[#BAE6FD]"
                    }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="text-sm sm:text-[15px] font-semibold text-[#111827]">
                      {faq.q}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isOpen
                        ? "rotate-180 text-[#0095CE]"
                        : "text-slate-500"
                        }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 sm:px-6 pb-4 text-xs sm:text-[13px] text-[#64748B] leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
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
                  {selectedHostel.type ? TYPE_LABELS[selectedHostel.type] : "Private Reservation"}
                </span>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                  {selectedHostel.name}
                </h2>
              </div>

              <button
                onClick={() => setSelectedHostel(null)}
                className="bg-white/20 text-white hover:bg-white/30 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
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
                    fallback={DEFAULT_IMAGE}
                  />
                </div>

                <div>
                  <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] mb-1.5">
                    Residence Overview
                  </h3>
                  <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed font-normal">
                    {getHostelBlurb(selectedHostel)}
                  </p>
                </div>
              </div>

              {/* Right Column */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex border-b border-[#F1F1F1] pb-3 mb-6 gap-6">
                    <button
                      onClick={() => setActiveTab("VISIT")}
                      className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${activeTab === "VISIT"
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
                      onClick={() => setActiveTab("REGISTER")}
                      className={`text-xs font-bold uppercase tracking-wider transition-all pb-1 relative cursor-pointer ${activeTab === "REGISTER"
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

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#808080] text-center mt-6">
                  <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                  Encrypted and managed directly via ZayoStays Managed Residences.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Zolostays-Style Light Sky-Blue Footer (#CAF1FF) ── */}
      <footer id="contact" className="bg-[#CAF1FF] text-[#575454] pt-16 pb-10 px-4 sm:px-8 border-t border-[#9FE2FB]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-12 pb-12 border-b border-[#00AEEF]/20 text-center lg:text-left">
            {/* Brand Logo */}
            <div className="max-w-sm flex flex-col items-center lg:items-start">
              <BrandLogo variant="resort" size="lg" />
              <p className="text-xs sm:text-[13px] text-[#575454] mt-4 leading-relaxed font-normal">
                A complete platform for hostel owners and residents — management software, responsible resident verification, and a high-intent hostel marketplace with admission leads.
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

            {/* Quick Links */}
            <div className="flex flex-wrap justify-center lg:justify-end gap-12 text-xs">
              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">Platform</h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  <li><button type="button" onClick={() => navigate("/find-hostels")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">Find Hostels</button></li>
                  <li><button type="button" onClick={() => navigate("/for-hostel-owners")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">For Hostel Owners</button></li>
                  <li><button type="button" onClick={() => navigate("/verification-network")} className="hover:text-[#00AEEF] transition-colors cursor-pointer">Verification Network</button></li>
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
              <button type="button" onClick={() => navigate("/verification-network")} className="hover:text-[#00AEEF] cursor-pointer transition-colors">Trust &amp; Verification</button>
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