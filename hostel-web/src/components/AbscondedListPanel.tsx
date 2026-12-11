// // import { useEffect, useState, type ReactNode } from "react";
// // import api from "@/lib/api";
// // import { Button } from "@/components/ui/button";
// // import {
// //   Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
// // } from "@/components/ui/select";
// // import { Search, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

// // type Option = { id: number; name: string };
// // type Row = {
// //   tenantId: number; tenantName: string; phone: string;
// //   idProofNumber?: string | null;
// //   hostelAdminId?: number | null; hostelAdminName?: string | null;
// //   hostelName?: string | null; branchName?: string | null;
// //   status: string; abscondedReason?: string | null;
// //   flaggedDate?: string | null; flaggedBy?: string | null;
// // };
// // type PageData = {
// //   content: Row[]; totalElements: number; page: number; size: number;
// //   admins: Option[]; branches: Option[];
// // };

// // const PAGE_SIZE = 10;
// // const dash = (v?: string | number | null) =>
// //   v === null || v === undefined || v === "" ? "—" : String(v);

// // const HEADERS = [
// //   "Tenant", "Contact", "Hostel Admin", "Hostel / Branch",
// //   "ID Proof Number", "Status", "Reason / Note", "Flagged",
// // ];

// // interface AbscondedListPanelProps {
// //   /** Data is fetched only while true (lets a closed dialog skip the request). */
// //   active: boolean;
// //   /** Renders the heading area; receives the total so it can show the count badge. */
// //   renderHeader?: (total: number) => ReactNode;
// // }

// // const AbscondedListPanel = ({ active, renderHeader }: AbscondedListPanelProps) => {
// //   const [data, setData] = useState<PageData | null>(null);
// //   const [loading, setLoading] = useState(false);
// //   const [error, setError] = useState("");
// //   const [page, setPage] = useState(0);
// //   const [search, setSearch] = useState("");
// //   const [debounced, setDebounced] = useState("");
// //   const [adminId, setAdminId] = useState("all");
// //   const [unitId, setUnitId] = useState("all");

// //   useEffect(() => {
// //     const t = setTimeout(() => { setDebounced(search.trim()); setPage(0); }, 400);
// //     return () => clearTimeout(t);
// //   }, [search]);

// //   // Loads only while active, so the Tenants page load is not affected.
// //   useEffect(() => {
// //     if (!active) return;
// //     let cancelled = false;
// //     (async () => {
// //       setLoading(true);
// //       setError("");
// //       try {
// //         const params: Record<string, any> = { page, size: PAGE_SIZE };
// //         if (adminId !== "all") params.adminId = adminId;
// //         if (unitId !== "all") params.unitId = unitId;
// //         if (debounced) params.search = debounced;
// //         const res = await api.get("/tenants/absconded", { params });
// //         if (!cancelled) setData(res.data?.data ?? null);
// //       } catch (e: any) {
// //         if (!cancelled) setError(e?.response?.data?.message || "Failed to load absconded tenants");
// //       } finally {
// //         if (!cancelled) setLoading(false);
// //       }
// //     })();
// //     return () => { cancelled = true; };
// //   }, [active, page, adminId, unitId, debounced]);

// //   const total = data?.totalElements ?? 0;
// //   const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
// //   const rows = data?.content ?? [];

// //   const resetFilters = () => {
// //     setSearch(""); setDebounced(""); setAdminId("all");
// //     setUnitId("all"); setPage(0);
// //   };

// //   return (
// //     <>
// //       {renderHeader?.(total)}

// //       <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
// //         <div className="col-span-2 lg:col-span-1 flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 h-8 bg-white">
// //           <Search size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
// //           <input
// //             aria-label="Search absconded tenants"
// //             placeholder="Name, phone, ID proof..."
// //             className="w-full min-w-0 text-xs outline-none bg-transparent"
// //             value={search}
// //             onChange={(e) => setSearch(e.target.value)}
// //           />
// //         </div>

// //         <Select value={adminId} onValueChange={(v) => { setAdminId(v); setPage(0); }}>
// //           <SelectTrigger aria-label="Filter by hostel admin" className="h-8 rounded-lg text-xs">
// //             <SelectValue placeholder="All Hostel Admins" />
// //           </SelectTrigger>
// //           <SelectContent>
// //             <SelectItem value="all">All Hostel Admins</SelectItem>
// //             {(data?.admins ?? []).map((a) => (
// //               <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>
// //             ))}
// //           </SelectContent>
// //         </Select>

