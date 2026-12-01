"use client";
import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Lock,
  Archive,
  Info,
  RotateCcw,
  CheckCircle2,
  Ban,
  ChevronDown,
  X
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api';

/**
 * Enterprise Session Status Banner
 * Displays a refined, non-intrusive status strip with an on-demand rules popover
 * and quick return action whenever an Upcoming, Locked, or Archived session is active.
 */
export default function ArchivedBanner() {
  const [sessionStatus, setSessionStatus] = useState('Active');
  const [sessionName, setSessionName] = useState('');
  const [activeSessionName, setActiveSessionName] = useState('2026');
  const [activeSessionObj, setActiveSessionObj] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const popoverRef = useRef(null);

  useEffect(() => {
    const current = localStorage.getItem('cfac_selected_session') || '2026';
    setSessionName(current);

    const checkStatus = async (sessName) => {
      let schoolAdmin = null;
      try {
        const stored = localStorage.getItem('cfac_school_admin');
        if (stored) schoolAdmin = JSON.parse(stored);
      } catch (e) {}

      // Fetch global academic sessions to resolve both current status & the live active session
      let allSessions = [];
      try {
        const res = await fetch(`${API_BASE}/academic-sessions`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) {
            allSessions = data;
            const liveActive = data.find((s) => s.status === 'Active');
            if (liveActive) {
              setActiveSessionName(liveActive.session_name);
              setActiveSessionObj(liveActive);
            }
          }
        }
      } catch (e) {}

      // Check school-level lock override first
      if (schoolAdmin && schoolAdmin.code) {
        try {
          const cfgRes = await fetch(`${API_BASE}/school-sessions/${schoolAdmin.code}`);
          if (cfgRes.ok) {
            const cfgData = await cfgRes.json();
            const matchCfg = (cfgData.sessions || []).find((s) => s.session_name === sessName);
            if (matchCfg && (matchCfg.is_locked === true || matchCfg.is_locked === 1)) {
              setSessionStatus('Locked');
              return;
            }
          }
        } catch (e) {}
      }

      const match = allSessions.find((s) => s.session_name === sessName);
      if (match) {
        setSessionStatus(match.status || 'Active');
      } else {
        setSessionStatus('Active');
      }
    };

    checkStatus(current);

    const listener = (e) => {
      if (e.detail && e.detail.session) {
        setSessionName(e.detail.session);
        setShowDetails(false);
        if (e.detail.isLocked) {
          setSessionStatus('Locked');
        } else if (e.detail.sessionObj) {
          setSessionStatus(e.detail.sessionObj.status || 'Active');
        } else {
          checkStatus(e.detail.session);
        }
      }
    };

    window.addEventListener('cfac_session_changed', listener);
    return () => window.removeEventListener('cfac_session_changed', listener);
  }, []);

  // Close details popover on outside click or ESC
  useEffect(() => {
    if (!showDetails) return;
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setShowDetails(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowDetails(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showDetails]);

  const handleReturnToActive = () => {
    if (!activeSessionName) return;
    localStorage.setItem('cfac_selected_session', activeSessionName);
    window.dispatchEvent(
      new CustomEvent('cfac_session_changed', {
        detail: {
          session: activeSessionName,
          isLocked: false,
          sessionObj: activeSessionObj || { session_name: activeSessionName, status: 'Active' }
        }
      })
    );
  };

  // Active session has zero intrusion
  if (sessionStatus === 'Active') return null;

  const isUpcoming = sessionStatus === 'Upcoming';
  const isLocked = sessionStatus === 'Locked';
  const isArchived = !isUpcoming && !isLocked;

  const theme = isUpcoming
    ? {
        bar: 'bg-indigo-50/90 border-indigo-200/80 text-indigo-950',
        accent: 'bg-indigo-600',
        badge: 'bg-indigo-100 text-indigo-700 border-indigo-200/80',
        summary: `Advance fee structures and pre-enrollments are open for Session ${sessionName}.`,
        button: 'text-indigo-700 hover:bg-indigo-100/80 border-indigo-200/80',
        primaryBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white',
        icon: Sparkles,
        label: `Upcoming ${sessionName}`,
        modeTag: 'Advance Preview',
        rules: [
          { allowed: true, text: `Advance fee structures & pre-enrollments are active for Session ${sessionName}.` },
          { allowed: true, text: `Student Registry & ledgers display advance fee collections for ${sessionName}.` },
          {
            allowed: false,
            text: `Examination marks entry and progression rosters unlock once Session ${activeSessionName} final board results are published.`
          }
        ]
      }
    : isLocked
    ? {
        bar: 'bg-amber-50/90 border-amber-200/80 text-amber-950',
        accent: 'bg-amber-500',
        badge: 'bg-amber-100 text-amber-800 border-amber-200/90',
        summary: `Session ${sessionName} is finalized and locked in read-only audit mode.`,
        button: 'text-amber-800 hover:bg-amber-100/80 border-amber-200/90',
        primaryBtn: 'bg-amber-600 hover:bg-amber-700 text-white',
        icon: Lock,
        label: `Locked ${sessionName}`,
        modeTag: 'Read-Only',
        rules: [
          { allowed: true, text: `All historical student records, receipts, and reports remain viewable for audit.` },
          { allowed: false, text: `Fee modifications, manual invoice assignments, and marks entries are disabled.` },
          { allowed: true, text: `Session ${sessionName} has been finalized by administration to preserve audit integrity.` }
        ]
      }
    : {
        bar: 'bg-slate-100/95 border-slate-200 text-slate-800',
        accent: 'bg-slate-500',
        badge: 'bg-white text-slate-700 border-slate-300',
        summary: `Viewing archived historical records for Session ${sessionName} (Read-Only).`,
        button: 'text-slate-700 hover:bg-slate-200/70 border-slate-300',
        primaryBtn: 'bg-slate-800 hover:bg-slate-900 text-white',
        icon: Archive,
        label: `Archived ${sessionName}`,
        modeTag: 'Audit Mode',
        rules: [
          { allowed: true, text: `Complete historical records and statements for Session ${sessionName} are available.` },
          { allowed: false, text: `Editing fees, invoices, or examination marks is restricted in archived sessions.` },
          { allowed: true, text: `Switch back to Session ${activeSessionName} anytime for active operations.` }
        ]
      };

  const StatusIcon = theme.icon;

  return (
    <div
      ref={popoverRef}
      className={`relative w-full min-h-[40px] border-b z-30 flex items-center justify-between gap-3 px-4 md:px-6 py-1.5 select-none ${theme.bar}`}
    >
      {/* Subtle Left Accent Strip */}
      <span className={`absolute inset-y-0 left-0 w-1 ${theme.accent}`} />

      {/* Left: Status Badge + Concise Message */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider shrink-0 ${theme.badge}`}
        >
          {isUpcoming ? (
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-indigo-600" />
            </span>
          ) : (
            <StatusIcon className="w-3 h-3 shrink-0" />
          )}
          <span>{theme.label}</span>
        </span>

        <p className="text-xs font-medium truncate leading-snug">{theme.summary}</p>
      </div>

      {/* Right: Mode Tag, Details Popover Trigger, Return to Active */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden xl:inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider opacity-70 mr-1">
          <StatusIcon className="w-3 h-3" />
          {theme.modeTag}
        </span>

        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border bg-white/70 text-[11px] font-semibold transition-colors ${theme.button}`}
        >
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Session Rules</span>
          <ChevronDown className={`w-3 h-3 transition-transform ${showDetails ? 'rotate-180' : ''}`} />
        </button>

        {activeSessionName && activeSessionName !== sessionName && (
          <button
            type="button"
            onClick={handleReturnToActive}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors shadow-2xs ${theme.primaryBtn}`}
            title={`Switch back to active Session ${activeSessionName}`}
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span className="hidden sm:inline">Back to {activeSessionName}</span>
            <span className="sm:hidden">{activeSessionName}</span>
          </button>
        )}
      </div>

      {/* On-Demand Session Rules Popover */}
      {showDetails && (
        <div className="absolute right-4 md:right-6 top-full mt-1.5 w-[340px] max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StatusIcon className="w-4 h-4 text-slate-600" />
              <span className="text-xs font-bold text-slate-900">
                Session {sessionName} — {theme.modeTag}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDetails(false)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
              aria-label="Close session rules"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-3.5 space-y-2.5">
            {theme.rules.map((rule, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
                {rule.allowed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Ban className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <span>{rule.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}