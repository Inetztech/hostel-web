import { FileText, MapPinned } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { categoryLabel, HOSTEL_AMENITIES } from "@/components/HostelProfileFields";
import { StatusBadge } from "@/components/hostel-admin/HostelAdminBadges";
import {
  EnrichedHostel,
  formatINR,
  resolveDocumentUrl,
} from "@/components/hostel-admin/hostelAdminUtils";

interface ViewHostelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hostel: EnrichedHostel | null;
}

/** Read-only summary modal showing hostel capacity, billing projection, admin, amenities, and document link. */
export default function ViewHostelDialog({
  open,
  onOpenChange,
  hostel,
}: ViewHostelDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md h-modal-rounded rounded-[24px]">
        <DialogHeader>
          <DialogTitle>{hostel?.name}</DialogTitle>
          <DialogDescription>
            {hostel?.address}, {hostel?.city}
          </DialogDescription>
        </DialogHeader>

        {hostel && (
          <div style={{ display: "flex", flexDirection: "column", gap: 4, margin: "12px 0" }}>
            <div className="h-view-row">
              <span className="h-view-label">Status</span>
              <StatusBadge status={hostel.status} />
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Price Per Bed</span>
              <span className="h-view-value price">{formatINR(hostel.bedPrice)}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Plan Duration</span>
              <span className="h-view-value">{hostel.durationMonths} Months</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Bed Capacity / Occupied</span>
              <span className="h-view-value">
                {hostel.occupiedBeds} / {hostel.capacityBeds}
              </span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Branches</span>
              <span className="h-view-value">{hostel.branchCount}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Active Tenants</span>
              <span className="h-view-value">{hostel.activeTenantCount}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Total Projection</span>
              <span className="h-view-value">{formatINR(hostel.totalPrice)}</span>
            </div>
            <div className="h-view-row">
              <span className="h-view-label">Assigned Admin</span>
              <span className="h-view-value">
                {hostel.adminName || "None"} ({hostel.adminEmail || "N/A"})
              </span>
            </div>
            {hostel.hostelCategory && (
              <div className="h-view-row">
                <span className="h-view-label">Hostel Type</span>
                <span className="h-view-value">{categoryLabel(hostel.hostelCategory)}</span>
              </div>
            )}
            {hostel.mapUrl && /^https?:\/\//i.test(hostel.mapUrl) && (
              <div className="h-view-row">
                <span className="h-view-label">Location</span>
                <a
                  href={hostel.mapUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-view-doc-link"
                >
                  <MapPinned size={14} aria-hidden="true" /> View on Google Maps
                </a>
              </div>
            )}
            {hostel.description && (
              <div
                className="h-view-row"
                style={{ flexDirection: "column", alignItems: "flex-start", gap: 4 }}
              >
                <span className="h-view-label">Description</span>
                <span className="h-view-value" style={{ whiteSpace: "pre-line" }}>
                  {hostel.description}
                </span>
              </div>
            )}
            {(hostel.amenities?.length ?? 0) > 0 && (
              <div
                className="h-view-row"
                style={{ flexDirection: "column", alignItems: "flex-start", gap: 6 }}
              >
                <span className="h-view-label">Amenities</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {HOSTEL_AMENITIES.filter((a) => hostel.amenities!.includes(a.key)).map(
                    ({ key, label, icon: Icon }) => (
                      <span
                        key={key}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: "#1d4ed8",
                          background: "#eff6ff",
                          padding: "3px 10px",
                          borderRadius: 999,
                        }}
                      >
                        <Icon size={12} aria-hidden="true" /> {label}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}
            {hostel.documentUrl && (
              <div className="h-view-row">
                <span className="h-view-label">Registration Document</span>
                <a
                  href={resolveDocumentUrl(hostel.documentUrl) || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="h-view-doc-link"
                >
                  <FileText size={14} aria-hidden="true" /> View File
                </a>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" className="rounded-full">
              Close
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
