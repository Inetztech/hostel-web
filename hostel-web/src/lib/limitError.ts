import { toast } from "sonner";
import { NavigateFunction } from "react-router-dom";

const msgOf = (e: any): string => String(e?.response?.data?.message || "");

/**
 * Capacity rules set by the admin (branch allocation / hostel capacity).
 * These are fixed on the Branches screen or Hostel form, NOT by buying more beds,
 * so they must never show the "Add Beds" subscription button.
 */
export const isCapacityRuleError = (e: any): boolean => {
  const msg = msgOf(e).toLowerCase();
  return (
    msg.includes("this branch's allocation") ||
    msg.includes("branch's capacity") ||
    msg.includes("declared bed capacity") ||
    msg.includes("hostel's capacity")
  );
};

/** Subscription / plan bed limit only. */
export const isBedLimitError = (e: any): boolean => {
  if (isCapacityRuleError(e)) return false;
  const status = e?.response?.status;
  const msg = msgOf(e).toLowerCase();
  const mentionsPlan =
    msg.includes("plan") || msg.includes("subscription") || msg.includes("bed limit");
  return mentionsPlan || (msg.includes("limit") && (status === 409 || status === 403));
};

export const showBedLimitToast = (e: any, navigate: NavigateFunction, fallback: string) => {
  const serverMessage = msgOf(e);

  // Capacity rule: show the real message, no subscription button.
  if (isCapacityRuleError(e)) {
    toast.error(serverMessage, { duration: 8000 });
    return;
  }

  if (isBedLimitError(e)) {
    toast.error(serverMessage || "You've reached your bed limit for the current plan.", {
      duration: 8000,
      action: {
        label: "Add Beds",
        onClick: () => navigate("/subscription"),
      },
    });
    return;
  }

  toast.error(serverMessage || fallback);
};