import api from "@/lib/api";
import {
  fetchAllPages,
  getHostelImagesBatch,
  getHostels,
  getPublicStartingPrices,
} from "@/lib/store";
import { HostelImageDTO, PublicRoomTypeSummary } from "@/lib/types";

export interface PublicHostel {
  id: string | number;
  name: string;
  type?: "GENTS" | "LADIES" | "CO-LIVING";
  location?: string;
  city?: string;
  address?: string;
  startingPrice?: number;
  rating?: number;
  reviewsCount?: number;
  image?: string;
  gallery?: string[];
  description?: string;
  amenities?: string[];
  roomTypes?: PublicRoomTypeSummary[];
}

export const HOSTEL_TYPE_LABELS: Record<string, string> = {
  LADIES: "Ladies Residence",
  GENTS: "Gents Residence",
  "CO-LIVING": "Co-Living Suites",
};

export const HOSTEL_TYPE_BADGE_CLASSES: Record<string, string> = {
  LADIES: "bg-[#FFE8E8]/95 text-[#D13B3B] border-[#FECACA]",
  GENTS: "bg-[#FEF3C7]/95 text-[#B45309] border-[#FDE68A]",
  "CO-LIVING": "bg-[#DEF4FC]/95 text-[#007EB0] border-[#CAF1FF]",
};

export const DEFAULT_HOSTEL_IMAGE = "/images/pathway-management.jpg";

/** Normalize DB/API hostel category variants into UI filter keys. */
export const normalizeHostelType = (v?: string | null): PublicHostel["type"] | undefined => {
  if (!v) return undefined;
  const t = v.toUpperCase().trim().replace(/[\s_]+/g, "-");
  return t === "GENTS" || t === "LADIES" || t === "CO-LIVING" ? t : undefined;
};

const FALLBACK_KIND: Record<string, string> = {
  LADIES: "ladies residence",
  GENTS: "gents residence",
  "CO-LIVING": "co-living residence",
};

/** Generate a consistent residence overview blurb when the owner hasn't provided one. */
export const getHostelBlurb = (h: PublicHostel): string => {
  const own = (h.description ?? "").trim();
  if (own) return own;
  const place = h.location || h.city;
  const kind = (h.type && FALLBACK_KIND[h.type]) || "residence";
  return `${h.name} is a ${kind}${place ? ` in ${place}` : ""} with clean, comfortable rooms, Wi-Fi, daily housekeeping and a safe, friendly environment. Transparent monthly pricing and easy move-in — book a visit to see it in person.`;
};

/** Resolve backend-relative image paths into absolute URLs using the configured API origin. */
export const resolvePublicImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = api.defaults.baseURL || "";
  let origin: string;
  try {
    origin = new URL(base, window.location.origin).origin;
  } catch {
    origin = window.location.origin;
  }
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

/** Fetch all public hostels enriched with gallery URLs and starting monthly prices. */
export async function fetchPublicHostels(): Promise<PublicHostel[]> {
  const hList = await fetchAllPages<PublicHostel>(
    (pg, size) => getHostels(pg, size),
    10
  );

  let imagesByHostelId: Record<number, HostelImageDTO[]> = {};
  try {
    imagesByHostelId = await getHostelImagesBatch(hList.map((h) => Number(h.id)));
  } catch (err) {
    console.error("[publicHostels] getHostelImagesBatch failed", err);
  }

  let minPriceByHostelId: Record<number, number> = {};
  try {
    minPriceByHostelId = await getPublicStartingPrices(hList.map((h) => Number(h.id)));
  } catch (err) {
    console.error("[publicHostels] getPublicStartingPrices failed", err);
  }

  return hList.map((h) => {
    const images = imagesByHostelId[Number(h.id)];
    const minPrice = minPriceByHostelId[Number(h.id)];
    const withPrice = minPrice != null ? { ...h, startingPrice: minPrice } : h;

    if (!images || images.length === 0) return withPrice;

    const primary = images.find((img) => img.isPrimary) ?? images[0];
    const gallery = images
      .map((img) => resolvePublicImageUrl(img.imageUrl))
      .filter((u): u is string => !!u);

    return {
      ...withPrice,
      image: resolvePublicImageUrl(primary.imageUrl) || withPrice.image,
      gallery,
    };
  });
}