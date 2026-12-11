import { useEffect } from "react";
import { fetchAllPayments, getTenantPaymentHistory } from "@/lib/store";
import api from "@/lib/api";

export interface BranchStat {
  branchId: number;
  branchName: string;
  rooms: number;
  beds: number;
  activeTenants: number;
  ebUnits: number;
  collected: number;
  pending: number;
  overallCollected?: number;
  overallPending?: number;
  overallRentCollected?: number;
  overallEBCollected?: number;
  overallRentPending?: number;
  overallEBPending?: number;
  rentOnlyCollected?: number;
  ebOnlyCollected?: number;
  rentOnlyPending?: number;
  ebOnlyPending?: number;
}

export interface GlobalDashboard {
  totalBranches: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  activeTenants: number;
  totalUnits: number;
  rentCollected: number;
  pendingDues: number;
  unpaidCount: number;
  rentOnlyCollected: number;
  ebOnlyCollected: number;
  rentOnlyPending: number;
  ebOnlyPending: number;
  overallCollected: number;
  overallPending: number;
  overallRentCollected: number;
  overallEBCollected: number;
  overallRentPending: number;
  overallEBPending: number;
  branches: BranchStat[];
  userName?: string;
  unitName?: string;
}

export interface TenantDashboard {
  tenantId?: number;
  tenantName: string;
  tenantPhone: string;
  tenantEmail: string;
  myBranchName: string;
  myRoomNumber: string;
  myBedNumber: string;
  myRoomType: string;
  currentMonthPaid: number;
  currentMonthPending: number;
  overallPaid: number;
  overallPending: number;
  // NEW: the tenant's own "Pending (₹)" figure (Tenant.pendingAmount), sent by
  // GET /dashboard/tenant. Included in the pending cards below.
  tenantPendingAmount?: number;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number;
  notAvailableBeds: number;
}

export interface TenantDetail {
  tenantId: number;
  tenantName: string;
  roomNumber: string;
  bedNumber: string;
  branchName?: string;
  collectedAmount: number;
  pendingAmount: number;
}

export interface RentRecord {
  id: number;
  rentMonth: number;
  rentYear: number;
  rentAmount: number;
  ebAmount: number;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentStatus: "PAID" | "PARTIAL" | "PENDING";
  paymentMode: string | null;
  transactionId: string | null;
}

export interface TenantFinancials {
  currentMonthPaid: number;
  currentMonthPending: number;
  overallPaid: number;
  overallPending: number;
}

export type DetailMode =
  | "currentCollected"
  | "currentPending"
  | "overallCollected"
  | "overallPending"
  | null;

export type TenantDetailMode =
  | "thisMonthPaid"
  | "thisMonthPending"
  | "overallPaid"
  | "overallPending";

export const MONTH_NAMES = [
  "", "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export const PAGE_SIZE = 10;

export const tenantModeLabels: Record<TenantDetailMode, string> = {
  thisMonthPaid: "This Month — Paid Records",
  thisMonthPending: "This Month — Pending Dues",
  overallPaid: "All-Time Paid Records",
  overallPending: "All-Time Pending Dues",
};

export const adminModeLabels: Record<NonNullable<DetailMode>, string> = {
  currentCollected: "Collected This Month",
  currentPending: "Pending Dues This Month",
  overallCollected: "Overall Collected",
  overallPending: "Overall Pending",
};

export const TH_CLASS = "text-xs font-semibold text-muted-foreground uppercase tracking-wide";

export const ZERO_FINANCIALS = {
  currentCollected: 0,
  currentPending: 0,
  overallCollected: 0,
  overallPending: 0,
};

export const ZERO_TENANT_FINANCIALS: TenantFinancials = {
  currentMonthPaid: 0,
  currentMonthPending: 0,
  overallPaid: 0,
  overallPending: 0,
};

export const fetchAll = async (url: string, extraParams?: Record<string, any>): Promise<any[]> => {
  const first = await api.get(url, {
    params: { page: 0, size: PAGE_SIZE, ...extraParams },
  });

  const firstContent: any[] =
    first.data?.data?.content ?? first.data?.content ?? first.data?.data ?? [];
  const total: number =
    first.data?.data?.totalElements ?? first.data?.totalElements ?? 0;

  if (total <= PAGE_SIZE || firstContent.length === 0) return firstContent;

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const remaining = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, i) =>
      api.get(url, { params: { page: i + 1, size: PAGE_SIZE, ...extraParams } })
    )
  );

  return remaining.reduce(
    (all, res) => {
      const content: any[] =
        res.data?.data?.content ?? res.data?.content ?? res.data?.data ?? [];
      return [...all, ...content];
    },
    firstContent
  );
};

