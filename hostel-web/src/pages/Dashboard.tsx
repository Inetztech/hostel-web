import { useEffect, useRef, useState } from "react";
import { getBranchId, getDashboard, getUserRole } from "@/lib/store";
import api from "@/lib/api";
import { RefreshCw } from "lucide-react";
import {
  GlobalDashboard,
  TenantDashboard,
  TenantDetail,
  TenantFinancials,
  ZERO_FINANCIALS,
  ZERO_TENANT_FINANCIALS,
  computeTenantFinancials,
  computeWardenFinancials,
  fetchAll,
  sumTenantPending,
} from "@/components/dashboard/dashboardHelpers";
import {
  AdminDashboard,
  TenantDashboardView,
  WardenDashboard,
} from "@/components/dashboard/DashboardViews";

export type { TenantDetail };

const Dashboard = () => {
  const [globalData, setGlobalData] = useState<GlobalDashboard | null>(null);
  const [tenantData, setTenantData] = useState<TenantDashboard | null>(null);
  const [wardenFin, setWardenFin] = useState(ZERO_FINANCIALS);
  const [tenantFin, setTenantFin] = useState<TenantFinancials>(ZERO_TENANT_FINANCIALS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasFetched = useRef(false);

  const role = getUserRole();
  const branchId = getBranchId();
  const userName =
    sessionStorage.getItem("userName") ??
    sessionStorage.getItem("name") ??
    sessionStorage.getItem("user_name") ??
    "";

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);

    try {
      if (role === "TENANT") {
        try {
          const res = await api.get("/dashboard/tenant");
          const data = res.data?.data ?? res.data ?? null;
          if (!data) throw new Error("Empty response");
          setTenantData(data);

          const tenantExtra = Math.max(0, Number(data.tenantPendingAmount ?? 0));
          const tenantId =
            data.tenantId ??
            Number(sessionStorage.getItem("tenantId") ?? sessionStorage.getItem("userId") ?? 0);

          if (tenantId) {
            try {
              const fin = await computeTenantFinancials(tenantId, tenantExtra);
              setTenantFin(fin);
            } catch {
              setTenantFin({
                currentMonthPaid: data.currentMonthPaid ?? 0,
                currentMonthPending: (data.currentMonthPending ?? 0) + tenantExtra,
                overallPaid: data.overallPaid ?? 0,
                overallPending: (data.overallPending ?? 0) + tenantExtra,
              });
            }
          } else {
            setTenantFin({
              currentMonthPaid: data.currentMonthPaid ?? 0,
              currentMonthPending: (data.currentMonthPending ?? 0) + tenantExtra,
              overallPaid: data.overallPaid ?? 0,
              overallPending: (data.overallPending ?? 0) + tenantExtra,
            });
          }
        } catch (err: any) {
          const status = err?.response?.status;
          setError(
            status === 403
              ? "Access denied. Please log out and log in again."
              : status === 404
              ? "Tenant profile not found. Contact your admin."
              : "Failed to load dashboard. Please refresh."
          );
        }
        return;
      }

      try {
        const res: GlobalDashboard = await getDashboard();

        if (role === "WARDEN" && branchId) {
          const bd = res.branches?.find((b) => Number(b.branchId) === Number(branchId));
          const occupied = bd ? bd.activeTenants ?? 0 : 0;

          setGlobalData({
            ...res,
            totalRooms: bd?.rooms ?? 0,
            totalBeds: bd?.beds ?? 0,
            occupiedBeds: occupied,
            availableBeds: (bd?.beds ?? 0) - occupied,
            activeTenants: bd?.activeTenants ?? 0,
            totalUnits: bd?.ebUnits ?? 0,
            rentCollected: 0,
            pendingDues: 0,
            overallCollected: 0,
            overallPending: 0,
            rentOnlyCollected: 0,
            ebOnlyCollected: 0,
            rentOnlyPending: 0,
            ebOnlyPending: 0,
            overallRentCollected: 0,
            overallEBCollected: 0,
            overallRentPending: 0,
            overallEBPending: 0,
            unpaidCount: res.unpaidCount ?? 0,
            branches: bd ? [bd] : [],
            unitName: bd?.branchName ?? "",
          });

          try {
            const fin = await computeWardenFinancials(Number(branchId));
            setWardenFin(fin);
          } catch {
            if (bd) {
              setWardenFin({
                currentCollected: bd.collected ?? 0,
                currentPending: bd.pending ?? 0,
                overallCollected: bd.overallCollected ?? bd.collected ?? 0,
                overallPending: bd.overallPending ?? bd.pending ?? 0,
              });
            }
          }
          return;
        }

        let tenantPendingTotal = 0;
        try {
          const allTenants = await fetchAll("/tenants");
          tenantPendingTotal = sumTenantPending(allTenants);
        } catch {
          tenantPendingTotal = 0;
        }

        setGlobalData({
          ...res,
          pendingDues: (res.pendingDues ?? 0) + tenantPendingTotal,
          overallPending: (res.overallPending ?? 0) + tenantPendingTotal,
        });
      } catch (err: any) {
        const status = err?.response?.status;
        setError(
          status === 403
            ? "Access denied. Please log out and log in again."
            : "Failed to load dashboard. Please refresh."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div role="status" className="flex items-center justify-center py-24 text-sm text-gray-600 gap-2">
        <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Loading dashboard…
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center justify-center py-24 gap-3">
        <p className="text-sm text-destructive font-medium">{error}</p>
        <button
          onClick={() => {
            hasFetched.current = false;
            loadDashboard();
          }}
          className="inline-flex items-center gap-1.5 text-xs text-gray-600 underline underline-offset-2 hover:text-foreground transition-colors"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" /> Try again
        </button>
      </div>
    );
  }

  if (role === "TENANT") {
    if (!tenantData) {
      return (
        <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
          No tenant data found. Contact your admin.
        </div>
      );
    }
    return <TenantDashboardView data={tenantData} financials={tenantFin} />;
  }

  if (!globalData) {
    return (
      <div className="flex items-center justify-center py-24 text-sm text-muted-foreground">
        No dashboard data found.
      </div>
    );
  }

  if (role === "WARDEN") {
    return (
      <WardenDashboard
        data={globalData}
        userName={userName}
        branchId={branchId ? Number(branchId) : null}
        financials={wardenFin}
      />
    );
  }

  return <AdminDashboard data={globalData} userName={userName} />;
};

export default Dashboard;