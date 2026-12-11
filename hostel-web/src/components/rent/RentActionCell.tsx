import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAYMENT_MODES, PaymentMode, Rent } from "@/lib/types";
import type { RentRow } from "@/components/rent/rentTypes";

interface RentActionCellProps {
  bill: RentRow;
  rentRecord: Rent | undefined;
  onGenerate: (bill: RentRow) => void;
  onPayment: (
    rent: Rent,
    mode: PaymentMode,
    amount: number,
    txnId: string,
    bill: RentRow
  ) => void;
}

/** Inline Generate + Payment action cell for each row in the Rent Collection table. */
export default function RentActionCell({
  bill,
  rentRecord,
  onGenerate,
  onPayment,
}: RentActionCellProps) {
  const [localMode, setLocalMode] = useState<PaymentMode | "">("");
  const [localAmount, setLocalAmount] = useState("");
  const [localTxnId, setLocalTxnId] = useState("");

  const handlePay = () => {
    const rawAmount = Number(localAmount);
    if (!rentRecord) return toast.error("Generate rent first");
    if (!localMode) return toast.error("Select payment mode");
    if (!localAmount || isNaN(rawAmount) || rawAmount <= 0) {
      return toast.error("Enter valid amount");
    }

    if (!Number.isInteger(rawAmount)) {
      return toast.error("Enter the amount in whole rupees (no paise)");
    }
    const inputAmount = rawAmount;

    // NOTE: there is no "exceeds outstanding" check any more.
    // An amount above the outstanding is allowed: the backend applies what is
    // owed and keeps the extra as credit (Rent.excessAmount) for the next month.

    onPayment(rentRecord, localMode as PaymentMode, inputAmount, localTxnId, bill);
    setLocalMode("");
    setLocalAmount("");
    setLocalTxnId("");
  };

  const showTxnId = localMode && localMode !== "CASH";
  const isUnpaid =
    Boolean(rentRecord) &&
    ((rentRecord?.paymentStatus || "").toUpperCase() !== "PAID" ||
      (bill.tenantPending ?? 0) > 0 ||
      bill.previousPending > 0);

  const isSettledDailyNoAction =
    !rentRecord && bill.isDaily && (bill.ebBalance ?? 0) >= 0 && (bill.tenantPending ?? 0) <= 0;

  if (isSettledDailyNoAction) {
    return <span className="text-[11px] text-slate-600">No action needed</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {!rentRecord && (
        <Button
          size="sm"
          variant="outline"
          aria-label={`Generate rent for ${bill.tenantName}`}
          className="h-7 px-2 text-xs bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border-0"
          onClick={() => onGenerate(bill)}
        >
          Generate
        </Button>
      )}

      {isUnpaid && (
        <div className="grid grid-cols-2 items-center gap-2 p-2 bg-slate-50 border border-slate-100 rounded-md w-full">
          <Select value={localMode} onValueChange={(v: PaymentMode) => setLocalMode(v)}>
            <SelectTrigger
              aria-label={`Payment mode for ${bill.tenantName}`}
              className="w-full min-w-0 h-9 text-sm border-slate-200 focus:ring-0 shadow-none px-2 bg-white"
            >
              <SelectValue placeholder="Mode" />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_MODES.map((mode) => (
                <SelectItem key={mode} value={mode} className="text-sm">
                  {mode}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <input
            type="number"
            step="1"
            min="1"
            inputMode="numeric"
            placeholder="Amt"
            aria-label={`Payment amount for ${bill.tenantName}`}
            value={localAmount}
            onChange={(e) => setLocalAmount(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            className="border border-slate-200 rounded-md px-2 h-9 w-full min-w-0 text-sm bg-white outline-none focus:border-indigo-400"
          />

          {showTxnId && (
            <input
              type="text"
              placeholder="Txn ID"
              aria-label={`Transaction ID for ${bill.tenantName}`}
              value={localTxnId}
              onChange={(e) => setLocalTxnId(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              className="col-span-2 border border-slate-200 rounded-md px-2 h-9 w-full min-w-0 text-sm bg-white outline-none focus:border-indigo-400"
            />
          )}

          <Button
            size="sm"
            aria-label={`Record payment for ${bill.tenantName}`}
            className="col-span-2 w-full h-9 px-3 text-sm font-semibold bg-green-700 hover:bg-green-800"
            onClick={handlePay}
          >
            Pay
          </Button>
        </div>
      )}
    </div>
  );
}