import React from "react";

interface BrandLogoProps {
  variant?: "dark" | "light" | "resort";
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
  name?: string;
  subtitle?: string;
}

export default function BrandLogo({
  variant = "resort",
  size = "md",
  showSubtitle = true,
  className = "",
  name = "ZayoStays",
  subtitle = "Managed Residences",
}: BrandLogoProps) {
  const isLight = variant === "light";
  const iconSize = size === "lg" ? "w-10 h-10" : size === "sm" ? "w-7 h-7" : "w-9 h-9";
  const titleSize =
    size === "lg"
      ? "text-xl sm:text-2xl"
      : size === "sm"
        ? "text-base"
        : "text-lg sm:text-[21px]";

  return (
    <div className={`inline-flex items-center gap-2.5 select-none group ${className}`}>
      {/* Brand geometric cyan emblem */}
      <div
        className={`${iconSize} rounded-xl bg-[#00AEEF] flex items-center justify-center shrink-0 shadow-xs transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-5 h-5 text-white"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 10.5L12 4l8 6.5" />
          <path d="M6.5 9.5V19a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5" />
          <path d="M10 20v-5.5a2 2 0 0 1 4 0V20" />
        </svg>
      </div>

      {/* Stacked Modern Sans Wordmark */}
      <div className="flex flex-col text-left leading-none">
        <span
          className={`font-['Plus_Jakarta_Sans',sans-serif] ${titleSize} font-extrabold tracking-tight transition-colors ${isLight ? "text-white" : "text-[#343434]"
            }`}
        >
          {name === "ZayoStays" ? (
            <>
              Zayo
              <span className={isLight ? "text-[#5CCEF9]" : "text-[#00AEEF]"}>
                Stays
              </span>
            </>
          ) : (
            name
          )}
        </span>
        {showSubtitle && (
          <span
            className={`text-[10px] tracking-[0.06em] font-semibold mt-0.5 ${isLight ? "text-[#CAF1FF]" : "text-black"
              }`}
          >
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}