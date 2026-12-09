import React from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { DetailMode, TH_CLASS } from "./dashboardHelpers";

/** Sortable <th>: keyboard-operable, announces sort direction. */
export const SortHeader = ({
  label,
  asc,
  onToggle,
  className = "",
}: {
  label: string;
  asc: boolean;
  onToggle: () => void;
  className?: string;
}) => (
  <th scope="col" aria-sort={asc ? "ascending" : "descending"} className={`${TH_CLASS} ${className}`}>
    <span
      role="button"
      tabIndex={0}
      aria-label={`Sort by ${label}, currently ${asc ? "ascending" : "descending"}`}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle();
        }
      }}
      className="inline-flex items-center gap-1 cursor-pointer select-none rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      {label}
      {asc ? (
        <ChevronUp className="h-3 w-3" aria-hidden="true" />
      ) : (
        <ChevronDown className="h-3 w-3" aria-hidden="true" />
      )}
    </span>
  </th>
);

export const PaymentBadge = ({ mode }: { mode: string | null }) => {
  if (!mode) return <span className="text-xs text-muted-foreground">—</span>;
  const upper = mode.toUpperCase();
  if (upper === "CASH") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
        <Banknote className="h-3 w-3" aria-hidden="true" /> Cash
      </span>
    );
  }
  if (upper === "UPI") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
        <CreditCard className="h-3 w-3" aria-hidden="true" /> UPI
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-800 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-400 px-2 py-0.5 rounded-full border border-sky-200 dark:border-sky-800">
      <CreditCard className="h-3 w-3" aria-hidden="true" /> {mode}
    </span>
  );
};

export const StatusBadge = ({ status }: { status: string }) => {
  const s = status?.toUpperCase();
  if (s === "PAID") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Paid
      </span>
    );
  }
  if (s === "PARTIAL") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Partial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800">
      <AlertTriangle className="h-3 w-3" aria-hidden="true" /> Pending
    </span>
  );
};

export interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ElementType;
  color: string;
  iconBg: string;
}

export const StatCard = ({ label, value, sub, icon: Icon, color, iconBg }: StatCardProps) => (
  <div className="bg-white border border-gray-100 rounded-2xl px-5 py-4 flex items-center justify-between gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_4px_12px_rgba(16,24,40,0.06)] hover:-translate-y-[1px] transition-all duration-200">
    <div className="min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-600 truncate">{label}</p>
      <p className="text-[26px] font-bold leading-tight mt-1 text-gray-900 tabular-nums">{value}</p>
      {sub && <p className="text-xs text-gray-500 mt-1 truncate">{sub}</p>}
    </div>
    <div className={`h-11 w-11 shrink-0 rounded-xl flex items-center justify-center ${iconBg}`}>
      <Icon className={`h-5 w-5 ${color}`} aria-hidden="true" />
    </div>
  </div>
);

interface FinCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  iconBg: string;
  accent: string;
  onClick?: () => void;
}

export const FinCard = ({ label, value, icon: Icon, color, iconBg, accent, onClick }: FinCardProps) => {
  const amount = `₹${Math.round(value).toLocaleString()}`;
  const interactive = onClick
    ? {
        role: "button" as const,
        tabIndex: 0,
        "aria-label": `${label}: ${amount}. View details`,
        onClick,
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        },
      }
    : {};

  return (
    <div
      {...interactive}
      className={`relative bg-white border border-gray-100 rounded-2xl px-5 py-4 flex items-center justify-between gap-4 overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${
        onClick
          ? "cursor-pointer hover:shadow-[0_8px_20px_rgba(16,24,40,0.08)] hover:-translate-y-[2px] active:translate-y-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6A35FF]/60"
          : ""
      }`}
    >
      <span className={`absolute left-0 top-0 h-full w-1 ${accent}`} aria-hidden="true" />
      <div className="min-w-0 pl-1.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-600 leading-snug">{label}</p>
        <p className={`text-[22px] font-bold leading-tight mt-1 tabular-nums ${color}`}>{amount}</p>
        {onClick && <p className="text-xs text-gray-600 mt-1 font-medium">View details →</p>}
      </div>
      <div className={`h-11 w-11 shrink-0 rounded-xl flex items-center justify-center ${iconBg}`}>
        <Icon className={`h-5 w-5 ${color}`} aria-hidden="true" />
      </div>
    </div>
  );
};

interface FinanceCardsProps {
  currentCollected: number;
  currentPending: number;
  overallCollected: number;
  overallPending: number;
  onCardClick?: (mode: DetailMode) => void;
}

export const FinanceCardsSection = ({
  currentCollected,
  currentPending,
  overallCollected,
  overallPending,
  onCardClick,
}: FinanceCardsProps) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
    <FinCard
      label="Collected This Month"
      value={currentCollected}
      icon={CheckCircle2}
      color="text-emerald-700"
      iconBg="bg-emerald-50"
      accent="bg-emerald-400"
      onClick={onCardClick ? () => onCardClick("currentCollected") : undefined}
    />
    <FinCard
      label="Pending This Month"
      value={currentPending}
      icon={AlertTriangle}
      color="text-rose-600"
      iconBg="bg-rose-50"
      accent="bg-rose-400"
      onClick={onCardClick ? () => onCardClick("currentPending") : undefined}
    />
    <FinCard
      label="Overall Collected"
      value={overallCollected}
      icon={TrendingUp}
      color="text-[#6A35FF]"
      iconBg="bg-[#6A35FF]/10"
      accent="bg-[#6A35FF]"
      onClick={onCardClick ? () => onCardClick("overallCollected") : undefined}
    />
    <FinCard
      label="Overall Pending"
      value={overallPending}
      icon={TrendingDown}
      color="text-orange-700"
      iconBg="bg-orange-50"
      accent="bg-orange-400"
      onClick={onCardClick ? () => onCardClick("overallPending") : undefined}
    />
  </div>
);

export const SectionHeading = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[11px] font-semibold mb-4 text-gray-600 uppercase tracking-wider flex items-center gap-2">
    <span className="h-3 w-[3px] rounded-full bg-blue-500/70" aria-hidden="true" />
    {children}
  </h2>
);
