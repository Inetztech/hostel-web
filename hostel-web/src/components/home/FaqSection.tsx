import { useState } from "react";
import { ArrowRight, ChevronDown, Clock, HelpCircle, MessageCircle, Phone } from "lucide-react";

interface FaqSectionProps {
  onOpenContact: () => void;
}

const FAQS = [
  {
    q: "Are there any brokerage or middleman fees on ZayoStays?",
    a: "No. ZayoStays charges 0% brokerage to tenants and working professionals. You browse verified hostels, book guided tours, or pre-register directly with the residence.",
  },
  {
    q: "Which Chennai areas and stay categories do you cover?",
    a: "We currently partner with verified Ladies, Gents, and Co-Living residences across 5+ Chennai neighborhoods including Guindy, OMR, Velachery, Adyar, and Anna Nagar.",
  },
  {
    q: "How quickly can I schedule a hostel visit or reserve a bed?",
    a: "Click Book Visit on any residence card to pick a date and time slot in seconds, or message our support team directly on WhatsApp (+91 98848 25258) for immediate guidance.",
  },
  {
    q: "How can hostel owners list rooms and use the management software?",
    a: "Visit our For Hostel Owners page or open the Portal Login to get started. Our onboarding team sets up branches, room categories, automated rent/EB billing, and digital tenant check-ins.",
  },
  {
    q: "How can I contact the ZayoStays support team today?",
    a: "Our support team is available daily from 9:00 AM – 9:00 PM IST via call or WhatsApp at +91 98848 25258, or through our Contact page for room tours and onboarding help.",
  },
];

/** Split FAQ accordion and direct call/WhatsApp contact card for the Home page. */
export default function FaqSection({ onOpenContact }: FaqSectionProps) {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-8 bg-white border-t border-slate-200/70 text-[#111827]">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#00AEEF] mb-2">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Common Questions</span>
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-tight text-[#111827] leading-[1.12]">
              Frequently asked
              <br />
              questions
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mt-3 max-w-sm">
              Explore answers to common questions from ZayoStays tenants and partner hostel owners, or contact us directly.
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#F2FBFF] via-[#FFFBEB]/85 to-[#FFF4F4]/70 rounded-2xl border border-[#CAF1FF] p-5 sm:p-6 shadow-2xs space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-[#FDE68A] text-[#B45309] text-[10px] font-extrabold uppercase tracking-wider">
                <Clock className="w-3 h-3 text-[#D97706]" />
                <span>Daily · 9:00 AM – 9:00 PM IST</span>
              </span>
            </div>

            <div className="space-y-2.5">
              <a
                href="tel:+919884825258"
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white hover:bg-[#DEF4FC]/60 border border-[#DEF4FC] shadow-2xs transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#0095CE]">
                      Call Desk
                    </div>
                    <div className="text-sm font-extrabold text-[#111827]">+91 98848 25258</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#00AEEF]" />
              </a>

              <a
                href="https://wa.me/919884825258"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-white hover:bg-[#FEF3C7]/60 border border-[#FDE68A] shadow-2xs transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
                      WhatsApp Desk
                    </div>
                    <div className="text-sm font-extrabold text-[#111827]">
                      Chat on +91 98848 25258
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#D97706]" />
              </a>
            </div>

            <button
              type="button"
              onClick={onOpenContact}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer"
            >
              <span>Open Full Contact &amp; Enquiry Page</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-3">
          {FAQS.map((faq, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={faq.q}
                className={`rounded-xl border transition-all flex-1 flex flex-col justify-center ${
                  isOpen
                    ? "bg-white border-[#93C5FD] shadow-[0_8px_24px_rgba(0,174,239,0.07)]"
                    : "bg-white border-slate-200/80 hover:border-[#BAE6FD]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-sm sm:text-[15px] font-semibold text-[#111827]">
                    {faq.q}
                  </span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#0095CE]" : "text-slate-500"
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 sm:px-6 pb-4 text-xs sm:text-[13px] text-[#64748B] leading-relaxed">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
