import { ArrowRight, CheckCircle2, MapPin } from "lucide-react";
import HostelCardImage from "@/components/HostelCardImage";
import {
  DEFAULT_HOSTEL_IMAGE,
  getHostelBlurb,
  HOSTEL_TYPE_BADGE_CLASSES,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

interface PublicHostelCardProps {
  hostel: PublicHostel;
  fallbackImage?: string;
  showAmenities?: boolean;
  onBookVisit: (hostel: PublicHostel) => void;
  onViewDetails: (hostel: PublicHostel) => void;
}

/** Reusable public hostel card with carousel, category badge, pricing, and visit/details actions. */
export default function PublicHostelCard({
  hostel,
  fallbackImage = DEFAULT_HOSTEL_IMAGE,
  showAmenities = false,
  onBookVisit,
  onViewDetails,
}: PublicHostelCardProps) {
  const images =
    hostel.gallery && hostel.gallery.length > 0
      ? hostel.gallery
      : hostel.image
        ? [hostel.image]
        : [];

  const amenitiesList =
    hostel.amenities && hostel.amenities.length > 0
      ? hostel.amenities.slice(0, 3)
      : ["High-Speed Wi-Fi", "24/7 Security", "Daily Dining"];

  return (
    <div className="bg-white rounded-2xl border border-[#F1F1F1] shadow-xs hover:shadow-xl hover:border-[#00AEEF]/60 transition-all duration-300 flex flex-col group overflow-hidden">
      {/* Photo Carousel */}
      <div className="relative h-60 overflow-hidden bg-[#343434]">
        <HostelCardImage images={images} alt={hostel.name} fallback={fallbackImage} />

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

          <p
            className={`text-xs sm:text-[13px] text-[#575454] line-clamp-2 font-normal leading-relaxed ${
              showAmenities ? "mb-4" : "min-h-[42px] mb-5"
            }`}
          >
            {getHostelBlurb(hostel)}
          </p>

          {showAmenities && (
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
          )}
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
                <span className="text-[11px] font-medium text-[#575454] ml-1">/month</span>
              </span>
            ) : (
              <span className="text-xs font-bold text-[#575454]">Contact Support</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onBookVisit(hostel)}
              className="px-3.5 py-2 text-xs font-semibold text-[#343434] hover:text-[#00AEEF] border border-slate-200 hover:border-[#00AEEF] rounded-xl transition-colors cursor-pointer"
            >
              Book Visit
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(hostel)}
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
}
