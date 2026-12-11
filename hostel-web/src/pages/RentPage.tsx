import { useEffect, useState, useRef, useMemo, useCallback, useDeferredValue } from "react";
import api from "@/lib/api";

import {
  getRooms,
  getRents,
  getTenants,
  getEBReadings,
  getTenantWiseEBBill,
  generateRent,
  recordPayment,
  getUserRole,
  getBranchId,
  fetchAllPages,
  getPendingDamageSummary,
  getRentDueConfig,
} from "@/lib/store";

import {
  Room,
  Rent,
  Tenant,
  EBReading,
  MONTHS,
  PaymentMode,
  RentDueConfig,
} from "@/lib/types";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ChevronRight, Download } from "lucide-react";
import { computeRentBreakdown, type RentBreakdown } from "@/lib/RentCalculation";
import { computeRentDue, NO_DUE_CONFIG, NO_DUE_RESULT, type RentDueResult } from "@/lib/rentDue";
import { parseLocalDate, fmtDate } from "@/lib/rentCycle";
import { previewCycleRent, toISODate, type BranchRentConfig } from "@/lib/rentPreview";
import {
  type EBBillRow,
  type PageSnapshot,
  type RentRow,
  extractRoomNumber,
  extractFlatNumber,
  isInformationalReading,
  checkedInAfterMonth,
  isCheckInMonth,
  isFixedDue,
} from "@/components/rent/rentTypes";
import RentFilterBar from "@/components/rent/RentFilterBar";
import RentTable from "@/components/rent/RentTable";
import RentPagination from "@/components/rent/RentPagination";
import { exportRentReportToExcel } from "@/components/rent/rentExcelExport";
import { RENT_PAGE_CSS } from "@/components/rent/rentPageStyles";

/* ══════════════════════════════════════════════════════════════════
   PERFORMANCE NOTES (why this page is now fast)
   1. fetchAllPages used page size 10 → hundreds of HTTP calls. Now 500
      per request (1–2 calls per list instead of 50+).
   2. Stale-while-revalidate cache: coming back to the page shows the
      last data INSTANTLY, then refreshes in the background.
   3. EB bills are only requested for rooms/flats that really have
      tenants, with limited concurrency, and rows appear as results
      arrive (no waiting for the slowest request).
   4. Payment / Generate only refresh rents + tenants + damages
      ("light" reload) instead of reloading everything.
   5. Lookups use Maps (O(1)) instead of Array.find / filter per row.
   6. Search typing is deferred so it never blocks the UI.

   DAILY TENANT BILLING
   A daily-stay tenant is billed as:
       RENT  = daily rent only (days x per-day, e.g. 29 x 250 = 7,250)
       EB    = max(advance EB, actual EB used)
       TOTAL = RENT + EB + damage + pending
       PAID  = what was collected at check-in (tenant.totalAmount, e.g. 7,500)
   Applied to the three daily-row builders: ebRows, informationalRows and
   missingActiveRows (safety net).

   CHECK-IN MONTH: ADVANCE + REGISTRATION FEES
   In a tenant's check-in month the row shows what the tenant really
   owed and paid at check-in:
       TOTAL   = advance + registration + rent + EB + damage + due
                 (+ any tenant pending left over that is not part of these)
       PAID    = (advance + registration + rent) - tenant pending at check-in
       PENDING = TOTAL - PAID
   • Generated record : advance / registration come from the Rent record.
   • Not generated yet: they are PREVIEWED from the tenant.
   • Advance is a refundable deposit: if you sum TOTAL as "rent income" anywhere,
     subtract advanceAmount there.

   OVERPAYMENT CREDIT (NEW)
   If a tenant pays more than a bill (e.g. 9,500 on 9,255) the backend keeps the
   extra (245) as Rent.excessAmount on that bill and applies it to the NEXT
   bill when it is generated (Rent.creditApplied, included in paidAmount):
       Dec : total 9,255  paid 9,255  (+245 extra -> next month)
       Jan : total 9,255  paid   245  pending 9,010
   • Generated bill : paidAmount already contains the credit, nothing to add.
   • Not generated  : the credit is PREVIEWED here (getAvailableCredit) so the
     row already shows the reduced pending before "Generate" is pressed.

   GENERATE
   Every row without a rent record has an ACTIVE "Generate" button,
   and "ALL Generation" includes every row. If the backend refuses a
   request, its message is shown in the error toast.

   ALL ACTIVE TENANTS ARE LISTED
   A final "missing active tenants" pass adds a row for every Active
   tenant that is still uncovered. Such rows are billed WITHOUT EB (EB cell
   shows "—") until the EB bill returns a share for the tenant.

   EXCEL REPORT (room-wise, one row per bed)
   Needs the `xlsx` (SheetJS) package:  npm install xlsx

   PENDING AMT FIX
   Tenant.pendingAmount is loaded for the current month AND for each
   tenant's own check-in month (when no rent record has been generated yet).

   EB CARRY-OVER (FIXED: matches the EB Readings page)
   An ACTIVE tenant whose month was never billed is hidden from that month
   ONLY once the NEXT month's rent has actually been GENERATED (that bill
   absorbed this month's EB). A later month merely having an EB reading no
   longer hides the earlier month, so e.g. November stays visible with a
   Generate button, and its EB is carried into December only until November
   is generated.

   TRANSFERRED TENANTS
   A tenant who moved room (e.g. Amal: Room Transfer -> Room Transfer 1) keeps
   his EB bill in the room whose meter produced it (roomJob filter).

   DUE COLUMN (Business Model)
     • FIXED_DUE → DUE column shown; due is added to TOTAL.
     • NO_DUE    → DUE column hidden; no due is added to TOTAL.

   WHOLE RUPEES (payment fix)
   Every amount on this page is rounded to whole rupees, and a payment must
   be a whole number of rupees. An amount ABOVE the outstanding is allowed now:
   the extra becomes credit for the next month.
   ══════════════════════════════════════════════════════════════════ */

// When an EB bill exists for a tenant in a month BEFORE his check-in month
// (e.g. Aravind joined 8 Dec but the Nov reading of his room is assigned to
// him), show it as an EB-only row (rent 0) so it can be generated, and carry
// it into the next month until it is generated. Set to false to hide such EB.
const BILL_EB_BEFORE_CHECKIN = true;

// false (default): every month shows ONLY its own EB (same as the EB Readings
// page: Dec = Anbu 520, Amal 455, Aravind 975). An ungenerated month keeps its
// own row; once generated, an unpaid balance flows into the next month's
// PREVIOUS DUE column. true: the old behaviour, where an ungenerated month's EB
// is added into the next month's EB ("incl. Nov ₹325") and hidden once the next
// month is generated.
const CARRY_UNBILLED_EB = false;

const BIG_PAGE = 10;      // rows per request when loading whole lists
const EB_CONCURRENCY = 6;  // parallel EB-bill requests (browser limit is ~6/host)
const CACHE_FRESH_MS = 15_000;
// Module-level (survives navigating away and back) caches.
let pageCache: PageSnapshot | null = null;
const dueConfigCache = new Map<string, RentDueConfig>();

const currentCacheKey = () =>
  `${sessionStorage.getItem("token")}|${getUserRole()}|${getBranchId()}`;

const getValidCache = (): PageSnapshot | null =>
  pageCache && pageCache.key === currentCacheKey() ? pageCache : null;