// //         <Select value={unitId} onValueChange={(v) => { setUnitId(v); setPage(0); }}>
// //           <SelectTrigger aria-label="Filter by branch" className="h-8 rounded-lg text-xs">
// //             <SelectValue placeholder="All Branches" />
// //           </SelectTrigger>
// //           <SelectContent>
// //             <SelectItem value="all">All Branches</SelectItem>
// //             {(data?.branches ?? []).map((b) => (
// //               <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
// //             ))}
// //           </SelectContent>
// //         </Select>

// //         <Button variant="outline" className="h-8 rounded-lg text-xs" onClick={resetFilters}>
// //           Clear Filters
// //         </Button>
// //       </div>

// //       <div className="mt-3 max-h-[42vh] overflow-auto rounded-lg border border-slate-200">
// //         <table className="w-full text-xs table-fixed min-w-[860px]">
// //           <colgroup>
// //             <col style={{ width: "13%" }} />
// //             <col style={{ width: "13%" }} />
// //             <col style={{ width: "12%" }} />
// //             <col style={{ width: "17%" }} />
// //             <col style={{ width: "13%" }} />
// //             <col style={{ width: "9%" }} />
// //             <col style={{ width: "12%" }} />
// //             <col style={{ width: "11%" }} />
// //           </colgroup>
// //           <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-600 sticky top-0 z-[1]">
// //             <tr>
// //               {HEADERS.map((h) => (
// //                 <th key={h} scope="col" className="px-2 py-2 text-left font-bold whitespace-nowrap">{h}</th>
// //               ))}
// //             </tr>
// //           </thead>
// //           <tbody>
// //             {loading ? (
// //               <tr><td colSpan={8} className="py-8 text-center text-slate-500">
// //                 <Loader2 className="inline h-4 w-4 animate-spin mr-2" aria-hidden="true" />Loading…
// //               </td></tr>
// //             ) : error ? (
// //               <tr><td colSpan={8} className="py-8 text-center text-red-600">{error}</td></tr>
// //             ) : rows.length === 0 ? (
// //               <tr><td colSpan={8} className="py-8 text-center text-slate-500">No absconded tenants found.</td></tr>
// //             ) : (
// //               rows.map((r) => (
// //                 <tr key={r.tenantId} className="border-t border-slate-100 align-top">
// //                   <td className="px-2 py-2 break-words">
// //                     <div className="font-semibold text-slate-900">{dash(r.tenantName)}</div>
// //                   </td>
// //                   <td className="px-2 py-2">
// //                     <div className="whitespace-nowrap">{dash(r.phone)}</div>
// //                   </td>
// //                   <td className="px-2 py-2 break-words">
// //                     <div>{dash(r.hostelAdminName)}</div>
// //                   </td>
// //                   <td className="px-2 py-2 break-words">
// //                     <div>{dash(r.hostelName)}</div>
// //                     <div className="text-[11px] text-slate-500">{dash(r.branchName)}</div>
// //                   </td>
// //                   <td className="px-2 py-2 break-all">{dash(r.idProofNumber)}</td>
// //                   <td className="px-2 py-2">
// //                     <span className="text-[10px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full px-1.5 py-0.5">
// //                       {r.status}
// //                     </span>
// //                   </td>
// //                   <td className="px-2 py-2 break-words">{dash(r.abscondedReason)}</td>
// //                   <td className="px-2 py-2 break-words">
// //                     <div className="whitespace-nowrap">{dash(r.flaggedDate)}</div>
// //                     <div className="text-[11px] text-slate-500">{dash(r.flaggedBy)}</div>
// //                   </td>
// //                 </tr>
// //               ))
// //             )}
// //           </tbody>
// //         </table>
// //       </div>

// //       <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
// //         <div className="text-xs text-slate-600">
// //           Showing {total === 0 ? 0 : page * PAGE_SIZE + 1} to {Math.min((page + 1) * PAGE_SIZE, total)} of {total}
// //         </div>
// //         <div className="flex items-center gap-2">
// //           <Button size="icon" variant="outline" aria-label="Previous page" className="w-7 h-7 rounded-lg"
// //             disabled={page === 0} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
// //             <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
// //           </Button>
// //           <span className="text-xs">Page {page + 1} / {totalPages}</span>
// //           <Button size="icon" variant="outline" aria-label="Next page" className="w-7 h-7 rounded-lg"
// //             disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
// //             <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
// //           </Button>
// //         </div>
// //       </div>
// //     </>
// //   );
// // };

