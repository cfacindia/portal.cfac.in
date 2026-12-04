"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
    Menu, X, Phone, MessageCircle, ChevronRight, ChevronLeft, Award, ZoomIn,
    LogIn, GraduationCap, Smartphone, ArrowRight
} from 'lucide-react';
import AdmissionModal from './AdmissionModal';
import { SITE_LINKS } from './courseHelpers';

/* ------------------------------------------------------------------ */
/*  Admission context: any "Admission Open" CTA opens the modal        */
/* ------------------------------------------------------------------ */

const AdmissionContext = createContext(null);

export function useAdmission() {
    return useContext(AdmissionContext);
}

export function AdmissionProvider({ school, courses, logoSrc, children }) {
    const [open, setOpen] = useState(false);
    const [course, setCourse] = useState('');

    const openAdmission = useCallback((rawCourse) => {
        setCourse(typeof rawCourse === 'string' ? rawCourse : '');
        setOpen(true);
    }, []);
    const close = useCallback(() => setOpen(false), []);
    const value = useMemo(() => ({ open: openAdmission }), [openAdmission]);

    return (
        <AdmissionContext.Provider value={value}>
            {children}
            <AdmissionModal
                open={open}
                onClose={close}
                initialCourse={course}
                school={school}
                courses={courses}
                logoSrc={logoSrc}
            />
        </AdmissionContext.Provider>
    );
}

export function AdmissionButton({ course, className = '', children, fallbackHref = '#admissions', onBeforeOpen }) {
    const ctx = useAdmission();
    if (!ctx) {
        return <a href={fallbackHref} className={className}>{children}</a>;
    }
    return (
        <button
            type="button"
            onClick={() => { if (onBeforeOpen) onBeforeOpen(); ctx.open(course); }}
            className={className}
        >
            {children}
        </button>
    );
}

export function LiveDot({ className = '' }) {
    return <span aria-hidden="true" className={`site-live-dot inline-block h-2 w-2 rounded-full bg-green-600 ${className}`} />;
}

/* ------------------------------------------------------------------ */
/*  Reveal + hover wrappers                                            */
/* ------------------------------------------------------------------ */