const RentPage = () => {
  const role      = getUserRole()?.toUpperCase();
  const branchId  = getBranchId();
  const hasAccess = true;

  // Instant first paint: hydrate from the module cache when it is valid.
  const initialCache = useMemo(() => getValidCache(), []); // eslint-disable-line react-hooks/exhaustive-deps

  const [rooms,          setRooms]          = useState<Room[]>(initialCache?.rooms ?? []);
  const [rents,          setRents]          = useState<Rent[]>(initialCache?.rents ?? []);
  const [tenants,        setTenants]        = useState<Tenant[]>(initialCache?.tenants ?? []);
  const [loaded,         setLoaded]         = useState<boolean>(!!initialCache);
  const [selectedBranch, setSelectedBranch] = useState(
    role !== "ADMIN" && branchId ? String(branchId) : "all"
  );
  const [selectedRoom, setSelectedRoom] = useState("all");

  const [dueConfigByBranch, setDueConfigByBranch] =
    useState<Map<string, RentDueConfig>>(() => new Map(dueConfigCache));

  const [ebBillsMap, setEbBillsMap] = useState<Map<string, EBBillRow[]>>(
    () => new Map(initialCache?.ebBills ?? [])
  );
  const ebBillsMapRef = useRef(ebBillsMap);
  ebBillsMapRef.current = ebBillsMap;

  const [allEBReadings, setAllEBReadings] = useState<EBReading[]>(initialCache?.readings ?? []);

  const [pendingDamageMap, setPendingDamageMap] = useState<Map<number, number>>(
    () =>
      new Map(
        Object.entries(initialCache?.pendingDamages ?? {}).map(([k, v]) => [Number(k), Number(v)])
      )
  );

  const [search, setSearch] = useState("");
  // Typing in the search box never blocks the UI: heavy row building uses the deferred value.
  const deferredSearch = useDeferredValue(search);
  const [month,  setMonth]  = useState(new Date().getMonth() + 1);
  const [year,   setYear]   = useState(new Date().getFullYear());

  // True while the Excel report is being built (disables the button).
  const [exporting, setExporting] = useState(false);

  // Cached keys are treated as already fetched until a full reload clears them.
  const fetchedEBKeys = useRef<Set<string>>(new Set(initialCache ? initialCache.ebBills.keys() : []));
  const ebRunIds      = useRef<Map<string, number>>(new Map());
  const loadingRef    = useRef(false);
  const queuedRef     = useRef<"none" | "light" | "full">("none");

  /* ── helpers ── */
  const normalizeStatus = (status?: string) => (status || "").toUpperCase();

  const currentYear  = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const yearOptions = Array.from(
    { length: 6 },
    (_, index) => currentYear - 5 + index
  );

  const isFuturePeriod =
    year > currentYear || (year === currentYear && month > currentMonth);

  const isCurrentPeriod = year === currentYear && month === currentMonth;

  useEffect(() => {
    if (year > currentYear) {
      setYear(currentYear);
      setMonth(currentMonth);
    } else if (year === currentYear && month > currentMonth) {
      setMonth(currentMonth);
    }
  }, [month, year, currentMonth, currentYear]);

  const ebKey = `${month}-${year}`;

  // Previous / next month of the selected period (EB carry-over).
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear  = month === 1 ? year - 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear  = month === 12 ? year + 1 : year;
  const prevKey   = `${prevMonth}-${prevYear}`;
  const prevLabel = new Date(prevYear, prevMonth - 1, 1).toLocaleString("en-US", {
    month: "short",
    year: "numeric",
  });

  // Raw EB bills of the selected month exactly as the backend returned them.
  const rawEbBills: EBBillRow[] = useMemo(() => {
    if (isFuturePeriod) return [];
    return ebBillsMap.get(ebKey) ?? [];
  }, [ebBillsMap, ebKey, isFuturePeriod]);

  // EB for the selected period (and the previous month, used for the
  // carry-over) is still being fetched.
  const ebLoading =
    !isFuturePeriod &&
    rooms.length > 0 &&
    (!ebBillsMap.has(ebKey) || (CARRY_UNBILLED_EB && !ebBillsMap.has(prevKey)));

  /* ── O(1) lookup indexes (replace Array.find / filter inside row loops) ── */
  const roomById = useMemo(() => {
    const m = new Map<string, Room>();
    rooms.forEach((r) => m.set(String(r.id), r));
    return m;
  }, [rooms]);

  const roomByNumber = useMemo(() => {
    const m = new Map<string, Room>();
    rooms.forEach((r) => { if (!m.has(r.roomNumber)) m.set(r.roomNumber, r); });
    return m;
  }, [rooms]);

  const getRoomObj  = (roomNumber: string) => roomByNumber.get(roomNumber);
  const getRoomById = (roomId: string | number) => roomById.get(String(roomId));

  const resolveRoom = (roomNumber: string, roomId?: string | number): Room | undefined =>
    getRoomObj(roomNumber) ?? (roomId ? getRoomById(roomId) : undefined);

  const rentsByTenant = useMemo(() => {
    const m = new Map<number, Rent[]>();
    rents.forEach((r) => {
      const k = Number(r.tenantId);
      const arr = m.get(k);
      if (arr) arr.push(r); else m.set(k, [r]);
    });
    return m;
  }, [rents]);

  const tenantNameMap = useMemo(() => {
    const map = new Map<number, string>();
    tenants.forEach((t) => map.set(Number(t.id), t.name));
    return map;
  }, [tenants]);

  const tenantPhoneMap = useMemo(() => {
    const map = new Map<number, string>();
    tenants.forEach((t) => map.set(Number(t.id), t.phone ?? ""));
    return map;
  }, [tenants]);

  const tenantMap = useMemo(() => {
    const map = new Map<number, Tenant>();
    tenants.forEach((t) => map.set(Number(t.id), t));
    return map;
  }, [tenants]);

  // Tenants grouped by room / by flat, so occupant lookups are not O(n²).
  const tenantsByRoomId = useMemo(() => {
    const m = new Map<string, Tenant[]>();
    tenants.forEach((t) => {
      const k = String(t.roomId);
      const arr = m.get(k);
      if (arr) arr.push(t); else m.set(k, [t]);
    });
    return m;
  }, [tenants]);

  const tenantsByFlatId = useMemo(() => {
    const m = new Map<string, Tenant[]>();
    tenants.forEach((t) => {
      const room = roomById.get(String(t.roomId));
      if (room?.flatId == null) return;
      const k = String(room.flatId);
      const arr = m.get(k);
      if (arr) arr.push(t); else m.set(k, [t]);
    });
    return m;
  }, [tenants, roomById]);

  const getOccupants = (room: Room | undefined, rawRoomId: any): Tenant[] => {
    const flatId = room?.flatId ?? null;
    return flatId != null
      ? tenantsByFlatId.get(String(flatId)) ?? []
      : tenantsByRoomId.get(String(rawRoomId)) ?? [];
  };

  /* ── EB BILLS USED BY THE PAGE (after carry-over) ──
     • DEFER: an ACTIVE monthly tenant whose selected-month rent is not
       generated AND whose NEXT month's rent IS ALREADY GENERATED is hidden
       here: the next month's bill already absorbed this month's EB, so showing
       it again would bill it twice. (Previously this was triggered by the next
       month merely having an EB reading, which made a month like November
       permanently un-generatable.)
     • CARRY: an ACTIVE monthly tenant whose previous-month rent was never
       generated gets last month's EB added on top of this month's EB
       (e.g. Balaji in November: ₹1,567 + ₹1,040 = ₹2,607). The carry stops
       as soon as the previous month is generated.
     Checked-out tenants are never moved (Mani stays in October). */
  // Is there a saved EB reading for this room's meter (flat meter for flat
  // rooms) in the SELECTED month? Informational (daily-tenant) readings don't count.
  const monthHasReading = (room: Room | undefined, roomId?: number | string | null): boolean =>
    allEBReadings.some(
      (x: any) =>
        Number(x.month) === month &&
        Number(x.year) === year &&
        !isInformationalReading(x) &&
        (room?.flatId != null
          ? Number(x.flatId) === Number(room.flatId)
          : Number(x.roomId) === Number(roomId ?? room?.id))
    );

  const ebBills: EBBillRow[] = useMemo(() => {
    if (isFuturePeriod) return rawEbBills;

    const prevBills = ebBillsMap.get(prevKey) ?? [];

    const billedThis = new Set(
      rents
        .filter((x) => Number(x.rentMonth) === month && Number(x.rentYear) === year)
        .map((x) => Number(x.tenantId))
    );
    const billedPrev = new Set(
      rents
        .filter((x) => Number(x.rentMonth) === prevMonth && Number(x.rentYear) === prevYear)
        .map((x) => Number(x.tenantId))
    );
    // Tenants whose NEXT month rent is already generated (it absorbed this month's EB).
    const billedNext = new Set(
      rents
        .filter((x) => Number(x.rentMonth) === nextMonth && Number(x.rentYear) === nextYear)
        .map((x) => Number(x.tenantId))
    );

    const out: EBBillRow[] = [];
    for (const b of rawEbBills) {
      const bAny = b as any;
      if (bAny.tenantId == null) {
        out.push(b);
        continue;
      }

      const tid = Number(bAny.tenantId);
      const tenant = tenantMap.get(tid);
      const movable =
        !!tenant && tenant.status !== "Checked_Out" && tenant.tenantStay !== "DAILY";

      // Hide only if the next month's generated bill already absorbed this EB.
      if (CARRY_UNBILLED_EB && movable && !billedThis.has(tid) && billedNext.has(tid)) {
        continue;
      }

      // Never carry a previous month's EB onto a tenant who only joined AFTER
      // that month (e.g. Aravind joined in Dec, so Nov's ₹1,300 is not his).
      if (
        CARRY_UNBILLED_EB &&
        movable &&
        !billedPrev.has(tid) &&
        (BILL_EB_BEFORE_CHECKIN || !checkedInAfterMonth(tenant!.checkInDate, prevMonth, prevYear))
      ) {
        const pb = prevBills.find((p: any) => Number(p.tenantId) === tid) as any;
        const amt = Number(pb?.amount ?? 0);
        if (pb && amt > 0) {
          out.push({
            ...b,
            amount: Number(bAny.amount ?? 0) + amt,
            carriedAmount: amt,
            carriedLabel: prevLabel,
          } as any);
          continue;
        }
      }

      out.push(b);
    }

    /* NO EB READING for this flat/room in the selected month → the tenant is
       still billed, but WITHOUT any EB: a zero-amount row flows through the
       normal rent / damage / previous-due / total / pending logic. The moment a
       reading is saved the backend returns a real bill for the tenant and this
       row is replaced by it (no duplicate EB, no stale EB). Only months that are
       actually in use are covered (current month, or a month that already has
       rents/readings) so untouched history isn't filled with phantom dues. */
    const monthInUse =
      isCurrentPeriod ||
      rents.some((x) => Number(x.rentMonth) === month && Number(x.rentYear) === year) ||
      allEBReadings.some((x: any) => Number(x.month) === month && Number(x.year) === year);

    if (monthInUse) {
      const covered = new Set<number>();
      out.forEach((b: any) => {
        if (b.tenantId != null) covered.add(Number(b.tenantId));
      });

      for (const tenant of tenants) {
        const tid = Number(tenant.id);
        if (covered.has(tid) || billedThis.has(tid)) continue;
        if (tenant.status === "Checked_Out" || tenant.tenantStay === "DAILY") continue;
        if (tenant.roomId == null) continue;
        if (checkedInAfterMonth(tenant.checkInDate, month, year)) continue;

        const room = roomById.get(String(tenant.roomId));
        if (!room || monthHasReading(room, tenant.roomId)) continue;

        out.push({
          tenantId: tid,
          tenantName: (tenant as any).name ?? `Tenant ${tid}`,
          roomId: Number(room.id),
          roomNumber: room.roomNumber,
          flatId: room.flatId ?? undefined,
          flatNumber: (room as any).flatNumber || (room as any).flatName || "",
          previousReading: 0,
          currentReading: 0,
          acPreviousReading: 0,
          acCurrentReading: 0,
          unitsConsumed: 0,
          amount: 0,
          month,
          year,
          noEbReading: true,
        } as any);
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    tenants,
    isCurrentPeriod,
    rawEbBills,
    ebBillsMap,
    prevKey,
    rents,
    month,
    year,
    prevMonth,
    prevYear,
    nextMonth,
    nextYear,
    prevLabel,
    tenantMap,
    roomById,
    allEBReadings,
    isFuturePeriod,
  ]);

  /* Tenant.pendingAmount (check-in pending / carried-over pending).
     It stays on the tenant until the first rent is generated (the backend then
     converts it into rent credit). So it must be shown:
       • in the CURRENT period, and
       • in any past period from the tenant's check-in month onward, as long as
         the tenant has NO rent record yet for that period or any earlier one
         (e.g. joined 16-Sep, nothing generated -> still visible in Oct).
     Once a LATER month has been generated, older months are left alone. */
  const tenantPendingMap = useMemo(() => {
    const map = new Map<number, number>();
    const viewIdx = year * 12 + month;
    tenants.forEach((t) => {
      const raw = Number(t.pendingAmount ?? 0);
      if (isCurrentPeriod) {
        map.set(Number(t.id), raw);
        return;
      }
      if (t.tenantStay === "DAILY" || !t.checkInDate) return;
      const [cy, cm] = String(t.checkInDate).slice(0, 10).split("-").map(Number);
      if (!cy || !cm) return;
      if (cy * 12 + cm > viewIdx) return; // joined after the viewed month
      const tenantRents = rentsByTenant.get(Number(t.id)) ?? [];
      const hasRentUpToView = tenantRents.some(
        (r) => Number(r.rentYear) * 12 + Number(r.rentMonth) <= viewIdx
      );
      // The pending balance belongs to the tenant's LATEST bill. After the month
      // rolls over (e.g. 1 Dec while the page still shows Nov) the viewed month is
      // still that latest bill until a later month is generated, so keep showing
      // it; otherwise the unpaid balance vanishes from the Rent page.
      const hasLaterRent = tenantRents.some(
        (r) => Number(r.rentYear) * 12 + Number(r.rentMonth) > viewIdx
      );
      if (!hasRentUpToView || !hasLaterRent) map.set(Number(t.id), raw);
    });
    return map;
  }, [tenants, isCurrentPeriod, month, year, rentsByTenant]);

  const tenantRentMap = useMemo(() => {
    const map = new Map<number, number>();
    tenants.forEach((t) => {
      if (t.monthlyRent != null && t.monthlyRent > 0) {
        map.set(Number(t.id), Number(t.monthlyRent));
      }
    });
    return map;
  }, [tenants]);

  const resolveTenantName = (tenantId: number): string =>
    tenantNameMap.get(tenantId) ?? `Tenant ${tenantId}`;

  const getCyclePreview = (
    tenantId: number,
    room?: Room,
    forMonth = month,
    forYear = year
  ) => {
    const tenant = tenantMap.get(Number(tenantId));
    if (!tenant || isDailyTenant(tenant) || !tenant.checkInDate) return null;
    const cfg = dueConfigByBranch.get(String(room?.unitId)) as unknown as BranchRentConfig | undefined;
    const tenantRent = tenantRentMap.get(Number(tenantId));
    const flatRent = tenantRent != null ? tenantRent : (room?.rentPerBed ?? 0);
    return previewCycleRent({
      monthlyRent: flatRent,
      checkIn: parseLocalDate(tenant.checkInDate),
      month: forMonth,
      year: forYear,
      config: cfg,
    });
  };

  // Whole rupees: the rent shown / billed never carries paise.
  const resolveTenantRent = (tenantId: number, room?: Room, forMonth = month, forYear = year): number => {
    // Before the tenant joined there is no rent (only EB can exist for that month).
    const joined = tenantMap.get(Number(tenantId));
    if (joined?.checkInDate && checkedInAfterMonth(joined.checkInDate, forMonth, forYear)) return 0;

    const cyc = getCyclePreview(tenantId, room, forMonth, forYear);
    if (cyc) return Math.round(cyc.rentAmount);

    const tenantRent = tenantRentMap.get(Number(tenantId));
    const flatRent = tenantRent != null ? tenantRent : (room?.rentPerBed ?? 0);
    const tenant = tenantMap.get(Number(tenantId));
    if (!tenant?.checkInDate) return Math.round(flatRent);
    return Math.round(computeRentBreakdown(flatRent, tenant.checkInDate, forMonth, forYear).rentAmount);
  };

  const resolveTenantRentBreakdown = (
    tenantId: number,
    room?: Room,
    forMonth = month,
    forYear = year
  ): RentBreakdown => {
    const tenantRent = tenantRentMap.get(Number(tenantId));
    const flatRent = tenantRent != null ? tenantRent : (room?.rentPerBed ?? 0);
    const tenant = tenantMap.get(Number(tenantId));
    return computeRentBreakdown(flatRent, tenant?.checkInDate, forMonth, forYear);
  };

  const resolveTenantDue = (
    tenantId: number,
    room: Room | undefined,
    rentRecord: Rent | undefined
  ): RentDueResult => {
    // A generated record keeps what was billed.
    if (rentRecord) {
      return {
        dueDate: rentRecord.dueDate ?? null,
        dueDays: Number(rentRecord.dueDays ?? 0),
        dueAmount: Math.round(Number(rentRecord.dueAmount ?? 0)),
        perDay: Number(rentRecord.duePerDay ?? 0),
      };
    }
    const tenant = tenantMap.get(Number(tenantId));
    if (!tenant || isDailyTenant(tenant)) return NO_DUE_RESULT;

    // NO_DUE (or config not loaded yet) => no due at all.
    const cfg = dueConfigByBranch.get(String(room?.unitId)) ?? NO_DUE_CONFIG;
    if (!isFixedDue(cfg)) return NO_DUE_RESULT;

    const cyc = getCyclePreview(tenantId, room);
    if (cyc) {
      return {
        dueDate: cyc.dueDate ? toISODate(cyc.dueDate) : null,
        dueDays: cyc.dueDays,
        dueAmount: Math.round(cyc.dueAmount),
        perDay: cyc.duePerDay,
      } as RentDueResult;
    }

    const computed = computeRentDue(cfg, tenant.checkInDate, month, year);
    return { ...computed, dueAmount: Math.round(computed.dueAmount) } as RentDueResult;
  };

  const isDailyTenant = (tenant?: Tenant): boolean => tenant?.tenantStay === "DAILY";

  const computeDailyAdvance = (tenant: Tenant) => {
    const advanceEB = tenant.ebAmount ?? 0;
    const advanceRent =
      tenant.totalAmount != null
        ? tenant.totalAmount - advanceEB
        : (tenant.amountPerDay ?? 0) * (tenant.noOfDays ?? 0);
    return { advanceRent, advanceEB };
  };

  const splitCheckInPending = (tenantId: number, rent: number) => {
    const tenant = tenantMap.get(tenantId);
    const shown  = tenantPendingMap.get(tenantId) ?? 0;
    if (!tenant || isDailyTenant(tenant) || !isCheckInMonth(tenant.checkInDate, month, year)) {
      return { extraPending: shown, rentCredit: 0 };
    }
    const raw = Number(tenant.pendingAmount ?? 0);
    return {
      rentCredit:   Math.max(0, rent - raw),
      extraPending: isCurrentPeriod ? Math.max(0, raw - rent) : 0,
    };
  };

  // Advance + registration the tenant paid/owes at check-in. Only counted in
  // the tenant's check-in month (same rule as the backend).
  const getCheckInFees = (tenant?: Tenant) => {
    if (
      !tenant ||
      isDailyTenant(tenant) ||
      !isCheckInMonth(tenant.checkInDate, month, year)
    ) {
      return { advance: 0, regFees: 0 };
    }
    return {
      advance: Math.round(Number(tenant.advance ?? 0)),
      regFees: Math.round(Number(tenant.registrationFees ?? 0)),
    };
  };

  const tenantLastBilledReadingAll = useMemo(() => {
    const map = new Map<number, number>();
    allEBReadings.forEach((r: any) => {
      if (r.tenantId == null) return;
      const val = Number(r.currentReading ?? 0);
      const key = Number(r.tenantId);
      const prevMax = map.get(key);
      if (prevMax == null || val > prevMax) map.set(key, val);
    });
    return map;
  }, [allEBReadings]);

  const calculateInformationalShare = useCallback(
    (
      targetTenantId: number,
      prevReading: number,
      currReading: number,
      rate: number,
      occupants: Tenant[]
    ): { units: number; amount: number } => {
      if (!(currReading > prevReading) || occupants.length === 0) {
        return { units: 0, amount: 0 };
      }

      const isPresentInSegment = (t: Tenant, segStart: number, segEnd: number): boolean => {
        const join = Number(t.joinReading);
        if (!Number.isFinite(join) || join > segStart) return false;

        if (Number(t.id) === targetTenantId) {
          return currReading >= segEnd;
        }

        const lastBilled = tenantLastBilledReadingAll.get(Number(t.id));
        if (lastBilled != null && lastBilled >= segStart) return false;

        if (t.status === "Checked_Out") {
          const co = Number(t.checkoutReading);
          if (!Number.isFinite(co)) return false;
          return co >= segEnd;
        }

        return true;
      };

      const boundarySet = new Set<number>();
      occupants.forEach(t => {
        const join = Number(t.joinReading);
        if (Number.isFinite(join) && join > prevReading && join < currReading) {
          boundarySet.add(join);
        }
        if (Number(t.id) !== targetTenantId && t.status === "Checked_Out") {
          const co = Number(t.checkoutReading);
          if (Number.isFinite(co) && co > prevReading && co < currReading) {
            boundarySet.add(co);
          }
        }
      });

      const points = [
        prevReading,
        ...Array.from(boundarySet).sort((a, b) => a - b),
        currReading,
      ];

      let units = 0;
      let amount = 0;

      for (let i = 0; i < points.length - 1; i++) {
        const segStart = points[i];
        const segEnd = points[i + 1];
        const segUnits = segEnd - segStart;
        if (segUnits <= 0) continue;

        const presentInSegment = occupants.filter(t => isPresentInSegment(t, segStart, segEnd));
        const presentCount = presentInSegment.length || 1;
        const tenantPresent = presentInSegment.some(t => Number(t.id) === targetTenantId);

        if (tenantPresent) {
          units  += segUnits / presentCount;
          amount += (segUnits * rate) / presentCount;
        }
      }

      return { units, amount };
    },
    [tenantLastBilledReadingAll]
  );

  const informationalByTenant = useMemo(() => {
    const map = new Map<number, any>();
    allEBReadings.forEach((r: any) => {
      if (Number(r.month) !== month || Number(r.year) !== year) return;
      if (!isInformationalReading(r)) return;
      const tid = Number(r.tenantId);
      const existing = map.get(tid);
      if (!existing || Number(r.id ?? 0) > Number(existing.id ?? 0)) {
        map.set(tid, r);
      }
    });
    return map;
  }, [allEBReadings, month, year]);

  const resolveInformationalAmount = useCallback(
    (tenantId: number, r: any): number => {
      const storedUnits  = Number(r.unitsConsumed ?? 0);
      const storedAmount = Number(r.ebAmount ?? 0);
      if (storedUnits || storedAmount) return storedAmount;

      const prevReading = Number(r.previousReading ?? 0);
      const currReading = Number(r.currentReading ?? 0);
      const rate = Number(r.ebRate ?? 0) || 13;
      const room = r.roomId != null ? roomById.get(String(r.roomId)) : undefined;
      const occupants = getOccupants(room, r.roomId);

      return calculateInformationalShare(tenantId, prevReading, currReading, rate, occupants).amount;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roomById, tenantsByRoomId, tenantsByFlatId, calculateInformationalShare]
  );

  const resolveTenantEB = (
    tenant: Tenant | undefined,
    room: Room | undefined,
    liveEB: number,
    infoReading: any | undefined,
    tenantId: number
  ): { eb: number; usedInfo: boolean } => {
    if (!infoReading) return { eb: liveEB, usedInfo: false };

    const isCheckedOut = tenant?.status === "Checked_Out";
    const sameRoom =
      infoReading.roomId != null &&
      room != null &&
      String(infoReading.roomId) === String(room.id);

    if (isCheckedOut || sameRoom) {
      return { eb: liveEB, usedInfo: false };
    }

    return {
      eb: liveEB + resolveInformationalAmount(tenantId, infoReading),
      usedInfo: true,
    };
  };

  /* ── DATA LOADING ──
     full  : rooms + rents + tenants + damages + EB readings (first load / manual refresh)
     light : rents + tenants + damages only (after Generate / Payment) */
  const reload = async (mode: "full" | "light" = "full") => {
    if (loadingRef.current) {
      // Never drop a refresh requested while another one is running.
      if (queuedRef.current !== "full") queuedRef.current = mode;
      return;
    }
    loadingRef.current = true;
    try {
      if (mode === "light") {
        const [rentList, tenantList, pendingDamages] = await Promise.all([
          fetchAllPages<Rent>(getRents, BIG_PAGE),
          fetchAllPages<Tenant>(getTenants, BIG_PAGE),
          getPendingDamageSummary().catch(() => ({} as Record<number, number>)),
        ]);
        setRents(rentList);
        setTenants(tenantList);
        setPendingDamageMap(
          new Map(Object.entries(pendingDamages).map(([k, v]) => [Number(k), Number(v)]))
        );
        const cache = getValidCache();
        if (cache) {
          cache.rents = rentList;
          cache.tenants = tenantList;
          cache.pendingDamages = pendingDamages;
          cache.ts = Date.now();
        }
        return;
      }

      const [roomList, rentList, tenantList, pendingDamages, rawReadings] = await Promise.all([
        fetchAllPages<Room>(getRooms, BIG_PAGE),
        fetchAllPages<Rent>(getRents, BIG_PAGE),
        fetchAllPages<Tenant>(getTenants, BIG_PAGE),
        getPendingDamageSummary().catch(() => ({} as Record<number, number>)),
        fetchAllPages<EBReading>(getEBReadings, BIG_PAGE).catch(() => [] as EBReading[]),
      ]);

      const filteredRooms =
        role === "ADMIN"
          ? roomList
          : roomList.filter((room) => String(room.unitId) === String(branchId));

      setRooms(filteredRooms);
      setRents(rentList);
      setTenants(tenantList);
      setPendingDamageMap(
        new Map(Object.entries(pendingDamages).map(([k, v]) => [Number(k), Number(v)]))
      );
      setAllEBReadings(rawReadings);

      // Stale-while-revalidate: keep the EB rows already on screen and only
      // mark the keys as "needs refetch". They are swapped in when fresh.
      fetchedEBKeys.current = new Set();

      const key = currentCacheKey();
      pageCache = {
        key,
        ts: Date.now(),
        rooms: filteredRooms,
        rents: rentList,
        tenants: tenantList,
        pendingDamages,
        readings: rawReadings,
        ebBills: pageCache?.key === key ? pageCache.ebBills : new Map(),
      };
    } catch {
      toast.error("Failed to load data");
    } finally {
      loadingRef.current = false;
      setLoaded(true);
      const queued = queuedRef.current;
      if (queued !== "none") {
        queuedRef.current = "none";
        reload(queued);
      }
    }
  };

  useEffect(() => {
    // Fresh cache (just navigated away and back) → nothing to refetch.
    const cache = getValidCache();
    if (cache && Date.now() - cache.ts < CACHE_FRESH_MS) return;
    reload("full");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Coming back to this tab (e.g. after saving an EB reading on the EB page)
  // re-pulls readings/rents so EB charges always follow the latest reading.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      const cache = getValidCache();
      if (cache && Date.now() - cache.ts < CACHE_FRESH_MS) return;
      reload("full");
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Business Model (Rent Due + Billing Mode) per branch. Cached values are used
  // immediately, then refreshed in the background.
  useEffect(() => {
    if (rooms.length === 0) return;
    let cancelled = false;
    const branchIds = [...new Set(rooms.map((r) => String(r.unitId)))];
    Promise.all(
      branchIds.map(async (id): Promise<[string, RentDueConfig]> => {
        try {
          return [id, (await getRentDueConfig(id)) ?? NO_DUE_CONFIG];
        } catch {
          return [id, dueConfigCache.get(id) ?? NO_DUE_CONFIG];
        }
      })
    ).then((entries) => {
      entries.forEach(([id, cfg]) => dueConfigCache.set(id, cfg));
      if (!cancelled) setDueConfigByBranch(new Map(entries));
    });
    return () => {
      cancelled = true;
    };
  }, [rooms]);

  // EB bills for the selected month AND the previous month (the previous
  // month is needed to carry an unbilled share into the selected month).
  useEffect(() => {
    if (rooms.length === 0) return;
    if (isFuturePeriod) return;

    const ensureEB = (month: number, year: number) => {
      const key = `${month}-${year}`;
      if (fetchedEBKeys.current.has(key)) return;
      fetchedEBKeys.current.add(key);

      const myRun = (ebRunIds.current.get(key) ?? 0) + 1;
      ebRunIds.current.set(key, myRun);
      const stillCurrent = () => ebRunIds.current.get(key) === myRun;

      // Only rooms that have (or had) a tenant who was already checked in by
      // the end of this month need an EB request. Empty rooms are skipped.
      const activeRoomIds = new Set<string>();
      tenants.forEach((t) => {
        if (t.roomId == null) return;
        if (checkedInAfterMonth(t.checkInDate, month, year)) return;
        activeRoomIds.add(String(t.roomId));
      });

      const flatIds = [
        ...new Set(
          rooms
            .filter((r) => r.flatId && activeRoomIds.has(String(r.id)))
            .map((r) => r.flatId as number)
        ),
      ];
      const standaloneRooms = rooms.filter(
        (r) => !r.flatId && activeRoomIds.has(String(r.id))
      );

      const tenantRoomLookup = new Map<number, Room>();
      tenants.forEach((t) => {
        const room = roomById.get(String(t.roomId));
        if (room) tenantRoomLookup.set(Number(t.id), room);
      });

      const roomByNumberLocal = roomByNumber;

      const flatJob = (flatId: number) => async (): Promise<EBBillRow[]> => {
        try {
          const bills = await getTenantWiseEBBill({ flatId, roomId: null, month, year });
          if (!bills || bills.length === 0) return [];

          return bills
            .filter((b: any) => {
              if (b.tenantId != null) {
                const room = tenantRoomLookup.get(Number(b.tenantId));
                if (room) return String(room.flatId) === String(flatId);
              }
              const echoedRoomNumber = extractRoomNumber(b);
              if (echoedRoomNumber) {
                const room = roomByNumberLocal.get(echoedRoomNumber);
                if (room) return String(room.flatId) === String(flatId);
              }
              return false;
            })
            .map((b): EBBillRow => {
              const bAny = b as any;
              let roomNumber = extractRoomNumber(bAny);
              let flatNumber = extractFlatNumber(bAny);

              if (!roomNumber && bAny.tenantId) {
                const room = tenantRoomLookup.get(Number(bAny.tenantId));
                if (room) roomNumber = room.roomNumber;
              }
              if (!flatNumber) flatNumber = String(flatId);

              return { ...b, roomNumber, flatNumber, month, year };
            });
        } catch {
          return [];
        }
      };

      const roomJob = (room: Room) => async (): Promise<EBBillRow[]> => {
        try {
          const bills = await getTenantWiseEBBill({ roomId: room.id, flatId: null, month, year });
          if (!bills || bills.length === 0) return [];

          const roomTenantIds = new Set(
            (tenantsByRoomId.get(String(room.id)) ?? []).map((t) => Number(t.id))
          );

          return bills
            .filter((b: any) => {
              if (b.tenantId != null) {
                if (roomTenantIds.has(Number(b.tenantId))) return true;
                // Transferred tenant: the bill belongs to the room whose meter
                // produced it (e.g. Amal's Nov EB from "Room Transfer").
                const echoed = extractRoomNumber(b);
                return !!echoed && echoed === room.roomNumber;
              }
              const echoedRoomNumber = extractRoomNumber(b);
              if (echoedRoomNumber) return echoedRoomNumber === room.roomNumber;
              return false;
            })
            .map((b): EBBillRow => {
              const bAny = b as any;
              const flatNumber =
                extractFlatNumber(bAny) ||
                (room as any).flatNumber ||
                (room as any).flatName ||
                "";
              return { ...b, roomNumber: room.roomNumber, flatNumber, month, year };
            });
        } catch {
          return [];
        }
      };

      const jobs: (() => Promise<EBBillRow[]>)[] = [
        ...flatIds.map(flatJob),
        ...standaloneRooms.map(roomJob),
      ];

      // Merge job results in job order.
      // • The same tenant twice from the SAME job is a plain duplicate → dropped.
      // • The same tenant from DIFFERENT jobs is a transferred tenant (old-room
      //   share + new-room share, e.g. Amal in Dec: ₹130 + ₹325 = ₹455). The
      //   shares are ADDED and shown as ONE row in the tenant's CURRENT room.
      // A fresh copy is made on every call, so partial (progressive) merges
      // never accumulate twice.
      const merge = (results: (EBBillRow[] | undefined)[]): EBBillRow[] => {
        const byTenant = new Map<number, { row: any; jobs: Set<number> }>();
        const out: EBBillRow[] = [];
        results.forEach((list, jobIdx) => {
          if (!list) return;
          for (const b of list as any[]) {
            if (b.tenantId == null) {
              out.push(b);
              continue;
            }
            const tid = Number(b.tenantId);
            const hit = byTenant.get(tid);
            if (!hit) {
              const row = { ...b };
              byTenant.set(tid, { row, jobs: new Set([jobIdx]) });
              out.push(row);
              continue;
            }
            if (hit.jobs.has(jobIdx)) continue; // duplicate inside one job
            hit.jobs.add(jobIdx);

            hit.row.amount = Number(hit.row.amount ?? 0) + Number(b.amount ?? 0);
            hit.row.unitsConsumed =
              Number(hit.row.unitsConsumed ?? 0) + Number(b.unitsConsumed ?? 0);

            const cur = tenantRoomLookup.get(tid);
            if (cur) {
              hit.row.roomNumber = cur.roomNumber;
              hit.row.roomId = Number(cur.id);
              hit.row.flatNumber =
                (cur as any).flatNumber ||
                (cur as any).flatName ||
                hit.row.flatNumber;
            }
          }
        });
        return out;
      };

      const publish = (bills: EBBillRow[]) => {
        setEbBillsMap((prev) => {
          const next = new Map(prev);
          next.set(key, bills);
          return next;
        });
      };

      // If this month is already on screen (cached), only swap at the very end
      // to avoid flicker. First-time loads show rows progressively.
      const hadExisting = ebBillsMapRef.current.has(key);

      const run = async () => {
        if (jobs.length === 0) {
          if (stillCurrent()) publish([]);
          return;
        }

        const results: (EBBillRow[] | undefined)[] = new Array(jobs.length);
        let next = 0;
        let sinceFlush = 0;

        const worker = async () => {
          while (true) {
            const i = next++;
            if (i >= jobs.length) return;
            results[i] = await jobs[i]();
            sinceFlush++;
            if (!hadExisting && sinceFlush >= EB_CONCURRENCY && stillCurrent()) {
              sinceFlush = 0;
              publish(merge(results));
            }
          }
        };

        await Promise.all(
          Array.from({ length: Math.min(EB_CONCURRENCY, jobs.length) }, worker)
        );

        if (!stillCurrent()) return;
        const finalBills = merge(results);
        publish(finalBills);

        const cache = getValidCache();
        if (cache) cache.ebBills = new Map(cache.ebBills).set(key, finalBills);
      };

      run().catch(() => {
        toast.error("Failed to load EB data");
        if (stillCurrent()) publish([]);
      });
    };

    ensureEB(month, year);
    if (CARRY_UNBILLED_EB) ensureEB(prevMonth, prevYear);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rooms, tenants, month, year, isFuturePeriod]);

  const getRentStatus = (
    tenantId: number,
    roomNumber: string,
    roomId?: string | number
  ): Rent | undefined => {
    const room = resolveRoom(roomNumber, roomId);
    if (!room) return undefined;
    const roomKey = String(room.id);
    const matches = (rentsByTenant.get(tenantId) ?? []).filter(
      (r) =>
        Number(r.rentMonth) === month &&
        Number(r.rentYear) === year &&
        String(r.roomId) === roomKey
    );
    if (matches.length === 0) return undefined;
    const paid = matches.find(
      (r) => normalizeStatus(r.paymentStatus) === "PAID"
    );
    if (paid) return paid;
    const partials = matches.filter(
      (r) => normalizeStatus(r.paymentStatus) === "PARTIAL"
    );
    if (partials.length > 0) {
      return partials.reduce((best, r) =>
        Number(r.paidAmount || 0) > Number(best.paidAmount || 0) ? r : best
      );
    }
    return matches[0];
  };

  const computePreviousPending = (
    tenantId: number,
    beforeMonth: number,
    beforeYear: number
  ): { previousPending: number; prevUnpaidRents: Rent[] } => {
    const prevRents = (rentsByTenant.get(tenantId) ?? []).filter(
      (r) =>
        Number(r.rentYear) < beforeYear ||
        (Number(r.rentYear) === beforeYear &&
          Number(r.rentMonth) < beforeMonth)
    );

    const byKey = new Map<string, Rent>();
    prevRents.forEach((r) => {
      const key      = `${r.roomId}-${r.rentYear}-${r.rentMonth}`;
      const existing = byKey.get(key);
      if (!existing) {
        byKey.set(key, r);
      } else {
        const es = normalizeStatus(existing.paymentStatus);
        const ns = normalizeStatus(r.paymentStatus);
        if (
          ns === "PAID" ||
          (ns === "PARTIAL" && es === "PENDING") ||
          (ns === "PARTIAL" &&
            es === "PARTIAL" &&
            Number(r.paidAmount || 0) > Number(existing.paidAmount || 0))
        ) {
          byKey.set(key, r);
        }
      }
    });

    const prevUnpaidRents = Array.from(byKey.values()).filter(
      (r) => normalizeStatus(r.paymentStatus) !== "PAID"
    );

    // Whole rupees, same as the backend: round total and paid before subtracting.
    const previousPending = prevUnpaidRents.reduce((sum, r) => {
      const rTotal = Math.round(Number(r.totalAmount || 0));
      const rPaid  = Math.round(Number(r.paidAmount  || 0));
      return sum + Math.max(0, rTotal - rPaid);
    }, 0);

    return { previousPending, prevUnpaidRents };
  };

  /* Unused overpaid credit from EARLIER months of this tenant.
     e.g. Dec: paid 9,500 on 9,255 -> Rent.excessAmount = 245 waits for January.
     The backend consumes it (and lowers excessAmount) the moment the next bill
     is generated, so a generated bill never double-counts it: its paidAmount
     already contains the credit. This is only used to PREVIEW rows that are
     not generated yet. */
  const getAvailableCredit = (tenantId: number): number => {
    const viewIdx = year * 12 + month;
    return (rentsByTenant.get(tenantId) ?? []).reduce((sum, r) => {
      const idx = Number(r.rentYear) * 12 + Number(r.rentMonth);
      return idx < viewIdx ? sum + Math.round(Number((r as any).excessAmount ?? 0)) : sum;
    }, 0);
  };

  const previousMonthsLabel = (rs: Rent[]): string =>
    [...rs]
      .sort(
        (a, b) =>
          Number(a.rentYear) - Number(b.rentYear) ||
          Number(a.rentMonth) - Number(b.rentMonth)
      )
      .map((r) => `${MONTHS[Number(r.rentMonth) - 1]?.slice(0, 3)} ${r.rentYear}`)
      .join(", ");

  const filteredBills = useMemo(() => {
    const q = deferredSearch.toLowerCase();
    return ebBills.filter((bill) => {
      if (role !== "ADMIN" && branchId) {
        const room =
          getRoomObj(bill.roomNumber) ??
          (() => {
            const bAny = bill as any;
            if (!bAny.tenantId) return undefined;
            const tenant = tenantMap.get(Number(bAny.tenantId));
            return tenant ? getRoomById(tenant.roomId) : undefined;
          })();
        if (!room || String(room.unitId) !== String(branchId)) return false;
      }
      const bAny = bill as any;
      return `${bAny.tenantName ?? ""} ${bill.roomNumber} ${bill.flatNumber}`
        .toLowerCase()
        .includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ebBills, role, branchId, roomByNumber, roomById, tenantMap, deferredSearch]);

  const rowData = useMemo((): RentRow[] => {
    if (isFuturePeriod) return [];

    const q = deferredSearch.toLowerCase();
    const mergedInformationalTenantIds = new Set<number>();

    const ebRows: RentRow[] = filteredBills
      .map((bill): RentRow | null => {
      const b = bill as any;

      if (b.tenantId == null) return null;

      let room = resolveRoom(bill.roomNumber);
      if (!room && b.tenantId) {
        const tenant = tenantMap.get(Number(b.tenantId));
        if (tenant) room = getRoomById(tenant.roomId);
      }

      const tenant = tenantMap.get(Number(b.tenantId));
      const rentRecord = getRentStatus(
        b.tenantId,
        bill.roomNumber,
        room?.id
      );

      // Month is BEFORE the tenant's check-in month: normally no row. If an EB
      // bill exists for him anyway, keep an EB-only row (rent 0, no due).
      const preCheckIn = checkedInAfterMonth(tenant?.checkInDate, month, year);
      if (!rentRecord && preCheckIn && !(BILL_EB_BEFORE_CHECKIN && Number(b.amount ?? 0) > 0)) {
        return null;
      }

      // Whole rupees: EB (units × rate) can carry paise, the page never does.
      const liveEB = Math.round(b.amount ?? 0);

      if (tenant && isDailyTenant(tenant) && !rentRecord) {
        const { advanceRent, advanceEB } = computeDailyAdvance(tenant);
        const ebBalance = Math.round(advanceEB - liveEB);
        const additionalEBDue = ebBalance < 0 ? -ebBalance : 0;
        const displayDamage = Math.round(pendingDamageMap.get(Number(b.tenantId)) ?? 0);
        const totalPaidAtCheckIn = Math.round(tenant.totalAmount ?? advanceRent + advanceEB);

        const flatNumber =
          bill.flatNumber ||
          (() => {
            if (!room?.flatId) return "";
            const flatBill = ebBills.find(
              (eb) => eb.flatNumber && resolveRoom(eb.roomNumber)?.flatId === room!.flatId
            );
            return flatBill?.flatNumber ?? String(room.flatId);
          })();

        return {
          tenantId:      b.tenantId,
          tenantName:    b.tenantName ?? resolveTenantName(Number(b.tenantId)),
          tenantPhone:   tenantPhoneMap.get(Number(b.tenantId)) ?? "",
          roomNumber:    room?.roomNumber ?? bill.roomNumber,
          flatNumber,
          // Daily rent only (days x per-day). The advance EB is billed in TOTAL
          // as max(advance EB, actual EB) so TOTAL matches what was collected.
          rentPerBed:    Math.round(advanceRent),
          displayEB:     liveEB,
          damageAmount:  displayDamage,
          total:         Math.round(advanceRent) + Math.max(liveEB, Math.round(advanceEB)) + displayDamage + (tenantPendingMap.get(Number(b.tenantId)) ?? 0),
          paid:          totalPaidAtCheckIn,
          previousPending: 0,
          currentPending:  additionalEBDue + displayDamage + (tenantPendingMap.get(Number(b.tenantId)) ?? 0),
          pending:         additionalEBDue + displayDamage + (tenantPendingMap.get(Number(b.tenantId)) ?? 0),
          tenantPending:   tenantPendingMap.get(Number(b.tenantId)) ?? 0,
          rentRecord:      undefined,
          unitId:          room?.unitId,
          amount:          liveEB,
          paymentStatus:   undefined,
          isDaily:         true,
          advanceEB,
          ebBalance,
        };
      }

      const rentPerBed = resolveTenantRent(Number(b.tenantId), room);

      const recordTotal  = rentRecord ? Math.round(Number(rentRecord.totalAmount  || 0)) : 0;
      const recordRent   = rentRecord ? Math.round(Number(rentRecord.rentAmount   || 0)) : rentPerBed;
      const recordEB     = rentRecord ? Math.round(Number(rentRecord.ebAmount     || 0)) : liveEB;
      const recordDamage = rentRecord ? Math.round(Number((rentRecord as any).damageAmount || 0)) : 0;

      const isPaid = normalizeStatus(rentRecord?.paymentStatus) === "PAID";

      let displayEB = rentRecord ? (isPaid ? recordEB : liveEB) : liveEB;

      const infoReading = informationalByTenant.get(Number(b.tenantId));
      if (infoReading && !isPaid) {
        const resolved = resolveTenantEB(tenant, room, displayEB, infoReading, Number(b.tenantId));
        displayEB = resolved.eb;
        if (resolved.usedInfo) mergedInformationalTenantIds.add(Number(b.tenantId));
      }
      displayEB = Math.round(displayEB);

      const displayRent   = rentRecord ? recordRent   : rentPerBed;
      const due =
        preCheckIn && !rentRecord
          ? NO_DUE_RESULT
          : resolveTenantDue(Number(b.tenantId), room, rentRecord);
      const dueAmt = Math.round(due.dueAmount);
      const displayDamage = rentRecord
        ? recordDamage
        : Math.round(pendingDamageMap.get(Number(b.tenantId)) ?? 0);

      const rawTenantPending = tenantPendingMap.get(Number(b.tenantId)) ?? 0;

      // Not generated yet + this is the tenant's own check-in month (current OR
      // past period).
      const showFullCheckInPending =
        !rentRecord &&
        !!tenant &&
        !isDailyTenant(tenant) &&
        isCheckInMonth(tenant.checkInDate, month, year);

      // Advance + registration: taken from the generated record, or previewed
      // from the tenant while the rent is not generated yet.
      const previewFees = showFullCheckInPending
        ? getCheckInFees(tenant)
        : { advance: 0, regFees: 0 };
      const recordAdvance = rentRecord
        ? Math.round(Number(rentRecord.advanceAmount || 0))
        : previewFees.advance;
      const recordReg = rentRecord
        ? Math.round(Number(rentRecord.registrationFeeAmount || 0))
        : previewFees.regFees;

      // What the tenant owed at check-in = advance + registration + rent.
      // Tenant.pendingAmount is the unpaid part of it; the rest was paid.
      const previewCharges = showFullCheckInPending
        ? previewFees.advance + previewFees.regFees + rentPerBed
        : 0;

      const { extraPending, rentCredit } = rentRecord
        ? { extraPending: rawTenantPending, rentCredit: 0 }
        : showFullCheckInPending
        ? {
            extraPending: Math.max(0, rawTenantPending - previewCharges),
            rentCredit:   Math.max(0, previewCharges - rawTenantPending),
          }
        : splitCheckInPending(Number(b.tenantId), displayRent);
      const tenantPendingAmt = Math.round(extraPending);
      const checkInRentPending = rentRecord
        ? 0
        : Math.max(0, Math.round(rawTenantPending - extraPending));

      // Old Pending AMT that was collected together with this rent (combined payment).
      // Tenant.pendingAmount is already 0 by then, so without this the row would show
      // Total 8,429 even though 8,775 was paid.
      const pendingPaid = rentRecord
        ? Math.round(Number((rentRecord as any).pendingAmtPaid || 0))
        : 0;

      // Generated + PAID: the record total already includes advance + registration.
      // Otherwise rebuild it from the parts and add advance + registration.
      const displayTotal = (rentRecord
        ? (isPaid
            ? recordTotal
            : displayRent + displayEB + displayDamage + dueAmt + recordAdvance + recordReg)
        : rentPerBed + displayEB + displayDamage + dueAmt + recordAdvance + recordReg) +
        tenantPendingAmt + pendingPaid;

      // Credit from an EARLIER overpayment. A generated bill already carries it
      // inside paidAmount; a bill that is not generated yet gets a preview here.
      const creditPreview = rentRecord
        ? 0
        : Math.min(
            getAvailableCredit(Number(b.tenantId)),
            Math.max(0, displayTotal - Math.round(rentCredit))
          );

      const currentPaid   = rentRecord
        ? Math.round(Number(rentRecord.paidAmount || 0)) + pendingPaid
        : Math.round(rentCredit) + creditPreview;
      const currentStatus = normalizeStatus(rentRecord?.paymentStatus);

      const currentPending = rentRecord
        ? currentStatus === "PAID"
          ? tenantPendingAmt
          : currentStatus === "PARTIAL"
          ? displayTotal - currentPaid
          : displayTotal - pendingPaid
        : Math.max(0, displayTotal - Math.round(rentCredit) - creditPreview);

      const { previousPending, prevUnpaidRents } =
        computePreviousPending(Number(b.tenantId), month, year);

      const flatNumber =
        bill.flatNumber ||
        (() => {
          if (!room?.flatId) return "";
          const flatBill = ebBills.find(
            (eb) => eb.flatNumber && resolveRoom(eb.roomNumber)?.flatId === room!.flatId
          );
          return flatBill?.flatNumber ?? String(room.flatId);
        })();

      const ebCarryNote =
        !rentRecord && Number(b.carriedAmount ?? 0) > 0
          ? `incl. ${b.carriedLabel}: ₹${new Intl.NumberFormat("en-IN").format(Math.round(Number(b.carriedAmount)))}`
          : undefined;

      return {
        tenantId:      b.tenantId,
        tenantName:    b.tenantName ?? resolveTenantName(Number(b.tenantId)),
        tenantPhone:   tenantPhoneMap.get(Number(b.tenantId)) ?? "",
        roomNumber:    room?.roomNumber ?? bill.roomNumber,
        flatNumber,
        rentPerBed:    displayRent,
        displayEB,
        noEbReading:   !!b.noEbReading,
        ebCarryNote,
        damageAmount:  displayDamage,
        dueAmount:     dueAmt,
        dueDays:       due.dueDays,
        duePerDay:     due.perDay,
        total:         displayTotal,
        paid:          currentPaid,
        previousPending,
        previousLabel: previousMonthsLabel(prevUnpaidRents),
        currentPending,
        pending:       previousPending + currentPending,
        tenantPending: tenantPendingAmt,
        pendingPaid,
        checkInRentPending,
        advanceAmount:         recordAdvance,
        registrationFeeAmount: recordReg,
        creditApplied: Math.round(Number((rentRecord as any)?.creditApplied ?? 0)),
        creditPreview,
        excessAmount:  Math.round(Number((rentRecord as any)?.excessAmount ?? 0)),
        rentRecord,
        unitId:        room?.unitId,
        amount:        displayEB,
        paymentStatus: rentRecord?.paymentStatus,
      };
      })
      .filter((r): r is RentRow => r !== null);

    const ebTenantRoomKeys = new Set(
      filteredBills.map((b) => {
        const bAny = b as any;
        let room = resolveRoom(b.roomNumber);
        if (!room && bAny.tenantId) {
          const tenant = tenantMap.get(Number(bAny.tenantId));
          if (tenant) room = getRoomById(tenant.roomId);
        }
        return `${bAny.tenantId}-${room?.id ?? b.roomNumber}`;
      })
    );

    const currentMonthRentMap = new Map<string, Rent>();
    rents.forEach((r) => {
      if (Number(r.rentMonth) !== month || Number(r.rentYear) !== year) return;
      const key      = `${r.tenantId}-${r.roomId}`;
      const existing = currentMonthRentMap.get(key);
      if (!existing) {
        currentMonthRentMap.set(key, r);
      } else {
        const es = normalizeStatus(existing.paymentStatus);
        const ns = normalizeStatus(r.paymentStatus);
        if (
          ns === "PAID" ||
          (ns === "PARTIAL" && es === "PENDING") ||
          (ns === "PARTIAL" &&
            es === "PARTIAL" &&
            Number(r.paidAmount || 0) > Number(existing.paidAmount || 0))
        ) {
          currentMonthRentMap.set(key, r);
        }
      }
    });

    const orphanRows: RentRow[] = Array.from(currentMonthRentMap.values())
      .filter((r) => {
        const key = `${r.tenantId}-${r.roomId}`;
        if (ebTenantRoomKeys.has(key)) return false;

        if (!tenantMap.has(Number(r.tenantId))) return false;

        if (role !== "ADMIN" && branchId) {
          const room = getRoomById(r.roomId);
          if (!room || String(room.unitId) !== String(branchId)) return false;
        }
        return true;
      })
      .filter((r) => {
        const room         = getRoomById(r.roomId);
        const resolvedName = resolveTenantName(Number(r.tenantId));
        const searchStr    = `${resolvedName} ${room?.roomNumber ?? ""} ${
          (room as any)?.flatNumber ?? ""
        }`.toLowerCase();
        return searchStr.includes(q);
      })
      .map((r) => {
        const room        = getRoomById(r.roomId);
        const recordTotal  = Math.round(Number(r.totalAmount || 0));
        const recordRent   = Math.round(Number(r.rentAmount  || 0));
        const recordEB     = Math.round(Number(r.ebAmount    || 0));
        const recordDamage = Math.round(Number((r as any).damageAmount || 0));
        const currentPaid  = Math.round(Number(r.paidAmount  || 0));
        const status       = normalizeStatus(r.paymentStatus);

        const orphanTenantPending = tenantPendingMap.get(Number(r.tenantId)) ?? 0;
        const orphanPendingPaid   = Math.round(Number((r as any).pendingAmtPaid || 0));
        const currentPending =
          (status === "PAID"
            ? 0
            : status === "PARTIAL"
            ? recordTotal - currentPaid
            : recordTotal) + orphanTenantPending;

        const { previousPending, prevUnpaidRents } = computePreviousPending(
          Number(r.tenantId),
          month,
          year
        );

        return {
          tenantId:        Number(r.tenantId),
          tenantName:      resolveTenantName(Number(r.tenantId)),
          tenantPhone:     tenantPhoneMap.get(Number(r.tenantId)) ?? "",
          roomNumber:      room?.roomNumber ?? String(r.roomId),
          flatNumber:      (room as any)?.flatNumber ?? "-",
          displayEB:       recordEB,
          noEbReading:     recordEB === 0 && !monthHasReading(room, r.roomId),
          rentPerBed:      recordRent,
          damageAmount:    recordDamage,
          dueAmount:       Math.round(Number(r.dueAmount ?? 0)),
          dueDays:         Number(r.dueDays ?? 0),
          duePerDay:       Number(r.duePerDay ?? 0),
          total:           recordTotal + orphanTenantPending + orphanPendingPaid,
          paid:            currentPaid + orphanPendingPaid,
          previousPending,
          previousLabel:   previousMonthsLabel(prevUnpaidRents),
          currentPending,
          pending:         previousPending + currentPending,
          tenantPending:   tenantPendingMap.get(Number(r.tenantId)) ?? 0,
          pendingPaid:     orphanPendingPaid,
          advanceAmount:         Math.round(Number(r.advanceAmount || 0)),
          registrationFeeAmount: Math.round(Number(r.registrationFeeAmount || 0)),
          creditApplied:   Math.round(Number((r as any).creditApplied ?? 0)),
          excessAmount:    Math.round(Number((r as any).excessAmount ?? 0)),
          rentRecord:      r,
          unitId:          room?.unitId,
          amount:          recordEB,
          paymentStatus:   r.paymentStatus,
        };
      });

    const informationalRows: RentRow[] = Array.from(informationalByTenant.entries())
      .map(([tenantIdRaw, r]) => {
        const tenantId = Number(tenantIdRaw);
        if (mergedInformationalTenantIds.has(tenantId)) return null;

        const tenant   = tenantMap.get(tenantId);

        if (!tenant || !isDailyTenant(tenant)) return null;

        const room =
          (r.roomId != null ? getRoomById(r.roomId) : undefined) ??
          (tenant.roomId != null ? getRoomById(tenant.roomId) : undefined);

        if (role !== "ADMIN" && branchId && (!room || String(room.unitId) !== String(branchId))) {
          return null;
        }

        const resolvedName = resolveTenantName(tenantId);
        const searchStr = `${resolvedName} ${room?.roomNumber ?? ""} ${
          (room as any)?.flatNumber ?? ""
        }`.toLowerCase();
        if (!searchStr.includes(q)) return null;

        const prevReading = Number(r.previousReading ?? 0);
        const currReading = Number(r.currentReading ?? 0);
        const rate = Number(r.ebRate ?? 0) || 13;

        const occupants = getOccupants(room, r.roomId);

        const storedUnits  = Number(r.unitsConsumed ?? 0);
        const storedAmount = Number(r.ebAmount ?? 0);

        let grossAmount = storedAmount;
        if (!storedUnits && !storedAmount) {
          const computed = calculateInformationalShare(
            tenantId, prevReading, currReading, rate, occupants
          );
          grossAmount = computed.amount;
        }
        grossAmount = Math.round(grossAmount);

        const { advanceRent, advanceEB } = computeDailyAdvance(tenant);
        const ebBalance = Math.round(advanceEB - grossAmount);
        const additionalEBDue = ebBalance < 0 ? -ebBalance : 0;
        const displayDamage = Math.round(pendingDamageMap.get(tenantId) ?? 0);
        const totalPaidAtCheckIn = Math.round(tenant.totalAmount ?? advanceRent + advanceEB);

        const flatNumber =
          (room as any)?.flatNumber ??
          (room?.flatId ? String(room.flatId) : "");

        return {
          tenantId,
          tenantName:    resolvedName,
          tenantPhone:   tenantPhoneMap.get(tenantId) ?? "",
          roomNumber:    room?.roomNumber ?? "—",
          flatNumber,
          // Daily rent only; EB is billed as max(advance EB, actual EB) in TOTAL.
          rentPerBed:    Math.round(advanceRent),
          displayEB:     grossAmount,
          damageAmount:  displayDamage,
          total:         Math.round(advanceRent) + Math.max(grossAmount, Math.round(advanceEB)) + displayDamage + (tenantPendingMap.get(tenantId) ?? 0),
          paid:          totalPaidAtCheckIn,
          previousPending: 0,
          currentPending:  additionalEBDue + displayDamage + (tenantPendingMap.get(tenantId) ?? 0),
          pending:         additionalEBDue + displayDamage + (tenantPendingMap.get(tenantId) ?? 0),
          tenantPending:   tenantPendingMap.get(tenantId) ?? 0,
          rentRecord:      undefined,
          unitId:          room?.unitId,
          amount:          grossAmount,
          paymentStatus:   undefined,
          isDaily:         true,
          advanceEB,
          ebBalance,
          fromInformationalReading: true,
        } as RentRow;
      })
      .filter((r): r is RentRow => r !== null);

    const coveredTenantIds = new Set<number>([
      ...ebRows.map((r) => r.tenantId),
      ...orphanRows.map((r) => r.tenantId),
      ...informationalRows.map((r) => r.tenantId),
    ]);

    const damageOnlyRows: RentRow[] = Array.from(pendingDamageMap.entries())
      .filter(
        ([tenantId, amount]) =>
          amount > 0 &&
          !coveredTenantIds.has(Number(tenantId)) &&
          tenantMap.has(Number(tenantId))
      )
      .map(([tenantId]) => {
        const tenant = tenantMap.get(Number(tenantId));
        if (!tenant) return null;

        const room   = getRoomById(tenant.roomId);

        if (role !== "ADMIN" && branchId && (!room || String(room.unitId) !== String(branchId))) {
          return null;
        }

        const resolvedName = resolveTenantName(Number(tenantId));
        const searchStr = `${resolvedName} ${room?.roomNumber ?? ""} ${
          (room as any)?.flatNumber ?? ""
        }`.toLowerCase();
        if (!searchStr.includes(q)) return null;

        const damageAmount = Math.round(pendingDamageMap.get(Number(tenantId)) ?? 0);
        const rentPerBed = tenant && isDailyTenant(tenant)
          ? Math.round(tenant.totalAmount ?? (() => {
              const { advanceRent, advanceEB } = computeDailyAdvance(tenant);
              return advanceRent + advanceEB;
            })())
          : resolveTenantRent(Number(tenantId), room);

        const { extraPending, rentCredit } = splitCheckInPending(Number(tenantId), rentPerBed);
        const damageOnlyTotal   = rentPerBed + damageAmount + Math.round(extraPending);
        const damageOnlyPending = Math.max(0, damageOnlyTotal - Math.round(rentCredit));

        return {
          tenantId:      Number(tenantId),
          tenantName:    resolvedName,
          tenantPhone:   tenantPhoneMap.get(Number(tenantId)) ?? "",
          roomNumber:    room?.roomNumber ?? "—",
          flatNumber:    (room as any)?.flatNumber ?? "-",
          displayEB:     0,
          rentPerBed,
          damageAmount,
          total:         damageOnlyTotal,
          paid:          Math.round(rentCredit),
          previousPending: 0,
          currentPending:  damageOnlyPending,
          pending:         damageOnlyPending,
          tenantPending:   Math.round(extraPending),
          rentRecord:      undefined,
          unitId:          room?.unitId,
          amount:          0,
          paymentStatus:   undefined,
        } as RentRow;
      })
      .filter((r): r is RentRow => r !== null);

    /* ── SAFETY NET: EVERY ACTIVE TENANT MUST HAVE A ROW ──
       Active tenants that the backend EB bill did not return (and that have no
       rent record / damage row yet) were missing from the page and the Excel
       (98 rows vs 105 active tenants). They are added here and billed WITHOUT EB
       (EB cell shows "—") until the EB bill returns a share for them.
       Daily tenants show their advance EB and are billed
       daily rent + advance EB, so TOTAL matches what was collected at check-in.
       A tenant is skipped only when the NEXT month's rent is already generated
       (it absorbed this month), matching the ebBills DEFER rule. */
    const coveredAfterDamage = new Set<number>([
      ...coveredTenantIds,
      ...damageOnlyRows.map((r) => r.tenantId),
    ]);

    const nextMonthBilledFor = (t: Tenant): boolean =>
      (rentsByTenant.get(Number(t.id)) ?? []).some(
        (r) => Number(r.rentMonth) === nextMonth && Number(r.rentYear) === nextYear
      );

    const missingActiveRows: RentRow[] = tenants
      .filter((t) => t.status === "Active" && !coveredAfterDamage.has(Number(t.id)))
      .map((t): RentRow | null => {
        const tid = Number(t.id);
        if (t.roomId == null) return null;

        const room = getRoomById(t.roomId);
        if (!room) return null;

        if (role !== "ADMIN" && branchId && String(room.unitId) !== String(branchId)) return null;
        if (checkedInAfterMonth(t.checkInDate, month, year)) return null;

        const daily = isDailyTenant(t);
        if (!daily && nextMonthBilledFor(t)) return null;

        const searchStr = `${t.name} ${room.roomNumber} ${(room as any)?.flatNumber ?? ""}`.toLowerCase();
        if (!searchStr.includes(q)) return null;

        const flatNumber =
          (room as any)?.flatNumber ?? (room.flatId ? String(room.flatId) : "");
        const displayDamage = Math.round(pendingDamageMap.get(tid) ?? 0);
        const rawPending = tenantPendingMap.get(tid) ?? 0;

        if (daily) {
          const { advanceRent, advanceEB } = computeDailyAdvance(t);
          const paidAtCheckIn = Math.round(t.totalAmount ?? advanceRent + advanceEB);
          const dailyRent = Math.round(advanceRent);
          const dailyEB   = Math.round(advanceEB);
          return {
            tenantId:      tid,
            tenantName:    t.name,
            tenantPhone:   t.phone ?? "",
            roomNumber:    room.roomNumber,
            flatNumber,
            rentPerBed:    dailyRent,                                           // e.g. 29 x 250 = 7,250
            displayEB:     dailyEB,                                             // advance EB, e.g. 250
            noEbReading:   true,
            damageAmount:  displayDamage,
            total:         dailyRent + dailyEB + displayDamage + rawPending,    // e.g. 7,500
            paid:          paidAtCheckIn,                                       // e.g. 7,500
            previousPending: 0,
            currentPending:  displayDamage + rawPending,
            pending:         displayDamage + rawPending,
            tenantPending:   rawPending,
            rentRecord:      undefined,
            unitId:          room.unitId,
            amount:          0,
            paymentStatus:   undefined,
            isDaily:         true,
            advanceEB,
            ebBalance:       0,
          };
        }

        const rent = resolveTenantRent(tid, room);
        const due = resolveTenantDue(tid, room, undefined);
        const dueAmt = Math.round(due.dueAmount);

        const showFullCheckInPending = isCheckInMonth(t.checkInDate, month, year);
        const fees = showFullCheckInPending ? getCheckInFees(t) : { advance: 0, regFees: 0 };
        const charges = showFullCheckInPending ? fees.advance + fees.regFees + rent : 0;

        const { extraPending, rentCredit } = showFullCheckInPending
          ? {
              extraPending: Math.max(0, rawPending - charges),
              rentCredit:   Math.max(0, charges - rawPending),
            }
          : splitCheckInPending(tid, rent);
        const tenantPendingAmt = Math.round(extraPending);
        const checkInRentPending = Math.max(0, Math.round(rawPending - extraPending));

        const total = rent + fees.advance + fees.regFees + displayDamage + dueAmt + tenantPendingAmt;

        // Credit from an earlier overpayment (preview; the bill is not generated yet).
        const creditPreview = Math.min(
          getAvailableCredit(tid),
          Math.max(0, total - Math.round(rentCredit))
        );
        const currentPending = Math.max(0, total - Math.round(rentCredit) - creditPreview);
        const { previousPending, prevUnpaidRents } = computePreviousPending(tid, month, year);

        return {
          tenantId:      tid,
          tenantName:    t.name,
          tenantPhone:   t.phone ?? "",
          roomNumber:    room.roomNumber,
          flatNumber,
          rentPerBed:    rent,
          displayEB:     0,
          noEbReading:   true,
          damageAmount:  displayDamage,
          dueAmount:     dueAmt,
          dueDays:       due.dueDays,
          duePerDay:     due.perDay,
          total,
          paid:          Math.round(rentCredit) + creditPreview,
          previousPending,
          previousLabel: previousMonthsLabel(prevUnpaidRents),
          currentPending,
          pending:       previousPending + currentPending,
          tenantPending: tenantPendingAmt,
          checkInRentPending,
          advanceAmount:         fees.advance,
          registrationFeeAmount: fees.regFees,
          creditPreview,
          rentRecord:    undefined,
          unitId:        room.unitId,
          amount:        0,
          paymentStatus: undefined,
        };
      })
      .filter((r): r is RentRow => r !== null);

    let allRows = [...ebRows, ...orphanRows, ...informationalRows, ...damageOnlyRows, ...missingActiveRows];

    if (selectedBranch !== "all") {
      allRows = allRows.filter((r) => String(r.unitId) === selectedBranch);
    }

    if (selectedRoom !== "all") {
      allRows = allRows.filter((r) => {
        const room = getRoomObj(r.roomNumber) ?? getRoomById(r.rentRecord?.roomId ?? "");
        return room ? String(room.id) === selectedRoom : false;
      });
    }

    allRows = [...allRows].sort((a, b) => {
      const ra = a.roomNumber && a.roomNumber !== "—" ? a.roomNumber : null;
      const rb = b.roomNumber && b.roomNumber !== "—" ? b.roomNumber : null;
      if (ra === null && rb === null) return a.tenantName.localeCompare(b.tenantName);
      if (ra === null) return 1;
      if (rb === null) return -1;

      const byRoom = ra.localeCompare(rb, undefined, { numeric: true, sensitivity: "base" });
      if (byRoom !== 0) return byRoom;

      return a.tenantName.localeCompare(b.tenantName, undefined, { sensitivity: "base" });
    });

    return allRows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filteredBills,
    ebBills,
    rooms,
    roomById,
    roomByNumber,
    tenants,
    tenantMap,
    tenantsByRoomId,
    tenantsByFlatId,
    rentsByTenant,
    selectedBranch,
    selectedRoom,
    month,
    year,
    nextMonth,
    nextYear,
    isFuturePeriod,
    isCurrentPeriod,
    rents,
    deferredSearch,
    tenantNameMap,
    tenantRentMap,
    tenantPendingMap,
    pendingDamageMap,
    dueConfigByBranch,
    allEBReadings,
    calculateInformationalShare,
    informationalByTenant,
    resolveInformationalAmount,
  ]);

  const roomOptions = useMemo(() => {
    const scoped =
      selectedBranch === "all"
        ? rooms
        : rooms.filter((r) => String(r.unitId) === selectedBranch);
    return scoped
      .map((r) => ({ id: r.id, label: r.roomNumber }))
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
  }, [rooms, selectedBranch]);

  const branchOptions = useMemo(() => {
    const unique = new Map();
    rooms.forEach((r) => {
      if (!unique.has(r.unitId)) {
        unique.set(r.unitId, {
          id:   r.unitId,
          name: r.unitName || `Branch ${r.unitId}`,
        });
      }
    });
    return Array.from(unique.values());
  }, [rooms]);

  /* DUE column is shown only when a branch in view uses FIXED_DUE.
     (If an old generated record still carries a due amount, the column is kept
     so TOTAL always adds up.) */
  const showDueColumn = useMemo(() => {
    if (rowData.length === 0) {
      const ids =
        selectedBranch !== "all"
          ? [selectedBranch]
          : Array.from(dueConfigByBranch.keys());
      return ids.some((id) => isFixedDue(dueConfigByBranch.get(id)));
    }
    return rowData.some(
      (r) =>
        isFixedDue(dueConfigByBranch.get(String(r.unitId))) ||
        (r.dueAmount ?? 0) > 0
    );
  }, [rowData, dueConfigByBranch, selectedBranch]);

  /* ── Row status (single source of truth for the table) ── */
  const getRowStatus = (row: RentRow): { sStatus: string; statusClass: string; displayStatus: string } => {
    if (row.isDaily && !row.rentRecord) {
      const owesEB = (row.ebBalance ?? 0) < 0;
      return {
        sStatus: owesEB ? "EB_DUE" : "SETTLED",
        statusClass: owesEB ? "overdue" : "paid",
        displayStatus: owesEB ? "EB Due" : "Settled",
      };
    }

    const sStatus = row.rentRecord?.paymentStatus
      ? normalizeStatus(row.rentRecord.paymentStatus)
      : "UNGENERATED";
    let statusClass = "ungenerated";
    let displayStatus = sStatus;

    const isOverdueMock = (sStatus === "PENDING" || sStatus === "PARTIAL") && (row.pending > 0);
    if (sStatus === "PAID" && ((row.tenantPending ?? 0) > 0 || row.previousPending > 0)) { statusClass = "overdue"; displayStatus = "Previous Due"; }
    else if (sStatus === "PAID") { statusClass = "paid"; displayStatus = "Paid"; }
    else if (isOverdueMock) { statusClass = "overdue"; displayStatus = "Overdue"; }
    else if (sStatus === "PENDING" || sStatus === "PARTIAL") { statusClass = "pending"; displayStatus = sStatus === "PARTIAL" ? "Partial" : "Pending"; }
    else if (row.pending > 0) { statusClass = "ungenerated"; displayStatus = "Not Generated"; }
    else { statusClass = "not-due"; displayStatus = "Not Due"; }

    return { sStatus, statusClass, displayStatus };
  };

  /* ── EXCEL REPORT (room-wise, one row per bed) ──
     Columns: R.no | S.no | Name | Phone | Join Date | Previous Reading |
              Current Reading | Monthly Rent | EB Amount | Damage |
              Pending Amt | Previous Due | Amount | Paid Amount | Balance
     • R.no is written only on the FIRST row of each room.
     • Every room gets `totalBeds` rows; vacant beds are blank rows (Balance 0).
     • The records match the Rent table (same rows as the page). Set
       INCLUDE_ACTIVE_WITHOUT_ROW = true to also add Active tenants that have no
       row in the table (normally not needed: the page now lists every Active tenant).
     • Amount / Paid follow the table (row.total / row.paid), so they include
       advance + registration in the check-in month, and daily tenants are
       exported as daily rent + advance EB.
     • Pending Amt = the tenant's old pending that is added into TOTAL on the
       page (tenantPending + pendingPaid). The "in rent" check-in pending is NOT
       included because it is already inside Rent / Advance / Registration.
     • Previous Reading = the room's (or flat's) LATEST current reading
       (e.g. 4603); Current Reading is left EMPTY, ready for the next reading.
     • Previous Due = unpaid balance of the tenant's OLDER months (same number as
       the PREVIOUS DUE column on the page).
     • Balance = Amount + Previous Due - Paid (negative => overpaid). */
  const handleDownloadReport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportRentReportToExcel({
        month,
        year,
        isFuturePeriod,
        rowData,
        tenants,
        rooms,
        allEBReadings,
        ebBills,
        selectedBranch,
        selectedRoom,
        deferredSearch,
        branchOptions,
        roomById,
        tenantMap,
        tenantRentMap,
        tenantPendingMap,
        pendingDamageMap,
        getRoomObj,
        getRoomById,
        getOccupants,
        isDailyTenant,
        resolveTenantRent,
        computePreviousPending,
      });
    } finally {
      setExporting(false);
    }
  };

  const handleGenerate = async (bill: RentRow) => {
    if (isFuturePeriod) {
      return toast.error(`Rent can't be generated for ${MONTHS[month - 1]} ${year} — that month hasn't started yet`);
    }
    let room = getRoomObj(bill.roomNumber);
    if (!room) {
      const tenant = tenantMap.get(bill.tenantId);
      if (tenant) room = getRoomById(tenant.roomId);
    }

    if (!room) return toast.error("Room not found for this tenant");
    if (!Number(bill.tenantId)) return toast.error("No tenant is assigned to this room - rent can't be generated");

    if (
      bill.noEbReading &&
      !confirm(
        `No EB reading has been entered for ${bill.tenantName}'s room/flat this month.\n\n` +
          `Generate rent WITHOUT EB? The EB amount will not be added to this bill later.`
      )
    ) {
      return;
    }

    const tenant = tenantMap.get(bill.tenantId);
    const isDaily = tenant && isDailyTenant(tenant);
    const rentAmount = isDaily ? 0 : resolveTenantRent(bill.tenantId, room);
    const ebAmount = Math.round(isDaily ? Math.max(0, -(bill.ebBalance ?? 0)) : bill.amount);

    try {
      // Advance + registration are added by the backend in the check-in month.
      // Any overpaid credit of earlier months is applied by the backend as well.
      await generateRent({
        tenantId:   String(bill.tenantId),
        roomId:     String(room.id),
        rentMonth:  month,
        rentYear:   year,
        rentAmount,
        ebAmount,
      });
      toast.success(
        (bill.creditPreview ?? 0) > 0
          ? `Rent generated for ${bill.tenantName} (₹${new Intl.NumberFormat("en-IN").format(bill.creditPreview ?? 0)} earlier credit adjusted)`
          : `Rent generated for ${bill.tenantName}`
      );
      reload("light");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to generate rent");
    }
  };

  const handleGenerateAll = async () => {
    if (isFuturePeriod) {
      return toast.error(`Rent can't be generated for ${MONTHS[month - 1]} ${year} — that month hasn't started yet`);
    }
    if (!confirm("Generate rent for all tenants?")) return;

    // Joining-date-cycle tenants whose cycle starts AFTER today can't be billed yet
    // (the backend refuses: "This rent cycle starts on … and cannot be generated
    // yet"). Skip them here instead of sending requests that are bound to fail.
    let skippedNotStarted = 0;
    const candidateBills = ebBills.filter((bill) => {
      const bAny = bill as any;
      // A bill row with no tenant (vacant room / unassigned EB) has nothing to bill.
      if (!Number(bAny.tenantId)) return false;
      let room = getRoomObj(bill.roomNumber);
      if (!room && bAny.tenantId) {
        const tenant = tenantMap.get(Number(bAny.tenantId));
        if (tenant) room = getRoomById(tenant.roomId);
      }
      const billTenant = bAny.tenantId != null ? tenantMap.get(Number(bAny.tenantId)) : undefined;
      const preCheckIn = checkedInAfterMonth(billTenant?.checkInDate, month, year);
      if (preCheckIn && !(BILL_EB_BEFORE_CHECKIN && Number(bAny.amount ?? 0) > 0)) return false;
      if (getRentStatus(bAny.tenantId, bill.roomNumber, room?.id)) return false;
      const cyc = preCheckIn ? null : getCyclePreview(Number(bAny.tenantId), room);
      if (cyc && !cyc.billable) {
        skippedNotStarted++;
        return false;
      }
      return true;
    });

    // Tenants whose room/flat has no EB reading this month are billed WITHOUT EB.
    // Ask once for the whole batch (OK = include them, Cancel = leave them out).
    const noEbCount = candidateBills.filter((b) => (b as any).noEbReading).length;
    let billsToGenerate = candidateBills;
    if (noEbCount > 0) {
      const includeNoEb = confirm(
        `${noEbCount} tenant(s) have no EB reading for ${MONTHS[month - 1]} ${year}.\n\n` +
          `OK  = generate their rent WITHOUT EB (EB will not be added to those bills later)\n` +
          `Cancel = skip them and generate only tenants that have an EB reading`
      );
      if (!includeNoEb) {
        billsToGenerate = candidateBills.filter((b) => !(b as any).noEbReading);
      }
    }

    if (billsToGenerate.length === 0 && informationalByTenant.size === 0) {
      toast.info(
        skippedNotStarted > 0
          ? `Nothing can be generated yet - ${skippedNotStarted} tenant(s) have a rent cycle that starts later`
          : "No rents left to generate for this month"
      );
      return;
    }

    const mergedInformationalTenantIds = new Set<number>();

    try {
      const results = await Promise.allSettled(
        billsToGenerate.map(async (bill) => {
          const b = bill as any;
          if (!Number(b.tenantId)) return;
          let room = getRoomObj(bill.roomNumber);
          if (!room && b.tenantId) {
            const tenant = tenantMap.get(Number(b.tenantId));
            if (tenant) room = getRoomById(tenant.roomId);
          }
          if (!room) return;

          const tenant = tenantMap.get(Number(b.tenantId));
          if (tenant && isDailyTenant(tenant)) {
            const { advanceEB } = computeDailyAdvance(tenant);
            const ebBalance = Math.round(advanceEB - (b.amount ?? 0));
            if (ebBalance >= 0) return;
            await generateRent({
              tenantId:   String(b.tenantId),
              roomId:     String(room.id),
              rentMonth:  month,
              rentYear:   year,
              rentAmount: 0,
              ebAmount:   -ebBalance,
            });
            return;
          }

          const infoReading = informationalByTenant.get(Number(b.tenantId));
          const resolved = resolveTenantEB(tenant, room, b.amount ?? 0, infoReading, Number(b.tenantId));
          const ebAmount = Math.round(resolved.eb);
          if (resolved.usedInfo) mergedInformationalTenantIds.add(Number(b.tenantId));

          await generateRent({
            tenantId:   String(b.tenantId),
            roomId:     String(room.id),
            rentMonth:  month,
            rentYear:   year,
            rentAmount: resolveTenantRent(Number(b.tenantId), room),
            ebAmount,
          });
        })
      );
      const rejected = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
      const failed = rejected.length;
      const firstError: string | undefined =
        (rejected[0]?.reason as any)?.response?.data?.message || (rejected[0]?.reason as any)?.message;

      await Promise.all(
        Array.from(informationalByTenant.entries()).map(async ([tenantIdRaw, r]) => {
          const tenantId = Number(tenantIdRaw);
          if (mergedInformationalTenantIds.has(tenantId)) return;

          const tenant = tenantMap.get(tenantId);
          if (!tenant || !isDailyTenant(tenant)) return;
          const room =
            (r.roomId != null ? getRoomById(r.roomId) : undefined) ??
            getRoomById(tenant.roomId);
          if (!room) return;

          const alreadyHasRent = (rentsByTenant.get(tenantId) ?? []).some(
            (rr) =>
              Number(rr.rentMonth) === month &&
              Number(rr.rentYear) === year &&
              String(rr.roomId) === String(room.id)
          );
          if (alreadyHasRent) return;

          const grossAmount = Math.round(resolveInformationalAmount(tenantId, r));

          const { advanceEB } = computeDailyAdvance(tenant);
          const ebBalance = Math.round(advanceEB - grossAmount);
          if (ebBalance >= 0) return;

          await generateRent({
            tenantId:   String(tenantId),
            roomId:     String(room.id),
            rentMonth:  month,
            rentYear:   year,
            rentAmount: 0,
            ebAmount:   -ebBalance,
          });
        })
      );

      const notes: string[] = [];
      if (skippedNotStarted > 0) notes.push(`${skippedNotStarted} skipped (cycle not started yet)`);
      if (failed > 0) notes.push(`${failed} failed${firstError ? ` (${firstError})` : ""}`);
      if (notes.length > 0) {
        toast.warning(`Rents generated — ${notes.join(", ")}`);
      } else {
        toast.success("All rents generated");
      }
      reload("light");
    } catch {
      toast.error("Failed generating rents");
    }
  };

  const handlePayment = async (
    rent: Rent,
    mode: PaymentMode,
    amount: number,
    txnId: string,
    bill: RentRow
  ) => {
    try {
      const paid = Math.round(amount);   // whole rupees only
      await api.put(`/rents/${rent.id}/combined-payment`, {
        paymentMode: mode,
        amount: paid,
        transactionId: txnId,
      });

      // Anything above what the row owed is kept as credit for the next month.
      const extra = Math.max(0, paid - Math.max(0, Math.round(bill?.pending ?? 0)));
      toast.success(
        extra > 0
          ? `Payment recorded — ₹${new Intl.NumberFormat("en-IN").format(extra)} extra will be adjusted in next month's rent`
          : "Payment recorded"
      );
      await reload("light");
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Payment failed");
    }
  };

  const [currentPage, setCurrentPage] = useState(0);
  const pageSize = 10;
  const paginatedRows = rowData.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const totalPages = Math.max(1, Math.ceil(rowData.length / pageSize));

  useEffect(() => {
    setCurrentPage(0);
  }, [selectedBranch, selectedRoom, month, year, deferredSearch]);

  useEffect(() => {
    if (currentPage > totalPages - 1) setCurrentPage(totalPages - 1);
  }, [currentPage, totalPages]);

  // True while nothing can be shown yet (first load, or EB bills still arriving).
  const isLoadingData = !loaded || (ebLoading && rowData.length === 0);

  return (
    <div className="min-h-full w-full min-w-0 bg-[#fcfcfc] text-slate-900 font-sans pb-10">
      <style>{RENT_PAGE_CSS}</style>

      <div className="rt-wrap">
        <div className="rt-header">
          <div>
            <h1 className="rt-title">Rent Management</h1>
            <p className="rt-subtitle">Home <ChevronRight size={12} className="inline opacity-50" aria-hidden="true" /> Rent</p>
          </div>
        </div>

        <div className="rt-layout">
          <div>
            <div className="rt-panel">
              <div className="rt-panel-header">
                <h2 className="rt-panel-title">Rent Collection</h2>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 gap-1.5 border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-60 disabled:cursor-not-allowed"
                    onClick={handleDownloadReport}
                    disabled={exporting || isLoadingData || rowData.length === 0}
                    aria-label={`Download rent report for ${MONTHS[month - 1]} ${year} as Excel`}
                    title={
                      rowData.length === 0
                        ? "No records to export"
                        : `Download room-wise report as Excel`
                    }
                  >
                    <Download size={14} aria-hidden="true" />
                    {exporting ? "Preparing…" : "Download Report"}
                  </Button>
                  {hasAccess && (
                    <Button size="sm" className="h-8 bg-[#5200FF] hover:bg-[#4200cc] text-white" onClick={handleGenerateAll}>
                       ALL Generation
                    </Button>
                  )}
                </div>
              </div>

              {(loadingRef.current || ebLoading) && rowData.length > 0 && (
                <div className="rt-refresh-bar" role="progressbar" aria-label="Refreshing rent data" />
              )}

              <RentFilterBar
                selectedBranch={selectedBranch}
                onBranchChange={(v) => { setSelectedBranch(v); setSelectedRoom("all"); }}
                branchDisabled={!hasAccess || (role !== "ADMIN" && role !== "SUPER_ADMIN")}
                branchOptions={branchOptions}
                selectedRoom={selectedRoom}
                onRoomChange={setSelectedRoom}
                roomOptions={roomOptions}
                month={month}
                onMonthChange={setMonth}
                year={year}
                onYearChange={setYear}
                currentYear={currentYear}
                currentMonth={currentMonth}
                yearOptions={yearOptions}
                search={search}
                onSearchChange={setSearch}
                onResetFilters={() => {
                  setSelectedBranch(role !== "ADMIN" && branchId ? String(branchId) : "all");
                  setSelectedRoom("all");
                  setSearch("");
                  setMonth(new Date().getMonth() + 1);
                  setYear(new Date().getFullYear());
                }}
              />

              <RentTable
                month={month}
                year={year}
                showDueColumn={showDueColumn}
                isLoadingData={isLoadingData}
                paginatedRows={paginatedRows}
                getRowStatus={getRowStatus}
                getRoomObj={getRoomObj}
                getRoomById={getRoomById}
                getCyclePreview={getCyclePreview}
                resolveTenantRentBreakdown={resolveTenantRentBreakdown}
                onGenerate={handleGenerate}
                onPayment={handlePayment}
              />

              <RentPagination
                currentPage={currentPage}
                pageSize={pageSize}
                totalItems={rowData.length}
                totalPages={totalPages}
                visibleCount={paginatedRows.length}
                onPageChange={setCurrentPage}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RentPage;