// // export default AbscondedListPanel;






















































































// import { useEffect, useState, type ReactNode } from "react";
// import api from "@/lib/api";
// import { Button } from "@/components/ui/button";
// import {
//   Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
// } from "@/components/ui/select";
// import { Search, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

// type Option = { id: number; name: string };
// type Row = {
//   tenantId: number; tenantName: string; phone: string;
//   idProofNumber?: string | null;
//   hostelAdminId?: number | null; hostelAdminName?: string | null; hostelAdminPhone?: string | null;
//   hostelName?: string | null; branchName?: string | null;
//   status: string; abscondedReason?: string | null;
//   flaggedDate?: string | null; flaggedBy?: string | null;
// };
// type PageData = {
//   content: Row[]; totalElements: number; page: number; size: number;
//   admins: Option[]; branches: Option[];
// };

// const PAGE_SIZE = 10;
// const dash = (v?: string | number | null) =>
//   v === null || v === undefined || v === "" ? "—" : String(v);

// const HEADERS = [
//   "Tenant", "Contact", "Hostel Admin", "Hostel / Branch",
//   "ID Proof Number", "Status", "Reason / Note", "Flagged",
// ];

// interface AbscondedListPanelProps {
//   /** Data is fetched only while true (lets a closed dialog skip the request). */
//   active: boolean;
//   /** Renders the heading area; receives the total so it can show the count badge. */
//   renderHeader?: (total: number) => ReactNode;
//   /**
//    * Customer mode: nothing is listed until a full phone / Aadhaar / Voter ID / Driving Licence
//    * number is typed and Enter is pressed; only the matching tenant(s) are then shown in full.
//    */
//   searchOnly?: boolean;
// }

// const AbscondedListPanel = ({ active, renderHeader, searchOnly = false }: AbscondedListPanelProps) => {
//   const [data, setData] = useState<PageData | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");
//   const [page, setPage] = useState(0);
//   const [search, setSearch] = useState("");
//   const [debounced, setDebounced] = useState("");
//   const [adminId, setAdminId] = useState("all");
//   const [unitId, setUnitId] = useState("all");

//   useEffect(() => {
//     if (searchOnly) return;               // customers search on Enter, not while typing
//     const t = setTimeout(() => { setDebounced(search.trim()); setPage(0); }, 400);
//     return () => clearTimeout(t);
//   }, [search, searchOnly]);

//   // Every Enter / Search click runs a fresh lookup, even for the same text.
//   const [searchNonce, setSearchNonce] = useState(0);
//   const submitSearch = () => { setDebounced(search.trim()); setPage(0); setSearchNonce((n) => n + 1); };

//   // Loads only while active, so the Tenants page load is not affected.
//   useEffect(() => {
//     if (!active) return;
//     if (searchOnly && !debounced) { setData(null); setError(""); return; }   // nothing to look up yet
//     let cancelled = false;
//     (async () => {
//       setLoading(true);
//       setError("");
//       try {
//         const params: Record<string, any> = { page, size: PAGE_SIZE };
//         if (adminId !== "all") params.adminId = adminId;
//         if (unitId !== "all") params.unitId = unitId;
//         if (debounced) params.search = debounced;
//         const res = await api.get("/tenants/absconded", { params });
//         if (!cancelled) setData(res.data?.data ?? null);
//       } catch (e: any) {
//         if (!cancelled) setError(e?.response?.data?.message || "Failed to load absconded tenants");
//       } finally {
//         if (!cancelled) setLoading(false);
//       }
//     })();
//     return () => { cancelled = true; };
//   }, [active, page, adminId, unitId, debounced, searchOnly, searchNonce]);

//   const total = data?.totalElements ?? 0;
//   const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
//   const rows = data?.content ?? [];

//   const resetFilters = () => {
//     setSearch(""); setDebounced(""); setAdminId("all");
//     setUnitId("all"); setPage(0);
//   };

//   return (
//     <>
//       {renderHeader?.(total)}