export function Reveal({ children, className = '', delay = 0 }) {
    const reduce = useReducedMotion();
    if (reduce) return <div className={className}>{children}</div>;
    return (
        <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.6, delay, ease: [0.16, 1, 0.3, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function AnimatedCard({ children, className = '' }) {
    const reduce = useReducedMotion();
    return (
        <motion.div
            whileHover={reduce ? undefined : { y: -4 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

/* ------------------------------------------------------------------ */
/*  Mobile navigation drawer (below 1024px)                            */
/* ------------------------------------------------------------------ */

export function MobileNavController({
    schoolName, logoSrc, homeHref, navLinks, phone, whatsappHref, showStudentLogin, showFacilities
}) {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);

    useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [open]);

    return (
        <>
            <button
                type="button"
                aria-label={open ? 'Close menu' : 'Open menu'}
                aria-expanded={open}
                aria-controls="site-mobile-drawer"
                onClick={() => setOpen((v) => !v)}
                className="flex h-11 min-h-[44px] w-11 min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 lg:hidden"
            >
                {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        id="site-mobile-drawer"
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                        className="absolute inset-x-0 top-full z-50 max-h-[calc(100svh-4rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pb-28 pt-4 shadow-[0_24px_40px_-24px_rgba(15,23,42,0.3)] lg:hidden"
                    >
                        <div className="mb-3 flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#FAF8F5] p-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1">
                                {logoSrc ? (
                                    <img src={logoSrc} alt="" className="h-full w-full object-contain" />
                                ) : (
                                    <span className="site-primary-bg flex h-full w-full items-center justify-center rounded-lg font-site-display font-bold">
                                        {(schoolName || 'S').charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </span>
                            <span className="h-7 w-px bg-slate-300" aria-hidden="true" />
                            <img src={SITE_LINKS.cfacCrest} alt="" className="h-9 w-9 shrink-0 object-contain" />
                            <p className="min-w-0 text-[11px] font-bold leading-snug text-slate-600">
                                <span className="block truncate text-slate-900">{schoolName}</span>
                                <span className="site-cfac-text">CFAC Associated Institution</span>
                            </p>
                        </div>

                        <nav aria-label="Mobile">
                            <ul>
                                {navLinks.map((item) => (
                                    <li key={item.href}>
                                        <a
                                            href={item.href}
                                            onClick={close}
                                            className="flex h-12 items-center justify-between border-b border-slate-100 px-2 text-[15px] font-semibold text-slate-800 active:bg-slate-50"
                                        >
                                            {item.label}
                                            <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>

                        {showFacilities && (
                            <a
                                href={SITE_LINKS.playStore}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200 bg-[#F3F7FC] p-3"
                            >
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white site-cfac-text border border-slate-200">
                                    <Smartphone className="h-5 w-5" aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-bold text-slate-900">My CFAC Student App</span>
                                    <span className="block text-xs text-slate-600">Lesson plans, results &amp; receipts on Google Play</span>
                                </span>
                                <ArrowRight className="h-4 w-4 text-slate-500" aria-hidden="true" />
                            </a>
                        )}

                        <div className="mt-4 space-y-3">
                            <AdmissionButton
                                fallbackHref={`${homeHref}#admissions`}
                                onBeforeOpen={close}
                                className="site-primary-bg flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-bold shadow-sm"
                            >
                                <LiveDot className="bg-green-300" /> Admission Open &mdash; Apply Now
                            </AdmissionButton>

                            <div className="grid grid-cols-2 gap-3">
                                {phone && (
                                    <a
                                        href={`tel:${phone}`}
                                        className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white text-sm font-bold text-slate-800"
                                    >
                                        <Phone className="h-4 w-4" aria-hidden="true" /> Call
                                    </a>
                                )}
                                {whatsappHref && (
                                    <a
                                        href={whatsappHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 text-sm font-bold text-emerald-800"
                                    >
                                        <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
                                    </a>
                                )}
                            </div>

                            {showStudentLogin && (
                                <a
                                    href={SITE_LINKS.portal}
                                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-slate-300 bg-white text-sm font-bold text-slate-800"
                                >
                                    <LogIn className="h-4 w-4" aria-hidden="true" /> Student Login
                                </a>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

/* ------------------------------------------------------------------ */
/*  Sticky mobile bottom dock (below 768px)                            */
/* ------------------------------------------------------------------ */

export function MobileBottomDock({ phone, whatsappHref, showStudentLogin, homeHref }) {
    const contactHref = whatsappHref || (phone ? `tel:${phone}` : '');
    const ContactIcon = whatsappHref ? MessageCircle : Phone;
    const contactLabel = whatsappHref ? 'WhatsApp' : 'Call';

    return (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur md:hidden">
            <div className="flex items-stretch gap-2">
                {contactHref && (
                    <a
                        href={contactHref}
                        target={whatsappHref ? '_blank' : undefined}
                        rel={whatsappHref ? 'noreferrer' : undefined}
                        className="flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-slate-700 active:bg-slate-50"
                    >
                        <ContactIcon className="h-4 w-4" aria-hidden="true" />
                        {contactLabel}
                    </a>
                )}
                {showStudentLogin && (
                    <a
                        href={SITE_LINKS.portal}
                        className="flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold text-slate-700 active:bg-slate-50"
                    >
                        <LogIn className="h-4 w-4" aria-hidden="true" />
                        Student Login
                    </a>
                )}
                <AdmissionButton
                    fallbackHref={`${homeHref}#admissions`}
                    className="site-primary-bg flex min-h-[48px] flex-[1.5] items-center justify-center gap-1.5 rounded-xl px-2 text-center text-xs font-bold leading-tight shadow-sm sm:text-sm"
                >
                    <LiveDot className="shrink-0 bg-green-300" /> <span>Admission Open</span>
                </AdmissionButton>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Exhibition gallery + lightbox                                      */
/* ------------------------------------------------------------------ */

function StudentAttribution({ item, size = 'sm' }) {
    if (!item.student_name && !item.class_grade) return null;
    return (
        <div className="mt-2 flex flex-wrap items-center gap-2">
            {item.student_name && (
                <span className="flex min-w-0 items-center gap-1.5">
                    <span
                        className={`site-primary-tint site-primary-text flex shrink-0 items-center justify-center rounded-full font-bold ${size === 'lg' ? 'h-7 w-7 text-xs' : 'h-5 w-5 text-[10px]'}`}
                        aria-hidden="true"
                    >
                        {item.student_name.trim().charAt(0).toUpperCase()}
                    </span>
                    <span className={`truncate font-semibold text-slate-700 ${size === 'lg' ? 'text-sm' : 'text-xs'}`}>By {item.student_name}</span>
                </span>
            )}
            {item.class_grade && (
                <span className={`rounded-full border border-slate-200 bg-[#FAF8F5] px-2 py-0.5 font-bold text-slate-600 ${size === 'lg' ? 'text-xs' : 'text-[10px]'}`}>
                    {item.class_grade}
                </span>
            )}
        </div>
    );
}

function ExhibitionLightbox({ items, index, onClose, onNavigate }) {
    const item = index !== null ? items[index] : null;
    const closeRef = useRef(null);

    useEffect(() => {
        if (index === null) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const t = setTimeout(() => closeRef.current && closeRef.current.focus(), 30);
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight') onNavigate(1);
            if (e.key === 'ArrowLeft') onNavigate(-1);
        };
        document.addEventListener('keydown', onKey);
        return () => {
            clearTimeout(t);
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = prevOverflow;
        };
    }, [index, onClose, onNavigate]);

    return (
        <AnimatePresence>
            {item && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    role="dialog"
                    aria-modal="true"
                    aria-label={item.title}
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-white/80 p-3 backdrop-blur-xl sm:p-6"
                >
                    <motion.div
                        initial={{ scale: 0.96, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.96, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="site-matte relative flex max-h-[94svh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl p-3 sm:p-4"
                    >
                        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-[#FAF8F5]">
                            <img
                                src={item.image_url}
                                alt={item.title}
                                className="max-h-[62svh] w-auto max-w-full object-contain"
                            />
                            {items.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate(-1)}
                                        aria-label="Previous artwork"
                                        className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-white"
                                    >
                                        <ChevronLeft className="h-5 w-5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate(1)}
                                        aria-label="Next artwork"
                                        className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-800 shadow-sm hover:bg-white"
                                    >
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="flex items-start justify-between gap-4 px-2 pb-1 pt-4">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="site-primary-soft site-primary-text rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                                        {item.category}
                                    </span>
                                    <span className="text-[11px] font-semibold text-slate-500">{index + 1} / {items.length}</span>
                                </div>
                                <h3 className="mt-2 font-site-display text-xl font-bold text-slate-900 sm:text-2xl">{item.title}</h3>
                                <StudentAttribution item={item} size="lg" />
                            </div>
                            <button
                                ref={closeRef}
                                type="button"
                                onClick={onClose}
                                aria-label="Close preview"
                                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function ExhibitionGallery({ items }) {
    const hasHof = items.some((i) => i.kind === 'hof');
    const hasCampus = items.some((i) => i.kind === 'campus');
    const showFilters = hasHof && hasCampus;

    const [filter, setFilter] = useState('all');
    const [visible, setVisible] = useState(8);
    const [selected, setSelected] = useState(null);

    const filtered = useMemo(
        () => (filter === 'all' ? items : items.filter((i) => i.kind === filter)),
        [items, filter]
    );
    const shown = filtered.slice(0, visible);

    const navigate = useCallback(
        (dir) => setSelected((cur) => (cur === null ? cur : (cur + dir + filtered.length) % filtered.length)),
        [filtered.length]
    );
    const close = useCallback(() => setSelected(null), []);

    const filters = [
        { id: 'all', label: 'All Showcase' },
        { id: 'hof', label: 'Hall of Fame' },
        { id: 'campus', label: 'Campus Gallery' }
    ];

    return (
        <div>
            {showFilters && (
                <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label="Filter showcase">
                    {filters.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            aria-pressed={filter === f.id}
                            onClick={() => { setFilter(f.id); setVisible(8); }}
                            className={`min-h-[44px] rounded-full border px-5 text-sm font-semibold transition-colors ${
                                filter === f.id ? 'site-primary-bg border-transparent shadow-sm' : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            )}

            <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {shown.map((item, idx) => (
                    <li key={item.id}>
                        <button
                            type="button"
                            onClick={() => setSelected(idx)}
                            className="site-card group block w-full rounded-2xl bg-white p-3 text-left"
                        >
                            <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-[#FAF8F5]">
                                <img
                                    src={item.image_url}
                                    alt={item.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                                />
                                {item.kind === 'hof' && (
                                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-800 shadow-sm">
                                        <Award className="h-3 w-3 site-primary-text" aria-hidden="true" /> Hall of Fame
                                    </span>
                                )}
                                <span className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-800 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                                    <ZoomIn className="h-4 w-4" aria-hidden="true" />
                                </span>
                            </span>
                            <span className="mt-3 block px-1 pb-1">
                                <span className="block truncate font-site-display text-base font-bold text-slate-900">{item.title}</span>
                                <span className="mt-0.5 block truncate text-[11px] font-bold uppercase tracking-wider text-slate-500">{item.category}</span>
                                <StudentAttribution item={item} />
                            </span>
                        </button>
                    </li>
                ))}
            </ul>

            {filtered.length > visible && (
                <div className="mt-8 flex justify-center">
                    <button
                        type="button"
                        onClick={() => setVisible((v) => v + 8)}
                        className="site-primary-outline min-h-[48px] rounded-full px-7 text-sm font-bold"
                    >
                        Show more artworks ({filtered.length - visible})
                    </button>
                </div>
            )}

            <ExhibitionLightbox items={filtered} index={selected} onClose={close} onNavigate={navigate} />
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Achievements (light milestone cards)                               */
/* ------------------------------------------------------------------ */

export function AchievementShowcase({ items }) {
    const [selected, setSelected] = useState(null);
    const lightboxItems = useMemo(
        () => items.filter((a) => a.image_url).map((a, i) => ({
            id: a.id || `a-${i}`,
            image_url: a.image_url,
            title: a.title || 'Achievement',
            category: a.year ? String(a.year) : 'Achievement'
        })),
        [items]
    );
    const openFor = (ach) => {
        const idx = lightboxItems.findIndex((l) => l.image_url === ach.image_url);
        if (idx >= 0) setSelected(idx);
    };
    const navigate = useCallback(
        (dir) => setSelected((cur) => (cur === null ? cur : (cur + dir + lightboxItems.length) % lightboxItems.length)),
        [lightboxItems.length]
    );
    const close = useCallback(() => setSelected(null), []);

    return (
        <>
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {items.map((ach, idx) => (
                    <li key={ach.id || idx} className="site-card flex flex-col overflow-hidden rounded-2xl">
                        {ach.image_url && (
                            <button
                                type="button"
                                onClick={() => openFor(ach)}
                                aria-label={`View image for ${ach.title}`}
                                className="relative aspect-[16/10] w-full overflow-hidden bg-[#FAF8F5]"
                            >
                                <img src={ach.image_url} alt={ach.title || 'Achievement'} loading="lazy" className="h-full w-full object-cover" />
                            </button>
                        )}
                        <div className="flex flex-1 flex-col p-5">
                            <div className="mb-3 flex items-center justify-between gap-3">
                                <span className="site-primary-soft site-primary-text flex h-10 w-10 items-center justify-center rounded-xl">
                                    <Award className="h-5 w-5" aria-hidden="true" />
                                </span>
                                {ach.year && (
                                    <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                                        {ach.year}
                                    </span>
                                )}
                            </div>
                            <h3 className="font-site-display text-lg font-bold leading-snug text-slate-900">{ach.title}</h3>
                            {ach.description && <p className="mt-2 text-sm leading-relaxed text-slate-600">{ach.description}</p>}
                        </div>
                    </li>
                ))}
            </ul>
            <ExhibitionLightbox items={lightboxItems} index={selected} onClose={close} onNavigate={navigate} />
        </>
    );
}

export function GraduationMark({ className = '' }) {
    return <GraduationCap className={className} aria-hidden="true" />;
}
