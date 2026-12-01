"use client";
import React, { useState, useEffect } from 'react';

const API_BASE = 'https://cfac.in';

export default function ExamSessionSelector({ value, onChange, className = '' }) {
  const [sessions, setSessions] = useState([
    { session_name: '2026', display_name: '2026', is_current: 1, status: 'Active' }
  ]);
  const [internalSession, setInternalSession] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });
  const [loading, setLoading] = useState(true);

  const activeSession = value !== undefined ? value : internalSession;

  useEffect(() => {
    let isMounted = true;

    async function loadSessions() {
      try {
        const res = await fetch(`${API_BASE}/api/academic-sessions`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            if (isMounted) {
              // Deduplicate and sort by session_name DESC
              const uniqueMap = new Map();
              data.forEach((s) => {
                if (s && s.session_name && !uniqueMap.has(s.session_name)) {
                  uniqueMap.set(s.session_name, s);
                }
              });
              const list = Array.from(uniqueMap.values()).sort((a, b) => {
                return (b.session_name || '').localeCompare(a.session_name || '');
              });

              setSessions(list);

              // Verify current session exists in database sessions
              const saved = typeof window !== 'undefined' ? localStorage.getItem('cfac_selected_session') : null;
              const hasSaved = list.some((s) => s.session_name === saved);

              if (hasSaved && saved) {
                if (onChange && value === undefined) {
                  onChange(saved);
                }
                setInternalSession(saved);
              } else {
                const currentActive = list.find((s) => s.is_current === 1) || list[0];
                const fallbackSession = currentActive ? currentActive.session_name : '2026';
                if (typeof window !== 'undefined') {
                  localStorage.setItem('cfac_selected_session', fallbackSession);
                }
                setInternalSession(fallbackSession);
                if (onChange && (!value || !list.some((s) => s.session_name === value))) {
                  onChange(fallbackSession);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error("Failed to load database academic sessions:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadSessions();

    const handleExternalSessionChange = (e) => {
      if (e.detail && e.detail.session) {
        const newS = e.detail.session;
        setInternalSession(newS);
        if (onChange && value !== undefined && value !== newS) {
          onChange(newS);
        }
      }
    };

    window.addEventListener('cfac_session_changed', handleExternalSessionChange);
    return () => {
      isMounted = false;
      window.removeEventListener('cfac_session_changed', handleExternalSessionChange);
    };
  }, []);

  const handleSelect = (e) => {
    const newSession = e.target.value;
    setInternalSession(newSession);

    if (typeof window !== 'undefined') {
      localStorage.setItem('cfac_selected_session', newSession);
      window.dispatchEvent(
        new CustomEvent('cfac_session_changed', {
          detail: { session: newSession }
        })
      );
    }

    if (onChange) {
      onChange(newSession);
    }
  };

  return (
    <div className={`flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs hover:border-slate-300 transition-colors ${className}`}>
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider select-none">
        Session
      </span>
      <select
        value={activeSession}
        onChange={handleSelect}
        className="text-xs font-bold text-slate-800 bg-transparent outline-none cursor-pointer pr-1"
        title="Switch Academic / Exam Session"
      >
        {sessions.map((s) => (
          <option key={s.session_name} value={s.session_name} className="text-slate-800 font-medium">
            {s.session_name} {s.is_current === 1 ? '(Current)' : s.status === 'Archived' ? '(Archived)' : ''}
          </option>
        ))}
      </select>
    </div>
  );
}