//       <div className={`mt-3 grid grid-cols-2 gap-2 ${searchOnly ? "lg:grid-cols-[1fr_auto_auto]" : "lg:grid-cols-4"}`}>
//         <div className={`col-span-2 ${searchOnly ? "lg:col-span-1" : "lg:col-span-1"} flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 h-8 bg-white`}>
//           <Search size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
//           <input
//             aria-label="Search absconded tenants"
//             placeholder={searchOnly ? "Phone, Aadhaar, Voter ID or Driving Licence no. — press Enter" : "Name, phone, ID proof..."}
//             className="w-full min-w-0 text-xs outline-none bg-transparent"
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             onKeyDown={(e) => { if (searchOnly && e.key === "Enter") submitSearch(); }}
//           />
//         </div>

//         {!searchOnly && (<>
//         <Select value={adminId} onValueChange={(v) => { setAdminId(v); setPage(0); }}>
//           <SelectTrigger aria-label="Filter by hostel admin" className="h-8 rounded-lg text-xs">
//             <SelectValue placeholder="All Hostel Admins" />
//           </SelectTrigger>
//           <SelectContent>
//             <SelectItem value="all">All Hostel Admins</SelectItem>
//             {(data?.admins ?? []).map((a) => (
//               <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>
//             ))}
//           </SelectContent>
//         </Select>

//         <Select value={unitId} onValueChange={(v) => { setUnitId(v); setPage(0); }}>
//           <SelectTrigger aria-label="Filter by branch" className="h-8 rounded-lg text-xs">
//             <SelectValue placeholder="All Branches" />
//           </SelectTrigger>
//           <SelectContent>
//             <SelectItem value="all">All Branches</SelectItem>
//             {(data?.branches ?? []).map((b) => (
//               <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
//             ))}
//           </SelectContent>
//         </Select>

//         </>)}

//         {searchOnly && (
//           <Button className="h-8 rounded-lg text-xs" onClick={submitSearch} disabled={loading}>
//             Search
//           </Button>
//         )}
//         <Button variant="outline" className="h-8 rounded-lg text-xs" onClick={resetFilters}>
//           {searchOnly ? "Clear" : "Clear Filters"}
//         </Button>
//       </div>

//       <div className="mt-3 max-h-[42vh] overflow-auto rounded-lg border border-slate-200">
//         <table className="w-full text-xs table-fixed min-w-[860px]">
//           <colgroup>
//             <col style={{ width: "13%" }} />
//             <col style={{ width: "13%" }} />
//             <col style={{ width: "12%" }} />
//             <col style={{ width: "17%" }} />
//             <col style={{ width: "13%" }} />
//             <col style={{ width: "9%" }} />
//             <col style={{ width: "12%" }} />
//             <col style={{ width: "11%" }} />
//           </colgroup>
//           <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-600 sticky top-0 z-[1]">
//             <tr>
//               {HEADERS.map((h) => (
//                 <th key={h} scope="col" className="px-2 py-2 text-left font-bold whitespace-nowrap">{h}</th>
//               ))}
//             </tr>
//           </thead>
//           <tbody>
//             {loading ? (
//               <tr><td colSpan={8} className="py-8 text-center text-slate-500">
//                 <Loader2 className="inline h-4 w-4 animate-spin mr-2" aria-hidden="true" />Loading…
//               </td></tr>
//             ) : error ? (
//               <tr><td colSpan={8} className="py-8 text-center text-red-600">{error}</td></tr>
//             ) : rows.length === 0 ? (
//               <tr><td colSpan={8} className="py-8 text-center text-slate-500">
//                 {searchOnly && !debounced
//                   ? "Enter a tenant's full phone, Aadhaar, Voter ID or Driving Licence number and press Enter."
//                   : searchOnly
//                     ? "No absconded record found for that number."
//                     : "No absconded tenants found."}
//               </td></tr>
//             ) : (
//               rows.map((r) => (
//                 <tr key={r.tenantId} className="border-t border-slate-100 align-top">
//                   <td className="px-2 py-2 break-words">
//                     <div className="font-semibold text-slate-900">{dash(r.tenantName)}</div>
//                   </td>
//                   <td className="px-2 py-2">
//                     <div className="whitespace-nowrap">{dash(r.phone)}</div>
//                   </td>
//                   <td className="px-2 py-2 break-words">
//                     <div>{dash(r.hostelAdminName)}</div>
//                     {r.hostelAdminPhone && (
//                       <div className="text-[11px] text-slate-500 whitespace-nowrap">{r.hostelAdminPhone}</div>
//                     )}
//                   </td>
//                   <td className="px-2 py-2 break-words">
//                     <div>{dash(r.hostelName)}</div>
//                     <div className="text-[11px] text-slate-500">{dash(r.branchName)}</div>
//                   </td>
//                   <td className="px-2 py-2 break-all">{dash(r.idProofNumber)}</td>
//                   <td className="px-2 py-2">
//                     <span className="text-[10px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full px-1.5 py-0.5">
//                       {r.status}
//                     </span>
//                   </td>
//                   <td className="px-2 py-2 break-words">{dash(r.abscondedReason)}</td>
//                   <td className="px-2 py-2 break-words">
//                     <div className="whitespace-nowrap">{dash(r.flaggedDate)}</div>
//                     <div className="text-[11px] text-slate-500">{dash(r.flaggedBy)}</div>
//                   </td>
//                 </tr>
//               ))
//             )}
//           </tbody>
//         </table>
//       </div>

