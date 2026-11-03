"use client";

import {
  ArrowRight,
  Bot,
  CheckCheck,
  IndianRupee,
  Megaphone,
  Repeat,
  Sparkles,
  Clock,
  Paperclip,
  Users,
  MessageCircle,
  GraduationCap,
} from "lucide-react";
import { useState, useEffect, useRef, type ReactNode } from "react";

const HERO_IMAGE = "/novamsg-hero-principal.jpg";
const EXHIBITION_BANNER = "/novamsg-banner-exhibition.jpg";
const ADMISSIONS_BANNER = "/novamsg-banner-admissions.jpg";
const FONT = "'Plus Jakarta Sans', ui-sans-serif, system-ui, sans-serif";

interface NovaMsgCfacPageProps {
  schoolName?: string;
  schoolLogo?: string;
  onApply?: () => void;
  applicationPending?: boolean;
  applicationActive?: boolean;
  workspaceUrl?: string; // Add this line!
}

/* ---------- WhatsApp Phone Mockup (Live Video Animation) ---------- */
type Msg = {
  from: "school" | "parent";
  body: ReactNode;
  time: string;
  button?: string;
  media?: ReactNode;
};

function LivePhone({ name, logo, msgs }: { name: string; logo?: string; msgs: Msg[] }) {
  const [tick, setTick] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.4 }
    );

    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    
    const timer = setInterval(() => {
      setTick((t) => (t > msgs.length * 2 + 4 ? 0 : t + 1));
    }, 850);
    
    return () => clearInterval(timer);
  }, [msgs.length, isVisible]);

  return (
    <div ref={containerRef} className="mx-auto flex w-full max-w-[300px] flex-col overflow-hidden rounded-[2.2rem] border-[7px] border-slate-900 bg-[#efeae2] shadow-2xl shadow-slate-900/20">
      {/* Header */}
      <div className="z-10 flex items-center gap-2.5 bg-[#075e54] px-4 py-3 text-white shadow-sm">
        {logo ? (
          <img src={logo} alt="Logo" className="h-8 w-8 shrink-0 rounded-full bg-white object-cover" />
        ) : (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/20">
            <GraduationCap className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13px] font-semibold">{name}</div>
          <div className="text-[10px] text-white/70">Official Business Account</div>
        </div>
      </div>

      {/* Chat Body */}
      <div className="flex min-h-[340px] flex-1 flex-col justify-end space-y-2 p-3 pb-4">
        {msgs.map((m, i) => {
          const msgTick = i * 2 + 2;
          const isVisible = tick >= msgTick;
          const isTyping = tick === msgTick - 1;

          if (!isVisible && !isTyping) return null;

          if (isTyping) {
            return (
              <div key={`typing-${i}`} className={m.from === "parent" ? "flex justify-end" : "flex"}>
                <div
                  className={`flex h-8 items-center gap-1 px-3 py-2 text-[12px] shadow-sm ${
                    m.from === "parent"
                      ? "rounded-xl rounded-tr-none bg-[#d9fdd3]"
                      : "rounded-xl rounded-tl-none bg-white"
                  }`}
                >
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400/60" style={{ animationDelay: "0ms" }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400/60" style={{ animationDelay: "150ms" }} />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400/60" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            );
          }

          return (
            <div
              key={i}
              className={`animate-in fade-in slide-in-from-bottom-2 duration-300 ${
                m.from === "parent" ? "flex justify-end" : "flex"
              }`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3 py-2 text-[12px] leading-snug text-slate-800 shadow-sm ${
                  m.from === "parent" ? "rounded-tr-none bg-[#d9fdd3]" : "rounded-tl-none bg-white"
                }`}
              >
                {m.media}
                <div>{m.body}</div>
                <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-slate-400">
                  {m.time} {m.from === "parent" && <CheckCheck className="h-3 w-3 text-sky-500" />}
                </div>
                {m.button && (
                  <div className="-mx-3 -mb-2 mt-1.5 border-t border-slate-100 py-1.5 text-center text-[12px] font-semibold text-[#027eb5]">
                    {m.button}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const Banner = ({ src, alt }: { src: string; alt: string }) => (
  <img
    src={src}
    alt={alt}
    width={1200}
    height={752}
    loading="lazy"
    className="mb-2 block w-full rounded-lg object-cover shadow-sm"
  />
);

/* ---------- Main Component ---------- */
export default function NovaMsgCfacPage({
  schoolName = "Your School",
  schoolLogo,
  onApply,
  applicationPending = false,
  applicationActive = false,
  workspaceUrl = "#", // Add this line!
}: NovaMsgCfacPageProps) {
  
  const features: {
    tag: string;
    icon: typeof Bot;
    title: string;
    points: string[];
    tint: string;
    phone: ReactNode;
  }[] = [
    {
      tag: "Fee Reminders",
      icon: IndianRupee,
      tint: "bg-emerald-50 text-emerald-700",
      title: "Fee reminders that send themselves",
      points: [
        "Set it once — reminders go out automatically before and after the due date",
        "Each parent sees their child's specific name, class, and fee amount",
        "Stops automatically the moment the fee is paid",
      ],
      phone: (
        <LivePhone
          name={schoolName}
          logo={schoolLogo}
          msgs={[
            {
              from: "school",
              time: "9:00 AM",
              button: "Pay Fee Now",
              body: (
                <>
                  Dear Parent, the <b>Monthly fee of ₹500</b> for <b>Riya (PRIMARY III)</b> is due on{" "}
                  <b>10 Nov</b>. Regards, {schoolName}.
                </>
              ),
            },
            {
              from: "school",
              time: "9:00 AM",
              body: <><b>Automatic follow-up</b> scheduled for 8 Nov if unpaid.</>,
            },
            {
              from: "school",
              time: "9:15 AM",
              media: (
                <div className="mb-2 flex items-center gap-2 rounded-lg bg-slate-100 p-2 text-[11px]">
                  <Paperclip className="h-3.5 w-3.5 shrink-0" /> Fee_Receipt_Nov.pdf
                </div>
              ),
              body: <>✅ Payment of ₹500 received securely. Your automated receipt is attached.</>
            },
          ]}
        />
      ),
    },
    {
      tag: "Events & Notices",
      icon: Megaphone,
      tint: "bg-amber-50 text-amber-700",
      title: "Announcements every parent actually reads",
      points: [
        "Holidays, exam routines, PTMs, and urgent school notices",
        "Send your official event poster or banner directly in the message",
        "Attach circulars as PDF, photo, or video document",
        "Broadcast to the entire school or target a single class",
      ],
      phone: (
        <LivePhone
          name={schoolName}
          logo={schoolLogo}
          msgs={[
            {
              from: "school",
              time: "4:30 PM",
              button: "Confirm Attendance",
              media: (
                <Banner src={EXHIBITION_BANNER} alt="Annual Art Exhibition event banner" />
              ),
              body: (
                <>
                  📢 Our <b>Annual Art Exhibition</b> is on <b>Sat, 14 Dec, 10 AM</b> in the school
                  hall. Parents are warmly invited by {schoolName}.
                </>
              ),
            },
            {
              from: "school",
              time: "4:31 PM",
              media: (
                <div className="mb-2 flex items-center gap-2 rounded-lg bg-slate-100 p-2 text-[11px]">
                  <Paperclip className="h-3.5 w-3.5 shrink-0" /> Exam_Routine_Term2.pdf
                </div>
              ),
              body: "Term 2 exam routine attached for your reference.",
            },
          ]}
        />
      ),
    },
    {
      tag: "Marketing",
      icon: Sparkles,
      tint: "bg-rose-50 text-rose-700",
      title: "Promote admissions, workshops and events",
      points: [
        "Send promotional banners with rich message copy and quick action buttons",
        "Announce admission drives, summer workshops, and open house days",
        "Reach new and existing families in one click with verified delivery",
      ],
      phone: (
        <LivePhone
          name={schoolName}
          logo={schoolLogo}
          msgs={[
            {
              from: "school",
              time: "11:00 AM",
              button: "Book a Campus Visit",
              media: (
                <Banner src={ADMISSIONS_BANNER} alt="Admissions Open promotional banner" />
              ),
              body: (
                <>
                  🎨 Admissions are open at <b>{schoolName}</b> for <b>Nursery to Class 9</b>. Limited seats available.
                </>
              ),
            },
            { from: "parent", time: "11:20 AM", body: "Interested! Please share details." },
          ]}
        />
      ),
    },
    {
      tag: "AI Assistant",
      icon: Bot,
      tint: "bg-sky-50 text-sky-700",
      title: "Your own AI assistant, answering 24/7",
      points: [
        "Create a support assistant trained on your school's circulars and handbook",
        "Answers fees, timings, bus routes, and admission questions instantly",
        "Hands over smoothly to front office staff when human intervention is needed",
      ],
      phone: (
        <LivePhone
          name={`${schoolName} Support 🤖`}
          logo={schoolLogo}
          msgs={[
            { from: "parent", time: "10:12 PM", body: "What time does school start tomorrow?" },
            {
              from: "school",
              time: "10:12 PM",
              body: (
                <>
                  Good evening! {schoolName} starts at <b>8:00 AM</b>. The bus reaches Stop 4 at{" "}
                  <b>7:20 AM</b>. 🚌
                </>
              ),
            },
            { from: "parent", time: "10:13 PM", body: "And the last date for admission form?" },
            {
              from: "school",
              time: "10:13 PM",
              button: "Fill Form Now",
              body: <>The last date is <b>30 Nov</b>. You can fill out the digital admission form securely here.</>,
            },
          ]}
        />
      ),
    },
  ];

  const renderCtaButton = (isBottom = false) => {
    const baseStyle = `inline-flex w-full items-center justify-center gap-2 rounded-xl text-sm font-bold shadow-xl transition sm:w-auto ${isBottom ? "bg-white text-emerald-700 hover:bg-slate-50" : "bg-emerald-600 text-white shadow-emerald-600/25 hover:-translate-y-0.5 hover:bg-emerald-700 px-6 py-3.5"}`;
    
    if (applicationActive) {
      return (
        <a 
          href={workspaceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${baseStyle} ${isBottom ? "px-7 py-3.5 hover:-translate-y-0.5" : ""} bg-slate-900 text-white shadow-slate-900/25 hover:-translate-y-0.5 hover:bg-black px-6 py-3.5`}
        >
          Open NovaMsg Workspace <ArrowRight className="h-4 w-4" />
        </a>
      );
    }
    if (applicationPending) {
      return (
        <button disabled className={`${baseStyle} ${isBottom ? "px-7 py-3.5" : ""} bg-slate-200 text-slate-600 shadow-none cursor-default hover:translate-y-0 hover:bg-slate-200`}>
          <Clock className="h-4 w-4" /> Application Pending
        </button>
      );
    }
    return (
      <button onClick={onApply} className={`${baseStyle} ${isBottom ? "px-7 py-3.5 hover:-translate-y-0.5" : ""}`}>
        Request Activation <ArrowRight className="h-4 w-4" />
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-5 text-slate-900 antialiased md:gap-8" style={{ fontFamily: FONT }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');`}</style>

      {/* ============ HERO SECTION ============ */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="relative grid items-center gap-6 p-5 sm:p-6 xl:grid-cols-[1.1fr_0.9fr] xl:gap-8 xl:p-8">
          <div className="min-w-0">
            
            <div className="mb-3 flex items-center gap-3">
              <img 
                src="/novamsg-icon.png" 
                alt="NovaMsg Logo" 
                className="h-10 w-10 shrink-0 object-contain drop-shadow-sm"
              />
              <div className="flex flex-col justify-center">
                <img 
                  src="/novamsg-text.png" 
                  alt="NovaMsg Text" 
                  className="h-5 w-[110px] object-contain object-left"
                />
                <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Official WhatsApp Solution by <span className="text-emerald-600">CFAC</span>
                </span>
              </div>
            </div>

            {/* FIX: Fine-tuned PC line height to [1.15] to remove the excess gap without overlapping */}
            <h1 className="mt-2 text-[2rem] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-5xl sm:leading-[1.15] xl:text-[3.1rem]">
              Connect with every parent and student <span className="text-emerald-600">on WhatsApp.</span>
            </h1>
            
            <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-slate-600 sm:text-[15px]">
              The Contemporary Foundation for Art and Craft (CFAC) gives its associated schools NovaMsg CFAC — an official communication gateway to automate fee collections, broadcast digital circulars, and provide 24/7 AI-powered support directly to parents' phones.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
              {renderCtaButton(false)}
              <a
                href="#novamsg-features"
                className="rounded-xl px-4 py-3 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                See what you can send
              </a>
            </div>
            <div className="mt-7 grid max-w-lg grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                [IndianRupee, "Fee reminders"],
                [Megaphone, "Notices"],
                [Sparkles, "Marketing"],
                [Bot, "AI assistant"],
              ].map(([I, label]) => {
                const Icon = I as typeof Bot;
                return (
                  <div
                    key={label as string}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:block sm:p-2.5 sm:text-center"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-emerald-600 sm:mx-auto" />
                    <div className="text-xs font-semibold text-slate-700 sm:mt-1 sm:text-[11px]">
                      {label as string}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative min-w-0">
            <img
              src={HERO_IMAGE}
              alt="School principal sending a WhatsApp update"
              className="h-64 w-full rounded-3xl object-cover shadow-xl sm:h-[380px]"
            />
            {/* FIX: Slimmer, low-profile glassmorphism widgets with tighter padding and text scaling */}
            <div className="absolute bottom-2 left-2 flex items-center gap-2.5 rounded-xl border border-white/60 bg-white/75 p-1.5 pr-3 shadow-2xl shadow-slate-900/10 backdrop-blur-md sm:bottom-5 sm:left-4 sm:gap-3 sm:rounded-2xl sm:p-2 sm:pr-4">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-emerald-400 to-emerald-500 text-white shadow-md shadow-emerald-500/20 sm:h-8 sm:w-8 sm:rounded-xl">
                <Repeat className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <div>
                <div className="text-[11px] font-bold leading-none text-slate-800 sm:text-[13px]">Fee reminders automated</div>
                <div className="hidden text-[10px] font-medium text-slate-500 sm:block sm:mt-1 sm:text-[11px]">Runs on schedule, no manual work</div>
              </div>
            </div>
            
            <div className="absolute right-2 top-2 flex items-center gap-2.5 rounded-xl border border-white/60 bg-white/75 p-1.5 pr-3 shadow-2xl shadow-slate-900/10 backdrop-blur-md sm:right-4 sm:top-5 sm:gap-3 sm:rounded-2xl sm:p-2 sm:pr-4">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-sky-400 to-sky-500 text-white shadow-md shadow-sky-500/20 sm:h-8 sm:w-8 sm:rounded-xl">
                <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <div>
                <div className="text-[11px] font-bold leading-none text-slate-800 sm:text-[13px]">AI replies 24/7</div>
                <div className="hidden text-[10px] font-medium text-slate-500 sm:block sm:mt-1 sm:text-[11px]">Even after school hours</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ ROOMY FEATURE ROWS ============ */}
      <section
        id="novamsg-features"
        className="rounded-3xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-8 xl:p-12"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-600">
            What your school can send
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
            See exactly what parents will receive
          </h2>
        </div>

        <div className="mt-8 space-y-5 sm:space-y-6">
          {features.map(({ tag, icon: Icon, title, points, tint, phone }, i) => (
            <div
              key={tag}
              className="grid items-center gap-8 rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200/70 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10"
            >
              <div className={`min-w-0 ${i % 2 ? "lg:order-2" : ""}`}>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${tint}`}
                >
                  <Icon className="h-3.5 w-3.5" /> {tag}
                </span>
                <h3 className="mt-3 text-xl font-extrabold leading-snug tracking-[-0.01em] sm:text-2xl">
                  {title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {points.map((p) => (
                    <li key={p} className="flex gap-2.5 text-sm leading-relaxed text-slate-600">
                      <CheckCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0">{phone}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ BOTTOM CALL TO ACTION ============ */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-teal-600 px-5 py-8 text-white shadow-lg shadow-emerald-700/20 sm:px-8 sm:py-10 xl:px-12">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col items-start justify-between gap-6 xl:flex-row xl:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Users className="h-3.5 w-3.5" /> Exclusive for CFAC Associated Schools
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">
              Empower {schoolName} with NovaMsg CFAC
            </h2>
            <p className="mt-2 text-[15px] text-white/85">
              Request activation and the CFAC team will set up NovaMsg for your school and help you send your first message.
            </p>
          </div>
          <div className="w-full shrink-0 xl:w-auto">
            {renderCtaButton(true)}
          </div>
        </div>
      </section>
    </div>
  );
}