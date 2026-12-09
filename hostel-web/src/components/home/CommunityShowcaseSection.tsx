import { ArrowRight } from "lucide-react";
import { HOSTEL_TYPE_LABELS } from "@/lib/publicHostels";

interface CommunityShowcaseSectionProps {
  distinctLocations: string[];
  onFilterSelect: (location: string, type?: string) => void;
  onExploreRooms: () => void;
}

/** 12-column editorial photo showcase of ZayoStays stay categories and locations. */
export default function CommunityShowcaseSection({
  distinctLocations,
  onFilterSelect,
  onExploreRooms,
}: CommunityShowcaseSectionProps) {
  return (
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
                  onClick={() => onFilterSelect(loc)}
                  className="px-3.5 py-1.5 rounded-full bg-[#F7F7F7] hover:bg-[#DEF4FC] text-xs font-semibold text-[#575454] hover:text-[#00AEEF] border border-[#F1F1F1] hover:border-[#00AEEF]/60 transition-colors cursor-pointer"
                >
                  {loc}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left Large Featured Card */}
          <button
            type="button"
            onClick={() => onFilterSelect("", "CO-LIVING")}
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
                {HOSTEL_TYPE_LABELS["CO-LIVING"]}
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
              onClick={() => onFilterSelect("", "LADIES")}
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
                  {HOSTEL_TYPE_LABELS.LADIES}
                </span>
                <div className="text-base font-bold">10+ Hostel Partners</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onFilterSelect("", "GENTS")}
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
                  {HOSTEL_TYPE_LABELS.GENTS}
                </span>
                <div className="text-base font-bold">5+ Locations (Chennai)</div>
              </div>
            </button>
          </div>

          {/* Right Tall Dining & Cafe Feature Card */}
          <button
            type="button"
            onClick={onExploreRooms}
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
                Verified Hostels &amp; PG Residences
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
  );
}
