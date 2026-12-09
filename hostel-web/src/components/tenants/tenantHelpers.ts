import api from "@/lib/api";
import type { Branch, IdProofType, Tenant, TenantStay } from "@/lib/types";

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const PAGE_SIZE = 10;
export const REF_DATA_PAGE_SIZE = 10;
export const REF_DATA_BULK_PAGE_SIZE = 10;
export const REF_DATA_MAX_PARALLEL = 4;
export const REF_DATA_CACHE_MS = 20_000;
export const PHONE_LENGTH = 10;

let refActive = 0;
const refWaiters: Array<() => void> = [];

export async function limitRef<T>(fn: () => Promise<T>): Promise<T> {
  while (refActive >= REF_DATA_MAX_PARALLEL) {
    await new Promise<void>((resolve) => refWaiters.push(resolve));
  }
  refActive++;
  try {
    return await fn();
  } finally {
    refActive--;
    refWaiters.shift()?.();
  }
}

export const sanitizePhoneInput = (raw: string) => raw.replace(/\D/g, "").slice(0, PHONE_LENGTH);
export const isValidPhone = (phone: string) => /^\d{10}$/.test(phone);

export const getTodayISO = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export const getApiOrigin = (): string => {
  const base = api.defaults.baseURL ?? "";
  try {
    return new URL(base).origin;
  } catch {
    return "";
  }
};

export const dataUrlToFile = (dataUrl: string, filename: string): File | null => {
  try {
    const [meta, b64] = dataUrl.split(",");
    const mime = /data:(.*?);base64/.exec(meta)?.[1] ?? "image/jpeg";
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], filename, { type: mime });
  } catch {
    return null;
  }
};

export const isBedOccupied = (b: { isOccupied?: unknown; occupied?: unknown; is_occupied?: unknown }): boolean => {
  const raw = b?.isOccupied ?? b?.occupied ?? b?.is_occupied;
  return raw === true || raw === 1 || String(raw).toLowerCase() === "true";
};

export const roomFreeBeds = (r: { availableBeds?: unknown; totalBeds?: unknown; occupiedBeds?: unknown }): number | null => {
  const avail = r?.availableBeds;
  if (avail != null && !isNaN(Number(avail))) return Number(avail);
  const total = r?.totalBeds;
  const occ = r?.occupiedBeds;
  if (total != null && occ != null && !isNaN(Number(total)) && !isNaN(Number(occ))) {
    return Math.max(Number(total) - Number(occ), 0);
  }
  return null;
};

export const computeDailyTotal = (noOfDays: string, amountPerDay: string, advanceEbAmount: string) => {
  const days = Number(noOfDays) || 0;
  const rate = Number(amountPerDay) || 0;
  const ebAdv = Number(advanceEbAmount) || 0;
  return days * rate + ebAdv;
};

export async function fetchAllPages<T>(
  fetchFn: (page: number, size: number) => Promise<any>,
  pageSize = REF_DATA_PAGE_SIZE
): Promise<T[]> {
  const first = await fetchFn(0, pageSize);
  const content: T[] = first?.content ?? (Array.isArray(first) ? first : []);
  const total: number = first?.totalElements ?? content.length;
  if (total <= content.length) return content;

  const effectiveSize = content.length || pageSize;
  const totalPages = Math.ceil(total / effectiveSize);
  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      fetchFn(i + 1, pageSize).then((r: any) => r?.content ?? (Array.isArray(r) ? r : []))
    )
  );
  return [...content, ...rest.flat()];
}

export const fetchTenantsPage = async (
  page: number,
  size: number,
  unitId?: string,
  search?: string,
  status?: string,
  roomId?: string,
  sortDir?: string
): Promise<{ content: Tenant[]; totalElements: number }> => {
  const params: Record<string, any> = { page, size };
  if (unitId && unitId !== "all") params.unitId = unitId;
  if (search && search.trim()) params.search = search.trim();
  if (status && status !== "all") params.status = status;
  if (roomId && roomId !== "all") params.roomId = roomId;
  params.sortDir =
    sortDir === "room" || sortDir === "nameAsc" || sortDir === "nameDesc" || sortDir === "asc"
      ? sortDir
      : "desc";
  const res = await api.get("/tenants", { params });
  return {
    content: res.data?.data?.content ?? [],
    totalElements: res.data?.data?.totalElements ?? 0,
  };
};

export const fetchRoomsFresh = async (
  pg = 0,
  size = REF_DATA_BULK_PAGE_SIZE,
  forceFresh = false,
  unitId?: number
) => {
  const params: Record<string, any> = { page: pg, size };
  if (forceFresh) params._ = Date.now();
  if (unitId != null) params.unitId = unitId;
  const res = await api.get("/rooms", { params });
  return { content: res.data?.data?.content ?? [], totalElements: res.data?.data?.totalElements ?? 0 };
};

export const fetchBedsFresh = async (
  pg = 0,
  size = REF_DATA_BULK_PAGE_SIZE,
  forceFresh = false,
  unitId?: number,
  roomId?: number
) => {
  const params: Record<string, any> = { page: pg, size };
  if (forceFresh) params._ = Date.now();
  if (unitId != null) params.unitId = unitId;
  if (roomId != null) params.roomId = roomId;
  const res = await api.get("/beds", { params });
  return { content: res.data?.data?.content ?? [], totalElements: res.data?.data?.totalElements ?? 0 };
};

