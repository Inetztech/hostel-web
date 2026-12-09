import { AlertTriangle, Phone } from "lucide-react";
import type { FraudCheckResponse } from "@/lib/types";

const buildFraudWhatsAppMsg = (
  r: FraudCheckResponse["records"][number],
  tenantName: string,
  tenantPhone: string
) =>
  encodeURIComponent(
    `🚨 *Fraud / Defaulter Alert — Hostel HMS*\n\n` +
      `We are checking in a tenant who has a defaulter history at *${r.branchName}*.\n\n` +
      `*Tenant Details:*\n• Name  : ${tenantName || "—"}\n• Phone : ${tenantPhone || "—"}\n\n` +
      `*Previous Stay at ${r.branchName}:*\n` +
      `• Status         : ${r.status}\n• Matched on     : ${r.matchedOn}\n` +
      `• Pending amount : ₹${r.pendingAmount.toFixed(2)}\n` +
      `• Stay period    : ${r.checkInDate} → ${r.checkOutDate ?? "not checked out"}\n` +
      (r.reason ? `• Reason         : ${r.reason}\n` : "") +
      `\nPlease confirm the details and advise. Thank you.`
  );

/** Defaulter / fraud check warning card with branch call and WhatsApp links. */
export default function FraudCard({
  fraud,
  tenantName = "",
  tenantPhone = "",
}: {
  fraud: FraudCheckResponse;
  tenantName?: string;
  tenantPhone?: string;
}) {
  if (!fraud.fraud || fraud.records.length === 0) return null;
  return (
    <div className="rounded-lg border border-red-300 bg-red-50 p-3 space-y-2">
      <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
        <AlertTriangle className="h-4 w-4 shrink-0" /> Fraud Alert — Defaulter history found
      </div>
      {fraud.records.map((r, i) => (
        <div key={i} className="text-xs text-red-800 border-t border-red-200 pt-2 space-y-0.5">
          <p>
            <span className="font-medium">Hostel:</span> {r.branchName}
          </p>
          {r.branchContact && (
            <p className="flex items-center gap-1 flex-wrap">
              <span className="font-medium">Branch Contact:</span>
              <span className="flex items-center gap-2">
                <a
                  href={`tel:${r.branchContact}`}
                  className="inline-flex items-center gap-0.5 text-blue-700 underline hover:text-blue-900"
                >
                  <Phone className="h-3 w-3 shrink-0" />
                  {r.branchContact}
                </a>
                <a
                  href={`https://wa.me/91${r.branchContact.replace(/\D/g, "")}?text=${buildFraudWhatsAppMsg(r, tenantName, tenantPhone)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 rounded bg-green-100 px-1.5 py-0.5 text-green-800 hover:bg-green-200 font-medium"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3 w-3 fill-current shrink-0"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                  WhatsApp
                </a>
              </span>
            </p>
          )}
          <p>
            <span className="font-medium">Status:</span> {r.status}
          </p>
          <p>
            <span className="font-medium">Matched on:</span> {r.matchedOn}
          </p>
          <p>
            <span className="font-medium">Pending amount:</span> ₹{r.pendingAmount.toFixed(2)}
          </p>
          <p>
            <span className="font-medium">Stay:</span> {r.checkInDate} →{" "}
            {r.checkOutDate ?? "not checked out"}
          </p>
          {r.reason && (
            <p>
              <span className="font-medium">Reason:</span> {r.reason}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
