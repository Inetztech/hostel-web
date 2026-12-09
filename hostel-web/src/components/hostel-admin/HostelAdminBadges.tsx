import { useEffect, useMemo } from "react";
import { Check, ShieldCheck, ShieldOff, Wallet, X as XIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  C,
  EnrichedHostel,
  FORM_STEPS,
  formatINR,
  FormStep,
  MIN_HOSTEL_PHOTOS,
} from "@/components/hostel-admin/hostelAdminUtils";

export function PriceBadge({ bedPrice }: { bedPrice: number }) {
  if (!bedPrice) {
    return (
      <span
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: C.subtle,
          background: "#f1f5f9",
          padding: "4px 10px",
          borderRadius: 6,
          whiteSpace: "nowrap",
          display: "inline-block",
        }}
      >
        No Price Set
      </span>
    );
  }
  return (
    <span
      style={{
        fontSize: 12,
        fontWeight: 600,
        color: C.success,
        background: "#f0fdf4",
        padding: "4px 10px",
        borderRadius: 6,
        whiteSpace: "nowrap",
        display: "inline-block",
      }}
    >
      {formatINR(bedPrice)}/bed
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const isAct = status === "Active";
  const isSus = status === "Suspended";
  const color = isAct ? C.success : isSus ? C.danger : C.warning;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div
        aria-hidden="true"
        style={{ width: 6, height: 6, borderRadius: "50%", background: color }}
      />
      <span style={{ fontSize: 13, fontWeight: 600, color }}>{status}</span>
    </div>
  );
}

export function AdminBadge({ hostel }: { hostel: EnrichedHostel }) {
  if (!hostel.adminId) {
    return (
      <span style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>
        No admin assigned
      </span>
    );
  }
  return (
    <div>
      <div
        style={{
          fontWeight: 600,
          fontSize: 13,
          color: "#0f172a",
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        {hostel.adminName || hostel.adminEmail}
        {hostel.adminActive ? (
          <ShieldCheck size={13} color={C.success} aria-label="Admin active" role="img" />
        ) : (
          <ShieldOff size={13} color={C.danger} aria-label="Admin inactive" role="img" />
        )}
      </div>
      <div style={{ fontSize: 12, color: C.muted }}>{hostel.adminEmail}</div>
    </div>
  );
}

export function TotalPricePreview({
  totalBeds,
  bedPrice,
  durationMonths,
}: {
  totalBeds: string;
  bedPrice: string;
  durationMonths: string;
}) {
  const beds = Number(totalBeds) || 0;
  const price = Number(bedPrice) || 0;
  const months = Number(durationMonths) || 1;
  if (!beds || !price) return null;
  const total = beds * price * months;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        background: "#f0fdf4",
        border: "1px solid #bbf7d0",
        borderRadius: 10,
        padding: "8px 12px",
        marginTop: 4,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontSize: 12,
          color: C.success,
          fontWeight: 600,
        }}
      >
        <Wallet size={14} aria-hidden="true" />
        {beds} beds × {formatINR(price)}/bed × {months} mo
      </div>
      <div style={{ fontSize: 14, fontWeight: 700, color: C.success }}>
        {formatINR(total)}
      </div>
    </div>
  );
}

export function HostelPhotosPicker({
  photos,
  onChange,
}: {
  photos: File[];
  onChange: (files: File[]) => void;
}) {
  const previews = useMemo(() => photos.map((f) => URL.createObjectURL(f)), [photos]);
  useEffect(() => {
    return () => {
      previews.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [previews]);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onChange([...photos, ...Array.from(fileList)]);
  };

  const removeAt = (idx: number) => {
    onChange(photos.filter((_, i) => i !== idx));
  };

  const belowMin = photos.length < MIN_HOSTEL_PHOTOS;

  return (
    <div>
      <Input
        type="file"
        accept="image/jpeg,image/png,image/jpg,image/webp"
        multiple
        aria-label="Upload hostel photos"
        className="rounded-full"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <div
        style={{
          fontSize: 11,
          marginTop: 4,
          fontWeight: 600,
          color: belowMin ? C.danger : C.success,
        }}
      >
        {photos.length} / {MIN_HOSTEL_PHOTOS} minimum photos selected
        {belowMin ? ` — add ${MIN_HOSTEL_PHOTOS - photos.length} more` : ""}
      </div>

      {previews.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(40px, 1fr))",
            gap: 4,
            marginTop: 6,
            maxWidth: 340,
          }}
        >
          {previews.map((url, idx) => (
            <div
              key={url}
              style={{
                position: "relative",
                aspectRatio: "1",
                borderRadius: 6,
                overflow: "hidden",
                border: "1px solid #e2e8f0",
                background: "#f1f5f9",
              }}
            >
              <img
                src={url}
                alt={`Selected photo ${idx + 1}`}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
              <button
                type="button"
                onClick={() => removeAt(idx)}
                title="Remove photo"
                aria-label={`Remove photo ${idx + 1}`}
                style={{
                  position: "absolute",
                  top: 1,
                  right: 1,
                  width: 13,
                  height: 13,
                  borderRadius: "50%",
                  background: "rgba(15,23,42,0.75)",
                  border: "none",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                <XIcon size={8} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function FormStepper({
  step,
  onStepClick,
}: {
  step: FormStep;
  onStepClick?: (s: FormStep) => void;
}) {
  return (
    <ol className="h-steps" aria-label="Form progress">
      {FORM_STEPS.map((s, i) => {
        const done = step > s.id;
        const current = step === s.id;
        const clickable = !!onStepClick && s.id < step;
        return (
          <li key={s.id} className="h-step-item" aria-current={current ? "step" : undefined}>
            <button
              type="button"
              className={`h-step ${current ? "current" : ""} ${done ? "done" : ""}`}
              disabled={!clickable}
              onClick={() => clickable && onStepClick?.(s.id)}
            >
              <span className="h-step-dot" aria-hidden="true">
                {done ? <Check size={12} /> : s.id}
              </span>
              <span className="h-step-text">
                <span className="h-step-label">
                  Page {s.id} · {s.label}
                </span>
                <span className="h-step-hint">{s.hint}</span>
              </span>
            </button>
            {i < FORM_STEPS.length - 1 && <span className="h-step-line" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
