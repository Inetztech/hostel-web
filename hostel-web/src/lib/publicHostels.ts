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
