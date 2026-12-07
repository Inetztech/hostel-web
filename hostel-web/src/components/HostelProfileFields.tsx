// import {
//   ArrowUpDown, Bath, BookOpen, Cctv, Check, Droplets, MapPinned, ParkingCircle,
//   ShieldCheck, Sparkles, UtensilsCrossed, Users, WashingMachine, Wifi, Zap,
//   type LucideIcon,
// } from "lucide-react";
// import { Input } from "@/components/ui/input";

// export type HostelCategory = "LADIES" | "GENTS" | "CO_LIVING";

// export const HOSTEL_AMENITIES: { key: string; label: string; icon: LucideIcon }[] = [
//   { key: "CCTV", label: "CCTV Surveillance", icon: Cctv },
//   { key: "WIFI", label: "Wi-Fi", icon: Wifi },
//   { key: "MEALS", label: "3-Time Meal Food", icon: UtensilsCrossed },
//   { key: "PARKING", label: "Parking Facility", icon: ParkingCircle },
//   { key: "WATER", label: "24/7 Water Supply", icon: Droplets },
//   { key: "SECURITY", label: "24/7 Security", icon: ShieldCheck },
//   { key: "WASHING_MACHINE", label: "Washing Machine", icon: WashingMachine },
//   { key: "POWER_BACKUP", label: "Power Backup", icon: Zap },
//   { key: "HOUSEKEEPING", label: "Housekeeping", icon: Sparkles },
//   { key: "STUDY_AREA", label: "Study Area", icon: BookOpen },
//   { key: "ATTACHED_BATHROOM", label: "Attached Bathroom", icon: Bath },
//   { key: "LIFT", label: "Lift Facility", icon: ArrowUpDown },
// ];

// export const HOSTEL_CATEGORIES: { key: HostelCategory; label: string; symbol?: string; icon?: LucideIcon }[] = [
//   { key: "LADIES", label: "Ladies", symbol: "♀" },
//   { key: "GENTS", label: "Gents", symbol: "♂" },
//   { key: "CO_LIVING", label: "Co-living", icon: Users },
// ];

// export const categoryLabel = (k?: string | null) =>
//   HOSTEL_CATEGORIES.find((c) => c.key === k)?.label ?? "";

// // Same rule as the backend: Google Maps links only (full URLs + short share links).
// export const MAP_URL_RE =
//   /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*$/i;

// export interface HostelProfileForm {
//   description: string;
//   hostelCategory: HostelCategory | "";
//   mapUrl: string;
//   amenities: string[];
// }

// export const emptyProfile = (): HostelProfileForm => ({
//   description: "", hostelCategory: "", mapUrl: "", amenities: [],
// });

// export const toProfileForm = (h?: {
//   description?: string | null; hostelCategory?: string | null;
//   mapUrl?: string | null; amenities?: string[] | null;
// } | null): HostelProfileForm => {
//   if (!h) return emptyProfile();
//   const cat = HOSTEL_CATEGORIES.some((c) => c.key === h.hostelCategory)
//     ? (h.hostelCategory as HostelCategory) : "";
//   return {
//     description: h.description ?? "",
//     hostelCategory: cat,
//     mapUrl: h.mapUrl ?? "",
//     amenities: [...(h.amenities ?? [])],
//   };
// };

// /** Returns an error message, or null when valid. */
// export const validateProfile = (p: HostelProfileForm, requireCategory: boolean): string | null => {
//   if (requireCategory && !p.hostelCategory) return "Select the hostel type: Ladies, Gents or Co-living";
//   if (p.mapUrl.trim() && !MAP_URL_RE.test(p.mapUrl.trim())) {
//     return "Enter a valid Google Maps link (e.g. https://maps.app.goo.gl/...)";
//   }
//   if (p.description.length > 2000) return "Description must be at most 2000 characters";
//   return null;
// };

// /** Fields to merge into the HostelAdminRequest payload. */
// export const profilePayload = (p: HostelProfileForm) => ({
//   description: p.description.trim(),
//   hostelCategory: p.hostelCategory,
//   mapUrl: p.mapUrl.trim(),
//   amenities: p.amenities.join(","),
// });

