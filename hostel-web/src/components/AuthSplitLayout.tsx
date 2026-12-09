import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

interface AuthSplitLayoutProps {
  topLinkTo?: string;
  topLinkLabel?: string;
  heroImage?: string;
  heroAlt?: string;
  heroTitle: string;
  heroDescription: string;
  showSupport?: boolean;
  children: ReactNode;
}

/** Full-screen split authentication shell shared across public auth pages. */
export default function AuthSplitLayout({
  topLinkTo = "/login",
  topLinkLabel = "Back to Sign In",
  heroImage = "/images/login-home-students.jpg",
  heroAlt = "ZayoStays Hostel Residence",
  heroTitle,
  heroDescription,
  showSupport = true,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="w-full min-h-[100dvh] md:h-[100dvh] bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] grid grid-cols-1 md:grid-cols-12 md:overflow-hidden selection:bg-[#00AEEF] selection:text-white">
      {/* Left Full-Bleed Residence Visual + Frosted Glass Overlay */}
      <div className="hidden md:flex md:col-span-7 relative h-full overflow-hidden bg-[#1E293B] items-center justify-center p-8 lg:p-14">
        <img
          src={heroImage}
          alt={heroAlt}
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F2942]/35 via-transparent to-[#0F2942]/15 pointer-events-none" />

        <div className="relative z-10 max-w-[400px] rounded-2xl backdrop-blur-md bg-[#18222D]/50 border border-white/25 p-7 sm:p-8 text-white shadow-[0_20px_50px_rgba(0,0,0,0.22)] space-y-4">
          <span
            aria-hidden="true"
            className="inline-block w-7 h-7 rounded-full border-[2.5px] border-white/85 border-t-transparent"
          />
          <h2 className="text-lg sm:text-xl font-bold leading-snug tracking-tight text-white">
            {heroTitle}
          </h2>
          <p className="text-xs text-slate-200/90 leading-relaxed">
            {heroDescription}
          </p>
        </div>
      </div>

      {/* Right White Auth Column (scrolls when taller than the viewport) */}
      <div className="min-h-[100dvh] md:min-h-0 md:col-span-5 bg-white px-6 sm:px-10 lg:px-14 py-6 sm:py-8 flex flex-col justify-between md:overflow-y-auto">
        <div className="flex items-center justify-between gap-3 shrink-0">
          <Link to="/" aria-label="ZayoStays Home">
            <BrandLogo variant="resort" size="sm" showSubtitle={false} />
          </Link>
          <Link
            to={topLinkTo}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#575454] hover:text-[#00AEEF] px-2.5 py-1.5 rounded-lg hover:bg-[#F4F5F7] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{topLinkLabel}</span>
          </Link>
        </div>

        <div className="w-full max-w-[360px] mx-auto my-auto py-6 space-y-6">
          {children}
          {showSupport && (
            <div className="text-center text-xs text-slate-400 leading-relaxed pt-1">
              <div>Don&apos;t hesitate to contact us at</div>
              <div className="flex items-center justify-center gap-2 mt-0.5">
                <a
                  href="tel:+919884825258"
                  className="font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                >
                  +91 98848 25258
                </a>
                <span className="text-slate-300">&middot;</span>
                <Link
                  to="/contact"
                  className="font-semibold text-[#0095CE] hover:text-[#00AEEF] transition-colors"
                >
                  Support Desk
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="text-center text-[11px] text-slate-400 shrink-0">
          All rights reserved &middot; ZayoStays Managed Residences {new Date().getFullYear()}
        </div>
      </div>
    </div>
  );
}