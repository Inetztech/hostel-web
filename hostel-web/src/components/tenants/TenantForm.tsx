import { useRef, useState } from "react";
import { CalendarDays, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { extractTenantDocument } from "@/lib/store";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Bed, Branch, FraudCheckResponse, Room, Tenant, TenantStay } from "@/lib/types";
import FraudCard from "@/components/tenants/TenantFraudCard";
import {
  IdProofUploadField,
  TenantPhotoUploadField,
} from "@/components/tenants/TenantUploadFields";
import {
  computeDailyTotal,
  dataUrlToFile,
  FormAction,
  FormState,
  getBranchDisplayName,
  getBranchRawId,
  getRoomUnitId,
  getRoomUnitName,
  ID_PROOF_TYPE_LIST,
  isBedOccupied,
  PHONE_LENGTH,
  roomFreeBeds,
  sanitizePhoneInput,
} from "@/components/tenants/tenantHelpers";

interface TenantFormProps {
  form: FormState;
  dispatch: React.Dispatch<FormAction>;
  rooms: Room[];
  beds: Bed[];
  branches: Branch[];
  editTenant?: Tenant | null;
  existingDoc?: string | null;
  existingPhoto?: string | null;
  fraudResult?: FraudCheckResponse | null;
  branchLocked?: boolean;
  errors?: Partial<Record<keyof FormState, string>>;
  clearError?: (field: keyof FormState) => void;
  bedsLoading?: boolean;
  showAc?: boolean;
}

