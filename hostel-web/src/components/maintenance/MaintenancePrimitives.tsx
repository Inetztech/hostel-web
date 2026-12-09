import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { CleaningStatus } from "@/lib/types";

export const todayISO = () => new Date().toISOString().slice(0, 10);

export const PHONE_PATTERN = /^[6-9]\d{9}$/;

/* A11Y: shared classes. text-gray-400 (~2.5:1) replaced with text-gray-600 (~7:1). */
export const MAINTENANCE_THEAD_CLASS =
  "bg-gray-50/50 text-[10px] uppercase font-semibold text-gray-600";

/* A11Y: badge text darkened from -600 to -700 for AA contrast on the -50 backgrounds. */
export const StatusBadge = ({ status }: { status: CleaningStatus }) => {
  if (status === "CLEANED") {
    return (
      <span className="inline-flex px-2 py-0.5 text-[11px] font-medium bg-emerald-50 text-emerald-700 rounded">
        Completed
      </span>
    );
  }
  if (status === "IN_PROGRESS") {
    return (
      <span className="inline-flex px-2 py-0.5 text-[11px] font-medium bg-rose-50 text-rose-700 rounded">
        In Progress
      </span>
    );
  }
  return (
    <span className="inline-flex px-2 py-0.5 text-[11px] font-medium bg-orange-50 text-orange-700 rounded">
      Pending
    </span>
  );
};

export const Avatar = ({ name }: { name: string }) => {
  const initial = (name || "?").charAt(0).toUpperCase();
  const colors = [
    "bg-blue-100 text-blue-700",
    "bg-purple-100 text-purple-700",
    "bg-pink-100 text-pink-700",
    "bg-amber-100 text-amber-800",
    "bg-emerald-100 text-emerald-800",
  ];
  const color = colors[(name || "?").charCodeAt(0) % colors.length];

  return (
    <div
      aria-hidden="true"
      className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold ${color}`}
    >
      {initial}
    </div>
  );
};

export interface MaintenanceConfirmState {
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

export const MaintenanceConfirmDialog = ({
  confirmState,
  onClose,
}: {
  confirmState: MaintenanceConfirmState | null;
  onClose: () => void;
}) => {
  if (!confirmState) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby={confirmState.description ? "confirm-desc" : undefined}
        className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200"
      >
        <div className="px-6 py-6">
          <p id="confirm-title" className="text-lg font-bold text-gray-900">
            {confirmState.title}
          </p>
          {confirmState.description && (
            <p id="confirm-desc" className="text-sm text-gray-600 mt-1.5">
              {confirmState.description}
            </p>
          )}
        </div>
        <div className="px-6 pb-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const action = confirmState.onConfirm;
              onClose();
              action();
            }}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors ${
              confirmState.danger
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-blue-600 hover:bg-blue-700"
            }`}
          >
            {confirmState.confirmLabel ?? "OK"}
          </button>
        </div>
      </div>
    </div>
  );
};

export interface MaintenanceToastState {
  message: string;
  type: "success" | "error";
}

export const MaintenanceToast = ({
  toast,
  onDismiss,
}: {
  toast: MaintenanceToastState | null;
  onDismiss: () => void;
}) => {
  if (!toast) return null;

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className="fixed bottom-6 right-6 z-[200] animate-in fade-in slide-in-from-bottom-2 duration-200"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium ${
          toast.type === "success" ? "bg-emerald-700 text-white" : "bg-rose-700 text-white"
        }`}
      >
        {toast.type === "success" ? (
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        )}
        <span>{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          className="ml-1 text-white/90 hover:text-white"
          aria-label="Dismiss notification"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
