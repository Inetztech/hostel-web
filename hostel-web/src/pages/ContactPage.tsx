import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import PublicFooter from "@/components/PublicFooter";
import {
  fetchPublicHostels,
  HOSTEL_TYPE_LABELS,
  PublicHostel,
} from "@/lib/publicHostels";

const ENQUIRY_QUESTIONS_BY_TOPIC: Record<string, string[]> = {
  "Room Booking & Guided Visit": [
    "What is the monthly rent & room sharing availability?",
    "Can I schedule a guided hostel visit today or this week?",
    "Are meals, high-speed Wi-Fi, and EB charges included?",
    "Do you have vacant beds for immediate move-in?",
    "Other room booking question",
  ],
  "Hostel Owner Partnership": [
    "How can I list my hostel & rooms on ZayoStays?",
    "Can I book a live demo of ZayoStays Management Software?",
    "How do automated monthly rent & EB billing modules work?",
    "What is the partner onboarding timeline & pricing?",
    "Other hostel owner enquiry",
  ],
  "Tenant Verification Inquiry": [
    "How do hostels verify a tenant by phone or ID proof?",
    "How can my hostel join the Verification Network?",
    "I need help reviewing or updating a clearance record",
    "Other verification network question",
  ],
  "Existing Tenant Support": [
    "Need help with monthly rent invoice or EB calculation",
    "Requesting a room change or branch transfer",
    "Report a room maintenance or Wi-Fi support issue",
    "Other existing tenant support question",
  ],
};

const INQUIRY_TOPICS = Object.keys(ENQUIRY_QUESTIONS_BY_TOPIC);

const CONTACT_CHANNELS = [
  {
    icon: Phone,
    label: "Call Help Desk",
    value: "+91 98848 25258",
    note: "Speak directly with our residence coordinator for tours, availability, and check-ins.",
    href: "tel:+919884825258",
    cta: "Call Now",
    external: false,
    cardBorder: "hover:border-[#00AEEF]/60",
    iconClass: "bg-[#DEF4FC] text-[#00AEEF]",
    labelClass: "text-[#00AEEF]",
    ctaClass: "text-[#0095CE] hover:text-[#00AEEF]",
  },
  {
    icon: MessageCircle,
    label: "WhatsApp Quick Desk",
    value: "+91 98848 25258",
    note: "Send room enquiries, share visit timings, or request pricing on WhatsApp.",
    href: "https://wa.me/919884825258",
    cta: "Chat on WhatsApp",
    external: true,
    cardBorder: "hover:border-[#F59E0B]/60",
    iconClass: "bg-[#FEF3C7] text-[#D97706]",
    labelClass: "text-[#B45309]",
    ctaClass: "text-[#D97706] hover:text-[#B45309]",
  },
  {
    icon: Clock,
    label: "Support Hours",
    value: "Daily · 9:00 AM – 9:00 PM IST",
    note: "Guided property visits run all week; digital pre-registration is open 24/7.",
    href: "#contact-form",
    cta: "Send Message",
    external: false,
    cardBorder: "hover:border-[#F26B6B]/60",
    iconClass: "bg-[#FFE8E8] text-[#E05252]",
    labelClass: "text-[#D13B3B]",
    ctaClass: "text-[#E05252] hover:text-[#D13B3B]",
  },
];

const SUPPORT_HIGHLIGHTS = [
  {
    icon: CheckCircle2,
    title: "Guided Visit Scheduling",
    detail:
      "Confirm a slot at any listed ZayoStays hostel to inspect rooms, dining spaces, and neighborhood access before reserving.",
  },
  {
    icon: Building2,
    title: "Hostel Owner Onboarding",
    detail:
      "List your Ladies, Gents, or Co-Living residence on ZayoStays or request a live operations & billing walkthrough.",
  },
  {
    icon: ShieldCheck,
    title: "Resident & Verification Help",
    detail:
      "Need support with digital pre-registration, pending clearance records, or verification checks? Reach our desk directly.",
  },
];

