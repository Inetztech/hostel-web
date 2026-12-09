import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Pencil, Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import type { Flat, HostelType } from "@/lib/types";

export const idsMatch = (a: unknown, b: unknown): boolean =>
  a != null && b != null && String(a) === String(b);

export function Field({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      <label
        style={{
          fontSize: 11.5,
          fontWeight: 700,
          color: "#64748b",
          letterSpacing: 0.2,
          textTransform: "uppercase",
        }}
      >
        {label}
        {required && <span style={{ color: "#ef4444" }}> *</span>}
      </label>
      {children}
    </div>
  );
}

export function BedCountPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Input
      type="number"
      min={1}
      aria-label="Total beds"
      placeholder="e.g. 2"
      value={value}
      className="rounded-lg"
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
    />
  );
}

export interface FlatAssignmentValue {
  mode: "direct" | "flat";
  flatId: string;
  newFlatNumber: string;
}

export const EMPTY_FLAT_ASSIGNMENT: FlatAssignmentValue = {
  mode: "direct",
  flatId: "",
  newFlatNumber: "",
};

function ExistingFlatPicker({
  flats,
  selectedId,
  onSelect,
  onStartRename,
  onDelete,
}: {
  flats: Flat[];
  selectedId: string;
  onSelect: (id: string) => void;
  onStartRename?: (flat: Flat) => void;
  onDelete?: (flat: Flat) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Flat | null>(null);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handle = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [open]);

  const selectedLabel = flats.find((f) => String(f.id) === selectedId)?.flatNumber;

  const confirmDelete = async () => {
    if (!deleteTarget || !onDelete) return;
    setBusy(true);
    const ok = await onDelete(deleteTarget);
    setBusy(false);
    if (ok) setDeleteTarget(null);
  };

  return (
    <div className="rm-flat-dd" ref={wrapRef}>
      <button
        type="button"
        className="rm-flat-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Existing flat"
        onClick={() => setOpen((o) => !o)}
      >
        <span className={selectedLabel ? "" : "placeholder"}>
          {selectedLabel ?? "Select an existing Flat"}
        </span>
        <ChevronDown size={16} aria-hidden="true" color="#64748b" />
      </button>

      {open && (
        <div className="rm-flat-menu" role="listbox" aria-label="Existing flats">
          {flats.map((f) => {
            const id = String(f.id);
            const isActive = id === selectedId;
            return (
              <div key={id} className={`rm-flat-row ${isActive ? "active" : ""}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  className="rm-flat-opt"
                  onClick={() => {
                    onSelect(id);
                    setOpen(false);
                  }}
                >
                  <span className="rm-flat-check">
                    {isActive && <Check size={14} aria-hidden="true" />}
                  </span>
                  {f.flatNumber}
                </button>
                {onStartRename && (
                  <button
                    type="button"
                    className="rm-flat-act"
                    aria-label={`Rename flat ${f.flatNumber}`}
                    title="Edit flat number"
                    onClick={() => {
                      setOpen(false);
                      onStartRename(f);
                    }}
                  >
                    <Pencil size={14} color="#64748b" aria-hidden="true" />
                  </button>
                )}
                {onDelete && (
                  <button
                    type="button"
                    className="rm-flat-act danger"
                    aria-label={`Delete flat ${f.flatNumber}`}
                    title="Delete flat"
                    onClick={() => {
                      setOpen(false);
                      setDeleteTarget(f);
                    }}
                  >
                    <Trash2 size={14} color="#ef4444" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => {
          if (!v && !busy) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete flat {deleteTarget?.flatNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. A flat that still has rooms in it may not be deletable
              — remove or move its rooms first.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg" disabled={busy}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              className="bg-red-600 hover:bg-red-700 rounded-lg"
            >
              {busy ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function FlatAssignmentField({
  unitId,
  flatsForBranch,
  value,
  onChange,
  allowDirect = true,
  onRenameFlat,
  onDeleteFlat,
}: {
  unitId: string;
  flatsForBranch: Flat[];
  value: FlatAssignmentValue;
  onChange: (v: FlatAssignmentValue) => void;
  allowDirect?: boolean;
  onRenameFlat?: (flat: Flat, newNumber: string) => Promise<boolean>;
  onDeleteFlat?: (flat: Flat) => Promise<boolean>;
}) {
  const [renamingFlat, setRenamingFlat] = useState<Flat | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameBusy, setRenameBusy] = useState(false);

  useEffect(() => {
    if (renamingFlat && !flatsForBranch.some((f) => idsMatch(f.id, renamingFlat.id))) {
      setRenamingFlat(null);
    }
  }, [flatsForBranch, renamingFlat]);

  const startRename = (flat: Flat) => {
    setRenamingFlat(flat);
    setRenameValue(String(flat.flatNumber ?? ""));
  };

  const saveRename = async () => {
    if (!renamingFlat || !onRenameFlat) return;
    setRenameBusy(true);
    const ok = await onRenameFlat(renamingFlat, renameValue);
    setRenameBusy(false);
    if (ok) setRenamingFlat(null);
  };

  const flatPicker = value.mode === "flat" && (
    <div className="rm-flat-pick">
      {flatsForBranch.length > 0 && (
        <Field label="Existing Flat">
          <ExistingFlatPicker
            flats={flatsForBranch}
            selectedId={value.flatId}
            onSelect={(id) => {
              setRenamingFlat(null);
              onChange({ ...value, flatId: id, newFlatNumber: "" });
            }}
            onStartRename={onRenameFlat ? startRename : undefined}
            onDelete={onDeleteFlat}
          />
        </Field>
      )}

      <Field label="New Flat Number">
        {renamingFlat ? (
          <>
            <div style={{ display: "flex", gap: 6 }}>
              <Input
                autoFocus
                aria-label={`New flat number for ${renamingFlat.flatNumber}`}
                value={renameValue}
                className="rounded-lg"
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    saveRename();
                  }
                }}
              />
              <button
                type="button"
                className="rm-flat-act boxed"
                disabled={renameBusy}
                aria-label="Save new flat number"
                title="Save"
                onClick={saveRename}
              >
                <Check size={16} color="#16a34a" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="rm-flat-act boxed"
                disabled={renameBusy}
                aria-label="Cancel rename"
                title="Cancel"
                onClick={() => setRenamingFlat(null)}
              >
                <X size={16} color="#64748b" aria-hidden="true" />
              </button>
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              Renaming flat <strong style={{ color: "#5200FF" }}>{renamingFlat.flatNumber}</strong>{" "}
              — press ✓ to save.
            </div>
          </>
        ) : (
          <Input
            aria-label="New flat number"
            placeholder={
              flatsForBranch.length > 0
                ? "...or type a new Flat Number"
                : "Flat Number (will be created)"
            }
            value={value.newFlatNumber}
            className="rounded-lg"
            onChange={(e) => onChange({ ...value, newFlatNumber: e.target.value, flatId: "" })}
          />
        )}
      </Field>
    </div>
  );

  if (!allowDirect) return <>{flatPicker}</>;

  return (
    <Field label="Room Assignment">
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button
          type="button"
          disabled={!unitId}
          aria-pressed={value.mode === "direct"}
          onClick={() => onChange({ ...EMPTY_FLAT_ASSIGNMENT, mode: "direct" })}
          style={{
            flex: 1,
            padding: "8px 10px",
            borderRadius: 8,
            fontSize: 12.5,
            fontWeight: 600,
            border: value.mode === "direct" ? "1.5px solid #5200FF" : "1px solid #e2e8f0",
            background: value.mode === "direct" ? "#f5f3ff" : "#fff",
            color: value.mode === "direct" ? "#5200FF" : "#475569",
            cursor: unitId ? "pointer" : "not-allowed",
            opacity: unitId ? 1 : 0.5,
          }}
        >
          Direct Room (No Flat)
        </button>
        <button
          type="button"
          disabled={!unitId}
          aria-pressed={value.mode === "flat"}
          onClick={() => onChange({ ...value, mode: "flat" })}
          style={{
            flex: 1,
            padding: "8px 10px",
            borderRadius: 8,
            fontSize: 12.5,
            fontWeight: 600,
            border: value.mode === "flat" ? "1.5px solid #5200FF" : "1px solid #e2e8f0",
            background: value.mode === "flat" ? "#f5f3ff" : "#fff",
            color: value.mode === "flat" ? "#5200FF" : "#475569",
            cursor: unitId ? "pointer" : "not-allowed",
            opacity: unitId ? 1 : 0.5,
          }}
        >
          Assign to Flat
        </button>
      </div>
      {flatPicker}
    </Field>
  );
}

export interface RoomEntryValue {
  key: string;
  suffix: string;
  hostelType: HostelType | "";
  totalBeds: string;
  rentPerBed: string;
}

let roomEntryCounter = 0;
export const blankRoomEntry = (): RoomEntryValue => ({
  key: `entry-${Date.now()}-${roomEntryCounter++}`,
  suffix: "",
  hostelType: "",
  totalBeds: "",
  rentPerBed: "",
});

export const buildRoomNumber = (flatLabel: string, rawSuffix: string): string => {
  const suffix = rawSuffix.trim();
  const label = flatLabel.trim();
  if (!label) return suffix;
  const prefix = `${label}-`;
  if (suffix.toLowerCase().startsWith(prefix.toLowerCase())) return suffix;
  return `${prefix}${suffix}`;
};

export const pillButtonStyle = (active: boolean) =>
  ({
    flex: 1,
    padding: "9px 10px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 600,
    border: active ? "1.5px solid #5200FF" : "1px solid #e2e8f0",
    background: active ? "#f5f3ff" : "#fff",
    color: active ? "#5200FF" : "#475569",
    cursor: "pointer",
    transition: "all 0.15s",
  }) as const;

export function RoomEntryRow({
  entry,
  index,
  flatLabel,
  onChange,
  onRemove,
  canRemove,
}: {
  entry: RoomEntryValue;
  index: number;
  flatLabel: string;
  onChange: (patch: Partial<RoomEntryValue>) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: 12,
        padding: 14,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        background: "#fafafa",
      }}
    >
      {canRemove && (
        <div className="rm-entry-head">
          <span>Room {index + 1}</span>
          <button
            type="button"
            onClick={onRemove}
            title="Remove this room"
            aria-label={`Remove room ${index + 1}`}
            className="rm-entry-remove"
          >
            <Trash2 size={14} color="#ef4444" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="rm-entry-fields">
        <Field label="Room Name" required>
          <Input
            aria-label="Room name"
            placeholder="e.g. HALL, Room-1"
            value={entry.suffix}
            onChange={(e) => onChange({ suffix: e.target.value })}
            className="rounded-lg"
          />
        </Field>

        <Field label="Room Type" required>
          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              aria-pressed={entry.hostelType === "AC"}
              onClick={() => onChange({ hostelType: "AC" })}
              style={pillButtonStyle(entry.hostelType === "AC")}
            >
              AC
            </button>
            <button
              type="button"
              aria-pressed={entry.hostelType === "NON_AC"}
              onClick={() => onChange({ hostelType: "NON_AC" })}
              style={pillButtonStyle(entry.hostelType === "NON_AC")}
            >
              Non-AC
            </button>
          </div>
        </Field>

        <Field label="Total Beds" required>
          <BedCountPicker value={entry.totalBeds} onChange={(v) => onChange({ totalBeds: v })} />
        </Field>

        <Field label="Rent / Bed (Monthly)">
          <Input
            type="number"
            aria-label="Rent per bed, monthly"
            placeholder="e.g. 4500"
            value={entry.rentPerBed}
            className="rounded-lg"
            onChange={(e) => onChange({ rentPerBed: e.target.value })}
          />
        </Field>
      </div>

      {flatLabel && entry.suffix.trim() && (
        <div style={{ fontSize: 11, color: "#64748b" }}>
          Will be created as{" "}
          <strong style={{ color: "#5200FF" }}>{buildRoomNumber(flatLabel, entry.suffix)}</strong>
        </div>
      )}
    </div>
  );
}
