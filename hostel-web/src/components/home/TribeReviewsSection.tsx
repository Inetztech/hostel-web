import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";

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

/** Horizontal sticky-note testimonial carousel for the Home page. */
export default function TribeReviewsSection() {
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
            Hear from our <span className="italic text-[#00AEEF]">Users!</span>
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
