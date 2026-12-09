import { useEffect, useState } from "react";
import { Clock, Phone } from "lucide-react";
import api from "@/lib/api";

/**
 * Plans / upgrade page.
 * The plan request form has been removed for now. The page only says the
 * feature is coming soon and shows the Super Admin's phone number so the
 * customer can get in touch.
 */
export default function PlansPage() {
  const [contact, setContact] = useState<{ name?: string | null; phone?: string | null } | null>(null);

  useEffect(() => {
    api
      .get("/customer/upgrade-requests/contact")
      .then((res) => setContact(res.data?.data ?? null))
      .catch(() => setContact(null));
  }, []);

  return (
    <div className="flex min-h-[calc(100vh-12rem)] w-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50">
          <Clock className="h-7 w-7 text-amber-600" aria-hidden="true" />
        </div>
        <span className="mt-4 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-amber-800">
          Coming soon
        </span>
        <h2 className="mt-3 text-lg font-semibold text-slate-900">Plan upgrades are on the way</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          We are building a simpler way to upgrade your plan and set up your hostel.
          This feature will be available here very soon.
        </p>

        {contact?.phone && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <p className="text-sm text-slate-600">For plans and pricing, please contact</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
              {contact.name && <span className="font-semibold text-slate-900">{contact.name}</span>}
              <a
                href={`tel:${contact.phone}`}
                className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Phone className="h-4 w-4" aria-hidden="true" /> {contact.phone}
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}