import { Branch, Cleaner, CleaningStatus, MaintenanceTask } from "@/lib/types";
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { MAINTENANCE_THEAD_CLASS, StatusBadge } from "./MaintenancePrimitives";

const SELECT_CLASS =
  "appearance-none w-full h-10 lg:h-auto lg:w-auto bg-white border border-gray-200 rounded-lg pl-3 pr-8 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 lg:min-w-[140px]";

const PAGE_BTN_CLASS =
  "h-8 px-2 flex items-center justify-center gap-1 rounded border border-gray-200 text-gray-600 hover:text-gray-900 hover:bg-gray-50 transition-colors text-sm font-medium disabled:opacity-40";

interface MaintenanceTasksTableProps {
  search: string;
  onSearchChange: (v: string) => void;
  branchFilter: "ALL" | number;
  onBranchFilterChange: (v: "ALL" | number) => void;
  statusFilter: "ALL" | CleaningStatus;
  onStatusFilterChange: (v: "ALL" | CleaningStatus) => void;
  cleanerFilter: "ALL" | number;
  onCleanerFilterChange: (v: "ALL" | number) => void;
  onClearFilters: () => void;
  branches: Branch[];
  cleaners: Cleaner[];
  pagedTasks: MaintenanceTask[];
  filteredTotal: number;
  currentPage: number;
  totalPages: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  selectedTaskIds: number[];
  onToggleTaskSelection: (id: number) => void;
  allPageTasksSelected: boolean;
  onToggleSelectAllTasks: () => void;
  onClearTaskSelection: () => void;
  bulkUpdating: boolean;
  onBulkMarkCompleted: () => void;
  updatingTaskId: number | null;
  onAdvanceStatus: (task: MaintenanceTask) => void;
  onDeleteTask: (id: number, roomLabel?: string | number) => void;
}

