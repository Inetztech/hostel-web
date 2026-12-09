import type { EBReading } from "@/lib/types";

export const isMonthlyTenant = (t: any) => (t?.tenantStay ?? "MONTHLY") !== "DAILY";

export const PAGE_ALL = 10;
export const BILL_CONCURRENCY = 6;
export const UNITS_PER_PAGE = 10;

export const runPool = async <T,>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
) => {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await worker(item);
    }
  });
  await Promise.all(runners);
};

export const naturalCompare = (a: unknown, b: unknown) =>
  String(a ?? "").localeCompare(String(b ?? ""), undefined, {
    numeric: true,
    sensitivity: "base",
  });

export const isInformationalReading = (reading: any, tenant?: any) => {
  if (reading?.tenantId == null || reading?.isCheckout !== true) return false;
  const stay = tenant?.tenantStay ?? reading?.tenantStay ?? "MONTHLY";
  return stay === "DAILY";
};

export const bumpPastVacancy = (base: number, meterTenants: any[]): number => {
  const activeAtBase = meterTenants.some((t) => {
    const join = Number(t.joinReading ?? 0);
    if (!Number.isFinite(join) || join > base) return false;
    if (t.status === "Checked_Out") {
      const co = Number(t.checkoutReading);
      return Number.isFinite(co) && co > base;
    }
    return true;
  });
  if (activeAtBase) return base;

  const laterJoins = meterTenants
    .map((t) => Number(t.joinReading))
    .filter((v) => Number.isFinite(v) && v > base);

  return laterJoins.length > 0 ? Math.min(...laterJoins) : base;
};

export type BillUnit = {
  key: string;
  kind: "info" | "flat" | "room";
  sortKey: string;
  r: EBReading;
};

export type SearchableOption = { value: string; label: string; hint?: string };