// const chip = (on: boolean) =>
//   `flex items-center gap-2 rounded-full border px-3 py-2 text-left text-[12.5px] transition-colors ${
//     on ? "border-blue-500 bg-blue-50 text-blue-700"
//        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`;

// export default function HostelProfileFields({
//   idPrefix, value, onChange, disabled, requireCategory,
// }: {
//   idPrefix: string;
//   value: HostelProfileForm;
//   onChange: (next: HostelProfileForm) => void;
//   disabled?: boolean;
//   requireCategory?: boolean;
// }) {
//   const set = (patch: Partial<HostelProfileForm>) => onChange({ ...value, ...patch });
//   const toggle = (k: string) =>
//     set({ amenities: value.amenities.includes(k)
//       ? value.amenities.filter((x) => x !== k)
//       : [...value.amenities, k] });

//   return (
//     <div className="h-form-card h-form-card-compact h-bm-card">
//       <div className="h-card-header">
//         <Sparkles size={14} className="text-blue-600" aria-hidden="true" />
//         <span>Hostel Profile (shown on the website)</span>
//       </div>

//       {/* Hostel type */}
//       <div>
//         <div className="h-bm-select-label" id={`${idPrefix}-type-label`}>
//           Hostel Type {requireCategory && <span className="h-bm-req" aria-hidden="true">*</span>}
//         </div>
//         <div role="radiogroup" aria-labelledby={`${idPrefix}-type-label`}
//           className="mt-1 grid grid-cols-3 gap-2">
//           {HOSTEL_CATEGORIES.map(({ key, label, symbol, icon: Icon }) => {
//             const on = value.hostelCategory === key;
//             return (
//               <button key={key} type="button" role="radio" aria-checked={on} disabled={disabled}
//                 onClick={() => set({ hostelCategory: key })}
//                 className={`${chip(on)} justify-center`}>
//                 {Icon
//                   ? <Icon className="h-4 w-4" aria-hidden="true" />
//                   : <span className="text-base leading-none" aria-hidden="true">{symbol}</span>}
//                 {label}
//               </button>
//             );
//           })}
//         </div>
//       </div>

//       {/* Google Maps link */}
//       <div className="h-bm-field">
//         <label htmlFor={`${idPrefix}-map`} className="h-bm-select-label">Google Maps Link</label>
//         <div className="h-card-inputs">
//           <div className="h-full">
//             <Input id={`${idPrefix}-map`} type="url" maxLength={500} disabled={disabled}
//               placeholder="https://maps.app.goo.gl/..."
//               value={value.mapUrl}
//               onChange={(e) => set({ mapUrl: e.target.value })} />
//           </div>
//         </div>
//         <div className="h-bm-field-hint flex items-center gap-1">
//           <MapPinned size={11} aria-hidden="true" /> Only Google Maps links are accepted
//         </div>
//       </div>

//       {/* Description */}
//       <div className="h-bm-field">
//         <label htmlFor={`${idPrefix}-desc`} className="h-bm-select-label">About the Hostel</label>
//         <textarea id={`${idPrefix}-desc`} rows={3} maxLength={2000} disabled={disabled}
//           placeholder="Tell visitors what makes this hostel special"
//           value={value.description}
//           onChange={(e) => set({ description: e.target.value })}
//           className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-50" />
//         <div className="h-bm-field-hint">{value.description.length} / 2000</div>
//       </div>

//       {/* Amenities */}
//       <div>
//         <div className="h-bm-select-label">Facilities &amp; Amenities</div>
//         <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">
//           {HOSTEL_AMENITIES.map(({ key, label, icon: Icon }) => {
//             const on = value.amenities.includes(key);
//             return (
//               <button key={key} type="button" aria-pressed={on} disabled={disabled}
//                 onClick={() => toggle(key)} className={chip(on)}>
//                 <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
//                 <span className="flex-1">{label}</span>
//                 {on && <Check className="h-4 w-4" aria-hidden="true" />}
//               </button>
//             );
//           })}
//         </div>
//       </div>
//     </div>
//   );
// }







































































