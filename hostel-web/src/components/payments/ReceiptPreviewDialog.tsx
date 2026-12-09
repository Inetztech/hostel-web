import { PaymentTransaction } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Building2, CheckCircle2, Download, Receipt as ReceiptIcon } from "lucide-react";
import {
  downloadReceiptPdf,
  fmtCurrency,
  fmtPaymentDateTime,
  formatPaymentPeriod,
} from "./paymentReceipt";

export const ReceiptPreviewDialog = ({
  payment,
  onClose,
}: {
  payment: PaymentTransaction | null;
  onClose: () => void;
}) => {
  if (!payment) return null;
  const receiptNo = `HMS-${String(payment.id).padStart(6, "0")}`;

  return (
    <Dialog open={!!payment} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md rounded-[28px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptIcon className="h-4 w-4 text-primary" aria-hidden="true" /> Payment Receipt
          </DialogTitle>
          <DialogDescription>
            Receipt {receiptNo} · {formatPaymentPeriod(payment)}
          </DialogDescription>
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
              <p className="text-3xl font-extrabold mt-1">{fmtCurrency(payment.amount)}</p>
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
                <dd className="font-medium text-right">
                  {payment.roomNumber ?? "—"}
                  {payment.branchName ? ` · ${payment.branchName}` : ""}
                </dd>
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
                <dd className="font-medium text-xs">{fmtPaymentDateTime(payment.submittedAt)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-slate-600">Verified On</dt>
                <dd className="font-medium text-xs">{fmtPaymentDateTime(payment.verifiedAt)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className="rounded-xl" onClick={onClose}>
            Close
          </Button>
          <Button onClick={() => downloadReceiptPdf(payment)} className="gap-2 rounded-xl">
            <Download className="h-4 w-4" aria-hidden="true" /> Save as PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
