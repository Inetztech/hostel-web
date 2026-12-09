import { MaintenanceTask } from "@/lib/types";
import { CheckCircle2, Eye, RefreshCw } from "lucide-react";
import { Avatar, MAINTENANCE_THEAD_CLASS, StatusBadge } from "./MaintenancePrimitives";

interface TodayScheduleCardProps {
  todaySchedule: MaintenanceTask[];
  showFullSchedule: boolean;
  updatingTaskId: number | null;
  onToggleFullSchedule: () => void;
  onAdvanceStatus: (task: MaintenanceTask) => void;
}

export const TodayScheduleCard = ({
  todaySchedule,
  showFullSchedule,
  updatingTaskId,
  onToggleFullSchedule,
  onAdvanceStatus,
}: TodayScheduleCardProps) => {
  const visibleSchedule = showFullSchedule ? todaySchedule : todaySchedule.slice(0, 5);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-900">Today's Cleaning Schedule</h2>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm whitespace-normal break-words">
          <caption className="sr-only">Today's cleaning schedule</caption>
          <thead className={MAINTENANCE_THEAD_CLASS}>
            <tr>
              <th scope="col" className="px-5 py-3">Room</th>
              <th scope="col" className="px-4 py-3">Branch</th>
              <th scope="col" className="px-4 py-3">Cleaner</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {todaySchedule.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-6 text-center text-gray-600 text-[12px]">
                  Nothing scheduled for today
                </td>
              </tr>
            )}
            {visibleSchedule.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-5 py-3 text-blue-700 font-medium text-[12px]">{s.roomNumber || s.roomId}</td>
                <td className="px-4 py-3 text-gray-600 text-[12px]">{s.branchName || "—"}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={s.cleanerName || "?"} />
                    <span className="font-medium text-gray-800 text-[13px]">{s.cleanerName || "Unassigned"}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-5 py-3 text-right">
                  {s.status === "CLEANED" ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 text-[11px] font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Done
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(s)}
                      disabled={updatingTaskId === s.id}
                      className="text-gray-600 hover:text-blue-700 hover:bg-blue-50 transition-colors p-1.5 border border-gray-200 hover:border-blue-200 rounded-md bg-white shadow-sm disabled:opacity-50"
                      title={s.status === "PENDING" ? "Mark as In Progress" : "Mark as Completed"}
                      aria-label={`${s.status === "PENDING" ? "Mark as In Progress" : "Mark as Completed"}: room ${s.roomNumber || s.roomId}`}
                    >
                      <RefreshCw className={`w-4 h-4 ${updatingTaskId === s.id ? "animate-spin" : ""}`} aria-hidden="true" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {todaySchedule.length > 5 && (
        <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex justify-center">
          <button
            type="button"
            onClick={onToggleFullSchedule}
            className="text-[12px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 flex items-center gap-1.5 w-full justify-center py-2 rounded-lg border border-blue-200 transition-colors shadow-sm"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            {showFullSchedule ? "Show Less" : "View Full Schedule"}
          </button>
        </div>
      )}
    </div>
  );
};
