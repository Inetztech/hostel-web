import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface HostelCardImageProps {
  images: string[];
  alt: string;
  fallback: string;
}

/** Multi-photo card carousel with lazy loading, fallback image, and hover navigation controls. */
export default function HostelCardImage({ images, alt, fallback }: HostelCardImageProps) {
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
        className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out ${
          hasMultiple ? "cursor-pointer" : ""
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
                className={`h-1.5 rounded-full cursor-pointer transition-all duration-300 ${
                  i === safeIndex ? "bg-white w-3.5" : "bg-white/40 w-1.5"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
