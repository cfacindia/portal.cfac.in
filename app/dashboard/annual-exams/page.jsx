"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  MdDashboard,
  MdOutlineDomain,
  MdOutlineBadge,
  MdEditCalendar,
  MdPersonAddAlt1,
  MdArrowForwardIos,
  MdFolderShared,
  MdApartment,
  MdPeople,
  MdCheckCircle,
  MdWarningAmber,
  MdRefresh,
  MdClose,
  MdPlaylistAddCheck,
  MdTaskAlt
} from 'react-icons/md';
import ExamSessionSelector from './components/ExamSessionSelector';

export default function AnnualExamsDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [session, setSession] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });
  const [apiOnline, setApiOnline] = useState(true);
  const [lastSynced, setLastSynced] = useState(null);
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState({
    upcomingExams: 0,
    completedCenters: 0,
    totalExaminers: 0,
    activeTasks: 0,
    totalCenters: 0,
    totalExamees: 0
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetchDashboardStats(false);
  }, [session]);

  const fetchDashboardStats = async (isBackgroundSync = false) => {
    if (isBackgroundSync) setSyncing(true);
    else setLoading(true);

    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/stats?session=${session}`);
      if (res.ok) {
        const data = await res.json();
        setStats({
          upcomingExams: data.upcomingExams || 0,
          completedCenters: data.completedCenters || 0,
          totalExaminers: data.totalExaminers || 0,
          activeTasks: data.activeTasks || 0,
          totalCenters: data.totalCenters || 0,
          totalExamees: data.totalExamees || 0
        });
        setApiOnline(true);
        setLastSynced(new Date());
        if (isBackgroundSync) showToast(`Session ${session} stats synced.`);
      } else {
        setApiOnline(false);
        if (!isBackgroundSync) {
          setStats({
            upcomingExams: 0,
            completedCenters: 0,
            totalExaminers: 0,
            activeTasks: 0,
            totalCenters: 0,
            totalExamees: 0
          });
        }
        if (isBackgroundSync) showToast('Could not refresh dashboard metrics.', 'error');
      }
    } catch (err) {
      console.error("Failed to load dashboard stats", err);
      setApiOnline(false);
      if (isBackgroundSync) showToast('Network error syncing dashboard.', 'error');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  // Derived Progress Metrics
  const totalScheduledLoad = useMemo(
    () => (stats.upcomingExams || 0) + (stats.completedCenters || 0),
    [stats.upcomingExams, stats.completedCenters]
  );

  const completionPct = useMemo(() => {
    if (totalScheduledLoad === 0) return 0;
    return Math.min(100, Math.round((stats.completedCenters / totalScheduledLoad) * 100));
  }, [stats.completedCenters, totalScheduledLoad]);

  const kpiCards = [
    {
      title: 'Exam Centres',
      value: stats.totalCenters,
      subtitle: 'Configured venues',
      icon: <MdApartment className="text-lg" />,
      color: 'bg-blue-50 text-blue-600 border-blue-200',
      href: '/dashboard/annual-exams/centers'
    },
    {
      title: 'Examees',
      value: stats.totalExamees,
      subtitle: 'Allotted candidates',
      icon: <MdPeople className="text-lg" />,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      href: '/dashboard/annual-exams/centers'
    },
    {
      title: 'Upcoming',
      value: stats.upcomingExams,
      subtitle: 'Scheduled dates',
      icon: <MdOutlineDomain className="text-lg" />,
      color: 'bg-amber-50 text-amber-600 border-amber-200',
      href: '/dashboard/annual-exams/schedule'
    },
    {
      title: 'Completed',
      value: stats.completedCenters,
      subtitle: 'Finished centres',
      icon: <MdTaskAlt className="text-lg" />,
      color: 'bg-teal-50 text-teal-600 border-teal-200',
      href: null
    },
    {
      title: 'Examiners',
      value: stats.totalExaminers,
      subtitle: 'Active roster',
      icon: <MdOutlineBadge className="text-lg" />,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200',
      href: '/dashboard/annual-exams/examiners'
    },
    {
      title: 'Workflow Tasks',
      value: stats.activeTasks,
      subtitle: 'Checklist rules',
      icon: <MdPlaylistAddCheck className="text-lg" />,
      color: 'bg-slate-100 text-slate-700 border-slate-200',
      href: null
    }
  ];

  const shortcuts = [
    {
      title: 'Exam Centres',
      description: 'Create venues, manage seating capacity, and allot participating schools.',
      badge: `${stats.totalCenters.toLocaleString('en-IN')} Centres`,
      icon: <MdApartment className="text-xl" />,
      iconStyle: 'bg-blue-50 text-blue-600 border-blue-200',
      hoverBorder: 'hover:border-blue-300',
      href: '/dashboard/annual-exams/centers'
    },
    {
      title: 'Center Schedules',
      description: 'Assign estimated or final exam dates, timings, and track reschedules.',
      badge: `${stats.upcomingExams.toLocaleString('en-IN')} Upcoming`,
      icon: <MdEditCalendar className="text-xl" />,
      iconStyle: 'bg-amber-50 text-amber-600 border-amber-200',
      hoverBorder: 'hover:border-amber-300',
      href: '/dashboard/annual-exams/schedule'
    },
    {
      title: 'Examiner Roster',
      description: 'Manage invigilator profiles, centre duty allocations, and honorariums.',
      badge: `${stats.totalExaminers.toLocaleString('en-IN')} Examiners`,
      icon: <MdPersonAddAlt1 className="text-xl" />,
      iconStyle: 'bg-indigo-50 text-indigo-600 border-indigo-200',
      hoverBorder: 'hover:border-indigo-300',
      href: '/dashboard/annual-exams/examiners'
    },
    {
      title: 'Document Vault',
      description: 'Distribute question papers, circulars, and internal operational files.',
      badge: 'Files & Links',
      icon: <MdFolderShared className="text-xl" />,
      iconStyle: 'bg-emerald-50 text-emerald-600 border-emerald-200',
      hoverBorder: 'hover:border-emerald-300',
      href: '/dashboard/annual-exams/documents'
    }
  ];

  return (
    <div className="flex flex-col h-full font-sans bg-[#f8fafc] text-slate-800 absolute inset-0 overflow-hidden">
      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[300] max-w-md px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in slide-in-from-top-3 fade-in duration-200 ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-500'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === 'error' ? (
              <MdWarningAmber className="text-base shrink-0" />
            ) : (
              <MdCheckCircle className="text-base shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 text-white/70 hover:text-white">
              <MdClose className="text-base" />
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
            <MdDashboard className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Annual Operations Command
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Monitor scheduled centres, examinee counts, examiner allocations, and execution progress.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Dynamic Database Session Selector */}
          <ExamSessionSelector value={session} onChange={(s) => setSession(s)} />

          {/* Sync Button */}
          <button
            type="button"
            onClick={() => fetchDashboardStats(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync Latest Metrics"
          >
            <MdRefresh className={`text-sm ${syncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* SCROLLABLE WORKSPACE */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* ROW 1: 6-METRIC KPI STRIP */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {kpiCards.map((card) => (
            <div
              key={card.title}
              onClick={() => card.href && router.push(card.href)}
              className={`bg-white rounded-xl p-4 border border-slate-200 shadow-2xs transition-all flex flex-col justify-between gap-3 ${
                card.href ? 'cursor-pointer hover:border-blue-300 hover:shadow-sm' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">
                  {card.title}
                </span>
                <div className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${card.color}`}>
                  {card.icon}
                </div>
              </div>

              <div>
                {loading ? (
                  <div className="h-7 w-16 bg-slate-200 rounded animate-pulse mb-1" />
                ) : (
                  <p className="text-2xl font-bold text-slate-900 tracking-tight leading-none tabular-nums">
                    {Number(card.value || 0).toLocaleString('en-IN')}
                  </p>
                )}
                <p className="text-[11px] font-medium text-slate-500 mt-1 truncate">{card.subtitle}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ROW 2: OPERATIONAL SHORTCUTS & SESSION TELEMETRY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* LEFT: OPERATIONAL MODULES (2x2 GRID) */}
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div>
                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Operational Modules
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Jump directly into core examination workflows for session {session}.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 flex-1">
              {shortcuts.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => router.push(item.href)}
                  className={`p-4 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200 ${item.hoverBorder} hover:shadow-sm transition-all text-left flex flex-col justify-between gap-3 group`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${item.iconStyle}`}
                    >
                      {item.icon}
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                      {loading ? '—' : item.badge}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between gap-2">
                      <span>{item.title}</span>
                      <MdArrowForwardIos className="text-[11px] text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: SESSION READINESS & TELEMETRY */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    {apiOnline && (
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    )}
                    <span
                      className={`relative inline-flex rounded-full h-2 w-2 ${
                        apiOnline ? 'bg-emerald-500' : 'bg-red-500'
                      }`}
                    />
                  </span>
                  Session Readiness
                </h2>
                <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  {session}
                </span>
              </div>

              {/* Execution Progress Bar */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 mb-3.5">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-600">Centre Execution Progress</span>
                  <span className="font-bold text-slate-900 tabular-nums">{loading ? '—' : `${completionPct}%`}</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {loading
                    ? 'Calculating scheduled progress...'
                    : `${stats.completedCenters} of ${totalScheduledLoad} scheduled centres completed`}
                </p>
              </div>

              {/* Telemetry Rows */}
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">API Connection</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      apiOnline
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {apiOnline ? 'Synchronized' : 'Offline'}
                  </span>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Scheduled Load</span>
                  <span className="font-mono font-bold text-slate-800">
                    {loading ? '—' : `${totalScheduledLoad} Centres`}
                  </span>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Active Checklists</span>
                  <span className="font-mono font-bold text-slate-800">
                    {loading ? '—' : `${stats.activeTasks} Tasks`}
                  </span>
                </div>

                <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">Last Synced</span>
                  <span className="font-mono text-[11px] font-semibold text-slate-600">
                    {lastSynced
                      ? lastSynced.toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit'
                        })
                      : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}