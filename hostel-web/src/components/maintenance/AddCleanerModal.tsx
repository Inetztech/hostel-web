import { useEffect, useState } from "react";
import { AlertTriangle, Check, RefreshCw, X } from "lucide-react";
import { addMaintenanceCleaner, createMaintenanceTask, fetchRooms } from "@/lib/store";
import { Branch, CleanerRequest, Room } from "@/lib/types";
import { PHONE_PATTERN, todayISO } from "./MaintenancePrimitives";

interface AddCleanerModalProps {
  open: boolean;
  branches: Branch[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export const AddCleanerModal = ({ open, branches, onClose, onSaved }: AddCleanerModalProps) => {
  const [newCleanerName, setNewCleanerName] = useState("");
  const [newCleanerPhone, setNewCleanerPhone] = useState("");
  const [newCleanerBranch, setNewCleanerBranch] = useState("");
  const [newCleanerActive, setNewCleanerActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [modalError, setModalError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [branchRooms, setBranchRooms] = useState<Room[]>([]);
  const [loadingBranchRooms, setLoadingBranchRooms] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState<number[]>([]);

  useEffect(() => {
    if (!newCleanerBranch) {
      setBranchRooms([]);
      setSelectedRoomIds([]);
      return;
    }
    const branchId = Number(newCleanerBranch);
    setSelectedRoomIds([]);
    setLoadingBranchRooms(true);
    fetchRooms(0, 200)
      .then((res) => {
        const roomBranchId = (r: any): number | null => {
          const raw =
            r?.unitId ??
            r?.unit_id ??
            r?.unit?.id ??
            r?.branchId ??
            r?.branch_id ??
            r?.branch?.id;
          const n = Number(raw);
          return Number.isFinite(n) ? n : null;
        };
        setBranchRooms((res.content ?? []).filter((r) => roomBranchId(r) === branchId));
      })
      .catch((err) => {
        console.error("Failed to fetch rooms for branch:", err);
        setBranchRooms([]);
      })
      .finally(() => setLoadingBranchRooms(false));
  }, [newCleanerBranch]);

  if (!open) return null;

  const toggleRoomSelection = (roomId: number) => {
    setSelectedRoomIds((prev) =>
      prev.includes(roomId) ? prev.filter((id) => id !== roomId) : [...prev, roomId]
    );
  };

  const allBranchRoomsSelected =
    branchRooms.length > 0 && branchRooms.every((room) => selectedRoomIds.includes(room.id));

  const toggleSelectAllRooms = () => {
    if (allBranchRoomsSelected) {
      setSelectedRoomIds([]);
    } else {
      setSelectedRoomIds(branchRooms.map((room) => room.id));
    }
  };

  const resetAndClose = () => {
    setNewCleanerName("");
    setNewCleanerPhone("");
    setNewCleanerBranch("");
    setNewCleanerActive(true);
    setSelectedRoomIds([]);
    setBranchRooms([]);
    setModalError(null);
    setPhoneError(null);
    onClose();
  };

  const handleAddCleaner = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setPhoneError(null);

    if (!PHONE_PATTERN.test(newCleanerPhone)) {
      setPhoneError("Phone must be a 10-digit number starting with 6-9");
      return;
    }

    try {
      setSubmitting(true);
      const branchId = Number(newCleanerBranch);
      const payload: CleanerRequest = {
        name: newCleanerName,
        phone: newCleanerPhone,
        branchId,
        active: newCleanerActive,
      };
      const newCleaner = await addMaintenanceCleaner(payload);

      let failedRooms: { roomId: number; reason: any }[] = [];
      if (selectedRoomIds.length > 0) {
        const results = await Promise.allSettled(
          selectedRoomIds.map((roomId) =>
            createMaintenanceTask({
              branchId,
              roomId,
              cleanerId: newCleaner.id,
              status: "PENDING",
              scheduledDate: todayISO(),
            })
          )
        );
        failedRooms = results
          .map((r, i) => ({ r, roomId: selectedRoomIds[i] }))
          .filter(({ r }) => r.status === "rejected")
          .map(({ r, roomId }) => ({ roomId, reason: (r as PromiseRejectedResult).reason }));

        if (failedRooms.length > 0) {
          console.error("Some room assignments failed:", failedRooms);
        }
      }

      await onSaved();

      if (failedRooms.length > 0) {
        const roomLabels = failedRooms
          .map(({ roomId }) => branchRooms.find((r) => r.id === roomId)?.roomNumber ?? `#${roomId}`)
          .join(", ");
        const firstReason =
          failedRooms[0].reason?.response?.data?.message ||
          failedRooms[0].reason?.message ||
          "Unknown error";
        setModalError(
          `Cleaner "${newCleanerName}" was created, but ${failedRooms.length} of ${selectedRoomIds.length} room assignment(s) failed (rooms: ${roomLabels}). Reason: ${firstReason}. You can retry assigning these rooms from the room list below.`
        );
        setSelectedRoomIds(failedRooms.map((f) => f.roomId));
      } else {
        resetAndClose();
      }
    } catch (err: any) {
      console.error("Failed to create cleaner", err);
      setModalError(
        err?.response?.data?.message || err?.message || "Failed to create cleaner. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-cleaner-title"
        className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col"
      >
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
          <h3 id="add-cleaner-title" className="text-lg font-semibold text-gray-900">
            Add New Cleaner
          </h3>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close add cleaner dialog"
            className="text-gray-500 hover:bg-gray-100 hover:text-gray-700 p-1.5 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleAddCleaner} className="p-6 overflow-y-auto">
          {modalError && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3 py-2.5 mb-4 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-[12px]"
            >
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>{modalError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <label htmlFor="cleaner-name" className="block text-sm font-medium text-gray-700 mb-1.5">
                Full Name
              </label>
              <input
                id="cleaner-name"
                type="text"
                required
                value={newCleanerName}
                onChange={(e) => setNewCleanerName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
                placeholder="e.g. Ramesh Kumar"
              />
            </div>

            <div>
              <label htmlFor="cleaner-phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                Phone Number
              </label>
              <input
                id="cleaner-phone"
                type="tel"
                required
                inputMode="numeric"
                maxLength={10}
                value={newCleanerPhone}
                aria-invalid={phoneError ? true : undefined}
                aria-describedby={phoneError ? "cleaner-phone-error" : undefined}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setNewCleanerPhone(digitsOnly);
                  setPhoneError(null);
                }}
                className={`w-full px-3 py-2 border rounded-lg text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 transition-colors ${
                  phoneError
                    ? "border-rose-300 focus:ring-rose-500/20 focus:border-rose-500"
                    : "border-gray-200 focus:ring-blue-500/20 focus:border-blue-500"
                }`}
                placeholder="e.g. 9876543210"
              />
              {phoneError && (
                <p id="cleaner-phone-error" role="alert" className="text-[11px] text-rose-700 mt-1 font-medium">
                  {phoneError}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="cleaner-branch" className="block text-sm font-medium text-gray-700 mb-1.5">
                Branch
              </label>
              <select
                id="cleaner-branch"
                required
                value={newCleanerBranch}
                onChange={(e) => setNewCleanerBranch(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white"
              >
                <option value="" disabled>
                  Select a branch
                </option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.unitName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end pb-1.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={newCleanerActive}
                  aria-labelledby="cleaner-active-label"
                  onClick={() => setNewCleanerActive(!newCleanerActive)}
                  className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                    newCleanerActive ? "bg-blue-600" : "bg-gray-200"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-0.5 inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      newCleanerActive ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </button>
                <span id="cleaner-active-label" className="text-sm font-medium text-gray-700">
                  Active (Available for cleaning)
                </span>
              </div>
            </div>

            {newCleanerBranch && (
              <div className="md:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <span id="assign-rooms-label" className="block text-sm font-medium text-gray-700">
                    Assign Rooms <span className="text-gray-600 font-normal">(optional)</span>
                  </span>
                  {!loadingBranchRooms && branchRooms.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleSelectAllRooms}
                      className="text-[11px] font-semibold text-blue-700 hover:text-blue-800 hover:underline"
                    >
                      {allBranchRoomsSelected ? "Unselect All" : "Select All"}
                    </button>
                  )}
                </div>
                <div
                  role="group"
                  aria-labelledby="assign-rooms-label"
                  className="border border-gray-200 rounded-lg max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 divide-y divide-gray-100 sm:divide-y-0"
                >
                  {loadingBranchRooms && (
                    <div role="status" className="col-span-full flex items-center justify-center gap-2 py-4 text-gray-600 text-xs">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Loading rooms...
                    </div>
                  )}
                  {!loadingBranchRooms && branchRooms.length === 0 && (
                    <div className="col-span-full py-4 text-center text-gray-600 text-xs px-3">
                      No rooms found for{" "}
                      <span className="font-medium text-gray-700">
                        {branches.find((b) => String(b.id) === newCleanerBranch)?.unitName || "this branch"}
                      </span>
                      . Add rooms to this branch first, or double-check the branch has rooms under it.
                    </div>
                  )}
                  {!loadingBranchRooms &&
                    branchRooms.map((room) => (
                      <label
                        key={room.id}
                        className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer border-b border-gray-100 sm:border-b-0 sm:even:border-l sm:border-gray-100"
                      >
                        <input
                          type="checkbox"
                          checked={selectedRoomIds.includes(room.id)}
                          onChange={() => toggleRoomSelection(room.id)}
                          className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500/30"
                        />
                        <span className="font-medium text-gray-800">{room.roomNumber}</span>
                        <span className="text-gray-600 text-xs">
                          {room.hostelType} · {room.totalBeds} beds
                        </span>
                      </label>
                    ))}
                </div>
                {selectedRoomIds.length > 0 && (
                  <p className="text-[11px] text-blue-700 mt-1.5 font-medium" aria-live="polite">
                    {selectedRoomIds.length} room{selectedRoomIds.length > 1 ? "s" : ""} selected
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="pt-6 flex gap-3">
            <button
              type="button"
              onClick={resetAndClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <RefreshCw className="h-4 w-4 animate-spin mr-2" aria-hidden="true" />
              ) : (
                <Check className="h-4 w-4 mr-1.5" aria-hidden="true" />
              )}
              {submitting ? "Saving..." : "Save Cleaner"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
