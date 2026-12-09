import { useEffect, useMemo, useState } from "react";
import { Building, CheckCircle2, Clock, Hourglass, RefreshCw, Users } from "lucide-react";
import {
  deleteMaintenanceCleaner,
  deleteMaintenanceTask,
  fetchAllPages,
  fetchBranches,
  getCurrentRoomCleaningStatus,
  getMaintenanceCleaners,
  getMaintenanceDashboard,
  getMaintenanceTasks,
  updateMaintenanceTaskStatus,
} from "@/lib/store";
import {
  Branch,
  Cleaner,
  CleaningStatus,
  MaintenanceDashboardStats,
  MaintenanceTask,
} from "@/lib/types";
import {
  MaintenanceConfirmDialog,
  MaintenanceConfirmState,
  MaintenanceToast,
  MaintenanceToastState,
  todayISO,
} from "@/components/maintenance/MaintenancePrimitives";
import { CleanersCard } from "@/components/maintenance/CleanersCard";
import { TodayScheduleCard } from "@/components/maintenance/TodayScheduleCard";
import { AddCleanerModal } from "@/components/maintenance/AddCleanerModal";
import { MaintenanceTasksTable } from "@/components/maintenance/MaintenanceTasksTable";

const PAGE_SIZE = 10;

export default function MaintenancePage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CleaningStatus>("ALL");
  const [branchFilter, setBranchFilter] = useState<"ALL" | number>("ALL");
  const [cleanerFilter, setCleanerFilter] = useState<"ALL" | number>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const [stats, setStats] = useState<MaintenanceDashboardStats | null>(null);
  const [cleaners, setCleaners] = useState<Cleaner[]>([]);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [todaySchedule, setTodaySchedule] = useState<MaintenanceTask[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAllCleaners, setShowAllCleaners] = useState(false);
  const [showFullSchedule, setShowFullSchedule] = useState(false);
  const [isAddCleanerOpen, setIsAddCleanerOpen] = useState(false);

  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  const [toast, setToast] = useState<MaintenanceToastState | null>(null);
  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    window.clearTimeout((showToast as any)._t);
    (showToast as any)._t = window.setTimeout(() => setToast(null), 3500);
  };

  const [confirmState, setConfirmState] = useState<MaintenanceConfirmState | null>(null);
  const askConfirm = (
    title: string,
    onConfirm: () => void,
    options?: { description?: string; confirmLabel?: string; danger?: boolean }
  ) => {
    setConfirmState({ title, onConfirm, ...options });
  };

  const loadData = async (showLoader = true) => {
    if (showLoader) setLoading(true);

    const [statsRes, cleanersRes, tasksRes, branchesRes, scheduleRes] = await Promise.allSettled([
      getMaintenanceDashboard(),
      fetchAllPages<Cleaner>((pg, size) => getMaintenanceCleaners(pg, size)),
      fetchAllPages<MaintenanceTask>((pg, size) => getMaintenanceTasks(pg, size)),
      fetchAllPages<Branch>((pg, size) => fetchBranches(pg, size)),
      getCurrentRoomCleaningStatus(),
    ]);

    if (statsRes.status === "fulfilled") {
      setStats(statsRes.value);
    } else {
      console.error("Failed to fetch maintenance dashboard:", statsRes.reason);
      setStats({ totalRooms: 0, completed: 0, pending: 0, inProgress: 0, cleaners: 0 });
    }

    if (cleanersRes.status === "fulfilled") {
      setCleaners(cleanersRes.value ?? []);
    } else {
      console.error("Failed to fetch cleaners:", cleanersRes.reason);
      setCleaners([]);
    }

    if (tasksRes.status === "fulfilled") {
      setTasks(tasksRes.value ?? []);
    } else {
      console.error("Failed to fetch maintenance tasks:", tasksRes.reason);
      setTasks([]);
    }

    if (branchesRes.status === "fulfilled") {
      setBranches(branchesRes.value ?? []);
    } else {
      console.error("Failed to fetch branches:", branchesRes.reason);
      setBranches([]);
    }

    if (scheduleRes.status === "fulfilled") {
      setTodaySchedule((scheduleRes.value ?? []).filter((t) => t.scheduledDate === todayISO()));
    } else {
      console.error("Failed to fetch today's cleaning schedule:", scheduleRes.reason);
      setTodaySchedule([]);
    }

    if (showLoader) setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDeleteCleaner = (id: number, name?: string) => {
    askConfirm(
      `Remove ${name ? `"${name}"` : "this cleaner"}?`,
      async () => {
        try {
          await deleteMaintenanceCleaner(id);
          setCleaners((prev) => prev.filter((c) => c.id !== id));
          showToast("Cleaner removed", "success");
        } catch (err) {
          console.error("Failed to delete cleaner", err);
          showToast("Failed to remove cleaner", "error");
        }
      },
      { description: "This action cannot be undone.", confirmLabel: "Delete", danger: true }
    );
  };

  const cycleStatus = (status: CleaningStatus): CleaningStatus =>
    status === "PENDING" ? "IN_PROGRESS" : status === "IN_PROGRESS" ? "CLEANED" : "PENDING";

  const handleAdvanceStatus = async (task: MaintenanceTask) => {
    const nextStatus = cycleStatus(task.status);
    try {
      setUpdatingTaskId(task.id);
      const updated = await updateMaintenanceTaskStatus(task.id, nextStatus);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
      setTodaySchedule((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      console.error("Failed to update task status", err);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleDeleteTask = (id: number, roomLabel?: string | number) => {
    askConfirm(
      `Delete cleaning task for ${roomLabel ?? "this room"}?`,
      async () => {
        try {
          await deleteMaintenanceTask(id);
          setTasks((prev) => prev.filter((t) => t.id !== id));
          setSelectedTaskIds((prev) => prev.filter((tid) => tid !== id));
          showToast("Cleaning task deleted", "success");
        } catch (err) {
          console.error("Failed to delete task", err);
          showToast("Failed to delete task", "error");
        }
      },
      { description: "This action cannot be undone.", confirmLabel: "Delete", danger: true }
    );
  };

  const toggleTaskSelection = (taskId: number) => {
    setSelectedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleBulkMarkCompleted = () => {
    if (selectedTaskIds.length === 0) return;
    const count = selectedTaskIds.length;

    askConfirm(`Mark ${count} room(s) as Completed?`, async () => {
      setBulkUpdating(true);
      try {
        const idsToUpdate = selectedTaskIds;
        const results = await Promise.allSettled(
          idsToUpdate.map((id) => updateMaintenanceTaskStatus(id, "CLEANED"))
        );

        const updatedById = new Map<number, MaintenanceTask>();
        let failedCount = 0;
        results.forEach((r, i) => {
          if (r.status === "fulfilled") {
            updatedById.set(idsToUpdate[i], r.value);
          } else {
            failedCount += 1;
            console.error("Failed to mark task completed:", idsToUpdate[i], r.reason);
          }
        });

        setTasks((prev) => prev.map((t) => updatedById.get(t.id) ?? t));
        setTodaySchedule((prev) => prev.map((t) => updatedById.get(t.id) ?? t));
        setSelectedTaskIds((prev) => prev.filter((id) => !updatedById.has(id)));

        if (failedCount > 0) {
          showToast(
            `${failedCount} of ${count} room(s) could not be updated. They remain selected — you can retry.`,
            "error"
          );
        } else {
          showToast(`${count} room(s) marked as Completed`, "success");
        }
      } finally {
        setBulkUpdating(false);
      }
    });
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setBranchFilter("ALL");
    setCleanerFilter("ALL");
    setCurrentPage(1);
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesSearch =
        !search ||
        t.roomNumber?.toLowerCase().includes(search.toLowerCase()) ||
        String(t.roomId).includes(search);
      const matchesStatus = statusFilter === "ALL" || t.status === statusFilter;
      const matchesBranch = branchFilter === "ALL" || Number(t.branchId) === Number(branchFilter);
      const matchesCleaner = cleanerFilter === "ALL" || Number(t.cleanerId) === Number(cleanerFilter);
      return matchesSearch && matchesStatus && matchesBranch && matchesCleaner;
    });
  }, [tasks, search, statusFilter, branchFilter, cleanerFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const pagedTasks = filteredTasks.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const allPageTasksSelected =
    pagedTasks.length > 0 && pagedTasks.every((t) => selectedTaskIds.includes(t.id));

  const toggleSelectAllTasks = () => {
    if (allPageTasksSelected) {
      setSelectedTaskIds((prev) => prev.filter((id) => !pagedTasks.some((t) => t.id === id)));
    } else {
      setSelectedTaskIds((prev) => [
        ...prev,
        ...pagedTasks.filter((t) => !prev.includes(t.id)).map((t) => t.id),
      ]);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    setSelectedTaskIds([]);
  }, [search, statusFilter, branchFilter, cleanerFilter]);

  const derivedStats = useMemo(() => {
    const completed = tasks.filter((t) => t.status === "CLEANED").length;
    const pending = tasks.filter((t) => t.status === "PENDING").length;
    const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;
    const activeCleaners = cleaners.filter((c) => c.active).length;

    return {
      totalRooms: stats?.totalRooms ?? tasks.length,
      completed,
      pending,
      inProgress,
      cleaners: activeCleaners,
    };
  }, [tasks, cleaners, stats]);

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center h-64 text-gray-600 text-sm">
        <RefreshCw className="h-5 w-5 animate-spin mr-2" aria-hidden="true" /> Loading data...
      </div>
    );
  }

  const pct = (part?: number, whole?: number) =>
    whole ? (((part ?? 0) / whole) * 100).toFixed(1) : "0.0";

  const statsArray = [
    { label: "Total Rooms", value: derivedStats.totalRooms, sub: "All Rooms", icon: Building, color: "text-indigo-600", bg: "bg-indigo-50", ring: "ring-indigo-100" },
    { label: "Completed", value: derivedStats.completed, sub: `${pct(derivedStats.completed, derivedStats.totalRooms)}%`, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50", ring: "ring-emerald-100" },
    { label: "Pending", value: derivedStats.pending, sub: `${pct(derivedStats.pending, derivedStats.totalRooms)}%`, icon: Clock, color: "text-orange-600", bg: "bg-orange-50", ring: "ring-orange-100" },
    { label: "In Progress", value: derivedStats.inProgress, sub: `${pct(derivedStats.inProgress, derivedStats.totalRooms)}%`, icon: Hourglass, color: "text-rose-600", bg: "bg-rose-50", ring: "ring-rose-100" },
    { label: "Cleaners", value: derivedStats.cleaners, sub: "Active Cleaners", icon: Users, color: "text-blue-600", bg: "bg-blue-50", ring: "ring-blue-100" },
  ];

  return (
    <div className="maintenance-page space-y-4 md:space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <style>{`
        .maintenance-page .maintenance-stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
        @media (min-width: 768px) {
          .maintenance-page .maintenance-stats-grid { grid-template-columns: repeat(5, minmax(0, 1fr)) !important; }
        }
      `}</style>

      <div className="maintenance-stats-grid grid grid-cols-2 md:grid-cols-5 gap-3 md:gap-4">
        {statsArray.map((stat, i) => (
          <div
            key={i}
            className={`bg-white rounded-2xl border border-gray-100 p-3 md:p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between hover:shadow-[0_4px_12px_rgba(16,24,40,0.06)] transition-all min-w-0 ${
              i === statsArray.length - 1 ? "col-span-2 md:col-span-1" : ""
            }`}
          >
            <div className="flex items-start justify-between">
              <div aria-hidden="true" className={`h-8 w-8 md:h-10 md:w-10 rounded-xl flex items-center justify-center ring-1 ${stat.bg} ${stat.color} ${stat.ring}`}>
                <stat.icon className="h-4 w-4 md:h-5 md:w-5" />
              </div>
            </div>
            <div className="mt-2 md:mt-4">
              <p className="text-[11px] md:text-xs font-semibold text-gray-600 uppercase tracking-wider">{stat.label}</p>
              <div className="flex items-end gap-2 mt-1">
                <p className="text-xl md:text-2xl font-bold text-gray-900 tabular-nums leading-none">{stat.value}</p>
              </div>
              <p className="text-[11px] text-gray-600 mt-1 md:mt-1.5 font-medium">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        <CleanersCard
          cleaners={cleaners}
          showAllCleaners={showAllCleaners}
          onToggleShowAll={() => setShowAllCleaners((v) => !v)}
          onOpenAddCleaner={() => setIsAddCleanerOpen(true)}
          onDeleteCleaner={handleDeleteCleaner}
        />

        <TodayScheduleCard
          todaySchedule={todaySchedule}
          showFullSchedule={showFullSchedule}
          updatingTaskId={updatingTaskId}
          onToggleFullSchedule={() => setShowFullSchedule((v) => !v)}
          onAdvanceStatus={handleAdvanceStatus}
        />
      </div>

      <MaintenanceTasksTable
        search={search}
        onSearchChange={setSearch}
        branchFilter={branchFilter}
        onBranchFilterChange={setBranchFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        cleanerFilter={cleanerFilter}
        onCleanerFilterChange={setCleanerFilter}
        onClearFilters={clearFilters}
        branches={branches}
        cleaners={cleaners}
        pagedTasks={pagedTasks}
        filteredTotal={filteredTasks.length}
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
        selectedTaskIds={selectedTaskIds}
        onToggleTaskSelection={toggleTaskSelection}
        allPageTasksSelected={allPageTasksSelected}
        onToggleSelectAllTasks={toggleSelectAllTasks}
        onClearTaskSelection={() => setSelectedTaskIds([])}
        bulkUpdating={bulkUpdating}
        onBulkMarkCompleted={handleBulkMarkCompleted}
        updatingTaskId={updatingTaskId}
        onAdvanceStatus={handleAdvanceStatus}
        onDeleteTask={handleDeleteTask}
      />

      <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50/50 border border-blue-100 rounded-lg text-blue-700 text-[12px]">
        <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>Cleaning status is updated by the assigned cleaner. Please ensure rooms are inspected after cleaning.</span>
      </div>

      <AddCleanerModal
        open={isAddCleanerOpen}
        branches={branches}
        onClose={() => setIsAddCleanerOpen(false)}
        onSaved={() => loadData(false)}
      />

      <MaintenanceToast toast={toast} onDismiss={() => setToast(null)} />
      <MaintenanceConfirmDialog confirmState={confirmState} onClose={() => setConfirmState(null)} />
    </div>
  );
}