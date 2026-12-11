import { RefreshCw, Search } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MONTHS } from "@/lib/types";
import RoomFilterDropdown from "@/components/rent/RoomFilterDropdown";

interface RentFilterBarProps {
  selectedBranch: string;
  onBranchChange: (branchId: string) => void;
  branchDisabled: boolean;
  branchOptions: { id: number | string; name: string }[];
  selectedRoom: string;
  onRoomChange: (roomId: string) => void;
  roomOptions: { id: number | string; label: string }[];
  month: number;
  onMonthChange: (month: number) => void;
  year: number;
  onYearChange: (year: number) => void;
  currentYear: number;
  currentMonth: number;
  yearOptions: number[];
  search: string;
  onSearchChange: (value: string) => void;
  onResetFilters: () => void;
}

/** Branch, room, month/year, and search filter toolbar for RentPage. */
export default function RentFilterBar({
  selectedBranch,
  onBranchChange,
  branchDisabled,
  branchOptions,
  selectedRoom,
  onRoomChange,
  roomOptions,
  month,
  onMonthChange,
  year,
  onYearChange,
  currentYear,
  currentMonth,
  yearOptions,
  search,
  onSearchChange,
  onResetFilters,
}: RentFilterBarProps) {
  return (
    <div className="rent-mobile-filters flex items-center gap-3 p-4 border-b border-[#f1f5f9] bg-white flex-wrap">
      <div className="flex bg-white border border-[#e2e8f0] rounded-md overflow-hidden h-9 w-[150px]">
        <Select value={selectedBranch} onValueChange={onBranchChange} disabled={branchDisabled}>
          <SelectTrigger
            aria-label="Filter by branch"
            className="border-0 shadow-none focus:ring-0 text-sm h-full w-full font-medium text-slate-600"
          >
            <SelectValue placeholder="All Branches" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Branches</SelectItem>
            {branchOptions.map((b) => (
              <SelectItem key={b.id} value={String(b.id)}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <RoomFilterDropdown value={selectedRoom} onChange={onRoomChange} options={roomOptions} />

      <div className="flex items-center bg-white border border-[#e2e8f0] rounded-md h-9 w-[130px] px-0">
        <Select value={String(month)} onValueChange={(v) => onMonthChange(Number(v))}>
          <SelectTrigger
            aria-label="Filter by month"
            className="border-0 shadow-none focus:ring-0 text-sm h-full w-full font-medium text-slate-600"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MONTHS.map((m, i) => ({ m, num: i + 1 }))
              .filter(({ num }) => !(year === currentYear && num > currentMonth))
              .map(({ m, num }) => (
                <SelectItem key={num} value={String(num)}>
                  {m}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex bg-white border border-[#e2e8f0] rounded-md overflow-hidden h-9 w-[110px]">
        <Select
          value={String(year)}
          onValueChange={(v) => {
            const y = Number(v);
            onYearChange(y);
            if (y === currentYear && month > currentMonth) onMonthChange(currentMonth);
          }}
        >
          <SelectTrigger
            aria-label="Filter by year"
            className="border-0 shadow-none focus:ring-0 text-sm h-full w-full font-medium text-slate-600"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {yearOptions.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex bg-white border border-[#e2e8f0] rounded-md h-9 px-3 w-[200px] items-center">
        <Search size={14} className="text-slate-500 mr-2" aria-hidden="true" />
        <input
          type="text"
          placeholder="Search tenant or room..."
          aria-label="Search tenant or room"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="border-0 bg-transparent outline-none text-sm w-full font-medium text-slate-600 placeholder:font-normal placeholder:text-slate-500"
        />
      </div>

      <button
        type="button"
        className="flex items-center gap-1.5 text-sm text-[#475569] font-medium hover:text-[#0f172a] ml-auto"
        onClick={onResetFilters}
      >
        <RefreshCw size={14} aria-hidden="true" /> Clear Filters
      </button>
    </div>
  );
}
