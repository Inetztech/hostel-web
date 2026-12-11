import { toast } from "sonner";
import { EBReading, MONTHS, Room, Tenant } from "@/lib/types";
import {
  checkedInAfterMonth,
  EBBillRow,
  isCheckInMonth,
  isInformationalReading,
  RentRow,
} from "@/components/rent/rentTypes";

export interface ExportRentReportParams {
  month: number;
  year: number;
  isFuturePeriod: boolean;
  rowData: RentRow[];
  tenants: Tenant[];
  rooms: Room[];
  allEBReadings: EBReading[];
  ebBills: EBBillRow[];
  selectedBranch: string;
  selectedRoom: string;
  deferredSearch: string;
  branchOptions: { id: number | string; name: string }[];
  roomById: Map<string, Room>;
  tenantMap: Map<number, Tenant>;
  tenantRentMap: Map<number, number>;
  tenantPendingMap: Map<number, number>;
  pendingDamageMap: Map<number, number>;
  getRoomObj: (roomNumber: string) => Room | undefined;
  getRoomById: (roomId: string | number) => Room | undefined;
  getOccupants: (room: Room | undefined, rawRoomId: unknown) => Tenant[];
  isDailyTenant: (tenant?: Tenant) => boolean;
  resolveTenantRent: (tenantId: number, room?: Room) => number;
  computePreviousPending: (
    tenantId: number,
    month: number,
    year: number
  ) => { previousPending: number };
}

