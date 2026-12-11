import { MONTHS, PaymentMode, Rent, Room } from "@/lib/types";
import type { RentBreakdown } from "@/lib/RentCalculation";
import type { CycleRentPreview } from "@/lib/rentPreview";
import type { RentRow } from "@/components/rent/rentTypes";
import RentActionCell from "@/components/rent/RentActionCell";

interface RentTableProps {
  month: number;
  year: number;
  showDueColumn: boolean;
  isLoadingData: boolean;
  paginatedRows: RentRow[];
  getRowStatus: (row: RentRow) => {
    sStatus: string;
    statusClass: string;
    displayStatus: string;
  };
  getRoomObj: (roomNumber: string) => Room | undefined;
  getRoomById: (roomId: string | number) => Room | undefined;
  getCyclePreview: (tenantId: number, room?: Room) => CycleRentPreview | null;
  resolveTenantRentBreakdown: (tenantId: number, room?: Room) => RentBreakdown;
  onGenerate: (bill: RentRow) => void;
  onPayment: (
    rent: Rent,
    mode: PaymentMode,
    amount: number,
    txnId: string,
    bill: RentRow
  ) => void;
}

const fmtInt = (val: number) => new Intl.NumberFormat("en-IN").format(Math.round(val));

/** "05 Nov 2026" */
const fmtCycleDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

