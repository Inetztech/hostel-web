import type { EBReading, Rent, RentDueConfig, Room, Tenant, TenantEBBill } from "@/lib/types";

export type EBBillRow = TenantEBBill & {
  roomNumber: string;
  flatNumber: string;
  month: number;
  year: number;
};

export type PageSnapshot = {
  key: string;
  ts: number;
  rooms: Room[];
  rents: Rent[];
  tenants: Tenant[];
  pendingDamages: Record<number, number>;
  readings: EBReading[];
  ebBills: Map<string, EBBillRow[]>;
};

export type RentRow = {
  tenantId: number;
  tenantName: string;
  tenantPhone: string;
  roomNumber: string;
  flatNumber: string;
  displayEB: number;
  noEbReading?: boolean;
  ebCarryNote?: string;
  rentPerBed: number;
  damageAmount: number;
  dueAmount?: number;
  dueDays?: number;
  duePerDay?: number;
  total: number;
  paid: number;
  pending: number;
  previousPending: number;
  previousLabel?: string;
  currentPending: number;
  tenantPending?: number;
  pendingPaid?: number;
  checkInRentPending?: number;
  advanceAmount?: number;
  registrationFeeAmount?: number;
  creditApplied?: number;   // earlier-month credit already inside paid (generated bill)
  creditPreview?: number;   // credit that WILL be applied when this row is generated
  excessAmount?: number;    // overpaid money on this bill still waiting for next month
  rentRecord: Rent | undefined;
  unitId: number | undefined;
  amount: number;
  paymentStatus?: string;
  isDaily?: boolean;
  advanceEB?: number;
  ebBalance?: number;
  fromInformationalReading?: boolean;
};

export function extractRoomNumber(bill: Record<string, unknown>): string {
  return String(bill.roomNumber ?? bill.room_number ?? bill.roomNo ?? "");
}

export function extractFlatNumber(bill: Record<string, unknown>): string {
  return String(bill.flatNumber ?? bill.flat_number ?? bill.flatNo ?? "");
}

export const isInformationalReading = (reading: { tenantId?: unknown; isCheckout?: unknown } | null | undefined) =>
  reading?.tenantId != null && reading?.isCheckout === true;

export const checkedInAfterMonth = (
  checkInDate: string | null | undefined,
  month: number,
  year: number
): boolean => {
  if (!checkInDate) return false;
  const [cy, cm, cd] = String(checkInDate).slice(0, 10).split("-").map(Number);
  if (!cy || !cm || !cd) return false;
  const monthEnd = new Date(year, month, 0);
  return new Date(cy, cm - 1, cd) > monthEnd;
};

export const isCheckInMonth = (
  checkInDate: string | null | undefined,
  month: number,
  year: number
): boolean => {
  if (!checkInDate) return false;
  const [cy, cm] = String(checkInDate).slice(0, 10).split("-").map(Number);
  return cy === year && cm === month;
};

/** True only when the Business Model's Rent Due mode is FIXED_DUE. */
export const isFixedDue = (cfg?: RentDueConfig | null): boolean =>
  String((cfg as { rentDueMode?: unknown } | null)?.rentDueMode ?? "").toUpperCase() === "FIXED_DUE";