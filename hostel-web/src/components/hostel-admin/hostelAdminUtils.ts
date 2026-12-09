import { Ban, CheckCircle2, PauseCircle } from "lucide-react";
import api from "@/lib/api";
import { emptyProfile, HostelProfileForm } from "@/components/HostelProfileFields";
import type { RentBillingMode } from "@/lib/rentCycle";
import {
  BusinessModel,
  BusinessModelRequest,
  EbCalculationMode,
  HostelAdmin,
  HostelAdminRequest,
  PropertyType,
  RentDueMode,
} from "@/lib/types";

export const C = {
  muted: "#64748b",
  subtle: "#475569",
  success: "#166534",
  warning: "#b45309",
  danger: "#b91c1c",
  primary: "#2563eb",
  primaryHover: "#1d4ed8",
};

export const MIN_HOSTEL_PHOTOS = 5;

export type FormStep = 1 | 2;
export const FORM_STEPS: { id: FormStep; label: string; hint: string }[] = [
  { id: 1, label: "Hostel & Admin", hint: "Details, admin, images, profile" },
  { id: 2, label: "Amenities & Business", hint: "Facilities and business model" },
];

export interface BusinessModelForm {
  propertyType: PropertyType | "";
  roomEbMode: EbCalculationMode | "";
  roomRate: string;
  roomFixed: string;
  flatEbMode: EbCalculationMode | "";
  flatRate: string;
  flatFixed: string;
  rentDueMode: RentDueMode | "";
  dueAmount: string;
  dueDay: string;
  rentBillingMode: RentBillingMode | "";
}

export const EMPTY_BM: BusinessModelForm = {
  propertyType: "",
  roomEbMode: "",
  roomRate: "",
  roomFixed: "",
  flatEbMode: "",
  flatRate: "",
  flatFixed: "",
  rentDueMode: "",
  dueAmount: "",
  dueDay: "1",
  rentBillingMode: "",
};

type BusinessModelWithBilling = BusinessModel & { rentBillingMode?: RentBillingMode | null };

const normalizeEbMode = (v?: string | null): EbCalculationMode => {
  const s = String(v ?? "").trim().toUpperCase();
  if (s === "APPROXIMATE") return "APPROXIMATE";
  if (s === "FIXED") return "FIXED";
  return "EXACTLY";
};

const numStr = (v?: number | null): string => (v != null && Number(v) > 0 ? String(v) : "");

export const toBmForm = (m?: BusinessModel | null): BusinessModelForm => {
  if (!m) return { ...EMPTY_BM };
  const saved = m as BusinessModelWithBilling;
  const roomEbMode = normalizeEbMode(m.roomEbMode);
  let flatEbMode = normalizeEbMode(m.flatEbMode);

  const legacyFlatAmount = Number(m.flatApproximateEbAmount ?? 0);
  const hasFlatRate = Number(m.flatApproximateEbRate ?? 0) > 0;
  if (flatEbMode === "APPROXIMATE" && !hasFlatRate && legacyFlatAmount > 0) {
    flatEbMode = "FIXED";
  }

  const flatFixed =
    numStr(m.flatFixedEbAmount) ||
    (flatEbMode === "FIXED" && legacyFlatAmount > 0 ? String(legacyFlatAmount) : "");

  return {
    propertyType:
      m.propertyType ??
      (flatEbMode !== "EXACTLY" && roomEbMode === "EXACTLY" ? "FLAT" : "ROOM"),
    roomEbMode,
    roomRate: numStr(m.roomApproximateEbRate),
    roomFixed: numStr(m.roomFixedEbAmount),
    flatEbMode,
    flatRate: numStr(m.flatApproximateEbRate),
    flatFixed,
    rentDueMode: m.rentDueMode ?? "NO_DUE",
    dueAmount: m.fixedDuePerDay != null ? String(m.fixedDuePerDay) : "",
    dueDay: String(m.rentDueDay ?? 1),
    rentBillingMode: saved.rentBillingMode ?? "CALENDAR_MONTH",
  };
};

export const validateBm = (bm: BusinessModelForm): string | null => {
  if (!bm.propertyType) return "Select the property type";
  if (!bm.rentBillingMode) return "Select the tenant rent cycle";
  if (bm.propertyType === "ROOM" && !bm.roomEbMode) return "Select the Room EB calculation";
  if (bm.propertyType === "FLAT" && !bm.flatEbMode) return "Select the Flat EB calculation";
  if (!bm.rentDueMode) return "Select the rent due option";

  if (bm.propertyType === "ROOM") {
    if (bm.roomEbMode === "APPROXIMATE" && !(Number(bm.roomRate) > 0)) {
      return "Enter a valid EB rate for Approximate Room EB";
    }
    if (bm.roomEbMode === "FIXED" && !(Number(bm.roomFixed) > 0)) {
      return "Enter a valid fixed EB amount for Fixed Room EB";
    }
  }
  if (bm.propertyType === "FLAT") {
    if (bm.flatEbMode === "APPROXIMATE" && !(Number(bm.flatRate) > 0)) {
      return "Enter a valid EB rate for Approximate Flat EB";
    }
    if (bm.flatEbMode === "FIXED" && !(Number(bm.flatFixed) > 0)) {
      return "Enter a valid fixed EB amount for Fixed Flat EB";
    }
  }

  if (bm.rentDueMode === "FIXED_DUE" && !(Number(bm.dueAmount) > 0)) {
    return "Enter a valid due amount per day for Fixed Due";
  }
  const day = Number(bm.dueDay);
  if (!Number.isInteger(day) || day < 1 || day > 28) {
    return "Rent due day must be a whole number between 1 and 28";
  }
  return null;
};

