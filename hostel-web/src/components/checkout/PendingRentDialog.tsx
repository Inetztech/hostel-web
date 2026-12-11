import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { MONTHS, Rent, Room, Tenant } from "@/lib/types";
import { splitPending } from "@/components/checkout/checkoutHelpers";

interface PendingRentDialogProps {
  open: boolean;
  onClose: () => void;
  tenant: Tenant | null;
  room: Room | null;
  pendingRents: Rent[];
  advancePaid: number;
  maintenanceCharge: number;
}

const statusMeta: Record<
  string,
  { label: string; variant: "default" | "destructive" | "secondary" | "outline" }
> = {
  PAID: { label: "Paid", variant: "default" },
  PARTIAL: { label: "Partial", variant: "secondary" },
  PENDING: { label: "Unpaid", variant: "destructive" },
};

/** Modal breakdown of unpaid/partial rent & EB months shown during tenant checkout. */
export default function PendingRentDialog({
  open,
  onClose,
  tenant,
  room,
  pendingRents,
  advancePaid,
  maintenanceCharge,
}: PendingRentDialogProps) {
  if (!tenant) return null;

  const totalRentDue = pendingRents.reduce((sum, r) => sum + splitPending(r).rentPending, 0);
  const totalEBDue = pendingRents.reduce((sum, r) => sum + splitPending(r).ebPending, 0);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-hidden rounded-3xl p-0">
        <div className="pr-scroll max-h-[85vh] overflow-y-auto overscroll-contain p-6 space-y-4">
          <style>{`
            .pr-scroll { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; }
            .pr-scroll::-webkit-scrollbar { width: 6px; }
            .pr-scroll::-webkit-scrollbar-track { background: transparent; margin: 14px 0; }
            .pr-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 9999px; }
            .pr-scroll::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
          `}</style>
          <DialogHeader>
            <DialogTitle>Pending Rent Records</DialogTitle>
          </DialogHeader>

          <div className="bg-muted rounded-2xl px-4 py-3 text-sm space-y-1 mb-2">
            <div className="flex justify-between">
              <span className="text-slate-600">Name</span>
              <span className="font-medium">{tenant.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Phone</span>
              <span className="font-medium">{tenant.phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Room</span>
              <span className="font-medium">{room?.roomNumber ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Check-in</span>
              <span className="font-medium">{tenant.checkInDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Total Records</span>
              <span className="font-medium">{pendingRents.length}</span>
            </div>
          </div>

          <div className="space-y-3">
            {pendingRents.length === 0 ? (
              <p className="text-sm text-center text-slate-600 py-6">No pending rent records</p>
            ) : (
              pendingRents.map((rent) => {
                const meta = statusMeta[rent.paymentStatus] ?? statusMeta["PENDING"];
                const monthLabel =
                  MONTHS[(rent.rentMonth ?? 1) - 1] ?? `Month ${rent.rentMonth}`;
                const { rentPending, ebPending } = splitPending(rent);

                return (
                  <div key={rent.id} className="border rounded-2xl px-4 py-3 text-sm space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">
                        {monthLabel} {rent.rentYear}
                      </span>
                      <Badge variant={meta.variant}>{meta.label}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span>Monthly Rent</span>
                      <span className="text-right font-medium text-foreground">
                        ₹{(rent.rentAmount ?? 0).toLocaleString()}
                      </span>

                      <span>EB Amount</span>
                      <span className="text-right font-medium text-foreground">
                        ₹{Math.round(rent.ebAmount ?? 0).toLocaleString()}
                      </span>

                      {(rent.dueAmount ?? 0) > 0 && (
                        <>
                          <span>
                            Due Amount ({rent.dueDays ?? 0} day
                            {(rent.dueDays ?? 0) === 1 ? "" : "s"})
                          </span>
                          <span className="text-right font-medium text-destructive">
                            ₹{Math.round(rent.dueAmount ?? 0).toLocaleString()}
                          </span>
                        </>
                      )}

                      {rent.paymentStatus === "PARTIAL" && (
                        <>
                          <span>Amount Paid</span>
                          <span className="text-right font-medium text-green-700">
                            ₹{(rent.paidAmount ?? 0).toLocaleString()}
                          </span>
                          <span>Rent Pending</span>
                          <span className="text-right font-medium text-destructive">
                            ₹{Math.round(rentPending).toLocaleString()}
                          </span>
                          <span>EB Pending</span>
                          <span className="text-right font-medium text-destructive">
                            ₹{Math.round(ebPending).toLocaleString()}
                          </span>
                        </>
                      )}

                      {rent.paymentStatus === "PENDING" && (
                        <>
                          <span>Total Pending</span>
                          <span className="text-right font-medium text-destructive">
                            ₹
                            {(
                              (rent.rentAmount ?? 0) +
                              (rent.ebAmount ?? 0) +
                              (rent.dueAmount ?? 0)
                            ).toLocaleString()}
                          </span>
                        </>
                      )}

                      {rent.paymentDate && (
                        <>
                          <span>Due Date</span>
                          <span className="text-right font-medium text-foreground">
                            {rent.paymentDate}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {pendingRents.length > 0 && (
            <>
              <Separator className="my-3" />
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Rent Due</span>
                  <span className="font-medium">₹{Math.round(totalRentDue).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Total EB Due</span>
                  <span className="font-medium">₹{Math.round(totalEBDue).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Maintenance</span>
                  <span className="font-medium">₹{maintenanceCharge.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Advance Paid</span>
                  <span className="font-medium text-green-700">
                    ₹{advancePaid.toLocaleString()}
                  </span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-base">
                  <span>
                    {totalRentDue + totalEBDue + maintenanceCharge - advancePaid > 0
                      ? "Total Due"
                      : "Refund Due"}
                  </span>
                  <span
                    className={
                      totalRentDue + totalEBDue + maintenanceCharge - advancePaid > 0
                        ? "text-destructive"
                        : "text-green-700"
                    }
                  >
                    ₹
                    {Math.round(
                      Math.abs(totalRentDue + totalEBDue + maintenanceCharge - advancePaid)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
