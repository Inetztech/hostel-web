import { useNavigate } from "react-router-dom";
import { Phone } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

/** Shared public footer and floating WhatsApp/Call concierge buttons for ZayoStays pages. */
export default function PublicFooter() {
  const navigate = useNavigate();

  return (
    <>
      <footer className="bg-[#CAF1FF] text-[#575454] pt-14 pb-10 px-4 sm:px-8 border-t border-[#9FE2FB]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-10 pb-10 border-b border-[#00AEEF]/20 text-center lg:text-left">
            <div className="max-w-sm flex flex-col items-center lg:items-start">
              <BrandLogo variant="resort" size="lg" />
              <p className="text-xs sm:text-[13px] text-[#575454] mt-4 leading-relaxed">
                A complete platform for hostel owners and residents — management software, responsible resident verification, and a high-intent hostel marketplace.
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
                  Explore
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
                      onClick={() => navigate("/find-hostels")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Find Hostels
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/for-hostel-owners")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      For Hostel Owners
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/verification-network")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Verification Network
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/contact")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Contact
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h5 className="font-bold uppercase tracking-wider mb-4 text-[#343434]">
                  Portals
                </h5>
                <ul className="space-y-2.5 text-[#575454] font-medium">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/login")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Resident Portal
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate("/login")}
                      className="hover:text-[#00AEEF] transition-colors cursor-pointer"
                    >
                      Hostel Owner Admin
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
    </>
  );
}