export const buildBmPayload = (
  hostelId: number,
  bm: BusinessModelForm
): BusinessModelRequest => {
  const isRoom = bm.propertyType === "ROOM";
  const roomEbMode: EbCalculationMode = isRoom ? bm.roomEbMode || "EXACTLY" : "EXACTLY";
  const flatEbMode: EbCalculationMode = isRoom ? "EXACTLY" : bm.flatEbMode || "EXACTLY";
  const rentDueMode: RentDueMode = bm.rentDueMode || "NO_DUE";
  return {
    hostelId,
    propertyType: bm.propertyType || "ROOM",
    roomEbMode,
    roomApproximateEbRate: roomEbMode === "APPROXIMATE" ? Number(bm.roomRate) : null,
    roomFixedEbAmount: roomEbMode === "FIXED" ? Number(bm.roomFixed) : null,
    flatEbMode,
    flatApproximateEbRate: flatEbMode === "APPROXIMATE" ? Number(bm.flatRate) : null,
    flatFixedEbAmount: flatEbMode === "FIXED" ? Number(bm.flatFixed) : null,
    flatApproximateEbAmount: null,
    rentDueMode,
    fixedDuePerDay: rentDueMode === "FIXED_DUE" ? Number(bm.dueAmount) : null,
    rentDueDay: Number(bm.dueDay),
    rentBillingMode: bm.rentBillingMode || "CALENDAR_MONTH",
  };
};

export const sanitizeDecimal = (v: string): string => {
  const cleaned = v.replace(/[^\d.]/g, "");
  const firstDot = cleaned.indexOf(".");
  if (firstDot === -1) return cleaned;
  return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, "");
};

export interface CombinedForm {
  name: string;
  address: string;
  city: string;
  totalBeds: string;
  duration: string;
  document: File | null;
  bedPrice: string;
  adminName: string;
  adminPhone: string;
  adminEmail: string;
  photos: File[];
  bm: BusinessModelForm;
  profile: HostelProfileForm;
}

export const EMPTY_FORM: CombinedForm = {
  name: "",
  address: "",
  city: "",
  totalBeds: "",
  duration: "",
  document: null,
  bedPrice: "",
  adminName: "",
  adminPhone: "",
  adminEmail: "",
  photos: [],
  bm: { ...EMPTY_BM },
  profile: emptyProfile(),
};

export interface EditCombinedForm extends CombinedForm {
  adminPassword: string;
}

export const EMPTY_EDIT_FORM: EditCombinedForm = {
  ...EMPTY_FORM,
  adminPassword: "",
};

export const DURATION_OPTIONS: { label: string; months: number }[] = [
  { label: "1 Month", months: 1 },
  { label: "3 Months", months: 3 },
  { label: "6 Months", months: 6 },
  { label: "1 Year", months: 12 },
];

export const STATUS_ACTIONS: {
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  label: string;
  icon: typeof CheckCircle2;
  color: string;
}[] = [
  { status: "ACTIVE", label: "Mark Active", icon: CheckCircle2, color: C.success },
  { status: "INACTIVE", label: "Mark Inactive", icon: PauseCircle, color: C.warning },
  { status: "SUSPENDED", label: "Suspend Hostel", icon: Ban, color: C.danger },
];

export const formatINR = (amount: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

export const resolveDocumentUrl = (url?: string | null): string | null => {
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

export type EnrichedHostel = Omit<HostelAdmin, "status"> & {
  activeTenantCount: number;
  branchCount: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  capacityBeds: number;
  bedPrice: number;
  durationMonths: number;
  totalPrice: number;
  status: string;
  rawStatus: "ACTIVE" | "INACTIVE" | "SUSPENDED";
  city: string;
};

export const normalizeHostelStatus = (status?: string | null): string | undefined => {
  if (!status) return undefined;
  switch (status.toUpperCase()) {
    case "ACTIVE":
      return "Active";
    case "INACTIVE":
      return "Inactive";
    case "SUSPENDED":
      return "Suspended";
    default:
      return status;
  }
};

export const toRawHostelStatus = (
  status?: string | null
): "ACTIVE" | "INACTIVE" | "SUSPENDED" => {
  const upper = (status || "").toUpperCase();
  if (upper === "INACTIVE" || upper === "SUSPENDED") return upper;
  return "ACTIVE";
};

export const toCount = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function buildHostelAdminPayload(
  base: Omit<HostelAdminRequest, "document">,
  document: File | null
): HostelAdminRequest | FormData {
  if (!document) return base;
  const fd = new FormData();
  Object.entries(base).forEach(([key, value]) => {
    if (value !== undefined && value !== null) fd.append(key, String(value));
  });
  fd.append("document", document);
  return fd;
}

function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const lines = [headers, ...rows].map((row) => row.map(csvEscape).join(","));
  const csvContent = "\uFEFF" + lines.join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