export const fetchUnitsPage = async (
  page: number,
  size: number
): Promise<{ content: any[]; totalElements: number }> => {
  const res = await api.get("/units", { params: { page, size } });
  const raw = res.data?.data;

  let content: any[] = [];
  let totalElements: number | undefined;

  if (Array.isArray(raw)) {
    content = raw;
  } else if (Array.isArray(raw?.content)) {
    content = raw.content;
    totalElements = raw.totalElements;
  } else if (Array.isArray(res.data?.content)) {
    content = res.data.content;
    totalElements = res.data.totalElements;
  } else if (Array.isArray(res.data)) {
    content = res.data;
  }

  return { content, totalElements: totalElements ?? content.length };
};

export const fetchAndNormalizeBranches = async (): Promise<Branch[]> => {
  try {
    const rawList = await fetchAllPages<any>(
      (pg, size) => limitRef(() => fetchUnitsPage(pg, size)),
      REF_DATA_PAGE_SIZE
    );

    return rawList.map((b: any) => {
      const resolvedName = b?.unitName ?? b?.unit_name ?? b?.name ?? b?.branchName ?? "";
      return { ...b, unitName: resolvedName, unit_name: resolvedName } as Branch;
    });
  } catch {
    return [];
  }
};

export const getBranchRawId = (b: any): number =>
  Number(b?.id ?? b?.branchId ?? b?.unitId ?? NaN);

export const getBranchDisplayName = (b: any): string =>
  b?.unitName ?? b?.unit_name ?? b?.name ?? b?.branchName ?? "";

export const getRoomUnitId = (r: any): number => {
  const direct = r?.unitId ?? r?.unit_id ?? r?.branchId ?? r?.branch_id;
  if (direct != null && !isNaN(Number(direct))) return Number(direct);
  const nested = r?.unit?.id ?? r?.branch?.id;
  if (nested != null && !isNaN(Number(nested))) return Number(nested);
  return NaN;
};

export const getRoomUnitName = (r: any): string =>
  r?.unit?.unitName ??
  r?.unit?.unit_name ??
  r?.unit?.name ??
  r?.branch?.unitName ??
  r?.branch?.name ??
  "";

export const getPageNumbers = (current: number, total: number): (number | "...")[] => {
  const SIBLINGS = 1;
  const totalNumbers = SIBLINGS * 2 + 5;

  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  const leftIndex = Math.max(current - SIBLINGS, 1);
  const rightIndex = Math.min(current + SIBLINGS, total);
  const showLeftEllipsis = leftIndex > 2;
  const showRightEllipsis = rightIndex < total - 1;
  const pages: (number | "...")[] = [1];

  if (showLeftEllipsis) pages.push("...");
  for (let p = Math.max(leftIndex, 2); p <= Math.min(rightIndex, total - 1); p++) {
    pages.push(p);
  }
  if (showRightEllipsis) pages.push("...");
  if (total > 1) pages.push(total);

  return pages;
};

export const ID_PROOF_TYPE_LIST: IdProofType[] = [
  "AADHAR",
  "PAN",
  "VOTER_ID",
  "DRIVING_LICENSE",
  "PASSPORT",
];

export type FormState = {
  name: string;
  phone: string;
  email: string;
  idProofType: IdProofType | "";
  idProofNumber: string;
  branchId: number | "";
  roomId: number | "";
  bedId: number | "";
  tenantStay: TenantStay | "";
  advance: string;
  monthlyRent: string;
  registrationFees: string;
  pendingAmount: string;
  noOfDays: string;
  amountPerDay: string;
  ebAmount: string;
  currentReading: string;
  acJoinReading: string;
  checkInDate: string;
  idProofDoc: File | null;
  tenantPhoto: File | null;
};

export const EMPTY_FORM: FormState = {
  name: "",
  phone: "",
  email: "",
  idProofType: "",
  idProofNumber: "",
  branchId: "",
  roomId: "",
  bedId: "",
  tenantStay: "",
  advance: "",
  monthlyRent: "",
  registrationFees: "",
  pendingAmount: "",
  noOfDays: "",
  amountPerDay: "",
  ebAmount: "",
  currentReading: "",
  acJoinReading: "",
  checkInDate: "",
  idProofDoc: null,
  tenantPhoto: null,
};

export type FormAction =
  | { type: "set"; field: keyof FormState; value: any }
  | { type: "reset" }
  | { type: "load"; payload: Partial<FormState> };

export const formReducer = (state: FormState, action: FormAction): FormState => {
  if (action.type === "reset") return { ...EMPTY_FORM, checkInDate: getTodayISO() };
  if (action.type === "load") return { ...EMPTY_FORM, ...action.payload };
  return { ...state, [action.field]: action.value };
};

export type ApproveFormState = {
  branchId: number | "";
  roomId: number | "";
  bedId: number | "";
  advance: string;
  monthlyRent: string;
  registrationFees: string;
  joinReading: string;
  acJoinReading: string;
};

export const EMPTY_APPROVE_FORM: ApproveFormState = {
  branchId: "",
  roomId: "",
  bedId: "",
  advance: "",
  monthlyRent: "",
  registrationFees: "",
  joinReading: "",
  acJoinReading: "",
};

export type TransferFormState = {
  roomId: number | "";
  bedId: number | "";
  newRent: string;
  effectiveDate: string;
  reason: string;
  oldRoomFinalReading: string;
  oldRoomAcFinalReading: string;
  newRoomJoinReading: string;
  newRoomAcJoinReading: string;
};

export const EMPTY_TRANSFER_FORM: TransferFormState = {
  roomId: "",
  bedId: "",
  newRent: "",
  effectiveDate: "",
  reason: "",
  oldRoomFinalReading: "",
  oldRoomAcFinalReading: "",
  newRoomJoinReading: "",
  newRoomAcJoinReading: "",
};
