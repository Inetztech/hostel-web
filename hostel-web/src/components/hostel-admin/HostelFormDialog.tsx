import type { Dispatch, RefObject, SetStateAction } from "react";
import {
  BedDouble,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Image as ImageIcon,
  Info,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import HostelProfileFields, { HostelAmenitiesFields } from "@/components/HostelProfileFields";
import BusinessModelFields from "@/components/hostel-admin/BusinessModelFields";
import {
  FormStepper,
  HostelPhotosPicker,
  TotalPricePreview,
} from "@/components/hostel-admin/HostelAdminBadges";
import {
  C,
  CombinedForm,
  DURATION_OPTIONS,
  EditCombinedForm,
  EnrichedHostel,
  FormStep,
} from "@/components/hostel-admin/hostelAdminUtils";

interface BaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dialogRef: RefObject<HTMLDivElement>;
  step: FormStep;
  onStepChange: (step: FormStep) => void;
  submitting: boolean;
  onNext: () => void;
  onSubmit: () => void;
}

type HostelFormDialogProps =
  | (BaseProps & {
      mode: "add";
      form: CombinedForm;
      setForm: Dispatch<SetStateAction<CombinedForm>>;
    })
  | (BaseProps & {
      mode: "edit";
      form: EditCombinedForm;
      setForm: Dispatch<SetStateAction<EditCombinedForm>>;
      editHostel: EnrichedHostel | null;
      bmLoading: boolean;
      bmLoaded: boolean;
    });