/** Branch id of a tenant: via their room first, then the tenant's own branch. */
export const tenantBranchOf = (t: any, roomMap: Map<any, any>): number | null => {
  const room = roomMap.get(Number(t.roomId));
  const roomBranch = room ? (room.unitId ?? room.branchId ?? null) : null;
  const b = roomBranch ?? t.branchId ?? t.unitId ?? null;
  return b != null ? Number(b) : null;
};

export const sumTenantPending = (tenants: any[]): number =>
  tenants.reduce((s, t) => s + Math.max(0, Number(t.pendingAmount ?? 0)), 0);

export const isPrevPendingTxn = (p: any) =>
  p?.rentId == null && String(p?.status ?? "").toUpperCase() === "APPROVED";

export const isInCurrentMonth = (p: any): boolean => {
  const d = new Date(p?.verifiedAt ?? p?.submittedAt);
  if (isNaN(d.getTime())) return false;
  const now = new Date();
  return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
};

/** Approver-scoped (ADMIN = own branches, WARDEN = own branch). */
export const fetchPrevPendingPayments = async (): Promise<any[]> => {
  const out: any[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages && page < 200) {
    const r = await fetchAllPayments(page, PAGE_SIZE);
    out.push(...(r.content ?? []));
    totalPages = Math.max(1, Math.ceil((r.totalElements ?? 0) / PAGE_SIZE));
    page++;
  }
  return out.filter(isPrevPendingTxn);
};

/** Close a modal when Escape is pressed. */
export const useEscapeKey = (onClose: () => void) => {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [onClose]);
};

