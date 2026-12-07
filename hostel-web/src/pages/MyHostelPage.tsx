import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle, ArrowUpRight, Bath, BedDouble, Building2, CheckCircle2, Cctv, Check, Dumbbell, Fingerprint,
  Loader2, MapPin, MapPinned, ParkingCircle, Pencil, Plus, Droplets, ShieldCheck, Sparkles, Trash2, Tv,
  UtensilsCrossed, User, Users, WashingMachine, Wifi, X as XIcon, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";

/* ───────────────────────── Constants ───────────────────────── */

const AMENITIES: { key: string; label: string; icon: LucideIcon }[] = [
  { key: "CCTV", label: "CCTV Surveillance", icon: Cctv },
  { key: "WIFI", label: "Wi-Fi", icon: Wifi },
  { key: "MEALS", label: "3-Time Meal Food", icon: UtensilsCrossed },
  { key: "PARKING", label: "Parking Facility", icon: ParkingCircle },
  { key: "WATER", label: "24/7 Water Supply", icon: Droplets },
  { key: "SECURITY", label: "24/7 Security", icon: ShieldCheck },
  { key: "WASHING_MACHINE", label: "Washing Machine", icon: WashingMachine },
  { key: "HOUSEKEEPING", label: "Housekeeping", icon: Sparkles },
  { key: "ATTACHED_BATHROOM", label: "Attached Bathroom", icon: Bath },
  { key: "TV_ROOM", label: "TV / Common Room", icon: Tv },
  { key: "GYM", label: "Gym", icon: Dumbbell },
  { key: "BIOMETRIC_ENTRY", label: "Biometric Entry", icon: Fingerprint },
];

// Text symbols for Ladies/Gents (no extra icon-library dependency); Co-living uses an icon.
const CATEGORIES: { key: string; label: string; symbol?: string; icon?: LucideIcon }[] = [
  { key: "LADIES", label: "Ladies", symbol: "♀" },
  { key: "GENTS", label: "Gents", symbol: "♂" },
  { key: "CO_LIVING", label: "Co-living", icon: Users },
];

// Accepts Google Maps links only (full URLs and short share links).
const MAP_URL_RE = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*$/i;

const SHARING = [1, 2, 3, 4, 5, 6, 7, 8];
const MAX_PHOTOS = 10;
const MAX_PHOTO_MB = 5;

const inputCls =
  "w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";

// category starts as "" so the dropdown shows "Select room type" first
type RoomCategory = "AC" | "NON_AC";
type RoomRow = { sharingBeds: string; category: RoomCategory | ""; rentPerBed: string; roomCount: string; availableBeds: string };
// sharingBeds and category start empty so each dropdown shows its "Select ..." placeholder first
const newRoom = (): RoomRow => ({ sharingBeds: "", category: "", rentPerBed: "", roomCount: "", availableBeds: "" });

type ListedRoom = {
  sharingBeds: number; category: RoomCategory; rentPerBed: number; roomCount: number; availableBeds: number;
};

type Listed = {
  hostelId: number; hostelName: string; city?: string; address?: string; ownerName?: string; phone?: string | null;
  description?: string | null; amenities?: string[]; totalBeds: number; availableBeds: number;
  hostelCategory?: string | null; mapUrl?: string | null;
  rooms?: ListedRoom[];
};

const EMPTY = { hostelName: "", city: "", address: "", ownerName: "", phone: "", description: "", hostelCategory: "", mapUrl: "" };

/* ───────────────────────── Page ───────────────────────── */

