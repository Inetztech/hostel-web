import { Cleaner } from "@/lib/types";
import { Plus, Trash2 } from "lucide-react";
import { Avatar, MAINTENANCE_THEAD_CLASS } from "./MaintenancePrimitives";

interface CleanersCardProps {
  cleaners: Cleaner[];
  showAllCleaners: boolean;
  onToggleShowAll: () => void;
  onOpenAddCleaner: () => void;
  onDeleteCleaner: (id: number, name?: string) => void;
}

export const CleanersCard = ({
  cleaners,
  showAllCleaners,
  onToggleShowAll,
  onOpenAddCleaner,
  onDeleteCleaner,
}: CleanersCardProps) => {
  const visibleCleaners = showAllCleaners ? cleaners : cleaners.slice(0, 5);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden flex flex-col">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-900">Cleaners</h2>
        <button
          type="button"
          onClick={onOpenAddCleaner}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Cleaner
        </button>
      </div>
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left text-sm whitespace-normal break-words">
          <caption className="sr-only">Cleaners</caption>
          <thead className={MAINTENANCE_THEAD_CLASS}>
            <tr>
              <th scope="col" className="px-5 py-3">Cleaner</th>
              <th scope="col" className="px-4 py-3">Phone Number</th>
              <th scope="col" className="px-4 py-3">Branch</th>
              <th scope="col" className="px-4 py-3">Assigned Rooms</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {cleaners.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-6 text-center text-gray-600 text-[12px]">
                  No cleaners yet
                </td>
              </tr>
            )}
            {visibleCleaners.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <Avatar name={c.name} />
                    <span className="font-medium text-gray-800 text-[13px]">{c.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-gray-600 text-[12px]">{c.phone || "—"}</td>
                <td className="px-4 py-3 text-gray-600 text-[12px]">{c.branchName || "—"}</td>
                <td className="px-4 py-3 text-blue-700 font-medium text-[12px]">{c.assignedRooms}</td>
                <td className="px-4 py-3">
                  <span className={`text-[11px] font-medium ${c.active ? "text-emerald-700" : "text-gray-600"}`}>
                    {c.active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onDeleteCleaner(c.id, c.name)}
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 transition-colors p-1.5 border border-rose-200 rounded-md bg-white shadow-sm"
                    title="Remove cleaner"
                    aria-label={`Remove cleaner ${c.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-5 py-3 bg-gray-50/50 border-t border-gray-100 flex items-center justify-between">
        <span className="text-[11px] text-gray-600 font-medium">Total Cleaners: {cleaners.length}</span>
        {cleaners.length > 5 && (
          <button
            type="button"
            onClick={onToggleShowAll}
            className="text-[12px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md transition-colors border border-blue-100"
          >
            {showAllCleaners ? "Show Less" : "View All"}
          </button>
        )}
      </div>
    </div>
  );
};