export const fetchTenantDetailsFromRents = async (
  mode: NonNullable<DetailMode>,
  branchId?: number | null
): Promise<TenantDetail[]> => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [rents, tenants, rooms] = await Promise.all([
    fetchAll("/rents", { _ts: Date.now() }),
    fetchAll("/tenants"),
    fetchAll("/rooms"),
  ]);

  const tenantMap = new Map(tenants.map((t: any) => [t.id, t]));
  const roomMap = new Map(rooms.map((r: any) => [r.id, r]));
  const bedMap = new Map<number, string>();
  for (const room of rooms)
    for (const bed of room.beds ?? []) bedMap.set(Number(bed.id), String(bed.bedNumber));

  const isCurrent = mode === "currentCollected" || mode === "currentPending";
  const isCollected = mode === "currentCollected" || mode === "overallCollected";

  const filtered = rents.filter((r: any) => {
    let rentM: number | null = r.rentMonth != null ? Number(r.rentMonth) : null;
    let rentY: number | null = r.rentYear != null ? Number(r.rentYear) : null;
    if ((rentM == null || rentY == null) && r.paymentDate) {
      const d = new Date(r.paymentDate);
      if (!isNaN(d.getTime())) {
        rentM = rentM ?? d.getMonth() + 1;
        rentY = rentY ?? d.getFullYear();
      }
    }
    if (isCurrent) {
      if (rentM == null || rentY == null) return false;
      if (rentM !== currentMonth || rentY !== currentYear) return false;
    }
    if (branchId) {
      const room = roomMap.get(Number(r.roomId));
      const roomBranch = room ? (room.unitId ?? room.branchId ?? null) : null;
      if (roomBranch != null) {
        if (Number(roomBranch) !== Number(branchId)) return false;
      } else {
        const tenant = tenantMap.get(Number(r.tenantId));
        const tenantBranch = tenant ? (tenant.unitId ?? tenant.branchId ?? null) : null;
        if (tenantBranch == null || Number(tenantBranch) !== Number(branchId)) return false;
      }
    }
    if (isCollected) return r.paymentStatus === "PAID" || r.paymentStatus === "PARTIAL";
    return r.paymentStatus === "PENDING" || r.paymentStatus === "PARTIAL";
  });

  const map = new Map<number, TenantDetail>();
  for (const r of filtered) {
    const tid = Number(r.tenantId);
    const tenant = tenantMap.get(tid);
    const room = roomMap.get(Number(r.roomId));
    const rawTotal = r.totalAmount ?? (r.rentAmount ?? 0) + (r.ebAmount ?? 0);
    const rawPaid = r.paidAmount ?? 0;

    let collected: number, pending: number;
    switch (r.paymentStatus) {
      case "PAID": collected = rawTotal; pending = 0; break;
      case "PARTIAL": collected = rawPaid; pending = rawTotal - rawPaid; break;
      default: collected = 0; pending = rawTotal; break;
    }

    if (map.has(tid)) {
      const e = map.get(tid)!;
      e.collectedAmount += collected;
      e.pendingAmount += pending;
    } else {
      map.set(tid, {
        tenantId: tid,
        tenantName: tenant?.name ?? `Tenant #${tid}`,
        roomNumber: room?.roomNumber ?? "—",
        bedNumber: tenant?.bedId != null
          ? (bedMap.get(Number(tenant.bedId)) ?? String(tenant.bedId))
          : "—",
        collectedAmount: collected,
        pendingAmount: pending,
      });
    }
  }

  // NEW: pending views also include each tenant's own Pending Amount
  // (Tenant.pendingAmount), so the list adds up to the card above it. Tenants
  // with a Pending Amount but no unpaid Rent record are listed too.
  if (!isCollected) {
    for (const t of tenants) {
      const tp = Math.max(0, Number((t as any).pendingAmount ?? 0));
      if (!(tp > 0)) continue;

      if (branchId) {
        const tb = tenantBranchOf(t, roomMap);
        if (tb == null || tb !== Number(branchId)) continue;
      }

      const tid = Number((t as any).id);
      const existing = map.get(tid);
      if (existing) {
        existing.pendingAmount += tp;
      } else {
        const room = roomMap.get(Number((t as any).roomId));
        map.set(tid, {
          tenantId: tid,
          tenantName: (t as any).name ?? `Tenant #${tid}`,
          roomNumber: room?.roomNumber ?? "—",
          bedNumber: (t as any).bedId != null
            ? (bedMap.get(Number((t as any).bedId)) ?? String((t as any).bedId))
            : "—",
          collectedAmount: 0,
          pendingAmount: tp,
        });
      }
    }
  }

  // Collected views also list payments made against the previous Pending Amount.
  if (isCollected) {
    try {
      const prev = await fetchPrevPendingPayments();
      for (const p of prev) {
        if (isCurrent && !isInCurrentMonth(p)) continue;
        const tid = Number(p.tenantId);
        const amt = Number(p.amount ?? 0);
        const existing = map.get(tid);
        if (existing) {
          existing.collectedAmount += amt;
        } else {
          map.set(tid, {
            tenantId: tid,
            tenantName: p.tenantName ?? `Tenant #${tid}`,
            roomNumber: p.roomNumber ?? "—",
            bedNumber: "—",
            collectedAmount: amt,
            pendingAmount: 0,
          });
        }
      }
    } catch {
      /* list still works with rent-only data */
    }
  }

  return Array.from(map.values());
};

