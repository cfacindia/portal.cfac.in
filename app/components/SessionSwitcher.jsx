"use client";
import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar,
  Lock,
  Archive,
  Check,
  ChevronDown,
  Sparkles,
  Info,
  AlertCircle,
  RefreshCw,
  X
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api';

/**
 * Global Academic Session Switcher Component
 * Supports Super Admin Dashboard and School Portal.
 * Viewport-safe popover on Mobile, clean anchored dropdown on Desktop.
 */
export default function SessionSwitcher({
  onSessionChange,
  compact = false,
  align = 'right',
  className = ''
}) {
  const [sessions, setSessions] = useState([
    { session_name: '2026', display_name: 'Academic Session 2026', is_current: 1, status: 'Active' }
  ]);
  const [selectedSession, setSelectedSession] = useState('2026');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [setupNotice, setSetupNotice] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    fetchSessions(false);

    const handleSessionEvent = (e) => {
      if (e.detail && e.detail.session) {
        setSelectedSession(e.detail.session);
      }
    };
    window.addEventListener('cfac_session_changed', handleSessionEvent);

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setSetupNotice(null);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSetupNotice(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);

    return () => {
      window.removeEventListener('cfac_session_changed', handleSessionEvent);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const fetchSessions = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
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
                is_activated: cfg
                  ? cfg.is_activated === true || cfg.is_activated === 1
                  : s.session_name === '2026',
                is_locked: cfg
                  ? cfg.is_locked === true || cfg.is_locked === 1
                  : s.status === 'Archived'
              };
            }
            return { ...s, is_activated: true, is_locked: s.status === 'Archived' };
          });

          setSessions(enrichedSessions);

          const saved = localStorage.getItem('cfac_selected_session');
          const active = enrichedSessions.find((s) => s.is_current === 1) || enrichedSessions[0];

          const initialSession =
            saved && enrichedSessions.some((s) => s.session_name === saved)
              ? saved
              : active
              ? active.session_name
              : '2026';

          setSelectedSession(initialSession);
          localStorage.setItem('cfac_selected_session', initialSession);
        }
      }
    } catch (e) {
      console.error('Session fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleSelect = (sessionObj) => {
    if (sessionObj.status === 'Upcoming' && sessionObj.is_activated === false) {
      setSetupNotice(
        `Session ${sessionObj.session_name} is not activated for your school yet. Open "Next Session Setup" from the sidebar to activate it and configure fee structures.`
      );
      return;
    }

    setSetupNotice(null);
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

    window.dispatchEvent(
      new CustomEvent('cfac_session_changed', {
        detail: {
          session: sessionName,
          sessionObj,
          isArchived: sessionObj.status === 'Archived' || sessionObj.is_locked === true,
          isLocked: sessionObj.is_locked === true || sessionObj.status === 'Archived'
        }
      })
    );

    if (onSessionChange) {
      onSessionChange(sessionObj);
    }

    setTimeout(() => {
      setIsSwitching(false);
    }, 450);
  };

  const currentSessionObj = sessions.find((s) => s.session_name === selectedSession) || {
    session_name: selectedSession,
    display_name: `Session ${selectedSession}`,
    status: 'Active'
  };

  const getVisualState = (obj) => {
    if (obj.is_locked === true && obj.status !== 'Archived') return 'Locked';
    if (obj.status === 'Archived') return 'Archived';
    if (obj.status === 'Upcoming') return 'Upcoming';
    return 'Active';
  };

  const currentState = getVisualState(currentSessionObj);

  const stateStyles = {
    Active: {
      triggerBorder: 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/70',
      iconBox: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
      dot: 'bg-emerald-500',
      icon: Calendar
    },
    Upcoming: {
      triggerBorder: 'border-indigo-200/90 hover:border-indigo-300 bg-indigo-50/30 hover:bg-indigo-50/60',
      iconBox: 'bg-indigo-50 text-indigo-600 border-indigo-200/80',
      dot: 'bg-indigo-500',
      icon: Sparkles
    },
    Locked: {
      triggerBorder: 'border-amber-200/90 hover:border-amber-300 bg-amber-50/40 hover:bg-amber-50/70',
      iconBox: 'bg-amber-50 text-amber-700 border-amber-200/90',
      dot: 'bg-amber-500',
      icon: Lock
    },
    Archived: {
      triggerBorder: 'border-slate-300 hover:border-slate-400 bg-slate-50 hover:bg-slate-100/80',
      iconBox: 'bg-slate-100 text-slate-600 border-slate-200',
      dot: 'bg-slate-400',
      icon: Archive
    }
  };

  const currentStyle = stateStyles[currentState];
  const CurrentIcon = currentStyle.icon;

  const getStatusBadge = (status, isActivated, isLocked) => {
    if (isLocked && status !== 'Archived') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200/90 shrink-0">
          <Lock className="w-2.5 h-2.5" />
          Locked
        </span>
      );
    }
    if (status === 'Archived') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
          <Archive className="w-2.5 h-2.5" />
          Archived
        </span>
      );
    }
    if (status === 'Active') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Active
        </span>
      );
    }
    if (status === 'Upcoming') {
      if (isActivated === false) {
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
            Setup Needed
          </span>
        );
      }
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/80 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          Upcoming
        </span>
      );
    }
    return null;
  };

  return (
    <>
      {/* Sleek Top Transition Bar */}
      {isSwitching && (
        <div className="fixed top-0 left-0 right-0 z-[999999] pointer-events-none">
          <div className="h-[3px] w-full bg-blue-100 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 animate-pulse w-full" />
          </div>
        </div>
      )}

      <div ref={containerRef} className={`relative inline-block text-left ${className}`}>
        {/* 1. COMPACT TRIGGER (Mobile Header) */}
        {compact ? (
          <button
            type="button"
            onClick={() => {
              setSetupNotice(null);
              setIsOpen((prev) => !prev);
            }}
            aria-expanded={isOpen}
            title={`Academic Session: ${currentSessionObj.session_name}`}
            className={`group h-8.5 inline-flex items-center gap-1.5 px-2.5 rounded-xl border text-xs transition-all duration-150 shadow-2xs active:scale-[0.98] ${
              isOpen
                ? 'border-blue-400 bg-blue-50/40 ring-2 ring-blue-500/15'
                : currentStyle.triggerBorder
            }`}
          >
            <span
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${currentStyle.iconBox}`}
            >
              <CurrentIcon className="w-3 h-3" />
            </span>

            <span className="font-bold text-xs text-slate-800 tracking-tight tabular-nums">
              {loading ? '...' : currentSessionObj.session_name}
            </span>

            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${currentStyle.dot}`} />

            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-blue-600' : ''
              }`}
            />
          </button>
        ) : (
          /* 2. SLEEK DESKTOP TRIGGER */
          <button
            type="button"
            onClick={() => {
              setSetupNotice(null);
              setIsOpen((prev) => !prev);
            }}
            aria-expanded={isOpen}
            className={`group h-10 inline-flex items-center gap-2.5 pl-2 pr-3 rounded-xl border text-left transition-all duration-150 shadow-2xs active:scale-[0.99] ${
              isOpen
                ? 'border-blue-400 bg-blue-50/30 ring-2 ring-blue-500/15'
                : currentStyle.triggerBorder
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${currentStyle.iconBox}`}
            >
              <CurrentIcon className="w-3.5 h-3.5" />
            </div>

            {loading ? (
              <div className="flex items-center gap-2">
                <div className="h-3.5 w-20 bg-slate-200 rounded animate-pulse" />
                <div className="h-4 w-12 bg-slate-100 rounded animate-pulse" />
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-bold text-slate-800 tracking-tight whitespace-nowrap tabular-nums">
                  Session {currentSessionObj.session_name}
                </span>
                {getStatusBadge(
                  currentSessionObj.status,
                  currentSessionObj.is_activated,
                  currentSessionObj.is_locked
                )}
              </div>
            )}

            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform duration-200 ml-0.5 group-hover:text-slate-600 ${
                isOpen ? 'rotate-180 text-blue-600' : ''
              }`}
            />
          </button>
        )}

        {/* Mobile Tap-to-Close Backdrop */}
        {isOpen && (
          <div
            className="fixed inset-0 z-[90] bg-slate-900/25 backdrop-blur-[1px] sm:hidden"
            onClick={() => {
              setIsOpen(false);
              setSetupNotice(null);
            }}
          />
        )}

        {/* 3. VIEWPORT-SAFE DROPDOWN POPOVER */}
        {isOpen && (
          <div
            className={`fixed inset-x-3 top-16 z-[100] sm:absolute sm:inset-auto sm:top-full sm:mt-2 sm:w-[340px] rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/12 ring-1 ring-slate-900/5 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
              align === 'left' ? 'sm:left-0 origin-top-left' : 'sm:right-0 origin-top-right'
            }`}
          >
            {/* Popover Header */}
            <div className="px-4 py-3 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                  Academic Cycle
                </p>
                <h4 className="text-xs font-bold text-slate-900 mt-1">Switch Active Session</h4>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                  {sessions.length} {sessions.length === 1 ? 'Cycle' : 'Cycles'}
                </span>
                <button
                  type="button"
                  onClick={() => fetchSessions(true)}
                  disabled={refreshing}
                  title="Refresh sessions"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
                </button>
              </div>
            </div>

            {/* Inline Setup Required Notice (Replaces blocking alert) */}
            {setupNotice && (
              <div className="mx-3 mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="flex-1 leading-relaxed font-medium">{setupNotice}</p>
                <button
                  type="button"
                  onClick={() => setSetupNotice(null)}
                  className="text-amber-600 hover:text-amber-900 p-0.5 shrink-0"
                  aria-label="Dismiss notice"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Session Options List */}
            <div className="p-2 space-y-1 max-h-72 overflow-y-auto">
              {sessions.map((s) => {
                const isSelected = s.session_name === selectedSession;
                const itemState = getVisualState(s);
                const itemStyle = stateStyles[itemState];
                const ItemIcon = itemStyle.icon;
                const isUnactivatedUpcoming = s.status === 'Upcoming' && s.is_activated === false;

                return (
                  <button
                    key={s.session_name}
                    type="button"
                    onClick={() => handleSelect(s)}
                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                      isSelected
                        ? 'bg-blue-50/80 ring-1 ring-inset ring-blue-200 text-slate-900'
                        : isUnactivatedUpcoming
                        ? 'opacity-75 hover:opacity-100 hover:bg-slate-50 text-slate-600'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${itemStyle.iconBox}`}
                      >
                        <ItemIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs text-slate-900 leading-tight whitespace-nowrap">
                          Session {s.session_name}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 whitespace-nowrap">
                          Jan {s.session_name} – Dec {s.session_name}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {getStatusBadge(s.status, s.is_activated, s.is_locked)}
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[2.75]" />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Context Footer */}
            <div
              className={`px-3.5 py-2.5 border-t text-[11px] font-medium flex items-center gap-2 ${
                currentState === 'Locked'
                  ? 'bg-amber-50/80 border-amber-200/70 text-amber-800'
                  : currentState === 'Archived'
                  ? 'bg-slate-50 border-slate-200/80 text-slate-600'
                  : currentState === 'Upcoming'
                  ? 'bg-indigo-50/70 border-indigo-200/70 text-indigo-800'
                  : 'bg-slate-50/70 border-slate-100 text-slate-500'
              }`}
            >
              {currentState === 'Locked' ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>Finalized in read-only audit mode.</span>
                </>
              ) : currentState === 'Archived' ? (
                <>
                  <Archive className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Viewing historical archived records.</span>
                </>
              ) : currentState === 'Upcoming' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span>Advance fee structures &amp; pre-enrollments active.</span>
                </>
              ) : (
                <>
                  <Info className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Active session — all operations enabled.</span>
                </>
              )}
            </div>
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