/** Shared Add / Edit Tenant form with ID OCR auto-fill, fraud warning, and Monthly/Daily billing blocks. */
export default function TenantForm({
  form,
  dispatch,
  rooms,
  beds,
  branches,
  editTenant,
  existingDoc,
  existingPhoto,
  fraudResult,
  branchLocked,
  errors,
  clearError,
  bedsLoading,
  showAc = true,
}: TenantFormProps) {
  const [roomSearch, setRoomSearch] = useState("");
  const set = (field: keyof FormState) => (value: any) => {
    dispatch({ type: "set", field, value });
    clearError?.(field);
  };

  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrNotes, setOcrNotes] = useState<string[]>([]);
  const formRef = useRef(form);
  formRef.current = form;
  const ocrRunId = useRef(0);

  const handleIdDocChange = async (file: File | null) => {
    set("idProofDoc")(file);
    setOcrNotes([]);
    const runId = ++ocrRunId.current;
    if (!file || editTenant) return;

    setOcrLoading(true);
    try {
      const r = await extractTenantDocument(file, formRef.current.idProofType);
      if (runId !== ocrRunId.current) return;

      const cur = formRef.current;
      const filled: string[] = [];
      if (r.idProofType) {
        set("idProofType")(r.idProofType);
        filled.push("ID type");
      }
      if (r.idProofNumber) {
        set("idProofNumber")(r.idProofNumber);
        filled.push("ID number");
      }
      if (r.fullName && !cur.name.trim()) {
        set("name")(r.fullName);
        filled.push("name");
      }
      if (r.phone && !cur.phone) {
        set("phone")(sanitizePhoneInput(r.phone));
        filled.push("phone");
      }
      if (r.email && !cur.email.trim()) {
        set("email")(r.email);
        filled.push("email");
      }
      if (r.photoDataUrl && !cur.tenantPhoto) {
        const photo = dataUrlToFile(r.photoDataUrl, "tenant-photo.jpg");
        if (photo) {
          set("tenantPhoto")(photo);
          filled.push("photo");
        }
      }

      const notes: string[] = [];
      if (filled.length) {
        notes.push(`Filled from document: ${filled.join(", ")}. Please review before saving.`);
      }
      notes.push(...(r.warnings ?? []));
      setOcrNotes(notes);
    } catch (e: any) {
      if (runId !== ocrRunId.current) return;
      const msg =
        e?.response?.data?.message ||
        "Could not scan the document. Please enter the details manually.";
      setOcrNotes([msg]);
      toast.error(msg);
    } finally {
      if (runId === ocrRunId.current) setOcrLoading(false);
    }
  };

  const err = (field: keyof FormState) => errors?.[field];
  const errCls = (field: keyof FormState) =>
    err(field) ? "border-red-500 focus-visible:ring-red-400" : "";
  const FieldError = ({ field }: { field: keyof FormState }) =>
    err(field) ? <p className="text-[11px] text-red-600 mt-0.5">{err(field)}</p> : null;

  const isAC = showAc && rooms.find((r) => r.id === Number(form.roomId))?.hostelType === "AC";
  const alreadyHasLogin = !!(editTenant && ((editTenant as any).userId || (editTenant as any).user));

  const selectedBranchObj = branches.find(
    (b) => Number(getBranchRawId(b)) === Number(form.branchId)
  );
  const selectedBranchName = getBranchDisplayName(selectedBranchObj).trim().toLowerCase();

  const roomsById = form.branchId
    ? rooms.filter((r) => Number(getRoomUnitId(r)) === Number(form.branchId))
    : [];

  const branchScopedRooms =
    roomsById.length > 0 || !selectedBranchName
      ? roomsById
      : rooms.filter((r) => getRoomUnitName(r).trim().toLowerCase() === selectedBranchName);

  const roomHasAvailableBed = (room: Room) => {
    if (editTenant && Number(room.id) === Number(editTenant.roomId)) return true;
    const free = roomFreeBeds(room);
    if (free != null) return free > 0;
    const roomBeds = beds.filter((b) => Number(b.roomId) === Number(room.id));
    if (roomBeds.length === 0) return true;
    return roomBeds.some((b) => !isBedOccupied(b));
  };

  const availableRooms = branchScopedRooms.filter(roomHasAvailableBed);

  const bedsInRoomMap = new Map<number, Bed>();
  for (const b of beds) {
    if (Number(b.roomId) !== Number(form.roomId)) continue;
    bedsInRoomMap.set(Number(b.id), b);
  }
  const availableBeds = [...bedsInRoomMap.values()].filter(
    (b) => !isBedOccupied(b) || Number(b.id) === Number(editTenant?.bedId)
  );

  const isDaily = form.tenantStay === "DAILY";
  const isMonthly = form.tenantStay === "MONTHLY";
  const dailyTotal = computeDailyTotal(form.noOfDays, form.amountPerDay, form.ebAmount);
  const blackInput = "rounded-lg text-black";

  const pendingField = (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">Pending Amount (₹)</label>
      <Input
        aria-label="Pending amount"
        className={`${blackInput} ${errCls("pendingAmount")}`}
        type="number"
        inputMode="numeric"
        min="0"
        step="1"
        placeholder="Pending Amount"
        value={form.pendingAmount}
        onChange={(e) => set("pendingAmount")(e.target.value)}
      />
      <FieldError field="pendingAmount" />
    </div>
  );

  const checkInField = (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">Check-in Date</label>
      <Input
        aria-label="Check-in date"
        className={blackInput}
        type="date"
        value={form.checkInDate}
        onChange={(e) => set("checkInDate")(e.target.value)}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      {fraudResult && (
        <FraudCard fraud={fraudResult} tenantName={form.name} tenantPhone={form.phone} />
      )}

      <IdProofUploadField
        idProofDoc={form.idProofDoc}
        existing={existingDoc}
        onChange={handleIdDocChange}
      />
      {ocrLoading && (
        <p className="text-xs text-blue-700 flex items-center gap-1.5" role="status">
          <Loader2 className="h-3 w-3 animate-spin shrink-0" aria-hidden="true" /> Reading
          document…
        </p>
      )}
      {!ocrLoading && ocrNotes.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 space-y-0.5">
          {ocrNotes.map((n, i) => (
            <p key={i}>{n}</p>
          ))}
        </div>
      )}

      <TenantPhotoUploadField
        tenantPhoto={form.tenantPhoto}
        existing={existingPhoto}
        onChange={set("tenantPhoto")}
      />

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Name <span className="text-red-600">*</span>
          </label>
          <Input
            aria-label="Name"
            className={`rounded-lg ${errCls("name")}`}
            placeholder="Name"
            value={form.name}
            onChange={(e) => set("name")(e.target.value)}
          />
          <FieldError field="name" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Phone <span className="text-red-600">*</span>
          </label>
          <Input
            aria-label="Phone"
            className={`rounded-lg ${errCls("phone")}`}
            placeholder="Phone (10 digits)"
            value={form.phone}
            inputMode="numeric"
            type="tel"
            maxLength={PHONE_LENGTH}
            onChange={(e) => set("phone")(sanitizePhoneInput(e.target.value))}
            onPaste={(e) => {
              e.preventDefault();
              const pasted = e.clipboardData.getData("text");
              set("phone")(sanitizePhoneInput(form.phone + pasted));
            }}
          />
          <FieldError field="phone" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">Email</label>
          <Input
            aria-label="Email"
            className="rounded-lg"
            placeholder="Email"
            value={form.email}
            onChange={(e) => set("email")(e.target.value)}
          />
        </div>
        <div />
      </div>
      {!alreadyHasLogin && form.email && (
        <p className="text-xs text-muted-foreground -mt-2">
          A login will be created for <span className="font-medium">{form.email}</span> and the
          password will be emailed to them automatically.
        </p>
      )}
      {alreadyHasLogin && (
        <p className="text-xs text-muted-foreground -mt-2">
          This tenant already has a login account. Password resets are handled from the tenant&apos;s
          own profile, not here.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">ID Proof Type</label>
          <Select value={form.idProofType} onValueChange={set("idProofType")}>
            <SelectTrigger
              aria-label="ID proof type"
              className={`rounded-lg ${errCls("idProofType")}`}
            >
              <SelectValue placeholder="ID Proof Type" />
            </SelectTrigger>
            <SelectContent>
              {ID_PROOF_TYPE_LIST.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError field="idProofType" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">ID Proof Number</label>
          <Input
            aria-label="ID proof number"
            className={`rounded-lg ${errCls("idProofNumber")}`}
            placeholder="ID Proof Number"
            value={form.idProofNumber}
            onChange={(e) => set("idProofNumber")(e.target.value)}
          />
          <FieldError field="idProofNumber" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Branch <span className="text-red-600">*</span>
          </label>
          <Select
            value={form.branchId ? String(form.branchId) : ""}
            disabled={branchLocked}
            onValueChange={(v) => {
              set("branchId")(Number(v));
              set("roomId")("");
              set("bedId")("");
              setRoomSearch("");
            }}
          >
            <SelectTrigger aria-label="Branch" className={`rounded-lg ${errCls("branchId")}`}>
              <SelectValue placeholder="Branch" />
            </SelectTrigger>
            <SelectContent>
              {branches.map((b) => (
                <SelectItem key={getBranchRawId(b)} value={String(getBranchRawId(b))}>
                  {getBranchDisplayName(b)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError field="branchId" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Tenant Stay Type <span className="text-red-600">*</span>
          </label>
          <Select value={form.tenantStay} onValueChange={(v) => set("tenantStay")(v as TenantStay)}>
            <SelectTrigger
              aria-label="Tenant stay type"
              className={`rounded-lg ${errCls("tenantStay")}`}
            >
              <SelectValue placeholder="Select Stay Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MONTHLY">Monthly</SelectItem>
              <SelectItem value="DAILY">Daily</SelectItem>
            </SelectContent>
          </Select>
          <FieldError field="tenantStay" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Room <span className="text-red-600">*</span>
          </label>
          <Select
            value={form.roomId ? String(form.roomId) : ""}
            disabled={!form.branchId}
            onValueChange={(v) => {
              const roomIdNum = Number(v);
              set("roomId")(roomIdNum);
              setRoomSearch("");
              const roomBeds = beds.filter((b) => Number(b.roomId) === roomIdNum);
              const firstFreeBed = roomBeds.find(
                (b) => !isBedOccupied(b) || Number(b.id) === Number(editTenant?.bedId)
              );
              set("bedId")(firstFreeBed ? firstFreeBed.id : "");
            }}
          >
            <SelectTrigger aria-label="Room" className={`rounded-lg ${errCls("roomId")}`}>
              <SelectValue placeholder={form.branchId ? "Room" : "Select a branch first"} />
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
              {availableRooms
                .filter((r) => r.roomNumber.toLowerCase().includes(roomSearch.toLowerCase()))
                .map((r) => (
                  <SelectItem key={r.id} value={String(r.id)}>
                    {r.roomNumber}
                  </SelectItem>
                ))}
              {availableRooms.filter((r) =>
                r.roomNumber.toLowerCase().includes(roomSearch.toLowerCase())
              ).length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  No rooms with available beds
                </div>
              )}
            </SelectContent>
          </Select>
          <FieldError field="roomId" />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Bed <span className="text-red-600">*</span>
          </label>
          <Select
            value={form.bedId ? String(form.bedId) : ""}
            disabled={!form.roomId}
            onValueChange={(v) => set("bedId")(Number(v))}
          >
            <SelectTrigger aria-label="Bed" className={`rounded-lg ${errCls("bedId")}`}>
              <SelectValue
                placeholder={
                  form.roomId
                    ? bedsLoading && availableBeds.length === 0
                      ? "Loading beds…"
                      : "Bed"
                    : "Select a room first"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {availableBeds.map((b) => (
                <SelectItem key={b.id} value={String(b.id)}>
                  Bed {b.bedNumber}
                </SelectItem>
              ))}
              {form.roomId && availableBeds.length === 0 && (
                <div className="px-3 py-2 text-sm text-muted-foreground">
                  {bedsLoading ? "Loading beds…" : "No available beds in this room"}
                </div>
              )}
            </SelectContent>
          </Select>
          <FieldError field="bedId" />
        </div>
      </div>

      {!form.tenantStay && (
        <>
          <p className="text-xs text-muted-foreground italic px-1 py-2">
            Select Monthly or Daily above to enter billing details.
          </p>
          <div className="grid grid-cols-2 gap-4">
            {checkInField}
            <div />
          </div>
        </>
      )}

      {isMonthly && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Registration Fees</label>
              <Input
                aria-label="Registration fees"
                className={blackInput}
                type="number"
                placeholder="Registration Fees"
                value={form.registrationFees}
                onChange={(e) => set("registrationFees")(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Advance</label>
              <Input
                aria-label="Advance"
                className={blackInput}
                type="number"
                placeholder="Advance"
                value={form.advance}
                onChange={(e) => set("advance")(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">Rent</label>
              <Input
                aria-label="Rent"
                className={blackInput}
                type="number"
                placeholder="Rent"
                value={form.monthlyRent}
                onChange={(e) => set("monthlyRent")(e.target.value)}
              />
            </div>
            {pendingField}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Current EB Reading
              </label>
              <Input
                aria-label="Current EB reading"
                className={blackInput}
                type="number"
                placeholder="Current EB Reading"
                value={form.currentReading}
                onChange={(e) => set("currentReading")(e.target.value)}
              />
            </div>
            {isAC ? (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Current AC EB Reading
                </label>
                <Input
                  aria-label="Current AC EB reading"
                  className={blackInput}
                  type="number"
                  placeholder="Current AC EB Reading"
                  value={form.acJoinReading}
                  onChange={(e) => set("acJoinReading")(e.target.value)}
                />
              </div>
            ) : (
              <div />
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {checkInField}
            <div />
          </div>
        </>
      )}

      {isDaily && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                No. of Days <span className="text-red-600">*</span>
              </label>
              <Input
                aria-label="Number of days"
                className={`${blackInput} ${errCls("noOfDays")}`}
                type="number"
                placeholder="No. of Days"
                value={form.noOfDays}
                onChange={(e) => set("noOfDays")(e.target.value)}
              />
              <FieldError field="noOfDays" />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Amount / Day <span className="text-red-600">*</span>
              </label>
              <Input
                aria-label="Amount per day"
                className={`${blackInput} ${errCls("amountPerDay")}`}
                type="number"
                placeholder="Amount per Day"
                value={form.amountPerDay}
                onChange={(e) => set("amountPerDay")(e.target.value)}
              />
              <FieldError field="amountPerDay" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {pendingField}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Advance EB Amount (₹)
              </label>
              <Input
                aria-label="Advance EB amount"
                className={blackInput}
                type="number"
                placeholder="Advance EB Amount"
                value={form.ebAmount}
                onChange={(e) => set("ebAmount")(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Collected upfront and added to the total.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Current EB Reading
              </label>
              <Input
                aria-label="Current EB reading"
                className={blackInput}
                type="number"
                placeholder="Current EB Reading"
                value={form.currentReading}
                onChange={(e) => set("currentReading")(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">Meter reading at check-in.</p>
            </div>
            {isAC ? (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Current AC EB Reading
                </label>
                <Input
                  aria-label="Current AC EB reading"
                  className={blackInput}
                  type="number"
                  placeholder="Current AC EB Reading"
                  value={form.acJoinReading}
                  onChange={(e) => set("acJoinReading")(e.target.value)}
                />
              </div>
            ) : (
              <div />
            )}
          </div>

          <div className="rounded-lg border border-input bg-muted/40 px-3 py-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0" /> Total Amount (Days × Rate + Advance
              EB)
            </span>
            <span className="text-sm font-semibold">₹{dailyTotal.toFixed(2)}</span>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {checkInField}
            <div />
          </div>
        </>
      )}
    </div>
  );
}