export default function ContactPage() {
  const navigate = useNavigate();

  const [hostels, setHostels] = useState<PublicHostel[]>([]);
  const [loadingHostels, setLoadingHostels] = useState(true);

  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [selectedQuestion, setSelectedQuestion] = useState(
    ENQUIRY_QUESTIONS_BY_TOPIC[INQUIRY_TOPICS[0]][0]
  );
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [preferredArea, setPreferredArea] = useState("");
  const [message, setMessage] = useState("");
  const [submittedSummary, setSubmittedSummary] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchPublicHostels();
        if (!cancelled) setHostels(list);
      } catch (err) {
        console.error("[ContactPage] fetchPublicHostels failed:", err);
      } finally {
        if (!cancelled) setLoadingHostels(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const distinctAreas = useMemo(() => {
    const set = new Set<string>();
    hostels.forEach((h) => {
      const area = (h.city || h.location || "").trim();
      if (area) set.add(area);
    });
    return Array.from(set);
  }, [hostels]);

  const handleTopicSelect = (nextTopic: string) => {
    setTopic(nextTopic);
    const topicQuestions = ENQUIRY_QUESTIONS_BY_TOPIC[nextTopic] ?? [];
    setSelectedQuestion(topicQuestions[0] ?? "");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const summaryText = [
      `Hi ZayoStays Support,`,
      `Topic: ${topic}`,
      selectedQuestion ? `Question: ${selectedQuestion}` : null,
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      preferredArea ? `Area / Residence: ${preferredArea}` : null,
      `Message: ${message.trim()}`,
    ]
      .filter(Boolean)
      .join("\n");

    setSubmittedSummary(summaryText);
    toast.success("Enquiry recorded! Our support team will reach out shortly.");
    setName("");
    setPhone("");
    setEmail("");
    setPreferredArea("");
    setMessage("");
  };

  return (
    <div className="min-h-screen bg-white font-['Plus_Jakarta_Sans',sans-serif] text-[#343434] flex flex-col selection:bg-[#00AEEF] selection:text-white">
      <Navbar />

      {/* ── Hero Banner ── */}
      <section className="relative bg-gradient-to-b from-[#EAF8FF] via-[#F5FBFF] to-white pt-10 sm:pt-14 pb-12 px-4 sm:px-8 border-b border-[#DEF4FC] overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-[380px] h-[380px] rounded-full bg-[#CAF1FF]/55 blur-3xl"
        />

        <div className="max-w-7xl mx-auto relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div className="max-w-3xl space-y-7 sm:space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#CAF1FF] text-[11px] font-bold tracking-wide text-[#343434] uppercase shadow-2xs">
              <Headphones className="w-3.5 h-3.5 text-[#00AEEF]" />
              <span>ZayoStays Support &amp; Help Desk</span>
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-[48px] font-extrabold tracking-[-0.01em] text-[#343434] leading-[1.38]">
              Connect With{" "}
              <span className="block mt-4 sm:mt-5 text-[#00AEEF]">ZayoStays Residences</span>
            </h1>

            <p className="text-sm sm:text-base text-[#575454] font-medium leading-[1.9] max-w-2xl">
              Have a question about available rooms, scheduling a guided visit, listing your hostel, or checking a resident profile? Reach our team directly by phone, WhatsApp, or the quick enquiry form below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="https://wa.me/919884825258"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp +91 98848 25258</span>
            </a>
            <a
              href="tel:+919884825258"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-[#DEF4FC] text-[#343434] hover:text-[#0095CE] border border-[#CAF1FF] text-xs sm:text-sm font-bold shadow-2xs transition-colors"
            >
              <Phone className="w-4 h-4 text-[#00AEEF]" />
              <span>Call Desk</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── Direct Contact Channel Cards ── */}
      <section className="py-12 px-4 sm:px-8 bg-[#F7F7F7] border-b border-[#F1F1F1]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {CONTACT_CHANNELS.map((channel) => {
            const Icon = channel.icon;
            return (
              <div
                key={channel.label}
                className={`bg-white rounded-2xl border border-[#F1F1F1] p-6 shadow-xs flex flex-col justify-between space-y-5 transition-all ${channel.cardBorder}`}
              >
                <div className="space-y-3">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${channel.iconClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className={`text-[11px] font-bold uppercase tracking-wider ${channel.labelClass}`}>
                    {channel.label}
                  </div>
                  <div className="text-lg font-extrabold text-[#343434]">
                    {channel.value}
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#575454] leading-relaxed">
                    {channel.note}
                  </p>
                </div>

                <a
                  href={channel.href}
                  target={channel.external ? "_blank" : undefined}
                  rel={channel.external ? "noopener noreferrer" : undefined}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold ${channel.ctaClass}`}
                >
                  <span>{channel.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Enquiry Form + Live Residence Directory Info ── */}
      <section id="contact-form" className="scroll-mt-24 py-16 px-4 sm:px-8 bg-white">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Form */}
          <div className="lg:col-span-7 bg-[#F7F7F7] rounded-3xl border border-[#F1F1F1] p-6 sm:p-8 shadow-xs space-y-6">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#00AEEF]">
                Write to Us
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#343434] mt-1">
                Send an Enquiry or Callback Request
              </h2>
              <p className="text-xs sm:text-sm text-[#575454] mt-1.5">
                Pick a topic and share your contact details—our team responds promptly during support hours.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="enquiry-topic-select"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5"
                  >
                    Enquiry Topic
                  </label>
                  <div className="relative">
                    <select
                      id="enquiry-topic-select"
                      value={topic}
                      onChange={(e) => handleTopicSelect(e.target.value)}
                      className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-[#343434] outline-none focus:border-[#00AEEF] cursor-pointer"
                    >
                      {INQUIRY_TOPICS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#00AEEF] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="enquiry-question-select"
                    className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5"
                  >
                    Enquiry Question
                  </label>
                  <div className="relative">
                    <select
                      id="enquiry-question-select"
                      value={selectedQuestion}
                      onChange={(e) => setSelectedQuestion(e.target.value)}
                      className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-[#343434] outline-none focus:border-[#00AEEF] cursor-pointer"
                    >
                      {(ENQUIRY_QUESTIONS_BY_TOPIC[topic] ?? []).map((question) => (
                        <option key={question} value={question}>
                          {question}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[#00AEEF] pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98848 25258"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                    Preferred Area or Residence
                  </label>
                  <input
                    type="text"
                    list="zayostays-areas"
                    value={preferredArea}
                    onChange={(e) => setPreferredArea(e.target.value)}
                    placeholder={distinctAreas[0] ? `e.g. ${distinctAreas[0]}` : "e.g. Chennai"}
                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-[#343434] outline-none focus:border-[#00AEEF]"
                  />
                  <datalist id="zayostays-areas">
                    {distinctAreas.map((area) => (
                      <option key={area} value={area} />
                    ))}
                    {hostels.map((h) => (
                      <option key={h.id} value={h.name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#575454] mb-1.5">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your move-in timeline, room sharing preference, or partner inquiry..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-4 py-3 text-sm text-[#343434] outline-none focus:border-[#00AEEF] resize-y"
                />
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Submit Enquiry</span>
              </button>
            </form>

            {submittedSummary && (
              <div className="rounded-2xl bg-[#F2FBFF] border border-[#CAF1FF] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#00AEEF] shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-extrabold text-[#343434]">
                      Enquiry Ready!
                    </h3>
                    <p className="text-xs text-[#575454] mt-0.5">
                      Want an instant response right now? Forward this enquiry directly to our WhatsApp support desk.
                    </p>
                  </div>
                </div>
                <a
                  href={`https://wa.me/919884825258?text=${encodeURIComponent(submittedSummary)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#00AEEF] hover:bg-[#0095CE] text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Send on WhatsApp</span>
                </a>
              </div>
            )}
          </div>

          {/* Right Live Residence Locations & Help Topics */}
          <div className="lg:col-span-5 space-y-6">
            {/* Active Hostel Locations Card */}
            <div className="bg-[#F2FBFF] rounded-3xl border border-[#CAF1FF] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00AEEF]">
                    Live Directory
                  </span>
                  <h3 className="text-lg font-extrabold text-[#343434]">
                    Active ZayoStays Locations
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/find-hostels")}
                  className="text-xs font-bold text-[#0095CE] hover:text-[#00AEEF] cursor-pointer"
                >
                  View All
                </button>
              </div>

              {loadingHostels ? (
                <div className="py-8 text-center text-xs font-semibold text-[#575454]">
                  Loading residences...
                </div>
              ) : hostels.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#DEF4FC] p-4 text-xs text-[#575454]">
                  Call or WhatsApp <strong className="text-[#343434]">+91 98848 25258</strong> for the latest hostel availability near you.
                </div>
              ) : (
                <div className="space-y-3">
                  {hostels.slice(0, 4).map((hostel) => (
                    <div
                      key={hostel.id}
                      className="bg-white rounded-2xl border border-[#DEF4FC] p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#00AEEF]">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {hostel.location || hostel.city || "Chennai"}
                            {hostel.type ? ` · ${HOSTEL_TYPE_LABELS[hostel.type] || hostel.type}` : ""}
                          </span>
                        </div>
                        <div className="text-sm font-extrabold text-[#343434] truncate mt-0.5">
                          {hostel.name}
                        </div>
                        {hostel.address && (
                          <div className="text-[11px] text-[#575454] truncate mt-0.5">
                            {hostel.address}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => navigate(`/property/${hostel.id}`)}
                        className="shrink-0 px-3 py-1.5 rounded-xl bg-[#DEF4FC] hover:bg-[#00AEEF] text-[#0095CE] hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Support Topics */}
            <div className="space-y-3">
              {SUPPORT_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-[#F7F7F7] rounded-2xl border border-[#F1F1F1] p-4 flex items-start gap-3.5"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#DEF4FC] text-[#00AEEF] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold text-[#343434]">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[#575454] mt-0.5 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}