/** Shared two-step dialog for creating or editing a Hostel and its Admin & Business Model. */
export default function HostelFormDialog(props: HostelFormDialogProps) {
  const { mode, open, onOpenChange, dialogRef, step, onStepChange, submitting, onNext, onSubmit } =
    props;
  const isEdit = mode === "edit";
  const idPrefix = isEdit ? "edit" : "add";

  const updateForm = (updater: (prev: CombinedForm) => CombinedForm) => {
    if (isEdit) {
      props.setForm((prev) => ({ ...updater(prev), adminPassword: prev.adminPassword }));
    } else {
      props.setForm((prev) => updater(prev));
    }
  };

  const { form } = props;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={dialogRef}
        className="max-w-3xl h-modal-rounded rounded-[24px] mobile-form-dialog"
      >
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Hostel" : "Add Hostel"}</DialogTitle>
          <DialogDescription>
            {step === 1
              ? isEdit
                ? "Page 1 of 2 — update hostel details, admin, images and profile"
                : "Page 1 of 2 — hostel details, admin, images and profile"
              : isEdit
                ? "Page 2 of 2 — update facilities & amenities and business model"
                : "Page 2 of 2 — facilities & amenities and business model"}
          </DialogDescription>
        </DialogHeader>

        <FormStepper step={step} onStepClick={onStepChange} />

        {step === 1 && (
          <>
            <div className="h-landscape-grid h-landscape-grid-compact">
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="h-form-card h-form-card-compact">
                  <div className="h-card-header">
                    <BedDouble size={14} className="text-blue-600" aria-hidden="true" />
                    <span>Hostel Details</span>
                  </div>
                  <div className="h-card-inputs">
                    <div className="h-full">
                      <Input
                        placeholder="Hostel Name *"
                        aria-label="Hostel name"
                        value={form.name}
                        onChange={(e) => updateForm((p) => ({ ...p, name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Input
                        placeholder="City *"
                        aria-label="City"
                        value={form.city}
                        onChange={(e) => updateForm((p) => ({ ...p, city: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Input
                        placeholder="Total Beds *"
                        aria-label="Total beds"
                        inputMode="numeric"
                        value={form.totalBeds}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            totalBeds: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                      />
                      {isEdit &&
                        props.editHostel &&
                        Math.max(
                          props.editHostel.capacityBeds || 0,
                          props.editHostel.totalBeds || 0
                        ) > 0 &&
                        (() => {
                          const floor = Math.max(
                            props.editHostel!.capacityBeds || 0,
                            props.editHostel!.totalBeds || 0
                          );
                          const belowFloor =
                            form.totalBeds !== "" && Number(form.totalBeds) < floor;
                          return (
                            <div
                              style={{
                                fontSize: 11,
                                color: belowFloor ? C.danger : C.muted,
                                marginTop: 4,
                                paddingLeft: 4,
                                fontWeight: belowFloor ? 600 : 400,
                              }}
                            >
                              {belowFloor
                                ? `Can't go below ${floor} — ${floor} beds already created`
                                : `Min ${floor} — already created`}
                            </div>
                          );
                        })()}
                    </div>
                    <div className="h-full">
                      <Input
                        placeholder="Address *"
                        aria-label="Address"
                        value={form.address}
                        onChange={(e) => updateForm((p) => ({ ...p, address: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Select
                        value={form.duration}
                        onValueChange={(v) => updateForm((p) => ({ ...p, duration: v }))}
                      >
                        <SelectTrigger className="w-full" aria-label="Plan duration">
                          <SelectValue placeholder="Duration *" />
                        </SelectTrigger>
                        <SelectContent>
                          {DURATION_OPTIONS.map((opt) => (
                            <SelectItem key={opt.months} value={String(opt.months)}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Input
                        placeholder="Price per Bed (₹) *"
                        aria-label="Price per bed in rupees"
                        inputMode="numeric"
                        value={form.bedPrice}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            bedPrice: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                      />
                    </div>
                  </div>
                  <TotalPricePreview
                    totalBeds={form.totalBeds}
                    bedPrice={form.bedPrice}
                    durationMonths={form.duration}
                  />
                </div>

                <div className="h-form-card h-form-card-compact">
                  <div className="h-card-header">
                    <ImageIcon size={14} className="text-blue-600" aria-hidden="true" />
                    <span>{isEdit ? "Add More Images" : "Hostel Images *"}</span>
                  </div>
                  <div className="h-card-inputs">
                    <div className="h-full">
                      {isEdit ? (
                        <>
                          <Input
                            type="file"
                            accept="image/jpeg,image/png,image/jpg,image/webp"
                            multiple
                            aria-label="Upload more hostel photos"
                            className="rounded-full"
                            onChange={(e) => {
                              const files = e.target.files ? Array.from(e.target.files) : [];
                              if (files.length === 0) return;
                              updateForm((p) => ({ ...p, photos: [...p.photos, ...files] }));
                              e.target.value = "";
                            }}
                          />
                          {form.photos.length > 0 && (
                            <div
                              style={{
                                fontSize: 11,
                                color: C.success,
                                marginTop: 6,
                                fontWeight: 600,
                              }}
                            >
                              {form.photos.length} new photo
                              {form.photos.length === 1 ? "" : "s"} ready to upload
                            </div>
                          )}
                        </>
                      ) : (
                        <HostelPhotosPicker
                          photos={form.photos}
                          onChange={(photos) => updateForm((p) => ({ ...p, photos }))}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div className="h-form-card h-form-card-compact">
                  <div className="h-card-header">
                    <User size={14} className="text-blue-600" aria-hidden="true" />
                    <span>Admin Information</span>
                  </div>
                  {isEdit && props.editHostel && !props.editHostel.adminId && (
                    <div className="h-bm-banner" role="note">
                      <Info size={12} aria-hidden="true" /> No admin is assigned to this hostel yet
                      — fill in the name, phone and email to assign one.
                    </div>
                  )}
                  <div className="h-card-inputs">
                    <div className={isEdit ? undefined : "h-full"}>
                      <Input
                        placeholder="Admin Name *"
                        aria-label="Admin name"
                        value={form.adminName}
                        onChange={(e) => updateForm((p) => ({ ...p, adminName: e.target.value }))}
                      />
                    </div>
                    <div className={isEdit ? undefined : "h-full"}>
                      <Input
                        placeholder={isEdit ? "Admin Phone *" : "Admin Phone (10 digits) *"}
                        aria-label="Admin phone, 10 digits"
                        inputMode="numeric"
                        maxLength={10}
                        value={form.adminPhone}
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            adminPhone: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                      />
                    </div>
                    <div className="h-full">
                      <Input
                        type="email"
                        placeholder="Admin Email *"
                        aria-label="Admin email"
                        value={form.adminEmail}
                        onChange={(e) => updateForm((p) => ({ ...p, adminEmail: e.target.value }))}
                      />
                    </div>
                    {isEdit && (
                      <div className="h-full">
                        <Input
                          type="password"
                          placeholder="Reset Password (Optional)"
                          aria-label="Reset admin password (optional)"
                          value={props.form.adminPassword}
                          onChange={(e) =>
                            props.setForm((p) => ({ ...p, adminPassword: e.target.value }))
                          }
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div className="h-form-card h-form-card-compact">
                  <div className="h-card-header">
                    <FileUp size={14} className="text-blue-600" aria-hidden="true" />
                    <span>Document Attachment</span>
                  </div>
                  <div className="h-card-inputs">
                    <div className="h-full">
                      <Input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        aria-label="Attach registration document"
                        className="rounded-full"
                        onChange={(e) =>
                          updateForm((p) => ({
                            ...p,
                            document: e.target.files?.[0] ?? null,
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <HostelProfileFields
              idPrefix={`${idPrefix}-profile`}
              value={form.profile}
              onChange={(profile) => updateForm((p) => ({ ...p, profile }))}
              disabled={submitting}
              requireCategory={!isEdit}
            />
          </>
        )}

        {step === 2 && (
          <>
            <HostelAmenitiesFields
              value={form.profile}
              onChange={(profile) => updateForm((p) => ({ ...p, profile }))}
              disabled={submitting}
            />

            <BusinessModelFields
              idPrefix={`${idPrefix}-bm`}
              value={form.bm}
              onChange={(bm) => updateForm((p) => ({ ...p, bm }))}
              disabled={isEdit ? submitting || props.bmLoading || !props.bmLoaded : submitting}
              status={
                isEdit
                  ? props.bmLoading
                    ? "loading"
                    : !props.bmLoaded
                      ? "error"
                      : undefined
                  : undefined
              }
            />
          </>
        )}

        <DialogFooter className="mt-3">
          {step === 1 ? (
            <>
              <Button variant="outline" className="rounded-full" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button className="rounded-full bg-blue-600 hover:bg-blue-700" onClick={onNext}>
                Next <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={() => onStepChange(1)}
                disabled={submitting}
              >
                <ChevronLeft size={16} aria-hidden="true" /> Back
              </Button>
              <Button
                className="rounded-full bg-blue-600 hover:bg-blue-700"
                onClick={onSubmit}
                disabled={isEdit ? submitting || props.bmLoading : submitting}
              >
                {submitting ? "Saving..." : isEdit ? "Save Changes" : "Create"}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
