"use client";
import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Lock, Check, ChevronDown, Sparkles, Info } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'http://localhost:5000/api';

/**
 * Global Academic Session Switcher Component
 * Supports Super Admin Dashboard and School Portal.
 * Viewport-safe popover on Mobile, right-anchored dropdown on Desktop.
 */
export default function SessionSwitcher({ onSessionChange, compact = false, className = '' }) {
    const [sessions, setSessions] = useState([
        { session_name: '2026', display_name: 'Academic Session 2026', is_current: 1, status: 'Active' }
    ]);
    const [selectedSession, setSelectedSession] = useState('2026');
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [isSwitching, setIsSwitching] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        fetchSessions();

        const handleSessionEvent = (e) => {
            if (e.detail && e.detail.session) {
                setSelectedSession(e.detail.session);
            }
        };
        window.addEventListener('cfac_session_changed', handleSessionEvent);

        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === 'Escape') setIsOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEsc);

        return () => {
            window.removeEventListener('cfac_session_changed', handleSessionEvent);
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, []);

    const fetchSessions = async () => {
        try {
            const res = await fetch(`${API_BASE}/academic-sessions`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data) && data.length > 0) {
                    let schoolAdmin = null;
                    try {
                        const stored = localStorage.getItem('cfac_school_admin');
                        if (stored) schoolAdmin = JSON.parse(stored);
                    } catch (e) {}

                    let schoolConfigs = [];
                    if (schoolAdmin && schoolAdmin.code) {
                        try {
                            const cfgRes = await fetch(`${API_BASE}/school-sessions/${schoolAdmin.code}`);
                            if (cfgRes.ok) {
                                const cfgData = await cfgRes.json();
                                schoolConfigs = cfgData.sessions || [];
                            }
                        } catch (e) {}
                    }

                    const enrichedSessions = data.map((s) => {
                        if (schoolAdmin && schoolConfigs.length > 0) {
                            const cfg = schoolConfigs.find((cs) => cs.session_name === s.session_name);
                            return {
                                ...s,
                                is_activated: cfg ? (cfg.is_activated === true || cfg.is_activated === 1) : (s.session_name === '2026'),
                                is_locked: cfg ? (cfg.is_locked === true || cfg.is_locked === 1) : (s.status === 'Archived')
                            };
                        }
                        return { ...s, is_activated: true, is_locked: s.status === 'Archived' };
                    });

                    setSessions(enrichedSessions);

                    const saved = localStorage.getItem('cfac_selected_session');
                    const active = enrichedSessions.find((s) => s.is_current === 1) || enrichedSessions[0];

                    const initialSession = saved && enrichedSessions.some((s) => s.session_name === saved)
                        ? saved
                        : (active ? active.session_name : '2026');

                    setSelectedSession(initialSession);
                    localStorage.setItem('cfac_selected_session', initialSession);
                }
            }
        } catch (e) {
            console.error("Session fetch error:", e);
        } finally {
            setLoading(false);
        }
    };

    const handleSelect = (sessionObj) => {
        if (sessionObj.status === 'Upcoming' && sessionObj.is_activated === false) {
            alert(`Session ${sessionObj.session_name} is not activated for your school yet.\n\nPlease open "Next Session Setup" from the sidebar menu to activate Session ${sessionObj.session_name} and configure fee structures.`);
            setIsOpen(false);
            return;
        }

        const sessionName = sessionObj.session_name;
        if (sessionName === selectedSession) {
            setIsOpen(false);
            return;
        }

        setIsSwitching(true);
        setSelectedSession(sessionName);
        localStorage.setItem('cfac_selected_session', sessionName);
        try {
            sessionStorage.removeItem('cfac_inv_cache');
        } catch (e) {}
        setIsOpen(false);

        window.dispatchEvent(new CustomEvent('cfac_session_changed', {
            detail: {
                session: sessionName,
                sessionObj,
                isArchived: sessionObj.status === 'Archived' || sessionObj.is_locked === true,
                isLocked: sessionObj.is_locked === true || sessionObj.status === 'Archived'
            }
        }));

        if (onSessionChange) {
            onSessionChange(sessionObj);
        }

        setTimeout(() => {
            setIsSwitching(false);
        }, 500);
    };

    const currentSessionObj = sessions.find((s) => s.session_name === selectedSession) || {
        session_name: selectedSession,
        display_name: `Session ${selectedSession}`,
        status: 'Active'
    };

    const isCurrentLocked = currentSessionObj.is_locked === true || currentSessionObj.status === 'Archived';
    const isCurrentUpcoming = currentSessionObj.status === 'Upcoming';

    const getStatusBadge = (status, isActivated, isLocked) => {
        if (isLocked || status === 'Archived') {
            return (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 shrink-0">
                    <Lock className="w-2.5 h-2.5" />
                    Locked
                </span>
            );
        }
        if (status === 'Active') {
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Active
                </span>
            );
        }
        if (status === 'Upcoming') {
            if (isActivated === false) {
                return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-500/15 shrink-0">
                        Setup Required
                    </span>
                );
            }
            return (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                    Upcoming
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 shrink-0">
                Archived
            </span>
        );
    };

    return (
        <>
            {/* Global Transition Progress Bar */}
            {isSwitching && (
                <div className="fixed top-0 left-0 right-0 z-[999999] pointer-events-none">
                    <div className="h-1 w-full bg-indigo-100 overflow-hidden">
                        <div className="h-full bg-indigo-600 animate-pulse w-full" />
                    </div>
                </div>
            )}

            <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
                {/* 1. COMPACT TRIGGER (Mobile Header) */}
                {compact ? (
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        aria-expanded={isOpen}
                        title={`Academic Session: ${currentSessionObj.session_name}`}
                        className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs transition-all duration-150 shadow-[0_1px_2px_rgba(15,23,42,0.04)] active:scale-[0.98] ${
                            isOpen
                                ? 'border-indigo-300 bg-indigo-50/50 ring-2 ring-indigo-500/15'
                                : isCurrentLocked
                                ? 'border-amber-200/90 bg-amber-50/60 hover:bg-amber-50'
                                : isCurrentUpcoming
                                ? 'border-indigo-200/80 bg-white hover:bg-slate-50'
                                : 'border-slate-200/90 bg-white hover:bg-slate-50'
                        }`}
                    >
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${
                            isCurrentLocked
                                ? 'bg-amber-500 text-white'
                                : isCurrentUpcoming
                                ? 'bg-indigo-600 text-white'
                                : 'bg-emerald-600 text-white'
                        }`}>
                            {isCurrentLocked ? (
                                <Lock className="w-3 h-3" />
                            ) : isCurrentUpcoming ? (
                                <Sparkles className="w-3 h-3" />
                            ) : (
                                <Calendar className="w-3 h-3" />
                            )}
                        </span>

                        <span className="font-semibold text-xs text-slate-800 tracking-tight">
                            {currentSessionObj.session_name}
                        </span>

                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            isCurrentLocked
                                ? 'bg-amber-500'
                                : isCurrentUpcoming
                                ? 'bg-indigo-500'
                                : 'bg-emerald-500'
                        }`} />

                        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                    </button>
                ) : (
                    /* 2. FULL DESKTOP TRIGGER (Desktop Header) */
                    <button
                        type="button"
                        onClick={() => setIsOpen((prev) => !prev)}
                        aria-expanded={isOpen}
                        className={`group flex items-center gap-2.5 px-3 py-1.5 rounded-xl border text-left transition-all duration-150 shadow-[0_1px_2px_rgba(15,23,42,0.04)] active:scale-[0.99] ${
                            isOpen
                                ? 'border-indigo-300 bg-indigo-50/40 ring-2 ring-indigo-500/15'
                                : isCurrentLocked
                                ? 'border-amber-200/90 bg-amber-50/50 hover:border-amber-300'
                                : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                    >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                            isCurrentLocked
                                ? 'bg-amber-500 text-white'
                                : isCurrentUpcoming
                                ? 'bg-indigo-600 text-white'
                                : 'bg-emerald-600 text-white'
                        }`}>
                            {isCurrentLocked ? (
                                <Lock className="w-3.5 h-3.5" />
                            ) : isCurrentUpcoming ? (
                                <Sparkles className="w-3.5 h-3.5" />
                            ) : (
                                <Calendar className="w-3.5 h-3.5" />
                            )}
                        </div>

                        <div className="flex flex-col leading-none">
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                Academic Year
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                                <span className="font-semibold text-sm text-slate-800 tracking-tight whitespace-nowrap">
                                    Session {currentSessionObj.session_name}
                                </span>
                                {getStatusBadge(currentSessionObj.status, currentSessionObj.is_activated, currentSessionObj.is_locked)}
                            </div>
                        </div>

                        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ml-0.5 group-hover:text-slate-600 ${isOpen ? 'rotate-180 text-indigo-600' : ''}`} />
                    </button>
                )}

                {/* Mobile Tap-to-Close Backdrop */}
                {isOpen && (
                    <div
                        className="fixed inset-0 z-[90] bg-slate-900/20 backdrop-blur-[1px] sm:hidden"
                        onClick={() => setIsOpen(false)}
                    />
                )}

                {/* 3. VIEWPORT-SAFE DROPDOWN POPOVER */}
                {isOpen && (
                    <div className="fixed inset-x-3 top-16 z-[100] sm:absolute sm:inset-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[360px] origin-top-right rounded-2xl border border-slate-200/90 bg-white p-2 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-900/5 animate-in fade-in zoom-in-95 duration-150">
                        {/* Dropdown Header */}
                        <div className="px-3 py-2 flex items-center justify-between">
                            <div>
                                <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider leading-none">
                                    Academic Sessions
                                </p>
                                <h4 className="text-xs font-semibold text-slate-800 mt-1">
                                    Switch Academic Cycle
                                </h4>
                            </div>
                            <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                {sessions.length} Available
                            </span>
                        </div>

                        <div className="my-1.5 h-px bg-slate-100" />

                        {/* Session Options List */}
                        <div className="p-1 space-y-1 max-h-72 overflow-y-auto custom-scrollbar">
                            {sessions.map((s) => {
                                const isSelected = s.session_name === selectedSession;
                                const isItemLocked = s.is_locked === true || s.status === 'Archived';
                                const isItemUpcoming = s.status === 'Upcoming';

                                return (
                                    <button
                                        key={s.session_name}
                                        type="button"
                                        onClick={() => handleSelect(s)}
                                        className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl text-left transition-all ${
                                            isSelected
                                                ? 'bg-indigo-50/70 ring-1 ring-inset ring-indigo-200 text-slate-900'
                                                : 'hover:bg-slate-50 text-slate-700'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                                isItemLocked
                                                    ? 'bg-amber-100/80 text-amber-700'
                                                    : isItemUpcoming
                                                    ? 'bg-indigo-100/80 text-indigo-600'
                                                    : 'bg-emerald-100/80 text-emerald-600'
                                            }`}>
                                                {isItemLocked ? (
                                                    <Lock className="w-4 h-4" />
                                                ) : isItemUpcoming ? (
                                                    <Sparkles className="w-4 h-4" />
                                                ) : (
                                                    <Calendar className="w-4 h-4" />
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="font-bold text-sm text-slate-900 leading-tight whitespace-nowrap">
                                                    Session {s.session_name}
                                                </p>
                                                <p className="text-xs text-slate-500 mt-0.5 whitespace-nowrap">
                                                    Jan {s.session_name} – Dec {s.session_name}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="shrink-0 flex items-center gap-2">
                                            {getStatusBadge(s.status, s.is_activated, s.is_locked)}
                                            {isSelected && (
                                                <div className="w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                                    <Check className="w-3 h-3 stroke-[2.5]" />
                                                </div>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* Subtle Context Footer */}
                        {(isCurrentLocked || isCurrentUpcoming) && (
                            <div className={`mt-1 px-3 py-2 rounded-xl text-[11px] font-medium flex items-center gap-2 ${
                                isCurrentLocked
                                    ? 'bg-amber-50/80 text-amber-800'
                                    : 'bg-slate-50 text-slate-600'
                            }`}>
                                {isCurrentLocked ? (
                                    <>
                                        <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                        <span>Session finalized in read-only audit mode.</span>
                                    </>
                                ) : (
                                    <>
                                        <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                        <span>Advance fee structures &amp; pre-enrollments active.</span>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

/**
 * Custom React Hook for consuming the active academic session in any page
 */
export function useAcademicSession() {
    const [currentSession, setCurrentSession] = useState('2026');
    const [isArchived, setIsArchived] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const saved = localStorage.getItem('cfac_selected_session') || '2026';
        setCurrentSession(saved);

        const checkArchived = async (sessionName) => {
            try {
                const res = await fetch(`${API_BASE}/academic-sessions`);
                if (res.ok) {
                    const data = await res.json();
                    const match = data.find((s) => s.session_name === sessionName);
                    if (match) {
                        setIsArchived(match.status === 'Archived');
                    }
                }
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };

        checkArchived(saved);

        const handleSessionEvent = (e) => {
            if (e.detail && e.detail.session) {
                setCurrentSession(e.detail.session);
                setIsArchived(Boolean(e.detail.isArchived));
            }
        };

        window.addEventListener('cfac_session_changed', handleSessionEvent);
        return () => window.removeEventListener('cfac_session_changed', handleSessionEvent);
    }, []);

    return { currentSession, isArchived, loading };
}