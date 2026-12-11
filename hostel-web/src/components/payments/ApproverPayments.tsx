import { useEffect, useMemo, useState } from "react";
import { PaymentTransaction } from "@/lib/types";
import {
  fetchPendingPayments,
  fetchAllPayments,
  approvePayment,
  rejectPayment,
} from "@/lib/store";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Receipt as ReceiptIcon,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PAYMENT_MONTHS, fmtCurrency, formatPaymentPeriod } from "./paymentReceipt";
import { ProofThumb, StatusPill } from "./PaymentBadges";
import { ReceiptPreviewDialog } from "./ReceiptPreviewDialog";

const PAGE_SIZE = 10;
// Used only while a search / branch filter is active (one request, cached in state).
const FULL_SIZE = 2000;

export const ApproverPayments = () => {
  const [tab, setTab] = useState<"pending" | "all">("pending");

  const [pending, setPending] = useState<PaymentTransaction[]>([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [pendingPage, setPendingPage] = useState(0);

  const [all, setAll] = useState<PaymentTransaction[]>([]);
  const [allTotal, setAllTotal] = useState(0);
  const [allPage, setAllPage] = useState(0);

  const [loading, setLoading] = useState(true);
  const [rejectTarget, setRejectTarget] = useState<PaymentTransaction | null>(null);
  const [remarks, setRemarks] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<PaymentTransaction | null>(null);

  // Search (tenant name) + branch filter. They work on the FULL list so every
  // transaction is searched, not just the 10 rows of the current page.
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("ALL");
  const [fullAll, setFullAll] = useState<PaymentTransaction[]>([]);
  const [fullLoaded, setFullLoaded] = useState(false);
  const [filterPage, setFilterPage] = useState(0);

  const load = async (pPage = pendingPage, aPage = allPage) => {
    setLoading(true);

    const [pendingResult, allResult, fullResult] = await Promise.allSettled([
      fetchPendingPayments(pPage, PAGE_SIZE),
      fetchAllPayments(aPage, PAGE_SIZE),
      fetchAllPayments(0, FULL_SIZE),
    ]);

    if (fullResult.status === "fulfilled") {
      setFullAll(fullResult.value.content);
      setFullLoaded(true);
    } else {
      console.error("Failed to load full payment list:", fullResult.reason);
    }

    if (pendingResult.status === "fulfilled") {
      setPending(pendingResult.value.content);
      setPendingTotal(pendingResult.value.totalElements);
    } else {
      console.error("Failed to load pending payments:", pendingResult.reason);
      toast.error("Failed to load pending payments");
    }

    if (allResult.status === "fulfilled") {
      setAll(allResult.value.content);
      setAllTotal(allResult.value.totalElements);
    } else {
      console.error("Failed to load all payments:", allResult.reason);
      toast.error("Failed to load payment transactions");
    }

    setLoading(false);
  };

  useEffect(() => {
    load(0, 0);
  }, []);

  const approve = async (id: number) => {
    setBusyId(id);
    try {
      await approvePayment(id);
      toast.success("Payment approved and applied to rent");
      await load(pendingPage, allPage);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to approve payment");
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    try {
      await rejectPayment(rejectTarget.id, remarks);
      toast.success("Payment rejected");
      setRejectTarget(null);
      setRemarks("");
      await load(pendingPage, allPage);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Failed to reject payment");
    } finally {
      setBusyId(null);
    }
  };

  const filtersActive = search.trim() !== "" || branchFilter !== "ALL";

  const branchOptions = useMemo(() => {
    const names = new Set<string>();
    [...fullAll, ...all, ...pending].forEach((r) => {
      if (r.branchName) names.add(r.branchName);
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [fullAll, all, pending]);

  const filteredAll = useMemo(() => {
    const q = search.trim().toLowerCase();
    return fullAll
      .filter(
        (r) =>
          (branchFilter === "ALL" || r.branchName === branchFilter) &&
          (!q || (r.tenantName ?? "").toLowerCase().includes(q))
      )
      .sort(
        (a, b) =>
          (a.tenantName ?? "").localeCompare(b.tenantName ?? "", undefined, { sensitivity: "base" }) ||
          String(a.roomNumber ?? "").localeCompare(String(b.roomNumber ?? ""), undefined, {
            numeric: true,
            sensitivity: "base",
          }) ||
          String(b.submittedAt).localeCompare(String(a.submittedAt))
      );
  }, [fullAll, search, branchFilter]);

  const filteredPending = useMemo(
    () => filteredAll.filter((r) => r.status === "PENDING_VERIFICATION"),
    [filteredAll]
  );

  const useFull = filtersActive || fullLoaded;

  useEffect(() => {
    setFilterPage(0);
  }, [search, branchFilter, tab]);

  const pendingCount = useFull ? filteredPending.length : pendingTotal;
  const allCount = useFull ? filteredAll.length : allTotal;

  const filteredList = tab === "pending" ? filteredPending : filteredAll;
  const rows = useFull
    ? filteredList.slice(filterPage * PAGE_SIZE, (filterPage + 1) * PAGE_SIZE)
    : tab === "pending" ? pending : all;
  const total = useFull ? filteredList.length : tab === "pending" ? pendingTotal : allTotal;
  const currentPage = useFull ? filterPage : tab === "pending" ? pendingPage : allPage;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const goToPage = (p: number) => {
    const clamped = Math.min(Math.max(p, 0), totalPages - 1);
    if (useFull) {
      setFilterPage(clamped);
    } else if (tab === "pending") {
      setPendingPage(clamped);
      load(clamped, allPage);
    } else {
      setAllPage(clamped);
      load(pendingPage, clamped);
    }
  };

  return (
    <div>
      <div className="payment-verification-header flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold">Payment Verification</h1>
          {/* A11Y: this is the exact element Lighthouse flagged
              (text-muted-foreground on the #f8fafc page background). */}
          <p className="text-sm text-slate-600">Review tenant-submitted payments and proof documents</p>
        </div>
        <div className="payment-mobile-tabs flex gap-2">
          <Button
            variant={tab === "pending" ? "default" : "outline"}
            size="sm"
            className="rounded-xl"
            aria-pressed={tab === "pending"}
            onClick={() => setTab("pending")}
          >
            Pending ({pendingCount})
          </Button>
          <Button
            variant={tab === "all" ? "default" : "outline"}
            size="sm"
            className="rounded-xl"
            aria-pressed={tab === "all"}
            onClick={() => setTab("all")}
          >
            All Transactions ({allCount})
          </Button>
        </div>
      </div>

      <div className="payment-filters flex flex-wrap items-center gap-3 mb-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input
            aria-label="Search by tenant name"
            placeholder="Search tenant name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl bg-white pl-9"
          />
        </div>

        <Select value={branchFilter} onValueChange={setBranchFilter}>
          <SelectTrigger aria-label="Filter by branch" className="w-full sm:w-64 rounded-xl bg-white">
            <SelectValue placeholder="All Branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Branches</SelectItem>
            {branchOptions.map((b) => (
              <SelectItem key={b} value={b}>{b}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {filtersActive && (
          <Button
            variant="ghost"
            size="sm"
            className="gap-1 rounded-xl text-slate-600"
            onClick={() => { setSearch(""); setBranchFilter("ALL"); }}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Clear filters
          </Button>
        )}
      </div>

      <Card className="p-0 overflow-hidden rounded-[24px]">
        <Table className="[&_th]:text-center [&_td]:text-center [&_th]:align-middle [&_td]:align-middle [&_th]:px-3 [&_td]:px-3 [&_th]:whitespace-normal [&_td]:whitespace-normal [&_td]:break-words">
          <TableHeader>
            <TableRow>
              <TableHead>Tenant</TableHead>
              <TableHead>Room / Branch</TableHead>
              <TableHead>Period</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Txn ID</TableHead>
              <TableHead>Proof</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={9} className="text-center text-slate-600 py-8">Loading…</TableCell></TableRow>
            ) : rows.length === 0 ? (
              <TableRow><TableCell colSpan={9} className="text-center text-slate-600 py-8">
                {filtersActive
                  ? "No transactions match your search / branch filter"
                  : tab === "pending" ? "No payments awaiting verification" : "No transactions yet"}
              </TableCell></TableRow>
            ) : rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.tenantName}</TableCell>
                <TableCell className="text-slate-600">{r.roomNumber ?? "—"}{r.branchName ? ` · ${r.branchName}` : ""}</TableCell>
                <TableCell>{formatPaymentPeriod(r)}</TableCell>
                <TableCell className="font-semibold whitespace-nowrap">{fmtCurrency(r.amount)}</TableCell>
                <TableCell>{r.paymentMode}</TableCell>
                <TableCell className="font-mono text-xs break-all">{r.transactionId || "—"}</TableCell>
                <TableCell><ProofThumb path={r.proofDocument} /></TableCell>
                <TableCell>
                  <StatusPill status={r.status} />
                  {r.status === "REJECTED" && r.remarks && (
                    <div className="text-xs text-rose-700 mt-1 max-w-[180px] mx-auto whitespace-normal break-words">{r.remarks}</div>
                  )}
                  {r.status === "APPROVED" && r.verifiedByName && (
                    <div className="text-xs text-slate-600 mt-1">by {r.verifiedByName}</div>
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {tab === "pending" ? (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button
                        size="sm"
                        className="bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                        disabled={busyId === r.id}
                        aria-label={`Approve payment from ${r.tenantName}`}
                        onClick={() => approve(r.id)}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        className="rounded-lg"
                        disabled={busyId === r.id}
                        aria-label={`Reject payment from ${r.tenantName}`}
                        onClick={() => { setRejectTarget(r); setRemarks(""); }}
                      >
                        <XCircle className="h-3.5 w-3.5 mr-1" aria-hidden="true" /> Reject
                      </Button>
                    </div>
                  ) : r.status === "APPROVED" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5 rounded-lg"
                      aria-label={`View receipt for ${r.tenantName}, ${PAYMENT_MONTHS[r.rentMonth - 1]} ${r.rentYear}`}
                      onClick={() => setReceiptTarget(r)}
                    >
                      <ReceiptIcon className="h-3.5 w-3.5" aria-hidden="true" /> Receipt
                    </Button>
                  ) : (
                    <span className="text-xs text-slate-600">—</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {!loading && total > 0 && (
          <nav aria-label="Pagination" className="flex items-center justify-between px-5 py-3 border-t text-sm text-slate-600">
            <span aria-live="polite">
              Page {currentPage + 1} of {totalPages} · {total} total
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage === 0}
                onClick={() => goToPage(currentPage - 1)}
                className="gap-1 rounded-lg"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /> Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={currentPage >= totalPages - 1}
                onClick={() => goToPage(currentPage + 1)}
                className="gap-1 rounded-lg"
              >
                Next <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </nav>
        )}
      </Card>

      <ReceiptPreviewDialog payment={receiptTarget} onClose={() => setReceiptTarget(null)} />

      <Dialog open={!!rejectTarget} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-sm rounded-[28px]">
          <DialogHeader>
            <DialogTitle>Reject Payment</DialogTitle>
            <DialogDescription>
              Let {rejectTarget?.tenantName} know why this payment couldn't be verified.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="Reason for rejecting this payment"
            placeholder="Reason (e.g. amount mismatch, unreadable screenshot)…"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="rounded-xl"
          />
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" className="rounded-xl" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="destructive" className="rounded-xl" onClick={confirmReject} disabled={busyId === rejectTarget?.id}>Reject Payment</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
