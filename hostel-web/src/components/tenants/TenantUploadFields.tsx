import { useEffect, useRef, useState } from "react";
import { Camera, FileText, User as UserIcon } from "lucide-react";
import { toast } from "sonner";
import { getApiOrigin, MAX_FILE_SIZE } from "@/components/tenants/tenantHelpers";

export function IdProofUploadField({
  idProofDoc,
  existing,
  onChange,
}: {
  idProofDoc: File | null;
  existing?: string | null;
  onChange: (f: File | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">
        ID Proof Document (PDF or Image, max 10 MB)
      </label>
      <input
        ref={ref}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        aria-label="ID proof document"
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          if (!file) {
            onChange(null);
            return;
          }
          if (!["image/jpeg", "image/jpg", "image/png", "application/pdf"].includes(file.type)) {
            toast.error("Only JPG, JPEG, PNG images and PDF files are allowed");
            e.target.value = "";
            onChange(null);
            return;
          }
          if (file.size > MAX_FILE_SIZE) {
            toast.error("File too large. Maximum allowed size is 10 MB.");
            e.target.value = "";
            onChange(null);
            return;
          }
          onChange(file);
        }}
        className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      />
      {idProofDoc && (
        <p className="text-xs text-green-700 flex items-center gap-1">
          <FileText className="h-3 w-3 shrink-0" />
          {idProofDoc.name}
          <span className="text-muted-foreground">({(idProofDoc.size / 1024).toFixed(1)} KB)</span>
        </p>
      )}
      {!idProofDoc && existing && (
        <a
          href={`${getApiOrigin()}${existing}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-blue-700 underline flex items-center gap-1"
        >
          <FileText className="h-3 w-3 shrink-0" /> View current document
        </a>
      )}
    </div>
  );
}

export function TenantPhotoUploadField({
  tenantPhoto,
  existing,
  onChange,
}: {
  tenantPhoto: File | null;
  existing?: string | null;
  onChange: (f: File | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantPhoto) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(tenantPhoto);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [tenantPhoto]);

  const displaySrc = previewUrl ?? (existing ? `${getApiOrigin()}${existing}` : null);

  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">
        Tenant Photo (JPG or PNG, max 10 MB)
      </label>
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 shrink-0 rounded-full overflow-hidden border bg-muted flex items-center justify-center">
          {displaySrc ? (
            <img src={displaySrc} alt="Tenant" className="h-full w-full object-cover" />
          ) : (
            <UserIcon className="h-6 w-6 text-muted-foreground shrink-0" />
          )}
        </div>
        <div className="flex-1 space-y-1">
          <input
            ref={ref}
            type="file"
            accept=".jpg,.jpeg,.png"
            aria-label="Tenant photo"
            onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              if (!file) {
                onChange(null);
                return;
              }
              if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type)) {
                toast.error("Tenant photo must be a JPG, JPEG or PNG image");
                e.target.value = "";
                onChange(null);
                return;
              }
              if (file.size > MAX_FILE_SIZE) {
                toast.error("File too large. Maximum allowed size is 10 MB.");
                e.target.value = "";
                onChange(null);
                return;
              }
              onChange(file);
            }}
            className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 py-1 text-sm shadow-sm file:border-0 file:bg-transparent file:text-sm file:font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          />
          {tenantPhoto && (
            <p className="text-xs text-green-700 flex items-center gap-1">
              <Camera className="h-3 w-3 shrink-0" />
              {tenantPhoto.name}
              <span className="text-muted-foreground">
                ({(tenantPhoto.size / 1024).toFixed(1)} KB)
              </span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