//       <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
//         <div className="text-xs text-slate-600">
//           Showing {total === 0 ? 0 : page * PAGE_SIZE + 1} to {Math.min((page + 1) * PAGE_SIZE, total)} of {total}
//         </div>
//         <div className="flex items-center gap-2">
//           <Button size="icon" variant="outline" aria-label="Previous page" className="w-7 h-7 rounded-lg"
//             disabled={page === 0} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
//             <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
//           </Button>
//           <span className="text-xs">Page {page + 1} / {totalPages}</span>
//           <Button size="icon" variant="outline" aria-label="Next page" className="w-7 h-7 rounded-lg"
//             disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
//             <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
//           </Button>
//         </div>
//       </div>
//     </>
//   );
// };

// export default AbscondedListPanel;


























































import { useEffect, useState, type ReactNode } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
} from "@/components/ui/select";
import {
  Search, ChevronLeft, ChevronRight, Loader2, ShieldCheck, ShieldX, Phone, IdCard, Building2, UserCog, CalendarDays,
} from "lucide-react";

type Option = { id: number; name: string };
type Row = {
  tenantId: number; tenantName: string; phone: string;
  idProofNumber?: string | null;
  hostelAdminId?: number | null; hostelAdminName?: string | null; hostelAdminPhone?: string | null;
  hostelName?: string | null; branchName?: string | null;
  status: string; abscondedReason?: string | null;
  flaggedDate?: string | null; flaggedBy?: string | null;
};
type PageData = {
  content: Row[]; totalElements: number; page: number; size: number;
  admins: Option[]; branches: Option[];
};

const PAGE_SIZE = 10;
const dash = (v?: string | number | null) =>
  v === null || v === undefined || v === "" ? "—" : String(v);

const HEADERS = [
  "Tenant", "Contact", "Hostel Admin", "Hostel / Branch",
  "ID Proof Number", "Status", "Reason / Note", "Flagged",
];

interface AbscondedListPanelProps {
  /** Data is fetched only while true (lets a closed dialog skip the request). */
  active: boolean;
  /** Renders the heading area; receives the total so it can show the count badge. */
  renderHeader?: (total: number) => ReactNode;
  /**
   * Customer mode: nothing is listed until a full phone / Aadhaar / Voter ID / Driving Licence
   * number is typed and Enter is pressed; only the matching tenant(s) are then shown in full.
   */
  searchOnly?: boolean;
}

/* One matching record, shown as a card (customer / search-only mode) */
const Field = ({ icon: Icon, label, children }: { icon: typeof Phone; label: string; children: ReactNode }) => (
  <div className="flex items-start gap-2">
    <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="break-words text-sm text-slate-800">{children}</div>
    </div>
  </div>
);

const RecordCard = ({ r }: { r: Row }) => (
  <div className="rounded-xl border border-red-200 bg-white p-4 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-bold text-slate-900">{dash(r.tenantName)}</h3>
      <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
        {r.status}
      </span>
    </div>

    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <Field icon={Phone} label="Contact">{dash(r.phone)}</Field>
      <Field icon={IdCard} label="ID proof number"><span className="break-all">{dash(r.idProofNumber)}</span></Field>
      <Field icon={UserCog} label="Hostel admin">
        {dash(r.hostelAdminName)}
        {r.hostelAdminPhone && <div className="text-xs text-slate-500">{r.hostelAdminPhone}</div>}
      </Field>
      <Field icon={Building2} label="Hostel / branch">
        {dash(r.hostelName)}
        <div className="text-xs text-slate-500">{dash(r.branchName)}</div>
      </Field>
      <Field icon={CalendarDays} label="Flagged">
        {dash(r.flaggedDate)}
        <div className="text-xs text-slate-500">{dash(r.flaggedBy)}</div>
      </Field>
    </div>

    {r.abscondedReason && (
      <div className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Reason / note</span>
        <div className="mt-0.5 whitespace-pre-line">{r.abscondedReason}</div>
      </div>
    )}
  </div>
);

