import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Building2, CheckCircle2, Clock, Lock, ShieldCheck, XCircle, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { getUserRole } from "@/lib/auth";

interface Overview {
  role: string | null;
  purchaseStatus: "NOT_PURCHASED" | "PENDING" | "PURCHASED" | "NOT_APPLICABLE";
  requestStatus: "PENDING" | "APPROVED" | "REJECTED" | null;
  hostelName: string | null; address: string | null; city: string | null; totalBeds: number | null;
  ownerName: string | null; phone: string | null; email: string | null;
  propertyType: string | null; rentBillingMode: string | null; ebMode: string | null; ebValue: number | null;
  rentDueMode: string | null; fixedDuePerDay: number | null; rentDueDay: number | null;
  bedPrice: number | null; durationMonths: number | null; adminNote: string | null;
  imageUrls: string[]; dashboardPath: string | null;
}

const resolveImageUrl = (url?: string | null): string | null => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const base = api.defaults.baseURL || "";
  let origin: string;
  try { origin = new URL(base, window.location.origin).origin; } catch { origin = window.location.origin; }
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
const pretty = (v?: string | null) =>
  v ? v.replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : null;

const STATUS = {
  PURCHASED:     { label: "Purchased",     cls: "bg-emerald-50 text-emerald-700 border-emerald-200", Icon: CheckCircle2 },
  PENDING:       { label: "Pending approval", cls: "bg-amber-50 text-amber-700 border-amber-200",    Icon: Clock },
  NOT_PURCHASED: { label: "Not purchased", cls: "bg-slate-100 text-slate-700 border-slate-200",      Icon: XCircle },
} as const;

/**
 * First thing on the Home page for a logged-in customer / admin: the Admin-account purchase status
 * and the hostel details saved for them (kept in the database, so refresh / logout / login never lose them).
 */
export default function MyHostelPanel() {
  const navigate = useNavigate();
  const role = getUserRole();
  const eligible = role === "CUSTOMER" || role === "ADMIN";
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(eligible);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!eligible) return;
    let cancelled = false;
    api.get("/customer/hostel-overview")
      .then((res) => { if (!cancelled) setData(res.data?.data ?? null); })
      .catch(() => { if (!cancelled) setFailed(true); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [eligible]);

  if (!eligible || failed) return null;

  if (loading) {
    return (
      <section aria-label="My hostel" className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          <Loader2 className="inline h-4 w-4 animate-spin mr-2" aria-hidden="true" />Loading your account…
        </div>
      </section>
    );
  }
  if (!data || data.purchaseStatus === "NOT_APPLICABLE") return null;

  const st = STATUS[data.purchaseStatus as keyof typeof STATUS] ?? STATUS.NOT_PURCHASED;
  const purchased = data.purchaseStatus === "PURCHASED";
  const pending = data.purchaseStatus === "PENDING";
  const hasDetails = !!data.hostelName;

  const ebText = data.ebMode
    ? `${pretty(data.ebMode)}${data.ebValue ? ` (${inr(data.ebValue)}${data.ebMode === "APPROXIMATE" ? "/unit" : ""})` : ""}`
    : null;
  const dueText = data.rentDueMode
    ? data.rentDueMode === "FIXED_DUE"
      ? `Fixed due ${data.fixedDuePerDay ? inr(data.fixedDuePerDay) + "/day" : ""}${data.rentDueDay ? `, day ${data.rentDueDay}` : ""}`
      : "No due"
    : null;

  const rows: [string, string | null][] = [
    ["Hostel name", data.hostelName],
    ["Address", [data.address, data.city].filter(Boolean).join(", ") || null],
    ["Total beds", data.totalBeds != null ? String(data.totalBeds) : null],
    ["Contact person", data.ownerName],
    ["Contact number", data.phone],
    ["Email", data.email],
    ["Property type", pretty(data.propertyType)],
    ["Tenant rent cycle", pretty(data.rentBillingMode)],
    ["EB calculation", ebText],
    ["Rent due", dueText],
    ["Price per bed", data.bedPrice ? `${inr(data.bedPrice)}${data.durationMonths ? ` · ${data.durationMonths} month plan` : ""}` : null],
  ];

  const cta = purchased
    ? { label: "Open Admin Dashboard", go: data.dashboardPath ?? "/dashboard" }
    : pending
      ? { label: "View my request", go: "/my-hostel" }
      : hasDetails
        ? { label: "Buy Admin Account", go: "/my-hostel" }
        : { label: "Add hostel details & buy Admin Account", go: "/my-hostel" };

  return (
    <section aria-label="My hostel and Admin account" className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6">
      <div className="rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden">
        {/* 1. Admin account purchase: first priority */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-gradient-to-r from-indigo-50 to-white px-4 sm:px-6 py-4 border-b border-indigo-100">
          <div className="flex items-start gap-3 min-w-0">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white" aria-hidden="true">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-700">Admin account</div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>
                  <st.Icon className="h-3.5 w-3.5" aria-hidden="true" /> {st.label}
                </span>
                {!purchased && (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Lock className="h-3 w-3" aria-hidden="true" /> Admin features are locked until you buy the Admin account
                  </span>
                )}
              </div>
              {pending && (
                <p className="mt-1 text-xs text-slate-600">Your request is waiting for approval. Login details will be emailed once it is accepted.</p>
              )}
              {data.requestStatus === "REJECTED" && !purchased && (
                <p className="mt-1 text-xs text-red-700">
                  Your last request was not accepted{data.adminNote ? `: ${data.adminNote}` : "."} Your details are saved, so you can update and send it again.
                </p>
              )}
            </div>
          </div>
          <button type="button" onClick={() => navigate(cta.go)}
            className="shrink-0 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-indigo-600 w-full sm:w-auto">
            {cta.label}
          </button>
        </div>

        {/* 2. Saved hostel details */}
        <div className="px-4 sm:px-6 py-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
            <Building2 className="h-4 w-4 text-indigo-600" aria-hidden="true" /> Your hostel details
          </div>
          {hasDetails ? (
            <>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                {rows.filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="min-w-0">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{k}</dt>
                    <dd className="mt-0.5 break-words text-sm text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
              {data.imageUrls.length > 0 && (
                <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-8">
                  {data.imageUrls.slice(0, 8).map((u, i) => (
                    <img key={u} src={resolveImageUrl(u) ?? ""} alt={`${data.hostelName} photo ${i + 1}`} loading="lazy"
                      className="aspect-square w-full rounded-lg border border-slate-200 object-cover" />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-600">
              You haven't added your hostel details yet. Add them, then buy the Admin account to unlock the Admin dashboard.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}