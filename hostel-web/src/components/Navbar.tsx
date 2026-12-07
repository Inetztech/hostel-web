import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Menu, X, ArrowUpRight } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";

interface NavbarProps {
  onNavClick?: (sectionId: string) => void;
}

export default function Navbar({ onNavClick }: NavbarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (location.pathname !== "/") {
      navigate(sectionId === "hero" ? "/" : `/#${sectionId}`);
      return;
    }

    if (onNavClick) {
      onNavClick(sectionId);
    } else {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-[#F1F1F1] shadow-[0_10px_20px_rgba(0,0,0,0.06)] transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 h-20 flex items-center justify-between gap-6">
        {/* Left-Aligned Brand Logo */}
        <div
          className="cursor-pointer py-1 shrink-0"
          onClick={() => {
            if (location.pathname === "/") {
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              navigate("/");
            }
          }}
        >
          <BrandLogo variant="resort" size="md" />
        </div>

        {/* Right-Aligned Clean Navigation Links & Login */}
        <nav className="hidden lg:flex items-center gap-7 text-[13px] font-semibold text-[#575454]">
          <button
            onClick={() => handleLinkClick("hero")}
            className="hover:text-[#00AEEF] transition-colors py-1"
          >
            Home
          </button>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              navigate("/find-hostels");
            }}
            className={`hover:text-[#00AEEF] transition-colors py-1 cursor-pointer ${
              location.pathname === "/find-hostels" ? "text-[#00AEEF] font-bold" : ""
            }`}
          >
            Find Hostels
          </button>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              navigate("/for-hostel-owners");
            }}
            className={`hover:text-[#00AEEF] transition-colors py-1 cursor-pointer ${
              location.pathname === "/for-hostel-owners" ? "text-[#00AEEF] font-bold" : ""
            }`}
          >
            For Hostel Owners
          </button>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              navigate("/verification-network");
            }}
            className={`hover:text-[#00AEEF] transition-colors py-1 cursor-pointer ${
              location.pathname === "/verification-network" ? "text-[#00AEEF] font-bold" : ""
            }`}
          >
            Verification Network
          </button>
          {/* <button
            onClick={() => handleLinkClick("solutions")}
            className="hover:text-[#00AEEF] transition-colors py-1"
          >
            Pricing
          </button> */}
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              navigate("/contact");
            }}
            className={`hover:text-[#00AEEF] transition-colors py-1 cursor-pointer ${
              location.pathname === "/contact" ? "text-[#00AEEF] font-bold" : ""
            }`}
          >
            Contact
          </button>

          <button
            onClick={() => navigate("/login")}
            className="ml-2 inline-flex items-center gap-1.5 text-[13px] font-semibold text-white bg-[#00AEEF] hover:bg-[#0095CE] px-5 py-2.5 rounded-lg shadow-xs transition-all duration-200 cursor-pointer"
          >
            <span>Login</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </nav>

        {/* Mobile Hamburger Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="lg:hidden w-10 h-10 rounded-lg text-[#343434] hover:bg-[#F7F7F7] flex items-center justify-center transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#F1F1F1] bg-white px-6 py-6 shadow-xl animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col space-y-3 text-left text-sm font-semibold text-[#575454]">
            <button
              onClick={() => handleLinkClick("hero")}
              className="py-2 hover:text-[#00AEEF] text-left"
            >
              Home
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/find-hostels");
              }}
              className={`py-2 hover:text-[#00AEEF] text-left ${
                location.pathname === "/find-hostels" ? "text-[#00AEEF] font-bold" : ""
              }`}
            >
              Find Hostels
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/for-hostel-owners");
              }}
              className={`py-2 hover:text-[#00AEEF] text-left ${
                location.pathname === "/for-hostel-owners" ? "text-[#00AEEF] font-bold" : ""
              }`}
            >
              For Hostel Owners
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/verification-network");
              }}
              className={`py-2 hover:text-[#00AEEF] text-left ${
                location.pathname === "/verification-network" ? "text-[#00AEEF] font-bold" : ""
              }`}
            >
              Verification Network
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/contact");
              }}
              className={`py-2 hover:text-[#00AEEF] text-left ${
                location.pathname === "/contact" ? "text-[#00AEEF] font-bold" : ""
              }`}
            >
              Contact
            </button>

            <div className="pt-4 border-t border-[#F1F1F1]">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate("/login");
                }}
                className="w-full py-3 bg-[#00AEEF] hover:bg-[#0095CE] text-white text-sm font-semibold rounded-xl transition-colors"
              >
                Login
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}