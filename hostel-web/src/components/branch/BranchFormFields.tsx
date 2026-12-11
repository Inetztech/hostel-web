import { STATES, TN_DISTRICTS } from "@/lib/tnLocations";
import { LocationAreaSelect } from "@/components/LocationAreaSelect";
import { SearchableSelect } from "@/components/SearchableSelect";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { BranchForm } from "@/components/branch/branchHelpers";

/** Reusable Add / Edit Branch form fields with State -> District -> Area location cascading. */
export default function BranchFormFields({
  form,
  hostelName,
  onChange,
  idPrefix,
}: {
  form: BranchForm;
  hostelName: string;
  onChange: (f: BranchForm) => void;
  idPrefix: string;
}) {
  const handleStateChange = (value: string) => {
    onChange({ ...form, state: value, district: "", area: "", location: "" });
  };

  const handleDistrictChange = (value: string) => {
    onChange({ ...form, district: value, area: "", location: "" });
  };

  const handleAreaChange = (value: string) => {
    const stateLabel = STATES.find((s) => s.value === form.state)?.label ?? form.state;
    const composed = [value, form.district, stateLabel].filter(Boolean).join(", ");
    onChange({ ...form, area: value, location: composed });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-hostel`} className="text-xs text-muted-foreground">
          Parent Hostel (Managed Backend)
        </Label>
        <Input
          id={`${idPrefix}-hostel`}
          value={hostelName}
          disabled
          className="bg-slate-50 cursor-not-allowed rounded-lg"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-name`}>
          Branch Name <span className="text-red-500">*</span>
        </Label>
        <Input
          id={`${idPrefix}-name`}
          placeholder="e.g. North Wing, Block A"
          value={form.unitName}
          className="rounded-lg"
          onChange={(e) => onChange({ ...form, unitName: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-3 gap-4 branch-form-location-grid">
        <div className="space-y-1.5">
          <Label>State</Label>
          <Select value={form.state} onValueChange={handleStateChange}>
            <SelectTrigger className="rounded-lg" aria-label="State">
              <SelectValue placeholder="Select state" />
            </SelectTrigger>
            <SelectContent>
              {STATES.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>District</Label>
          <SearchableSelect
            value={form.district}
            options={TN_DISTRICTS}
            disabled={!form.state}
            placeholder={!form.state ? "Select state first" : "Search district..."}
            onChange={handleDistrictChange}
          />
        </div>

        <div className="space-y-1.5">
          <Label>
            Location <span className="text-red-500">*</span>
          </Label>
          <LocationAreaSelect
            value={form.area}
            district={form.district}
            stateLabel={STATES.find((s) => s.value === form.state)?.label ?? "Tamil Nadu"}
            disabled={!form.district}
            placeholder={!form.district ? "Select district first" : "Select location"}
            onChange={handleAreaChange}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 branch-form-contact-grid">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-phone`}>
            Contact Phone <span className="text-red-500">*</span>
          </Label>
          <Input
            id={`${idPrefix}-phone`}
            type="tel"
            inputMode="numeric"
            placeholder="Contact Phone (10 digits)"
            value={form.phone}
            maxLength={10}
            className="rounded-lg"
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "");
              onChange({ ...form, phone: val });
            }}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-capacity`}>
            Bed Capacity <span className="text-red-500">*</span>
          </Label>
          <Input
            id={`${idPrefix}-capacity`}
            type="number"
            min={0}
            placeholder="e.g. 20"
            value={form.capacityBeds}
            className="rounded-lg"
            onChange={(e) =>
              onChange({ ...form, capacityBeds: e.target.value.replace(/\D/g, "") })
            }
          />
        </div>
      </div>
    </div>
  );
}
