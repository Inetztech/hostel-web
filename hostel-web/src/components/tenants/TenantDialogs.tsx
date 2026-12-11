import type { Dispatch, SetStateAction } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  ClipboardCheck,
  FileText,
  History,
  RotateCcw,
  ShieldX,
  User as UserIcon,
  X,
} from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Bed, Branch, Room, Tenant, TenantTransferResponse } from "@/lib/types";
import {
  ApproveFormState,
  getApiOrigin,
  getBranchDisplayName,
  getBranchRawId,
  getRoomUnitId,
  isBedOccupied,
  TransferFormState,
} from "@/components/tenants/tenantHelpers";

function CloseButton() {
  return (
    <DialogClose asChild>
      <button
        type="button"
        aria-label="Close"
        className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
      >
        <X className="h-4 w-4 shrink-0" />
      </button>
    </DialogClose>
  );
}

export function ViewTenantDialog({
  open,
  onOpenChange,
  tenant,
  allRooms,
  showAcReadings,
  branchName,
  roomNo,
  bedNo,
  statusLabel,
  stayLabel,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tenant: Tenant | null;
  allRooms: Room[];
  showAcReadings: boolean;
  branchName: (roomId?: number) => string;
  roomNo: (roomId?: number) => string;
  bedNo: (bedId?: number) => string | number;
  statusLabel: (status?: string) => string;
  stayLabel: (stay?: string) => string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[960px] w-[calc(100vw-20px)] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden">
        <div className="relative max-h-[90vh] overflow-y-auto p-6">
          <CloseButton />
          <DialogHeader>
            <DialogTitle>Tenant Details</DialogTitle>
            <DialogDescription>View complete information about this tenant.</DialogDescription>
          </DialogHeader>
          {tenant && (
            <div className="grid gap-2 text-sm">
              <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
                <div className="h-20 w-20 shrink-0 rounded-full overflow-hidden border bg-muted flex items-center justify-center">
                  {tenant.tenantPhoto ? (
                    <img
                      src={`${getApiOrigin()}${tenant.tenantPhoto}`}
                      alt={tenant.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <UserIcon className="h-8 w-8 text-muted-foreground shrink-0" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-lg font-semibold text-slate-900 break-words">
                    {tenant.name}
                  </div>
                  <div className="text-sm text-slate-500">
                    {tenant.phone} · {statusLabel(tenant.status)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-4">
                {(
                  [
                    ["Name", tenant.name],
                    ["Phone", tenant.phone],
                    ["Email", tenant.email || "-"],
                    ["Identity Proof", tenant.idProofType],
                    ["ID Number", tenant.idProofNumber],
                    ["Branch", tenant.branchName ?? branchName(tenant.roomId)],
                    ["Room", tenant.roomNumber ?? roomNo(tenant.roomId)],
                    ["Bed", String(tenant.bedNumber ?? bedNo(tenant.bedId))],
                    ["Stay Type", stayLabel(tenant.tenantStay)],
                    ...(tenant.tenantStay === "DAILY"
                      ? ([
                          ["No. of Days", String(tenant.noOfDays ?? 0)],
                          ["Amount / Day", `₹${tenant.amountPerDay ?? 0}`],
                          ["Current EB Reading", String(tenant.joinReading ?? 0)],
                          ...(showAcReadings &&
                          allRooms.find((r) => r.id === tenant.roomId)?.hostelType === "AC"
                            ? ([
                                ["Current AC EB Reading", String(tenant.acJoinReading ?? 0)],
                              ] as [string, string][])
                            : ([] as [string, string][])),
                          ["Advance EB Amount", `₹${tenant.ebAmount ?? 0}`],
                          ["Total Amount", `₹${tenant.totalAmount ?? 0}`],
                        ] as [string, string][])
                      : ([
                          ["Advance", `₹${tenant.advance ?? 0}`],
                          [
                            "Registration Fees",
                            `₹${(tenant as { registrationFees?: number }).registrationFees ?? 0}`,
                          ],
                          ["Monthly Rent", `₹${tenant.monthlyRent ?? 0}`],
                        ] as [string, string][])),
                    ["Pending Amount", `₹${tenant.pendingAmount ?? 0}`],
                    ["Status", statusLabel(tenant.status)],
                    ["Check-in", tenant.checkInDate],
                    ["Check-out", tenant.checkOutDate ?? "-"],
                  ] as [string, string][]
                ).map(([label, val]) => (
                  <div key={label} className="min-w-0">
                    <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      {label}
                    </div>
                    <div className="font-medium text-slate-900 break-words">{val || "-"}</div>
                  </div>
                ))}
              </div>
              {tenant.idProofDocument ? (
                <p className="flex items-center gap-1">
                  <span className="font-medium">ID Document:</span>{" "}
                  <a
                    href={`${getApiOrigin()}${tenant.idProofDocument}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-700 underline flex items-center gap-1"
                  >
                    <FileText className="h-3 w-3 shrink-0" /> View / Download
                  </a>
                </p>
              ) : (
                <p className="text-muted-foreground text-xs">No ID document uploaded</p>
              )}

              {tenant.checkoutStatus && tenant.checkoutRequestDate && (
                <div className="mt-1 rounded-lg border border-indigo-300 bg-indigo-50 p-3 text-xs text-indigo-800 space-y-1">
                  <p className="font-semibold flex items-center gap-1">
                    <CalendarClock className="h-3 w-3 shrink-0" /> {tenant.checkoutStatusLabel}
                  </p>
                  <p>Notice submitted: {tenant.checkoutRequestDate}</p>
                  <p>Expected checkout date: {tenant.noticePeriodEndDate ?? "-"}</p>
                  {tenant.checkoutStatus !== "CHECKED_OUT" && (
                    <p>Days remaining: {tenant.remainingNoticeDays ?? "-"}</p>
                  )}
                  {tenant.noticeNote && <p>Note: {tenant.noticeNote}</p>}
                </div>
              )}
              {tenant.status === "Absconded" && (
                <div className="mt-1 rounded-lg border border-orange-300 bg-orange-50 p-3 text-xs text-orange-800 space-y-1">
                  <p className="font-semibold flex items-center gap-1">
                    <ShieldX className="h-3 w-3 shrink-0" /> This tenant is marked Absconded
                  </p>
                </div>
              )}
              {tenant.status === "PENDING" && (
                <div className="mt-1 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 space-y-1">
                  <p className="font-semibold flex items-center gap-1">
                    <ClipboardCheck className="h-3 w-3 shrink-0" /> Awaiting room/bed allocation
                    and approval
                  </p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" className="rounded-lg" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MarkAbscondedDialog({
  open,
  onOpenChange,
  target,
  reason,
  onReasonChange,
  roomNo,
  bedNo,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: Tenant | null;
  reason: string;
  onReasonChange: (v: string) => void;
  roomNo: (roomId?: number) => string;
  bedNo: (bedId?: number) => string | number;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-orange-700">
            <ShieldX className="h-5 w-5 shrink-0" /> Mark as Absconded
          </DialogTitle>
          <DialogDescription>
            Use this when a tenant has vacated the bed without giving notice. The bed will be freed
            and a fraud flag will be set on this tenant so other branches are warned on re-check-in.
          </DialogDescription>
        </DialogHeader>
        {target && (
          <div className="space-y-3">
            <p className="text-sm font-medium">
              Tenant: <span className="text-foreground">{target.name}</span> · Room{" "}
              {target.roomNumber ?? roomNo(target.roomId)} · Bed{" "}
              {target.bedNumber ?? bedNo(target.bedId)}
            </p>
            {target.checkoutStatus && (
              <p className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg px-3 py-2">
                This tenant has an open checkout notice ({target.checkoutStatusLabel}). Marking them
                absconded will cancel that notice.
              </p>
            )}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Reason (optional — defaults to &quot;left without notice&quot;)
              </label>
              <Input
                aria-label="Absconded reason"
                className="rounded-lg"
                placeholder="e.g. Bed found empty on 15 Jun, tenant unreachable"
                value={reason}
                onChange={(e) => onReasonChange(e.target.value)}
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" className="rounded-lg" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="destructive" className="rounded-lg" onClick={onConfirm}>
            Confirm — Mark Absconded
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ChangeAbscondedStatusDialog({
  open,
  onOpenChange,
  target,
  status,
  onStatusChange,
  note,
  onNoteChange,
  resolving,
  roomNo,
  bedNo,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: Tenant | null;
  status: "" | "ACTIVE" | "CHECKED_OUT";
  onStatusChange: (v: "ACTIVE" | "CHECKED_OUT") => void;
  note: string;
  onNoteChange: (v: string) => void;
  resolving: boolean;
  roomNo: (roomId?: number) => string;
  bedNo: (bedId?: number) => string | number;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-2xl [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-green-700">
            <RotateCcw className="h-5 w-5 shrink-0" /> Change Absconded Status
          </DialogTitle>
          <DialogDescription>
            Active puts the tenant back into their previous bed (it must still be free). Checked Out
            closes the stay without any bed change.
          </DialogDescription>
        </DialogHeader>
        {target && (
          <div className="space-y-3">
            <p className="text-sm font-medium">
              Tenant: <span className="text-foreground">{target.name}</span> · Room{" "}
              {target.roomNumber ?? roomNo(target.roomId)} · Bed{" "}
              {target.bedNumber ?? bedNo(target.bedId)}
            </p>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">New status *</label>
              <Select
                value={status}
                onValueChange={(v) => onStatusChange(v as "ACTIVE" | "CHECKED_OUT")}
              >
                <SelectTrigger aria-label="New status" className="rounded-lg">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active (tenant returned)</SelectItem>
                  <SelectItem value="CHECKED_OUT">Checked Out</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Note (optional)</label>
              <Input
                aria-label="Status change note"
                className="rounded-lg"
                placeholder="e.g. Cleared pending dues on 19 Nov"
                value={note}
                onChange={(e) => onNoteChange(e.target.value)}
              />
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            className="rounded-lg"
            onClick={() => onOpenChange(false)}
            disabled={resolving}
          >
            Cancel
          </Button>
          <Button className="rounded-lg" onClick={onConfirm} disabled={resolving}>
            {resolving ? "Saving..." : "Update Status"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ApproveAllocateDialog({
  open,
  onOpenChange,
  target,
  form,
  setForm,
  isWarden,
  formBranches,
  rooms,
  beds,
  bedsLoading,
  roomHasFreeBed,
  approveRoomHostelType,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: Tenant | null;
  form: ApproveFormState;
  setForm: Dispatch<SetStateAction<ApproveFormState>>;
  isWarden: boolean;
  formBranches: Branch[];
  rooms: Room[];
  beds: Bed[];
  bedsLoading: boolean;
  roomHasFreeBed: (r: Room) => boolean;
  approveRoomHostelType?: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden">
        <div className="relative max-h-[90vh] overflow-y-auto p-6">
          <CloseButton />
          <DialogHeader>
            <DialogTitle>Approve Tenant</DialogTitle>
            <DialogDescription>
              Assign a room and bed for <span className="font-medium">{target?.name}</span> to
              complete check-in.
              {target?.tenantStay === "DAILY" && (
                <span className="block mt-1 text-amber-700">
                  This tenant is a Daily-stay check-in — their days/rate/advance EB amount were
                  captured at submission and are not edited here; only room, bed and advance are set
                  on approval.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Branch</label>
                <Select
                  value={form.branchId ? String(form.branchId) : ""}
                  disabled={isWarden}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, branchId: Number(v), roomId: "", bedId: "" }))
                  }
                >
                  <SelectTrigger aria-label="Branch" className="rounded-lg">
                    <SelectValue placeholder="Branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {formBranches.map((b) => (
                      <SelectItem key={getBranchRawId(b)} value={String(getBranchRawId(b))}>
                        {getBranchDisplayName(b)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Room</label>
                <Select
                  value={form.roomId ? String(form.roomId) : ""}
                  disabled={!form.branchId}
                  onValueChange={(v) => setForm((f) => ({ ...f, roomId: Number(v), bedId: "" }))}
                >
                  <SelectTrigger aria-label="Room" className="rounded-lg">
                    <SelectValue placeholder={form.branchId ? "Room" : "Select branch first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms
                      .filter((r) => Number(getRoomUnitId(r)) === Number(form.branchId))
                      .filter(roomHasFreeBed)
                      .map((r) => (
                        <SelectItem key={r.id} value={String(r.id)}>
                          {r.roomNumber}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Bed</label>
                <Select
                  value={form.bedId ? String(form.bedId) : ""}
                  disabled={!form.roomId}
                  onValueChange={(v) => setForm((f) => ({ ...f, bedId: Number(v) }))}
                >
                  <SelectTrigger aria-label="Bed" className="rounded-lg">
                    <SelectValue placeholder={form.roomId ? "Bed" : "Select room first"} />
                  </SelectTrigger>
                  <SelectContent>
                    {beds
                      .filter((b) => Number(b.roomId) === Number(form.roomId) && !isBedOccupied(b))
                      .map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          Bed {b.bedNumber}
                        </SelectItem>
                      ))}
                    {form.roomId &&
                      beds.filter(
                        (b) => Number(b.roomId) === Number(form.roomId) && !isBedOccupied(b)
                      ).length === 0 && (
                        <div className="px-3 py-2 text-sm text-muted-foreground">
                          {bedsLoading ? "Loading beds…" : "No available beds in this room"}
                        </div>
                      )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Advance</label>
                <Input
                  aria-label="Advance"
                  className="rounded-lg"
                  type="number"
                  value={form.advance}
                  onChange={(e) => setForm((f) => ({ ...f, advance: e.target.value }))}
                />
              </div>
            </div>

            {target?.tenantStay !== "DAILY" && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Registration Fees
                    </label>
                    <Input
                      aria-label="Registration fees"
                      className="rounded-lg"
                      type="number"
                      placeholder="Registration Fees"
                      value={form.registrationFees}
                      onChange={(e) => setForm((f) => ({ ...f, registrationFees: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Monthly Rent
                    </label>
                    <Input
                      aria-label="Monthly rent"
                      className="rounded-lg"
                      type="number"
                      value={form.monthlyRent}
                      onChange={(e) => setForm((f) => ({ ...f, monthlyRent: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-muted-foreground">
                      Join EB Reading
                    </label>
                    <Input
                      aria-label="Join EB reading"
                      className="rounded-lg"
                      type="number"
                      value={form.joinReading}
                      onChange={(e) => setForm((f) => ({ ...f, joinReading: e.target.value }))}
                    />
                  </div>
                  {approveRoomHostelType === "AC" ? (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">
                        AC Join Reading
                      </label>
                      <Input
                        aria-label="AC join reading"
                        className="rounded-lg"
                        type="number"
                        value={form.acJoinReading}
                        onChange={(e) => setForm((f) => ({ ...f, acJoinReading: e.target.value }))}
                      />
                    </div>
                  ) : (
                    <div />
                  )}
                </div>
              </>
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" className="rounded-lg" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button className="rounded-lg" onClick={onConfirm}>
              Approve &amp; Check-In
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TransferRoomDialog({
  open,
  onOpenChange,
  target,
  form,
  setForm,
  errors,
  setErrors,
  roomSearch,
  setRoomSearch,
  roomOptions,
  allRooms,
  beds,
  bedsLoading,
  transferRoomHostelType,
  submitting,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: Tenant | null;
  form: TransferFormState;
  setForm: Dispatch<SetStateAction<TransferFormState>>;
  errors: Record<string, string>;
  setErrors: Dispatch<SetStateAction<Record<string, string>>>;
  roomSearch: string;
  setRoomSearch: (v: string) => void;
  roomOptions: Room[];
  allRooms: Room[];
  beds: Bed[];
  bedsLoading: boolean;
  transferRoomHostelType?: string;
  submitting: boolean;
  onConfirm: () => void;
}) {
  const bedLabel =
    target?.bedNumber ?? beds.find((bd) => bd.id === target?.bedId)?.bedNumber;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden">
        <div className="relative max-h-[90vh] overflow-y-auto p-6">
          <CloseButton />
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeftRight className="h-5 w-5 shrink-0" /> Transfer Room / Bed
            </DialogTitle>
            <DialogDescription>
              Move <span className="font-medium">{target?.name}</span> to a new room and bed. Their
              previous room, bed, rent and EB history are preserved.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 grid grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs font-medium text-muted-foreground">Current Room</div>
                <div className="font-medium">
                  {target?.roomNumber ??
                    allRooms.find((r) => r.id === target?.roomId)?.roomNumber ??
                    "-"}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-muted-foreground">Current Bed</div>
                <div className="font-medium">{bedLabel != null ? `Bed ${bedLabel}` : "-"}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs font-medium text-muted-foreground">Current Rent</div>
                <div className="font-medium">₹{target?.monthlyRent ?? "-"}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">New Room *</label>
                <Select
                  value={form.roomId ? String(form.roomId) : ""}
                  onValueChange={(v) => {
                    setForm((f) => ({ ...f, roomId: Number(v), bedId: "" }));
                    setRoomSearch("");
                    setErrors((prev) => ({ ...prev, roomId: "" }));
                  }}
                  onOpenChange={(o) => {
                    if (!o) setRoomSearch("");
                  }}
                >
                  <SelectTrigger aria-label="New room" className="rounded-lg">
                    <SelectValue placeholder="Select room" />
                  </SelectTrigger>
                  <SelectContent>
                    <div className="px-2 py-1.5 sticky top-0 bg-background z-10">
                      <Input
                        aria-label="Search room"
                        placeholder="Search room..."
                        value={roomSearch}
                        onChange={(e) => setRoomSearch(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        className="h-8 text-sm rounded-lg"
                        autoFocus
                      />
                    </div>
                    {roomOptions.map((r) => (
                      <SelectItem key={r.id} value={String(r.id)}>
                        {r.roomNumber}
                      </SelectItem>
                    ))}
                    {roomOptions.length === 0 && (
                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        {roomSearch.trim() ? "No rooms found" : "No rooms with available beds"}
                      </div>
                    )}
                  </SelectContent>
                </Select>
                {errors.roomId && <p className="text-xs text-red-600">{errors.roomId}</p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">New Bed *</label>
                <Select
                  value={form.bedId ? String(form.bedId) : ""}
                  disabled={!form.roomId}
                  onValueChange={(v) => setForm((f) => ({ ...f, bedId: Number(v) }))}
                >
                  <SelectTrigger aria-label="New bed" className="rounded-lg">
                    <SelectValue
                      placeholder={
                        form.roomId
                          ? bedsLoading
                            ? "Loading beds…"
                            : "Select bed"
                          : "Select room first"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {beds
                      .filter(
                        (b) =>
                          Number(b.roomId) === Number(form.roomId) &&
                          (!isBedOccupied(b) || Number(b.id) === Number(target?.bedId))
                      )
                      .map((b) => (
                        <SelectItem key={b.id} value={String(b.id)}>
                          Bed {b.bedNumber}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                {errors.bedId && <p className="text-xs text-red-600">{errors.bedId}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">New Rent *</label>
                <Input
                  aria-label="New rent"
                  className="rounded-lg"
                  type="number"
                  value={form.newRent}
                  onChange={(e) => setForm((f) => ({ ...f, newRent: e.target.value }))}
                />
                {errors.newRent && <p className="text-xs text-red-600">{errors.newRent}</p>}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Effective Date *
                </label>
                <Input
                  aria-label="Effective date"
                  className="rounded-lg"
                  type="date"
                  value={form.effectiveDate}
                  onChange={(e) => setForm((f) => ({ ...f, effectiveDate: e.target.value }))}
                />
                {errors.effectiveDate && (
                  <p className="text-xs text-red-600">{errors.effectiveDate}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Today or earlier applies immediately. A future date is scheduled and applied
                  automatically.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Reason / Notes</label>
              <Textarea
                aria-label="Reason or notes"
                className="rounded-lg"
                rows={2}
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                placeholder="Optional — e.g. requested a quieter room"
              />
            </div>

            <details className="rounded-lg border border-slate-200 p-3">
              <summary className="text-xs font-medium text-muted-foreground cursor-pointer select-none">
                Meter readings (optional — improves EB billing accuracy)
              </summary>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    Old Room Final Reading
                  </label>
                  <Input
                    aria-label="Old room final reading"
                    className="rounded-lg"
                    type="number"
                    value={form.oldRoomFinalReading}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, oldRoomFinalReading: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">
                    New Room Join Reading
                  </label>
                  <Input
                    aria-label="New room join reading"
                    className="rounded-lg"
                    type="number"
                    value={form.newRoomJoinReading}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, newRoomJoinReading: e.target.value }))
                    }
                  />
                </div>
                {transferRoomHostelType === "AC" && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">
                        Old Room AC Final Reading
                      </label>
                      <Input
                        aria-label="Old room AC final reading"
                        className="rounded-lg"
                        type="number"
                        value={form.oldRoomAcFinalReading}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, oldRoomAcFinalReading: e.target.value }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-muted-foreground">
                        New Room AC Join Reading
                      </label>
                      <Input
                        aria-label="New room AC join reading"
                        className="rounded-lg"
                        type="number"
                        value={form.newRoomAcJoinReading}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, newRoomAcJoinReading: e.target.value }))
                        }
                      />
                      {errors.newRoomAcJoinReading && (
                        <p className="text-xs text-red-600">{errors.newRoomAcJoinReading}</p>
                      )}
                    </div>
                  </>
                )}
              </div>
            </details>
          </div>

          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              className="rounded-lg"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button className="rounded-lg" onClick={onConfirm} disabled={submitting}>
              {submitting ? "Transferring..." : "Transfer Tenant"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TransferHistoryDialog({
  open,
  onOpenChange,
  target,
  loading,
  list,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: Tenant | null;
  loading: boolean;
  list: TenantTransferResponse[];
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[80vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden">
        <div className="relative max-h-[80vh] overflow-y-auto p-6">
          <CloseButton />
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <History className="h-5 w-5 shrink-0" /> Transfer History
            </DialogTitle>
            <DialogDescription>
              Room/bed transfer history for <span className="font-medium">{target?.name}</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-3">
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading...</p>
            ) : list.length === 0 ? (
              <p className="text-sm text-muted-foreground">No room/bed transfers on record.</p>
            ) : (
              list.map((h) => (
                <div key={h.id} className="rounded-lg border border-slate-200 p-3 text-sm space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">
                      Room {h.previousRoomNumber ?? "-"} (Bed {h.previousBedNumber ?? "-"}){" "}
                      <ArrowLeftRight
                        className="inline h-3.5 w-3.5 mx-1 shrink-0"
                        aria-hidden="true"
                      />{" "}
                      Room {h.newRoomNumber ?? "-"} (Bed {h.newBedNumber ?? "-"})
                    </div>
                    <span
                      className={`tn-status-badge ${
                        h.status === "COMPLETED"
                          ? "active"
                          : h.status === "PENDING"
                            ? "notice"
                            : "checkedout"
                      }`}
                    >
                      {h.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>Previous Rent: ₹{h.previousRent ?? "-"}</div>
                    <div>New Rent: ₹{h.newRent ?? "-"}</div>
                    <div>Effective Date: {h.effectiveDate}</div>
                    <div>Requested On: {h.transferDate}</div>
                  </div>
                  {h.reason && <div className="text-xs text-slate-600">Reason: {h.reason}</div>}
                </div>
              ))
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" className="rounded-lg" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ExcelImportConfirmDialog({
  open,
  dupList,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  dupList: string[];
  onCancel: () => void;
  onConfirm: (overwrite: boolean) => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) onCancel();
      }}
    >
      <DialogContent className="sm:max-w-[520px] rounded-2xl [&>button]:hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-amber-700">
            <AlertTriangle className="h-5 w-5 shrink-0" /> Tenants already saved
          </DialogTitle>
          <DialogDescription>
            {dupList.length} tenant(s) in this file already exist (matched by phone number). Do you
            want to save them again as updated records?
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-40 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 space-y-0.5">
          {dupList.slice(0, 50).map((d, i) => (
            <p key={i}>{d}</p>
          ))}
          {dupList.length > 50 && (
            <p className="text-slate-500">…and {dupList.length - 50} more</p>
          )}
        </div>

        <div className="text-xs text-slate-600 space-y-1">
          <p>
            <span className="font-semibold">Yes</span> — update the existing tenants and add the
            new ones.
          </p>
          <p>
            <span className="font-semibold">No</span> — add only the new tenants; existing ones are
            left unchanged.
          </p>
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="ghost" className="rounded-lg" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="outline" className="rounded-lg" onClick={() => onConfirm(false)}>
            No
          </Button>
          <Button className="rounded-lg" onClick={() => onConfirm(true)}>
            Yes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ConfirmActionDialog({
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
            variant={state?.danger ? undefined : "default"}
            className={state?.danger ? "tn-delete-confirm-btn rounded-lg" : "rounded-lg"}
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
