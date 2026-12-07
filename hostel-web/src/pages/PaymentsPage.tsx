import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import { getUserRole } from "@/lib/auth";
import { Rent, PaymentTransaction } from "@/lib/types";
import {
  resolveTenantId,
  getTenantRents,
  getTenantPaymentHistory,
  submitPayment as submitPaymentApi,
  fetchPendingPayments,
  fetchAllPayments,
  approvePayment,
  rejectPayment,
} from "@/lib/store";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  CreditCard, Upload, CheckCircle2, XCircle, Clock, ImageIcon, IndianRupee, History,
  ChevronLeft, ChevronRight, Receipt as ReceiptIcon, Download, Building2, Search, X,
} from "lucide-react";
import { toast } from "sonner";
import { jsPDF } from "jspdf";

const getApiOrigin = (): string => {
  const base = api.defaults.baseURL ?? "";
  try { return new URL(base).origin; } catch { return ""; }
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const fmt = (n?: number | null) => `₹${Math.round(n ?? 0).toLocaleString()}`;

const fmtPdf = (n?: number | null) => `Rs. ${Math.round(n ?? 0).toLocaleString()}`;

const fmtDateTime = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleString();
};

const StatusPill = ({ status }: { status: string }) => {
  if (status === "APPROVED")
    return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 gap-1 rounded-full"><CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Approved</Badge>;
  if (status === "REJECTED")
    return <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 gap-1 rounded-full"><XCircle className="h-3 w-3" aria-hidden="true" /> Rejected</Badge>;
  return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 gap-1 rounded-full"><Clock className="h-3 w-3" aria-hidden="true" /> Pending Review</Badge>;
};

const ProofThumb = ({ path }: { path?: string }) => {
  if (!path) return <span className="text-xs text-slate-600">—</span>;
  const url = `${getApiOrigin()}${path}`;
  const isPdf = path.toLowerCase().endsWith(".pdf");
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
      {isPdf ? <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" /> : (
        <img src={url} alt="" className="h-9 w-9 rounded-lg object-cover border" />
      )}
      View proof
    </a>
  );
};

