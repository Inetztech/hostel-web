import {
  ArrowUpRight,
  BedDouble,
  CalendarCheck,
  CreditCard,
  Smartphone,
} from "lucide-react";

interface PlatformBentoSectionProps {
  onNavigateLogin: () => void;
  onExploreRooms: () => void;
}

interface PillarRow {
  title: string;
  description: string;
  icon: typeof Smartphone;
  action: "login" | "rooms";
  rowClass: string;
  iconBoxClass: string;
  offsetSquareClass: string;
  arrowBoxClass: string;
}

const PLATFORM_ROWS: PillarRow[] = [
  {
    title: "Hostel\nSoftware",
    description:
      "Digitize tenant check-ins, automate monthly rent and EB meter splits, and track meal timetables and support tickets cleanly.",
    icon: CreditCard,
    action: "login",
    rowClass:
      "bg-[#F3FBFF] hover:bg-[#DFF3FD] border-[#D4EEFC] hover:border-[#8AD7FA] hover:shadow-[0_10px_24px_rgba(0,174,239,0.1)]",
    iconBoxClass: "bg-[#00AEEF] group-hover:bg-[#0095CE] text-white",
    offsetSquareClass: "bg-[#BAE6FD] group-hover:bg-[#93DBFC]",
    arrowBoxClass:
      "bg-white/95 group-hover:bg-[#00AEEF] text-[#0095CE] group-hover:text-white border border-[#D4EEFC] group-hover:border-[#00AEEF]",
  },
  {
    title: "Tenant Leads &\nEnquiries",
    description:
      "Connect prospective students and working professionals directly with your hostel for guided visits and instant bed availability.",
    icon: CalendarCheck,
    action: "login",
    rowClass:
      "bg-[#FFFDF3] hover:bg-[#FEF3C7]/85 border-[#FDEBB1] hover:border-[#FCD34D] hover:shadow-[0_10px_24px_rgba(245,158,11,0.1)]",
    iconBoxClass: "bg-[#F59E0B] group-hover:bg-[#D97706] text-white",
    offsetSquareClass: "bg-[#FDE68A] group-hover:bg-[#FCD34D]",
    arrowBoxClass:
      "bg-white/95 group-hover:bg-[#F59E0B] text-[#D97706] group-hover:text-white border border-[#FDEBB1] group-hover:border-[#F59E0B]",
  },
  {
    title: "Zero-Brokerage\nStays",
    description:
      "Explore transparent monthly pricing, real room photos, 3-time daily meals, and standardized stay rules with zero middleman fees.",
    icon: BedDouble,
    action: "rooms",
    rowClass:
      "bg-[#FFF7F7] hover:bg-[#FFE6E6] border-[#FCD6D6] hover:border-[#FCA5A5] hover:shadow-[0_10px_24px_rgba(242,107,107,0.1)]",
    iconBoxClass: "bg-[#F26B6B] group-hover:bg-[#E05252] text-white",
    offsetSquareClass: "bg-[#FECACA] group-hover:bg-[#FCA5A5]",
    arrowBoxClass:
      "bg-white/95 group-hover:bg-[#F26B6B] text-[#E05252] group-hover:text-white border border-[#FCD6D6] group-hover:border-[#F26B6B]",
  },
];

/** ZayoStays platform highlights rendered as interactive light pastel rows. */
export default function PlatformBentoSection({
  onNavigateLogin,
  onExploreRooms,
}: PlatformBentoSectionProps) {
  return (
    <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-[#F1F1F1] text-[#343434]">
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-5xl mx-auto mb-10 sm:mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DEF4FC] text-[#00AEEF] text-[11px] font-bold tracking-wider uppercase mb-3">
            <Smartphone className="w-3.5 h-3.5" />
            <span>ZayoStays Tenant Platform</span>
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-[40px] font-extrabold tracking-tight leading-tight text-[#343434] sm:whitespace-nowrap">
            Software, Leads &amp;{" "}
            <span className="text-[#00AEEF]">Zero-Brokerage Stays</span>
          </h2>
          <p className="text-sm sm:text-[15px] text-[#575454] mt-3 leading-relaxed max-w-2xl mx-auto">
            Explore how ZayoStays brings digital hostel software, instant tenant admission leads, and comfortable zero-brokerage stays together in one seamless experience.
          </p>
        </div>

        <div className="space-y-4">
          {PLATFORM_ROWS.map((row) => {
            const RowIcon = row.icon;
            const handleAction =
              row.action === "rooms" ? onExploreRooms : onNavigateLogin;

            return (
              <button
                key={row.title}
                type="button"
                onClick={handleAction}
                className={`w-full group flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-8 border rounded-2xl px-6 sm:px-8 py-5 sm:py-6 shadow-[0_2px_14px_rgba(15,23,42,0.03)] hover:-translate-y-0.5 transition-all duration-200 text-left cursor-pointer ${row.rowClass}`}
              >
                <div className="flex items-center gap-5 sm:gap-7 shrink-0">
                  <div className="relative w-14 h-14 shrink-0 flex items-start justify-start">
                    <div
                      className={`w-11 h-11 rounded-lg flex items-center justify-center shadow-2xs transition-colors duration-200 relative z-10 ${row.iconBoxClass}`}
                    >
                      <RowIcon className="w-5 h-5" />
                    </div>
                    <span
                      aria-hidden="true"
                      className={`w-6 h-6 rounded-md absolute bottom-0 right-0 transition-colors duration-200 ${row.offsetSquareClass}`}
                    />
                  </div>

                  <h3 className="text-lg sm:text-[21px] font-bold text-[#1E293B] leading-snug sm:w-[175px] whitespace-pre-line">
                    {row.title}
                  </h3>
                </div>

                <p className="flex-1 text-xs sm:text-[13px] text-[#575454] leading-relaxed max-w-md">
                  {row.description}
                </p>

                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 self-end sm:self-center shadow-2xs transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${row.arrowBoxClass}`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}