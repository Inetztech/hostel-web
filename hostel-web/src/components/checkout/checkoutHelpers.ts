import type { Rent } from "@/lib/types";

export const getTodayISO = (): string => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export type EbMode = "EXTRACT" | "APPROX_ROOM" | "APPROX_FLAT" | "FIXED_ROOM" | "FIXED_FLAT";

export const EB_MODE_SHORT: Record<EbMode, string> = {
  EXTRACT: "",
  APPROX_ROOM: "Approx. Room",
  APPROX_FLAT: "Approx. Flat",
  FIXED_ROOM: "Fixed Room",
  FIXED_FLAT: "Fixed Flat",
};

export interface BusinessModelLite {
  propertyType?: string | null;
  roomEbMode?: string | null;
  flatEbMode?: string | null;
  roomApproximateEbRate?: number | null;
  roomFixedEbAmount?: number | null;
  flatApproximateEbRate?: number | null;
  flatFixedEbAmount?: number | null;
  flatApproximateEbAmount?: number | null;
}

export const DAY_MS = 24 * 60 * 60 * 1000;

export const parseLocalDate = (v?: string | null): Date | null => {
  if (!v) return null;
  const s = String(v).slice(0, 10);
  const d = new Date(`${s}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
};

export const occupancyDaysInMonth = (
  checkIn: Date | null,
  checkOut: Date | null,
  monthStart: Date,
  monthEnd: Date
): number => {
  const alreadyThereOnFirst = !checkIn || checkIn.getTime() <= monthStart.getTime();
  const start = alreadyThereOnFirst ? monthStart : checkIn;
  const end = checkOut && checkOut.getTime() < monthEnd.getTime() ? checkOut : monthEnd;

  if (end.getTime() < start.getTime()) return 0;

  const days =
    Math.round((end.getTime() - start.getTime()) / DAY_MS) + (alreadyThereOnFirst ? 1 : 0);
  return Math.max(days, 0);
};

export function splitPending(r: Rent): { rentPending: number; ebPending: number } {
  const rentAmt = (r.rentAmount ?? 0) + (r.dueAmount ?? 0);
  const ebAmt = r.ebAmount ?? 0;
  const paid = r.paidAmount ?? 0;

  if (r.paymentStatus === "PAID") {
    return { rentPending: 0, ebPending: 0 };
  }

  if (r.paymentStatus === "PENDING") {
    return { rentPending: rentAmt, ebPending: ebAmt };
  }

  const rentPending = Math.max(rentAmt - paid, 0);
  const rentCovered = Math.min(paid, rentAmt);
  const ebPending = Math.max(ebAmt - Math.max(paid - rentCovered, 0), 0);

  return { rentPending, ebPending };
}