const downloadReceiptPdf = (p: PaymentTransaction) => {
  const receiptNo = `HMS-${String(p.id).padStart(6, "0")}`;
  const period = p.rentId == null ? "Previous Pending Amount" : `${MONTHS[p.rentMonth - 1]} ${p.rentYear}`;

  const pageWidth = 420;
  const pageHeight = 660;
  const marginX = 24;
  const doc = new jsPDF({ unit: "pt", format: [pageWidth, pageHeight] });

  let y = 0;

  doc.setFillColor(15, 17, 23);
  doc.rect(0, 0, pageWidth, 66, "F");

  doc.setFillColor(30, 41, 59);
  doc.roundedRect(marginX, 16, 34, 34, 8, 8, "F");
  doc.setTextColor(96, 165, 250);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("H", marginX + 17, 38, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text("Hostel HMS", marginX + 44, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 185, 195);
  doc.text("Management System", marginX + 44, 41);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(160, 165, 175);
  doc.text("RECEIPT NO.", pageWidth - marginX, 26, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(receiptNo, pageWidth - marginX, 40, { align: "right" });

  y = 66;

  doc.setFillColor(236, 253, 245);
  doc.rect(0, y, pageWidth, 26, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text("Payment Verified & Approved", marginX, y + 17);
  y += 26 + 26;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text("AMOUNT PAID", pageWidth / 2, y, { align: "center" });
  y += 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(15, 17, 23);
  doc.text(fmtPdf(p.amount), pageWidth / 2, y, { align: "center" });
  y += 16;
  doc.setDrawColor(229, 231, 235);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 30;

  const row = (label: string, value: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(label, marginX, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(value, pageWidth - marginX, y, { align: "right" });
    y += 22;
  };

  row("Tenant Name", p.tenantName ?? "—");
  row("Phone Number", p.tenantPhone ?? "—");
  row("Room / Branch", `${p.roomNumber ?? "—"}${p.branchName ? " · " + p.branchName : ""}`);
  row("Billing Period", period);
  row("Payment Mode", p.paymentMode ?? "—");
  row("Transaction / UTR ID", p.transactionId ?? "—");
  row("Submitted On", fmtDateTime(p.submittedAt));
  row("Verified By", p.verifiedByName ?? "—");
  row("Verified On", fmtDateTime(p.verifiedAt));

  y += 8;
  doc.setDrawColor(243, 244, 246);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(156, 163, 175);
  doc.text(
    "This is a system-generated receipt and does not require a signature.",
    pageWidth / 2, y, { align: "center" }
  );

  doc.save(`Receipt_${receiptNo}.pdf`);
};

const ReceiptPreviewDialog = ({
  payment, onClose,
}: { payment: PaymentTransaction | null; onClose: () => void }) => {
  if (!payment) return null;
  const receiptNo = `HMS-${String(payment.id).padStart(6, "0")}`;

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md rounded-[28px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptIcon className="h-4 w-4 text-primary" aria-hidden="true" /> Payment Receipt
          </DialogTitle>
          <DialogDescription>Receipt {receiptNo} · {payment.rentId == null ? "Previous Pending Amount" : `${MONTHS[payment.rentMonth - 1]} ${payment.rentYear}`}</DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl border overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-[#0f1117] text-white">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
                <Building2 className="h-4 w-4 text-blue-400" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold leading-none">Hostel HMS</p>
                {/* A11Y: was text-white/40 (too faint on the dark header). */}
                <p className="text-[10px] text-white/70 mt-0.5">Management System</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[9.5px] uppercase tracking-wide text-white/70">Receipt No.</p>
              <p className="text-xs font-semibold">{receiptNo}</p>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-emerald-50 border-b border-emerald-100 flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            <span className="text-xs font-semibold text-emerald-800">Payment Verified &amp; Approved</span>
          </div>

          <div className="px-5 py-5">
            <div className="text-center pb-4 mb-4 border-b border-dashed">
              <p className="text-[10.5px] uppercase tracking-wider text-slate-600">Amount Paid</p>
              <p className="text-3xl font-extrabold mt-1">{fmt(payment.amount)}</p>
            </div>

            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Tenant Name</dt>
                <dd className="font-medium text-right">{payment.tenantName ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Phone Number</dt>
                <dd className="font-medium text-right">{payment.tenantPhone ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Room / Branch</dt>
                <dd className="font-medium text-right">{payment.roomNumber ?? "—"}{payment.branchName ? ` · ${payment.branchName}` : ""}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Payment Mode</dt>
                <dd className="font-medium">{payment.paymentMode ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Transaction ID</dt>
                <dd className="font-mono text-xs">{payment.transactionId ?? "—"}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Submitted On</dt>
                <dd className="font-medium text-xs">{fmtDateTime(payment.submittedAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Verified On</dt>
                <dd className="font-medium text-xs">{fmtDateTime(payment.verifiedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="rounded-xl" onClick={onClose}>Close</Button>
          <Button onClick={() => downloadReceiptPdf(payment)} className="gap-2 rounded-xl">
            <Download className="h-4 w-4" aria-hidden="true" /> Save as PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

const TenantPayments = () => {
  const [tenantId, setTenantId] = useState<number | null>(null);
  const [rents, setRents] = useState<Rent[]>([]);
  const [history, setHistory] = useState<PaymentTransaction[]>([]);
  // NEW: the tenant's own "Pending Amount" (Tenant.pendingAmount) — previous
  // dues that aren't attached to any month's Rent record.
  const [openingPending, setOpeningPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [selectedRentId, setSelectedRentId] = useState<string>("");
  const PREVIOUS = "previous-pending";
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
    setSelectedRentId(isPrevious ? PREVIOUS : typeof rentId === "number" ? String(rentId)
      : dueRents[0] ? String(dueRents[0].id) : hasOpeningPending ? PREVIOUS : "");
    const target = dueRents.find((r) => r.id === (typeof rentId === "number" ? rentId : dueRents[0]?.id));
    setAmount(isPrevious ? String(openingPending) : target ? String(Math.round(target.pendingAmount ?? 0)) : hasOpeningPending ? String(openingPending) : "");
    setMode("UPI");
    setTxnId("");
    setFile(null);
    setPayOpen(true);
  };

  const submitPayment = async () => {
    if (!selectedRentId) { toast.error("Select which due you're paying"); return; }
    const isPrevious = selectedRentId === PREVIOUS;
    const paymentAmount = Number(amount);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0 ||
        (isPrevious && !Number.isInteger(paymentAmount))) {
      toast.error("Enter a valid amount" + (isPrevious ? " in whole rupees" : "")); return;
    }
    const applicableDue = isPrevious ? openingPending : dueRents.find(r => String(r.id) === selectedRentId)?.pendingAmount ?? 0;
    if (paymentAmount > applicableDue) { toast.error(`Amount exceeds pending ${fmt(applicableDue)}`); return; }
    if (!file) { toast.error("Please attach a payment screenshot / receipt"); return; }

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
            {fmt(rentDuesTotal + openingPending)} total.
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
                    <TableCell className="font-medium">{MONTHS[r.rentMonth - 1]} {r.rentYear}</TableCell>
                    <TableCell>{fmt(r.totalAmount)}</TableCell>
                    <TableCell className="text-emerald-700">{fmt(r.paidAmount)}</TableCell>
                    <TableCell className="text-rose-700 font-semibold">{fmt(r.pendingAmount)}</TableCell>
                    <TableCell className="text-center">
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg"
                        aria-label={`Pay dues for ${MONTHS[r.rentMonth - 1]} ${r.rentYear}`}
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
                    <TableCell>{fmt(openingPending)}</TableCell>
                    <TableCell className="text-emerald-700">{fmt(0)}</TableCell>
                    <TableCell className="text-rose-700 font-semibold">{fmt(openingPending)}</TableCell>
                    <TableCell className="text-center"><Button size="sm" variant="outline" className="rounded-lg" onClick={() => openPay("previous")}>Pay</Button></TableCell>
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
                <TableCell className="font-medium">{h.rentId == null ? "Previous Pending Amount" : `${MONTHS[h.rentMonth - 1]} ${h.rentYear}`}</TableCell>
                <TableCell>{fmt(h.amount)}</TableCell>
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
                      aria-label={`View receipt for ${MONTHS[h.rentMonth - 1]} ${h.rentYear}`}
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
                  {hasOpeningPending && <SelectItem value={PREVIOUS}>Previous Pending Amount — due {fmt(openingPending)}</SelectItem>}
                  {dueRents.map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      {MONTHS[r.rentMonth - 1]} {r.rentYear} — due {fmt(r.pendingAmount)}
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

const PAGE_SIZE = 10;
// Used only while a search / branch filter is active (one request, cached in state).
const FULL_SIZE = 2000;

const ApproverPayments = () => {
  const [tab, setTab] = useState<"pending" | "all">("pending");

  const [pending, setPending] = useState<PaymentTransaction[]>([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [pendingPage, setPendingPage] = useState(0);

  const [all, setAll] = useState<PaymentTransaction[]>([]);
  const [allTotal, setAllTotal] = useState(0);
  const [allPage, setAllPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState<PaymentTransaction | null>(null);
  const [remarks, setRemarks] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<PaymentTransaction | null>(null);

  // Search (tenant name) + branch filter. They work on the FULL list so every
  // transaction is searched, not just the 10 rows of the current page.
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [fullAll, setFullAll] = useState<PaymentTransaction[]>([]);
  const [fullLoaded, setFullLoaded] = useState(false);
  const [filterPage, setFilterPage] = useState(0);

  const load = async (pPage = pendingPage, aPage = allPage) => {
    setLoading(true);

    const [pendingResult, allResult, fullResult] = await Promise.allSettled([
      fetchPendingPayments(pPage, PAGE_SIZE),
      fetchAllPayments(aPage, PAGE_SIZE),
      fetchAllPayments(0, FULL_SIZE),
    ]);

    if (fullResult.status === "fulfilled") {
      setFullAll(fullResult.value.content);
      setFullLoaded(true);
    } else {
      console.error("Failed to load full payment list:", fullResult.reason);
    }

    if (pendingResult.status === "fulfilled") {
      setPending(pendingResult.value.content);
      setPendingTotal(pendingResult.value.totalElements);
    } else {
      console.error("Failed to load pending payments:", pendingResult.reason);
      toast.error("Failed to load pending payments");
    }

    if (allResult.status === "fulfilled") {
      setAll(allResult.value.content);
      setAllTotal(allResult.value.totalElements);
    } else {
      console.error("Failed to load all payments:", allResult.reason);
      toast.error("Failed to load payment transactions");
    }

    setLoading(false);
  };

  useEffect(() => { load(0, 0); }, []);

  const approve = async (id: number) => {
    setBusyId(id);
    try {
      await approvePayment(id);
      toast.success("Payment approved and applied to rent");
      await load(pendingPage, allPage);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to approve payment");
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await rejectPayment(rejectTarget.id, remarks);
      toast.success("Payment rejected");
      setRejectTarget(null);
      setRemarks("");
      await load(pendingPage, allPage);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to reject payment");
    } finally {
      setBusyId(null);
    }
  };

  const filtersActive = search.trim() !== "" || branchFilter !== "ALL";

  // Branch dropdown options come from every transaction we know about.
  const branchOptions = useMemo(() => {
    const names = new Set<string>();
    [...fullAll, ...all, ...pending].forEach((r) => {
      if (r.branchName) names.add(r.branchName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [fullAll, all, pending]);

  const filteredAll = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fullAll
      .filter(
        (r) =>
          (branchFilter === "ALL" || r.branchName === branchFilter) &&
          (!q || (r.tenantName ?? "").toLowerCase().includes(q))
      )
      // Tenant name A → Z, then room number in order (G2 before G10, 101 before 204),
      // and the newest payment first for the same tenant + room.
      .sort(
        (a, b) =>
          (a.tenantName ?? "").localeCompare(b.tenantName ?? "", undefined, { sensitivity: "base" }) ||
          String(a.roomNumber ?? "").localeCompare(String(b.roomNumber ?? ""), undefined, {
            numeric: true,
            sensitivity: "base",
          }) ||
          String(b.submittedAt).localeCompare(String(a.submittedAt))
      );
  }, [fullAll, search, branchFilter]);

  const filteredPending = useMemo(
    () => filteredAll.filter((r) => r.status === "PENDING_VERIFICATION"),
    [filteredAll]
  );

  // The sorted / filtered view works on the full list once it has loaded; until
  // then (or if that request failed) the plain server-paged list is shown.
  const useFull = filtersActive || fullLoaded;

  // Back to the first page whenever the filter or tab changes.
  useEffect(() => { setFilterPage(0); }, [search, branchFilter, tab]);

  const pendingCount = useFull ? filteredPending.length : pendingTotal;
  const allCount = useFull ? filteredAll.length : allTotal;

  const filteredList = tab === "pending" ? filteredPending : filteredAll;
  const rows = useFull
    ? filteredList.slice(filterPage * PAGE_SIZE, (filterPage + 1) * PAGE_SIZE)
    : tab === "pending" ? pending : all;
  const total = useFull ? filteredList.length : tab === "pending" ? pendingTotal : allTotal;
  const currentPage = useFull ? filterPage : tab === "pending" ? pendingPage : allPage;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const goToPage = (p: number) => {
    const clamped = Math.min(Math.max(p, 0), totalPages - 1);
    if (useFull) {
      setFilterPage(clamped);
    } else if (tab === "pending") {
      setPendingPage(clamped);
      load(clamped, allPage);
    } else {
      setAllPage(clamped);
      load(pendingPage, clamped);
    }
  };

  return (
    <div>
      <div className="payment-verification-header flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold">Payment Verification</h1>
          {/* A11Y: this is the exact element Lighthouse flagged
              (text-muted-foreground on the #f8fafc page background). */}
          <p className="text-sm text-slate-600">Review tenant-submitted payments and proof documents</p>
        </div>
        <div className="payment-mobile-tabs flex gap-2">
          <Button
            variant={tab === "pending" ? "default" : "outline"}
            size="sm"
            className="rounded-xl"
            aria-pressed={tab === "pending"}
            onClick={() => setTab("pending")}
          >
            Pending ({pendingCount})
          </Button>
          <Button
            variant={tab === "all" ? "default" : "outline"}
            size="sm"
            className="rounded-xl"
            aria-pressed={tab === "all"}
            onClick={() => setTab("all")}
          >
            All Transactions ({allCount})
          </Button>
        </div>
      </div>

      <div className="payment-filters flex flex-wrap items-center gap-3 mb-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input
            aria-label="Search by tenant name"
            placeholder="Search tenant name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl bg-white pl-9"
          />
        </div>

        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger aria-label="Filter by branch" className="w-full sm:w-64 rounded-xl bg-white">
            <SelectValue placeholder="All Branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Branches</SelectItem>
            {branchOptions.map((b) => (
              <SelectItem key={b} value={b}>{b}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {filtersActive && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 rounded-xl text-slate-600"
            onClick={() => { setSearch(""); setBranchFilter("ALL"); }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear filters
          </Button>
        )}
      </div>

      <Card className="p-0 overflow-hidden rounded-[24px]">
        {/* Fits the card without a horizontal scroll: long cells (branch name,
            period, status notes) wrap instead of forcing one line, with tighter padding. */}
        <Table className="[&_th]:text-center [&_td]:text-center [&_th]:align-middle [&_td]:align-middle [&_th]:px-3 [&_td]:px-3 [&_th]:whitespace-normal [&_td]:whitespace-normal [&_td]:break-words">
          <TableHeader>
            <TableRow>
              <TableHead>Tenant</TableHead>
              <TableHead>Room / Branch</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Txn ID</TableHead>
              <TableHead>Proof</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={9} className="text-center text-slate-600 py-8">Loading…</TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center text-slate-600 py-8">
                {filtersActive
                  ? "No transactions match your search / branch filter"
                  : tab === "pending" ? "No payments awaiting verification" : "No transactions yet"}
              </TableCell></TableRow>
            ) : rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.tenantName}</TableCell>
                <TableCell className="text-slate-600">{r.roomNumber ?? "—"}{r.branchName ? ` · ${r.branchName}` : ""}</TableCell>
                <TableCell>{r.rentId == null ? "Previous Pending Amount" : `${MONTHS[r.rentMonth - 1]} ${r.rentYear}`}</TableCell>
                <TableCell className="font-semibold whitespace-nowrap">{fmt(r.amount)}</TableCell>
                <TableCell>{r.paymentMode}</TableCell>
                <TableCell className="font-mono text-xs break-all">{r.transactionId || "—"}</TableCell>
                <TableCell><ProofThumb path={r.proofDocument} /></TableCell>
                <TableCell>
                  <StatusPill status={r.status} />
                  {r.status === "REJECTED" && r.remarks && (
                    <div className="text-xs text-rose-700 mt-1 max-w-[180px] mx-auto whitespace-normal break-words">{r.remarks}</div>
                  )}
                  {r.status === "APPROVED" && r.verifiedByName && (
                    <div className="text-xs text-slate-600 mt-1">by {r.verifiedByName}</div>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {tab === "pending" ? (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {/* A11Y: emerald-600 with white text is below 4.5:1;
                          emerald-700 passes. */}
                      <Button
                        size="sm"
                        className="bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                        disabled={busyId === r.id}
                        aria-label={`Approve payment from ${r.tenantName}`}
                        onClick={() => approve(r.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="rounded-lg"
                        disabled={busyId === r.id}
                        aria-label={`Reject payment from ${r.tenantName}`}
                        onClick={() => { setRejectTarget(r); setRemarks(""); }}
                      >
                        <XCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Reject
                      </Button>
                    </div>
                  ) : r.status === "APPROVED" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5 rounded-lg"
                      aria-label={`View receipt for ${r.tenantName}, ${MONTHS[r.rentMonth - 1]} ${r.rentYear}`}
                      onClick={() => setReceiptTarget(r)}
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

        {!loading && total > 0 && (
          <nav aria-label="Pagination" className="flex items-center justify-between px-5 py-3 border-t text-sm text-slate-600">
            <span aria-live="polite">
              Page {currentPage + 1} of {totalPages} · {total} total
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage === 0}
                onClick={() => goToPage(currentPage - 1)}
                className="gap-1 rounded-lg"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= totalPages - 1}
                onClick={() => goToPage(currentPage + 1)}
                className="gap-1 rounded-lg"
              >
                Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </Card>

      <ReceiptPreviewDialog payment={receiptTarget} onClose={() => setReceiptTarget(null)} />

      <Dialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-sm rounded-[28px]">
          <DialogHeader>
            <DialogTitle>Reject Payment</DialogTitle>
            <DialogDescription>
              Let {rejectTarget?.tenantName} know why this payment couldn't be verified.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="Reason for rejecting this payment"
            placeholder="Reason (e.g. amount mismatch, unreadable screenshot)…"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="rounded-xl"
          />
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="destructive" className="rounded-xl" onClick={confirmReject} disabled={busyId === rejectTarget?.id}>Reject Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const PaymentsPage = () => {
  const role = getUserRole();
  if (role === "TENANT") return <TenantPayments />;
  return <ApproverPayments />;
};

export default PaymentsPage;