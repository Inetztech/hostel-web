import { getUserRole } from "@/lib/auth";
import { TenantPayments } from "@/components/payments/TenantPayments";
import { ApproverPayments } from "@/components/payments/ApproverPayments";

const PaymentsPage = () => {
  const role = getUserRole();
  if (role === "TENANT") return <TenantPayments />;
  return <ApproverPayments />;
};

export default PaymentsPage;