import {
  ArrowUpDown, Bath, BookOpen, Cctv, Check, Droplets, MapPinned, ParkingCircle,
  ShieldCheck, Sparkles, UtensilsCrossed, Users, WashingMachine, Wifi, Zap,
  type LucideIcon,
} from "lucide-react";
import { Input } from "@/components/ui/input";

export type HostelCategory = "LADIES" | "GENTS" | "CO_LIVING";

export const HOSTEL_AMENITIES: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "CCTV", label: "CCTV Surveillance", icon: Cctv },
  { key: "WIFI", label: "Wi-Fi", icon: Wifi },
  { key: "MEALS", label: "3-Time Meal Food", icon: UtensilsCrossed },
  { key: "PARKING", label: "Parking Facility", icon: ParkingCircle },
  { key: "WATER", label: "24/7 Water Supply", icon: Droplets },
  { key: "SECURITY", label: "24/7 Security", icon: ShieldCheck },
  { key: "WASHING_MACHINE", label: "Washing Machine", icon: WashingMachine },
  { key: "POWER_BACKUP", label: "Power Backup", icon: Zap },
  { key: "HOUSEKEEPING", label: "Housekeeping", icon: Sparkles },
  { key: "STUDY_AREA", label: "Study Area", icon: BookOpen },
  { key: "ATTACHED_BATHROOM", label: "Attached Bathroom", icon: Bath },
  { key: "LIFT", label: "Lift Facility", icon: ArrowUpDown },
];

export const HOSTEL_CATEGORIES: { key: HostelCategory; label: string; symbol?: string; icon?: LucideIcon }[] = [
  { key: "LADIES", label: "Ladies", symbol: "♀" },
  { key: "GENTS", label: "Gents", symbol: "♂" },
  { key: "CO_LIVING", label: "Co-living", icon: Users },
];

export const categoryLabel = (k?: string | null) =>
  HOSTEL_CATEGORIES.find((c) => c.key === k)?.label ?? "";

// Same rule as the backend: Google Maps links only (full URLs + short share links).
export const MAP_URL_RE =
  /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*$/i;

export interface HostelProfileForm {
  description: string;
  hostelCategory: HostelCategory | "";
  mapUrl: string;
  amenities: string[];
}

export const emptyProfile = (): HostelProfileForm => ({
  description: "", hostelCategory: "", mapUrl: "", amenities: [],
});

export const toProfileForm = (h?: {
  description?: string | null; hostelCategory?: string | null;
  mapUrl?: string | null; amenities?: string[] | null;
} | null): HostelProfileForm => {
  if (!h) return emptyProfile();
  const cat = HOSTEL_CATEGORIES.some((c) => c.key === h.hostelCategory)
    ? (h.hostelCategory as HostelCategory) : "";
  return {
    description: h.description ?? "",
    hostelCategory: cat,
    mapUrl: h.mapUrl ?? "",
    amenities: [...(h.amenities ?? [])],
  };
};

/** Returns an error message, or null when valid. */
export const validateProfile = (p: HostelProfileForm, requireCategory: boolean): string | null => {
  if (requireCategory && !p.hostelCategory) return "Select the hostel type: Ladies, Gents or Co-living";
  if (p.mapUrl.trim() && !MAP_URL_RE.test(p.mapUrl.trim())) {
    return "Enter a valid Google Maps link (e.g. https://maps.app.goo.gl/...)";
  }
  if (p.description.length > 2000) return "Description must be at most 2000 characters";
  return null;
};

/** Fields to merge into the HostelAdminRequest payload. */
export const profilePayload = (p: HostelProfileForm) => ({
  description: p.description.trim(),
  hostelCategory: p.hostelCategory,
  mapUrl: p.mapUrl.trim(),
  amenities: p.amenities.join(","),
});

const chip = (on: boolean) =>
  `flex items-center gap-2 rounded-full border px-3 py-2 text-left text-[12.5px] transition-colors ${
    on ? "border-blue-500 bg-blue-50 text-blue-700"
       : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`;

