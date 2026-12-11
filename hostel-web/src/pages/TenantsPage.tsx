import { useEffect, useMemo, useState, useRef, useCallback, useReducer } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  addTenant, updateTenant, deleteTenant,
  importTenantsExcel, checkImportDuplicates, getUserRole, getBranchId,
  checkFraud, markAbsconded, resolveAbsconded,
  getPendingTenants, approveAndAllocateTenant,
  cancelCheckoutNotice, fetchTenantsInNoticePeriod,
  transferTenantRoomBed, getTenantTransferHistory,
  exportTenantsExcel,
} from "@/lib/store";
import AbscondedListButton from "@/components/AbscondedListButton";
import {
  Room, Bed, Tenant, Branch, FraudCheckResponse,
  TenantTransferRequest, TenantTransferResponse, TenantStay,
} from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogFooter, DialogDescription, DialogClose, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectTrigger, SelectContent, SelectItem, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  UserPlus, Eye, Search, Pencil, Trash2,
  ShieldCheck, UserX, FileCheck2,
  Download, RefreshCw, ChevronLeft, ChevronRight, X, ClipboardCheck,
  CalendarClock, Ban, ArrowRightCircle, MoreHorizontal,
  ArrowLeftRight, History, FileSpreadsheet, RotateCcw,
  Loader2, Phone, ShieldX,
} from "lucide-react";
import CheckoutReportButton from "@/components/CheckoutReportButton";
import { usePropertyType } from "@/lib/propertyType";
import {
  ApproveFormState,
  computeDailyTotal,
  EMPTY_APPROVE_FORM,
  EMPTY_FORM,
  EMPTY_TRANSFER_FORM,
  fetchAllPages,
  fetchAndNormalizeBranches,
  fetchBedsFresh,
  fetchRoomsFresh,
  fetchTenantsPage,
  FormState,
  formReducer,
  getApiOrigin,
  getBranchDisplayName,
  getBranchRawId,
  getPageNumbers,
  getRoomUnitId,
  getRoomUnitName,
  getTodayISO,
  isBedOccupied,
  isValidPhone,
  limitRef,
  MAX_FILE_SIZE,
  PAGE_SIZE,
  PHONE_LENGTH,
  REF_DATA_CACHE_MS,
  roomFreeBeds,
  TransferFormState,
} from "@/components/tenants/tenantHelpers";
import TenantForm from "@/components/tenants/TenantForm";
import RoomFilterDropdown from "@/components/tenants/TenantRoomFilterDropdown";
import FraudCard from "@/components/tenants/TenantFraudCard";
import {
  ApproveAllocateDialog,
  ChangeAbscondedStatusDialog,
  ConfirmActionDialog,
  ExcelImportConfirmDialog,
  MarkAbscondedDialog,
  TransferHistoryDialog,
  TransferRoomDialog,
  ViewTenantDialog,
} from "@/components/tenants/TenantDialogs";
/* ══════════════════════════════════════════════════════════════════
   PAGE COMPONENT
   ══════════════════════════════════════════════════════════════════ */
const TenantsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const role     = getUserRole()?.toUpperCase();
  const branchId = getBranchId();
  const isWarden = role === "WARDEN";

  /* Business Model property type (ROOM / FLAT / null = not configured).
     ROOM property: an AC room behaves exactly like a non-AC room — only the
     normal "Current EB Reading" (joinReading) is shown/sent, never an AC join reading.
     FLAT property: unchanged (AC rooms still show / send the AC join reading). */
  const { propertyType } = usePropertyType();
  const showAcReadings = propertyType !== "ROOM";

  const [rooms,    setRooms]    = useState<Room[]>([]);
  const allRoomsRef = useRef<Room[]>([]);

  /* Beds are loaded per room, on demand (see ensureBeds). `beds` holds the beds of
     every room fetched so far; allBedsRef mirrors it for the non-reactive lookups. */
  const [beds,     setBeds]     = useState<Bed[]>([]);
  const allBedsRef = useRef<Bed[]>([]);
  const loadedBedRooms = useRef<Set<number>>(new Set());
  const bedsInFlight   = useRef<Map<number, Promise<void>>>(new Map());
  const [bedsLoadingCount, setBedsLoadingCount] = useState(0);
  const bedsLoading = bedsLoadingCount > 0;

  const [branches, setBranches] = useState<Branch[]>([]);
  const [wardenBranchName, setWardenBranchName] = useState("");

  const refDataFetchedAt = useRef<number>(0);
  /* De-duplicates concurrent non-forced reference-data loads (e.g. the
     initial background load + a dialog opening a moment later). */
  const refInFlight = useRef<Promise<void> | null>(null);

  const formBranches = useMemo(() => {
    if (!isWarden) return branches;
    const own = branches.find((b) => Number(getBranchRawId(b)) === Number(branchId));
    return own ? [own] : [];
  }, [branches, isWarden, branchId]);

  const [tenants,       setTenants]       = useState<Tenant[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page,    setPage]    = useState(0);

  const [search,         setSearch]         = useState("");
  const [selectedBranch, setSelectedBranch] = useState<string>(
    isWarden ? String(branchId ?? "all") : "all"
  );
  const selectedBranchRef = useRef(selectedBranch);
  useEffect(() => { selectedBranchRef.current = selectedBranch; }, [selectedBranch]);

  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const selectedStatusRef = useRef(selectedStatus);
  useEffect(() => { selectedStatusRef.current = selectedStatus; }, [selectedStatus]);

  const [selectedRoom, setSelectedRoom] = useState<string>("all");
  const selectedRoomRef = useRef(selectedRoom);
  useEffect(() => { selectedRoomRef.current = selectedRoom; }, [selectedRoom]);

  /* Sort order: "room" = Room Wise (default), "nameAsc" = Name A–Z, "nameDesc" = Name Z–A. */
  const [selectedSort, setSelectedSort] = useState<string>("room");
  const selectedSortRef = useRef(selectedSort);
  useEffect(() => { selectedSortRef.current = selectedSort; }, [selectedSort]);

  const [addOpen,    setAddOpen]    = useState(false);
  const [editOpen,   setEditOpen]   = useState(false);
  const [viewOpen,   setViewOpen]   = useState(false);
  const [editTenant, setEditTenant] = useState<Tenant | null>(null);
  const [viewTenant, setViewTenant] = useState<Tenant | null>(null);

  const [liveFraud,      setLiveFraud]      = useState<FraudCheckResponse | null>(null);
  const [addResultFraud, setAddResultFraud] = useState<FraudCheckResponse | null>(null);

  const [abscondOpen,   setAbscondOpen]   = useState(false);
  const [abscondTarget, setAbscondTarget] = useState<Tenant | null>(null);
  const [abscondReason, setAbscondReason] = useState("");

  /* Change an ABSCONDED tenant to Active (returned) or Checked Out. */
  const [resolveOpen,   setResolveOpen]   = useState(false);
  const [resolveTarget, setResolveTarget] = useState<Tenant | null>(null);
  const [resolveStatus, setResolveStatus] = useState<"ACTIVE" | "CHECKED_OUT" | "">("");
  const [resolveNote,   setResolveNote]   = useState("");
  const [resolving,     setResolving]     = useState(false);

  const [excelFile, setExcelFile] = useState<File | null>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);
  const autoImportOnSelectRef = useRef(false);

  /* Excel import: when the sheet contains tenants that are already saved
     (matched by phone), ask Yes / No before importing.
       Yes -> existing tenants are updated AND new ones are added.
       No  -> only the new tenants are added; existing ones are left untouched. */
  const [importDupOpen, setImportDupOpen] = useState(false);
  const [importDupFile, setImportDupFile] = useState<File | null>(null);
  const [importDupList, setImportDupList] = useState<string[]>([]);
  const [importChecking, setImportChecking] = useState(false);

  /* True while the tenant-list .xlsx is being generated/downloaded. */
  const [exporting, setExporting] = useState(false);

  const [form, dispatch] = useReducer(
    formReducer,
    EMPTY_FORM,
    (init) => ({ ...init, checkInDate: getTodayISO() })
  );

  const [formErrors, setFormErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const clearFormError = useCallback((field: keyof FormState) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const [pendingTenants, setPendingTenants] = useState<Tenant[]>([]);
  const [approveOpen,    setApproveOpen]    = useState(false);
  const [approveTarget,  setApproveTarget]  = useState<Tenant | null>(null);
  const [approveForm,    setApproveForm]    = useState<ApproveFormState>(EMPTY_APPROVE_FORM);

  const [transferOpen,       setTransferOpen]       = useState(false);
  const [transferTarget,     setTransferTarget]     = useState<Tenant | null>(null);
  const [transferForm,       setTransferForm]       = useState<TransferFormState>(EMPTY_TRANSFER_FORM);
  const [transferSubmitting, setTransferSubmitting] = useState(false);
  const [transferErrors,     setTransferErrors]     = useState<Record<string, string>>({});
  // Search text for the "New Room" dropdown in the Transfer dialog.
  const [transferRoomSearch, setTransferRoomSearch] = useState("");

  const [historyOpen,   setHistoryOpen]   = useState(false);
  const [historyTarget, setHistoryTarget] = useState<Tenant | null>(null);
  const [historyList,   setHistoryList]   = useState<TenantTransferResponse[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadPendingTenants = useCallback(async () => {
    try {
      const list = await getPendingTenants();
      setPendingTenants(Array.isArray(list) ? list : []);
    } catch {
      // non-critical — the pending list simply won't refresh this cycle
    }
  }, []);

  const [noticeTenants,       setNoticeTenants]       = useState<Tenant[]>([]);
  const [noticeTotalElements, setNoticeTotalElements] = useState(0);
  const [noticeLoading,       setNoticeLoading]       = useState(false);

  const loadNoticeTenants = useCallback(async () => {
    setNoticeLoading(true);
    try {
      const unitParam = isWarden ? String(branchId ?? "") : selectedBranchRef.current;
      const { content, totalElements } = await fetchTenantsInNoticePeriod(0, 10, unitParam);
      setNoticeTenants(Array.isArray(content) ? content : []);
      setNoticeTotalElements(totalElements ?? 0);
    } catch {
      // non-critical — the notice-period list simply won't refresh this cycle
    } finally {
      setNoticeLoading(false);
    }
  }, [isWarden, branchId]);

  const [confirmState, setConfirmState] = useState<{
    title: string;
    description?: string;
    confirmLabel?: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);

  const askConfirm = (
    title: string,
    onConfirm: () => void,
    options?: { description?: string; confirmLabel?: string; danger?: boolean }
  ) => {
    setConfirmState({ title, onConfirm, ...options });
  };

  /* ── Live fraud check ── */
  const fraudDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!addOpen) return;
    if (!form.phone && !form.idProofNumber) { setLiveFraud(null); return; }
    if (fraudDebounce.current) clearTimeout(fraudDebounce.current);
    fraudDebounce.current = setTimeout(async () => {
      try {
        const result = await checkFraud(form.phone || undefined, form.idProofNumber || undefined);
        setLiveFraud(result.fraud ? result : null);
      } catch { /* non-critical */ }
    }, 600);
    return () => { if (fraudDebounce.current) clearTimeout(fraudDebounce.current); };
  }, [form.phone, form.idProofNumber, addOpen]);

  /* Pre-select branch (and the filtered room) when the Check-In dialog opens.
     The bed is NOT picked here any more — the beds of the room are loaded on
     demand, and the effect further below picks the first free one when they arrive. */
  useEffect(() => {
    if (!addOpen) return;
    if (form.branchId) return; // already set — don't clobber a manual pick on reopen

    let targetBranchId: number | null = null;
    if (isWarden && branchId != null) {
      targetBranchId = Number(branchId);
    } else if (!isWarden && selectedBranch && selectedBranch !== "all") {
      targetBranchId = Number(selectedBranch);
    }
    if (targetBranchId == null) return;

    dispatch({ type: "set", field: "branchId", value: targetBranchId });

    if (selectedRoom && selectedRoom !== "all") {
      const filteredRoom = allRoomsRef.current.find((r) => Number(r.id) === Number(selectedRoom));
      if (filteredRoom && Number(getRoomUnitId(filteredRoom)) === targetBranchId) {
        dispatch({ type: "set", field: "roomId", value: Number(selectedRoom) });
      }
    }
  }, [addOpen, isWarden, branchId, selectedBranch, selectedRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Refresh reference data (rooms + branches) ──
     PERFORMANCE: rooms and branches are fetched in parallel and concurrent
     non-forced calls share one in-flight request. A forced call (after add /
     edit / transfer) always starts a fresh fetch so it never returns stale data.
     Beds are NOT fetched here — see ensureBeds. */
  const refreshReferenceData = useCallback((force = false): Promise<void> => {
    if (!force && Date.now() - refDataFetchedAt.current < REF_DATA_CACHE_MS) return Promise.resolve();
    if (!force && refInFlight.current) return refInFlight.current;

    const run = (async () => {
      try {
        const scopeUnitId = isWarden
          ? Number(branchId)
          : (selectedBranchRef.current !== "all" ? Number(selectedBranchRef.current) : undefined);

        const [allRooms, allBranches] = await Promise.all([
          fetchAllPages<Room>((pg, size) => limitRef(() => fetchRoomsFresh(pg, size, force, scopeUnitId))),
          fetchAndNormalizeBranches(),
        ]);

        allRoomsRef.current = allRooms;

        const filteredRooms = isWarden
          ? allRooms.filter((r) => Number(getRoomUnitId(r)) === Number(branchId))
          : allRooms;

        setRooms(filteredRooms);
        setBranches(allBranches);

        if (isWarden) {
          const matchedBranch = allBranches.find(
            (b) => Number(getBranchRawId(b)) === Number(branchId)
          );
          let resolvedName = getBranchDisplayName(matchedBranch);
          if (!resolvedName && filteredRooms.length > 0) {
            resolvedName = getRoomUnitName(filteredRooms[0]);
          }
          setWardenBranchName(resolvedName || `Branch ${branchId}`);
        }

        refDataFetchedAt.current = Date.now();
      } catch { /* non-critical */ }
      finally {
        if (refInFlight.current === run) refInFlight.current = null;
      }
    })();

    if (!force) refInFlight.current = run;
    return run;
  }, [isWarden, branchId]);

  /* ── Beds of ONE room, fetched on demand ──
     GET /beds?roomId=.. returns only that room's beds, so opening a dialog costs
     a request or two instead of ~25. Results are cached per room; `force`
     re-fetches. Concurrent non-forced calls for a room share one request. */
  const ensureBeds = useCallback((roomId: number | "" | null | undefined, force = false): Promise<void> => {
    const id = Number(roomId);
    if (!id || isNaN(id)) return Promise.resolve();
    if (!force && loadedBedRooms.current.has(id)) return Promise.resolve();
    const existing = bedsInFlight.current.get(id);
    if (!force && existing) return existing;

    setBedsLoadingCount((c) => c + 1);
    const run: Promise<void> = (async () => {
      try {
        const list = await fetchAllPages<Bed>((pg, size) =>
          limitRef(() => fetchBedsFresh(pg, size, force, undefined, id))
        );
        allBedsRef.current = [...allBedsRef.current.filter((b) => Number(b.roomId) !== id), ...list];
        setBeds((prev) => [...prev.filter((b) => Number(b.roomId) !== id), ...list]);
        loadedBedRooms.current.add(id);
      } catch { /* non-critical */ }
      finally {
        setBedsLoadingCount((c) => Math.max(c - 1, 0));
        if (bedsInFlight.current.get(id) === run) bedsInFlight.current.delete(id);
      }
    })();
    bedsInFlight.current.set(id, run);
    return run;
  }, []);

  /* After add / edit / transfer / delete: refresh rooms (their free-bed counts)
     and re-fetch the beds of every room already loaded, so nothing is stale. */
  const reloadBeds = useCallback(async () => {
    await refreshReferenceData(true);
    const ids = [...loadedBedRooms.current];
    await Promise.all(ids.map((id) => ensureBeds(id, true)));
  }, [refreshReferenceData, ensureBeds]);

  const loadTenants = useCallback(async (
    branch?: string,
    pg?: number,
    searchTerm?: string,
    status?: string,
    room?: string,
    sort?: string
  ) => {
    setLoading(true);
    try {
      const activeBranch = branch ?? selectedBranchRef.current;
      const activePage   = pg ?? page;
      const activeSearch = searchTerm ?? search;
      const activeStatus = status ?? selectedStatusRef.current;
      const activeRoom   = room ?? selectedRoomRef.current;
      const activeSort   = sort ?? selectedSortRef.current;
      const { content, totalElements: total } =
        await fetchTenantsPage(activePage, PAGE_SIZE, activeBranch, activeSearch, activeStatus, activeRoom, activeSort);
      setTenants(content);
      setTotalElements(total);
    } catch {
      toast.error("Failed to load tenants");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, search]);

  const loadTenantsRef = useRef(loadTenants);
  useEffect(() => { loadTenantsRef.current = loadTenants; }, [loadTenants]);

  const loadNoticeTenantsRef = useRef(loadNoticeTenants);
  useEffect(() => { loadNoticeTenantsRef.current = loadNoticeTenants; }, [loadNoticeTenants]);

  /* ── Initial load ──
     PERFORMANCE: the tenants table is the only request needed to paint the page,
     so it goes out first, on its own. Pending approvals, the notice-period list
     and the rooms/branches lookups start as soon as it has answered, so they no
     longer compete with it for the browser's 6 connections and the backend's
     database connections. Beds are not loaded at all until a dialog needs them. */
  const refLoaded = useRef(false);
  useEffect(() => {
    if (refLoaded.current) return;
    refLoaded.current = true;
    loadTenants(isWarden ? String(branchId) : "all", 0).finally(() => {
      loadPendingTenants();
      loadNoticeTenants();
      refreshReferenceData(true);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Rooms are re-fetched whenever a dialog that picks a room opens, and the
  // per-room bed cache is dropped so occupancy is fresh when the dialog opens.
  useEffect(() => {
    if (addOpen || editOpen || approveOpen || transferOpen) {
      loadedBedRooms.current.clear();
      refreshReferenceData(transferOpen);
    }
  }, [addOpen, editOpen, approveOpen, transferOpen, refreshReferenceData]);

  /* Load the beds of whichever room the open dialog is working with. */
  useEffect(() => {
    if ((addOpen || editOpen) && form.roomId) ensureBeds(form.roomId);
  }, [addOpen, editOpen, form.roomId, ensureBeds]);

  useEffect(() => {
    if (approveOpen && approveForm.roomId) ensureBeds(approveForm.roomId);
  }, [approveOpen, approveForm.roomId, ensureBeds]);

  useEffect(() => {
    if (!transferOpen) return;
    if (transferTarget?.roomId) ensureBeds(transferTarget.roomId); // for "Current Bed"
    if (transferForm.roomId)    ensureBeds(transferForm.roomId);
  }, [transferOpen, transferTarget?.roomId, transferForm.roomId, ensureBeds]);

  /* Check-In dialog: once the beds of the chosen room are in, pick the first free
     one if the user hasn't chosen a bed yet. */
  useEffect(() => {
    if (!addOpen || !form.roomId || form.bedId) return;
    const free = beds.find(
      (b) => Number(b.roomId) === Number(form.roomId) && !isBedOccupied(b)
    );
    if (free) dispatch({ type: "set", field: "bedId", value: free.id });
  }, [addOpen, form.roomId, form.bedId, beds]);

  const prevSelectedBranch = useRef(selectedBranch);
  useEffect(() => {
    if (prevSelectedBranch.current === selectedBranch) return;
    prevSelectedBranch.current = selectedBranch;
    setSelectedRoom("all");
    prevSelectedRoom.current = "all";
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, undefined, "all");
    loadNoticeTenants();
  }, [selectedBranch]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevSelectedStatus = useRef(selectedStatus);
  useEffect(() => {
    if (prevSelectedStatus.current === selectedStatus) return;
    prevSelectedStatus.current = selectedStatus;
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, selectedStatus);
  }, [selectedStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const prevSelectedRoom = useRef(selectedRoom);
  useEffect(() => {
    if (prevSelectedRoom.current === selectedRoom) return;
    prevSelectedRoom.current = selectedRoom;
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, selectedStatus, selectedRoom);
  }, [selectedRoom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Sort order changed (Room Wise / Name A–Z / Name Z–A) → back to page 1 and reload. */
  const prevSelectedSort = useRef(selectedSort);
  useEffect(() => {
    if (prevSelectedSort.current === selectedSort) return;
    prevSelectedSort.current = selectedSort;
    setPage(0);
    loadTenants(selectedBranch, 0, undefined, selectedStatus, selectedRoom, selectedSort);
  }, [selectedSort]); // eslint-disable-line react-hooks/exhaustive-deps

  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevSearch = useRef(search);
  useEffect(() => {
    if (prevSearch.current === search) return;
    prevSearch.current = search;
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    searchDebounce.current = setTimeout(() => {
      setPage(0);
      loadTenants(selectedBranchRef.current, 0, search);
    }, 400);
    return () => { if (searchDebounce.current) clearTimeout(searchDebounce.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  /* ── INCOMING NAVIGATION STATE ── */
  useEffect(() => {
    const navState = location.state as
      { unitId?: number | string; roomId?: number | string; openAddTenant?: boolean } | null;
    if (!navState?.openAddTenant) return;

    if (!isWarden) {
      if (navState.unitId != null) {
        dispatch({ type: "set", field: "branchId", value: Number(navState.unitId) });
      }
      if (navState.roomId != null) {
        dispatch({ type: "set", field: "roomId", value: Number(navState.roomId) });
      }
    }
    setAddOpen(true);

    window.history.replaceState({}, document.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, isWarden]);

  const roomNo = useCallback((id?: number | null) =>
    allRoomsRef.current.find((r) => Number(r.id) === Number(id))?.roomNumber ?? "-",
  []);

  const bedNo = useCallback((id?: number | null) =>
    allBedsRef.current.find((b) => Number(b.id) === Number(id))?.bedNumber ?? "-",
  []);

  const branchName = useCallback((rId?: number | null): string => {
    if (rId == null) return "-";
    const room = allRoomsRef.current.find((r) => Number(r.id) === Number(rId));
    if (!room) return "-";

    const fromNested = getRoomUnitName(room);
    if (fromNested) return fromNested;

    const unitId = getRoomUnitId(room);
    if (!isNaN(unitId)) {
      const branch = branches.find((b) => Number(getBranchRawId(b)) === unitId);
      const fromBranch = getBranchDisplayName(branch);
      if (fromBranch) return fromBranch;
    }

    return "-";
  }, [branches]);

  const roomFilterOptions = useMemo(() => {
    const scoped = selectedBranch === "all"
      ? rooms
      : rooms.filter((r) => Number(getRoomUnitId(r)) === Number(selectedBranch));
    return [...scoped].sort((a, b) =>
      a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })
    );
  }, [rooms, selectedBranch]);

  /* Does this room still have a free bed? Uses the room's own free count first
     (no beds needed), then falls back to whatever beds are loaded. */
  const roomHasFreeBed = useCallback((room: Room): boolean => {
    const free = roomFreeBeds(room);
    if (free != null) return free > 0;
    const roomBeds = beds.filter((b) => Number(b.roomId) === Number(room.id));
    if (roomBeds.length === 0) return true;
    return roomBeds.some((b) => !isBedOccupied(b));
  }, [beds]);

  /* ── Rooms offered in the Transfer dialog's "New Room" dropdown ──
     • same branch as the tenant's current room (a transfer moves within a hostel)
     • only rooms that still have a free bed (the tenant's own room is always kept,
       so they can still move to another bed in it)
     • sorted 101, 102 … A1, A2 (natural order)
     • filtered by the search box typed in the dropdown                     */
  const transferRoomOptions = useMemo(() => {
    if (!transferTarget) return [] as Room[];

    const currentRoom = rooms.find((r) => Number(r.id) === Number(transferTarget.roomId));
    const unitId = currentRoom ? getRoomUnitId(currentRoom) : NaN;

    const inBranch = !isNaN(unitId)
      ? rooms.filter((r) => Number(getRoomUnitId(r)) === unitId)
      : rooms;

    const term = transferRoomSearch.trim().toLowerCase();

    return inBranch
      .filter((r) => Number(r.id) === Number(transferTarget.roomId) || roomHasFreeBed(r))
      .filter((r) => !term || String(r.roomNumber ?? "").toLowerCase().includes(term))
      .sort((a, b) =>
        String(a.roomNumber ?? "").localeCompare(String(b.roomNumber ?? ""), undefined, { numeric: true })
      );
  }, [rooms, roomHasFreeBed, transferTarget, transferRoomSearch]);

  const extractError = (e: any, fallback: string) => {
    const data = e?.response?.data;
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      const combined = data.errors
        .map((err: any) => (typeof err === "string" ? err : err?.message || err?.defaultMessage))
        .filter(Boolean)
        .join("; ");
      if (combined) return combined;
    }
    return data?.message || data?.error || e?.message || fallback;
  };

  const buildFormData = () => {
    const fd = new FormData();
    if (form.name)          fd.append("name", form.name);
    if (form.phone)         fd.append("phone", form.phone);
    if (form.email)         fd.append("email", form.email);
    if (form.idProofType)   fd.append("idProofType", form.idProofType);
    if (form.idProofNumber) fd.append("idProofNumber", form.idProofNumber);

    // roomId/bedId are @NotNull on the backend — appended unconditionally
    // (rather than "if truthy") so a caller can never silently omit them.
    // The pre-submit checks in handleAdd/handleEdit are what actually stop
    // the user before we get here; this is the last line of defense.
    fd.append("roomId", String(form.roomId));
    fd.append("bedId",  String(form.bedId));

    // form.tenantStay is guaranteed non-blank here: handleAdd/handleEdit
    // both refuse to call buildFormData() until a stay type is chosen.
    fd.append("tenantStay", form.tenantStay || "MONTHLY");

    if (form.tenantStay === "DAILY") {
      // Daily stay has no Advance deposit field in the UI — always send 0 so a
      // value left over from a prior Monthly entry never leaks through.
      fd.append("advance", "0");
      fd.append("noOfDays",     form.noOfDays     || "0");
      fd.append("amountPerDay", form.amountPerDay || "0");
      // Advance EB Amount (₹) — the only EB figure that feeds totalAmount.
      fd.append("ebAmount",     form.ebAmount     || "0");
      // Current EB Reading (meter) — stored on the tenant as joinReading.
      fd.append("joinReading",  form.currentReading || "0");
      // ROOM property: AC room == non-AC room, so no AC join reading is sent.
      if (form.acJoinReading && showAcReadings) fd.append("acJoinReading", form.acJoinReading);
    } else {
      fd.append("advance", form.advance || "0");
      fd.append("monthlyRent",      form.monthlyRent      || "0");
      fd.append("registrationFees", form.registrationFees || "0");
      fd.append("joinReading",      form.currentReading   || "0");
      // ROOM property: AC room == non-AC room, so no AC join reading is sent.
      if (form.acJoinReading && showAcReadings) fd.append("acJoinReading", form.acJoinReading);
    }

    // Pending Amount (₹) applies to both stay types; blank is stored as 0.
    fd.append("pendingAmount", form.pendingAmount.trim() || "0");

    if (form.checkInDate)   fd.append("checkInDate", form.checkInDate);
    if (form.idProofDoc)    fd.append("idProofDocument", form.idProofDoc);
    if (form.tenantPhoto)   fd.append("tenantPhoto", form.tenantPhoto);
    return fd;
  };

  const validateForm = (): Partial<Record<keyof FormState, string>> => {
    const errors: Partial<Record<keyof FormState, string>> = {};

    if (!form.name.trim()) errors.name = "Name is required";

    if (!form.phone) {
      errors.phone = "Phone is required";
    } else if (!isValidPhone(form.phone)) {
      errors.phone = `Phone number must be exactly ${PHONE_LENGTH} digits`;
    }

    if (!form.branchId) errors.branchId = "Branch is required";
    if (!form.roomId)   errors.roomId   = "Room is required";
    if (!form.bedId)    errors.bedId    = "Bed is required";

    if (!form.tenantStay) {
      errors.tenantStay = "Tenant stay type is required";
    } else if (form.tenantStay === "DAILY") {
      // Mirrors the backend: noOfDays @Min(1), amountPerDay @Min(0) — "0" is a valid rate but not a valid day count.
      if (form.noOfDays === "" || isNaN(Number(form.noOfDays)) || Number(form.noOfDays) < 1) {
        errors.noOfDays = "Number of days is required (minimum 1)";
      }
      if (form.amountPerDay === "" || isNaN(Number(form.amountPerDay)) || Number(form.amountPerDay) < 0) {
        errors.amountPerDay = "Amount per day is required";
      }
    }

    // Mirrors the backend: pendingAmount is a whole number @Min(0). Blank is allowed (-> 0).
    const pending = form.pendingAmount.trim();
    if (pending !== "") {
      if (isNaN(Number(pending)) || Number(pending) < 0) {
        errors.pendingAmount = "Pending amount cannot be negative";
      } else if (!/^\d{1,9}$/.test(pending)) {
        errors.pendingAmount = "Enter a whole number (no decimals)";
      }
    }

    return errors;
  };

const handleAdd = async () => {
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill in the highlighted required fields");
      return;
    }
    setFormErrors({});
    try {
      const newTenant: Tenant = await addTenant(buildFormData());
      const fraudCheck = (newTenant as any)?.fraudCheck ?? null;
      if (fraudCheck?.fraud) {
        setAddResultFraud(fraudCheck);
        toast.warning("Tenant added — but fraud history was detected. Review the alert.");
      } else {
        const hadInlineLogin = !!form.email;

        setAddOpen(false);
        dispatch({ type: "reset" });
        setLiveFraud(null);
        toast.success(
          hadInlineLogin
            ? "Tenant added and login created — credentials emailed"
            : "Tenant added"
        );
      }
      setPage(0);
      await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to add tenant"));
    }
  };

  const handleEdit = async () => {
    if (!editTenant) return;
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      toast.error("Please fill in the highlighted required fields");
      return;
    }
    setFormErrors({});
    try {
      await updateTenant(editTenant.id, buildFormData());
      toast.success(
        form.email
          ? "Tenant updated and login created — credentials emailed"
          : "Tenant updated"
      );
      setEditOpen(false);
      dispatch({ type: "reset" });
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Update failed"));
    }
  };

  const handleDeleteTenant = (tenant: Tenant) => {
    askConfirm(
      `Delete tenant "${tenant.name}"?`,
      async () => {
        try {
          await deleteTenant(tenant.id);
          toast.success("Tenant deleted");
          await Promise.all([loadTenantsRef.current(), reloadBeds(), loadPendingTenants()]);
        } catch (e: any) {
          toast.error(extractError(e, "Delete failed"));
        }
      },
      { description: "This action cannot be undone.", confirmLabel: "Delete", danger: true }
    );
  };

  const handleMarkAbsconded = async () => {
    if (!abscondTarget) return;
    try {
      await markAbsconded(abscondTarget.id, abscondReason);
      toast.success(`${abscondTarget.name} marked as absconded`);
      setAbscondOpen(false); setAbscondTarget(null); setAbscondReason("");
      await Promise.all([loadTenantsRef.current(), reloadBeds(), loadNoticeTenantsRef.current()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to mark absconded"));
    }
  };

  /* Absconded -> Active (tenant returned, previous bed must still be free)
     or Absconded -> Checked Out (stay formally closed). */
  const handleResolveAbsconded = async () => {
    if (!resolveTarget) return;
    if (!resolveStatus) { toast.error("Select Active or Checked Out"); return; }
    setResolving(true);
    try {
      await resolveAbsconded(resolveTarget.id, resolveStatus, resolveNote);
      toast.success(
        `${resolveTarget.name} is now ${resolveStatus === "ACTIVE" ? "Active" : "Checked Out"}`
      );
      setResolveOpen(false);
      setResolveTarget(null);
      setResolveStatus("");
      setResolveNote("");
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to change status"));
    } finally {
      setResolving(false);
    }
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    if (!approveForm.roomId || !approveForm.bedId) {
      toast.error("Select a room and bed"); return;
    }
    try {
      await approveAndAllocateTenant(approveTarget.id, {
        roomId: Number(approveForm.roomId),
        bedId: Number(approveForm.bedId),
        advance: approveForm.advance ? Number(approveForm.advance) : 0,
        registrationFees: approveForm.registrationFees ? Number(approveForm.registrationFees) : 0,
        monthlyRent: approveForm.monthlyRent ? Number(approveForm.monthlyRent) : 0,
        joinReading: approveForm.joinReading ? Number(approveForm.joinReading) : 0,
        // ROOM property: AC room == non-AC room, so no AC join reading is sent.
        acJoinReading: showAcReadings && approveForm.acJoinReading ? Number(approveForm.acJoinReading) : undefined,
      });
      toast.success(`${approveTarget.name} approved and checked in`);
      setApproveOpen(false);
      setApproveTarget(null);
      setApproveForm(EMPTY_APPROVE_FORM);
      setPage(0);
      await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds(), loadPendingTenants()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to approve tenant"));
    }
  };

  const openApproveDialog = (t: Tenant) => {
    setApproveTarget(t);
    setApproveForm({
      ...EMPTY_APPROVE_FORM,
      branchId: isWarden && branchId != null ? Number(branchId) : "",
    });
    setApproveOpen(true);
  };

  /* ROOM property → undefined → the AC Join Reading field is never shown. */
  const approveRoomHostelType = showAcReadings
    ? rooms.find((r) => r.id === Number(approveForm.roomId))?.hostelType
    : undefined;

  /* ── Room / Bed Transfer ─────────────────────────────────────── */
  const openTransferDialog = (t: Tenant) => {
    setTransferTarget(t);
    setTransferForm({ ...EMPTY_TRANSFER_FORM, effectiveDate: getTodayISO() });
    setTransferErrors({});
    setTransferRoomSearch("");
    setTransferOpen(true);
  };

  /* ROOM property → undefined → the AC reading fields are never shown or required. */
  const transferRoomHostelType = showAcReadings
    ? rooms.find((r) => r.id === Number(transferForm.roomId))?.hostelType
    : undefined;

  const validateTransferForm = (): boolean => {
    const errs: Record<string, string> = {};
    if (!transferForm.roomId) errs.roomId = "Select a new room";
    if (!transferForm.bedId) errs.bedId = "Select a new bed";
    if (transferForm.newRent === "" || Number(transferForm.newRent) < 0) {
      errs.newRent = "Enter a valid rent amount";
    }
    if (!transferForm.effectiveDate) {
      errs.effectiveDate = "Effective date is required";
    } else if (transferTarget?.checkInDate && transferForm.effectiveDate < transferTarget.checkInDate) {
      errs.effectiveDate = "Effective date cannot be before the tenant's check-in date";
    }
    if (
      transferTarget &&
      transferForm.roomId !== "" &&
      transferForm.bedId !== "" &&
      Number(transferForm.roomId) === Number(transferTarget.roomId) &&
      Number(transferForm.bedId) === Number(transferTarget.bedId)
    ) {
      errs.bedId = "Tenant is already in this room/bed";
    }
    if (
      transferForm.roomId !== "" && transferForm.bedId !== "" &&
      isBedOccupied(beds.find((b) => Number(b.id) === Number(transferForm.bedId)))
    ) {
      errs.bedId = "Selected bed is already occupied";
    }
    if (
      transferRoomHostelType === "AC" &&
      transferForm.newRoomJoinReading !== "" &&
      transferForm.newRoomAcJoinReading === ""
    ) {
      errs.newRoomAcJoinReading = "AC join reading is required for an AC room";
    }
    setTransferErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleTransfer = async () => {
    if (!transferTarget) return;
    if (!validateTransferForm()) return;

    const payload: TenantTransferRequest = {
      newRoomId: Number(transferForm.roomId),
      newBedId: Number(transferForm.bedId),
      newRent: Number(transferForm.newRent),
      effectiveDate: transferForm.effectiveDate,
      reason: transferForm.reason || undefined,
      oldRoomFinalReading: transferForm.oldRoomFinalReading ? Number(transferForm.oldRoomFinalReading) : undefined,
      // ROOM property: AC room == non-AC room, so no AC readings are sent.
      oldRoomAcFinalReading: showAcReadings && transferForm.oldRoomAcFinalReading ? Number(transferForm.oldRoomAcFinalReading) : undefined,
      newRoomJoinReading: transferForm.newRoomJoinReading ? Number(transferForm.newRoomJoinReading) : undefined,
      newRoomAcJoinReading: showAcReadings && transferForm.newRoomAcJoinReading ? Number(transferForm.newRoomAcJoinReading) : undefined,
    };

    setTransferSubmitting(true);
    try {
      await transferTenantRoomBed(transferTarget.id, payload);
      const isFuture = transferForm.effectiveDate > getTodayISO();
      toast.success(
        isFuture
          ? `Transfer scheduled for ${transferForm.effectiveDate}`
          : `${transferTarget.name} transferred successfully`
      );
      setTransferOpen(false);
      setTransferTarget(null);
      setTransferForm(EMPTY_TRANSFER_FORM);
      setTransferRoomSearch("");
      await Promise.all([loadTenantsRef.current(), reloadBeds()]);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to transfer tenant"));
    } finally {
      setTransferSubmitting(false);
    }
  };

  const openHistoryDialog = async (t: Tenant) => {
    setHistoryTarget(t);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      const list = await getTenantTransferHistory(t.id);
      setHistoryList(list);
    } catch (e: any) {
      toast.error(extractError(e, "Failed to load transfer history"));
      setHistoryList([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  /* Excel import.
     - On success the list is reloaded.
     - On failure the list is ALSO reloaded: the backend saves rows one by one, so
       the rows before/after a failing row may already be stored and must show up.
     - The chosen file is ALWAYS forgotten afterwards (finally), so the next click
       on "Import Excel" opens the file chooser again instead of silently
       re-uploading the old file. */
  const performExcelImport = async (file: File, updateExisting = true) => {
    try {
      await importTenantsExcel(file, updateExisting);
      toast.success(
        updateExisting
          ? "Excel imported successfully (existing tenants updated, new tenants added)"
          : "Excel imported successfully (only new tenants added, existing tenants skipped)"
      );
      setPage(0);
      await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds()]);
      window.dispatchEvent(new Event("beds-updated"));
    } catch (e: any) {
      toast.error(extractError(e, "Excel import failed"), { duration: 8000 });
      setPage(0);
      try {
        await Promise.all([loadTenantsRef.current(undefined, 0), reloadBeds()]);
        window.dispatchEvent(new Event("beds-updated"));
      } catch { /* the refresh is best-effort */ }
    } finally {
      setExcelFile(null);
      if (excelInputRef.current) excelInputRef.current.value = "";
    }
  };

  /* Looks for tenants of the sheet that are already saved. None -> import straight
     away; some -> show the Yes / No dialog first. */
  const startExcelImport = async (file: File) => {
    setImportChecking(true);
    try {
      const existing = await checkImportDuplicates(file);
      if (existing.length > 0) {
        setImportDupFile(file);
        setImportDupList(existing);
        setImportDupOpen(true);
        return;
      }
    } catch {
      // If the check itself fails, fall through to a normal import; the backend
      // still validates every row.
    } finally {
      setImportChecking(false);
    }
    await performExcelImport(file, true);
  };

  const cancelExcelImport = () => {
    setImportDupOpen(false);
    setImportDupFile(null);
    setImportDupList([]);
    setExcelFile(null);
    if (excelInputRef.current) excelInputRef.current.value = "";
  };

  const confirmExcelImport = async (updateExisting: boolean) => {
    const file = importDupFile;
    setImportDupOpen(false);
    setImportDupFile(null);
    setImportDupList([]);
    if (file) await performExcelImport(file, updateExisting);
  };

  const handleExcelImport = async () => {
    if (!excelFile) {
      autoImportOnSelectRef.current = true;
      excelInputRef.current?.click();
      return;
    }
    await startExcelImport(excelFile);
  };

  /* Downloads the tenant list as .xlsx using the filters currently selected
     on the page (branch, room, status, search, sort). Clear Filters first to
     export every tenant. */
  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const blob = await exportTenantsExcel({
        unitId: selectedBranch,
        roomId: selectedRoom,
        status: selectedStatus,
        search,
        sortDir: selectedSort,
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `tenants_${getTodayISO()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success("Tenant list downloaded");
    } catch {
      toast.error("Failed to export tenants");
    } finally {
      setExporting(false);
    }
  };

  const handleCancelNotice = (t: Tenant) => {
    askConfirm(
      `Cancel checkout notice for "${t.name}"?`,
      async () => {
        try {
          await cancelCheckoutNotice(t.id);
          toast.success("Checkout notice cancelled");
          await Promise.all([loadTenantsRef.current(), loadNoticeTenantsRef.current()]);
        } catch (e: any) {
          toast.error(extractError(e, "Failed to cancel checkout notice"));
        }
      },
      {
        description: "The tenant will need to submit a new notice before they can check out.",
        confirmLabel: "Cancel Notice",
        danger: true,
      }
    );
  };

  const goToCheckout = (t: Tenant) => {
    navigate("/checkout", { state: { tenantId: t.id } });
  };

  const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));

  const goToPage = (newPage: number) => {
    setPage(newPage);
    loadTenants(selectedBranch, newPage);
  };

  const currentPage1Based = page + 1;
  const pageNumbers = getPageNumbers(currentPage1Based, totalPages);

  const getInitials = (name?: string) => name ? name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'U';

  const statusLabel = (s?: string) => {
    if (!s) return "-";
    if (s === "Checked_Out") return "Checked Out";
    if (s === "PENDING") return "Pending";
    return s;
  };

  const stayLabel = (s?: TenantStay | string | null) => (s === "DAILY" ? "Daily" : "Monthly");

  /* Text colors are the *-700/800 shades so they clear WCAG AA (4.5:1)
     against their pale backgrounds (Lighthouse "color-contrast"). */
  const COLORS = [
    { color: '#6d28d9', bg: '#f3e8ff' },
    { color: '#1d4ed8', bg: '#eff6ff' },
    { color: '#15803d', bg: '#dcfce7' },
    { color: '#9a3412', bg: '#ffedd5' },
    { color: '#be185d', bg: '#fce7f3' },
    { color: '#475569', bg: '#f1f5f9' },
    { color: '#0f766e', bg: '#ccfbf1' },
  ];

  /* ── Render ── */
  return (
    <div className="min-h-full bg-[#fcfcfc] text-gray-900 font-sans pb-10">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        .tn-wrap { font-family: 'Inter', sans-serif; padding: 24px 32px; max-width: 1600px; margin: 0 auto; }

        /* Mobile-only layout refinements; desktop styling stays unchanged. */
        @media (max-width: 640px) {
          .tn-wrap { padding: 16px 12px; width: 100%; min-width: 0; }
          .tn-main-header { display: flex; flex-direction: column; align-items: stretch; gap: 10px; }
          .tn-main-title { font-size: 17px; }
          .tn-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; width: 100%; }
          .tn-controls > button { min-width: 0; width: 100%; justify-content: center; padding: 0 7px; font-size: 12px; white-space: nowrap; }
          .tn-filters-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-bottom: 16px; align-items: stretch; }
          .tn-search-main { width: 100%; min-width: 0; padding: 0 8px; }
          .tn-search-main input { min-width: 0; font-size: 12px; }
          .tn-filters-row > button.tn-clear-btn { grid-column: 1 / -1; justify-self: end; justify-content: flex-end; }
          .tn-filters-row > button[data-state], .tn-filters-row > [role=combobox] { width: 100% !important; min-width: 0; }
          .tn-room-dd { width: 100%; min-width: 0; flex: 1 1 auto; }
          .tn-room-menu { width: 100%; min-width: 0; }
          .tn-table-container { width: 100%; min-width: 0; }
          .tn-table-container > .overflow-x-auto { width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }
          .tn-table { min-width: 1000px; }
          .tn-pagination { flex-direction: column; align-items: center; padding: 12px 8px; gap: 10px; }
          .tn-page-info { text-align: center; font-size: 12px; }
          .tn-page-controls { max-width: 100%; overflow-x: auto; justify-content: flex-start; }
          .tn-page-btn, .tn-page-ellipsis { flex-shrink: 0; }
          .mobile-form-dialog { width: calc(100vw - 20px) !important; max-width: calc(100vw - 20px) !important; max-height: 90dvh; }
          .mobile-form-dialog > div { max-height: 90dvh; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 16px; }
          .mobile-form-dialog .grid { min-width: 0; gap: 10px; }
          .mobile-form-dialog .grid > div { min-width: 0; }
          .mobile-form-dialog input, .mobile-form-dialog button[role=combobox] { min-width: 0; max-width: 100%; }
          .mobile-form-dialog input[type=file] { font-size: 11px; }
        }
        .tn-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px; }
        .tn-stat-card { background: #fff; border-radius: 16px; padding: 20px 24px; border: 1px solid #f1f5f9; box-shadow: 0 1px 2px rgba(0,0,0,0.02); display: flex; align-items: center; justify-content: space-between; gap: 16px; transition: all 0.2s; }
        .tn-stat-card:hover { box-shadow: 0 4px 12px rgba(16,24,40,0.06); transform: translateY(-1px); }
        .tn-stat-icon-wrapper { width: 42px; height: 42px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
        .tn-stat-title { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; color: #64748b; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tn-stat-value { font-size: 26px; font-weight: 700; color: #0f172a; line-height: 1.1; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tn-stat-subtext { font-size: 12px; font-weight: 500; color: #64748b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 4px; }

        .tn-main-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 20px; flex-wrap: wrap; gap: 12px; }
        .tn-main-title { font-size: 18px; font-weight: 700; color: #0f172a; }

        .tn-controls { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .tn-btn-outline { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 16px; height: 38px; font-size: 13px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; transition: all 0.2s; }
        .tn-btn-outline:hover { background: #f8fafc; }
        .tn-btn-outline:disabled { opacity: 0.6; cursor: not-allowed; }
        .tn-btn-primary { display: flex; align-items: center; gap: 8px; background: #5200FF; border: none; border-radius: 8px; padding: 0 16px; height: 38px; font-size: 13px; font-weight: 600; color: #fff; cursor: pointer; transition: background 0.2s; }
        .tn-btn-primary:hover { background: #4200cc; }

        /* ── Filter row: Search | Branch | Room | Status | Sort | Clear Filters
           all on ONE line. The search box is flexible (takes the leftover
           width), the dropdowns are a fixed 140px, and nothing wraps.
           Below 1100px (small laptops / tablets) it is allowed to wrap again
           so nothing is cut off; phones use the grid layout above. ── */
        .tn-filters-row { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; flex-wrap: nowrap; }
        @media (min-width: 641px) and (max-width: 1100px) {
          .tn-filters-row { flex-wrap: wrap; }
        }
        .tn-search-main { display: flex; align-items: center; gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 12px; height: 38px; background: #fff; flex: 1 1 180px; min-width: 150px; }
        .tn-search-main input { border: none; outline: none; width: 100%; min-width: 0; font-size: 13px; background: transparent; }
        .tn-search-main input::placeholder { color: #64748b; }
        .tn-clear-btn { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: #475569; cursor: pointer; background: transparent; border: none; padding: 6px 8px; white-space: nowrap; flex-shrink: 0; }

        /* ── Searchable room filter dropdown ── */
        .tn-room-dd { position: relative; width: 140px; flex: 0 0 140px; }
        .tn-room-trigger {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          width: 100%; height: 38px; padding: 0 12px;
          border: 1px solid #e2e8f0; border-radius: 8px; background: #fff;
          font-size: 14px; color: #0f172a; cursor: pointer; text-align: left;
        }
        .tn-room-trigger:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(82,0,255,0.12); border-color: #5200FF; }
        .tn-room-trigger-label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .tn-room-chevron { color: #64748b; flex-shrink: 0; transition: transform 0.15s; }
        .tn-room-chevron.open { transform: rotate(180deg); }
        .tn-room-menu {
          position: absolute; top: calc(100% + 4px); left: 0; z-index: 50;
          width: 220px; min-width: 100%;
          background: #fff; border: 1px solid #e2e8f0; border-radius: 10px;
          box-shadow: 0 8px 24px rgba(15,23,42,0.12); padding: 6px;
        }
        .tn-room-search {
          display: flex; align-items: center; gap: 8px;
          border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 10px; height: 34px;
          margin-bottom: 6px; background: #fafafa;
        }
        .tn-room-search:focus-within { border-color: #5200FF; box-shadow: 0 0 0 3px rgba(82,0,255,0.12); background: #fff; }
        .tn-room-search input { border: none; outline: none; width: 100%; font-size: 13px; background: transparent; min-width: 0; }
        .tn-room-search input::placeholder { color: #64748b; }
        .tn-room-search-clear { display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; border: none; background: transparent; border-radius: 4px; color: #64748b; cursor: pointer; flex-shrink: 0; }
        .tn-room-search-clear:hover { background: #e2e8f0; }
        .tn-room-list { max-height: 260px; overflow-y: auto; }
        .tn-room-item {
          display: flex; align-items: center; gap: 8px; width: 100%;
          padding: 8px 10px; border: none; background: transparent; border-radius: 8px;
          font-size: 13.5px; font-weight: 500; color: #334155; cursor: pointer; text-align: left;
        }
        .tn-room-item.active { background: #f8fafc; }
        .tn-room-item.selected { background: #f3e8ff; color: #5200FF; font-weight: 600; }
        .tn-room-check { width: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
        .tn-room-empty { padding: 12px 10px; font-size: 12.5px; color: #64748b; text-align: center; }

        .tn-table-container { background: #fff; border-radius: 16px; border: 1px solid #f1f5f9; box-shadow: 0 1px 3px rgba(0,0,0,0.02); overflow: hidden; }
        .tn-table { width: 100%; border-collapse: collapse; min-width: 1000px; }
        .tn-table th { font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; padding: 16px 20px; text-align: left; border-bottom: 1px solid #f1f5f9; background: #fafafa; letter-spacing: 0.5px; white-space: nowrap; }
        .tn-table td { padding: 16px 20px; border-bottom: 1px solid #f8fafc; vertical-align: middle; white-space: nowrap; }
        .tn-table tr:last-child td { border-bottom: none; }
        .tn-table tr:hover { background: #fdfcff; }

        /* ── Compact main tenants table (5 columns: Tenant, Phone, Room & Bed, Status, Actions) ──
           ALIGNMENT: every header cell and every data cell of a column share exactly the same
           horizontal padding and text-align, so the header text starts on the same vertical
           line as the data below it. The old per-column nth-child padding overrides (which
           pushed some columns' left edge out of line) have been removed; widths are set once
           in the <colgroup>. Higher specificity (.tn-table.tn-table-compact) beats the base
           and mobile min-width rules. */
        .tn-table.tn-table-compact { min-width: 0; table-layout: fixed; width: 100%; }
        .tn-table.tn-table-compact th,
        .tn-table.tn-table-compact td { padding: 14px 12px; text-align: left; vertical-align: middle; white-space: nowrap; box-sizing: border-box; }
        .tn-table.tn-table-compact th:first-child,
        .tn-table.tn-table-compact td:first-child { padding-left: 20px; }
        .tn-table.tn-table-compact th:last-child,
        .tn-table.tn-table-compact td:last-child { padding-right: 20px; text-align: center; }
        /* Single-line, ellipsised text so rows never wrap and stay the same height */
        .tn-table.tn-table-compact .tn-room-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        /* Tenant name and email also wrap instead of being cut with "…" (emails have no
           spaces, so overflow-wrap:anywhere lets them break at any character if needed). */
        .tn-table.tn-table-compact .tn-name { white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere; line-height: 1.35; }
        /* Email stays on ONE line. The Tenant column is wide enough for normal emails; an
           unusually long one is cut with "…" and the full email shows on hover (title). */
        .tn-table.tn-table-compact .tn-email { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        /* Branch names can be long (e.g. "Brindhavanam Hi-Tech Gents Hostel - VPL (Unit-1)"),
           so let them wrap onto multiple lines and show in full instead of being cut with "…".
           (Used by the Notice Period table; the main table no longer has a Branch column.) */
        .tn-table.tn-table-compact .tn-branch-name { white-space: normal; overflow: visible; text-overflow: clip; word-break: break-word; line-height: 1.35; }
        .tn-table.tn-table-compact td .flex > div:last-child { min-width: 0; flex: 1; }
        .tn-table.tn-table-compact .tn-contact { white-space: nowrap; }
        .tn-table.tn-table-compact .tn-status-badge { white-space: nowrap; }
        .tn-table.tn-table-compact .tn-notice-tag { white-space: nowrap; }
        .tn-table.tn-table-compact .tn-type-badge { white-space: nowrap; }
        .tn-table.tn-table-compact .tn-action-btn { width: 30px; height: 30px; flex-shrink: 0; }
        /* The Status badge is inline-flex; keep it (and the notice tag under it) flush-left
           so it lines up with the STATUS header. */
        .tn-table.tn-table-compact td .tn-status-badge { display: inline-flex; }
        .tn-table.tn-table-compact td .tn-notice-tag { justify-content: flex-start; }
        /* ACTIONS: header text and the icon row are both centred in the same column. */
        .tn-actions-cell { display: flex; flex-wrap: nowrap; align-items: center; justify-content: center; gap: 4px; width: 100%; }
        @media (max-width: 640px) {
          .tn-table.tn-table-compact { min-width: 700px; }
        }

        .tn-avatar { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 600; flex-shrink: 0; overflow: hidden; }
        .tn-avatar img { width: 100%; height: 100%; object-fit: cover; }
        .tn-name { font-size: 14px; font-weight: 600; color: #0f172a; }
        .tn-email { font-size: 12px; color: #475569; margin-top: 2px; }

        .tn-room-name { font-size: 13px; font-weight: 600; color: #0f172a; }
        .tn-type-badge { display: inline-flex; align-items: center; padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 600; margin-top: 6px; }

        .tn-branch-name { font-size: 13px; font-weight: 600; color: #0f172a; }

        .tn-contact { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 500; color: #475569; }

        .tn-date { font-size: 13px; font-weight: 500; color: #0f172a; }
        .tn-rent { font-size: 13px; font-weight: 600; color: #0f172a; }

        .tn-status-badge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 600; }
        .tn-status-badge.active { color: #15803d; background: #f0fdf4; border: 1px solid #bbf7d0; }
        .tn-status-badge.absconded { color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; }
        .tn-status-badge.checkedout { color: #1d4ed8; background: #eff6ff; border: 1px solid #bfdbfe; }
        .tn-status-badge.pending { color: #b45309; background: #fffbeb; border: 1px solid #fde68a; }
        .tn-status-badge.other { color: #475569; background: #f1f5f9; border: 1px solid #e2e8f0; }
        .tn-status-badge.notice { color: #4338ca; background: #eef2ff; border: 1px solid #c7d2fe; }

        .tn-stay-badge { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 6px; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; margin-top: 6px; }
        .tn-stay-badge.daily { color: #854d0e; background: #fef9c3; border: 1px solid #fde68a; }
        .tn-stay-badge.monthly { color: #1d4ed8; background: #eff6ff; border: 1px solid #bfdbfe; }

        .tn-notice-tag { font-size: 11px; font-weight: 600; margin-top: 6px; display: flex; align-items: center; gap: 4px; }

        .tn-action-btn { width: 32px; height: 32px; border-radius: 8px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; color: #64748b; background: #fff; cursor: pointer; transition: all 0.2s; }
        .tn-action-btn:hover { background: #f8fafc; color: #0f172a; }

        .tn-action-btn svg { width: 16px !important; height: 16px !important; flex-shrink: 0; display: inline-block; }
        .tn-contact svg { width: 14px !important; height: 14px !important; flex-shrink: 0; display: inline-block; }

        .tn-pagination { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; border-top: 1px solid #f1f5f9; background: #fff; flex-wrap: wrap; gap: 12px; }
        .tn-page-info { font-size: 13px; color: #475569; }
        .tn-page-controls { display: flex; align-items: center; gap: 6px; }
        .tn-page-btn { min-width: 32px; height: 32px; padding: 0 8px; border-radius: 8px; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 500; color: #475569; background: #fff; cursor: pointer; }
        .tn-page-btn:hover:not(:disabled) { background: #f8fafc; }
        .tn-page-btn.active { background: #5200FF; color: #fff; border-color: #5200FF; }
        .tn-page-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .tn-page-ellipsis { min-width: 32px; height: 32px; display: inline-flex; align-items: center; justify-content: center; color: #64748b; }

        .tn-delete-confirm-btn {
          background: #ef4444;
          color: #ffffff;
          border: 1px solid #ef4444;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
          transition: all 0.25s ease;
        }
          
        .tn-delete-confirm-btn:hover {
          background: linear-gradient(to right, #ef4444, #dc2626);
          color: #ffffff;
          border-color: #dc2626;
        }

        .tn-pending-header { display: flex; align-items: center; gap: 8px; padding: 16px 20px 4px; }
        .tn-pending-title { font-size: 15px; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 8px; }
        .tn-pending-count { color: #b45309; background: #fffbeb; border: 1px solid #fde68a; border-radius: 20px; padding: 1px 10px; font-size: 12px; font-weight: 700; }
        .tn-notice-count { color: #4338ca; background: #eef2ff; border: 1px solid #c7d2fe; border-radius: 20px; padding: 1px 10px; font-size: 12px; font-weight: 700; }
      `}</style>

      <div className="tn-wrap">   

        {/* Main Content Header */}
        <div className="tn-main-header">
          <div className="tn-main-title">All Tenants</div>
 
          <div className="tn-controls">
            <Input ref={excelInputRef} type="file" accept=".xlsx,.xls" className="hidden"
              aria-label="Import tenants Excel file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                const wantsAutoImport = autoImportOnSelectRef.current;
                autoImportOnSelectRef.current = false;
                if (!file) return;
                if (file.size > MAX_FILE_SIZE) { toast.error("File size must be below 10 MB"); e.target.value = ""; return; }
                setExcelFile(file);
                if (wantsAutoImport) startExcelImport(file);
              }} />

            
            <AbscondedListButton />

            {/* Export the (filtered) tenant list as an .xlsx download */}
            <button className="tn-btn-outline" onClick={handleExportExcel} disabled={exporting}>
              {exporting
                ? <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" />
                : <FileSpreadsheet size={16} className="shrink-0" aria-hidden="true" />}
              {exporting ? "Exporting..." : "Export Excel"}
            </button>

            <button className="tn-btn-outline" onClick={handleExcelImport} disabled={importChecking}>
              {importChecking
                ? <Loader2 size={16} className="shrink-0 animate-spin" aria-hidden="true" />
                : <Download size={16} className="shrink-0" aria-hidden="true" />}
              {importChecking ? "Checking..." : "Import Excel"}
            </button>

            <Dialog open={addOpen} onOpenChange={(open) => {
              setAddOpen(open);
              if (!open) { dispatch({ type: "reset" }); setLiveFraud(null); setAddResultFraud(null); setFormErrors({}); }
            }}>
              <DialogTrigger asChild>
                <button className="tn-btn-primary">
                  <UserPlus size={16} className="shrink-0" aria-hidden="true" /> Check-In
                </button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden mobile-form-dialog">
                <div className="relative max-h-[90vh] overflow-y-auto p-6">
                  <DialogClose asChild>
                    <button
                      type="button"
                      aria-label="Close"
                      className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
                      onClick={() => { setAddResultFraud(null); setLiveFraud(null); }}
                    >
                      <X className="h-4 w-4 shrink-0" />
                    </button>
                  </DialogClose>
                  <DialogHeader>
                    <DialogTitle>Add Tenant</DialogTitle>
                    <DialogDescription>
                      Enter tenant details and assign an available room and bed. Choose a Monthly or Daily stay type, and fill in Email to also create a login — the password will be generated automatically and emailed to the tenant.
                    </DialogDescription>
                  </DialogHeader>
                  {addResultFraud && (
                    <FraudCard fraud={addResultFraud} tenantName={form.name} tenantPhone={form.phone} />
                  )}
                  {!addResultFraud && (
                    <TenantForm
                      form={form} dispatch={dispatch} rooms={rooms} beds={beds}
                      branches={formBranches} branchLocked={isWarden} fraudResult={liveFraud}
                      errors={formErrors} clearError={clearFormError} bedsLoading={bedsLoading}
                      showAc={showAcReadings}
                    />
                  )}
                  <DialogFooter className="mt-6">
                    <DialogClose asChild>
                      <Button variant="outline" className="rounded-lg" onClick={() => { setAddResultFraud(null); setLiveFraud(null); }}>
                        {addResultFraud ? "Close" : "Cancel"}
                      </Button>
                    </DialogClose>
                    {!addResultFraud && <Button className="rounded-lg" onClick={handleAdd}>Check-In</Button>}
                  </DialogFooter>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {pendingTenants.length > 0 && (
          <div className="tn-table-container" style={{ marginBottom: 24 }}>
            <div className="tn-pending-header">
              <div className="tn-pending-title">
                <ClipboardCheck size={18} className="shrink-0" style={{ color: "#b45309" }} aria-hidden="true" />
                Pending Approvals
                <span className="tn-pending-count">{pendingTenants.length}</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="tn-table">
                <thead>
                  <tr>
                    <th>NAME</th>
                    <th>CONTACT</th>
                    <th>ID PROOF</th>
                    <th>REQUESTED ON</th>
                    <th style={{ textAlign: 'center' }}>ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingTenants.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="tn-avatar" style={{ background: '#fffbeb', color: '#b45309' }}>
                            {t.tenantPhoto ? (
                              <img src={`${getApiOrigin()}${t.tenantPhoto}`} alt={t.name} />
                            ) : getInitials(t.name)}
                          </div>
                          <div>
                            <div className="tn-name">{t.name || "Unknown"}</div>
                            <div className="tn-email">{t.email || "No email provided"}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="tn-contact">
                          <Phone size={14} className="shrink-0" aria-hidden="true" /> {t.phone}
                        </div>
                      </td>
                      <td>
                        <div className="tn-email">{t.idProofType || "-"} · {t.idProofNumber || "-"}</div>
                      </td>
                      <td><div className="tn-date">{t.checkInDate || "-"}</div></td>
                      <td>
                        <div className="flex justify-center">
                          <Button size="sm" className="rounded-lg" onClick={() => openApproveDialog(t)}>
                            Approve & Allocate
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {noticeTenants.length > 0 && (
          <div className="tn-table-container" style={{ marginBottom: 24 }}>
            <div className="tn-pending-header">
              <div className="tn-pending-title">
                <CalendarClock size={18} className="shrink-0" style={{ color: "#4338ca" }} aria-hidden="true" />
                Tenants in Notice Period
                <span className="tn-notice-count">{noticeTotalElements}</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="tn-table">
                <thead>
                  <tr>
                    <th>TENANT</th>
                    <th>ROOM & BED</th>
                    <th>BRANCH</th>
                    <th>REQUESTED ON</th>
                    <th>EXPECTED CHECKOUT</th>
                    <th>DAYS REMAINING</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'center' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {noticeLoading ? (
                    <tr><td colSpan={8} className="text-center py-8 text-slate-500">Loading…</td></tr>
                  ) : (
                    noticeTenants.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="tn-avatar" style={{ background: '#eef2ff', color: '#4338ca' }}>
                              {t.tenantPhoto ? (
                                <img src={`${getApiOrigin()}${t.tenantPhoto}`} alt={t.name} />
                              ) : getInitials(t.name)}
                            </div>
                            <div>
                              <div className="tn-name">{t.name || "Unknown"}</div>
                              <div className="tn-email">{t.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="tn-room-name">
                            {t.roomNumber ?? roomNo(t.roomId)} - Bed {t.bedNumber ?? bedNo(t.bedId)}
                          </div>
                        </td>
                        <td><div className="tn-branch-name">{t.branchName ?? branchName(t.roomId)}</div></td>
                        <td><div className="tn-date">{t.checkoutRequestDate ?? "-"}</div></td>
                        <td><div className="tn-date">{t.noticePeriodEndDate ?? "-"}</div></td>
                        <td>
                          <div className="tn-rent">
                            {t.checkoutStatus === "NOTICE_COMPLETED"
                              ? "Due now"
                              : `${t.remainingNoticeDays ?? "-"} day(s)`}
                          </div>
                        </td>
                        <td>
                          <div className={`tn-status-badge ${t.checkoutStatus === "NOTICE_COMPLETED" ? "checkedout" : "notice"}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${t.checkoutStatus === "NOTICE_COMPLETED" ? "bg-blue-500" : "bg-indigo-500"}`}></div>
                            {t.checkoutStatusLabel ?? "-"}
                          </div>
                        </td>
                        <td>
                          <div className="flex justify-center gap-2">
                            {t.checkoutStatus === "NOTICE_COMPLETED" && (
                              <button className="tn-action-btn" onClick={() => goToCheckout(t)} title="Proceed to Checkout" aria-label="Proceed to checkout">
                                <ArrowRightCircle size={16} color="#2563eb" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}
                            <button className="tn-action-btn" onClick={() => handleCancelNotice(t)} title="Cancel Notice" aria-label="Cancel notice">
                              <Ban size={16} color="#ef4444" strokeWidth={2} className="shrink-0" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Filters — Search | Branch | Room | Status | Sort | Clear Filters (one line) */}
        <div className="tn-filters-row">
          <div className="tn-search-main">
            <Search size={16} color="#64748b" className="shrink-0" aria-hidden="true" />
            <input
              type="text"
              aria-label="Search tenants or phone number"
              placeholder="Search tenants or Phone number..."
              value={search}

              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <Select value={selectedBranch} onValueChange={setSelectedBranch} disabled={isWarden}>
            <SelectTrigger aria-label="Filter by branch" className="w-full min-w-0 sm:w-[140px] sm:shrink-0 h-[38px] bg-white border border-slate-200 rounded-lg"><SelectValue placeholder="All Branches" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map(b => (
                <SelectItem key={getBranchRawId(b)} value={String(getBranchRawId(b))}>{getBranchDisplayName(b)}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* ── Room filter (with search), alongside Branch and Status. ── */}
          <RoomFilterDropdown
            value={selectedRoom}
            onChange={setSelectedRoom}
            options={roomFilterOptions}
          />

          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger aria-label="Filter by status" className="w-full min-w-0 sm:w-[140px] sm:shrink-0 h-[38px] bg-white border border-slate-200 rounded-lg"><SelectValue placeholder="All Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="Active">Active</SelectItem>
              <SelectItem value="Checked_Out">Checked Out</SelectItem>
              <SelectItem value="Absconded">Absconded</SelectItem>
            </SelectContent>
          </Select>

          {/* ── Sort order: Room Wise (default) / Name A–Z (ascending) / Name Z–A (descending) ── */}
          <Select value={selectedSort} onValueChange={setSelectedSort}>
            <SelectTrigger aria-label="Sort order" className="w-full min-w-0 sm:w-[140px] sm:shrink-0 h-[38px] bg-white border border-slate-200 rounded-lg"><SelectValue placeholder="Sort" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="room">Room Wise</SelectItem>
              <SelectItem value="nameAsc">Name A–Z</SelectItem>
              <SelectItem value="nameDesc">Name Z–A</SelectItem>
            </SelectContent>
          </Select>

          <button className="tn-clear-btn" onClick={() => {
            setSearch("");
            setSelectedBranch(isWarden ? String(branchId ?? "all") : "all");
            setSelectedStatus("all");
            setSelectedRoom("all");
            prevSelectedSort.current = "room"; // avoid a duplicate fetch from the sort effect
            setSelectedSort("room");
            setPage(0);
            loadTenants(isWarden ? String(branchId ?? "all") : "all", 0, "", "all", "all", "room");
          }}>
            <RefreshCw size={14} className="shrink-0" aria-hidden="true" /> Clear Filters
          </button>
        </div>

        {/* Table — compact: TENANT, PHONE, ROOM & BED, STATUS, ACTIONS.
            In "Room Wise" mode tenants are ordered by room (ascending), then by name (A–Z),
            without separate room header rows.
            ROOM & BED shows the room name/number together with the bed number (e.g. "101 - Bed 1").
            Check-in date, rent/total and pending amount are available in the View dialog.
            Header and data cells of each column share the same padding / alignment (see CSS). */}
        <div className="tn-table-container">
          <div className="overflow-x-auto">
            <table className="tn-table tn-table-compact">
              <colgroup>
                <col />
                <col style={{ width: 150 }} />
                <col style={{ width: 170 }} />
                <col style={{ width: 150 }} />
                <col style={{ width: 232 }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col">TENANT</th>
                  <th scope="col">PHONE</th>
                  <th scope="col">ROOM & BED</th>
                  <th scope="col">STATUS</th>
                  <th scope="col">ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-12 text-slate-500">Loading tenants...</td></tr>
                ) : tenants.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-12 text-slate-500">No tenants found.</td></tr>
                ) : (
                  tenants.map((t) => {
                    const avatarColor = COLORS[t.id % COLORS.length];
                    const rNo = t.roomNumber ?? roomNo(t.roomId);
                    const bNo = t.bedNumber ?? bedNo(t.bedId);
                    const roomBedLabel = `${rNo} - Bed ${bNo}`;

                    const room = allRoomsRef.current.find((r) => r.id === t.roomId);

                    const statusClass =
                      t.status === "Active" ? "active" :
                      t.status === "Absconded" ? "absconded" :
                      t.status === "Checked_Out" ? "checkedout" :
                      t.status === "PENDING" ? "pending" : "other";

                    return (
                      <tr key={t.id}>
                        {/* TENANT */}
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="tn-avatar" style={{ background: avatarColor.bg, color: avatarColor.color }}>
                              {t.tenantPhoto ? (
                                <img src={`${getApiOrigin()}${t.tenantPhoto}`} alt={t.name} loading="lazy" />
                              ) : getInitials(t.name)}
                            </div>
                            <div>
                              <div className="tn-name" title={t.name || "Unknown"}>{t.name || "Unknown"}</div>
                              <div className="tn-email" title={t.email || "No email provided"}>{t.email || "No email provided"}</div>
                            </div>
                          </div>
                        </td>

                        {/* PHONE */}
                        <td>
                          <div className="tn-contact">
                            <Phone size={14} className="shrink-0" aria-hidden="true" /> {t.phone}
                          </div>
                        </td>

                        {/* ROOM & BED — room number and bed number */}
                        <td>
                          <div className="tn-room-name" title={roomBedLabel}>{roomBedLabel}</div>
                        </td>

                        {/* STATUS */}
                        <td>
                          <div className={`tn-status-badge ${statusClass}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${
                              t.status === 'Active' ? 'bg-green-500' :
                              t.status === 'Absconded' ? 'bg-red-500' :
                              t.status === 'Checked_Out' ? 'bg-blue-500' :
                              t.status === 'PENDING' ? 'bg-amber-500' : 'bg-slate-400'
                            }`}></div>
                            {statusLabel(t.status)}
                          </div>

                          {t.checkoutStatus && (
                            <div
                              className="tn-notice-tag"
                              style={{ color: t.checkoutStatus === "NOTICE_COMPLETED" ? "#1d4ed8" : "#4338ca" }}
                            >
                              <CalendarClock size={12} className="shrink-0" aria-hidden="true" />
                              {t.checkoutStatus === "NOTICE_COMPLETED"
                                ? "Checkout due"
                                : `${t.remainingNoticeDays ?? "-"}d left in notice`}
                            </div>
                          )}
                        </td>

                        {/* ACTIONS */}
                        <td>
                          <div className="tn-actions-cell">
                            <button className="tn-action-btn" onClick={() => { setViewTenant(t); setViewOpen(true); }} title="View" aria-label="View tenant">
                              <Eye size={16} color="#64748b" strokeWidth={2} className="shrink-0" />
                            </button>
                            <button className="tn-action-btn" aria-label="Edit tenant" onClick={() => {
                              /* Branch comes straight from the tenants API (branchId), so Edit works
                                 even before rooms/beds have finished loading in the background. */
                              const apiBranchId = Number((t as any).branchId);
                              const roomBranchId = room ? getRoomUnitId(room) : NaN;
                              const derivedBranchId = !isNaN(apiBranchId) ? apiBranchId : roomBranchId;
                              setEditTenant(t);
                              dispatch({ type: "load", payload: {
                                name: t.name, phone: t.phone, email: t.email || "",
                                idProofType: t.idProofType, idProofNumber: t.idProofNumber || "",
                                branchId: isNaN(derivedBranchId) ? "" : derivedBranchId,
                                roomId: t.roomId, bedId: t.bedId,
                                tenantStay: (t.tenantStay as TenantStay) ?? "MONTHLY",
                                advance: String(t.advance), monthlyRent: String(t.monthlyRent),
                                registrationFees: String(t.registrationFees ?? ""),
                                pendingAmount: String(t.pendingAmount ?? 0),
                                noOfDays: String(t.noOfDays ?? ""),
                                amountPerDay: String(t.amountPerDay ?? ""),
                                // Advance EB Amount (₹)
                                ebAmount: String(t.ebAmount ?? ""),
                                // Current EB Reading (meter)
                                currentReading: String(t.joinReading ?? ""),
                                acJoinReading: String(t.acJoinReading ?? ""),
                                checkInDate: t.checkInDate, idProofDoc: null, tenantPhoto: null,
                              }});
                              setEditOpen(true);
                            }} title="Edit">
                              <Pencil size={16} color="#64748b" strokeWidth={2} className="shrink-0" />
                            </button>
                            <button className="tn-action-btn" onClick={() => handleDeleteTenant(t)} title="Delete" aria-label="Delete tenant">
                              <Trash2 size={16} color="#ef4444" strokeWidth={2} className="shrink-0" />
                            </button>
                            {t.status === "Active" && (
                              <button className="tn-action-btn" onClick={() => { setAbscondTarget(t); setAbscondOpen(true); }} title="Mark as Absconded" aria-label="Mark as absconded">
                                <ShieldX size={16} color="#f97316" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {/* Absconded tenant came back (-> Active) or is closed out (-> Checked Out) */}
                            {t.status === "Absconded" && (
                              <button className="tn-action-btn"
                                onClick={() => { setResolveTarget(t); setResolveStatus(""); setResolveNote(""); setResolveOpen(true); }}
                                title="Change Absconded Status" aria-label="Change absconded status">
                                <RotateCcw size={16} color="#16a34a" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {/* Submit Checkout Notice removed: admin/warden are not
                                permitted to create a notice on a tenant's behalf.
                                See TenantController — only POST /tenants/me/checkout-notice
                                (tenant self-service) exists on the backend. */}

                            {t.status === "Active" && !t.checkoutStatus && (
                              <button className="tn-action-btn" onClick={() => openTransferDialog(t)} title="Transfer Room/Bed" aria-label="Transfer room or bed">
                                <ArrowLeftRight size={16} color="#0891b2" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {t.status !== "PENDING" && (
                              <button className="tn-action-btn" onClick={() => openHistoryDialog(t)} title="Transfer History" aria-label="Transfer history">
                                <History size={16} color="#64748b" strokeWidth={2} className="shrink-0" />
                              </button>
                            )}

                            {t.status === "Checked_Out" && (
                              <CheckoutReportButton
                                variant="icon"
                                className="tn-action-btn"
                                tenantId={t.id}
                                tenantName={t.name}
                              />
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="tn-pagination">
            <div className="tn-page-info">
              Showing {totalElements === 0 ? 0 : page * PAGE_SIZE + 1} to {Math.min((page + 1) * PAGE_SIZE, totalElements)} of {totalElements} tenants
            </div>
            <div className="tn-page-controls">
              <Button size="icon" variant="outline" aria-label="Previous page" className="w-8 h-8 rounded-lg" disabled={page === 0} onClick={() => goToPage(Math.max(page - 1, 0))}>
                <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Button>

              {pageNumbers.map((p, idx) =>
                p === "..." ? (
                  <span key={`ellipsis-${idx}`} className="tn-page-ellipsis">
                    <MoreHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </span>
                ) : (
                  <button
                    key={p}
                    aria-label={`Page ${p}`}
                    aria-current={p === currentPage1Based ? "page" : undefined}
                    className={`tn-page-btn ${p === currentPage1Based ? "active" : ""}`}
                    onClick={() => goToPage(p - 1)}
                  >
                    {p}
                  </button>
                )
              )}

              <Button size="icon" variant="outline" aria-label="Next page" className="w-8 h-8 rounded-lg" disabled={currentPage1Based >= totalPages} onClick={() => goToPage(Math.min(page + 1, totalPages - 1))}>
                <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>

      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { dispatch({ type: "reset" }); setFormErrors({}); } }}>
        <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-hidden rounded-2xl p-0 [&>button]:hidden mobile-form-dialog">
          <div className="relative max-h-[90vh] overflow-y-auto p-6">
            <DialogClose asChild>
              <button
                type="button"
                aria-label="Close"
                className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4 shrink-0" />
              </button>
            </DialogClose>
            <DialogHeader>
              <DialogTitle>Edit Tenant</DialogTitle>
              <DialogDescription>Update tenant information and save your changes.</DialogDescription>
            </DialogHeader>
            <TenantForm
              form={form} dispatch={dispatch} rooms={rooms} beds={beds}
              branches={formBranches} branchLocked={isWarden}
              editTenant={editTenant}
              existingDoc={editTenant?.idProofDocument}
              existingPhoto={editTenant?.tenantPhoto}
              errors={formErrors} clearError={clearFormError} bedsLoading={bedsLoading}
              showAc={showAcReadings}
            />
            <DialogFooter className="mt-6">
              <Button variant="outline" className="rounded-lg" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button className="rounded-lg" onClick={handleEdit}>Update Tenant</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <ViewTenantDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        tenant={viewTenant}
        allRooms={allRoomsRef.current}
        showAcReadings={showAcReadings}
        branchName={branchName}
        roomNo={roomNo}
        bedNo={bedNo}
        statusLabel={statusLabel}
        stayLabel={stayLabel}
      />

      <MarkAbscondedDialog
        open={abscondOpen}
        onOpenChange={(open) => {
          setAbscondOpen(open);
          if (!open) { setAbscondTarget(null); setAbscondReason(""); }
        }}
        target={abscondTarget}
        reason={abscondReason}
        onReasonChange={setAbscondReason}
        roomNo={roomNo}
        bedNo={bedNo}
        onConfirm={handleMarkAbsconded}
      />

      <ChangeAbscondedStatusDialog
        open={resolveOpen}
        onOpenChange={(open) => {
          setResolveOpen(open);
          if (!open) { setResolveTarget(null); setResolveStatus(""); setResolveNote(""); }
        }}
        target={resolveTarget}
        status={resolveStatus}
        onStatusChange={setResolveStatus}
        note={resolveNote}
        onNoteChange={setResolveNote}
        resolving={resolving}
        roomNo={roomNo}
        bedNo={bedNo}
        onConfirm={handleResolveAbsconded}
      />

      <ApproveAllocateDialog
        open={approveOpen}
        onOpenChange={(open) => {
          setApproveOpen(open);
          if (!open) { setApproveTarget(null); setApproveForm(EMPTY_APPROVE_FORM); }
        }}
        target={approveTarget}
        form={approveForm}
        setForm={setApproveForm}
        isWarden={isWarden}
        formBranches={formBranches}
        rooms={rooms}
        beds={beds}
        bedsLoading={bedsLoading}
        roomHasFreeBed={roomHasFreeBed}
        approveRoomHostelType={approveRoomHostelType}
        onConfirm={handleApprove}
      />

      <TransferRoomDialog
        open={transferOpen}
        onOpenChange={(open) => {
          setTransferOpen(open);
          if (!open) {
            setTransferTarget(null);
            setTransferForm(EMPTY_TRANSFER_FORM);
            setTransferErrors({});
            setTransferRoomSearch("");
          }
        }}
        target={transferTarget}
        form={transferForm}
        setForm={setTransferForm}
        errors={transferErrors}
        setErrors={setTransferErrors}
        roomSearch={transferRoomSearch}
        setRoomSearch={setTransferRoomSearch}
        roomOptions={transferRoomOptions}
        allRooms={allRoomsRef.current}
        beds={beds}
        bedsLoading={bedsLoading}
        transferRoomHostelType={transferRoomHostelType}
        submitting={transferSubmitting}
        onConfirm={handleTransfer}
      />

      <TransferHistoryDialog
        open={historyOpen}
        onOpenChange={(open) => {
          setHistoryOpen(open);
          if (!open) { setHistoryTarget(null); setHistoryList([]); }
        }}
        target={historyTarget}
        loading={historyLoading}
        list={historyList}
      />

      <ExcelImportConfirmDialog
        open={importDupOpen}
        dupList={importDupList}
        onCancel={cancelExcelImport}
        onConfirm={confirmExcelImport}
      />

      <ConfirmActionDialog
        state={confirmState}
        onClose={() => setConfirmState(null)}
      />

    </div>
  );
};

export default TenantsPage;