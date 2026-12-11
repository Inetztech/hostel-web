import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Clock, ImageIcon, XCircle } from "lucide-react";
import { getApiOrigin } from "./paymentReceipt";

export const StatusPill = ({ status }: { status: string }) => {
  if (status === "APPROVED") {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 gap-1 rounded-full">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Approved
      </Badge>
    );
  }
  if (status === "REJECTED") {
    return (
      <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 gap-1 rounded-full">
        <XCircle className="h-3 w-3" aria-hidden="true" /> Rejected
      </Badge>
    );
  }
  return (
    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 gap-1 rounded-full">
      <Clock className="h-3 w-3" aria-hidden="true" /> Pending Review
    </Badge>
  );
};

export const ProofThumb = ({ path }: { path?: string }) => {
  if (!path) return <span className="text-xs text-slate-600">—</span>;
  const url = `${getApiOrigin()}${path}`;
  const isPdf = path.toLowerCase().endsWith(".pdf");
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
    >
      {isPdf ? (
        <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <img src={url} alt="" className="h-9 w-9 rounded-lg object-cover border" />
      )}
      View proof
    </a>
  );
};