/** Scrollable Rent Collection data table displaying per-tenant billing breakdown and actions. */
export default function RentTable({
  month,
  year,
  showDueColumn,
  isLoadingData,
  paginatedRows,
  getRowStatus,
  getRoomObj,
  getRoomById,
  getCyclePreview,
  resolveTenantRentBreakdown,
  onGenerate,
  onPayment,
}: RentTableProps) {
  const colCount = showDueColumn ? 12 : 11;

  return (
    <div
      className="rt-table-scroll overflow-x-auto"
      role="region"
      aria-label="Scrollable rent collection table"
      aria-busy={isLoadingData}
      tabIndex={0}
    >
      <table className="rt-table">
        <caption className="sr-only">
          Rent collection for {MONTHS[month - 1]} {year}
        </caption>
        <colgroup>
          <col style={{ width: showDueColumn ? "12%" : "13%" }} />
          {/* ROOM: wider so names like "Room Transfer 1" fit on two lines */}
          <col style={{ width: showDueColumn ? "9%" : "10%" }} />
          <col style={{ width: showDueColumn ? "8%" : "9%" }} />
          <col style={{ width: showDueColumn ? "6%" : "7%" }} />
          <col style={{ width: showDueColumn ? "6%" : "7%" }} />
          {showDueColumn && <col style={{ width: "6%" }} />}
          <col style={{ width: showDueColumn ? "6%" : "7%" }} />
          <col style={{ width: showDueColumn ? "6%" : "7%" }} />
          <col style={{ width: showDueColumn ? "6%" : "7%" }} />
          <col style={{ width: showDueColumn ? "8%" : "9%" }} />
          <col style={{ width: showDueColumn ? "9%" : "10%" }} />
          <col style={{ width: showDueColumn ? "18%" : "14%" }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">TENANT</th>
            <th scope="col">ROOM</th>
            <th scope="col">RENT (₹)</th>
            <th scope="col">EB (₹)</th>
            <th scope="col">DAMAGE (₹)</th>
            {showDueColumn && <th scope="col">DUE (₹)</th>}
            <th scope="col">PENDING AMT (₹)</th>
            <th scope="col">PREVIOUS DUE (₹)</th>
            <th scope="col">TOTAL (₹)</th>
            <th scope="col">STATUS</th>
            <th scope="col">PENDING (₹)</th>
            <th scope="col">ACTIONS</th>
          </tr>
        </thead>
        <tbody>
          {paginatedRows.length === 0 ? (
            isLoadingData ? (
              <tr>
                <td colSpan={colCount} className="rt-loading-cell" role="status">
                  <span className="rt-spinner" aria-hidden="true" />
                  Loading rent data for {MONTHS[month - 1]} {year}…
                </td>
              </tr>
            ) : (
              <tr>
                <td colSpan={colCount} className="text-center py-12 rt-empty">
                  No rent records found for {MONTHS[month - 1]} {year}.
                </td>
              </tr>
            )
          ) : (
            paginatedRows.map((row, i) => {
              const { statusClass, displayStatus } = getRowStatus(row);
              const initials = row.tenantName.substring(0, 2).toUpperCase();
              const colors = [
                "bg-indigo-100 text-indigo-700",
                "bg-emerald-100 text-emerald-700",
                "bg-rose-100 text-rose-700",
                "bg-amber-100 text-amber-800",
              ];
              const avatarClass = colors[i % colors.length];
              const roomObj = getRoomObj(row.roomNumber) || getRoomById(row.rentRecord?.roomId ?? 0);
              const isAc = roomObj?.hostelType === "AC";

              // Overpayment credit (see RentServiceImpl.settleOverpayment)
              const creditUsed = Math.round(
                Number(row.creditApplied ?? 0) || Number(row.creditPreview ?? 0)
              );
              const creditLeft = Math.round(Number(row.excessAmount ?? 0));

              return (
                <tr key={`${row.tenantId}-${row.roomNumber}`}>
                  <td>
                    <div className="flex items-center">
                      <div className={`rt-avatar ${avatarClass}`} aria-hidden="true">
                        {initials}
                      </div>
                      <div>
                        <div className="rt-tenant-name">{row.tenantName}</div>
                        <div className="rt-tenant-phone">{row.tenantPhone}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div
                      className="rt-room whitespace-normal break-words leading-snug"
                      title={row.roomNumber}
                    >
                      {row.roomNumber}
                    </div>
                    <div
                      className={`rt-room-type ${
                        isAc ? "bg-green-100 text-green-800" : "bg-indigo-100 text-indigo-700"
                      }`}
                    >
                      {isAc ? "AC" : "Non-AC"}
                    </div>
                  </td>

                  <td>
                    <span className="rt-value">{fmtInt(row.rentPerBed)}</span>
                    {!row.isDaily &&
                      (() => {
                        const cyc = getCyclePreview(row.tenantId, roomObj);
                        if (cyc) {
                          if (!cyc.start || !cyc.end) return null;
                          return (
                            <div
                              className="text-[10px] text-indigo-700 mt-0.5"
                              title={`Joining-date cycle · ${cyc.days} days · full monthly rent`}
                            >
                              {fmtCycleDate(cyc.start)} → {fmtCycleDate(cyc.end)}
                            </div>
                          );
                        }
                        const breakdown = resolveTenantRentBreakdown(row.tenantId, roomObj);
                        if (!breakdown.proRated) return null;
                        return (
                          <div
                            className="text-[10px] text-indigo-700 mt-0.5"
                            title={`Check-in ${breakdown.checkInDate ?? ""} · Daily rent ₹${breakdown.dailyRent.toFixed(2)}`}
                          >
                            Pro-rated: {breakdown.occupiedDays}/{breakdown.daysInMonth} days
                          </div>
                        );
                      })()}
                  </td>

                  <td>
                    {row.noEbReading && Math.round(row.displayEB) === 0 ? (
                      <span
                        className="rt-value text-slate-400"
                        title="No EB reading entered for this month"
                      >
                        —
                      </span>
                    ) : (
                      <span className="rt-value">{fmtInt(row.displayEB)}</span>
                    )}
                    {row.ebCarryNote && (
                      <div className="text-[10px] text-indigo-700 mt-0.5">{row.ebCarryNote}</div>
                    )}
                    {row.isDaily && row.ebBalance !== undefined && row.ebBalance !== 0 && (
                      <div className="mt-1">
                        {row.ebBalance > 0 ? (
                          <span className="rt-eb-badge refund">
                            Refund ₹{fmtInt(row.ebBalance)}
                          </span>
                        ) : (
                          <span className="rt-eb-badge due">Due ₹{fmtInt(-row.ebBalance)}</span>
                        )}
                      </div>
                    )}
                  </td>

                  <td>
                    <span className={`rt-value ${row.damageAmount <= 0 ? "muted" : ""}`}>
                      {row.damageAmount > 0 ? fmtInt(row.damageAmount) : "—"}
                    </span>
                  </td>

                  {showDueColumn && (
                    <td>
                      {(row.dueAmount ?? 0) > 0 ? (
                        <>
                          <span className="rt-value text-rose-700">
                            {fmtInt(row.dueAmount ?? 0)}
                          </span>
                          <div className="text-[10px] text-rose-700 mt-0.5 whitespace-nowrap">
                            {row.dueDays} day{row.dueDays === 1 ? "" : "s"} × ₹
                            {fmtInt(row.duePerDay ?? 0)}
                          </div>
                        </>
                      ) : (
                        <span className="rt-value muted">—</span>
                      )}
                    </td>
                  )}

                  <td>
                    {(row.tenantPending ?? 0) > 0 ? (
                      <>
                        <span
                          className="rt-value text-rose-700"
                          title="Tenant's pending amount (from check-in). Included in TOTAL."
                        >
                          {fmtInt(row.tenantPending ?? 0)}
                        </span>
                        {(row.pendingPaid ?? 0) > 0 && (
                          <div className="text-[10px] text-emerald-700 mt-0.5">
                            {fmtInt(row.pendingPaid ?? 0)} paid
                          </div>
                        )}
                      </>
                    ) : (row.pendingPaid ?? 0) > 0 ? (
                      <>
                        <span
                          className="rt-value text-emerald-700"
                          title="Tenant's pending amount, collected together with this month's rent. Included in TOTAL and PAID."
                        >
                          {fmtInt(row.pendingPaid ?? 0)}
                        </span>
                        <div className="text-[10px] text-emerald-700 mt-0.5">paid</div>
                      </>
                    ) : (row.checkInRentPending ?? 0) > 0 ? (
                      <>
                        <span
                          className="rt-value text-rose-700"
                          title="Tenant's pending from check-in. Already counted in this month's charges (advance + registration + rent), so it is not added to TOTAL again."
                        >
                          {fmtInt(row.checkInRentPending ?? 0)}
                        </span>
                        <div className="text-[10px] text-rose-700 mt-0.5">in rent</div>
                      </>
                    ) : (
                      <span className="rt-value muted">—</span>
                    )}
                  </td>

                  <td>
                    {row.previousPending > 0 ? (
                      <>
                        <span className="rt-value text-rose-700">
                          {fmtInt(row.previousPending)}
                        </span>
                        {row.previousLabel && (
                          <div className="text-[10px] text-rose-700 mt-0.5">
                            {row.previousLabel}
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="rt-value muted">—</span>
                    )}
                  </td>

                  <td>
                    <span className="rt-value">{fmtInt(row.total)}</span>
                  </td>
                  <td>
                    <div className={`rt-status ${statusClass}`}>{displayStatus}</div>
                  </td>

                  {/* PENDING: notes wrap inside the column (no whitespace-nowrap),
                      so they can never run into the ACTIONS column. */}
                  <td className="align-top">
                    <div className="rt-value">{fmtInt(Math.max(0, row.pending))}</div>
                    {creditUsed > 0 && (
                      <div
                        className="text-[10px] leading-tight text-emerald-700 mt-0.5 whitespace-normal break-words"
                        title="Extra amount paid in an earlier month, adjusted against this bill"
                      >
                        ₹{fmtInt(creditUsed)} credit adjusted
                      </div>
                    )}
                    {creditLeft > 0 && (
                      <div
                        className="text-[10px] leading-tight text-indigo-700 mt-0.5 whitespace-normal break-words"
                        title="Extra amount paid on this bill. It will be adjusted in the next month's rent"
                      >
                        ₹{fmtInt(creditLeft)} extra → next month
                      </div>
                    )}
                  </td>
                  <td className="rt-actions-cell">
                    <RentActionCell
                      bill={row}
                      rentRecord={row.rentRecord}
                      onGenerate={onGenerate}
                      onPayment={onPayment}
                    />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}