/** Generate and download the room-wise Excel Rent Report (.xlsx) for the active filters. */
export async function exportRentReportToExcel(params: ExportRentReportParams): Promise<void> {
  const {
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
  } = params;

  if (isFuturePeriod) {
    toast.error(`No report for ${MONTHS[month - 1]} ${year} — that month hasn't started yet`);
    return;
  }
  if (rowData.length === 0 && tenants.length === 0) {
    toast.error("No rent records to export for the selected filters");
    return;
  }

  try {
    const XLSX = await import("xlsx");
    const INCLUDE_ACTIVE_WITHOUT_ROW = false;
    const num = (v: number | undefined | null) => Math.round(Number(v ?? 0));

    const fmtJoin = (iso?: string | null): string => {
      if (!iso) return "";
      const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
      if (!y || !m || !d) return "";
      return `${String(d).padStart(2, "0")} ${MONTHS[m - 1].slice(0, 3)} ${y}`;
    };

    const meterReadings = allEBReadings.filter((x) => !isInformationalReading(x));
    const periodIdx = (x: { year?: number; month?: number }) =>
      Number(x.year) * 12 + Number(x.month);
    const targetIdx = year * 12 + month;
    const meterCache = new Map<number, { prev: number | ""; curr: number | "" }>();

    const meterFor = (room: Room): number | "" => {
      const hit = meterCache.get(Number(room.id));
      if (hit !== undefined) return hit.prev;

      const list = meterReadings
        .filter((x) =>
          room.flatId != null
            ? Number(x.flatId) === Number(room.flatId)
            : Number(x.roomId) === Number(room.id)
        )
        .filter((x) => periodIdx(x) <= targetIdx)
        .sort(
          (a, b) => periodIdx(b) - periodIdx(a) || Number(b.id ?? 0) - Number(a.id ?? 0)
        );

      let prev: number | "" = list.length > 0 ? Number(list[0].currentReading ?? 0) : "";

      if (prev === "") {
        const any = meterReadings
          .filter((x) =>
            room.flatId != null
              ? Number(x.flatId) === Number(room.flatId)
              : Number(x.roomId) === Number(room.id)
          )
          .sort(
            (a, b) => periodIdx(b) - periodIdx(a) || Number(b.id ?? 0) - Number(a.id ?? 0)
          );
        if (any.length > 0) prev = Number(any[0].currentReading ?? 0);
      }

      if (prev === "") {
        const occ = getOccupants(room, room.id);
        const vals: number[] = [];
        occ.forEach((t) => {
          const j = Number(t.joinReading);
          const c = Number(t.checkoutReading);
          if (t.joinReading != null && Number.isFinite(j)) vals.push(j);
          if (t.checkoutReading != null && Number.isFinite(c)) vals.push(c);
        });
        if (vals.length > 0) prev = Math.max(...vals);
      }

      meterCache.set(Number(room.id), { prev, curr: "" });
      return prev;
    };

    const billByTenant = new Map<number, EBBillRow>();
    ebBills.forEach((b) => {
      if (b.tenantId != null) billByTenant.set(Number(b.tenantId), b);
    });

    const scopedRooms = rooms
      .filter((r) => selectedBranch === "all" || String(r.unitId) === selectedBranch)
      .filter((r) => selectedRoom === "all" || String(r.id) === selectedRoom)
      .sort(
        (a, b) =>
          String(a.unitName ?? a.unitId).localeCompare(String(b.unitName ?? b.unitId), undefined, {
            numeric: true,
          }) ||
          String(a.roomNumber).localeCompare(String(b.roomNumber), undefined, {
            numeric: true,
            sensitivity: "base",
          })
      );

    type Entry = {
      tenantId: number;
      name: string;
      phone: string;
      joinISO?: string | null;
      monthlyRent: number;
      eb: number;
      damage: number;
      pendingAmt: number;
      previousDue: number;
      amount: number;
      paid: number;
    };

    const monthlyRentOf = (tenantId: number, room?: Room, daily = false): number => {
      const own = tenantRentMap.get(Number(tenantId));
      if (own != null) return own;
      return daily ? 0 : Number(room?.rentPerBed ?? 0);
    };

    const roomByUnitAndNumber = new Map<string, Room>();
    rooms.forEach((r) => roomByUnitAndNumber.set(`${r.unitId}|${r.roomNumber}`, r));
    const roomOfRow = (row: RentRow): Room | undefined =>
      roomByUnitAndNumber.get(`${row.unitId}|${row.roomNumber}`) ||
      getRoomObj(row.roomNumber) ||
      getRoomById(row.rentRecord?.roomId ?? 0);

    const entryFromRow = (row: RentRow, room?: Room): Entry => {
      const tenant = tenantMap.get(Number(row.tenantId));
      return {
        tenantId: Number(row.tenantId),
        name: row.tenantName,
        phone: row.tenantPhone || tenant?.phone || "",
        joinISO: tenant?.checkInDate,
        monthlyRent: monthlyRentOf(row.tenantId, room, row.isDaily),
        eb: num(row.displayEB),
        damage: num(row.damageAmount),
        pendingAmt: num(row.tenantPending) + num(row.pendingPaid),
        previousDue: num(row.previousPending),
        amount: num(row.total),
        paid: num(row.total) + num(row.previousPending) - num(row.pending),
      };
    };

    const entriesByRoomId = new Map<number, Entry[]>();
    const noRoomEntries: Entry[] = [];
    const exportedTenantIds = new Set<number>();

    rowData.forEach((row) => {
      const room = roomOfRow(row);
      const entry = entryFromRow(row, room);
      exportedTenantIds.add(entry.tenantId);
      if (!room) {
        noRoomEntries.push(entry);
        return;
      }
      const arr = entriesByRoomId.get(Number(room.id));
      if (arr) arr.push(entry);
      else entriesByRoomId.set(Number(room.id), [entry]);
    });

    const q = deferredSearch.trim().toLowerCase();
    tenants.forEach((t) => {
      if (!INCLUDE_ACTIVE_WITHOUT_ROW) return;
      if (t.status !== "Active") return;
      const tid = Number(t.id);
      if (exportedTenantIds.has(tid)) return;
      if (t.roomId == null) return;
      const room = roomById.get(String(t.roomId));
      if (!room) return;
      if (
        q &&
        !`${t.name} ${room.roomNumber} ${(room as { flatNumber?: string }).flatNumber ?? ""}`
          .toLowerCase()
          .includes(q)
      ) {
        return;
      }

      const daily = isDailyTenant(t);
      const joinsLater = checkedInAfterMonth(t.checkInDate, month, year);
      const damage = num(pendingDamageMap.get(tid));
      const pending = num(tenantPendingMap.get(tid));
      const rentDue = joinsLater || daily ? 0 : resolveTenantRent(tid, room);

      const entry: Entry = {
        tenantId: tid,
        name: t.name,
        phone: t.phone ?? "",
        joinISO: t.checkInDate,
        monthlyRent: monthlyRentOf(tid, room, daily),
        eb: 0,
        damage: joinsLater ? 0 : damage,
        pendingAmt: joinsLater ? 0 : pending,
        previousDue: joinsLater ? 0 : num(computePreviousPending(tid, month, year).previousPending),
        amount: joinsLater ? 0 : rentDue + damage + pending,
        paid: 0,
      };
      exportedTenantIds.add(tid);
      const arr = entriesByRoomId.get(Number(room.id));
      if (arr) arr.push(entry);
      else entriesByRoomId.set(Number(room.id), [entry]);
    });

    const searching = q.length > 0;
    const header = [
      "R.no",
      "S.no",
      "Name",
      "Phone",
      "Join Date",
      "Previous Reading",
      "Current Reading",
      "Monthly Rent",
      "EB Amount",
      "Damage",
      "Pending Amt",
      "Previous Due",
      "Amount",
      "Paid Amount",
      "Balance",
    ];

    const body: (string | number)[][] = [];
    let sn = 0;
    let sumRent = 0;
    let sumEB = 0;
    let sumDamage = 0;
    let sumPendingAmt = 0;
    let sumPrevDue = 0;
    let sumAmount = 0;
    let sumPaid = 0;
    let sumBalance = 0;
    let tenantCount = 0;

    const pushTenantRow = (label: string, e: Entry, room?: Room) => {
      sn++;
      tenantCount++;

      let prev: number | "" = room ? meterFor(room) : "";
      const tn = tenantMap.get(e.tenantId);
      if (
        tn &&
        !isDailyTenant(tn) &&
        isCheckInMonth(tn.checkInDate, month, year) &&
        tn.joinReading != null &&
        Number.isFinite(Number(tn.joinReading))
      ) {
        prev = Number(tn.joinReading);
      }

      if (prev === "") {
        const bill = billByTenant.get(e.tenantId) as (EBBillRow & { noEbReading?: boolean }) | undefined;
        if (bill && !bill.noEbReading) prev = Number(bill.currentReading ?? 0);
      }

      const balance = e.amount + e.previousDue - e.paid;
      sumRent += e.monthlyRent;
      sumEB += e.eb;
      sumDamage += e.damage;
      sumPendingAmt += e.pendingAmt;
      sumPrevDue += e.previousDue;
      sumAmount += e.amount;
      sumPaid += e.paid;
      sumBalance += balance;

      body.push([
        label,
        sn,
        e.name,
        e.phone,
        fmtJoin(e.joinISO),
        prev,
        "",
        num(e.monthlyRent),
        e.eb,
        e.damage,
        e.pendingAmt,
        e.previousDue,
        e.amount,
        e.paid,
        balance,
      ]);
    };

    const pushEmptyBed = (label: string, room?: Room) => {
      sn++;
      const prev: number | "" = room ? meterFor(room) : "";
      body.push([label, sn, "", "", "", prev, "", "", "", "", "", "", "", "", 0]);
    };

    scopedRooms.forEach((room) => {
      const entries = entriesByRoomId.get(Number(room.id)) ?? [];
      if (searching && entries.length === 0) return;
      const bedCount = Math.max(Number(room.totalBeds ?? 0), entries.length, 1);

      for (let i = 0; i < bedCount; i++) {
        const label = i === 0 ? String(room.roomNumber) : "";
        const e = entries[i];
        if (e) pushTenantRow(label, e, room);
        else if (!searching) pushEmptyBed(label, room);
      }
    });

    noRoomEntries.forEach((e) => pushTenantRow("", e));

    if (body.length === 0) {
      toast.error("No rent records to export for the selected filters");
      return;
    }

    const totalsRow = [
      "",
      "",
      "TOTAL",
      "",
      "",
      "",
      "",
      sumRent,
      sumEB,
      sumDamage,
      sumPendingAmt,
      sumPrevDue,
      sumAmount,
      sumPaid,
      sumBalance,
    ];

    const branchLabel =
      selectedBranch !== "all"
        ? branchOptions.find((b) => String(b.id) === selectedBranch)?.name ?? ""
        : "All Branches";
    const title = `Rent Report - ${MONTHS[month - 1]} ${year}${branchLabel ? ` - ${branchLabel}` : ""}`;

    const aoa: (string | number)[][] = [
      [title],
      [
        `Generated on ${new Date().toLocaleString("en-IN")}  |  ${tenantCount} tenant(s)  |  ${sn} bed(s)  |  Balance = Amount + Previous Due - Paid (negative = overpaid)`,
      ],
      [],
      header,
      ...body,
      totalsRow,
    ];

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!cols"] = [
      { wch: 8 },
      { wch: 7 },
      { wch: 24 },
      { wch: 14 },
      { wch: 14 },
      { wch: 17 },
      { wch: 16 },
      { wch: 13 },
      { wch: 12 },
      { wch: 11 },
      { wch: 13 },
      { wch: 14 },
      { wch: 12 },
      { wch: 13 },
      { wch: 12 },
    ];
    ws["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: header.length - 1 } },
    ];
    (ws as Record<string, unknown>)["!freeze"] = { xSplit: 0, ySplit: 4 };
    (ws as Record<string, unknown>)["!views"] = [{ state: "frozen", ySplit: 4 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `${MONTHS[month - 1].slice(0, 3)} ${year}`);
    XLSX.writeFile(wb, `Rent_Report_${MONTHS[month - 1]}_${year}.xlsx`);

    toast.success(`Report downloaded (${tenantCount} tenants, ${sn} beds)`);
  } catch (e: unknown) {
    const err = e as { message?: string };
    const missingLib = /xlsx|Failed to fetch dynamically imported module|Cannot find module/i.test(
      String(err?.message ?? e)
    );
    toast.error(
      missingLib ? "Excel library missing — run: npm install xlsx" : "Failed to generate report"
    );
  }
}
