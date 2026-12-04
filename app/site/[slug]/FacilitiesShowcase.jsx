import React from 'react';
import {
    CalendarCheck2, Receipt, Award, IdCard, Trophy, Languages, ExternalLink,
    CheckCircle2, BookOpenCheck, Bell
} from 'lucide-react';
import { SITE_LINKS } from './courseHelpers';

/* ---------- Small illustrative headers for each facility card ---------- */

function LessonPlanVisual() {
    const rows = [
        { day: 'Mon', topic: 'Line & contour study', done: true },
        { day: 'Wed', topic: 'Colour wash basics', done: true },
        { day: 'Fri', topic: 'Still-life composition', done: false }
    ];
    return (
        <div className="space-y-1.5">
            {rows.map((r) => (
                <div key={r.day} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                    <span className="w-8 text-[10px] font-bold uppercase text-slate-500">{r.day}</span>
                    <span className="flex-1 truncate text-[11px] font-semibold text-slate-800">{r.topic}</span>
                    {r.done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                        <span className="h-3.5 w-3.5 rounded-full border-2 border-slate-300" aria-hidden="true" />
                    )}
                </div>
            ))}
        </div>
    );
}

function ReceiptVisual() {
    return (
        <div className="mx-auto w-44 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Digital Receipt</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Paid</span>
            </div>
            <div className="mt-2 space-y-1.5" aria-hidden="true">
                <div className="h-1.5 w-full rounded bg-slate-200" />
                <div className="h-1.5 w-3/4 rounded bg-slate-200" />
                <div className="h-1.5 w-1/2 rounded bg-slate-200" />
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-semibold text-slate-600">
                <Receipt className="h-3 w-3" aria-hidden="true" /> UPI &bull; Card &bull; Net banking
            </div>
        </div>
    );
}

function HallOfFameVisual() {
    const thumbs = ['/course-images/art-fine-painting.jpg', '/course-images/art-foundation.jpg', '/course-images/art-design-craft.jpg'];
    return (
        <div className="flex items-end justify-center gap-2">
            {thumbs.map((src, i) => (
                <div
                    key={src}
                    className={`overflow-hidden rounded-md border-4 border-white bg-white shadow-sm ${i === 1 ? 'h-24 w-20' : 'h-20 w-16'}`}
                >
                    <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                </div>
            ))}
        </div>
    );
}

function AdmitCardVisual() {
    return (
        <div className="mx-auto flex w-52 items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <span className="flex h-12 w-10 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400">
                <IdCard className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-[10px] font-bold uppercase tracking-wider text-slate-500">Admit Card</p>
                <div className="mt-1.5 space-y-1" aria-hidden="true">
                    <div className="h-1.5 w-full rounded bg-slate-200" />
                    <div className="h-1.5 w-2/3 rounded bg-slate-200" />
                </div>
                <p className="mt-1.5 text-[10px] font-bold text-emerald-700">Ready to download</p>
            </div>
        </div>
    );
}

function NoticeVisual({ event }) {
    return (
        <div className="mx-auto w-56 space-y-1.5">
            <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm">
                <span className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-slate-800">{event ? event.title : 'National Art Olympiad'}</p>
                    <p className="truncate text-[10px] text-slate-500">{event && event.venue ? event.venue : 'Registrations open'}</p>
                </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                <Bell className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                <span className="truncate text-[10px] font-semibold text-slate-600">Notice board &bull; Holidays &bull; Exhibitions</span>
            </div>
        </div>
    );
}

function LanguagesVisual() {
    const langs = ['EN', 'বাংলা', 'हिन्दी', 'অসমীয়া', 'தமிழ்', 'తెలుగు', 'मराठी', 'ગુજરાતી', '+4'];
    return (
        <div className="flex flex-wrap justify-center gap-1.5">
            {langs.map((l) => (
                <span key={l} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700">
                    {l}
                </span>
            ))}
        </div>
    );
}

