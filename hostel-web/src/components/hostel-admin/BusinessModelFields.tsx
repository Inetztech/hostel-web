import type { ComponentProps } from "react";
import { Info, RefreshCw, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import BusinessModelRentBilling, { RENT_CYCLE_OPTIONS } from "@/components/BusinessModelRentBilling";
import type { RentBillingMode } from "@/lib/rentCycle";
import { EbCalculationMode, PropertyType, RentDueMode } from "@/lib/types";
import { BusinessModelForm, sanitizeDecimal } from "@/components/hostel-admin/hostelAdminUtils";

interface BmSelectOption {
  value: string;
  label: string;
  description: string;
}

function BmSelect({
  id,
  label,
  value,
  onValueChange,
  options,
  disabled,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onValueChange: (v: string) => void;
  options: BmSelectOption[];
  disabled?: boolean;
  placeholder?: string;
}) {
  const selected = options.find((o) => o.value === value);
  return (
    <div className="h-bm-field h-bm-select-cell">
      <label htmlFor={id} className="h-bm-select-label">
        {label}{" "}
        <span className="h-bm-req" aria-hidden="true">
          *
        </span>
      </label>
      <div className="h-bm-select">
        <Select value={value} onValueChange={onValueChange} disabled={disabled}>
          <SelectTrigger id={id} className="w-full" aria-label={label}>
            <SelectValue placeholder={placeholder ?? `Select ${label}`} />
          </SelectTrigger>
          <SelectContent>
            {options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {selected && <div className="h-bm-field-hint">{selected.description}</div>}
    </div>
  );
}

function BmField({
  id,
  label,
  prefix,
  hint,
  ...inputProps
}: { id: string; label: string; prefix?: string; hint?: string } & ComponentProps<typeof Input>) {
  return (
    <div className="h-bm-field">
      <label htmlFor={id} className="h-bm-field-label">
        {label}
      </label>
      <div className="h-bm-input-wrap">
        {prefix && (
          <span className="h-bm-prefix" aria-hidden="true">
            {prefix}
          </span>
        )}
        <Input id={id} className={prefix ? "has-prefix" : ""} {...inputProps} />
      </div>
      {hint && <div className="h-bm-field-hint">{hint}</div>}
    </div>
  );
}

const PROPERTY_TYPE_OPTIONS: BmSelectOption[] = [
  { value: "ROOM", label: "Room", description: "Tenant rent cycle, Room EB and rent due" },
  { value: "FLAT", label: "Flat", description: "Tenant rent cycle, Flat EB and rent due" },
];

const ROOM_EB_OPTIONS: BmSelectOption[] = [
  { value: "EXACTLY", label: "Exactly", description: "Use actual EB reading calculation" },
  {
    value: "APPROXIMATE",
    label: "Approximate",
    description: "Room units × EB rate, split by tenant occupancy days",
  },
  {
    value: "FIXED",
    label: "Fixed",
    description: "Fixed amount per room, split by tenant occupancy days",
  },
];

const FLAT_EB_OPTIONS: BmSelectOption[] = [
  { value: "EXACTLY", label: "Exactly", description: "Use actual Flat EB reading calculation" },
  {
    value: "APPROXIMATE",
    label: "Approximate",
    description: "Flat units × EB rate, split by tenant occupancy days",
  },
  {
    value: "FIXED",
    label: "Fixed",
    description: "Fixed amount per flat, split by tenant occupancy days",
  },
];

const RENT_DUE_OPTIONS: BmSelectOption[] = [
  { value: "NO_DUE", label: "No Due", description: "Never add a due amount (Due = ₹0)" },
  { value: "FIXED_DUE", label: "Due / Fixed Due", description: "Fixed amount for each overdue day" },
];

/** Business Model configuration card shared between Add and Edit Hostel dialogs. */
export default function BusinessModelFields({
  idPrefix,
  value,
  onChange,
  disabled,
  status,
}: {
  idPrefix: string;
  value: BusinessModelForm;
  onChange: (next: BusinessModelForm) => void;
  disabled?: boolean;
  status?: "loading" | "error";
}) {
  const set = (patch: Partial<BusinessModelForm>) => onChange({ ...value, ...patch });
  const isRoom = value.propertyType === "ROOM";
  const isFlat = value.propertyType === "FLAT";

  const needsRoomRate = isRoom && value.roomEbMode === "APPROXIMATE";
  const needsRoomFixed = isRoom && value.roomEbMode === "FIXED";
  const needsFlatRate = isFlat && value.flatEbMode === "APPROXIMATE";
  const needsFlatFixed = isFlat && value.flatEbMode === "FIXED";
  const needsEbInput = needsRoomRate || needsRoomFixed || needsFlatRate || needsFlatFixed;
  const needsDueInput = value.rentDueMode === "FIXED_DUE";

  return (
    <div className="h-form-card h-form-card-compact h-bm-card">
      <div className="h-card-header">
        <Zap size={14} className="text-blue-600" aria-hidden="true" />
        <span>Business Model</span>
      </div>

      {status === "loading" && (
        <div className="h-bm-banner" role="status">
          <RefreshCw size={12} className="animate-spin" aria-hidden="true" /> Loading saved business
          model…
        </div>
      )}
      {status === "error" && (
        <div className="h-bm-banner error" role="alert">
          <Info size={12} aria-hidden="true" /> Couldn&apos;t load the saved business model — it
          won&apos;t be changed on save.
        </div>
      )}

      <div className="h-bm-selects">
        <BmSelect
          id={`${idPrefix}-property-type`}
          label="Property Type"
          value={value.propertyType}
          onValueChange={(v) => set({ propertyType: v as PropertyType })}
          options={PROPERTY_TYPE_OPTIONS}
          disabled={disabled}
        />

        <BmSelect
          id={`${idPrefix}-rent-cycle`}
          label="Tenant Rent Cycle"
          value={value.rentBillingMode}
          onValueChange={(v) => set({ rentBillingMode: v as RentBillingMode })}
          options={RENT_CYCLE_OPTIONS}
          disabled={disabled}
        />

        {isFlat ? (
          <BmSelect
            id={`${idPrefix}-flat-eb-mode`}
            label="Flat EB"
            value={value.flatEbMode}
            onValueChange={(v) => set({ flatEbMode: v as EbCalculationMode })}
            options={FLAT_EB_OPTIONS}
            disabled={disabled}
          />
        ) : (
          <BmSelect
            id={`${idPrefix}-room-eb-mode`}
            label={isRoom ? "Room EB" : "EB Calculation"}
            value={value.roomEbMode}
            onValueChange={(v) => set({ roomEbMode: v as EbCalculationMode })}
            options={ROOM_EB_OPTIONS}
            disabled={disabled || !value.propertyType}
            placeholder={isRoom ? "Select Room EB" : "Select Property Type first"}
          />
        )}

        <BmSelect
          id={`${idPrefix}-rent-due-mode`}
          label="Rent Due"
          value={value.rentDueMode}
          onValueChange={(v) => set({ rentDueMode: v as RentDueMode })}
          options={RENT_DUE_OPTIONS}
          disabled={disabled}
        />
      </div>

      {(needsEbInput || needsDueInput) && (
        <div className="h-bm-extra">
          {needsRoomRate && (
            <BmField
              id={`${idPrefix}-room-rate`}
              label="Room EB rate per unit *"
              prefix="₹"
              placeholder="e.g. 8"
              inputMode="decimal"
              disabled={disabled}
              value={value.roomRate}
              onChange={(e) => set({ roomRate: sanitizeDecimal(e.target.value) })}
            />
          )}
          {needsRoomFixed && (
            <BmField
              id={`${idPrefix}-room-fixed`}
              label="Fixed Room EB amount *"
              prefix="₹"
              placeholder="e.g. 600"
              inputMode="decimal"
              disabled={disabled}
              value={value.roomFixed}
              onChange={(e) => set({ roomFixed: sanitizeDecimal(e.target.value) })}
            />
          )}
          {needsFlatRate && (
            <BmField
              id={`${idPrefix}-flat-rate`}
              label="Flat EB rate per unit *"
              prefix="₹"
              placeholder="e.g. 13"
              inputMode="decimal"
              disabled={disabled}
              value={value.flatRate}
              onChange={(e) => set({ flatRate: sanitizeDecimal(e.target.value) })}
            />
          )}
          {needsFlatFixed && (
            <BmField
              id={`${idPrefix}-flat-fixed`}
              label="Fixed Flat EB amount *"
              prefix="₹"
              placeholder="e.g. 3000"
              inputMode="decimal"
              disabled={disabled}
              value={value.flatFixed}
              onChange={(e) => set({ flatFixed: sanitizeDecimal(e.target.value) })}
            />
          )}
          {needsDueInput && (
            <>
              <BmField
                id={`${idPrefix}-due-amount`}
                label="Due amount per day *"
                prefix="₹"
                placeholder="e.g. 100"
                inputMode="decimal"
                disabled={disabled}
                value={value.dueAmount}
                onChange={(e) => set({ dueAmount: sanitizeDecimal(e.target.value) })}
              />
              <BmField
                id={`${idPrefix}-due-day`}
                label="Rent due day (1–28) *"
                hint={
                  value.rentBillingMode === "JOINING_DATE_CYCLE"
                    ? "Not used in Joining-date cycle — rent falls due on each cycle's start date"
                    : "Day of the month rent falls due"
                }
                placeholder="1"
                inputMode="numeric"
                maxLength={2}
                disabled={disabled}
                value={value.dueDay}
                onChange={(e) => set({ dueDay: e.target.value.replace(/\D/g, "") })}
              />
            </>
          )}
        </div>
      )}

      {value.rentBillingMode && (
        <BusinessModelRentBilling idPrefix={`${idPrefix}-billing`} value={value.rentBillingMode} />
      )}
    </div>
  );
}
