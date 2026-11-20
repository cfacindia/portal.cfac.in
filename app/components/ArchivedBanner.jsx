"use client";
import React, { useState, useEffect } from 'react';
import { Sparkles, Lock } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'http://localhost:5000/api';

/**
 * Sleek Light Marquee Status Banner
 * Displays a refined horizontal ticker when an Upcoming or Locked session is selected.
 */
export default function ArchivedBanner() {
    const [sessionStatus, setSessionStatus] = useState('Active');
    const [sessionName, setSessionName] = useState('');

    useEffect(() => {
        const current = localStorage.getItem('cfac_selected_session') || '2026';
        setSessionName(current);

        const checkStatus = async (sessName) => {
            let schoolAdmin = null;
            try {
                const stored = localStorage.getItem('cfac_school_admin');
                if (stored) schoolAdmin = JSON.parse(stored);
            } catch (e) {}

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

            fetch(`${API_BASE}/academic-sessions`)
                .then((res) => (res.ok ? res.json() : []))
                .then((sessions) => {
                    if (Array.isArray(sessions)) {
                        const match = sessions.find((s) => s.session_name === sessName);
                        if (match) {
                            setSessionStatus(match.status);
                        } else {
                            setSessionStatus('Active');
                        }
                    }
                })
                .catch(() => {});
        };

        checkStatus(current);

        const listener = (e) => {
            if (e.detail && e.detail.session) {
                setSessionName(e.detail.session);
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

    // Active session has zero intrusion
    if (sessionStatus === 'Active') return null;

    const isLocked = sessionStatus === 'Locked';
    const isUpcoming = sessionStatus === 'Upcoming';

    const messages = isUpcoming
        ? [
            `Advance fee structures & pre-enrollments are active for Session ${sessionName}`,
            `Examination marks entry and progression rosters will unlock once Session 2026 final board results are officially published`,
            `Student Registry & ledger display advance fee collection for ${sessionName}`
        ]
        : [
            `Session ${sessionName} has been finalized and locked by school administration`,
            `Fee modifications, manual invoice assignments, and marks entries are disabled in read-only audit mode`,
            `Historical audit integrity preserved`
        ];

    return (
        <div
            className={`relative w-full h-9 overflow-hidden border-b z-30 flex items-center select-none ${
                isLocked
                    ? 'bg-gradient-to-r from-amber-50 via-amber-50/70 to-amber-50 border-amber-200/80 text-amber-950'
                    : 'bg-gradient-to-r from-indigo-50/90 via-blue-50/60 to-indigo-50/90 border-indigo-200/70 text-slate-800'
            }`}
        >
            {/* Pinned Left Badge */}
            <div
                className={`h-full shrink-0 px-2.5 sm:px-3.5 flex items-center gap-1.5 border-r text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider z-10 ${
                    isLocked
                        ? 'bg-amber-100/80 border-amber-200/80 text-amber-800'
                        : 'bg-indigo-50/95 border-indigo-200/70 text-indigo-700'
                }`}
            >
                {isLocked ? (
                    <>
                        <Lock className="w-3 h-3 text-amber-700 shrink-0" />
                        <span>
                            <span className="hidden sm:inline">Locked </span>
                            {sessionName}
                        </span>
                    </>
                ) : (
                    <>
                        <span className="relative flex h-2 w-2 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600" />
                        </span>
                        <span>
                            <span className="hidden sm:inline">Upcoming </span>
                            {sessionName}
                        </span>
                    </>
                )}
            </div>

            {/* Continuous Marquee Track */}
            <div className="relative flex-1 overflow-hidden h-full flex items-center group cursor-default">
                {/* Soft Edge Fades */}
                <div
                    className={`pointer-events-none absolute inset-y-0 left-0 w-6 sm:w-10 z-10 bg-gradient-to-r ${
                        isLocked ? 'from-amber-50' : 'from-indigo-50'
                    } to-transparent`}
                />
                <div
                    className={`pointer-events-none absolute inset-y-0 right-0 w-6 sm:w-10 z-10 bg-gradient-to-l ${
                        isLocked ? 'from-amber-50' : 'from-indigo-50'
                    } to-transparent`}
                />

                {/* Seamless Sliding Content */}
                <div className="flex w-max animate-saas-marquee group-hover:[animation-play-state:paused]">
                    {[0, 1].map((dupIndex) => (
                        <div key={dupIndex} className="flex shrink-0 items-center">
                            {messages.map((msg, idx) => (
                                <span
                                    key={`${dupIndex}-${idx}`}
                                    className="inline-flex items-center whitespace-nowrap text-[11.5px] sm:text-xs font-medium text-slate-700"
                                >
                                    <span>{msg}</span>
                                    <span
                                        aria-hidden="true"
                                        className={`mx-4 sm:mx-6 select-none ${
                                            isLocked ? 'text-amber-300' : 'text-indigo-300'
                                        }`}
                                    >
                                        •
                                    </span>
                                </span>
                            ))}
                        </div>
                    ))}
                </div>
            </div>

            {/* Pinned Right Status Chip (Desktop only) */}
            <div
                className={`hidden md:flex h-full shrink-0 px-3.5 items-center gap-1.5 border-l text-[10px] font-semibold uppercase tracking-wider z-10 ${
                    isLocked
                        ? 'bg-amber-100/60 border-amber-200/80 text-amber-800'
                        : 'bg-indigo-50/95 border-indigo-200/70 text-indigo-600'
                }`}
            >
                {isLocked ? (
                    <>
                        <Lock className="w-3 h-3" />
                        <span>Read-Only</span>
                    </>
                ) : (
                    <>
                        <Sparkles className="w-3 h-3" />
                        <span>Advance Preview</span>
                    </>
                )}
            </div>

            {/* Self-Contained CSS Animation */}
            <style jsx>{`
                @keyframes saas-marquee {
                    0% {
                        transform: translateX(0%);
                    }
                    100% {
                        transform: translateX(-50%);
                    }
                }
                .animate-saas-marquee {
                    animation: saas-marquee 32s linear infinite;
                    will-change: transform;
                }
                @media (prefers-reduced-motion: reduce) {
                    .animate-saas-marquee {
                        animation: none;
                    }
                }
            `}</style>
        </div>
    );
}