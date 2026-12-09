import type { ChangeEvent } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export function EbBillDialog({
  open,
  onOpenChange,
  billRoom,
  tenantBills,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  billRoom: string;
  tenantBills: any[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden">
        <div className="relative max-h-[90vh] overflow-y-auto p-6">
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Close"
              className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </DialogClose>
          <DialogHeader>
            <DialogTitle>EB Bill - Room {billRoom}</DialogTitle>
            <DialogDescription>Tenant wise electricity bill</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[400px] overflow-y-auto">
            {tenantBills.length === 0 && (
              <p className="text-sm text-muted-foreground">No tenant bill found</p>
            )}
            {tenantBills.map((bill, i) => (
              <div key={i} className="flex justify-between border p-3 rounded-lg">
                <div>
                  <p className="font-medium">{bill.tenantName || bill.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {bill.acUser ? "AC User" : "Non-AC User"}
                  </p>
                </div>
                <div className="font-semibold">
                  ₹{Number(bill.amount ?? bill.tenantAmount ?? 0).toFixed(2)}
                </div>
              </div>
            ))}
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="rounded-lg">
                Close
              </Button>
            </DialogClose>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EbUploadDialog({
  open,
  onOpenChange,
  isFlatMode,
  isRoomMode,
  onFileUpload,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isFlatMode: boolean;
  isRoomMode: boolean;
  onFileUpload: (e: ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl p-0 [&>button]:hidden">
        <div className="relative p-6">
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Close"
              className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </DialogClose>
          <DialogHeader>
            <DialogTitle>
              {isFlatMode ? "Upload Bulk Flat Reading" : "Upload Bulk Room Reading"}
            </DialogTitle>
            <DialogDescription>
              {isFlatMode
                ? "Upload an Excel file with RoomNumber, Previous, Current, AcPrevious, AcCurrent, EbRate columns. Every room of the same flat must carry the same Previous/Current (shared flat meter)."
                : isRoomMode
                  ? "Upload an Excel file with RoomNumber, Previous, Current, EbRate columns."
                  : "Upload an Excel file with RoomNumber, Previous, Current, AcPrevious, AcCurrent, EbRate columns."}
            </DialogDescription>
          </DialogHeader>
          <Input
            className="rounded-lg"
            type="file"
            accept=".xlsx, .xls"
            aria-label="Upload EB readings Excel file"
            onChange={onFileUpload}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className="rounded-lg">
                Cancel
              </Button>
            </DialogClose>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EbConfirmDialog({
  state,
  onClose,
}: {
  state: {
    title: string;
    description?: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!state}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-sm rounded-2xl [&>button]:hidden">
        <DialogHeader>
          <DialogTitle>{state?.title}</DialogTitle>
          {state?.description && <DialogDescription>{state.description}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" className="rounded-lg" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={state?.danger ? "destructive" : "default"}
            className={
              state?.danger
                ? "rounded-lg bg-red-600 hover:bg-red-700 text-white"
                : "rounded-lg"
            }
            onClick={() => {
              const action = state?.onConfirm;
              onClose();
              action?.();
            }}
          >
            {state?.confirmLabel ?? "OK"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
