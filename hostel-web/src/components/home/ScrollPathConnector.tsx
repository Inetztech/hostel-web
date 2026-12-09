import { useEffect, useRef, useState } from "react";

interface ScrollPathConnectorProps {
  direction: "rtl" | "ltr";
  fromLabel: string;
  toLabel: string;
}

/** Scroll-progress animated curved SVG connector between pathway milestone cards. */
export default function ScrollPathConnector({
  direction,
  fromLabel,
  toLabel,
}: ScrollPathConnectorProps) {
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
    <div
      ref={containerRef}
      className="relative flex flex-col items-center justify-center select-none pointer-events-none"
    >
      {/* Desktop Wide Curved Scroll-Animated SVG Path */}
      <div className="hidden lg:flex w-full max-w-[1160px] justify-center my-0">
        <svg viewBox="0 0 1160 136" fill="none" className="w-full h-[136px] overflow-visible">
          <path
            d={pathD}
            stroke="#CAF1FF"
            strokeWidth="3"
            strokeDasharray="7 7"
            strokeLinecap="round"
          />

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

          <circle cx={startX} cy="6" r="6" fill="#00AEEF" />
          <circle cx={startX} cy="6" r="10" fill="#00AEEF" fillOpacity="0.22" />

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
          className={`mt-1.5 px-3 py-0.5 rounded-full text-[10px] font-extrabold border transition-colors duration-300 ${
            midpointReached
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
