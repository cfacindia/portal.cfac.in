"use client";
import ExamSessionSelector from '../components/ExamSessionSelector';
import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  MdSearch,
  MdCalendarToday,
  MdOutlineAssignment,
  MdWarningAmber,
  MdCheckCircle,
  MdFilterList,
  MdOutlineAccessTime,
  MdKeyboardArrowDown,
  MdClose,
  MdRefresh,
  MdPerson,
  MdPhone,
  MdLocationOn,
  MdSchool,
  MdApartment,
  MdOutlineSupervisorAccount,
  MdChatBubbleOutline,
  MdPeople,
  MdCheck,
  MdUnfoldMore,
  MdUnfoldLess
} from 'react-icons/md';

// Helper to reliably get local datetime string for input
const getLocalISOString = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

const getPhotoUrl = (url: string | null | undefined) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `https://cfac.in/api/${url.replace(/^\/+/, '')}`;
};

export default function OperationsTracker() {
  // State for fetched data
  const [schedules, setSchedules] = useState<any[]>([]);
  const [examiners, setExaminers] = useState<any[]>([]);
  const [globalTasks, setGlobalTasks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type?: string } | null>(null);

  // Admin Name
  const [adminName, setAdminName] = useState("Admin");

  // View & UI States
  const [activeView, setActiveView] = useState<'timeline' | 'radar'>('timeline');
  const [session, setSession] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });
  const [trackerMode, setTrackerMode] = useState<'schools' | 'centers'>('schools');
  const [dateTab, setDateTab] = useState<'all' | 'final' | 'estimated'>('all');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTaskFilter, setSelectedTaskFilter] = useState('');
  const [radarSearch, setRadarSearch] = useState('');

  // Accordion State (collapsed by default for sleek roster scanning)
  const [expandedTasks, setExpandedTasks] = useState<Record<string, boolean>>({});
  const [allExpanded, setAllExpanded] = useState(false);

  // Examiner Picker Modal State
  const [examinerPickerModal, setExaminerPickerModal] = useState<{
    open: boolean;
    scheduleId: any;
    centerId: any;
    schoolCode: any;
    title: string;
    code: string;
    currentExaminerId: any;
    currentExaminers?: any[];
  } | null>(null);
  const [examinerSearch, setExaminerSearch] = useState('');

  // Other Modal States
  const [taskModal, setTaskModal] = useState<{
    scheduleId: any;
    schoolCode: any;
    taskName: string;
    date: string;
    remark: string;
  } | null>(null);

  const [taskDetailsModal, setTaskDetailsModal] = useState<{
    scheduleId: any;
    schoolCode: any;
    taskName: string;
    taskData: any;
  } | null>(null);

  const [schoolTimelineModal, setSchoolTimelineModal] = useState<{
    scheduleId: any;
    schoolCode: any;
    centerId: any;
    schoolName: string;
  } | null>(null);

  const [breakdownModal, setBreakdownModal] = useState<{
    open: boolean;
    title: string;
    breakdown: Record<string, number>;
    total: number;
  }>({ open: false, title: '', breakdown: {}, total: 0 });

  const [newNote, setNewNote] = useState({ text: '', date: '' });

  // Infinite Scroll State
  const [visibleLimit, setVisibleLimit] = useState(25);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const showToast = (message: string, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // 1. Data Fetch Logic
  const fetchMasterData = async (isBackgroundSync = false, mode = trackerMode, currentSession = session) => {
    if (!isBackgroundSync) setIsLoading(true);
    else setIsSyncing(true);

    try {
      const taskTypeQuery = mode === 'centers' ? 'center' : 'school';
      const [tasksRes, examinersRes, schedulesRes] = await Promise.all([
        fetch(`https://cfac.in/api/exam-ops/tracker/tasks?type=${taskTypeQuery}`),
        fetch('https://cfac.in/api/exam-ops/tracker/examiners'),
        fetch(`https://cfac.in/api/exam-ops/tracker/schedules?session=${currentSession}&view=${mode}`)
      ]);

      if (tasksRes.ok) {
        const tasks = await tasksRes.json();
        // Strictly show centre tasks in centre view, school tasks in school view
        const scopedTasks = mode === 'centers' 
          ? tasks.filter((t: any) => t.is_global === 1 || t.is_global === true || t.task_type === 'global' || t.task_type === 'center') 
          : tasks.filter((t: any) => t.is_global === 1 || t.is_global === true || t.task_type === 'global' || t.task_type !== 'center');
        setGlobalTasks(scopedTasks);
        if (scopedTasks.length > 0) {
          setSelectedTaskFilter((prev) => scopedTasks.some((t: any) => t.task_name === prev) ? prev : scopedTasks[0].task_name);
        }
      }
      if (examinersRes.ok) setExaminers(await examinersRes.json());
      if (schedulesRes.ok) setSchedules(await schedulesRes.json());

      if (isBackgroundSync) showToast("Data synced successfully.");
    } catch (error) {
      console.error("Failed to fetch tracking data:", error);
      showToast("Connection error. Could not sync data.", "error");
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
    }
  };

  const handleSwitchTrackerMode = (newMode: 'schools' | 'centers') => {
    if (newMode === trackerMode) return;
    setTrackerMode(newMode);
    setVisibleLimit(25);
    setExpandedTasks({});
    setAllExpanded(false);
    fetchMasterData(false, newMode);
  };

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    const realName = currentUser.name || currentUser.full_name || 'Admin';
    setAdminName(realName);
  }, []);

  useEffect(() => {
    fetchMasterData(false, trackerMode, session);
  }, [session]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
    const isAnyModalOpen = !!(
      taskModal ||
      taskDetailsModal ||
      schoolTimelineModal ||
      examinerPickerModal ||
      breakdownModal.open
    );
    document.body.style.overflow = isAnyModalOpen ? 'hidden' : 'unset';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [taskModal, taskDetailsModal, schoolTimelineModal, examinerPickerModal, breakdownModal]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (examinerPickerModal) setExaminerPickerModal(null);
        if (taskModal) setTaskModal(null);
        if (taskDetailsModal) setTaskDetailsModal(null);
        if (schoolTimelineModal) setSchoolTimelineModal(null);
        if (breakdownModal.open) setBreakdownModal({ open: false, title: '', breakdown: {}, total: 0 });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [examinerPickerModal, taskModal, taskDetailsModal, schoolTimelineModal, breakdownModal]);

  const handleScroll = (e: any) => {
    const { scrollTop, clientHeight, scrollHeight } = e.target;
    if (scrollHeight - scrollTop <= clientHeight + 150) {
      setVisibleLimit((prev) => Math.min(prev + 15, schedules.length));
    }
  };

  const handleTaskClick = (
    scheduleId: any,
    schoolCode: any,
    taskName: string,
    isCurrentlyCompleted: boolean,
    taskData: any
  ) => {
    if (isCurrentlyCompleted) {
      setTaskDetailsModal({ scheduleId, schoolCode, taskName, taskData });
    } else {
      setTaskModal({ scheduleId, schoolCode, taskName, date: getLocalISOString(), remark: '' });
    }
  };

  // 2. Update Task Status
  const executeTaskToggle = async (
    scheduleId: any,
    schoolCode: any,
    taskName: string,
    isCompleted: boolean,
    completionDate?: string | null,
    remark = ''
  ) => {
    const finalDate = completionDate ? new Date(completionDate).toISOString() : new Date().toISOString();

    try {
      const response = await fetch(`https://cfac.in/api/exam-ops/tracker/schedules/${scheduleId || 'direct'}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskName,
          isCompleted,
          adminName,
          completionDate,
          remark,
          school_code: schoolCode,
          session: session
        })
      });

      if (response.ok) {
        setSchedules((prev) =>
          prev.map((sch) => {
            const isMatch =
              (scheduleId && sch.schedule_id === scheduleId) || (schoolCode && sch.school_code === schoolCode);
            if (isMatch) {
              const newOps = JSON.parse(JSON.stringify(sch.operations_data || {}));
              if (!newOps.tasks_status) newOps.tasks_status = {};

              if (!isCompleted) {
                delete newOps.tasks_status[taskName];
              } else {
                newOps.tasks_status[taskName] = {
                  completed: true,
                  completedBy: adminName,
                  completedAt: finalDate,
                  remark: remark
                };
              }
              return { ...sch, operations_data: newOps };
            }
            return sch;
          })
        );
        showToast(`Task ${isCompleted ? 'marked completed' : 'unmarked'} successfully.`);
      } else {
        showToast("Failed to update task on server.", "error");
      }
    } catch (error) {
      showToast("Network error. Please check your connection.", "error");
    }
  };

  // 3. Add Conversation Note / Remark
  const addSchoolNote = async () => {
    if (!newNote.text.trim() || !schoolTimelineModal) return;
    const textToSave = newNote.text.trim();
    const dateToSave = new Date(newNote.date).toISOString();
    const { scheduleId, schoolCode, centerId } = schoolTimelineModal;

    try {
      const targetId = scheduleId || 'direct';
      const response = await fetch(`https://cfac.in/api/exam-ops/tracker/schedules/${targetId}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSave,
          date: dateToSave,
          adminName,
          school_code: schoolCode,
          center_id: centerId,
          session: session
        })
      });

      if (response.ok) {
        const data = await response.json();
        const updatedConvs = data.conversations || [];

        setSchedules((prev) =>
          prev.map((sch) => {
            const isMatch =
              (scheduleId && sch.schedule_id === scheduleId) ||
              (schoolCode && sch.school_code === schoolCode) ||
              (centerId && sch.center_id === centerId);
            if (isMatch) {
              const currentOps = sch.operations_data || {};
              return {
                ...sch,
                schedule_id: data.schedule_id || sch.schedule_id,
                operations_data: {
                  ...currentOps,
                  conversations: updatedConvs
                }
              };
            }
            return sch;
          })
        );

        setNewNote({ text: '', date: getLocalISOString() });
        showToast("Remark added successfully.");
      } else {
        showToast("Failed to save remark.", "error");
      }
    } catch (error) {
      showToast("Network error while saving remark.", "error");
    }
  };

  // 4. Assign / Toggle Examiner (Supports Multiple Examiners for a Centre)
  const handleSelectExaminer = async (examinerId: number | null, actionType: 'toggle' | 'remove' | 'set' = 'toggle') => {
    if (!examinerPickerModal) return;
    const { scheduleId, centerId, schoolCode } = examinerPickerModal;
    const ex = examinerId ? examiners.find((e) => e.id === examinerId) : null;

    try {
      const response = await fetch(`https://cfac.in/api/exam-ops/tracker/schedules/${scheduleId || 'new'}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examinerId,
          action: actionType,
          center_id: centerId,
          school_code: schoolCode,
          session: session
        })
      });

      if (response.ok) {
        const data = await response.json();

        setSchedules((prev) =>
          prev.map((sch) => {
            const matches =
              (scheduleId && sch.schedule_id === scheduleId) ||
              (centerId && sch.center_id === centerId) ||
              (schoolCode && sch.school_code === schoolCode);

            if (matches) {
              let updatedExaminers = Array.isArray(sch.assigned_examiners) ? [...sch.assigned_examiners] : [];

              if (examinerId) {
                const existingIdx = updatedExaminers.findIndex((e: any) => e.examiner_id === examinerId);
                if (actionType === 'remove' || (actionType === 'toggle' && existingIdx >= 0)) {
                  if (existingIdx >= 0) updatedExaminers.splice(existingIdx, 1);
                } else if (existingIdx === -1 && ex) {
                  updatedExaminers.push({
                    examiner_id: ex.id,
                    examiner_name: ex.full_name,
                    examiner_phone: ex.phone,
                    examiner_photo: ex.photo_url
                  });
                }
              } else {
                updatedExaminers = [];
              }

              const primaryEx = updatedExaminers[0] || null;
              const joinedNames = updatedExaminers.map((e: any) => e.examiner_name).join(', ') || null;

              return {
                ...sch,
                schedule_id: data.schedule_id || sch.schedule_id,
                assigned_examiner_id: primaryEx ? primaryEx.examiner_id : null,
                assigned_examiner_name: joinedNames,
                assigned_examiner_phone: primaryEx ? primaryEx.examiner_phone : null,
                assigned_examiner_photo: primaryEx ? primaryEx.examiner_photo : null,
                assigned_examiners: updatedExaminers
              };
            }
            return sch;
          })
        );

        // Update modal state so it reflects immediately without closing
        setExaminerPickerModal((prev) => {
          if (!prev) return null;
          let currentList = prev.currentExaminers ? [...prev.currentExaminers] : [];
          if (examinerId) {
            const idx = currentList.findIndex((e: any) => e.examiner_id === examinerId || e.id === examinerId);
            if (actionType === 'remove' || (actionType === 'toggle' && idx >= 0)) {
              if (idx >= 0) currentList.splice(idx, 1);
            } else if (idx === -1 && ex) {
              currentList.push({
                examiner_id: ex.id,
                id: ex.id,
                examiner_name: ex.full_name,
                full_name: ex.full_name,
                phone: ex.phone,
                photo_url: ex.photo_url
              });
            }
          } else {
            currentList = [];
          }
          return {
            ...prev,
            scheduleId: data.schedule_id || prev.scheduleId,
            currentExaminers: currentList,
            currentExaminerId: currentList[0]?.examiner_id || currentList[0]?.id || null
          };
        });

        showToast(actionType === 'remove' ? 'Examiner removed from centre.' : 'Examiners updated for centre.');
      } else {
        showToast("Failed to update examiner assignment.", "error");
      }
    } catch (error) {
      showToast("Network error while assigning examiner.", "error");
    }
  };

  const toggleAccordion = (key: string) => {
    setExpandedTasks((prev) => {
      const current = prev[key] !== undefined ? prev[key] : allExpanded;
      return { ...prev, [key]: !current };
    });
  };

  const handleToggleExpandAll = () => {
    const next = !allExpanded;
    setAllExpanded(next);
    setExpandedTasks({});
  };

  const isUrgent = (dateString: string | null, opsData: any, schoolTasksLength: number) => {
    if (!dateString) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const examDate = new Date(dateString);
    examDate.setHours(0, 0, 0, 0);
    const daysDiff = (examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
    const completedCount = Object.keys(opsData?.tasks_status || {}).length;

    return daysDiff >= 0 && daysDiff <= 7 && completedCount < schoolTasksLength;
  };

  // Filtered Schedules
  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schedules;
    return schedules.filter(
      (s) =>
        s.school_name?.toLowerCase().includes(q) ||
        s.school_code?.toLowerCase().includes(q) ||
        s.venue_name?.toLowerCase().includes(q) ||
        s.center_name?.toLowerCase().includes(q) ||
        s.center_code?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        (s.assigned_schools || []).some(
          (sch: any) => sch.school_name?.toLowerCase().includes(q) || sch.school_code?.toLowerCase().includes(q)
        )
    );
  }, [schedules, searchQuery]);

  const tabFilteredSchedules = useMemo(() => {
    if (dateTab === 'all') return filteredSchedules;
    return filteredSchedules.filter((s) => (s.date_type || 'estimated').toLowerCase() === dateTab.toLowerCase());
  }, [filteredSchedules, dateTab]);

  const estimatedCount = useMemo(
    () => filteredSchedules.filter((s) => (s.date_type || 'estimated').toLowerCase() === 'estimated').length,
    [filteredSchedules]
  );
  const finalCount = useMemo(
    () => filteredSchedules.filter((s) => s.date_type?.toLowerCase() === 'final').length,
    [filteredSchedules]
  );

  // KPI Summary Stats
  const kpiStats = useMemo(() => {
    let urgent = 0;
    let unassignedExaminers = 0;
    schedules.forEach((sch) => {
      const schoolTasks = globalTasks.filter((task) => {
        if (task.is_global === 1 || task.is_global === true || task.task_type === 'global') return true;
        if (trackerMode === 'centers') {
          return task.task_type === 'center' && (task.target_center_code === 'ALL' || task.target_center_code === sch.center_code || task.target_center_code === sch.school_code);
        }
        return task.task_type !== 'center' && (task.target_school_code === 'ALL' || task.target_school_code === sch.school_code);
      });
      if (isUrgent(sch.exam_date, sch.operations_data, schoolTasks.length)) urgent++;
      if (!sch.assigned_examiner_id && !sch.assigned_examiner_name) unassignedExaminers++;
    });
    return { urgent, unassignedExaminers };
  }, [schedules, globalTasks]);

  const groupedSchedules = useMemo(() => {
    const visibleData = tabFilteredSchedules.slice(0, visibleLimit);
    return visibleData.reduce((acc: Record<string, any[]>, sch) => {
      const date = sch.exam_date ? new Date(sch.exam_date) : null;
      const monthYear =
        date && !isNaN(date.getTime())
          ? date.toLocaleString('default', { month: 'long', year: 'numeric' })
          : 'Unscheduled / TBD';

      if (!acc[monthYear]) acc[monthYear] = [];
      acc[monthYear].push(sch);
      return acc;
    }, {});
  }, [tabFilteredSchedules, visibleLimit]);

  const sortedMonths = useMemo(() => {
    return Object.keys(groupedSchedules).sort((a, b) => {
      if (a === 'Unscheduled / TBD') return 1;
      if (b === 'Unscheduled / TBD') return -1;
      return new Date(a).getTime() - new Date(b).getTime();
    });
  }, [groupedSchedules]);

  // Filtered Examiners for Picker Modal
  const filteredExaminersList = useMemo(() => {
    const q = examinerSearch.toLowerCase().trim();
    if (!q) return examiners;
    return examiners.filter(
      (e) =>
        e.full_name?.toLowerCase().includes(q) ||
        e.phone?.includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.qualifications?.toLowerCase().includes(q)
    );
  }, [examiners, examinerSearch]);

  // Radar Data
  const activeRadarTask = globalTasks.find((t) => t.task_name === selectedTaskFilter);
  const relevantSchedulesForRadar = useMemo(() => {
    const q = radarSearch.trim().toLowerCase();
    return schedules.filter((sch) => {
      if (!activeRadarTask) return false;
      const applies =
        activeRadarTask.is_global === 1 ||
        activeRadarTask.is_global === true ||
        activeRadarTask.target_school_code === 'ALL' ||
        activeRadarTask.target_school_code === sch.school_code;
      if (!applies) return false;
      if (!q) return true;
      return sch.school_name?.toLowerCase().includes(q) || sch.school_code?.toLowerCase().includes(q);
    });
  }, [schedules, activeRadarTask, radarSearch]);

  const radarPending = useMemo(
    () => relevantSchedulesForRadar.filter((s) => !s.operations_data?.tasks_status?.[selectedTaskFilter]),
    [relevantSchedulesForRadar, selectedTaskFilter]
  );

  const radarCompleted = useMemo(
    () => relevantSchedulesForRadar.filter((s) => !!s.operations_data?.tasks_status?.[selectedTaskFilter]),
    [relevantSchedulesForRadar, selectedTaskFilter]
  );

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
            <span className="font-semibold">{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 text-white/70 hover:text-white">
              <MdClose className="text-base" />
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
            <MdOutlineAssignment className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Execution Tracker
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Monitor operational checklists, invigilator assignments, and remarks across schools and centres.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* School-Wise vs Centre-Wise Toggle */}
          <ExamSessionSelector value={session} onChange={(s: string) => setSession(s)} />

          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => handleSwitchTrackerMode('schools')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                trackerMode === 'schools'
                  ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MdSchool className="text-sm" /> School-Wise
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTrackerMode('centers')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                trackerMode === 'centers'
                  ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MdApartment className="text-sm" /> Centre-Wise
            </button>
          </div>

          {/* Timeline vs Task Radar Toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
            <button
              type="button"
              onClick={() => setActiveView('timeline')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeView === 'timeline'
                  ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MdCalendarToday className="text-xs" /> Timeline
            </button>
            <button
              type="button"
              onClick={() => setActiveView('radar')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeView === 'radar'
                  ? 'bg-white text-blue-700 shadow-2xs border border-slate-200/70'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MdFilterList className="text-sm" /> Task Radar
            </button>
          </div>

          {/* Sync Button */}
          <button
            type="button"
            onClick={() => fetchMasterData(true)}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync Latest Data"
          >
            <MdRefresh className={`text-sm ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {/* UNIFIED KPI & FILTER TOOLBAR (Shown in Timeline View) */}
      {activeView === 'timeline' && (
        <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Compact Inline KPIs */}
          <div className="flex items-center gap-4 text-xs flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">
                {trackerMode === 'schools' ? 'Schools:' : 'Centres:'}
              </span>
              <span className="font-bold text-slate-900">{schedules.length}</span>
            </div>
            <span className="h-3.5 w-px bg-slate-300" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Urgent:</span>
              <span className={`font-bold ${kpiStats.urgent > 0 ? 'text-red-600' : 'text-slate-700'}`}>
                {kpiStats.urgent}
              </span>
            </div>
            <span className="h-3.5 w-px bg-slate-300" />
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">No Examiner:</span>
              <span
                className={`font-bold ${kpiStats.unassignedExaminers > 0 ? 'text-amber-600' : 'text-emerald-600'}`}
              >
                {kpiStats.unassignedExaminers}
              </span>
            </div>
          </div>

          {/* Search + Date Tabs + Expand All */}
          <div className="flex items-center gap-2 flex-wrap flex-1 sm:flex-initial justify-end">
            <div className="relative w-full sm:w-60">
              <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
              <input
                type="text"
                placeholder={
                  trackerMode === 'schools' ? 'Search school, centre, code...' : 'Search centre, venue, code...'
                }
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500 transition-colors"
              />
              {searchInput && (
                <button
                  onClick={() => {
                    setSearchInput('');
                    setSearchQuery('');
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <MdClose className="text-sm" />
                </button>
              )}
            </div>

            {/* Date Type Filter Pills */}
            <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
              <button
                type="button"
                onClick={() => setDateTab('all')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  dateTab === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                All ({filteredSchedules.length})
              </button>
              <button
                type="button"
                onClick={() => setDateTab('estimated')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  dateTab === 'estimated' ? 'bg-amber-100 text-amber-800' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Est. ({estimatedCount})
              </button>
              <button
                type="button"
                onClick={() => setDateTab('final')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  dateTab === 'final' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Final ({finalCount})
              </button>
            </div>

            {/* Expand / Collapse All */}
            <button
              type="button"
              onClick={handleToggleExpandAll}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 transition-colors whitespace-nowrap"
              title={allExpanded ? 'Collapse all checklists' : 'Expand all checklists'}
            >
              {allExpanded ? <MdUnfoldLess className="text-sm" /> : <MdUnfoldMore className="text-sm" />}
              <span className="hidden md:inline">{allExpanded ? 'Collapse All' : 'Expand All'}</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div
        className={`flex-1 relative w-full ${
          activeView === 'timeline' ? 'overflow-y-auto' : 'overflow-hidden flex flex-col'
        }`}
        onScroll={activeView === 'timeline' ? handleScroll : undefined}
        ref={scrollContainerRef}
      >
        {/* LOADING SKELETONS */}
        {isLoading ? (
          <div className="px-5 py-4 space-y-2.5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-16 bg-white border border-slate-200 rounded-xl px-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-7 h-7 rounded-lg bg-slate-200" />
                  <div className="space-y-2 flex-1 max-w-sm">
                    <div className="h-3.5 bg-slate-200 rounded w-2/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
                <div className="hidden md:flex items-center gap-6">
                  <div className="h-4 w-24 bg-slate-100 rounded" />
                  <div className="h-4 w-28 bg-slate-100 rounded" />
                  <div className="h-7 w-28 bg-slate-100 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : activeView === 'timeline' ? (
          /* ================= TIMELINE ROSTER VIEW ================= */
          <div className="px-5 py-4 pb-24 space-y-5">
            {sortedMonths.length === 0 ? (
              <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto my-8">
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center text-2xl mx-auto mb-3">
                  <MdOutlineAssignment />
                </div>
                <h3 className="text-sm font-bold text-slate-800">No Matching Entries Found</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Try switching between All, Estimated, or Final dates, or clear your search filter.
                </p>
              </div>
            ) : (
              sortedMonths.map((month) => (
                <div key={month} className="space-y-2">
                  {/* Month Section Divider */}
                  <div className="flex items-center gap-3 pt-1 pb-0.5">
                    <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">{month}</span>
                    <div className="h-px bg-slate-200 flex-1" />
                    <span className="text-[11px] font-semibold text-slate-400">
                      {groupedSchedules[month].length} {trackerMode === 'schools' ? 'Schools' : 'Centres'}
                    </span>
                  </div>

                  {/* Desktop Column Header */}
                  <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <div className="col-span-4">
                      {trackerMode === 'schools' ? 'School & Allotted Centre' : 'Exam Centre & Venue'}
                    </div>
                    <div className="col-span-2">Date & Examees</div>
                    <div className="col-span-2">Checklist Progress</div>
                    <div className="col-span-2">Examiner</div>
                    <div className="col-span-2 text-right">Actions</div>
                  </div>

                  {/* Sleek Horizontal Bars */}
                  <div className="space-y-2">
                    {groupedSchedules[month].map((sch, schIdx) => {
                      const status = sch.operations_data?.tasks_status || {};
                      const convs = sch.operations_data?.conversations || [];
                      const schoolTasks = globalTasks.filter((task) => {
                        if (task.is_global === 1 || task.is_global === true || task.task_type === 'global') return true;
                        if (trackerMode === 'centers') {
                          return task.task_type === 'center' && (task.target_center_code === 'ALL' || task.target_center_code === sch.center_code || task.target_center_code === sch.school_code);
                        }
                        return task.task_type !== 'center' && (task.target_school_code === 'ALL' || task.target_school_code === sch.school_code);
                      });
                      const completedTasksCount = schoolTasks.filter((task) => status[task.task_name]?.completed).length;
                      const progressPct =
                        schoolTasks.length > 0 ? Math.round((completedTasksCount / schoolTasks.length) * 100) : 0;

                      const assignedEx =
                        examiners.find((e) => e.id === sch.assigned_examiner_id) ||
                        (sch.assigned_examiner_name
                          ? {
                              id: sch.assigned_examiner_id,
                              full_name: sch.assigned_examiner_name,
                              phone: sch.assigned_examiner_phone,
                              photo_url: sch.assigned_examiner_photo
                            }
                          : null);

                      const rowKey = `${sch.school_code}_${sch.schedule_id || schIdx}`;
                      const isAccordionOpen =
                        expandedTasks[rowKey] !== undefined ? expandedTasks[rowKey] : allExpanded;
                      const urgent = isUrgent(sch.exam_date, sch.operations_data, schoolTasks.length);
                      const exPhoto = getPhotoUrl(assignedEx?.photo_url);

                      return (
                        <div
                          key={rowKey}
                          className={`bg-white rounded-xl border transition-all duration-150 overflow-hidden ${
                            urgent
                              ? 'border-red-300 ring-1 ring-red-100'
                              : isAccordionOpen
                              ? 'border-blue-300 shadow-sm ring-1 ring-blue-100'
                              : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                          }`}
                        >
                          {/* HORIZONTAL ROSTER BAR */}
                          <div
                            onClick={() => toggleAccordion(rowKey)}
                            className={`px-4 py-3 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 cursor-pointer select-none transition-colors ${
                              urgent
                                ? 'bg-red-50/30 hover:bg-red-50/50'
                                : isAccordionOpen
                                ? 'bg-blue-50/30'
                                : 'hover:bg-slate-50/80'
                            }`}
                          >
                            {/* COL 1: Chevron + Title + Code + Centre/Venue */}
                            <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                              <button
                                type="button"
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                                  isAccordionOpen
                                    ? 'bg-blue-600 text-white rotate-180'
                                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                                }`}
                                aria-label="Toggle checklist"
                              >
                                <MdKeyboardArrowDown className="text-lg" />
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <h3 className="text-sm font-bold text-slate-900 truncate" title={sch.school_name}>
                                    {sch.school_name}
                                  </h3>
                                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                                    {sch.school_code}
                                  </span>
                                  {urgent && (
                                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold uppercase shrink-0">
                                      <MdWarningAmber className="text-xs" /> Urgent
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 truncate">
                                  {trackerMode === 'schools' ? (
                                    sch.center_name ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 truncate">
                                        <MdApartment className="text-xs shrink-0" />
                                        <span className="truncate">
                                          {sch.center_name} ({sch.center_code})
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                                        <MdWarningAmber className="text-xs shrink-0" /> Independent / Unallotted
                                      </span>
                                    )
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 truncate">
                                      <MdLocationOn className="text-slate-400 text-xs shrink-0" />
                                      <span className="truncate">
                                        {sch.venue_name || sch.school_name}
                                        {sch.city ? ` • ${sch.city}` : ''}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* COL 2: Date & Examees */}
                            <div
                              className="lg:col-span-2 flex items-center gap-2 flex-wrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${
                                  sch.date_type?.toLowerCase() === 'final'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                }`}
                              >
                                <MdCalendarToday className="text-[11px]" />
                                {sch.exam_date
                                  ? new Date(sch.exam_date).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short'
                                    })
                                  : 'TBD'}
                              </span>

                              {sch.total_examees !== undefined && sch.total_examees > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBreakdownModal({
                                      open: true,
                                      title: `${sch.school_name} — Course Breakdown`,
                                      breakdown: sch.course_breakdown || {},
                                      total: sch.total_examees
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold transition-colors whitespace-nowrap"
                                  title="View course-wise examinee breakdown"
                                >
                                  <MdPeople className="text-xs" /> {sch.total_examees}
                                </button>
                              )}

                              {trackerMode === 'centers' && sch.assigned_schools && sch.assigned_schools.length > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold whitespace-nowrap">
                                  <MdSchool className="text-xs" /> {sch.assigned_schools.length}
                                </span>
                              )}
                            </div>

                            {/* COL 3: Checklist Progress Bar */}
                            <div className="lg:col-span-2 flex items-center gap-2.5">
                              <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    progressPct === 100
                                      ? 'bg-emerald-500'
                                      : progressPct > 50
                                      ? 'bg-blue-600'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${progressPct}%` }}
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-600 w-10 text-right tabular-nums">
                                {completedTasksCount}/{schoolTasks.length}
                              </span>
                            </div>

                            {/* COL 4: Examiner Assignment (Supports Multiple Examiners) */}
                            <div className="lg:col-span-2 min-w-0" onClick={(e) => e.stopPropagation()}>
                              {sch.assigned_examiners && sch.assigned_examiners.length > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExaminerSearch('');
                                    setExaminerPickerModal({
                                      open: true,
                                      scheduleId: sch.schedule_id,
                                      centerId: sch.center_id,
                                      schoolCode: sch.school_code,
                                      title: sch.school_name,
                                      code: sch.school_code,
                                      currentExaminerId: sch.assigned_examiners[0]?.examiner_id || sch.assigned_examiner_id,
                                      currentExaminers: sch.assigned_examiners
                                    });
                                  }}
                                  className="max-w-full inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-blue-50/70 hover:bg-blue-100 text-slate-800 text-xs font-semibold transition-colors"
                                  title="Manage assigned invigilators"
                                >
                                  {sch.assigned_examiners.length === 1 ? (
                                    <>
                                      <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                        {sch.assigned_examiners[0].examiner_name?.charAt(0) || 'E'}
                                      </span>
                                      <span className="truncate max-w-[120px] font-medium text-slate-900">
                                        {sch.assigned_examiners[0].examiner_name}
                                      </span>
                                    </>
                                  ) : (
                                    <>
                                      <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                        {sch.assigned_examiners.length}
                                      </span>
                                      <span className="truncate max-w-[120px] font-bold text-indigo-900">
                                        {sch.assigned_examiners.length} Invigilators
                                      </span>
                                    </>
                                  )}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExaminerSearch('');
                                    setExaminerPickerModal({
                                      open: true,
                                      scheduleId: sch.schedule_id,
                                      centerId: sch.center_id,
                                      schoolCode: sch.school_code,
                                      title: sch.school_name,
                                      code: sch.school_code,
                                      currentExaminerId: sch.assigned_examiner_id,
                                      currentExaminers: []
                                    });
                                  }}
                                  className="max-w-full inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold transition-colors"
                                  title="Click to assign invigilator"
                                >
                                  <MdPerson className="text-sm shrink-0" />
                                  <span className="whitespace-nowrap">Assign Invigilator</span>
                                </button>
                              )}
                            </div>

                            {/* COL 5: Remarks & Quick Actions */}
                            <div
                              className="lg:col-span-2 flex items-center justify-end gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setNewNote({ text: '', date: getLocalISOString() });
                                  setSchoolTimelineModal({
                                    scheduleId: sch.schedule_id,
                                    schoolCode: sch.school_code,
                                    centerId: sch.center_id,
                                    schoolName: sch.school_name
                                  });
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  convs.length > 0
                                    ? 'bg-amber-50 hover:bg-amber-100 border-amber-200 text-amber-800'
                                    : 'bg-white hover:bg-slate-100 border-slate-200 text-slate-600'
                                }`}
                                title="View or add operational remarks"
                              >
                                <MdChatBubbleOutline className="text-xs shrink-0" />
                                <span>Remarks{convs.length > 0 ? ` (${convs.length})` : ''}</span>
                              </button>
                            </div>
                          </div>

                          {/* EXPANDED CHECKLIST & DETAILS DRAWER */}
                          {isAccordionOpen && (
                            <div className="border-t border-slate-200 bg-slate-50/60 px-5 py-4 space-y-3.5 animate-in fade-in duration-150">
                              {/* Contextual Strip: Latest Remark & Participating Schools (Centre Mode) */}
                              {(convs.length > 0 ||
                                (trackerMode === 'centers' && sch.assigned_schools?.length > 0)) && (
                                <div className="flex flex-col lg:flex-row gap-3">
                                  {convs.length > 0 && (
                                    <div
                                      onClick={() => {
                                        setNewNote({ text: '', date: getLocalISOString() });
                                        setSchoolTimelineModal({
                                          scheduleId: sch.schedule_id,
                                          schoolCode: sch.school_code,
                                          centerId: sch.center_id,
                                          schoolName: sch.school_name
                                        });
                                      }}
                                      className="flex-1 px-3 py-2 rounded-lg bg-amber-50/90 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 cursor-pointer hover:bg-amber-100/80 transition-colors min-w-0"
                                    >
                                      <MdChatBubbleOutline className="text-amber-600 text-sm shrink-0" />
                                      <span className="font-bold text-amber-800 shrink-0">Latest Remark:</span>
                                      <span className="truncate italic">&ldquo;{convs[0].text}&rdquo;</span>
                                      <span className="text-[11px] font-semibold text-amber-700 ml-auto shrink-0">
                                        — {convs[0].addedBy}
                                      </span>
                                    </div>
                                  )}

                                  {trackerMode === 'centers' && sch.assigned_schools?.length > 0 && (
                                    <div className="flex-1 px-3 py-2 rounded-lg bg-white border border-slate-200 flex items-center gap-2 overflow-hidden">
                                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">
                                        Schools ({sch.assigned_schools.length}):
                                      </span>
                                      <div className="flex flex-wrap gap-1 max-h-12 overflow-y-auto">
                                        {sch.assigned_schools.map((as: any) => (
                                          <span
                                            key={as.school_code}
                                            className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium truncate max-w-[160px]"
                                            title={as.school_name}
                                          >
                                            {as.school_name}
                                          </span>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Operational Checklist Grid */}
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                    Operational Checklist ({completedTasksCount} of {schoolTasks.length} completed)
                                  </span>
                                  {sch.venue_name && trackerMode === 'schools' && (
                                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                                      <MdLocationOn className="text-slate-400 text-xs" />
                                      {sch.venue_name}
                                      {sch.city ? `, ${sch.city}` : ''}
                                    </span>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                                  {schoolTasks.map((task) => {
                                    const isChecked = !!status[task.task_name];
                                    const taskData = status[task.task_name];

                                    return (
                                      <div
                                        key={task.id}
                                        onClick={() =>
                                          handleTaskClick(
                                            sch.schedule_id,
                                            sch.school_code,
                                            task.task_name,
                                            isChecked,
                                            taskData
                                          )
                                        }
                                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border transition-all cursor-pointer select-none group ${
                                          isChecked
                                            ? 'bg-emerald-50/60 border-emerald-200 hover:border-emerald-300'
                                            : 'bg-white border-slate-200 hover:border-blue-300 shadow-2xs'
                                        }`}
                                      >
                                        <div
                                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                                            isChecked
                                              ? 'bg-emerald-600 border-emerald-600 text-white'
                                              : 'bg-white border-slate-300 group-hover:border-blue-400'
                                          }`}
                                        >
                                          {isChecked && <MdCheck className="text-xs" />}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <p
                                            className={`text-xs font-semibold leading-tight truncate ${
                                              isChecked
                                                ? 'text-slate-400 line-through'
                                                : 'text-slate-700 group-hover:text-blue-700'
                                            }`}
                                            title={task.task_name}
                                          >
                                            {task.task_name}
                                          </p>
                                          {isChecked && taskData?.completedAt && (
                                            <p className="text-[10px] font-medium text-emerald-700 mt-0.5 truncate">
                                              {new Date(taskData.completedAt).toLocaleDateString('en-IN', {
                                                month: 'short',
                                                day: 'numeric'
                                              })}{' '}
                                              • {taskData.completedBy || 'Admin'}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}

            {visibleLimit < tabFilteredSchedules.length && (
              <div className="text-center py-4 text-xs font-semibold text-slate-400">
                Scroll down to load more entries...
              </div>
            )}
          </div>
        ) : (
          /* ================= TASK RADAR VIEW ================= */
          <div className="flex flex-col h-full w-full px-5 py-4 gap-4 overflow-hidden">
            {/* Radar Filter Bar */}
            <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                  Target Task
                </span>
                <select
                  value={selectedTaskFilter}
                  onChange={(e) => setSelectedTaskFilter(e.target.value)}
                  className="flex-1 max-w-md text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 outline-none focus:bg-white focus:border-blue-500 cursor-pointer"
                >
                  {globalTasks.map((t) => (
                    <option key={t.id} value={t.task_name}>
                      {t.task_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative w-full sm:w-64">
                <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                <input
                  type="text"
                  placeholder="Filter institutions in radar..."
                  value={radarSearch}
                  onChange={(e) => setRadarSearch(e.target.value)}
                  className="w-full pl-8 pr-7 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                />
                {radarSearch && (
                  <button
                    onClick={() => setRadarSearch('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <MdClose className="text-sm" />
                  </button>
                )}
              </div>
            </div>

            {/* Two-Column Split Panels */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-0">
              {/* Pending Panel */}
              <div className="bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-amber-50/50 flex items-center justify-between shrink-0">
                  <h3 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                    <MdOutlineAccessTime className="text-base text-amber-600" /> Pending Action
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200">
                    {radarPending.length}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {radarPending.length === 0 ? (
                    <div className="p-10 text-center text-xs font-medium text-slate-400">
                      All matching items completed.
                    </div>
                  ) : (
                    radarPending.map((sch) => (
                      <div
                        key={`${sch.school_code}_pending`}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate" title={sch.school_name}>
                            {sch.school_name}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                            {sch.school_code}{' '}
                            {sch.exam_date ? `• ${new Date(sch.exam_date).toLocaleDateString('en-IN')}` : '• TBD'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleTaskClick(sch.schedule_id, sch.school_code, selectedTaskFilter, false, null)
                          }
                          className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white border border-amber-200 hover:border-amber-600 text-xs font-semibold transition-colors shrink-0"
                        >
                          Mark Done
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Completed Panel */}
              <div className="bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 bg-emerald-50/50 flex items-center justify-between shrink-0">
                  <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1.5">
                    <MdCheckCircle className="text-base text-emerald-600" /> Completed
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
                    {radarCompleted.length}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                  {radarCompleted.length === 0 ? (
                    <div className="p-10 text-center text-xs font-medium text-slate-400">
                      No completed entries yet.
                    </div>
                  ) : (
                    radarCompleted.map((sch) => {
                      const data = sch.operations_data.tasks_status[selectedTaskFilter];
                      return (
                        <div
                          key={`${sch.school_code}_done`}
                          className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors group"
                        >
                          <div
                            className="min-w-0 cursor-pointer"
                            onClick={() =>
                              handleTaskClick(sch.schedule_id, sch.school_code, selectedTaskFilter, true, data)
                            }
                          >
                            <p
                              className="text-xs font-semibold text-slate-500 line-through truncate group-hover:text-emerald-700 transition-colors"
                              title={sch.school_name}
                            >
                              {sch.school_name}
                            </p>
                            <p className="text-[11px] font-medium text-emerald-600 mt-0.5 truncate">
                              {data.completedBy} •{' '}
                              {new Date(data.completedAt).toLocaleDateString('en-IN', {
                                month: 'short',
                                day: 'numeric'
                              })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              executeTaskToggle(sch.schedule_id, sch.school_code, selectedTaskFilter, false, null)
                            }
                            className="px-2.5 py-1 rounded-md text-xs font-semibold text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0"
                          >
                            Undo
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1. EXAMINER PICKER MODAL */}
      {/* ========================================================================= */}
      {examinerPickerModal && (
        <div
          className="fixed inset-0 z-[250] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setExaminerPickerModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MdOutlineSupervisorAccount className="text-blue-600 text-lg shrink-0" />
                  <span>Assign Examiner</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {examinerPickerModal.title} ({examinerPickerModal.code})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExaminerPickerModal(null)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-100">
              <div className="relative">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                <input
                  type="text"
                  placeholder="Search examiner by name, phone, or qualification..."
                  value={examinerSearch}
                  onChange={(e) => setExaminerSearch(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                  autoFocus
                />
                {examinerSearch && (
                  <button
                    type="button"
                    onClick={() => setExaminerSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <MdClose className="text-sm" />
                  </button>
                )}
              </div>
            </div>

            {examinerPickerModal.currentExaminerId && (
              <div className="px-4 py-2.5 bg-red-50 border-b border-red-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-red-700">An examiner is currently assigned.</span>
                <button
                  type="button"
                  onClick={() => handleSelectExaminer(null)}
                  className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-md text-xs font-semibold transition-colors"
                >
                  Unassign
                </button>
              </div>
            )}

            {/* Active Allocated Invigilators Chips */}
            {examinerPickerModal.currentExaminers && examinerPickerModal.currentExaminers.length > 0 && (
              <div className="px-5 py-2.5 bg-blue-50/70 border-b border-blue-200/80 flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">
                  Assigned ({examinerPickerModal.currentExaminers.length}):
                </span>
                {examinerPickerModal.currentExaminers.map((exItem: any) => {
                  const eId = exItem.examiner_id || exItem.id;
                  const eName = exItem.examiner_name || exItem.full_name;
                  return (
                    <span
                      key={eId}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-blue-300 text-blue-900 text-xs font-semibold shadow-2xs select-none"
                    >
                      <span>{eName}</span>
                      <button
                        type="button"
                        onClick={() => handleSelectExaminer(eId, 'remove')}
                        className="text-blue-400 hover:text-red-600 transition-colors"
                        title="Remove invigilator"
                      >
                        <MdClose className="text-xs" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-2 select-none">
              {filteredExaminersList.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 font-medium">
                  No examiners match &ldquo;{examinerSearch}&rdquo;.
                </div>
              ) : (
                filteredExaminersList.map((ex) => {
                  const isCurrent = examinerPickerModal.currentExaminers?.some(
                    (e: any) => (e.examiner_id || e.id) === ex.id
                  ) || examinerPickerModal.currentExaminerId === ex.id;
                  const photo = getPhotoUrl(ex.photo_url);
                  return (
                    <div
                      key={ex.id}
                      onClick={() => handleSelectExaminer(ex.id, isCurrent ? 'remove' : 'toggle')}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer select-none transition-colors ${
                        isCurrent
                          ? 'bg-blue-50/80 border-blue-300 shadow-2xs'
                          : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {photo ? (
                          <img
                            src={photo}
                            className="w-9 h-9 rounded-full bg-slate-200 object-cover border border-slate-200 shrink-0"
                            alt=""
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {ex.full_name?.charAt(0) || 'E'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 text-xs truncate flex items-center gap-1.5">
                            {ex.full_name}
                            {isCurrent && (
                              <span className="bg-blue-600 text-white text-[9px] px-1.5 py-0.5 rounded font-bold uppercase">
                                ✓ Assigned
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                            <MdPhone className="text-slate-400 text-xs shrink-0" /> {ex.phone}
                          </p>
                          {ex.qualifications && (
                            <p className="text-[10px] text-slate-400 truncate max-w-xs mt-0.5">{ex.qualifications}</p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectExaminer(ex.id, isCurrent ? 'remove' : 'toggle');
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors shrink-0 ${
                          isCurrent
                            ? 'bg-red-50 text-red-700 hover:bg-red-600 hover:text-white border border-red-200'
                            : 'bg-blue-600 hover:bg-blue-700 text-white'
                        }`}
                      >
                        {isCurrent ? 'Remove' : '+ Assign'}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Tip: You can assign multiple invigilators to this venue.
              </span>
              <button
                type="button"
                onClick={() => setExaminerPickerModal(null)}
                className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 rounded-lg text-xs font-semibold text-white transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. TASK COMPLETION MODAL */}
      {/* ========================================================================= */}
      {taskModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-[250] flex items-center justify-center p-4"
          onClick={() => setTaskModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Record Task Completion</h3>
              <button
                type="button"
                onClick={() => setTaskModal(null)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Target Task</label>
                <div className="text-xs font-bold text-slate-800 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-200">
                  {taskModal.taskName}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Date & Time Completed</label>
                <input
                  type="datetime-local"
                  value={taskModal.date}
                  onChange={(e) => setTaskModal({ ...taskModal, date: e.target.value })}
                  className="w-full text-xs font-semibold border border-slate-200 rounded-lg px-3 py-2 bg-white focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-500 block mb-1">Remark (Optional)</label>
                <textarea
                  placeholder="Add any specific notes or remarks..."
                  value={taskModal.remark}
                  onChange={(e) => setTaskModal({ ...taskModal, remark: e.target.value })}
                  className="w-full text-xs font-medium border border-slate-200 rounded-lg px-3 py-2 bg-white focus:border-blue-500 outline-none resize-none h-20"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTaskModal(null)}
                className="px-3.5 py-1.5 rounded-lg font-semibold text-xs text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  executeTaskToggle(
                    taskModal.scheduleId,
                    taskModal.schoolCode,
                    taskModal.taskName,
                    true,
                    taskModal.date,
                    taskModal.remark
                  );
                  setTaskModal(null);
                }}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs transition-colors"
              >
                Save Completion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. TASK DETAILS MODAL */}
      {/* ========================================================================= */}
      {taskDetailsModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-[250] flex items-center justify-center p-4"
          onClick={() => setTaskDetailsModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-emerald-50/70 flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                <MdCheckCircle className="text-emerald-600 text-base" /> Task Details
              </h3>
              <button
                type="button"
                onClick={() => setTaskDetailsModal(null)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Task Name</label>
                <div className="text-sm font-bold text-slate-800">{taskDetailsModal.taskName}</div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">Completed By</label>
                  <div className="text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                    {taskDetailsModal.taskData?.completedBy || 'Admin'}
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-400 block mb-1">Date & Time</label>
                  <div className="text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 truncate">
                    {taskDetailsModal.taskData?.completedAt
                      ? new Date(taskDetailsModal.taskData.completedAt).toLocaleString('en-IN', {
                          dateStyle: 'short',
                          timeStyle: 'short'
                        })
                      : 'N/A'}
                  </div>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">Remark</label>
                <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200 min-h-[3.5rem]">
                  {taskDetailsModal.taskData?.remark || (
                    <span className="text-slate-400 italic">No remark provided.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  executeTaskToggle(
                    taskDetailsModal.scheduleId,
                    taskDetailsModal.schoolCode,
                    taskDetailsModal.taskName,
                    false,
                    null
                  );
                  setTaskDetailsModal(null);
                }}
                className="px-3.5 py-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white border border-red-200 rounded-lg font-semibold text-xs transition-colors"
              >
                Unmark Task
              </button>
              <button
                type="button"
                onClick={() => setTaskDetailsModal(null)}
                className="px-4 py-1.5 rounded-lg font-semibold text-xs text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. REMARKS / CONVERSATIONS MODAL */}
      {/* ========================================================================= */}
      {schoolTimelineModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-[250] flex items-center justify-center p-4"
          onClick={() => setSchoolTimelineModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col border border-slate-200 h-[82vh] md:h-[580px] animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MdChatBubbleOutline className="text-amber-600 text-base shrink-0" />
                  <span>Operational Remarks & Notes</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{schoolTimelineModal.schoolName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSchoolTimelineModal(null)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/50">
              {(() => {
                const sch = schedules.find(
                  (s) =>
                    (schoolTimelineModal.scheduleId && s.schedule_id === schoolTimelineModal.scheduleId) ||
                    (schoolTimelineModal.schoolCode && s.school_code === schoolTimelineModal.schoolCode) ||
                    (schoolTimelineModal.centerId && s.center_id === schoolTimelineModal.centerId)
                );
                const convs = sch?.operations_data?.conversations || [];

                if (convs.length === 0) {
                  return (
                    <div className="text-center py-12 flex flex-col items-center justify-center text-slate-400">
                      <MdChatBubbleOutline className="text-3xl text-slate-300 mb-2" />
                      <p className="text-xs font-semibold text-slate-500">No remarks recorded yet.</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Add your first operational note below.</p>
                    </div>
                  );
                }

                return convs.map((conv: any, idx: number) => (
                  <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                    <div className="flex justify-between items-center mb-1.5 gap-2">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                        <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                        {conv.addedBy}
                      </span>
                      <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 shrink-0">
                        {new Date(conv.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.text}</p>
                  </div>
                ));
              })()}
            </div>

            <div className="p-4 border-t border-slate-200 bg-white shrink-0 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-slate-500">Add Remark</label>
                <input
                  type="datetime-local"
                  value={newNote.date}
                  onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                  className="text-[11px] font-semibold border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50 focus:border-blue-500 focus:bg-white outline-none"
                />
              </div>
              <div className="flex gap-2">
                <textarea
                  placeholder="Type operational note or phone call summary..."
                  value={newNote.text}
                  onChange={(e) => setNewNote({ ...newNote, text: e.target.value })}
                  className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:border-blue-500 focus:bg-white outline-none resize-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={addSchoolNote}
                  disabled={!newNote.text.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition-colors disabled:opacity-50 shrink-0"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. COURSE BREAKDOWN VIEWER MODAL */}
      {/* ========================================================================= */}
      {breakdownModal.open && (
        <div
          className="fixed inset-0 z-[280] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setBreakdownModal({ open: false, title: '', breakdown: {}, total: 0 })}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">{breakdownModal.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Total Examees: <strong className="text-blue-600">{breakdownModal.total}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBreakdownModal({ open: false, title: '', breakdown: {}, total: 0 })}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 max-h-80 overflow-y-auto divide-y divide-slate-100">
              {Object.entries(breakdownModal.breakdown).length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400 font-medium">
                  No examinee candidates recorded.
                </div>
              ) : (
                Object.entries(breakdownModal.breakdown).map(([crs, cnt]) => (
                  <div key={crs} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{crs}</span>
                    <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {cnt} candidates
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 text-right">
              <button
                type="button"
                onClick={() => setBreakdownModal({ open: false, title: '', breakdown: {}, total: 0 })}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}