interface ProfileFieldsProps {
  idPrefix: string;
  value: HostelProfileForm;
  onChange: (next: HostelProfileForm) => void;
  disabled?: boolean;
  requireCategory?: boolean;
}

/* ------------------------------------------------------------------ */
/* PAGE 1 block: Hostel Type + Google Maps Link + About the Hostel     */
/* ------------------------------------------------------------------ */
export default function HostelProfileFields({
  idPrefix, value, onChange, disabled, requireCategory,
}: ProfileFieldsProps) {
  const set = (patch: Partial<HostelProfileForm>) => onChange({ ...value, ...patch });

  return (
    <div className="h-form-card h-form-card-compact h-bm-card">
      <div className="h-card-header">
        <Sparkles size={14} className="text-blue-600" aria-hidden="true" />
        <span>Hostel Profile (shown on the website)</span>
      </div>

      {/* Hostel type */}
      <div>
        <div className="h-bm-select-label" id={`${idPrefix}-type-label`}>
          Hostel Type {requireCategory && <span className="h-bm-req" aria-hidden="true">*</span>}
        </div>
        <div role="radiogroup" aria-labelledby={`${idPrefix}-type-label`}
          className="mt-1 grid grid-cols-3 gap-2">
          {HOSTEL_CATEGORIES.map(({ key, label, symbol, icon: Icon }) => {
            const on = value.hostelCategory === key;
            return (
              <button key={key} type="button" role="radio" aria-checked={on} disabled={disabled}
                onClick={() => set({ hostelCategory: key })}
                className={`${chip(on)} justify-center`}>
                {Icon
                  ? <Icon className="h-4 w-4" aria-hidden="true" />
                  : <span className="text-base leading-none" aria-hidden="true">{symbol}</span>}
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Google Maps link */}
      <div className="h-bm-field">
        <label htmlFor={`${idPrefix}-map`} className="h-bm-select-label">Google Maps Link</label>
        <div className="h-card-inputs">
          <div className="h-full">
            <Input id={`${idPrefix}-map`} type="url" maxLength={500} disabled={disabled}
              placeholder="https://maps.app.goo.gl/..."
              value={value.mapUrl}
              onChange={(e) => set({ mapUrl: e.target.value })} />
          </div>
        </div>
        <div className="h-bm-field-hint flex items-center gap-1">
          <MapPinned size={11} aria-hidden="true" /> Only Google Maps links are accepted
        </div>
      </div>

      {/* Description */}
      <div className="h-bm-field">
        <label htmlFor={`${idPrefix}-desc`} className="h-bm-select-label">About the Hostel</label>
        <textarea id={`${idPrefix}-desc`} rows={3} maxLength={2000} disabled={disabled}
          placeholder="Tell visitors what makes this hostel special"
          value={value.description}
          onChange={(e) => set({ description: e.target.value })}
          className="w-full resize-y rounded-2xl border border-slate-200 bg-white px-3 py-2 text-[12.5px] outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:opacity-50" />
        <div className="h-bm-field-hint">{value.description.length} / 2000</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PAGE 2 block: Facilities & Amenities                                */
/* ------------------------------------------------------------------ */
export function HostelAmenitiesFields({
  value, onChange, disabled,
}: Omit<ProfileFieldsProps, "idPrefix" | "requireCategory">) {
  const toggle = (k: string) =>
    onChange({
      ...value,
      amenities: value.amenities.includes(k)
        ? value.amenities.filter((x) => x !== k)
        : [...value.amenities, k],
    });

  return (
    <div className="h-form-card h-form-card-compact h-bm-card">
      <div className="h-card-header">
        <Check size={14} className="text-blue-600" aria-hidden="true" />
        <span>Facilities &amp; Amenities</span>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {HOSTEL_AMENITIES.map(({ key, label, icon: Icon }) => {
          const on = value.amenities.includes(key);
          return (
            <button key={key} type="button" aria-pressed={on} disabled={disabled}
              onClick={() => toggle(key)} className={chip(on)}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {on && <Check className="h-4 w-4" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}