export const computeWardenFinancials = async (branchId: number) => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [rents, rooms, tenants] = await Promise.all([
    fetchAll("/rents", { _ts: Date.now() }),
    fetchAll("/rooms"),
    fetchAll("/tenants"),
  ]);

  const roomMap = new Map(rooms.map((r: any) => [r.id, r]));
  const tenantMap = new Map(tenants.map((t: any) => [t.id, t]));

  const branchRents = rents.filter((r: any) => {
    const room = roomMap.get(Number(r.roomId));
    const roomBranch = room ? (room.unitId ?? room.branchId ?? null) : null;
    if (roomBranch != null) return Number(roomBranch) === branchId;
    const tenant = tenantMap.get(Number(r.tenantId));
    const tenantBranch = tenant ? (tenant.unitId ?? tenant.branchId ?? null) : null;
    return tenantBranch != null && Number(tenantBranch) === branchId;
  });

  let currentCollected = 0, currentPending = 0;
  let overallCollected = 0, overallPending = 0;

  for (const r of branchRents) {
    let rentM: number | null = r.rentMonth != null ? Number(r.rentMonth) : null;
    let rentY: number | null = r.rentYear != null ? Number(r.rentYear) : null;
    if ((rentM == null || rentY == null) && r.paymentDate) {
      const d = new Date(r.paymentDate);
      if (!isNaN(d.getTime())) {
        rentM = rentM ?? d.getMonth() + 1;
        rentY = rentY ?? d.getFullYear();
      }
    }
    const rawTotal = r.totalAmount ?? (r.rentAmount ?? 0) + (r.ebAmount ?? 0);
    const rawPaid = r.paidAmount ?? 0;
    let paid = 0, unpaid = 0;
    switch (r.paymentStatus) {
      case "PAID": paid = rawTotal; unpaid = 0; break;
      case "PARTIAL": paid = rawPaid; unpaid = rawTotal - rawPaid; break;
      default: paid = 0; unpaid = rawTotal; break;
    }
    overallCollected += paid;
    overallPending += unpaid;
    if (rentM === currentMonth && rentY === currentYear) {
      currentCollected += paid;
      currentPending += unpaid;
    }
  }

  try {
    const prev = await fetchPrevPendingPayments();
    for (const p of prev) {
      const amt = Number(p.amount ?? 0);
      overallCollected += amt;
      if (isInCurrentMonth(p)) currentCollected += amt;
    }
  } catch {
    /* keep rent-only figures */
  }

  const branchTenantPending = sumTenantPending(
    tenants.filter((t: any) => tenantBranchOf(t, roomMap) === branchId)
  );
  currentPending += branchTenantPending;
  overallPending += branchTenantPending;

  return { currentCollected, currentPending, overallCollected, overallPending };
};

export const computeTenantFinancials = async (tenantId: number, extraPending = 0) => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const res = await api.get(`/rents/tenant/${tenantId}`);
  const rents: any[] = res.data?.data ?? res.data?.content ?? res.data ?? [];

  let currentMonthPaid = 0;
  let currentMonthPending = 0;
  let overallPaid = 0;
  let overallPending = 0;

  for (const r of rents) {
    const rawTotal = r.totalAmount ?? (r.rentAmount ?? 0) + (r.ebAmount ?? 0);
    const rawPaid = r.paidAmount ?? 0;
    let paid = 0, unpaid = 0;
    switch (r.paymentStatus) {
      case "PAID": paid = rawTotal; unpaid = 0; break;
      case "PARTIAL": paid = rawPaid; unpaid = rawTotal - rawPaid; break;
      default: paid = 0; unpaid = rawTotal; break;
    }
    overallPaid += paid;
    overallPending += unpaid;
    const rentM = r.rentMonth != null ? Number(r.rentMonth) : null;
    const rentY = r.rentYear != null ? Number(r.rentYear) : null;
    if (rentM === currentMonth && rentY === currentYear) {
      currentMonthPaid += paid;
      currentMonthPending += unpaid;
    }
  }

  try {
    const history: any[] = await getTenantPaymentHistory(tenantId);
    for (const p of history.filter(isPrevPendingTxn)) {
      const amt = Number(p.amount ?? 0);
      overallPaid += amt;
      if (isInCurrentMonth(p)) currentMonthPaid += amt;
    }
  } catch {
    /* keep rent-only figures */
  }

  const extra = Math.max(0, Number(extraPending) || 0);
  currentMonthPending += extra;
  overallPending += extra;

  return { currentMonthPaid, currentMonthPending, overallPaid, overallPending };
};
