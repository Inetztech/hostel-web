import api from "@/lib/api";
import { PaymentTransaction } from "@/lib/types";
import { jsPDF } from "jspdf";

export const PAYMENT_MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export const getApiOrigin = (): string => {
  const base = api.defaults.baseURL ?? "";
  try {
    return new URL(base).origin;
  } catch {
    return "";
  }
};

export const fmtCurrency = (n?: number | null) =>
  `₹${Math.round(n ?? 0).toLocaleString()}`;

export const fmtPdfCurrency = (n?: number | null) =>
  `Rs. ${Math.round(n ?? 0).toLocaleString()}`;

export const fmtPaymentDateTime = (v?: string | null) => {
  if (!v) return "—";
  const d = new Date(v);
  return isNaN(d.getTime()) ? "—" : d.toLocaleString();
};

export const formatPaymentPeriod = (p: Pick<PaymentTransaction, "rentId" | "rentMonth" | "rentYear">) =>
  p.rentId == null ? "Previous Pending Amount" : `${PAYMENT_MONTHS[p.rentMonth - 1]} ${p.rentYear}`;

export const downloadReceiptPdf = (p: PaymentTransaction) => {
  const receiptNo = `HMS-${String(p.id).padStart(6, "0")}`;
  const period = formatPaymentPeriod(p);

  const pageWidth = 420;
  const pageHeight = 660;
  const marginX = 24;
  const doc = new jsPDF({ unit: "pt", format: [pageWidth, pageHeight] });

  let y = 0;

  doc.setFillColor(15, 17, 23);
  doc.rect(0, 0, pageWidth, 66, "F");

  doc.setFillColor(30, 41, 59);
  doc.roundedRect(marginX, 16, 34, 34, 8, 8, "F");
  doc.setTextColor(96, 165, 250);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("H", marginX + 17, 38, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text("Hostel HMS", marginX + 44, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(180, 185, 195);
  doc.text("Management System", marginX + 44, 41);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(160, 165, 175);
  doc.text("RECEIPT NO.", pageWidth - marginX, 26, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(receiptNo, pageWidth - marginX, 40, { align: "right" });

  y = 66;

  doc.setFillColor(236, 253, 245);
  doc.rect(0, y, pageWidth, 26, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(4, 120, 87);
  doc.text("Payment Verified & Approved", marginX, y + 17);
  y += 26 + 26;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text("AMOUNT PAID", pageWidth / 2, y, { align: "center" });
  y += 24;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(15, 17, 23);
  doc.text(fmtPdfCurrency(p.amount), pageWidth / 2, y, { align: "center" });
  y += 16;
  doc.setDrawColor(229, 231, 235);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 30;

  const row = (label: string, value: string) => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(label, marginX, y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(value, pageWidth - marginX, y, { align: "right" });
    y += 22;
  };

  row("Tenant Name", p.tenantName ?? "—");
  row("Phone Number", p.tenantPhone ?? "—");
  row("Room / Branch", `${p.roomNumber ?? "—"}${p.branchName ? " · " + p.branchName : ""}`);
  row("Billing Period", period);
  row("Payment Mode", p.paymentMode ?? "—");
  row("Transaction / UTR ID", p.transactionId ?? "—");
  row("Submitted On", fmtPaymentDateTime(p.submittedAt));
  row("Verified By", p.verifiedByName ?? "—");
  row("Verified On", fmtPaymentDateTime(p.verifiedAt));

  y += 8;
  doc.setDrawColor(243, 244, 246);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(156, 163, 175);
  doc.text(
    "This is a system-generated receipt and does not require a signature.",
    pageWidth / 2,
    y,
    { align: "center" }
  );

  doc.save(`Receipt_${receiptNo}.pdf`);
};
