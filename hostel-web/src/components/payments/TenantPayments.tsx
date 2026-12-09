import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { Rent, PaymentTransaction } from "@/lib/types";
import {
  resolveTenantId,
  getTenantRents,
  getTenantPaymentHistory,
  submitPayment as submitPaymentApi,
} from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CreditCard,
  Upload,
  IndianRupee,
  History,
  Receipt as ReceiptIcon,
} from "lucide-react";
import { toast } from "sonner";
import { PAYMENT_MONTHS, fmtCurrency, formatPaymentPeriod } from "./paymentReceipt";
import { ProofThumb, StatusPill } from "./PaymentBadges";
import { ReceiptPreviewDialog } from "./ReceiptPreviewDialog";

const PREVIOUS = "previous-pending";

export const TenantPayments = () => {
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [rents, setRents] = useState<Rent[]>([]);
  const [history, setHistory] = useState<PaymentTransaction[]>([]);
  // NEW: the tenant's own "Pending Amount" (Tenant.pendingAmount) — previous
  // dues that aren't attached to any month's Rent record.
  const [openingPending, setOpeningPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [selectedRentId, setSelectedRentId] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"CASH" | "UPI">("UPI");
  const [txnId, setTxnId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<PaymentTransaction | null>(null);

  const loadAll = async (tid: number) => {
    setLoading(true);

    const [rentsResult, historyResult, dashResult] = await Promise.allSettled([
      getTenantRents(tid),
      getTenantPaymentHistory(tid),
      api.get("/dashboard/tenant"),
    ]);

    if (rentsResult.status === "fulfilled") {
      setRents(rentsResult.value);
    } else {
      console.error("Failed to load rents:", rentsResult.reason);
      toast.error("Failed to load pending dues");
    }

    if (historyResult.status === "fulfilled") {
      setHistory(historyResult.value);
    } else {
      console.error("Failed to load payment history:", historyResult.reason);
      toast.error("Failed to load payment history");
    }

    // The Pending Amount comes from GET /dashboard/tenant (tenantPendingAmount).
    // If it can't be loaded the page still works with the rent-based dues.
    if (dashResult.status === "fulfilled") {
      const d = dashResult.value.data?.data ?? dashResult.value.data ?? {};
      setOpeningPending(Math.max(0, Number(d.tenantPendingAmount ?? 0)));
    } else {
      setOpeningPending(0);
    }

    setLoading(false);
  };

  useEffect(() => {
    (async () => {
      try {
        const tid = await resolveTenantId();
        if (tid) {
          setTenantId(tid);
          await loadAll(tid);
        }
      } catch {
        toast.error("Could not resolve your tenant profile");
        setLoading(false);
      }
    })();
  }, []);

  const dueRents = useMemo(
    () => rents.filter((r) => (r.pendingAmount ?? 0) > 0),
    [rents]
  );

  const hasOpeningPending = openingPending > 0;
  const rentDuesTotal = dueRents.reduce((s, r) => s + (r.pendingAmount ?? 0), 0);

  const openPay = (rentId?: number | "previous") => {
    const isPrevious = rentId === "previous";
    setSelectedRentId(
      isPrevious
        ? PREVIOUS
        : typeof rentId === "number"
        ? String(rentId)
        : dueRents[0]
        ? String(dueRents[0].id)
        : hasOpeningPending
        ? PREVIOUS
        : ""
    );
    const target = dueRents.find(
      (r) => r.id === (typeof rentId === "number" ? rentId : dueRents[0]?.id)
    );
    setAmount(
      isPrevious
        ? String(openingPending)
        : target
        ? String(Math.round(target.pendingAmount ?? 0))
        : hasOpeningPending
        ? String(openingPending)
        : ""
    );
    setMode("UPI");
    setTxnId("");
    setFile(null);
    setPayOpen(true);
  };

  const submitPayment = async () => {
    if (!selectedRentId) {
      toast.error("Select which due you're paying");
      return;
    }
    const isPrevious = selectedRentId === PREVIOUS;
    const paymentAmount = Number(amount);
    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0 ||
      (isPrevious && !Number.isInteger(paymentAmount))
    ) {
      toast.error("Enter a valid amount" + (isPrevious ? " in whole rupees" : ""));
      return;
    }
    const applicableDue = isPrevious
      ? openingPending
      : dueRents.find((r) => String(r.id) === selectedRentId)?.pendingAmount ?? 0;
    if (paymentAmount > applicableDue) {
      toast.error(`Amount exceeds pending ${fmtCurrency(applicableDue)}`);
      return;
    }
    if (!file) {
      toast.error("Please attach a payment screenshot / receipt");
      return;
    }

    const fd = new FormData();
    if (!isPrevious) fd.append("rentId", selectedRentId);
    fd.append("amount", amount);
    fd.append("paymentMode", mode);
    if (txnId) fd.append("transactionId", txnId);
    fd.append("proof", file);

    setSubmitting(true);
    try {
      if (isPrevious) {
        await api.post("/payments/previous-pending/submit", fd);
      } else {
        await submitPaymentApi(fd);
      }
      toast.success("Payment submitted! It will reflect once your warden/admin verifies it.");
      setPayOpen(false);
      if (tenantId) await loadAll(tenantId);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to submit payment");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="payment-mobile-header flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold">Payments</h1>
          {/* A11Y: text-muted-foreground on the #f8fafc page background was
              flagged by Lighthouse; text-slate-600 passes 4.5:1. */}
          <p className="text-sm text-slate-600">Pay your rent &amp; EB dues and track your payment history</p>
        </div>
        <Button onClick={() => openPay()} disabled={dueRents.length === 0 && !hasOpeningPending} className="gap-2 rounded-xl">
          <CreditCard className="h-4 w-4" aria-hidden="true" /> Pay Now
        </Button>
      </div>

      {!loading && (dueRents.length > 0 || hasOpeningPending) && (
        <Card className="p-4 mb-6 border-amber-200 bg-amber-50/50 dark:bg-amber-950/10 rounded-2xl">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-400">
            {dueRents.length > 0
              ? `You have ${dueRents.length} month${dueRents.length > 1 ? "s" : ""} with dues pending${hasOpeningPending ? " plus a previous Pending Amount" : ""}`
              : "You have a previous Pending Amount on your account"}
            {" — "}
            {fmtCurrency(rentDuesTotal + openingPending)} total.
          </p>
        </Card>
      )}

      <Card className="p-0 overflow-hidden mb-8 rounded-[24px]">
        <div className="px-5 py-3 border-b flex items-center gap-2">
          <IndianRupee className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold">Pending Dues</h2>
        </div>
        <Table className="[&_th]:text-center [&_td]:text-center [&_th]:align-middle [&_td]:align-middle [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <TableHeader>
            <TableRow>
              <TableHead>Period</TableHead>
              <TableHead>Total</TableHead>
              <TableHead>Paid</TableHead>
              <TableHead>Pending</TableHead>
              <TableHead className="text-center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center text-slate-600 py-8">Loading…</TableCell></TableRow>
            ) : dueRents.length === 0 && !hasOpeningPending ? (
              <TableRow><TableCell colSpan={5} className="text-center text-slate-600 py-8">You're all caught up — no dues pending</TableCell></TableRow>
            ) : (
              <>
                {dueRents.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{PAYMENT_MONTHS[r.rentMonth - 1]} {r.rentYear}</TableCell>
                    <TableCell>{fmtCurrency(r.totalAmount)}</TableCell>
                    <TableCell className="text-emerald-700">{fmtCurrency(r.paidAmount)}</TableCell>
                    <TableCell className="text-rose-700 font-semibold">{fmtCurrency(r.pendingAmount)}</TableCell>
                    <TableCell className="text-center">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg"
                        aria-label={`Pay dues for ${PAYMENT_MONTHS[r.rentMonth - 1]} ${r.rentYear}`}
                        onClick={() => openPay(r.id)}
                      >
                        Pay
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}

                {/* Opening balance is paid separately from monthly rent. */}
                {hasOpeningPending && (
                  <TableRow>
                    <TableCell className="font-medium">
                      Pending Amount
                      <div className="text-xs font-normal text-slate-600">Previous dues on your account</div>
                    </TableCell>
                    <TableCell>{fmtCurrency(openingPending)}</TableCell>
                    <TableCell className="text-emerald-700">{fmtCurrency(0)}</TableCell>
                    <TableCell className="text-rose-700 font-semibold">{fmtCurrency(openingPending)}</TableCell>
                    <TableCell className="text-center">
                      <Button size="sm" variant="outline" className="rounded-lg" onClick={() => openPay("previous")}>Pay</Button>
                    </TableCell>
                  </TableRow>
                )}
              </>
            )}
          </TableBody>
        </Table>
      </Card>

      <Card className="p-0 overflow-hidden rounded-[24px]">
        <div className="px-5 py-3 border-b flex items-center gap-2">
          <History className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold">My Payment History</h2>
        </div>
        <Table className="[&_th]:text-center [&_td]:text-center [&_th]:align-middle [&_td]:align-middle [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
          <TableHeader>
            <TableRow>
              <TableHead>Period</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Txn ID</TableHead>
              <TableHead>Proof</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Submitted</TableHead>
              <TableHead className="text-center">Receipt</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={8} className="text-center text-slate-600 py-8">Loading…</TableCell></TableRow>
            ) : history.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-slate-600 py-8">No payments submitted yet</TableCell></TableRow>
            ) : history.map((h) => (
              <TableRow key={h.id}>
                <TableCell className="font-medium">{formatPaymentPeriod(h)}</TableCell>
                <TableCell>{fmtCurrency(h.amount)}</TableCell>
                <TableCell>{h.paymentMode}</TableCell>
                <TableCell className="font-mono text-xs">{h.transactionId || "—"}</TableCell>
                <TableCell><ProofThumb path={h.proofDocument} /></TableCell>
                <TableCell>
                  <StatusPill status={h.status} />
                  {h.status === "REJECTED" && h.remarks && (
                    <div className="text-xs text-rose-700 mt-1 max-w-[180px] mx-auto whitespace-normal break-words">{h.remarks}</div>
                  )}
                </TableCell>
                <TableCell className="text-xs text-slate-600">{new Date(h.submittedAt).toLocaleString()}</TableCell>
                <TableCell className="text-center">
                  {h.status === "APPROVED" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5 rounded-lg"
                      aria-label={`View receipt for ${PAYMENT_MONTHS[h.rentMonth - 1]} ${h.rentYear}`}
                      onClick={() => setReceiptTarget(h)}
                    >
                      <ReceiptIcon className="h-3.5 w-3.5" aria-hidden="true" /> Receipt
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <ReceiptPreviewDialog payment={receiptTarget} onClose={() => setReceiptTarget(null)} />

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="sm:max-w-md rounded-[28px]">
          <DialogHeader>
            <DialogTitle className="text-xl">Submit a Payment</DialogTitle>
            <DialogDescription>Attach a screenshot or receipt as proof — your warden/admin will verify it.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Which due?</Label>
              <Select value={selectedRentId} onValueChange={(v) => {
                setSelectedRentId(v);
                const target = dueRents.find((r) => String(r.id) === v);
                setAmount(v === PREVIOUS ? String(openingPending) : target ? String(Math.round(target.pendingAmount ?? 0)) : "");
              }}>
                <SelectTrigger aria-label="Which due are you paying for" className="rounded-xl"><SelectValue placeholder="Select month" /></SelectTrigger>
                <SelectContent className="rounded-xl">
                  {hasOpeningPending && <SelectItem value={PREVIOUS}>Previous Pending Amount — due {fmtCurrency(openingPending)}</SelectItem>}
                  {dueRents.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {PAYMENT_MONTHS[r.rentMonth - 1]} {r.rentYear} — due {fmtCurrency(r.pendingAmount)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pay-amount">Amount (₹)</Label>
                <Input id="pay-amount" type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Mode</Label>
                <Select value={mode} onValueChange={(v) => setMode(v as "CASH" | "UPI")}>
                  <SelectTrigger aria-label="Payment mode" className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="CASH">Cash</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-txn">Transaction / UTR ID (optional)</Label>
              <Input id="pay-txn" value={txnId} onChange={(e) => setTxnId(e.target.value)} placeholder="e.g. UPI reference number" className="rounded-xl" />
            </div>

            <div className="space-y-1.5">
              <Label>Payment Proof (screenshot / receipt)</Label>
              <label className="flex items-center gap-2 border border-dashed rounded-xl px-3 py-2.5 cursor-pointer hover:bg-muted/50 transition-colors text-sm text-slate-600">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {file ? file.name : "Click to upload JPG, PNG or PDF (max 10MB)"}
                <input type="file" accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf" className="sr-only"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setPayOpen(false)}>Cancel</Button>
            <Button className="rounded-xl" onClick={submitPayment} disabled={submitting}>{submitting ? "Submitting…" : "Submit Payment"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
