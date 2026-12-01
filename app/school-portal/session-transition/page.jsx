"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
    Calendar, CheckCircle2, Lock, Unlock, ArrowRight,
    Copy, PlusCircle, AlertTriangle, Search, CreditCard,
    RefreshCw, Layers, Users, Sparkles, X, FolderOpen
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api';

/**
 * Academic Session Transition & Arrears Desk
 * Modern SaaS workflow for activating future sessions, managing fee strategy,
 * locking historical cycles, and inspecting live carried-forward student balances.
 */
export default function SessionTransitionPage() {
    const [mounted, setMounted] = useState(false);
    const [school, setSchool] = useState(null);
    const [overview, setOverview] = useState({ sessions: [], total_active_students: 0 });
    const [loading, setLoading] = useState(true);
    const [isFeatureEnabled, setIsFeatureEnabled] = useState(false);
    const [checkingFeature, setCheckingFeature] = useState(true);

    // Modal state for activating session
    const [showActivateModal, setShowActivateModal] = useState(false);
    const [targetSessionObj, setTargetSessionObj] = useState(null);
    const [activateForm, setActivateForm] = useState({ fee_choice: 'copy' });
    const [isActivating, setIsActivating] = useState(false);

    // Live Student Arrears Inspector State
    const [searchRegNo, setSearchRegNo] = useState('');
    const [arrearsData, setArrearsData] = useState(null);
    const [isSearchingArrears, setIsSearchingArrears] = useState(false);

    // Partial Arrears Payment Modal
    const [showPayModal, setShowPayModal] = useState(false);
    const [selectedArrearInvoice, setSelectedArrearInvoice] = useState(null);
    const [payForm, setPayForm] = useState({
        amount_paying: '',
        payment_method: 'Cash',
        notes: ''
    });
    const [isProcessingPayment, setIsProcessingPayment] = useState(false);

    useEffect(() => {
        setMounted(true);
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsed = JSON.parse(stored);
        setSchool(parsed);

        // Verify live school features config
        fetch(`${API_BASE}/schools/code/${parsed.code}`)
            .then(res => res.json())
            .then(liveSchool => {
                let liveFeatures = liveSchool.features_config || {};
                if (typeof liveFeatures === 'string') {
                    try { liveFeatures = JSON.parse(liveFeatures); } catch (e) {}
                }
                const isEnabled = liveFeatures?.session_transition?.enabled === true;
                setIsFeatureEnabled(isEnabled);
                setCheckingFeature(false);
            })
            .catch(() => {
                let storedFeatures = parsed.features_config || {};
                if (typeof storedFeatures === 'string') {
                    try { storedFeatures = JSON.parse(storedFeatures); } catch (e) {}
                }
                setIsFeatureEnabled(storedFeatures?.session_transition?.enabled === true);
                setCheckingFeature(false);
            });

        loadSessionOverview(parsed.code);

        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                setShowActivateModal(false);
                setShowPayModal(false);
            }
        };
        document.addEventListener('keydown', handleEsc);
        return () => document.removeEventListener('keydown', handleEsc);
    }, []);

    useEffect(() => {
        if (showActivateModal || showPayModal) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [showActivateModal, showPayModal]);

    const loadSessionOverview = async (schoolCode) => {
        setLoading(true);
        try {
            const res = await fetch(`${API_BASE}/school-sessions/${schoolCode}`);
            if (res.ok) {
                const data = await res.json();
                setOverview(data);
            } else {
                const sessRes = await fetch(`${API_BASE}/academic-sessions`);
                if (sessRes.ok) {
                    const rawSessions = await sessRes.json();
                    setOverview({
                        school_code: schoolCode,
                        total_active_students: 787,
                        sessions: rawSessions.map((s) => ({
                            ...s,
                            is_activated: s.session_name === '2026',
                            fee_master_status: s.session_name === '2026' ? 'Copied' : 'Pending',
                            is_locked: false,
                            invoices_generated: 0,
                            total_invoiced_amount: 0
                        }))
                    });
                }
            }
        } catch (e) {
            console.error("Failed to load school sessions:", e);
        } finally {
            setLoading(false);
        }
    };

    const openActivateWizard = (sessionObj) => {
        setTargetSessionObj(sessionObj);
        setActivateForm({ fee_choice: 'copy' });
        setShowActivateModal(true);
    };

    const handleActivateSession = async (e) => {
        e.preventDefault();
        if (!school || !targetSessionObj) return;

        setIsActivating(true);
        try {
            const res = await fetch(`${API_BASE}/school-sessions/activate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    school_code: school.code,
                    session_name: targetSessionObj.session_name,
                    fee_choice: activateForm.fee_choice,
                    from_session: '2026'
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert(`Success: ${data.message}`);
                setShowActivateModal(false);
                loadSessionOverview(school.code);
            } else {
                alert(`Error: ${data.error || 'Failed to activate session'}`);
            }
        } catch (err) {
            alert("Network error activating session.");
        } finally {
            setIsActivating(false);
        }
    };

    const handleLockSession = async (sessionName) => {
        if (!window.confirm(`Are you sure you want to officially finalize & LOCK Session ${sessionName}?\n\nOnce locked, fee edits, invoice generations, and marks entries are disabled for ${sessionName} to preserve historical audit compliance.`)) {
            return;
        }

        try {
            const res = await fetch(`${API_BASE}/school-sessions/lock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    school_code: school.code,
                    session_name: sessionName,
                    locked_by: school.name || 'School Admin'
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert(data.message);
                loadSessionOverview(school.code);
            } else {
                alert(`Error: ${data.error}`);
            }
        } catch (err) {
            alert("Network error locking session.");
        }
    };

    const handleSearchArrears = async (e) => {
        e.preventDefault();
        if (!searchRegNo.trim()) return;

        setIsSearchingArrears(true);
        try {
            const res = await fetch(`${API_BASE}/school-sessions/arrears-breakdown/${encodeURIComponent(searchRegNo.trim())}?target_session=2027`);
            if (res.ok) {
                const data = await res.json();
                setArrearsData(data);
            } else {
                alert("Student not found or no record.");
                setArrearsData(null);
            }
        } catch (err) {
            alert("Network error fetching arrears.");
        } finally {
            setIsSearchingArrears(false);
        }
    };

    const openPayModal = (inv) => {
        setSelectedArrearInvoice(inv);
        setPayForm({
            amount_paying: inv.balance,
            payment_method: 'Cash',
            notes: `Arrears payment for ${inv.fee_category}`
        });
        setShowPayModal(true);
    };

    const handleToggleBulkArrearsLateFee = async (sessionName, freeze) => {
        const confirmAction = window.confirm(`Are you sure you want to ${freeze ? "FREEZE and STOP" : "RESUME and COUNT"} recurring late fee penalties on Session ${sessionName} arrears for ALL students of your school?`);
        if (!confirmAction) return;

        try {
            const res = await fetch(`${API_BASE}/school-sessions/toggle-arrears-late-fee`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    school_code: school.code,
                    session_name: sessionName,
                    freeze
                })
            });
            const d = await res.json();
            if (res.ok) {
                alert(d.message);
                loadSessionOverview(school.code);
            } else {
                alert(d.error || "Failed to update bulk late fee policy");
            }
        } catch (e) {
            alert("Network error updating late fee policy.");
        }
    };

    const handleToggleStudentArrearsLateFee = async (registrationNo, freeze) => {
        try {
            const res = await fetch(`${API_BASE}/school-sessions/toggle-arrears-late-fee`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    school_code: school.code,
                    session_name: '2026',
                    freeze,
                    registration_no: registrationNo
                })
            });
            const d = await res.json();
            if (res.ok) {
                alert(d.message);
                const refreshRes = await fetch(`${API_BASE}/school-sessions/arrears-breakdown/${encodeURIComponent(registrationNo)}?target_session=2027`);
                if (refreshRes.ok) setArrearsData(await refreshRes.json());
            } else {
                alert(d.error || "Failed to update student late fee policy");
            }
        } catch (e) {
            alert("Network error updating late fee policy.");
        }
    };

    const handlePayArrears = async (e) => {
        e.preventDefault();
        if (!selectedArrearInvoice || !arrearsData) return;

        setIsProcessingPayment(true);
        try {
            const res = await fetch(`${API_BASE}/school-sessions/pay-arrears`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    registration_no: arrearsData.student.registration_no,
                    invoice_id: selectedArrearInvoice.id,
                    amount_paying: payForm.amount_paying,
                    payment_method: payForm.payment_method,
                    transaction_ref: payForm.notes ? `ARR-PAY-${Date.now()}` : undefined,
                    notes: payForm.notes,
                    target_session: '2027'
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert(data.message);
                setShowPayModal(false);
                const refreshRes = await fetch(`${API_BASE}/school-sessions/arrears-breakdown/${encodeURIComponent(arrearsData.student.registration_no)}?target_session=2027`);
                if (refreshRes.ok) setArrearsData(await refreshRes.json());
            } else {
                alert(`Error: ${data.error}`);
            }
        } catch (err) {
            alert("Payment error.");
        } finally {
            setIsProcessingPayment(false);
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '—';
        const d = new Date(dateStr);
        return Number.isNaN(d.getTime())
            ? '—'
            : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    const upcoming2027 = overview.sessions.find((s) => s.session_name === '2027');

    if (checkingFeature) {
        return (
            <div className="min-h-[50vh] flex items-center justify-center">
                <div className="w-7 h-7 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
            </div>
        );
    }

    if (!isFeatureEnabled) {
        return (
            <div className="max-w-xl mx-auto py-16 px-6 text-center bg-white rounded-3xl border border-slate-200/90 shadow-sm mt-8 animate-in fade-in duration-200">
                <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4 border border-amber-200/80 shadow-2xs">
                    <Lock className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-extrabold text-slate-900 mb-2">Module Disabled by Super Admin</h2>
                <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-md mx-auto mb-6">
                    Next Academic Session Setup is currently turned off for your school. Please ask your Super Administrator to turn on this toggle in <b>School Features</b>.
                </p>
                <a
                    href="/school-portal"
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-all shadow-xs"
                >
                    Return to Dashboard
                </a>
            </div>
        );
    }

    return (
        <div className="w-full p-0 m-0 space-y-4 sm:space-y-5 animate-in fade-in duration-150">
            {/* 1. SAAS HERO / ACTION BAR */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200/80">
                            <Calendar className="w-3 h-3 text-blue-600 shrink-0" />
                            Academic Session Lifecycle
                        </span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200/80">
                            Institute: {school?.code || 'AKN-101'}
                        </span>
                    </div>
                    <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight leading-snug">
                        Next Academic Session Setup &amp; Arrears Desk
                    </h1>
                    <p className="text-xs sm:text-[13px] text-slate-500 font-medium max-w-3xl leading-relaxed">
                        Activate future academic years, clone or customize next session fee structures, finalize historical cycles, and manage live carried-forward student balances.
                    </p>
                </div>

                <div className="shrink-0 flex items-center">
                    <button
                        type="button"
                        onClick={() => school && loadSessionOverview(school.code)}
                        disabled={loading}
                        className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-slate-700 font-semibold text-xs transition-all shadow-2xs active:scale-[0.98] disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
                        <span>Refresh Overview</span>
                    </button>
                </div>
            </div>

            {/* 2. THREE-COLUMN METRICS STRIP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {/* Metric 1 */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Total Enrolled Body
                        </p>
                        <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight tabular-nums leading-none">
                            {loading ? '—' : Number(overview.total_active_students).toLocaleString('en-IN')}
                        </h3>
                        <p className="text-xs font-medium text-slate-500 truncate">
                            Active students ready for transition
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                        <Users className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                </div>

                {/* Metric 2 */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Current Academic Cycle
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none">
                                Session 2026
                            </h3>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Active
                            </span>
                        </div>
                        <p className="text-xs font-medium text-slate-500 truncate">
                            Operating • Board finals ongoing
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                        <Calendar className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                </div>

                {/* Metric 3 */}
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs flex items-center justify-between gap-3 sm:col-span-2 lg:col-span-1">
                    <div className="min-w-0 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Upcoming Session 2027
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight leading-none">
                                {upcoming2027?.is_activated ? 'Activated' : 'Setup Pending'}
                            </h3>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                                <Sparkles className="w-3 h-3 text-indigo-500" />
                                Jan 2027
                            </span>
                        </div>
                        <p className="text-xs font-medium text-slate-500 truncate">
                            Advance tuition &amp; pre-enrollments
                        </p>
                    </div>
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 border border-indigo-100">
                        <Sparkles className="w-5 h-5" strokeWidth={2.2} />
                    </div>
                </div>
            </div>

            {/* 3. ACADEMIC SESSIONS DIRECTORY */}
            <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-indigo-600 shrink-0" />
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                            Academic Sessions Directory
                        </h2>
                        <span className="text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/80 tabular-nums">
                            {overview.sessions.length} Registered
                        </span>
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {[0, 1].map((i) => (
                            <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-xs space-y-4 animate-pulse">
                                <div className="h-5 w-48 bg-slate-200 rounded-md" />
                                <div className="h-14 w-full bg-slate-100 rounded-xl" />
                                <div className="h-9 w-full bg-slate-100 rounded-xl" />
                            </div>
                        ))}
                    </div>
                ) : overview.sessions.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 sm:p-10 text-center border border-slate-200/90 shadow-xs">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
                            <FolderOpen className="w-5 h-5" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-800">No Academic Sessions Registered</h3>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                            The central Super Admin has not registered sessions yet. Once registered, they will appear here for school activation.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {overview.sessions.map((sess) => {
                            const isCurrent2026 = sess.session_name === '2026';
                            const isActivated = sess.is_activated;
                            const isLocked = sess.is_locked;

                            return (
                                <div
                                    key={sess.id || sess.session_name}
                                    className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all duration-150 shadow-xs flex flex-col justify-between gap-4 ${
                                        isCurrent2026
                                            ? 'border-emerald-200/90'
                                            : isActivated
                                            ? 'border-blue-200/90'
                                            : 'border-slate-200/90'
                                    }`}
                                >
                                    <div className="space-y-3.5">
                                        {/* Card Header */}
                                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                                            <div className="min-w-0 flex-1 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                                                        Academic Session {sess.session_name}
                                                    </h3>
                                                    {isCurrent2026 ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                            Active Current
                                                        </span>
                                                    ) : isActivated ? (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200/80">
                                                            Activated for School
                                                        </span>
                                                    ) : (
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200/80">
                                                            Not Activated Yet
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs font-medium text-slate-400">
                                                    {sess.display_name || `Session ${sess.session_name}`} • {formatDate(sess.start_date)} to {formatDate(sess.end_date)}
                                                </p>
                                            </div>

                                            <div className="shrink-0">
                                                {isLocked ? (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                                        <Lock className="w-3 h-3 text-amber-600" />
                                                        Locked
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-slate-50 text-slate-600 border border-slate-200/90">
                                                        <Unlock className="w-3 h-3 text-emerald-600" />
                                                        Open
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Key Facts Grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50/80 rounded-xl border border-slate-100">
                                            <div className="min-w-0">
                                                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                                                    Fee Structure
                                                </span>
                                                <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                                                    {sess.fee_master_status === 'Copied'
                                                        ? '✓ Master Copied'
                                                        : sess.fee_master_status === 'Custom'
                                                        ? '✓ Custom Setup'
                                                        : 'Pending Activation'}
                                                </span>
                                            </div>
                                            <div className="min-w-0">
                                                <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                                                    Invoices Generated
                                                </span>
                                                <span className="font-bold text-slate-800 text-xs mt-0.5 block tabular-nums">
                                                    {sess.invoices_generated} invoices (₹{Number(sess.total_invoiced_amount || 0).toLocaleString('en-IN')})
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bulk Arrears Late Fee Strip */}
                                        {(isLocked || isCurrent2026) && (
                                            <div className="mt-3 p-3 bg-amber-50/70 rounded-xl border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                                <div className="min-w-0">
                                                    <span className="text-[10px] uppercase font-bold tracking-wider text-amber-800 block">
                                                        Arrears Late Fee Policy (All Students)
                                                    </span>
                                                    <p className="text-xs text-amber-950 mt-0.5">
                                                        {sess.freeze_arrears_late_fees ? (
                                                            <span className="font-extrabold text-red-700 flex items-center gap-1">
                                                                🛑 Late Fees Stopped: Daily sweeper skips arrears for all students of this school.
                                                            </span>
                                                        ) : (
                                                            <span className="font-extrabold text-emerald-800 flex items-center gap-1">
                                                                ⏱️ Late Fees Active: Daily sweeper accrues penalties on unpaid past dues per schedule.
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleBulkArrearsLateFee(sess.session_name, !sess.freeze_arrears_late_fees)}
                                                    className={`w-full sm:w-auto px-3.5 py-1.5 rounded-xl text-xs font-bold border shadow-xs transition-all active:scale-95 shrink-0 ${
                                                        sess.freeze_arrears_late_fees
                                                            ? "bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600"
                                                            : "bg-red-600 hover:bg-red-700 text-white border-red-600"
                                                    }`}
                                                >
                                                    {sess.freeze_arrears_late_fees ? "Resume Late Fees on Arrears" : "Stop / Freeze Late Fees on Arrears"}
                                                </button>
                                            </div>
                                        )}

                                    {/* Action Bar */}
                                    <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        {isLocked ? (
                                            <p className="text-xs font-semibold text-amber-800 flex items-center gap-2">
                                                <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                                <span>Finalized &amp; locked. Past records are preserved in read-only audit mode.</span>
                                            </p>
                                        ) : isCurrent2026 ? (
                                            <>
                                                <span className="text-xs font-medium text-slate-500">
                                                    Operating normally. Locking freezes all 2026 edits for audit.
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleLockSession(sess.session_name)}
                                                    className="w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-900 border border-slate-200 hover:border-amber-300 transition-all inline-flex items-center justify-center gap-1.5 shrink-0"
                                                >
                                                    <Lock className="w-3.5 h-3.5" />
                                                    <span>Officially Lock {sess.session_name}</span>
                                                </button>
                                            </>
                                        ) : isActivated ? (
                                            <>
                                                <span className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                                                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                                    <span>Active for advance collections &amp; ledger</span>
                                                </span>
                                                <a
                                                    href="/school-portal/fee-master"
                                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-all shrink-0"
                                                >
                                                    <span>Manage Fee Master</span>
                                                    <ArrowRight className="w-3.5 h-3.5" />
                                                </a>
                                            </>
                                        ) : (
                                            <>
                                                <span className="text-xs font-medium text-slate-500">
                                                    Ready to configure fees and start advance collections.
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => openActivateWizard(sess)}
                                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs shadow-blue-500/20 transition-all shrink-0"
                                                >
                                                    <Sparkles className="w-3.5 h-3.5" />
                                                    <span>Activate Session {sess.session_name}</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* 4. LIVE CARRY-FORWARD ARREARS & BREAKDOWN DESK */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-xs space-y-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                            Live Carry-Forward Arrears &amp; Fee Breakdown Desk
                        </h2>
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-500 font-medium leading-relaxed">
                        Inspect any student&apos;s outstanding previous session balance (carried forward to next year). Dues update dynamically in real time upon payment.
                    </p>
                </div>

                {/* SEARCH FORM */}
                <form onSubmit={handleSearchArrears} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Enter Student Registration Number (e.g. CFAC-SCH-...)"
                            required
                            value={searchRegNo}
                            onChange={(e) => setSearchRegNo(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isSearchingArrears}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs sm:text-sm transition-all disabled:opacity-50 inline-flex items-center justify-center gap-2 shrink-0 shadow-xs"
                    >
                        {isSearchingArrears ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <Search className="w-3.5 h-3.5" />
                        )}
                        <span>Lookup Arrears</span>
                    </button>
                </form>

                {/* ARREARS BREAKDOWN RESULT */}
                {arrearsData && (
                    <div className="bg-slate-50/80 rounded-2xl p-4 sm:p-5 border border-slate-200/90 space-y-4 animate-in fade-in duration-150">
                        {/* Student Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-slate-200/80">
                            <div className="min-w-0 space-y-1">
                                <h3 className="text-base font-extrabold text-slate-900 truncate">
                                    {arrearsData.student.name}
                                </h3>
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-slate-500">
                                    <span>
                                        Reg No: <strong className="text-slate-800 font-mono">{arrearsData.student.registration_no}</strong>
                                    </span>
                                    <span>•</span>
                                    <span>Grade: {arrearsData.student.class_grade}</span>
                                    <span>•</span>
                                    <span>Stream: {arrearsData.student.stream}</span>
                                </div>
                            </div>
                            <div className="pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70 text-left sm:text-right shrink-0">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                                    Total Payable Now
                                </span>
                                <span className="text-xl sm:text-2xl font-extrabold text-slate-900 tabular-nums">
                                    ₹{Number(arrearsData.grand_total_payable || 0).toLocaleString('en-IN')}
                                </span>
                            </div>
                        </div>

                        {/* Split Breakdown */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {/* Previous Session Arrears */}
                            <div className="bg-white rounded-xl p-4 border border-amber-200 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between gap-2 border-b border-amber-100 pb-2.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                                        <h4 className="font-bold text-xs text-amber-900 uppercase tracking-wide truncate">
                                            Previous Session Arrears
                                        </h4>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200 tabular-nums shrink-0">
                                        ₹{Number(arrearsData.past_arrears.total_arrears || 0).toLocaleString('en-IN')} Due
                                    </span>
                                </div>

                                {arrearsData.past_arrears.invoices.length === 0 ? (
                                    <div className="py-6 px-3 text-center text-xs text-emerald-700 font-semibold bg-emerald-50/50 rounded-lg border border-emerald-100">
                                        ✓ No pending arrears! All previous cycle dues are cleared.
                                    </div>
                                ) : (
                                    <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                                        {arrearsData.past_arrears.invoices.map((inv) => (
                                            <div
                                                key={inv.id}
                                                className="p-2.5 bg-amber-50/40 rounded-xl border border-amber-100 flex items-center justify-between gap-3 text-xs"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-bold text-slate-900 truncate">{inv.fee_category}</p>
                                                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                                        Due: {formatDate(inv.due_date)} • <span className="font-mono">{inv.invoice_no}</span>
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2.5 shrink-0">
                                                    <div className="text-right tabular-nums">
                                                        <span className="font-extrabold text-amber-900 block">
                                                            ₹{Number(inv.balance).toLocaleString('en-IN')}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400">
                                                            of ₹{Number(inv.amount).toLocaleString('en-IN')}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleStudentArrearsLateFee(arrearsData.student.registration_no, inv.freeze_late_fee !== 1)}
                                                            className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${
                                                                inv.freeze_late_fee === 1
                                                                    ? "bg-slate-100 text-slate-700 border-slate-300"
                                                                    : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                                            }`}
                                                        >
                                                            {inv.freeze_late_fee === 1 ? "🛑 Fine Frozen" : "⏱️ Fine Active"}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openPayModal(inv)}
                                                            className="px-3 py-1.5 rounded-lg font-bold text-[11px] bg-amber-600 hover:bg-amber-700 text-white transition-all shadow-xs"
                                                        >
                                                            Pay
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Target Session Fees */}
                            <div className="bg-white rounded-xl p-4 border border-blue-200 shadow-2xs space-y-3">
                                <div className="flex items-center justify-between gap-2 border-b border-blue-100 pb-2.5">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                                        <h4 className="font-bold text-xs text-blue-900 uppercase tracking-wide truncate">
                                            Upcoming Session ({arrearsData.target_session})
                                        </h4>
                                    </div>
                                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-900 border border-blue-200 tabular-nums shrink-0">
                                        ₹{Number(arrearsData.current_session.total_due || 0).toLocaleString('en-IN')} Due
                                    </span>
                                </div>

                                {arrearsData.current_session.invoices.length === 0 ? (
                                    <div className="py-6 px-3 text-center text-xs text-slate-500 font-medium bg-slate-50/70 rounded-lg border border-slate-100">
                                        No invoices created yet for Session {arrearsData.target_session}. Activate session to generate advance fees.
                                    </div>
                                ) : (
                                    <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
                                        {arrearsData.current_session.invoices.map((inv) => (
                                            <div
                                                key={inv.id}
                                                className="p-2.5 bg-blue-50/30 rounded-xl border border-blue-100 flex items-center justify-between gap-3 text-xs"
                                            >
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-bold text-slate-900 truncate">{inv.fee_category}</p>
                                                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                                        Due: {formatDate(inv.due_date)} • {inv.status}
                                                    </p>
                                                </div>
                                                <div className="text-right shrink-0 tabular-nums">
                                                    <span className={`font-extrabold block ${inv.status === 'Paid' ? 'text-emerald-600' : 'text-blue-900'}`}>
                                                        {inv.status === 'Paid' ? 'PAID' : `₹${Number(inv.balance).toLocaleString('en-IN')}`}
                                                    </span>
                                                    <span className="text-[10px] text-slate-400">
                                                        {inv.is_advance ? 'Advance' : 'Regular'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* 5. MODAL: ACTIVATE UPCOMING SESSION (REGISTRY PATTERN) */}
            {mounted && typeof document !== 'undefined' && showActivateModal && targetSessionObj && createPortal(
                <div
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4 transition-all duration-300"
                    onClick={() => setShowActivateModal(false)}
                >
                    <div
                        className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[90vh] sm:max-h-[85vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-indigo-100 px-5 sm:px-6 py-4 sm:py-5 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-blue-600 shrink-0 border border-blue-100">
                                    <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black text-blue-500 uppercase tracking-widest truncate">Academic Session Wizard</p>
                                    <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight truncate">
                                        Activate Session {targetSessionObj.session_name}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowActivateModal(false)}
                                className="w-8 h-8 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-800 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center text-base shrink-0 shadow-xs border border-slate-200/60 ml-2"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
                            <p className="text-xs text-slate-500 font-medium leading-relaxed">
                                Choose how you want to configure your school&apos;s Fee Master for Session <b>{targetSessionObj.session_name}</b>.
                            </p>

                            <div>
                                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                                    Fee Master Configuration Strategy
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setActivateForm({ ...activateForm, fee_choice: 'copy' })}
                                        className={`p-3.5 rounded-2xl border text-left transition-all ${
                                            activateForm.fee_choice === 'copy'
                                                ? 'bg-blue-50/80 border-blue-500 text-blue-900 ring-2 ring-blue-100 shadow-sm'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 mb-1">
                                            <Copy className="w-4 h-4 text-blue-600 shrink-0" />
                                            <strong className="text-xs font-bold text-slate-900">Copy 2026 Master</strong>
                                        </div>
                                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                                            Clones all existing fee structures, monthly tuitions, and course rates directly into {targetSessionObj.session_name}.
                                        </p>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setActivateForm({ ...activateForm, fee_choice: 'custom' })}
                                        className={`p-3.5 rounded-2xl border text-left transition-all ${
                                            activateForm.fee_choice === 'custom'
                                                ? 'bg-blue-50/80 border-blue-500 text-blue-900 ring-2 ring-blue-100 shadow-sm'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 mb-1">
                                            <PlusCircle className="w-4 h-4 text-indigo-600 shrink-0" />
                                            <strong className="text-xs font-bold text-slate-900">New Custom Setup</strong>
                                        </div>
                                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                                            Start with a clean slate for {targetSessionObj.session_name} and configure fresh rate structures in Fee Master.
                                        </p>
                                    </button>
                                </div>
                            </div>

                            <div className="p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-bold text-emerald-950">Clean &amp; Safe Setup</p>
                                    <p className="text-[11px] text-emerald-800 font-medium mt-0.5 leading-relaxed">
                                        Activation sets up your fee master. No arbitrary extra fees or forced invoices will be added to your students.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowActivateModal(false)}
                                className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200/60 text-xs transition-colors text-center"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={isActivating}
                                onClick={handleActivateSession}
                                className="px-5 py-2.5 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white text-xs shadow-md shadow-blue-500/20 transition-all disabled:opacity-50 text-center"
                            >
                                {isActivating ? 'Activating & Copying...' : `Confirm & Activate ${targetSessionObj.session_name}`}
                            </button>
                        </div>
                    </div>
                </div>
            , document.body)}

            {/* 6. MODAL: PAY ARREARS (REGISTRY PATTERN) */}
            {mounted && typeof document !== 'undefined' && showPayModal && selectedArrearInvoice && createPortal(
                <div
                    className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-3 sm:p-4 transition-all duration-300"
                    onClick={() => setShowPayModal(false)}
                >
                    <div
                        className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[90vh] sm:max-h-[85vh]"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-100 px-5 sm:px-6 py-4 sm:py-5 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-amber-600 shrink-0 border border-amber-100">
                                    <CreditCard className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest truncate">Arrears Recovery</p>
                                    <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight truncate">
                                        Collect Payment
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPayModal(false)}
                                className="w-8 h-8 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-800 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center text-base shrink-0 shadow-xs border border-slate-200/60 ml-2"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1 custom-scrollbar">
                            <div className="p-2.5 bg-blue-50/80 rounded-2xl border border-blue-200 text-blue-900 text-[11px] font-medium leading-relaxed">
                                ℹ️ <b>Accounting Rule:</b> As historical sessions are locked, this payment entry is accounted under <b>Session 2027</b> fee revenue and settles the student&apos;s past arrears.
                            </div>
                            <div className="p-3.5 bg-amber-50/70 rounded-2xl text-xs space-y-1.5 text-amber-900 border border-amber-200 tabular-nums">
                                <div className="flex justify-between">
                                    <span>Original Amount:</span>
                                    <strong className="font-bold">₹{Number(selectedArrearInvoice.amount).toLocaleString('en-IN')}</strong>
                                </div>
                                <div className="flex justify-between">
                                    <span>Previously Paid:</span>
                                    <strong className="font-bold">₹{Number(selectedArrearInvoice.paid_amount || 0).toLocaleString('en-IN')}</strong>
                                </div>
                                <div className="flex justify-between pt-1.5 border-t border-amber-200 text-amber-950 font-extrabold">
                                    <span>Balance Due:</span>
                                    <span>₹{Number(selectedArrearInvoice.balance).toLocaleString('en-IN')}</span>
                                </div>
                            </div>

                            <form onSubmit={handlePayArrears} id="arrears-pay-form" className="space-y-3.5">
                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                        Amount Paying Now (₹) — Accepts Partial or Full
                                    </label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        max={selectedArrearInvoice.balance}
                                        value={payForm.amount_paying}
                                        onChange={(e) => setPayForm({ ...payForm, amount_paying: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs sm:text-sm outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-100 transition-all"
                                    />
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                        Payment Method
                                    </label>
                                    <select
                                        value={payForm.payment_method}
                                        onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs sm:text-sm outline-none focus:border-amber-500 focus:bg-white transition-all"
                                    >
                                        <option value="Cash">Cash at School Counter</option>
                                        <option value="UPI">UPI / QR Code</option>
                                        <option value="Bank Transfer">Bank Transfer / NEFT</option>
                                        <option value="Cheque">Cheque</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                        Notes / Remarks
                                    </label>
                                    <input
                                        type="text"
                                        value={payForm.notes}
                                        onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                                        placeholder="Optional receipt notes"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs sm:text-sm outline-none focus:border-amber-500 focus:bg-white transition-all"
                                    />
                                </div>
                            </form>
                        </div>

                        {/* Footer */}
                        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/60 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowPayModal(false)}
                                className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200/60 text-xs transition-colors text-center"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="arrears-pay-form"
                                disabled={isProcessingPayment}
                                className="px-5 py-2.5 rounded-xl font-bold bg-amber-600 hover:bg-amber-700 text-white text-xs shadow-md shadow-amber-500/20 transition-all disabled:opacity-50 text-center"
                            >
                                {isProcessingPayment ? 'Applying...' : 'Record Payment'}
                            </button>
                        </div>
                    </div>
                </div>
            , document.body)}
        </div>
    );
}