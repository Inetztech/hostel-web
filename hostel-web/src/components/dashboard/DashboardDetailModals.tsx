import { useEffect, useId, useState } from "react";
import api from "@/lib/api";
import { getTenantPaymentHistory } from "@/lib/store";
import { Calendar, CheckCircle2, CreditCard, Search, X } from "lucide-react";
import {
  DetailMode,
  MONTH_NAMES,
  RentRecord,
  TH_CLASS,
  TenantDetail,
  TenantDetailMode,
  adminModeLabels,
  fetchTenantDetailsFromRents,
  isInCurrentMonth,
  isPrevPendingTxn,
  tenantModeLabels,
  useEscapeKey,
} from "./dashboardHelpers";
import { PaymentBadge, SortHeader, StatusBadge } from "./DashboardWidgets";

interface AdminDetailModalProps {
  mode: DetailMode;
  branchId?: number | null;
  onClose: () => void;
}

export const AdminDetailModal = ({ mode, branchId, onClose }: AdminDetailModalProps) => {
  const [rows, setRows] = useState<TenantDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortAsc, setSortAsc] = useState(false);
  const titleId = useId();

  useEscapeKey(onClose);

  useEffect(() => {
    if (!mode) return;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const data = await fetchTenantDetailsFromRents(mode!, branchId);
        setRows(data);
      } catch {
        setError("Failed to load data. Please try again.");
        setRows([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [mode, branchId]);

  const isCollected = mode === "currentCollected" || mode === "overallCollected";
  const filtered = rows
    .filter(
      (r) =>
        r.tenantName.toLowerCase().includes(search.toLowerCase()) ||
        r.roomNumber.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const av = isCollected ? a.collectedAmount : a.pendingAmount;
      const bv = isCollected ? b.collectedAmount : b.pendingAmount;
      return sortAsc ? av - bv : bv - av;
    });

  const total = filtered.reduce(
    (s, r) => s + (isCollected ? r.collectedAmount : r.pendingAmount),
    0
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-background rounded-xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden border"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 id={titleId} className="text-base font-semibold">{mode ? adminModeLabels[mode] : ""}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Tenant-wise breakdown</p>
          </div>
          <button
            onClick={onClose}
            type="button"
            aria-label="Close dialog"
            style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer" }}
            className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <X className="h-4 w-4 text-gray-600" aria-hidden="true" />
          </button>
        </div>
        <div className="px-6 py-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by name or room…"
              value={search}
              aria-label="Search by tenant name or room"
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-muted/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>
        <div className="overflow-y-auto flex-1">
          {loading ? (
            <div role="status" className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading…</div>
          ) : error ? (
            <div role="alert" className="flex items-center justify-center py-16 text-sm text-destructive">{error}</div>
          ) : filtered.length === 0 ? (
            <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">No records found</div>
          ) : (
            <table className="w-full text-sm">
              <caption className="sr-only">{mode ? adminModeLabels[mode] : ""} by tenant</caption>
              <thead className="sticky top-0 bg-muted/60 border-b">
                <tr>
                  <th scope="col" className={`text-left px-6 py-3 ${TH_CLASS}`}>ID</th>
                  <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>Tenant</th>
                  <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>Room</th>
                  {isCollected ? (
                    <>
                      <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>Pending</th>
                      <SortHeader label="Collected" asc={sortAsc} onToggle={() => setSortAsc((p) => !p)} className="text-right px-6 py-3" />
                    </>
                  ) : (
                    <>
                      <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>Collected</th>
                      <SortHeader label="Pending" asc={sortAsc} onToggle={() => setSortAsc((p) => !p)} className="text-right px-6 py-3" />
                    </>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((row, i) => (
                  <tr key={row.tenantId} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-3 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{row.tenantName}</div>
                      {row.branchName && <div className="text-xs text-muted-foreground">{row.branchName}</div>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{row.roomNumber}</td>
                    {isCollected ? (
                      <>
                        <td className="px-4 py-3 text-rose-600 font-medium">₹{Math.round(row.pendingAmount).toLocaleString()}</td>
                        <td className="px-6 py-3 text-right text-emerald-700 font-semibold">₹{Math.round(row.collectedAmount).toLocaleString()}</td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3 text-emerald-700 font-medium">₹{Math.round(row.collectedAmount).toLocaleString()}</td>
                        <td className="px-6 py-3 text-right text-rose-600 font-semibold">₹{Math.round(row.pendingAmount).toLocaleString()}</td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && filtered.length > 0 && (
          <div className="px-6 py-3 border-t bg-muted/30 flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              {filtered.length} tenant{filtered.length !== 1 ? "s" : ""}
            </span>
            <span className={`text-sm font-bold ${isCollected ? "text-emerald-700" : "text-rose-600"}`}>
              Total: ₹{Math.round(total).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

interface TenantDetailModalProps {
  mode: TenantDetailMode;
  tenantId: number;
  extraPending?: number;
  onClose: () => void;
}

export const TenantDetailModal = ({
  mode,
  tenantId,
  extraPending = 0,
  onClose,
}: TenantDetailModalProps) => {
  const [rows, setRows] = useState<RentRecord[]>([]);
  const [prevPaid, setPrevPaid] = useState<{ id: number; amount: number; when: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortAsc, setSortAsc] = useState(false);
  const titleId = useId();

  useEscapeKey(onClose);

  useEffect(() => {
    setLoading(true);
    setError(null);
    (async () => {
      try {
        const res = await api.get(`/rents/tenant/${tenantId}`);
        const data: RentRecord[] = res.data?.data ?? res.data?.content ?? res.data ?? [];

        const now = new Date();
        const currentMonth = now.getMonth() + 1;
        const currentYear = now.getFullYear();

        const filtered = data.filter((r) => {
          const isCurrent = mode === "thisMonthPaid" || mode === "thisMonthPending";
          const isPaid = mode === "thisMonthPaid" || mode === "overallPaid";
          if (isCurrent) {
            if (r.rentMonth !== currentMonth || r.rentYear !== currentYear) return false;
          }
          if (isPaid) {
            return r.paymentStatus === "PAID" || r.paymentStatus === "PARTIAL";
          }
          return r.paymentStatus === "PENDING" || r.paymentStatus === "PARTIAL";
        });

        setRows(filtered);

        if (mode === "thisMonthPaid" || mode === "overallPaid") {
          try {
            const hist: any[] = await getTenantPaymentHistory(tenantId);
            setPrevPaid(
              hist
                .filter(isPrevPendingTxn)
                .filter((p) => mode === "overallPaid" || isInCurrentMonth(p))
                .map((p) => ({
                  id: Number(p.id),
                  amount: Number(p.amount ?? 0),
                  when: new Date(p.verifiedAt ?? p.submittedAt).toLocaleDateString(),
                }))
            );
          } catch {
            setPrevPaid([]);
          }
        } else {
          setPrevPaid([]);
        }
      } catch {
        setError("Failed to load payment records. Please try again.");
      } finally {
        setLoading(false);
      }
    })();
  }, [mode, tenantId]);

  const isPaidMode = mode === "thisMonthPaid" || mode === "overallPaid";

  const filtered = rows
    .filter(
      (r) =>
        `${MONTH_NAMES[r.rentMonth]} ${r.rentYear}`.toLowerCase().includes(search.toLowerCase()) ||
        (r.transactionId ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (r.paymentMode ?? "").toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      const av = isPaidMode ? a.paidAmount ?? 0 : a.pendingAmount ?? 0;
      const bv = isPaidMode ? b.paidAmount ?? 0 : b.pendingAmount ?? 0;
      return sortAsc ? av - bv : bv - av;
    });

  const showExtra = !isPaidMode && extraPending > 0 && search.trim() === "";
  const showPrevPaid = isPaidMode && prevPaid.length > 0 && search.trim() === "";
  const prevPaidTotal = showPrevPaid ? prevPaid.reduce((s, x) => s + x.amount, 0) : 0;

  const total =
    filtered.reduce(
      (s, r) => s + (isPaidMode ? r.paidAmount ?? 0 : r.pendingAmount ?? 0),
      0
    ) +
    (showExtra ? extraPending : 0) +
    prevPaidTotal;

  const extraCount = (showExtra ? 1 : 0) + (showPrevPaid ? prevPaid.length : 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="bg-background rounded-xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden border"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <h2 id={titleId} className="text-base font-semibold">{tenantModeLabels[mode]}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Month-wise payment breakdown</p>
          </div>
          <button
            onClick={onClose}
            type="button"
            aria-label="Close dialog"
            style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer" }}
            className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-muted transition-colors focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <X className="h-4 w-4 text-gray-600" aria-hidden="true" />
          </button>
        </div>
        <div className="px-6 py-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search by month, mode, or transaction ID…"
              value={search}
              aria-label="Search by month, payment mode, or transaction ID"
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border bg-muted/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>
        <div className="overflow-y-auto flex-1">
          {loading ? (
            <div role="status" className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading records…</div>
          ) : error ? (
            <div role="alert" className="flex items-center justify-center py-16 text-sm text-destructive">{error}</div>
          ) : filtered.length === 0 && !showExtra && !showPrevPaid ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
              <CheckCircle2 className="h-8 w-8 opacity-30" aria-hidden="true" />
              <p className="text-sm">No records found</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <caption className="sr-only">{tenantModeLabels[mode]}</caption>
              <thead className="sticky top-0 bg-muted/60 border-b">
                <tr>
                  <th scope="col" className={`text-left px-5 py-3 ${TH_CLASS}`}>ID</th>
                  <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>
                    <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" aria-hidden="true" /> Period</span>
                  </th>
                  <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>Status</th>
                  <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>
                    <span className="inline-flex items-center gap-1"><CreditCard className="h-3 w-3" aria-hidden="true" /> Mode</span>
                  </th>
                  <th scope="col" className={`text-left px-4 py-3 ${TH_CLASS}`}>Transaction ID</th>
                  <SortHeader
                    label={isPaidMode ? "Paid" : "Pending"}
                    asc={sortAsc}
                    onToggle={() => setSortAsc((p) => !p)}
                    className="text-right px-5 py-3"
                  />
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((row, i) => (
                  <tr key={row.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3 text-muted-foreground text-xs">{i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{MONTH_NAMES[row.rentMonth]} {row.rentYear}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        Rent ₹{Math.round(row.rentAmount ?? 0).toLocaleString()} · EB ₹{Math.round(row.ebAmount ?? 0).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={row.paymentStatus} /></td>
                    <td className="px-4 py-3"><PaymentBadge mode={row.paymentMode} /></td>
                    <td className="px-4 py-3">
                      {row.transactionId ? (
                        <span className="font-mono text-xs bg-muted px-2 py-0.5 rounded text-foreground border">{row.transactionId}</span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {isPaidMode ? (
                        <div>
                          <span className="font-semibold text-emerald-700">₹{Math.round(row.paidAmount ?? 0).toLocaleString()}</span>
                          {(row.pendingAmount ?? 0) > 0 && (
                            <div className="text-xs text-rose-600 mt-0.5">+₹{Math.round(row.pendingAmount).toLocaleString()} due</div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <span className="font-semibold text-rose-600">₹{Math.round(row.pendingAmount ?? 0).toLocaleString()}</span>
                          {(row.paidAmount ?? 0) > 0 && (
                            <div className="text-xs text-emerald-700 mt-0.5">₹{Math.round(row.paidAmount).toLocaleString()} paid</div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {showExtra && (
                  <tr className="hover:bg-muted/30 transition-colors">
                    <td className="px-5 py-3 text-muted-foreground text-xs">{filtered.length + 1}</td>
                    <td className="px-4 py-3" colSpan={4}>
                      <div className="font-medium">Pending Amount</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Previous dues on your account</div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <span className="font-semibold text-rose-600">₹{Math.round(extraPending).toLocaleString()}</span>
                    </td>
                  </tr>
                )}
                {showPrevPaid &&
                  prevPaid.map((p, idx) => (
                    <tr key={`prev-${p.id}`} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3 text-muted-foreground text-xs">{filtered.length + idx + 1}</td>
                      <td className="px-4 py-3" colSpan={4}>
                        <div className="font-medium">Previous Pending Amount</div>
                        <div className="text-xs text-muted-foreground mt-0.5">Paid on {p.when}</div>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="font-semibold text-emerald-700">₹{Math.round(p.amount).toLocaleString()}</span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>
        {!loading && (filtered.length > 0 || showExtra || showPrevPaid) && (
          <div className="px-6 py-3 border-t bg-muted/30 flex justify-between items-center">
            <span className="text-xs text-muted-foreground">
              {filtered.length + extraCount} record{filtered.length + extraCount !== 1 ? "s" : ""}
            </span>
            <span className={`text-sm font-bold ${isPaidMode ? "text-emerald-700" : "text-rose-600"}`}>
              Total: ₹{Math.round(total).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
