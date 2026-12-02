"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Menu, X, Phone, MessageCircle, ArrowUpRight, Sparkles,
    Palette, Music, Award, ZoomIn, Clock, CheckCircle2
} from 'lucide-react';

export function MobileNavController({ schoolName, homeHref, navLinks, applyHref, primaryColor, phone }) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                aria-label="Toggle Menu"
                onClick={() => setOpen(v => !v)}
                className="md:hidden w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors shrink-0"
            >
                {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.2 }}
                        className="md:hidden fixed inset-x-0 top-[72px] z-50 bg-white/98 backdrop-blur-xl border-b border-slate-200 shadow-2xl px-5 py-6 space-y-5"
                    >
                        <div className="space-y-1">
                            {navLinks.map((item) => (
                                <a
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setOpen(false)}
                                    className="block px-4 py-3 rounded-xl text-base font-bold text-slate-800 hover:bg-slate-100 transition-colors"
                                >
                                    {item.label}
                                </a>
                            ))}
                        </div>

                        <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-3">
                            {phone && (
                                <a
                                    href={`tel:${phone}`}
                                    className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 font-bold text-sm"
                                >
                                    <Phone className="w-4 h-4" /> Call Desk
                                </a>
                            )}
                            {applyHref && (
                                <a
                                    href={applyHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className={`flex items-center justify-center gap-1.5 py-3 px-4 rounded-xl text-white font-black text-sm ${!phone ? 'col-span-2' : ''}`}
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    Apply Online <ArrowUpRight className="w-4 h-4" />
                                </a>
                            )}
                        </div>
                        <p className="text-[11px] text-center text-slate-400 font-semibold">{schoolName}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}

export function MobileStickyBar({ phone, whatsappHref, applyHref, primaryColor }) {
    if (!phone && !whatsappHref && !applyHref) return null;
    return (
        <div className="sm:hidden fixed bottom-3 inset-x-3 z-40">
            <div className="bg-slate-950/95 backdrop-blur-lg border border-white/15 rounded-2xl p-2 shadow-2xl flex items-center gap-2">
                {phone && (
                    <a
                        href={`tel:${phone}`}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                        <Phone className="w-3.5 h-3.5" /> Call
                    </a>
                )}
                {whatsappHref && (
                    <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                )}
                {applyHref && (
                    <a
                        href={applyHref}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-[1.3] py-2.5 px-3 rounded-xl text-white text-xs font-black flex items-center justify-center gap-1"
                        style={{ backgroundColor: primaryColor }}
                    >
                        Apply Now <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                )}
            </div>
        </div>
    );
}

export function AnimatedCard({ children, className = '', delay = 0 }) {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className={className}
            style={{ animationDelay: `${delay}ms` }}
        >
            {children}
        </motion.div>
    );
}

function CourseArtworkFallback({ icon, gradient, title }) {
    return (
        <div className={`w-full h-full bg-gradient-to-br ${gradient} relative overflow-hidden flex items-center justify-center p-6`}>
            <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full bg-white/15 blur-xl" />
            <div className="absolute -bottom-8 -left-8 w-36 h-36 rounded-full bg-black/15 blur-xl" />
            <div className="relative z-10 flex flex-col items-center text-center text-white">
                <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center mb-2.5 shadow-lg">
                    {icon === 'vocal' || icon === 'instrument' ? (
                        <Music className="w-7 h-7" />
                    ) : icon === 'drama' || icon === 'dance' ? (
                        <Sparkles className="w-7 h-7" />
                    ) : (
                        <Palette className="w-7 h-7" />
                    )}
                </div>
                <span className="text-xs font-black uppercase tracking-widest text-white/90 line-clamp-1 max-w-[200px]">
                    {title}
                </span>
            </div>
        </div>
    );
}

