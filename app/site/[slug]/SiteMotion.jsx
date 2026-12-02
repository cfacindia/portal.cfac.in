"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
    Menu, X, Phone, MessageCircle, ArrowUpRight,
    Palette, Music, Award, ZoomIn, Clock, ChevronLeft, ChevronRight, Sparkles
} from 'lucide-react';

const EASE_CURVE = [0.16, 1, 0.3, 1];

export function ScrollReveal({ children, className = '', delay = 0, y = 16 }) {
    const prefersReduced = useReducedMotion();
    if (prefersReduced) {
        return <div className={className}>{children}</div>;
    }
    return (
        <motion.div
            initial={{ opacity: 0, y }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55, delay, ease: EASE_CURVE }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function ResilientImage({ src, fallbackSrc, alt, className = '', fallbackTitle = '' }) {
    const propKey = `${src || ''}|${fallbackSrc || ''}`;
    const [errState, setErrState] = useState({ key: propKey, stage: 0 });
    const stage = errState.key === propKey ? errState.stage : 0;

    const candidates = [src, fallbackSrc].filter(Boolean);
    const currentSrc = candidates[stage] || '';

    if (!currentSrc) {
        return (
            <div className="w-full h-full bg-stone-900 text-stone-200 flex flex-col items-center justify-center p-6 text-center">
                <Palette className="w-7 h-7 text-stone-400 mb-2" />
                <span className="font-site-display text-sm font-medium text-stone-300 line-clamp-2 max-w-[200px]">
                    {fallbackTitle || alt || 'CFAC Associated Institution'}
                </span>
            </div>
        );
    }

    return (
        <img
            src={currentSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => {
                setErrState({ key: propKey, stage: stage + 1 });
            }}
            className={className}
        />
    );
}

export function MobileNavController({
    schoolName,
    schoolCode,
    navLinks,
    applyHref,
    primaryColor,
    phone,
    forceMobile = false,
    isPreview = false,
    onNavigateSection
}) {
    const [open, setOpen] = useState(false);

    const handleLinkClick = (e, item) => {
        setOpen(false);
        if (onNavigateSection) {
            e.preventDefault();
            onNavigateSection(item.sectionId || item.href);
        }
    };

    const buttonVisibility = forceMobile ? 'inline-flex' : 'inline-flex lg:hidden';
    const drawerPos = isPreview
        ? 'absolute inset-x-0 top-full z-50'
        : 'fixed inset-x-0 top-[60px] bottom-0 z-50';

    return (
        <>
            <button
                type="button"
                aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={open}
                onClick={() => setOpen(v => !v)}
                className={`${buttonVisibility} w-11 h-11 rounded-lg border border-stone-200 bg-white items-center justify-center text-stone-900 hover:bg-stone-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900`}
            >
                {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2, ease: EASE_CURVE }}
                        className={`${forceMobile ? 'block' : 'lg:hidden'} ${drawerPos} bg-[#FAF8F4] border-b border-stone-200 shadow-2xl overflow-y-auto`}
                    >
                        <div className="px-5 py-6 flex flex-col justify-between min-h-full gap-6">
                            <nav aria-label="Mobile Navigation" className="divide-y divide-stone-200/80 border-y border-stone-200/80">
                                {navLinks.map((item, idx) => (
                                    <a
                                        key={item.href}
                                        href={item.href}
                                        onClick={(e) => handleLinkClick(e, item)}
                                        className="flex items-center justify-between py-3.5 text-stone-900 hover:text-stone-600 transition-colors min-h-[44px]"
                                    >
                                        <span className="flex items-baseline gap-3">
                                            <span className="font-site-mono text-xs text-stone-400 tabular-nums">
                                                {String(idx + 1).padStart(2, '0')}
                                            </span>
                                            <span className="font-site-display text-lg font-semibold">
                                                {item.label}
                                            </span>
                                        </span>
                                        <ArrowUpRight className="w-4 h-4 text-stone-400" />
                                    </a>
                                ))}
                            </nav>

                            <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-3">
                                    {phone && (
                                        <a
                                            href={isPreview ? undefined : `tel:${phone}`}
                                            onClick={isPreview ? (e) => e.preventDefault() : undefined}
                                            className="flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg border border-stone-300 bg-white text-stone-900 font-semibold text-sm hover:bg-stone-50 transition-colors"
                                        >
                                            <Phone className="w-4 h-4" /> Call Desk
                                        </a>
                                    )}
                                    {applyHref && (
                                        <a
                                            href={applyHref}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={`flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-white font-semibold text-sm transition-opacity hover:opacity-90 ${!phone ? 'col-span-2' : ''}`}
                                            style={{ backgroundColor: primaryColor }}
                                        >
                                            Apply Online <ArrowUpRight className="w-4 h-4" />
                                        </a>
                                    )}
                                </div>

                                {/* Official CFAC Association Lockup inside Mobile Drawer */}
                                <div className="bg-white border border-stone-200 rounded-xl p-3.5 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-white border border-stone-200 p-1 flex items-center justify-center shrink-0">
                                        <img src="/logo.png" alt="CFAC Emblem" className="w-full h-full object-contain" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-semibold text-stone-900 truncate">
                                            Associated with CFAC
                                        </p>
                                        <p className="text-[11px] text-stone-500 truncate font-site-mono">
                                            {schoolName} · {schoolCode}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

export function MobileStickyBar({
    phone,
    whatsappHref,
    applyHref,
    primaryColor,
    forceMobile = false,
    isPreview = false
}) {
    if (!phone && !whatsappHref && !applyHref) return null;

    const wrapperClass = forceMobile
        ? (isPreview ? 'sticky bottom-0 inset-x-0 z-30' : 'fixed bottom-0 inset-x-0 z-40')
        : 'sm:hidden fixed bottom-0 inset-x-0 z-40';

    return (
        <div className={wrapperClass}>
            <div className="bg-stone-950/95 backdrop-blur-md border-t border-white/10 px-3 py-2 flex items-center gap-2">
                {phone && (
                    <a
                        href={isPreview ? undefined : `tel:${phone}`}
                        onClick={isPreview ? (e) => e.preventDefault() : undefined}
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                        <Phone className="w-3.5 h-3.5" /> Call
                    </a>
                )}
                {whatsappHref && (
                    <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                )}
                {applyHref && (
                    <a
                        href={applyHref}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-[1.35] min-h-[40px] px-3 rounded-lg text-white text-xs font-semibold flex items-center justify-center gap-1 transition-opacity hover:opacity-90 whitespace-nowrap"
                        style={{ backgroundColor: primaryColor }}
                    >
                        Apply Online <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                )}
            </div>
        </div>
    );
}

export function CoursesShowcase({
    courses,
    streams,
    applyHref,
    primaryColor,
    showApply,
    forceMobile = false,
    cardSurface = 'bg-white border-stone-200'
}) {
    const [activeStream, setActiveStream] = useState('ALL');
    const uniqueStreams = ['ALL', ...Array.from(new Set(streams.filter(Boolean)))];
    const filtered = activeStream === 'ALL'
        ? courses
        : courses.filter(c => c.stream.toLowerCase() === activeStream.toLowerCase());

    const gridClass = forceMobile
        ? 'grid grid-cols-1 gap-5'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7';

    return (
        <div className="space-y-8">
            {uniqueStreams.length > 2 && (
                <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-stone-200/60 rounded-lg border border-stone-200/80">
                    {uniqueStreams.map(st => {
                        const active = activeStream === st;
                        return (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setActiveStream(st)}
                                className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 ${
                                    active
                                        ? 'text-white shadow-sm'
                                        : 'text-stone-600 hover:text-stone-900'
                                }`}
                                style={active ? { backgroundColor: primaryColor } : undefined}
                            >
                                {st === 'ALL' ? `All Programs (${courses.length})` : st}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className={gridClass}>
                {filtered.map((course, idx) => (
                    <motion.article
                        key={`${course.raw}-${idx}`}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: EASE_CURVE }}
                        whileHover={{ y: -4 }}
                        className={`group rounded-2xl border overflow-hidden transition-shadow hover:shadow-md flex flex-col ${cardSurface}`}
                    >
                        <div className="aspect-[4/3] w-full overflow-hidden relative bg-stone-200">
                            <ResilientImage
                                src={course.image_url}
                                fallbackSrc={course.fallback_image_url}
                                alt={course.title}
                                fallbackTitle={course.title}
                                className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500 ease-out"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />
                            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-site-mono text-white/95 tracking-wide">
                                <span className="truncate">{course.badge}</span>
                                <span className="tabular-nums opacity-85 shrink-0">
                                    {String(idx + 1).padStart(2, '0')}
                                </span>
                            </div>
                        </div>

                        <div className="p-6 flex-1 flex flex-col">
                            <h3 className="font-site-display text-xl font-semibold text-stone-900 leading-snug mb-2.5">
                                {course.title}
                            </h3>
                            <p className="text-sm text-stone-600 leading-relaxed flex-1 mb-5">
                                {course.description}
                            </p>

                            <div className="pt-4 border-t border-stone-200/80 flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 truncate">
                                    <Clock className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">{course.duration}</span>
                                </span>
                                {showApply && (
                                    <a
                                        href={applyHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-semibold hover:underline whitespace-nowrap shrink-0"
                                        style={{ color: primaryColor }}
                                    >
                                        Apply <ArrowUpRight className="w-3.5 h-3.5" />
                                    </a>
                                )}
                            </div>
                        </div>
                    </motion.article>
                ))}
            </div>
        </div>
    );
}

function ImageLightboxModal({ items, currentIndex, onClose, onSelectIndex }) {
    const item = currentIndex !== null && items[currentIndex] ? items[currentIndex] : null;

    useEffect(() => {
        if (currentIndex === null) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowRight' && items.length > 1) {
                onSelectIndex((currentIndex + 1) % items.length);
            }
            if (e.key === 'ArrowLeft' && items.length > 1) {
                onSelectIndex((currentIndex - 1 + items.length) % items.length);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [currentIndex, items.length, onClose, onSelectIndex]);

    return (
        <AnimatePresence>
            {item && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={onClose}
                    className="fixed inset-0 z-[100] bg-stone-950/92 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
                >
                    <motion.div
                        initial={{ scale: 0.96, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.96, opacity: 0 }}
                        transition={{ duration: 0.22, ease: EASE_CURVE }}
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-4xl w-full bg-[#FAF8F4] rounded-2xl overflow-hidden shadow-2xl border border-stone-700/40"
                    >
                        <div className="relative bg-stone-950 flex items-center justify-center max-h-[72vh] min-h-[260px]">
                            <img
                                src={item.image_url}
                                alt={item.title || 'Exhibition Preview'}
                                referrerPolicy="no-referrer"
                                className="max-h-[72vh] w-auto object-contain"
                            />
                            <button
                                type="button"
                                aria-label="Close lightbox"
                                onClick={onClose}
                                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-stone-900/85 text-white border border-white/15 flex items-center justify-center hover:bg-stone-800 transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                            {items.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        aria-label="Previous artwork"
                                        onClick={() => onSelectIndex((currentIndex - 1 + items.length) % items.length)}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-stone-900/80 text-white border border-white/15 flex items-center justify-center hover:bg-stone-800 transition-colors"
                                    >
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                    <button
                                        type="button"
                                        aria-label="Next artwork"
                                        onClick={() => onSelectIndex((currentIndex + 1) % items.length)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-stone-900/80 text-white border border-white/15 flex items-center justify-center hover:bg-stone-800 transition-colors"
                                    >
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                </>
                            )}
                        </div>
                        <div className="px-6 py-4 flex items-center justify-between gap-4 border-t border-stone-200">
                            <div className="min-w-0">
                                <p className="font-site-display font-semibold text-stone-900 text-lg truncate">
                                    {item.title || 'Campus Showcase'}
                                </p>
                                {item.subtitle && (
                                    <p className="text-xs text-stone-500 mt-0.5 truncate">{item.subtitle}</p>
                                )}
                            </div>
                            <span className="font-site-mono text-xs text-stone-500 tabular-nums shrink-0">
                                Fig. {String(currentIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                            </span>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function InteractiveGalleryGrid({ items, forceMobile = false }) {
    const [selectedIdx, setSelectedIdx] = useState(null);

    const gridClass = forceMobile
        ? 'grid grid-cols-1 gap-4'
        : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-5';

    return (
        <>
            <div className={gridClass}>
                {items.map((item, idx) => {
                    // Asymmetric gallery layout on desktop: first item spans 7 cols, second spans 5, rest span 4
                    const spanClass = forceMobile
                        ? ''
                        : idx === 0
                            ? 'lg:col-span-7'
                            : idx === 1
                                ? 'lg:col-span-5'
                                : 'lg:col-span-4';

                    const aspectClass = !forceMobile && idx < 2 ? 'aspect-[16/10]' : 'aspect-[4/3]';

                    return (
                        <motion.button
                            key={item.id || idx}
                            type="button"
                            onClick={() => setSelectedIdx(idx)}
                            initial={{ opacity: 0, y: 12 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.1 }}
                            transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: EASE_CURVE }}
                            className={`group text-left flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 rounded-xl ${spanClass}`}
                        >
                            <div className={`w-full ${aspectClass} rounded-xl bg-stone-200 overflow-hidden relative border border-stone-200/80`}>
                                <ResilientImage
                                    src={item.image_url}
                                    alt={item.title || 'Campus Gallery'}
                                    fallbackTitle={item.title}
                                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                                />
                                <div className="absolute inset-0 bg-stone-950/0 group-hover:bg-stone-950/25 transition-colors flex items-center justify-center">
                                    <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 w-10 h-10 rounded-full bg-white/95 text-stone-900 flex items-center justify-center shadow-md">
                                        <ZoomIn className="w-4 h-4" />
                                    </span>
                                </div>
                            </div>
                            <div className="pt-2.5 flex items-baseline justify-between gap-3">
                                <p className="text-xs font-site-display italic text-stone-700 truncate">
                                    Fig. {String(idx + 1).padStart(2, '0')} — {item.title}
                                </p>
                                {item.subtitle && (
                                    <span className="text-[11px] text-stone-400 truncate shrink-0">
                                        {item.subtitle}
                                    </span>
                                )}
                            </div>
                        </motion.button>
                    );
                })}
            </div>
            <ImageLightboxModal
                items={items}
                currentIndex={selectedIdx}
                onClose={() => setSelectedIdx(null)}
                onSelectIndex={setSelectedIdx}
            />
        </>
    );
}

export function AchievementShowcase({ items, primaryColor, forceMobile = false }) {
    const [selectedIdx, setSelectedIdx] = useState(null);
    const lightboxItems = items
        .filter(a => Boolean(a.image_url))
        .map(a => ({ image_url: a.image_url, title: a.title, subtitle: [a.year, a.subtitle].filter(Boolean).join(' · ') }));

    const openImage = (ach) => {
        const idx = lightboxItems.findIndex(x => x.image_url === ach.image_url && x.title === ach.title);
        if (idx >= 0) setSelectedIdx(idx);
    };

    const gridClass = forceMobile
        ? 'grid grid-cols-1 gap-5'
        : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

    return (
        <>
            <div className={gridClass}>
                {items.map((ach, idx) => (
                    <motion.article
                        key={ach.id || idx}
                        initial={{ opacity: 0, y: 12 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{ duration: 0.45, delay: Math.min(idx * 0.06, 0.24), ease: EASE_CURVE }}
                        className="border border-white/12 bg-white/[0.03] rounded-2xl overflow-hidden flex flex-col"
                    >
                        {ach.image_url && (
                            <button
                                type="button"
                                onClick={() => openImage(ach)}
                                className="aspect-[16/10] w-full overflow-hidden bg-stone-900 relative group text-left"
                            >
                                <ResilientImage
                                    src={ach.image_url}
                                    alt={ach.title}
                                    fallbackTitle={ach.title}
                                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                            </button>
                        )}

                        <div className="p-6 flex-1 flex flex-col">
                            <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-white/10">
                                <span className="font-site-mono text-xs text-stone-400 tabular-nums">
                                    {String(idx + 1).padStart(2, '0')} {ach.year ? `/ ${ach.year}` : ''}
                                </span>
                                <Award className="w-4 h-4 text-amber-300/90 shrink-0" />
                            </div>
                            <h3 className="font-site-display text-xl font-semibold text-stone-50 mb-1.5 leading-snug">
                                {ach.title}
                            </h3>
                            {ach.subtitle && (
                                <p className="text-xs font-medium text-amber-200/85 mb-3">
                                    {ach.subtitle}
                                </p>
                            )}
                            {ach.description && (
                                <p className="text-sm text-stone-300 leading-relaxed flex-1">
                                    {ach.description}
                                </p>
                            )}
                        </div>
                    </motion.article>
                ))}
            </div>
            <ImageLightboxModal
                items={lightboxItems}
                currentIndex={selectedIdx}
                onClose={() => setSelectedIdx(null)}
                onSelectIndex={setSelectedIdx}
            />
        </>
    );
}