const AbscondedListPanel = ({ active, renderHeader, searchOnly = false }: AbscondedListPanelProps) => {
  const [data, setData] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [adminId, setAdminId] = useState("all");
  const [unitId, setUnitId] = useState("all");

  useEffect(() => {
    if (searchOnly) return;               // customers search on Enter, not while typing
    const t = setTimeout(() => { setDebounced(search.trim()); setPage(0); }, 400);
    return () => clearTimeout(t);
  }, [search, searchOnly]);

  // Every Enter / Search click runs a fresh lookup, even for the same text.
  const [searchNonce, setSearchNonce] = useState(0);
  const submitSearch = () => {
    if (!search.trim()) return;
    setDebounced(search.trim()); setPage(0); setSearchNonce((n) => n + 1);
  };

  // Loads only while active, so the Tenants page load is not affected.
  useEffect(() => {
    if (!active) return;
    if (searchOnly && !debounced) { setData(null); setError(""); return; }   // nothing to look up yet
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const params: Record<string, any> = { page, size: PAGE_SIZE };
        if (adminId !== "all") params.adminId = adminId;
        if (unitId !== "all") params.unitId = unitId;
        if (debounced) params.search = debounced;
        const res = await api.get("/tenants/absconded", { params });
        if (!cancelled) setData(res.data?.data ?? null);
      } catch (e: any) {
        if (!cancelled) setError(e?.response?.data?.message || "Failed to load absconded tenants");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [active, page, adminId, unitId, debounced, searchOnly, searchNonce]);

  const total = data?.totalElements ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rows = data?.content ?? [];

  const resetFilters = () => {
    setSearch(""); setDebounced(""); setAdminId("all");
    setUnitId("all"); setPage(0);
  };

  /* ───────────── Customer (search-only) layout ───────────── */
  if (searchOnly) {
    return (
      <>
        {renderHeader?.(total)}

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100">
            <Search size={16} className="shrink-0 text-slate-500" aria-hidden="true" />
            <input
              aria-label="Search absconded tenants"
              placeholder="Phone, Aadhaar, Voter ID or Driving Licence no."
              className="w-full min-w-0 bg-transparent text-sm outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") submitSearch(); }}
            />
          </div>
          <div className="flex gap-2">
            <Button className="h-11 flex-1 rounded-xl px-6 sm:flex-none" onClick={submitSearch}
              disabled={loading || !search.trim()}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}Search
            </Button>
            <Button variant="outline" className="h-11 rounded-xl" onClick={resetFilters}>Clear</Button>
          </div>
        </div>

        <div className="mt-5" aria-live="polite">
          {loading ? (
            <div className="flex items-center justify-center rounded-xl border border-dashed border-slate-200 py-14 text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />Checking records…
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-6 text-center text-sm text-red-700">{error}</div>
          ) : !debounced ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                <Search className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-700">Check a prospective tenant</p>
              <p className="mt-1 max-w-md text-xs text-slate-500">
                Enter their full phone, Aadhaar, Voter ID or Driving Licence number and press Enter to see any absconded record.
              </p>
            </div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-green-200 bg-green-50/60 px-4 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-semibold text-green-800">No absconded record found</p>
              <p className="mt-1 max-w-md text-xs text-green-700">
                Nothing matches <b className="break-all">{debounced}</b>. This only checks the number you entered, so try the tenant&apos;s other ID numbers too.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
                <ShieldX className="h-4 w-4" aria-hidden="true" />
                {total} absconded record{total === 1 ? "" : "s"} found
              </p>
              {rows.map((r) => <RecordCard key={r.tenantId} r={r} />)}

              {totalPages > 1 && (
                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button size="icon" variant="outline" aria-label="Previous page" className="h-7 w-7 rounded-lg"
                    disabled={page === 0} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
                    <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                  <span className="text-xs">Page {page + 1} / {totalPages}</span>
                  <Button size="icon" variant="outline" aria-label="Next page" className="h-7 w-7 rounded-lg"
                    disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </>
    );
  }

  /* ───────────── Admin / full list layout (unchanged) ───────────── */
  return (
    <>
      {renderHeader?.(total)}

      <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className="col-span-2 lg:col-span-1 flex items-center gap-2 border border-slate-200 rounded-lg px-2.5 h-8 bg-white">
          <Search size={13} className="shrink-0 text-slate-500" aria-hidden="true" />
          <input
            aria-label="Search absconded tenants"
            placeholder="Name, phone, ID proof..."
            className="w-full min-w-0 text-xs outline-none bg-transparent"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <Select value={adminId} onValueChange={(v) => { setAdminId(v); setPage(0); }}>
          <SelectTrigger aria-label="Filter by hostel admin" className="h-8 rounded-lg text-xs">
            <SelectValue placeholder="All Hostel Admins" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Hostel Admins</SelectItem>
            {(data?.admins ?? []).map((a) => (
              <SelectItem key={a.id} value={String(a.id)}>{a.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={unitId} onValueChange={(v) => { setUnitId(v); setPage(0); }}>
          <SelectTrigger aria-label="Filter by branch" className="h-8 rounded-lg text-xs">
            <SelectValue placeholder="All Branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Branches</SelectItem>
            {(data?.branches ?? []).map((b) => (
              <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Button variant="outline" className="h-8 rounded-lg text-xs" onClick={resetFilters}>
          Clear Filters
        </Button>
      </div>

      <div className="mt-3 max-h-[42vh] overflow-auto rounded-lg border border-slate-200">
        <table className="w-full text-xs table-fixed min-w-[860px]">
          <colgroup>
            <col style={{ width: "13%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "17%" }} />
            <col style={{ width: "13%" }} />
            <col style={{ width: "9%" }} />
            <col style={{ width: "12%" }} />
            <col style={{ width: "11%" }} />
          </colgroup>
          <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-600 sticky top-0 z-[1]">
            <tr>
              {HEADERS.map((h) => (
                <th key={h} scope="col" className="px-2 py-2 text-left font-bold whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={8} className="py-8 text-center text-slate-500">
                <Loader2 className="inline h-4 w-4 animate-spin mr-2" aria-hidden="true" />Loading…
              </td></tr>
            ) : error ? (
              <tr><td colSpan={8} className="py-8 text-center text-red-600">{error}</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={8} className="py-8 text-center text-slate-500">No absconded tenants found.</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r.tenantId} className="border-t border-slate-100 align-top">
                  <td className="px-2 py-2 break-words">
                    <div className="font-semibold text-slate-900">{dash(r.tenantName)}</div>
                  </td>
                  <td className="px-2 py-2">
                    <div className="whitespace-nowrap">{dash(r.phone)}</div>
                  </td>
                  <td className="px-2 py-2 break-words">
                    <div>{dash(r.hostelAdminName)}</div>
                    {r.hostelAdminPhone && (
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">{r.hostelAdminPhone}</div>
                    )}
                  </td>
                  <td className="px-2 py-2 break-words">
                    <div>{dash(r.hostelName)}</div>
                    <div className="text-[11px] text-slate-500">{dash(r.branchName)}</div>
                  </td>
                  <td className="px-2 py-2 break-all">{dash(r.idProofNumber)}</td>
                  <td className="px-2 py-2">
                    <span className="text-[10px] font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full px-1.5 py-0.5">
                      {r.status}
                    </span>
                  </td>
                  <td className="px-2 py-2 break-words">{dash(r.abscondedReason)}</td>
                  <td className="px-2 py-2 break-words">
                    <div className="whitespace-nowrap">{dash(r.flaggedDate)}</div>
                    <div className="text-[11px] text-slate-500">{dash(r.flaggedBy)}</div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs text-slate-600">
          Showing {total === 0 ? 0 : page * PAGE_SIZE + 1} to {Math.min((page + 1) * PAGE_SIZE, total)} of {total}
        </div>
        <div className="flex items-center gap-2">
          <Button size="icon" variant="outline" aria-label="Previous page" className="w-7 h-7 rounded-lg"
            disabled={page === 0} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
            <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Button>
          <span className="text-xs">Page {page + 1} / {totalPages}</span>
          <Button size="icon" variant="outline" aria-label="Next page" className="w-7 h-7 rounded-lg"
            disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </>
  );
};

export default AbscondedListPanel; 