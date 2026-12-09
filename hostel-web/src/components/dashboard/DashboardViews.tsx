import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Bed,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  GitBranch,
  Home,
  MessageSquare,
  TrendingDown,
  TrendingUp,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import {
  DetailMode,
  GlobalDashboard,
  TenantDashboard,
  TenantDetailMode,
  TenantFinancials,
} from "./dashboardHelpers";
import {
  FinCard,
  FinanceCardsSection,
  SectionHeading,
  StatCard,
  StatCardProps,
} from "./DashboardWidgets";
import { AdminDetailModal, TenantDetailModal } from "./DashboardDetailModals";

export const AdminDashboard = ({ data }: { data: GlobalDashboard; userName?: string }) => {
  const [detailMode, setDetailMode] = useState<DetailMode>(null);

  const stats: StatCardProps[] = [
    { label: "Total Branches", value: data.totalBranches ?? 0, sub: "Active hostel units", icon: GitBranch, color: "text-[#6A35FF]", iconBg: "bg-[#6A35FF]/10" },
    { label: "Total Rooms", value: data.totalRooms ?? 0, sub: "All branches combined", icon: Building2, color: "text-sky-600", iconBg: "bg-sky-50" },
    { label: "Total Beds", value: data.totalBeds ?? 0, sub: `${data.occupiedBeds ?? 0} Occupied · ${data.availableBeds ?? 0} Available`, icon: BedDouble, color: "text-blue-600", iconBg: "bg-blue-50" },
    { label: "Active Tenants", value: data.activeTenants ?? 0, sub: "Currently staying", icon: Users, color: "text-emerald-600", iconBg: "bg-emerald-50" },
    { label: "EB Units", value: (data.totalUnits ?? 0).toLocaleString(), sub: "Current Month", icon: Zap, color: "text-orange-500", iconBg: "bg-orange-50" },
  ];

  return (
    <div>
      {detailMode && <AdminDetailModal mode={detailMode} branchId={null} onClose={() => setDetailMode(null)} />}

      <div className="dashboard-stats-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="grid grid-cols-1 gap-4 mb-6">
        <section aria-labelledby="admin-fin-heading">
          <h2 id="admin-fin-heading" className="text-[14px] font-bold text-gray-900 mb-4">Financial Summary (Rent + EB)</h2>
          <FinanceCardsSection
            currentCollected={data.rentCollected ?? 0}
            currentPending={data.pendingDues ?? 0}
            overallCollected={data.overallCollected ?? 0}
            overallPending={data.overallPending ?? 0}
            onCardClick={setDetailMode}
          />
        </section>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col min-h-[220px]">
          <h3 className="text-[14px] font-bold text-gray-900 mb-4">Recent Complaints</h3>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-10 w-10 rounded-full bg-[#6A35FF]/10 flex items-center justify-center mb-3">
              <MessageSquare className="h-5 w-5 text-[#6A35FF]" aria-hidden="true" />
            </div>
            <p className="text-[13px] font-semibold text-gray-800">No complaints found.</p>
            <p className="text-[12px] text-gray-600 mt-1">All clear! No complaints at the moment.</p>
          </div>
          <Link to="/complaints" className="mt-4 w-full py-2 border border-gray-100 rounded-lg text-center text-[12px] font-semibold text-[#6A35FF] bg-white hover:bg-gray-50 transition-colors">
            View All Complaints
          </Link>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col min-h-[220px]">
          <h3 className="text-[14px] font-bold text-gray-900 mb-4">Upcoming Check-Out</h3>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center mb-3">
              <CalendarCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />
            </div>
            <p className="text-[13px] font-semibold text-gray-800">No upcoming check-outs.</p>
            <p className="text-[12px] text-gray-600 mt-1">No tenants scheduled for check-out.</p>
          </div>
          <Link to="/checkout" className="mt-4 w-full py-2 border border-gray-100 rounded-lg text-center text-[12px] font-semibold text-[#6A35FF] bg-white hover:bg-gray-50 transition-colors">
            View All Check-Outs
          </Link>
        </div>

        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col min-h-[220px]">
          <h3 className="text-[14px] font-bold text-gray-900 mb-4">Recent Payments</h3>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center mb-3">
              <Wallet className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="text-[13px] font-semibold text-gray-800">No recent payments.</p>
            <p className="text-[12px] text-gray-600 mt-1">Payment history will appear here.</p>
          </div>
          <Link to="/payments" className="mt-4 w-full py-2 border border-gray-100 rounded-lg text-center text-[12px] font-semibold text-[#6A35FF] bg-white hover:bg-gray-50 transition-colors">
            View All Payments
          </Link>
        </div>
      </div>
    </div>
  );
};

interface WardenDashboardProps {
  data: GlobalDashboard;
  userName?: string;
  unitName?: string;
  branchId?: number | null;
  financials: {
    currentCollected: number;
    currentPending: number;
    overallCollected: number;
    overallPending: number;
  };
}

export const WardenDashboard = ({ data, branchId, financials }: WardenDashboardProps) => {
  const [detailMode, setDetailMode] = useState<DetailMode>(null);

  const stats: StatCardProps[] = [
    { label: "Total Rooms", value: data.totalRooms ?? 0, sub: "In your branch", icon: Building2, color: "text-sky-600", iconBg: "bg-sky-50" },
    { label: "Total Beds", value: data.totalBeds ?? 0, sub: "In your branch", icon: BedDouble, color: "text-cyan-600", iconBg: "bg-cyan-50" },
    { label: "Occupied Beds", value: data.occupiedBeds ?? 0, sub: "Currently occupied", icon: BedDouble, color: "text-orange-500", iconBg: "bg-orange-50" },
    { label: "Available Beds", value: data.availableBeds ?? 0, sub: "Ready to occupy", icon: CheckCircle2, color: "text-emerald-600", iconBg: "bg-emerald-50" },
    { label: "Active Tenants", value: data.activeTenants ?? 0, sub: "Currently staying", icon: Users, color: "text-blue-600", iconBg: "bg-blue-50" },
    { label: "EB Units", value: (data.totalUnits ?? 0).toLocaleString(), sub: "Current Month", icon: Zap, color: "text-amber-600", iconBg: "bg-amber-50" },
  ];

  return (
    <div>
      {detailMode && <AdminDetailModal mode={detailMode} branchId={branchId} onClose={() => setDetailMode(null)} />}

      <SectionHeading>Branch Overview</SectionHeading>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
        {stats.map((s) => <StatCard key={s.label} {...s} />)}
      </div>

      <SectionHeading>Financial Summary · Rent + EB</SectionHeading>
      <div className="mb-8">
        <FinanceCardsSection
          currentCollected={financials.currentCollected}
          currentPending={financials.currentPending}
          overallCollected={financials.overallCollected}
          overallPending={financials.overallPending}
          onCardClick={setDetailMode}
        />
      </div>

      <SectionHeading>Quick Actions &amp; Updates</SectionHeading>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="group bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_8px_20px_rgba(106,53,255,0.08)] hover:border-[#6A35FF]/20 flex flex-col min-h-[220px] transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[14px] font-bold text-gray-900 group-hover:text-[#6A35FF] transition-colors">Recent Complaints</h3>
            <div className="h-2 w-2 rounded-full bg-[#6A35FF]/30 group-hover:bg-[#6A35FF] transition-colors" aria-hidden="true" />
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-12 w-12 rounded-full bg-[#6A35FF]/10 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-[#6A35FF]/15 transition-all duration-300">
              <MessageSquare className="h-5 w-5 text-[#6A35FF]" aria-hidden="true" />
            </div>
            <p className="text-[13px] font-semibold text-gray-800">No complaints found.</p>
            <p className="text-[12px] text-gray-600 mt-1">All clear! No complaints at the moment.</p>
          </div>
          <Link to="/complaints" className="mt-4 w-full py-2.5 border border-gray-100 rounded-xl text-center text-[12px] font-semibold text-[#6A35FF] bg-white hover:bg-[#6A35FF] hover:text-white hover:border-[#6A35FF] transition-all duration-300">
            View All Complaints
          </Link>
        </div>

        <div className="group bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_8px_20px_rgba(59,130,246,0.08)] hover:border-blue-500/20 flex flex-col min-h-[220px] transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[14px] font-bold text-gray-900 group-hover:text-blue-600 transition-colors">Upcoming Check-Out</h3>
            <div className="h-2 w-2 rounded-full bg-blue-500/30 group-hover:bg-blue-500 transition-colors" aria-hidden="true" />
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-blue-100 transition-all duration-300">
              <CalendarCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />
            </div>
            <p className="text-[13px] font-semibold text-gray-800">No upcoming check-outs.</p>
            <p className="text-[12px] text-gray-600 mt-1">No tenants scheduled for check-out.</p>
          </div>
          <Link to="/checkout" className="mt-4 w-full py-2.5 border border-gray-100 rounded-xl text-center text-[12px] font-semibold text-blue-700 bg-white hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-300">
            View All Check-Outs
          </Link>
        </div>

        <div className="group bg-white border border-gray-100 rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-[0_8px_20px_rgba(16,185,129,0.08)] hover:border-emerald-500/20 flex flex-col min-h-[220px] transition-all duration-300">
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-[14px] font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">Recent Payments</h3>
            <div className="h-2 w-2 rounded-full bg-emerald-500/30 group-hover:bg-emerald-500 transition-colors" aria-hidden="true" />
          </div>
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <div className="h-12 w-12 rounded-full bg-emerald-50 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-emerald-100 transition-all duration-300">
              <Wallet className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="text-[13px] font-semibold text-gray-800">No recent payments.</p>
            <p className="text-[12px] text-gray-600 mt-1">Payment history will appear here.</p>
          </div>
          <Link to="/payments" className="mt-4 w-full py-2.5 border border-gray-100 rounded-xl text-center text-[12px] font-semibold text-emerald-700 bg-white hover:bg-emerald-600 hover:text-white hover:border-emerald-600 transition-all duration-300">
            View All Payments
          </Link>
        </div>
      </div>
    </div>
  );
};

export const TenantDashboardView = ({
  data,
  financials,
}: {
  data: TenantDashboard;
  financials: TenantFinancials;
}) => {
  const [detailMode, setDetailMode] = useState<TenantDetailMode | null>(null);

  const tenantId =
    data.tenantId ??
    Number(sessionStorage.getItem("tenantId") ?? sessionStorage.getItem("userId") ?? 0);

  return (
    <div>
      {detailMode && tenantId ? (
        <TenantDetailModal
          mode={detailMode}
          tenantId={tenantId}
          extraPending={Number(data.tenantPendingAmount ?? 0)}
          onClose={() => setDetailMode(null)}
        />
      ) : null}
      <SectionHeading>My Room &amp; Bed Details</SectionHeading>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        <StatCard label="My Room" value={data.myRoomNumber ?? "—"} sub={data.myRoomType ?? "Room type"} icon={Home} color="text-primary" iconBg="bg-primary/10" />
        <StatCard label="My Bed" value={data.myBedNumber ?? "—"} sub="Assigned bed number" icon={Bed} color="text-cyan-600" iconBg="bg-cyan-50" />
        <div className="bg-white border border-gray-100 rounded-2xl px-5 py-4 col-span-1 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-600 mb-3">Contact</p>
          <div className="space-y-1.5 text-sm">
            <div><span className="text-gray-600 text-xs">Phone: </span><span className="font-medium text-gray-800">{data.tenantPhone ?? "—"}</span></div>
            <div><span className="text-gray-600 text-xs">Email: </span><span className="font-medium text-xs text-gray-800">{data.tenantEmail ?? "—"}</span></div>
            <div><span className="text-gray-600 text-xs">Branch: </span><span className="font-medium text-xs text-gray-800">{data.myBranchName ?? "—"}</span></div>
          </div>
        </div>
      </div>
      <div className="mt-9">
        <div className="flex items-center justify-between mb-1">
          <SectionHeading>My Financials · Rent + EB</SectionHeading>
          {financials.currentMonthPending > 0 || financials.overallPending > 0 ? (
            <Link
              to="/payments"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-primary hover:opacity-90 transition-opacity px-3.5 py-2 rounded-lg mb-3"
            >
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" /> Pay Now
            </Link>
          ) : null}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FinCard label="This Month Paid" value={financials.currentMonthPaid} icon={CheckCircle2} color="text-emerald-700" iconBg="bg-emerald-50" accent="bg-emerald-400" onClick={() => setDetailMode("thisMonthPaid")} />
          <FinCard label="This Month Pending" value={financials.currentMonthPending} icon={AlertTriangle} color="text-rose-600" iconBg="bg-rose-50" accent="bg-rose-400" onClick={() => setDetailMode("thisMonthPending")} />
          <FinCard label="Overall Paid" value={financials.overallPaid} icon={TrendingUp} color="text-indigo-600" iconBg="bg-indigo-50" accent="bg-indigo-400" onClick={() => setDetailMode("overallPaid")} />
          <FinCard label="Overall Pending" value={financials.overallPending} icon={TrendingDown} color="text-orange-700" iconBg="bg-orange-50" accent="bg-orange-400" onClick={() => setDetailMode("overallPending")} />
        </div>
        <div className="mt-3">
          <Link to="/payments" className="text-xs text-gray-600 underline underline-offset-2 hover:text-foreground transition-colors">
            View full payment history →
          </Link>
        </div>
      </div>
    </div>
  );
};
