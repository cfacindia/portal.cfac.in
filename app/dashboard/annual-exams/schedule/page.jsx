"use client";
import React, { useState, useEffect, useMemo } from 'react';
import ExamSessionSelector from '../components/ExamSessionSelector';
import {
  MdSearch,
  MdEditCalendar,
  MdOutlineAccessTime,
  MdCheckCircle,
  MdClose,
  MdOutlineDomain,
  MdEventNote,
  MdDeleteOutline,
  MdHistory,
  MdLocationOn,
  MdSchool,
  MdPeople,
  MdRefresh,
  MdWarningAmber,
  MdKeyboardArrowDown,
  MdApartment
} from 'react-icons/md';

const API_BASE = (process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api').replace(/\/+$/, '');

const toDateInputValue = (dateVal) => {
  if (!dateVal) return '';
  const str = String(dateVal).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(dateVal);
  return isNaN(d.getTime()) ? '' : d.toISOString().split('T')[0];
};

const formatDateSafe = (dateVal) => {
  if (!dateVal) return 'Date TBD';
  const ymd = toDateInputValue(dateVal);
  const d = ymd ? new Date(`${ymd}T00:00:00`) : new Date(dateVal);
  return isNaN(d.getTime()) ? 'Date TBD' : d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const parseRescheduleHistory = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

const hasScheduledDate = (item) => Boolean(item?.schedule_id && toDateInputValue(item?.exam_date));

function RescheduleHistoryContent({ history, notes }) {
  return (
    <div className="space-y-2">
      {history.map((entry, i) => (
        <div key={i} className="border-l-2 border-blue-300 pl-3 py-0.5 text-xs">
          <p className="font-semibold text-slate-800">
            {formatDateSafe(entry.previous_date)} &rarr; {formatDateSafe(entry.new_date)}
          </p>
          {entry.reason && <p className="text-slate-600 mt-0.5">{entry.reason}</p>}
          <p className="text-[10px] text-slate-400 mt-0.5">
            {entry.changed_by || 'Admin'}
            {entry.changed_on ? ` • ${formatDateSafe(entry.changed_on)}` : ''}
          </p>
        </div>
      ))}
      {notes && (
        <div className="text-xs text-slate-600 whitespace-pre-line leading-relaxed border-l-2 border-slate-200 pl-3">
          {notes}
        </div>
      )}
    </div>
  );
}

export default function CenterSchedules() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [session, setSession] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });
  const [filterType, setFilterType] = useState('centers'); // Default to 'centers' as requested
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'scheduled' | 'unscheduled' | 'final' | 'estimated'
  const [expandedRowKey, setExpandedRowKey] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [activeSchool, setActiveSchool] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    exam_date: '',
    date_type: 'estimated',
    start_time: '10:00',
    end_time: '13:00',
    reschedule_reason: ''
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetchSchedules(false);
  }, [session]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (confirmRemoveOpen) setConfirmRemoveOpen(false);
        else if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen, confirmRemoveOpen]);

  const fetchSchedules = async (isBackgroundSync = false) => {
    if (isBackgroundSync) setSyncing(true);
    else setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/exam-ops/schedules?session=${encodeURIComponent(session)}`, {
        cache: 'no-store'
      });
      if (res.ok) {
        setSchedules(await res.json());
        if (isBackgroundSync) showToast('Schedules synced successfully.');
      } else {
        setSchedules([]);
      }
    } catch (err) {
      console.error("Failed to load schedules", err);
      showToast('Connection error. Could not load schedules.', 'error');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  const openScheduleModal = (school) => {
    setActiveSchool(school);
    setFormData({
      exam_date: toDateInputValue(school.exam_date),
      date_type: school.date_type || 'estimated',
      start_time: school.start_time || '10:00',
      end_time: school.end_time || '13:00',
      reschedule_reason: ''
    });
    setIsModalOpen(true);
  };

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!formData.exam_date) {
      showToast('Please select a valid exam date.', 'error');
      return;
    }
    setSaving(true);
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

    try {
      const res = await fetch(`${API_BASE}/exam-ops/schedules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(15000),
        body: JSON.stringify({
          is_center: Boolean(activeSchool.is_center),
          center_id: activeSchool.center_id || null,
          school_code: activeSchool.code,
          exam_session: session,
          exam_date: formData.exam_date,
          date_type: formData.date_type,
          start_time: formData.start_time,
          end_time: formData.end_time,
          reschedule_reason: formData.reschedule_reason,
          previous_date: toDateInputValue(activeSchool.exam_date) || null,
          admin_name: currentUser.name || currentUser.full_name || 'Admin'
        })
      });

      if (res.ok) {
        showToast(
          hasScheduledDate(activeSchool)
            ? `Schedule updated for ${activeSchool.name}.`
            : `Exam date scheduled for ${activeSchool.name}.`
        );
        setIsModalOpen(false);
        await fetchSchedules(true);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || 'Failed to save schedule.', 'error');
      }
    } catch (err) {
      console.error('Schedule save error:', err);
      showToast(err.name === 'TimeoutError' ? 'Server timed out. Please try again.' : 'Network error while saving schedule.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const executeRemoveSchedule = async () => {
    if (!activeSchool?.schedule_id) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/exam-ops/schedules/${activeSchool.schedule_id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        showToast(`Schedule removed for ${activeSchool.name}.`);
        setConfirmRemoveOpen(false);
        setIsModalOpen(false);
        await fetchSchedules(true);
      } else {
        showToast('Failed to remove schedule.', 'error');
      }
    } catch (err) {
      showToast('Network error while removing schedule.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Filtered Schedules
  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schedules.filter((s) => {
      const matchesSearch =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.state?.toLowerCase().includes(q) ||
        s.venue_name?.toLowerCase().includes(q) ||
        (s.assigned_schools || []).some(
          (sch) =>
            (sch.name || sch.school_name)?.toLowerCase().includes(q) ||
            (sch.code || sch.school_code)?.toLowerCase().includes(q)
        );

      if (!matchesSearch) return false;

      if (filterType === 'centers' && !s.is_center) return false;
      if (filterType === 'schools' && s.is_center) return false;

      const isScheduled = hasScheduledDate(s);
      if (statusFilter === 'scheduled' && !isScheduled) return false;
      if (statusFilter === 'unscheduled' && isScheduled) return false;
      if (statusFilter === 'final' && (!isScheduled || s.date_type?.toLowerCase() !== 'final')) return false;
      if (statusFilter === 'estimated' && (!isScheduled || s.date_type?.toLowerCase() !== 'estimated')) return false;

      return true;
    });
  }, [schedules, searchQuery, filterType, statusFilter]);

  // Metrics
  const stats = useMemo(() => {
    const scheduled = schedules.filter((s) => hasScheduledDate(s));
    const finalDates = scheduled.filter((s) => s.date_type?.toLowerCase() === 'final').length;
    const estimatedDates = scheduled.length - finalDates;
    const centersCount = schedules.filter((s) => s.is_center).length;
    const schoolsCount = schedules.length - centersCount;

    return {
      total: schedules.length,
      scheduled: scheduled.length,
      pending: schedules.length - scheduled.length,
      finalDates,
      estimatedDates,
      centersCount,
      schoolsCount
    };
  }, [schedules]);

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
            <MdEditCalendar className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Center Schedules
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Assign exam execution dates, confirm timings, and track rescheduling history.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Dynamic Database Session Selector */}
          <ExamSessionSelector value={session} onChange={(s) => setSession(s)} />

          {/* Sync Button */}
          <button
            type="button"
            onClick={() => fetchSchedules(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync Latest Schedules"
          >
            <MdRefresh className={`text-sm ${syncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* UNIFIED KPI & FILTER TOOLBAR */}
      <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Inline KPIs */}
        <div className="flex items-center gap-4 text-xs flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Total:</span>
            <span className="font-bold text-slate-900">{stats.total}</span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Scheduled:</span>
            <span className="font-bold text-blue-600">{stats.scheduled}</span>
            {stats.scheduled > 0 && (
              <span className="text-[11px] text-slate-400">
                ({stats.finalDates} Final, {stats.estimatedDates} Est.)
              </span>
            )}
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Pending:</span>
            <span className={`font-bold ${stats.pending > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {stats.pending}
            </span>
          </div>
        </div>

        {/* Search + Type Filter + Status Filter */}
        <div className="flex items-center gap-2 flex-wrap flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-60">
            <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
            <input
              type="text"
              placeholder="Search centre, school, code, city..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <MdClose className="text-sm" />
              </button>
            )}
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                filterType === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('centers')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                filterType === 'centers' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Centres ({stats.centersCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('schools')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                filterType === 'schools' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Schools ({stats.schoolsCount})
            </button>
          </div>

          {/* Schedule Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="scheduled">Scheduled Only</option>
            <option value="unscheduled">Unscheduled Only</option>
            <option value="final">Final Confirmed</option>
            <option value="estimated">Estimated Only</option>
          </select>
        </div>
      </div>

      {/* SLEEK HORIZONTAL ROSTER LIST */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-16 bg-white border border-slate-200 rounded-xl px-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-slate-200" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="h-3.5 bg-slate-200 rounded w-3/4" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
                <div className="hidden md:flex items-center gap-6">
                  <div className="h-4 w-24 bg-slate-100 rounded" />
                  <div className="h-5 w-24 bg-slate-100 rounded-md" />
                  <div className="h-8 w-24 bg-slate-100 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredSchedules.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto my-8">
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center text-2xl mx-auto mb-3">
              <MdEditCalendar />
            </div>
            <h3 className="text-sm font-bold text-slate-800">No Matching Institutions Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              Try adjusting your search query, institution type, or schedule status filter.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Desktop Column Header */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <div className="col-span-4">Institution / Exam Centre</div>
              <div className="col-span-2">Location & Pool</div>
              <div className="col-span-2">Scheduled Date</div>
              <div className="col-span-2">Exam Timing</div>
              <div className="col-span-2 text-right">Action</div>
            </div>

            {filteredSchedules.map((school, idx) => {
              const rowKey = `${school.is_center ? 'c' : 's'}_${school.center_id || school.code}_${idx}`;
              const assignedSchools = school.assigned_schools || [];
              const rescheduleHistory = parseRescheduleHistory(school.reschedule_history);
              const isScheduled = hasScheduledDate(school);
              const hasHistory = rescheduleHistory.length > 0 || Boolean(school.notes);
              const hasExpandableDetails = assignedSchools.length > 0 || (Boolean(school.schedule_id) && hasHistory);
              const isExpanded = expandedRowKey === rowKey;

              return (
                <div
                  key={rowKey}
                  className={`bg-white rounded-xl border transition-all duration-150 overflow-hidden ${
                    isExpanded
                      ? 'border-blue-300 shadow-sm ring-1 ring-blue-100'
                      : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  {/* HORIZONTAL ROSTER BAR */}
                  <div
                    onClick={() => {
                      if (hasExpandableDetails) {
                        setExpandedRowKey((prev) => (prev === rowKey ? null : rowKey));
                      }
                    }}
                    className={`px-4 py-3 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 transition-colors ${
                      hasExpandableDetails ? 'cursor-pointer select-none' : ''
                    } ${isExpanded ? 'bg-blue-50/30' : 'hover:bg-slate-50/80'}`}
                  >
                    {/* COL 1: Icon/Chevron + Name + Code + Venue */}
                    <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                      {hasExpandableDetails ? (
                        <button
                          type="button"
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                            isExpanded
                              ? 'bg-blue-600 text-white rotate-180'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                          aria-label="Toggle details"
                        >
                          <MdKeyboardArrowDown className="text-lg" />
                        </button>
                      ) : (
                        <div
                          className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                            school.is_center
                              ? 'bg-blue-50 border-blue-200 text-blue-600'
                              : 'bg-slate-50 border-slate-200 text-slate-400'
                          }`}
                        >
                          {school.is_center ? <MdApartment className="text-sm" /> : <MdOutlineDomain className="text-sm" />}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-bold text-slate-900 truncate" title={school.name}>
                            {school.name}
                          </p>
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                            {school.code}
                          </span>
                          {school.is_center && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                              Centre
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {school.venue_name ? `Venue: ${school.venue_name}` : school.city ? `${school.city}${school.state ? `, ${school.state}` : ''}` : 'No venue details'}
                        </p>
                      </div>
                    </div>

                    {/* COL 2: Location & Pool Summary */}
                    <div className="lg:col-span-2 min-w-0">
                      <p className="text-xs font-semibold text-slate-700 truncate flex items-center gap-1">
                        <MdLocationOn className="text-slate-400 text-xs shrink-0" />
                        <span className="truncate">
                          {school.city || 'Unlisted'}
                          {school.state ? `, ${school.state}` : ''}
                        </span>
                      </p>
                      {assignedSchools.length > 0 && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-semibold">
                            <MdSchool className="text-[11px]" /> {assignedSchools.length}
                          </span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            <MdPeople className="text-[11px]" /> {school.total_examees || 0}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* COL 3: Scheduled Date & Status */}
                    <div className="lg:col-span-2 flex items-center gap-2">
                      {isScheduled ? (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-bold text-slate-800 whitespace-nowrap flex items-center gap-1">
                            <MdEventNote className="text-blue-500 text-sm shrink-0" />
                            {formatDateSafe(school.exam_date)}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide border ${
                              school.date_type?.toLowerCase() === 'final'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {school.date_type?.toLowerCase() === 'final' ? 'Final' : 'Est.'}
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[11px] font-semibold border border-amber-200">
                          Unscheduled
                        </span>
                      )}
                    </div>

                    {/* COL 4: Timing */}
                    <div className="lg:col-span-2">
                      {isScheduled ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-600">
                          <MdOutlineAccessTime className="text-slate-400 text-sm shrink-0" />
                          {school.start_time || '10:00'} – {school.end_time || '13:00'}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </div>

                    {/* COL 5: Action */}
                    <div
                      className="lg:col-span-2 flex items-center justify-end gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {hasHistory && (
                        <button
                          type="button"
                          onClick={() => openScheduleModal(school)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Has rescheduling history"
                        >
                          <MdHistory className="text-base" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openScheduleModal(school)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                          isScheduled
                            ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-2xs'
                        }`}
                      >
                        <MdEditCalendar className="text-sm" />
                        <span>{isScheduled ? 'Reschedule' : 'Schedule'}</span>
                      </button>
                    </div>
                  </div>

                  {/* EXPANDED DETAILS DRAWER (PARTICIPATING SCHOOLS & RESCHEDULE HISTORY) */}
                  {isExpanded && hasExpandableDetails && (
                    <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-4 animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {assignedSchools.length > 0 && (
                          <div
                            className={`${
                              hasHistory ? 'lg:col-span-7' : 'lg:col-span-12'
                            } bg-white rounded-xl border border-slate-200 p-4`}
                          >
                            <div className="flex items-center justify-between mb-2.5">
                              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                Participating Schools ({assignedSchools.length})
                              </h4>
                              <span className="text-xs font-bold text-emerald-700">
                                {school.total_examees || 0} Total Examees
                              </span>
                            </div>
                            <div className="max-h-[120px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 content-start">
                              {assignedSchools.map((as, sIdx) => {
                                const sName = as.name || as.school_name;
                                const sCode = as.code || as.school_code;
                                return (
                                  <div
                                    key={sCode || sIdx}
                                    title={`${sName} (${sCode})`}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 min-w-0"
                                  >
                                    <span className="truncate">{sName}</span>
                                    <span className="font-mono text-[10px] font-bold text-slate-500 shrink-0">
                                      {sCode}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {hasHistory && (
                          <div
                            className={`${
                              assignedSchools.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
                            } bg-white rounded-xl border border-slate-200 p-4`}
                          >
                            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                              <MdHistory className="text-sm" /> Rescheduling History
                            </h4>
                            <div className="max-h-[120px] overflow-y-auto">
                              <RescheduleHistoryContent history={rescheduleHistory} notes={school.notes} />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* SLIDE-OVER SCHEDULE / RESCHEDULE DRAWER */}
      {/* ========================================================================= */}
      {isModalOpen && activeSchool && (() => {
        const activeHasDate = hasScheduledDate(activeSchool);
        const activeOldDateStr = toDateInputValue(activeSchool.exam_date);
        const isDateChanged = Boolean(activeHasDate && formData.exam_date && activeOldDateStr && formData.exam_date !== activeOldDateStr);
        const activeHistory = parseRescheduleHistory(activeSchool.reschedule_history);
        const hasDrawerHistory = activeHistory.length > 0 || Boolean(activeSchool.notes);

        return (
        <div className="fixed inset-0 z-[200] flex justify-end">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setIsModalOpen(false)}
          />

          <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {activeHasDate ? 'Reschedule Exam Date' : 'Schedule Exam Date'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Session {session}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="p-5 flex-1 overflow-y-auto space-y-5">
              {/* Target Card */}
              <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                    {activeSchool.is_center ? 'Target Exam Centre' : 'Target Institution'}
                  </span>
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white text-blue-700 border border-blue-200">
                    {activeSchool.code}
                  </span>
                </div>
                <p className="font-bold text-slate-900 text-sm mt-1">{activeSchool.name}</p>
                {activeSchool.city && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeSchool.city}
                    {activeSchool.state ? `, ${activeSchool.state}` : ''}
                  </p>
                )}
              </div>

              {/* Current Schedule Summary */}
              {activeHasDate && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current Schedule</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-bold text-slate-800">
                        {formatDateSafe(activeSchool.exam_date)}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          activeSchool.date_type?.toLowerCase() === 'final'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {activeSchool.date_type?.toLowerCase() === 'final' ? 'Final' : 'Estimated'}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Timing</p>
                    <p className="text-xs font-mono font-bold text-slate-700 mt-1">
                      {activeSchool.start_time || '10:00'} – {activeSchool.end_time || '13:00'}
                    </p>
                  </div>
                </div>
              )}

              {/* Rescheduling History */}
              {hasDrawerHistory && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MdHistory className="text-sm" /> Rescheduling History
                  </h4>
                  <div className="max-h-36 overflow-y-auto">
                    <RescheduleHistoryContent history={activeHistory} notes={activeSchool.notes} />
                  </div>
                </div>
              )}

              {/* Schedule Form */}
              <form id="schedule-form" onSubmit={handleSaveSchedule} className="space-y-4">
                {/* Date Status Cards */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1.5">
                    Date Status <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label
                      className={`p-3 rounded-xl border cursor-pointer select-none transition-all flex items-center gap-2.5 ${
                        formData.date_type === 'estimated'
                          ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-200'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="date_type"
                        value="estimated"
                        checked={formData.date_type === 'estimated'}
                        onChange={(e) => setFormData({ ...formData, date_type: e.target.value })}
                        className="accent-amber-600 w-3.5 h-3.5 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-amber-800 leading-none">Estimated</p>
                        <p className="text-[10px] text-slate-500 mt-1">Tentative date</p>
                      </div>
                    </label>

                    <label
                      className={`p-3 rounded-xl border cursor-pointer select-none transition-all flex items-center gap-2.5 ${
                        formData.date_type === 'final'
                          ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-200'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="date_type"
                        value="final"
                        checked={formData.date_type === 'final'}
                        onChange={(e) => setFormData({ ...formData, date_type: e.target.value })}
                        className="accent-emerald-600 w-3.5 h-3.5 cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-bold text-emerald-800 leading-none">Final Date</p>
                        <p className="text-[10px] text-slate-500 mt-1">Confirmed date</p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Exam Date */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    {activeHasDate ? 'New Exam Date' : 'Exam Date'}{' '}
                    <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <MdEventNote className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                    <input
                      type="date"
                      required
                      value={formData.exam_date}
                      onChange={(e) => setFormData({ ...formData, exam_date: e.target.value })}
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Start & End Time */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Start Time</label>
                    <input
                      type="time"
                      required
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">End Time</label>
                    <input
                      type="time"
                      required
                      value={formData.end_time}
                      onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Reason for Reschedule */}
                {activeHasDate && (
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Reason for Reschedule {isDateChanged && <span className="text-red-500">*</span>}
                    </label>
                    <textarea
                      rows="2"
                      required={isDateChanged}
                      value={formData.reschedule_reason}
                      onChange={(e) => setFormData({ ...formData, reschedule_reason: e.target.value })}
                      placeholder="e.g., Requested by principal, local holiday..."
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                    />
                  </div>
                )}

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2.5">
                  <MdCheckCircle className="text-emerald-500 text-base shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Saving this schedule unlocks examiner assignment and pre-exam workflow checklists for this centre.
                  </p>
                </div>
              </form>
            </div>

            {/* Drawer Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
              {activeSchool.schedule_id ? (
                <button
                  type="button"
                  onClick={() => setConfirmRemoveOpen(true)}
                  disabled={saving}
                  className="px-3.5 py-2 rounded-lg font-semibold text-xs text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors inline-flex items-center gap-1.5"
                >
                  <MdDeleteOutline className="text-base" /> Remove
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg font-semibold text-xs text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
                >
                  Cancel
                </button>
              )}

              <button
                type="submit"
                form="schedule-form"
                disabled={saving}
                className="px-5 py-2 rounded-lg font-semibold text-xs text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Confirm Schedule'}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* REMOVE SCHEDULE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {confirmRemoveOpen && activeSchool && (
        <div className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl mb-3">
                <MdDeleteOutline />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Remove Exam Schedule?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                This will completely clear the scheduled date and timing for{' '}
                <strong className="text-slate-800">{activeSchool.name}</strong>.
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmRemoveOpen(false)}
                disabled={saving}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeRemoveSchedule}
                disabled={saving}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Removing...' : 'Remove Schedule'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}