export function CoursesShowcase({ courses, streams, applyHref, primaryColor, showApply }) {
    const [activeStream, setActiveStream] = useState('ALL');
    const uniqueStreams = ['ALL', ...streams.filter(Boolean)];
    const filtered = activeStream === 'ALL'
        ? courses
        : courses.filter(c => c.stream.toLowerCase() === activeStream.toLowerCase());

    return (
        <div className="space-y-8">
            {uniqueStreams.length > 2 && (
                <div className="flex flex-wrap gap-2">
                    {uniqueStreams.map(st => {
                        const active = activeStream === st;
                        return (
                            <button
                                key={st}
                                type="button"
                                onClick={() => setActiveStream(st)}
                                className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all border ${active ? 'text-white shadow-md border-transparent' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}
                                style={active ? { backgroundColor: primaryColor } : undefined}
                            >
                                {st === 'ALL' ? `All Programs (${courses.length})` : st}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((course, idx) => (
                    <motion.article
                        key={course.raw + idx}
                        whileHover={{ y: -6 }}
                        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                        className="group bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-sm hover:shadow-xl transition-shadow flex flex-col"
                    >
                        <div className="aspect-[16/10] w-full overflow-hidden relative bg-slate-100">
                            {course.image_url ? (
                                <img
                                    src={course.image_url}
                                    alt={course.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <CourseArtworkFallback
                                    icon={course.icon}
                                    gradient={course.gradient}
                                    title={course.badge}
                                />
                            )}
                            <div className="absolute top-3 left-3">
                                <span className="px-3 py-1 rounded-full bg-white/95 backdrop-blur text-slate-900 text-[10px] font-black uppercase tracking-wider shadow-sm">
                                    {course.badge}
                                </span>
                            </div>
                        </div>

                        <div className="p-6 flex-1 flex flex-col">
                            <h3 className="font-site-display text-xl font-bold text-slate-900 leading-snug mb-2">
                                {course.title}
                            </h3>
                            <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-4">
                                {course.description}
                            </p>

                            {Array.isArray(course.topics) && course.topics.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mb-4">
                                    {course.topics.map((topic, tIdx) => (
                                        <span key={tIdx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold">
                                            {topic}
                                        </span>
                                    ))}
                                </div>
                            )}

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                                    <Clock className="w-3.5 h-3.5" />
                                    {course.duration}
                                </span>
                                {showApply && (
                                    <a
                                        href={applyHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-xs font-black hover:underline"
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

function ImageLightboxModal({ item, onClose }) {
    return (
        <AnimatePresence>
            {item && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={onClose}
                    className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
                >
                    <motion.div
                        initial={{ scale: 0.94, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.94, opacity: 0 }}
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
                    >
                        <div className="relative bg-slate-900 flex items-center justify-center max-h-[75vh]">
                            <img src={item.image_url} alt={item.title || 'Preview'} className="max-h-[75vh] w-auto object-contain" />
                            <button
                                type="button"
                                onClick={onClose}
                                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg hover:bg-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        {(item.title || item.subtitle) && (
                            <div className="p-5 flex items-center justify-between gap-4">
                                <div>
                                    <p className="font-black text-slate-900 text-base">{item.title}</p>
                                    {item.subtitle && <p className="text-xs text-slate-500 mt-0.5">{item.subtitle}</p>}
                                </div>
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function InteractiveGalleryGrid({ items }) {
    const [selected, setSelected] = useState(null);

    return (
        <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {items.map((item) => (
                    <motion.button
                        key={item.id}
                        type="button"
                        onClick={() => setSelected(item)}
                        whileHover={{ y: -4 }}
                        className="group relative text-left bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all"
                    >
                        <div className="aspect-[4/3] bg-slate-100 overflow-hidden relative">
                            <img
                                src={item.image_url}
                                alt={item.title || 'Gallery'}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/30 transition-colors flex items-center justify-center">
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow-lg">
                                    <ZoomIn className="w-4 h-4" />
                                </span>
                            </div>
                        </div>
                        {(item.title || item.subtitle) && (
                            <div className="p-3.5">
                                <p className="font-bold text-xs text-slate-900 truncate">{item.title}</p>
                                {item.subtitle && <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.subtitle}</p>}
                            </div>
                        )}
                    </motion.button>
                ))}
            </div>
            <ImageLightboxModal item={selected} onClose={() => setSelected(null)} />
        </>
    );
}

export function AchievementShowcase({ items, primaryColor }) {
    const [selectedImg, setSelectedImg] = useState(null);

    return (
        <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((ach, idx) => (
                    <motion.div
                        key={ach.id || idx}
                        whileHover={{ y: -5 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                        className="bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl overflow-hidden flex flex-col"
                    >
                        {ach.image_url ? (
                            <button
                                type="button"
                                onClick={() => setSelectedImg({ image_url: ach.image_url, title: ach.title, subtitle: ach.year || ach.subtitle })}
                                className="aspect-[16/10] w-full overflow-hidden bg-slate-900/60 relative group"
                            >
                                <img
                                    src={ach.image_url}
                                    alt={ach.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                            </button>
                        ) : null}

                        <div className="p-6 flex-1 flex flex-col">
                            <div className="flex items-center justify-between gap-3 mb-3">
                                <span
                                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-inner shrink-0"
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    <Award className="w-5 h-5" />
                                </span>
                                {ach.year && (
                                    <span className="px-3 py-1 rounded-full bg-white/15 text-amber-200 text-xs font-black uppercase tracking-wider">
                                        {ach.year}
                                    </span>
                                )}
                            </div>
                            <h3 className="font-site-display text-xl font-bold text-white mb-1.5">{ach.title}</h3>
                            {ach.subtitle && (
                                <p className="text-xs font-bold uppercase tracking-wider text-cyan-200 mb-2.5">{ach.subtitle}</p>
                            )}
                            {ach.description && (
                                <p className="text-sm text-slate-200 leading-relaxed flex-1">{ach.description}</p>
                            )}
                        </div>
                    </motion.div>
                ))}
            </div>
            <ImageLightboxModal item={selectedImg} onClose={() => setSelectedImg(null)} />
        </>
    );
}