export const MaintenanceTasksTable = ({
  search,
  onSearchChange,
  branchFilter,
  onBranchFilterChange,
  statusFilter,
  onStatusFilterChange,
  cleanerFilter,
  onCleanerFilterChange,
  onClearFilters,
  branches,
  cleaners,
  pagedTasks,
  filteredTotal,
  currentPage,
  totalPages,
  pageSize,
  onPageChange,
  selectedTaskIds,
  onToggleTaskSelection,
  allPageTasksSelected,
  onToggleSelectAllTasks,
  onClearTaskSelection,
  bulkUpdating,
  onBulkMarkCompleted,
  updatingTaskId,
  onAdvanceStatus,
  onDeleteTask,
}: MaintenanceTasksTableProps) => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
    <div
      role="group"
      aria-label="Filter cleaning tasks"
      className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5 px-3 py-3 border-b border-gray-100 lg:flex lg:flex-wrap lg:items-center lg:gap-3 lg:px-5 lg:py-4"
    >
      <div className="relative min-w-0 lg:flex-1 lg:min-w-[200px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" aria-hidden="true" />
        <input
          type="text"
          placeholder="Search room..."
          aria-label="Search room"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full h-10 lg:h-auto pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
        />
      </div>

      <button
        type="button"
        onClick={onClearFilters}
        className="flex items-center justify-center gap-1.5 min-w-0 h-10 lg:h-auto px-2 lg:px-3 lg:py-2 whitespace-nowrap text-[13px] lg:text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors shadow-sm lg:order-last"
      >
        <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
        Clear Filters
      </button>

      <div className="relative min-w-0">
        <select
          aria-label="Filter by branch"
          value={branchFilter}
          onChange={(e) => onBranchFilterChange(e.target.value === "ALL" ? "ALL" : Number(e.target.value))}
          className={SELECT_CLASS}
        >
          <option value="ALL">All Branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.unitName}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" aria-hidden="true" />
      </div>

      <div className="relative min-w-0">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value as "ALL" | CleaningStatus)}
          className={SELECT_CLASS}
        >
          <option value="ALL">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="CLEANED">Completed</option>
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" aria-hidden="true" />
      </div>

      <div className="relative min-w-0 col-span-2 lg:col-span-1">
        <select
          aria-label="Filter by cleaner"
          value={cleanerFilter}
          onChange={(e) => onCleanerFilterChange(e.target.value === "ALL" ? "ALL" : Number(e.target.value))}
          className={SELECT_CLASS}
        >
          <option value="ALL">All Cleaners</option>
          {cleaners.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500 pointer-events-none" aria-hidden="true" />
      </div>
    </div>

    {selectedTaskIds.length > 0 && (
      <div className="px-3 lg:px-5 py-2.5 border-b border-blue-100 bg-blue-50/60 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] font-medium text-blue-700" aria-live="polite">
          {selectedTaskIds.length} room{selectedTaskIds.length > 1 ? "s" : ""} selected
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearTaskSelection}
            className="text-[12px] font-medium text-gray-700 hover:text-gray-900 px-2 py-1"
          >
            Clear selection
          </button>
          <button
            type="button"
            onClick={onBulkMarkCompleted}
            disabled={bulkUpdating}
            className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-60"
          >
            {bulkUpdating ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {bulkUpdating ? "Updating..." : "Mark as Completed"}
          </button>
        </div>
      </div>
    )}

    <div className="maintenance-table-scroll overflow-x-auto w-full">
      <table className="w-full text-left text-sm whitespace-normal break-words table-fixed">
        <caption className="sr-only">Cleaning tasks</caption>
        <thead className={`${MAINTENANCE_THEAD_CLASS} border-b border-gray-100`}>
          <tr>
            <th scope="col" className="px-4 py-3 w-8">
              <input
                type="checkbox"
                checked={allPageTasksSelected}
                onChange={onToggleSelectAllTasks}
                className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30"
                aria-label="Select all rooms on this page"
              />
            </th>
            <th scope="col" className="px-5 py-3">Room No.</th>
            <th scope="col" className="px-4 py-3">Branch</th>
            <th scope="col" className="px-4 py-3">Cleaner</th>
            <th scope="col" className="px-4 py-3">Cleaning Status</th>
            <th scope="col" className="px-4 py-3">Scheduled Date</th>
            <th scope="col" className="px-4 py-3">Completed At</th>
            <th scope="col" className="px-5 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {pagedTasks.length === 0 && (
            <tr>
              <td colSpan={8} className="px-5 py-8 text-center text-gray-600 text-[12px]">
                No cleaning tasks found
              </td>
            </tr>
          )}
          {pagedTasks.map((r) => (
            <tr
              key={r.id}
              className={`hover:bg-gray-50/50 transition-colors ${
                selectedTaskIds.includes(r.id) ? "bg-blue-50/40" : ""
              }`}
            >
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  checked={selectedTaskIds.includes(r.id)}
                  onChange={() => onToggleTaskSelection(r.id)}
                  className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30"
                  aria-label={`Select room ${r.roomNumber || r.roomId}`}
                />
              </td>
              <td className="px-5 py-3 font-semibold text-gray-900 text-[13px]">
                {r.roomNumber || r.roomId}
              </td>
              <td className="px-4 py-3 text-gray-600 text-[12px]">{r.branchName || "—"}</td>
              <td className="px-4 py-3 font-medium text-gray-700 text-[12px]">
                {r.cleanerName || "Unassigned"}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={r.status} />
              </td>
              <td className="px-4 py-3 text-gray-600 text-[12px]">
                {r.scheduledDate}
                {r.scheduledTime ? ` · ${r.scheduledTime}` : ""}
              </td>
              <td className="px-4 py-3 text-gray-600 text-[12px]">
                {r.completedAt ? new Date(r.completedAt).toLocaleString() : "—"}
              </td>
              <td className="px-5 py-3 text-right">
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onAdvanceStatus(r)}
                    disabled={updatingTaskId === r.id}
                    className="text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors p-1.5 border border-gray-200 hover:border-blue-200 rounded-md bg-white shadow-sm disabled:opacity-50"
                    title="Advance status"
                    aria-label={`Advance status of room ${r.roomNumber || r.roomId}`}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${updatingTaskId === r.id ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(r.id, r.roomNumber || r.roomId)}
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors p-1.5 border border-rose-200 rounded-md bg-white shadow-sm"
                    title="Delete task"
                    aria-label={`Delete cleaning task for room ${r.roomNumber || r.roomId}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between bg-white rounded-b-2xl">
      <span className="text-[12px] text-gray-600" aria-live="polite">
        Showing {filteredTotal === 0 ? 0 : (currentPage - 1) * pageSize + 1} to{" "}
        {Math.min(currentPage * pageSize, filteredTotal)} of {filteredTotal} rooms
      </span>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
          aria-label="Previous page"
          className={PAGE_BTN_CLASS}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline" aria-hidden="true">Previous</span>
        </button>
        <span className="px-3 text-sm font-medium text-gray-700" aria-current="page">
          {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage === totalPages}
          aria-label="Next page"
          className={PAGE_BTN_CLASS}
        >
          <span className="hidden sm:inline" aria-hidden="true">Next</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  </div>
);