export default function MyHostelPage() {
  const navigate = useNavigate();

  const [listed, setListed] = useState<Listed | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tick, setTick] = useState(0);

  // true while the owner is editing an already-listed hostel
  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState(EMPTY);
  const [rooms, setRooms] = useState<RoomRow[]>([newRoom()]);
  const [amenities, setAmenities] = useState<string[]>([]);
  const [photos, setPhotos] = useState<File[]>([]);
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => () => { previews.forEach((u) => URL.revokeObjectURL(u)); }, [previews]);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setLoadError("");
    api.get("/customer/my-hostel")
      .then((res) => { if (!cancelled) setListed(res.data?.data ?? null); })
      .catch((e) => { if (!cancelled) setLoadError(e?.response?.data?.message || "Could not load your hostel."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [tick]);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const setRoom = (i: number, patch: Partial<RoomRow>) =>
    setRooms((rs) => rs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  const digits = (v: string) => v.replace(/\D/g, "");

  const toggleAmenity = (k: string) =>
    setAmenities((a) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]));

  const addPhotos = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const picked = Array.from(list);
    if (picked.some((f) => !/^image\/(jpeg|jpg|png|webp)$/.test(f.type))) { setError("Only JPG, PNG or WEBP photos are allowed."); return; }
    if (picked.some((f) => f.size > MAX_PHOTO_MB * 1024 * 1024)) { setError(`Each photo must be under ${MAX_PHOTO_MB} MB.`); return; }
    if (photos.length + picked.length > MAX_PHOTOS) { setError(`You can add up to ${MAX_PHOTOS} photos.`); return; }
    setError("");
    setPhotos((p) => [...p, ...picked]);
  };

  const totalBedsOf = (r: RoomRow) => (Number(r.roomCount) || 0) * (Number(r.sharingBeds) || 0);

  /* Fill the form with the saved hostel and switch to edit mode */
  const startEdit = () => {
    if (!listed) return;
    setForm({
      hostelName: listed.hostelName ?? "",
      city: listed.city ?? "",
      address: listed.address ?? "",
      ownerName: listed.ownerName ?? "",
      phone: listed.phone ?? "",
      description: listed.description ?? "",
      hostelCategory: listed.hostelCategory ?? "",
      mapUrl: listed.mapUrl ?? "",
    });
    setAmenities(listed.amenities ?? []);
    setRooms(
      listed.rooms && listed.rooms.length > 0
        ? listed.rooms.map((r) => ({
            sharingBeds: String(r.sharingBeds),
            category: r.category,
            rentPerBed: String(r.rentPerBed),
            roomCount: String(r.roomCount),
            availableBeds: String(r.availableBeds),
          }))
        : [newRoom()]
    );
    setPhotos([]);
    setError("");
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditing(false);
    setPhotos([]);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async () => {
    setError("");
    if (!form.hostelName.trim() || !form.city.trim() || !form.address.trim() || !form.ownerName.trim()) {
      setError("Please fill in the hostel name, city, address and owner name."); return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) { setError("Enter a valid 10-digit phone number."); return; }
    if (!form.hostelCategory) { setError("Select the hostel type: Ladies, Gents or Co-living."); return; }
    if (form.mapUrl.trim() && !MAP_URL_RE.test(form.mapUrl.trim())) {
      setError("Enter a valid Google Maps link (e.g. https://maps.app.goo.gl/...)."); return;
    }
    for (let i = 0; i < rooms.length; i++) {
      const r = rooms[i]; const n = i + 1;
      if (!r.sharingBeds) { setError(`Room type ${n}: select the sharing.`); return; }
      if (!r.category) { setError(`Room type ${n}: select AC or Non-AC.`); return; }
      if (!(Number(r.rentPerBed) > 0)) { setError(`Room type ${n}: enter the monthly rent.`); return; }
      if (!(Number(r.roomCount) > 0)) { setError(`Room type ${n}: enter the number of rooms.`); return; }
      if (r.availableBeds === "" || Number(r.availableBeds) < 0) { setError(`Room type ${n}: enter the available beds.`); return; }
      if (Number(r.availableBeds) > totalBedsOf(r)) { setError(`Room type ${n}: available beds cannot exceed total beds (${totalBedsOf(r)}).`); return; }
    }
    const dupe = new Set(rooms.map((r) => `${r.sharingBeds}-${r.category}`));
    if (dupe.size !== rooms.length) { setError("Each sharing + AC/Non-AC combination can only be added once."); return; }

    const payload = {
      hostelName: form.hostelName.trim(), city: form.city.trim(), address: form.address.trim(),
      ownerName: form.ownerName.trim(), phone: form.phone.trim(), description: form.description.trim() || null,
      hostelCategory: form.hostelCategory, mapUrl: form.mapUrl.trim() || null,
      amenities,
      rooms: rooms.map((r) => ({
        sharingBeds: Number(r.sharingBeds), category: r.category as RoomCategory, rentPerBed: Number(r.rentPerBed),
        roomCount: Number(r.roomCount), availableBeds: Number(r.availableBeds),
      })),
    };
    const fd = new FormData();
    fd.append("data", new Blob([JSON.stringify(payload)], { type: "application/json" }));
    photos.forEach((f) => fd.append("files", f));

    setSending(true);
    try {
      const config = { headers: { "Content-Type": "multipart/form-data" } };
      // Edit -> PUT (update), first time -> POST (create)
      const res = editing
        ? await api.put("/customer/my-hostel", fd, config)
        : await api.post("/customer/my-hostel", fd, config);

      setListed(res.data?.data ?? null);
      setEditing(false);
      setPhotos([]);
      toast.success(editing ? "Your hostel details are updated!" : "Your hostel is now listed on the homepage!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not save your hostel. Please try again.");
    } finally {
      setSending(false);
    }
  };

  /* ── loading / error ── */
  if (loading) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex min-h-[70vh] flex-col items-center justify-center gap-3 p-6 text-sm text-slate-500"
      >
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" aria-hidden="true" />
        <span className="text-xs font-semibold uppercase tracking-widest text-slate-600">Loading your hostel…</span>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center p-6">
        <div className="flex w-full items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" aria-hidden="true" />{loadError}</span>
          <button className="font-semibold underline" onClick={() => setTick((t) => t + 1)}>Retry</button>
        </div>
      </div>
    );
  }

  /* ── already listed: success summary (hidden while editing) ── */
  if (listed && !editing) {
    const have = AMENITIES.filter((a) => listed.amenities?.includes(a.key));
    const categoryLabel = CATEGORIES.find((c) => c.key === listed.hostelCategory)?.label;
    return (
      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        <div className="flex items-start gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-green-800">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold">Your hostel is live on the homepage</h1>
            <p className="text-sm">Visitors can now see <b>{listed.hostelName}</b>, its rooms, prices and available beds.</p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          {/* Title on the left, action buttons on the right (stacks on phones) */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1 space-y-1">
              <h2 className="break-words text-xl font-bold text-slate-900">{listed.hostelName}</h2>
              {categoryLabel && (
                <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">{categoryLabel}</span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button size="sm" variant="outline" className="rounded-xl" onClick={startEdit}>
                <Pencil className="mr-2 h-4 w-4" aria-hidden="true" />Edit details
              </Button>
              <Button size="sm" className="rounded-xl" onClick={() => navigate("/")}>
                <Building2 className="mr-2 h-4 w-4" aria-hidden="true" />View on homepage
                <ArrowUpRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
          <p className="flex items-start gap-2 text-sm text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" /><span>{[listed.address, listed.city].filter(Boolean).join(", ")}</span></p>
          {listed.mapUrl && (
            <a href={listed.mapUrl} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:underline">
              <MapPinned className="h-4 w-4 shrink-0" aria-hidden="true" />View on Google Maps
            </a>
          )}
          <p className="flex items-center gap-2 text-sm text-slate-600"><User className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" /><span>Owner: <b>{listed.ownerName}</b></span></p>
          <p className="flex items-center gap-2 text-sm text-slate-600"><BedDouble className="h-4 w-4 shrink-0 text-indigo-600" aria-hidden="true" />
            <span><b>{listed.availableBeds}</b> of {listed.totalBeds} beds available</span></p>
          {listed.description && (
            <div className="space-y-1 border-t border-slate-100 pt-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hostel description</h3>
              <p className="whitespace-pre-line text-sm text-slate-600">{listed.description}</p>
            </div>
          )}
          {have.length > 0 && (
            <ul className="flex flex-wrap gap-2 pt-1">
              {have.map(({ key, label, icon: Icon }) => (
                <li key={key} className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    );
  }

  /* ── the form (create new, or edit existing) ── */
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold">
          {editing
            ? <Pencil className="h-6 w-6 text-indigo-600" aria-hidden="true" />
            : <Sparkles className="h-6 w-6 text-amber-500" aria-hidden="true" />}
          {editing ? "Edit hostel details" : "My hostel details"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {editing
            ? "Update your hostel details. Your changes appear on the homepage as soon as you save."
            : "Fill in your hostel details. Once you submit, it appears on the homepage right away."}
        </p>
      </div>

      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-4 md:p-6">
        {/* 1. Basic details */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Hostel details</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-600">Hostel name *
              <input className={inputCls} value={form.hostelName} onChange={set("hostelName")} maxLength={100} /></label>
            <label className="text-xs font-medium text-slate-600">Owner name *
              <input className={inputCls} value={form.ownerName} onChange={set("ownerName")} maxLength={100} /></label>
            <label className="text-xs font-medium text-slate-600">City *
              <input className={inputCls} value={form.city} onChange={set("city")} maxLength={50} /></label>
            <label className="text-xs font-medium text-slate-600">Phone *
              <input className={inputCls} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: digits(e.target.value) }))} inputMode="numeric" maxLength={10} /></label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">Address / location *
              <input className={inputCls} value={form.address} onChange={set("address")} maxLength={200} /></label>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">Google Maps link
              <input className={inputCls} type="url" value={form.mapUrl} onChange={set("mapUrl")} maxLength={500}
                placeholder="https://maps.app.goo.gl/..." /></label>
            <div className="sm:col-span-2">
              <div className="mb-1 text-xs font-medium text-slate-600" id="hostel-type-label">Hostel type *</div>
              <div role="radiogroup" aria-labelledby="hostel-type-label" className="grid grid-cols-3 gap-2">
                {CATEGORIES.map(({ key, label, symbol, icon: Icon }) => {
                  const on = form.hostelCategory === key;
                  return (
                    <button key={key} type="button" role="radio" aria-checked={on}
                      onClick={() => setForm((f) => ({ ...f, hostelCategory: key }))}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
                        on ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}>
                      {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : <span className="text-base leading-none" aria-hidden="true">{symbol}</span>}
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="text-xs font-medium text-slate-600 sm:col-span-2">About the hostel
              <textarea className={`${inputCls} h-24 py-2`} value={form.description} onChange={set("description")} maxLength={2000}
                placeholder="Tell visitors what makes your hostel special" /></label>
          </div>
        </section>

        {/* 2. Photos */}
        <section className="space-y-2 rounded-xl border border-slate-200 p-3">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Hostel photos <span className="font-normal normal-case text-slate-400">
              {editing
                ? `(optional, add new photos up to ${MAX_PHOTOS} in total; existing photos are kept)`
                : `(optional, up to ${MAX_PHOTOS}; the first is the main image)`}
            </span>
          </div>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" aria-label="Upload hostel photos"
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-200"
            onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
          {photos.length > 0 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {previews.map((url, i) => (
                <div key={url} className="relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <img src={url} alt={`Selected photo ${i + 1}`} className="h-full w-full object-cover" />
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                    className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/75 text-white">
                    <XIcon className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 3. Room types */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Room sharing &amp; pricing</h2>
            <Button type="button" variant="outline" size="sm" className="rounded-lg"
              onClick={() => setRooms((rs) => [...rs, newRoom()])}>
              <Plus className="mr-1 h-4 w-4" aria-hidden="true" />Add room type
            </Button>
          </div>
          {rooms.map((r, i) => {
            const total = totalBedsOf(r);
            const avail = Number(r.availableBeds) || 0;
            return (
              <div key={i} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-700">Room type {i + 1}</span>
                  {rooms.length > 1 && (
                    <button type="button" aria-label={`Remove room type ${i + 1}`} onClick={() => setRooms((rs) => rs.filter((_, idx) => idx !== i))}
                      className="text-slate-400 hover:text-red-600"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs font-medium text-slate-600">Sharing *
                    <select className={inputCls} value={r.sharingBeds} onChange={(e) => setRoom(i, { sharingBeds: e.target.value })}>
                      <option value="" disabled>Select sharing</option>
                      {SHARING.map((s) => <option key={s} value={s}>{s} Sharing</option>)}
                    </select></label>
                  <label className="text-xs font-medium text-slate-600">AC / Non-AC *
                    <select className={inputCls} value={r.category} onChange={(e) => setRoom(i, { category: e.target.value as RoomCategory })}>
                      <option value="" disabled>Select room type</option>
                      <option value="AC">AC</option>
                      <option value="NON_AC">Non-AC</option>
                    </select></label>
                  <label className="text-xs font-medium text-slate-600">Monthly rent per bed (₹) *
                    <input className={inputCls} inputMode="numeric" value={r.rentPerBed} onChange={(e) => setRoom(i, { rentPerBed: digits(e.target.value) })} /></label>
                  <label className="text-xs font-medium text-slate-600">Number of rooms *
                    <input className={inputCls} inputMode="numeric" value={r.roomCount} onChange={(e) => setRoom(i, { roomCount: digits(e.target.value) })} /></label>
                  <label className="text-xs font-medium text-slate-600">Available beds *
                    <input className={inputCls} inputMode="numeric" value={r.availableBeds} onChange={(e) => setRoom(i, { availableBeds: digits(e.target.value) })} /></label>
                  <div className="flex items-end text-xs text-slate-500">
                    {total > 0 && <span>Total beds: <b className="text-slate-800">{total}</b> · Occupied: <b className="text-slate-800">{Math.max(total - avail, 0)}</b></span>}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* 4. Amenities */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Facilities &amp; amenities</h2>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {AMENITIES.map(({ key, label, icon: Icon }) => {
              const on = amenities.includes(key);
              return (
                <button key={key} type="button" aria-pressed={on} onClick={() => toggleAmenity(key)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                    on ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {on && <Check className="h-4 w-4" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </section>

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        {/* Actions, aligned to the right */}
        <div className="flex justify-end gap-2">
          {editing && (
            <Button type="button" variant="outline" className="rounded-xl" onClick={cancelEdit} disabled={sending}>
              Cancel
            </Button>
          )}
          <Button className="rounded-xl" onClick={submit} disabled={sending}>
            {sending ? "Saving…" : editing ? "Save changes" : "Submit & list my hostel"}
          </Button>
        </div>
      </div>
    </div>
  );
}