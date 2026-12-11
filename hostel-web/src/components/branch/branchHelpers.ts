export interface BranchForm {
  unitName: string;
  state: string;
  district: string;
  area: string;
  location: string;
  phone: string;
  capacityBeds: string;
}

export const EMPTY_FORM: BranchForm = {
  unitName: "",
  state: "",
  district: "",
  area: "",
  location: "",
  phone: "",
  capacityBeds: "",
};

export const COLORS = [
  { color: "#8b5cf6", bg: "#f3e8ff" },
  { color: "#3b82f6", bg: "#eff6ff" },
  { color: "#22c55e", bg: "#dcfce7" },
  { color: "#f97316", bg: "#ffedd5" },
  { color: "#ec4899", bg: "#fce7f3" },
  { color: "#64748b", bg: "#f1f5f9" },
];

export const validateBranchForm = (
  f: BranchForm,
  hostelId: number | null | undefined,
  requireCapacity: boolean = true
): string | null => {
  const name = f.unitName.trim();
  if (!name) return "Branch name required";
  if (name.length < 2 || name.length > 100) {
    return "Unit name must be between 2 and 100 characters";
  }

  const location = f.location.trim();
  if (!location) return "Location is required";
  if (location.length < 2 || location.length > 150) {
    return "Location must be between 2 and 150 characters";
  }

  const phone = f.phone.trim();
  if (!phone) return "Contact phone is required";
  if (!/^[6-9]\d{9}$/.test(phone)) {
    return "Phone must be a 10-digit number";
  }

  if (!hostelId || hostelId < 1) {
    return "No hostel is assigned to your account yet. Ask your Super Admin to assign one.";
  }

  const capacity = f.capacityBeds.trim();
  if (requireCapacity && capacity === "") return "Bed capacity is required";
  if (capacity !== "" && Number(capacity) < 0) {
    return "Capacity beds cannot be negative";
  }

  return null;
};