function formatEventDate(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/* ---------- My CFAC app mockup (bright, layered) ---------- */

function AppMockup({ schoolName }) {
    return (
        <div className="relative mx-auto w-full max-w-[320px]">
            <div className="rounded-[2.2rem] border border-slate-200 bg-white p-2.5 shadow-[0_30px_60px_-30px_rgba(1,88,137,0.35)]">
                <div className="overflow-hidden rounded-[1.7rem] bg-[#F7F9FC]">
                    <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
                        <img src={SITE_LINKS.cfacCrest} alt="" className="h-7 w-7 object-contain" />
                        <span className="text-sm font-bold text-slate-900">My CFAC</span>
                        <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-slate-100">
                            <Bell className="h-3 w-3 text-slate-600" aria-hidden="true" />
                        </span>
                    </div>

                    <div className="space-y-2.5 p-3.5">
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#015889] text-sm font-bold text-white">A</span>
                            <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-900">Student Profile</p>
                                <p className="truncate text-[10px] text-slate-500">{schoolName}</p>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                <CalendarCheck2 className="h-3 w-3" aria-hidden="true" /> This Week&apos;s Lesson Plan
                            </p>
                            <LessonPlanVisual />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">Hall of Fame</p>
                                <div className="flex gap-1">
                                    <img src="/course-images/art-fine-painting.jpg" alt="" className="h-12 w-1/2 rounded object-cover" />
                                    <img src="/course-images/art-foundation.jpg" alt="" className="h-12 w-1/2 rounded object-cover" />
                                </div>
                            </div>
                            <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                                <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">Admit Card</p>
                                <div className="flex h-12 items-center justify-center rounded bg-emerald-50 text-[10px] font-bold text-emerald-700">
                                    <BookOpenCheck className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Ready
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="absolute -left-28 top-28 hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-800 shadow-md xl:flex">
                <Receipt className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Receipt &bull; Paid
            </div>
            <div className="absolute -right-28 bottom-24 hidden items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-bold text-slate-800 shadow-md xl:flex">
                <Languages className="h-3.5 w-3.5 site-cfac-text" aria-hidden="true" /> 12+ Languages
            </div>
        </div>
    );
}

/* ---------- Section ---------- */

export default function FacilitiesShowcase({ school, event }) {
    const facilities = [
        {
            title: 'Weekly Lesson Plans & Guided Syllabus',
            copy: 'Follow weekly class topics, practice milestones and structured course progress cleanly from home.',
            visual: <LessonPlanVisual />,
            icon: CalendarCheck2
        },
        {
            title: 'Online School Fee Payment & Instant Receipts',
            copy: 'One-tap UPI and card payments for parents inside My CFAC, with instant downloadable verified receipts.',
            visual: <ReceiptVisual />,
            icon: Receipt
        },
        {
            title: 'Hall of Fame Student Art Gallery',
            copy: "A curated showcase of outstanding student artworks across this school's website and the national CFAC Hall of Fame.",
            visual: <HallOfFameVisual />,
            icon: Award
        },
        {
            title: 'Digital Student ID, Admit Cards & Live Results',
            copy: 'Instant downloadable ID cards, exam admit cards, marksheets and annual CFAC diplomas.',
            visual: <AdmitCardVisual />,
            icon: IdCard
        },
        {
            title: 'National Art Olympiad, Events & Notices',
            copy: event
                ? `Upcoming: ${event.title}${formatEventDate(event.start_date) ? ` \u2022 ${formatEventDate(event.start_date)}` : ''}. Seamless access to competitions, exhibitions and holidays.`
                : 'Seamless access to national competitions, exhibitions, holidays and real-time notice board alerts.',
            visual: <NoticeVisual event={event} />,
            icon: Trophy
        },
        {
            title: '12+ Indian Languages & Push Updates',
            copy: 'Available in Bengali, Hindi, English, Assamese, Tamil, Telugu, Marathi and more so every parent stays informed.',
            visual: <LanguagesVisual />,
            icon: Languages
        }
    ];

    return (
        <section id="facilities" className="site-mist border-y site-hairline px-4 py-12 sm:px-6 sm:py-16 md:py-24">
            <div className="mx-auto max-w-7xl">
                <div className="site-matte relative overflow-hidden rounded-3xl p-5 sm:rounded-[2rem] sm:p-10 lg:p-12">
                    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
                        <div className="lg:col-span-7">
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                                <img src={SITE_LINKS.cfacLockup} alt="Contemporary Foundation for Art and Craft" className="h-12 w-auto object-contain sm:h-14" />
                                <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
                                    Powered by CFAC Digital Ecosystem
                                </span>
                            </div>

                            <h2 className="mt-6 text-balance font-site-display text-3xl font-bold leading-[1.15] text-slate-900 sm:text-4xl">
                                Modern Facilities Every Student Enjoys at {school.name}
                            </h2>
                            <p className="mt-4 max-w-xl text-pretty text-base leading-relaxed text-slate-600">
                                Enrolled students receive verified access to the <strong className="font-semibold text-slate-800">My CFAC Student &amp; Parent Companion App</strong> on
                                Android and Web &mdash; uniting structured traditional training with effortless parent transparency.
                            </p>

                            <div className="mt-7 flex flex-wrap items-center gap-3">
                                <a
                                    href={SITE_LINKS.playStore}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="Get My CFAC on Google Play"
                                    className="inline-block rounded-lg transition-transform hover:-translate-y-0.5"
                                >
                                    <img src={SITE_LINKS.playBadge} alt="Get it on Google Play" width={180} height={54} className="h-[54px] w-[180px]" />
                                </a>
                                <a
                                    href={SITE_LINKS.portal}
                                    className="site-primary-outline inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-3 text-center text-sm font-bold sm:min-h-[54px] sm:w-auto sm:rounded-full sm:px-6"
                                >
                                    Launch Web Student Portal <ExternalLink className="h-4 w-4" aria-hidden="true" />
                                </a>
                            </div>
                        </div>

                        <div className="lg:col-span-5">
                            <AppMockup schoolName={school.name} />
                        </div>
                    </div>
                </div>

                <ul className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {facilities.map((f) => {
                        const Icon = f.icon;
                        return (
                            <li key={f.title} className="site-card flex flex-col overflow-hidden rounded-2xl">
                                <div className="flex h-36 items-center justify-center bg-[#FAF8F5] px-5 py-4" aria-hidden="true">
                                    <div className="w-full">{f.visual}</div>
                                </div>
                                <div className="flex flex-1 flex-col p-5">
                                    <span className="site-primary-soft site-primary-text mb-3 flex h-9 w-9 items-center justify-center rounded-lg">
                                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                                    </span>
                                    <h3 className="font-site-display text-lg font-bold leading-snug text-slate-900">{f.title}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.copy}</p>
                                </div>
                            </li>
                        );
                    })}
                </ul>

                <div className="mt-8 flex justify-center">
                    <p className="inline-flex max-w-2xl items-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-center text-xs font-semibold leading-snug text-slate-600 shadow-sm">
                        <img src={SITE_LINKS.cfacCrest} alt="" className="h-7 w-7 shrink-0 object-contain" />
                        <span>Student Portal, Syllabus &amp; Digital Services Powered by Contemporary Foundation for Art and Craft (CFAC)</span>
                    </p>
                </div>
            </div>
        </section>
    );
}
