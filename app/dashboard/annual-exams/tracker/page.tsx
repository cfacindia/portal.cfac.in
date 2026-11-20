"use client";
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  MdSearch, MdCalendarToday, MdOutlineAssignment, MdWarningAmber, 
  MdCheckCircle, MdFilterList, MdOutlineAccessTime,
  MdKeyboardArrowDown, MdClose, MdRefresh,
  MdPerson, MdPhone, MdLocationOn // <-- Added missing icons
} from 'react-icons/md';

// Helper to reliably get local datetime string for input
const getLocalISOString = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
};

const getPhotoUrl = (url) => {
    if (!url) return 'https://via.placeholder.com/150';
    if (url.startsWith('http')) return url;
    return `http://localhost:5000/api/${url.replace(/^\/+/, '')}`;
};

export default function OperationsTracker() {
  // State for fetched data
  const [schedules, setSchedules] = useState([]);
  const [examiners, setExaminers] = useState([]);
  const [globalTasks, setGlobalTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [toast, setToast] = useState(null);

  // Authentication Mock
  const [adminName, setAdminName] = useState("Admin");
  
  // View & UI States
  const [activeView, setActiveView] = useState('timeline'); 
  const [dateTab, setDateTab] = useState('estimated'); // Tab State ('estimated' or 'final')
  const [searchInput, setSearchInput] = useState(''); 
  const [searchQuery, setSearchQuery] = useState(''); 
  const [selectedTaskFilter, setSelectedTaskFilter] = useState('');
  
  // Accordion & Dropdown States
  const [expandedTasks, setExpandedTasks] = useState({});
  const [openDropdownId, setOpenDropdownId] = useState(null);

  // Modal States
  const [taskModal, setTaskModal] = useState(null);
  const [taskDetailsModal, setTaskDetailsModal] = useState(null);
  const [schoolTimelineModal, setSchoolTimelineModal] = useState(null);
  const [newNote, setNewNote] = useState({ text: '', date: '' });

  // Infinite Scroll State
  const [visibleLimit, setVisibleLimit] = useState(15);
  const scrollContainerRef = useRef(null);

  // Helper for UI Feedback
  const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  // 1. Data Fetch Logic
  const fetchMasterData = async (isBackgroundSync = false) => {
      if (!isBackgroundSync) setIsLoading(true);
      else setIsSyncing(true);

      try {
          const [tasksRes, examinersRes, schedulesRes] = await Promise.all([
              fetch('http://localhost:5000/api/exam-ops/tracker/tasks'),
              fetch('http://localhost:5000/api/exam-ops/tracker/examiners'),
              fetch('http://localhost:5000/api/exam-ops/tracker/schedules?session=2026')
          ]);
          
          if (tasksRes.ok) {
              const tasks = await tasksRes.json();
              setGlobalTasks(tasks);
              if (tasks.length > 0 && !selectedTaskFilter) setSelectedTaskFilter(tasks[0].task_name);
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

  useEffect(() => {
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      const realName = currentUser.name || currentUser.full_name || 'Admin';
      setAdminName(realName);
      fetchMasterData();
  }, []);

  useEffect(() => {
      const handler = setTimeout(() => {
          setSearchQuery(searchInput);
      }, 300);
      return () => clearTimeout(handler);
  }, [searchInput]);

  useEffect(() => {
      const isAnyModalOpen = !!(taskModal || taskDetailsModal || schoolTimelineModal);
      document.body.style.overflow = isAnyModalOpen ? 'hidden' : 'unset';
      return () => { document.body.style.overflow = 'unset'; };
  }, [taskModal, taskDetailsModal, schoolTimelineModal]);

  const handleScroll = (e) => {
      const { scrollTop, clientHeight, scrollHeight } = e.target;
      if (scrollHeight - scrollTop <= clientHeight + 150) {
          setVisibleLimit(prev => Math.min(prev + 10, schedules.length));
      }
  };

  const handleTaskClick = (scheduleId, taskName, isCurrentlyCompleted, taskData) => {
      if (isCurrentlyCompleted) {
          setTaskDetailsModal({ scheduleId, taskName, taskData });
      } else {
          setTaskModal({ scheduleId, taskName, date: getLocalISOString(), remark: '' });
      }
  };

  // 2. Update Task Status
  const executeTaskToggle = async (scheduleId, taskName, isCompleted, completionDate, remark = '') => {
    const finalDate = completionDate ? new Date(completionDate).toISOString() : new Date().toISOString();

    try {
        const response = await fetch(`http://localhost:5000/api/exam-ops/tracker/schedules/${scheduleId}/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ taskName, isCompleted, adminName, completionDate, remark })
        });

        if (response.ok) {
            setSchedules(prev => prev.map(sch => {
                if (sch.schedule_id === scheduleId) {
                    let newOps = JSON.parse(JSON.stringify(sch.operations_data)); 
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
            }));
            showToast(`Task ${isCompleted ? 'completed' : 'unmarked'} successfully.`);
        } else {
            showToast("Failed to update task on server.", "error");
        }
    } catch (error) {
        showToast("Network error. Please check your connection.", "error");
    }
  };

  // 3. Add Conversation Note
  const addSchoolNote = async () => {
    if (!newNote.text.trim()) return;
    const textToSave = newNote.text.trim();
    const dateToSave = new Date(newNote.date).toISOString();

    try {
        const response = await fetch(`http://localhost:5000/api/exam-ops/tracker/schedules/${schoolTimelineModal}/conversations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: textToSave, date: dateToSave, adminName })
        });

        if (response.ok) {
            const data = await response.json();
            setSchedules(prev => prev.map(sch => {
                if (sch.schedule_id === schoolTimelineModal) {
                    return { 
                        ...sch, 
                        operations_data: { 
                            ...sch.operations_data, 
                            conversations: data.conversations 
                        } 
                    };
                }
                return sch;
            }));
            setNewNote({ text: '', date: getLocalISOString() });
            showToast("Note added to timeline.");
        } else {
             showToast("Failed to save note.", "error");
        }
    } catch (error) {
        showToast("Network error while saving note.", "error");
    }
  };

  // 4. Assign Examiner
  const assignExaminer = async (scheduleId, examinerId) => {
      try {
         const response = await fetch(`http://localhost:5000/api/exam-ops/tracker/schedules/${scheduleId}/assign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ examinerId })
        });

          if (response.ok) {
              setSchedules(prev => prev.map(sch => sch.schedule_id === scheduleId ? { ...sch, assigned_examiner_id: examinerId } : sch));
              setOpenDropdownId(null); 
              showToast(examinerId ? "Examiner assigned." : "Examiner assignment cleared.");
          } else {
              showToast("Failed to assign examiner.", "error");
          }
      } catch (error) {
          showToast("Network error while assigning examiner.", "error");
      }
  };

  const toggleAccordion = (id) => {
      setExpandedTasks(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const isUrgent = (dateString, opsData, schoolTasksLength) => {
    if (!dateString) return false;
    const today = new Date();
    today.setHours(0,0,0,0);
    const examDate = new Date(dateString);
    examDate.setHours(0,0,0,0);
    const daysDiff = (examDate - today) / (1000 * 60 * 60 * 24);
    const completedCount = Object.keys(opsData?.tasks_status || {}).length;
    
    return daysDiff <= 7 && completedCount < schoolTasksLength;
  };

  // Memoized Data Processing
  const filteredSchedules = useMemo(() => {
      return schedules.filter(s => 
          s.school_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
          s.school_code.toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [schedules, searchQuery]);

  // Tab Filtering (Case-insensitive)
  const tabFilteredSchedules = useMemo(() => {
    return filteredSchedules.filter(s => (s.date_type || 'estimated').toLowerCase() === dateTab.toLowerCase());
  }, [filteredSchedules, dateTab]);

  const estimatedCount = filteredSchedules.filter(s => (s.date_type || 'estimated').toLowerCase() === 'estimated').length;
  const finalCount = filteredSchedules.filter(s => s.date_type?.toLowerCase() === 'final').length;

  const groupedSchedules = useMemo(() => {
      const visibleData = tabFilteredSchedules.slice(0, visibleLimit);
      return visibleData.reduce((acc, sch) => {
          const date = sch.exam_date ? new Date(sch.exam_date) : null;
          const monthYear = (date && !isNaN(date.getTime())) 
              ? date.toLocaleString('default', { month: 'long', year: 'numeric' }) 
              : 'Unscheduled / TBD';

          if (!acc[monthYear]) acc[monthYear] = [];
          acc[monthYear].push(sch);
          return acc;
      }, {});
  }, [tabFilteredSchedules, visibleLimit]);

  const sortedMonths = Object.keys(groupedSchedules).sort((a, b) => {
      if (a === 'Unscheduled / TBD') return 1;
      if (b === 'Unscheduled / TBD') return -1;
      return new Date(a) - new Date(b);
  });

  if (isLoading) {
      return (
          <div className="flex flex-col items-center justify-center h-full w-full bg-[#f4f7f8] absolute inset-0">
              <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
              <p className="mt-4 text-sm font-bold text-slate-500 animate-pulse">Loading Tracker Data...</p>
          </div>
      );
  }

  const activeRadarTask = globalTasks.find(t => t.task_name === selectedTaskFilter);
  const relevantSchedulesForRadar = schedules.filter(sch => {
      if (!activeRadarTask) return false;
      return activeRadarTask.is_global === 1 || 
             activeRadarTask.is_global === true || 
             activeRadarTask.target_school_code === 'ALL' || 
             activeRadarTask.target_school_code === sch.school_code;
  });

  return (
    <div className="flex flex-col h-full font-sans bg-[#f4f7f8] text-slate-800 absolute inset-0">
      
      {toast && (
          <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[300] px-6 py-3 rounded-full shadow-lg font-bold text-sm animate-in slide-in-from-top-4 fade-in duration-300 ${toast.type === 'error' ? 'bg-red-600 text-white shadow-red-200' : 'bg-emerald-600 text-white shadow-emerald-200'}`}>
              {toast.message}
          </div>
      )}

      {/* HEADER */}
      <div className="px-5 py-4 border-b border-slate-200 bg-white shrink-0 z-30 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">Execution Tracker</h1>
            <p className="text-sm font-semibold text-slate-500 mt-1">Manage chronological operational checklists.</p>
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
            <button 
                onClick={() => fetchMasterData(true)}
                disabled={isSyncing}
                className="p-2.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-all shadow-sm disabled:opacity-50"
                title="Sync Latest Data"
            >
                <MdRefresh className={`text-lg ${isSyncing ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-lg border border-slate-200 flex-1 md:flex-none">
                <button 
                    type="button"
                    onClick={() => setActiveView('timeline')}
                    className={`flex-1 md:flex-none px-5 py-2 text-sm font-bold rounded-md transition-all flex justify-center items-center gap-2 ${activeView === 'timeline' ? 'bg-white text-blue-700 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'}`}
                >
                    <MdCalendarToday className="text-base" /> Timeline
                </button>
                <button 
                    type="button"
                    onClick={() => setActiveView('radar')}
                    className={`flex-1 md:flex-none px-5 py-2 text-sm font-bold rounded-md transition-all flex justify-center items-center gap-2 ${activeView === 'radar' ? 'bg-white text-blue-700 shadow-sm border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'}`}
                >
                    <MdOutlineAssignment className="text-base" /> Task Radar
                </button>
            </div>
        </div>
      </div>

      {/* MAIN SCROLL AREA */}
      <div 
        className={`flex-1 relative w-full ${activeView === 'timeline' ? 'overflow-y-auto custom-scrollbar' : 'overflow-hidden flex flex-col'}`}
        onScroll={activeView === 'timeline' ? handleScroll : undefined}
        ref={scrollContainerRef}
      >
          {/* TIMELINE VIEW */}
          {activeView === 'timeline' && (
              <div className="max-w-[1400px] mx-auto w-full p-4 md:p-6 pb-[300px] animate-in fade-in duration-300">
                  <div className="space-y-6">
                      
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                          <div className="relative w-full max-w-md">
                              <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
                              <input 
                                  type="text" 
                                  placeholder="Search centers or codes..." 
                                  value={searchInput}
                                  onChange={(e) => setSearchInput(e.target.value)}
                                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl text-sm font-semibold text-slate-700 outline-none shadow-sm transition-all"
                              />
                          </div>

                          <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-sm">
                              <button
                                  onClick={() => setDateTab('estimated')}
                                  className={`px-5 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${dateTab === 'estimated' ? 'bg-white text-amber-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  Estimated ({estimatedCount})
                              </button>
                              <button
                                  onClick={() => setDateTab('final')}
                                  className={`px-5 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${dateTab === 'final' ? 'bg-white text-emerald-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  Final Dates ({finalCount})
                              </button>
                          </div>
                      </div>

                      {sortedMonths.length === 0 && (
                          <div className="text-center py-20">
                              <p className="text-slate-500 font-semibold text-lg">No centers found in this category.</p>
                          </div>
                      )}

                      {sortedMonths.map(month => (
                          <div key={month} className="space-y-4">
                              <div className="flex items-center gap-4 py-2">
                                  <h2 className="text-sm font-black text-slate-800 tracking-wider uppercase">{month}</h2>
                                  <div className="h-px bg-slate-300 flex-1"></div>
                                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{groupedSchedules[month].length} Centers</span>
                              </div>

                              <div className="space-y-3">
                                  {groupedSchedules[month].map((sch) => {
                                      const status = sch.operations_data?.tasks_status || {};
                                      const schoolTasks = globalTasks.filter(task => 
                                          task.is_global === 1 || task.is_global === true || task.target_school_code === 'ALL' || task.target_school_code === sch.school_code
                                      );
                                      const completedTasksCount = schoolTasks.filter(task => status[task.task_name]?.completed).length;
                                      const assignedEx = examiners.find(e => e.id === sch.assigned_examiner_id);
                                      const isDropdownOpen = openDropdownId === sch.schedule_id;
                                      const isAccordionOpen = expandedTasks[sch.schedule_id];
                                      const urgent = isUrgent(sch.exam_date, sch.operations_data, schoolTasks.length);

                                      return (
                                          <div key={sch.schedule_id} className={`bg-white rounded-xl border transition-all ${urgent ? 'border-red-300 shadow-md shadow-red-100' : 'border-slate-200 hover:border-slate-300 shadow-sm hover:shadow-md'} ${isDropdownOpen ? 'relative z-40' : 'relative z-10'}`}>
                                              
                                              <div className={`flex flex-col lg:flex-row items-start lg:items-center justify-between p-4 md:p-5 gap-4 relative rounded-xl ${urgent ? 'bg-red-50/20' : ''}`}>
                                                  
                                                  {/* School Info Block */}
                                                  <div className="flex-1 min-w-0">
                                                      <div className="flex items-center gap-3 mb-1.5">
                                                          <h3 className="text-base font-bold text-slate-900 truncate">{sch.school_name}</h3>
                                                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold font-mono shrink-0">{sch.school_code}</span>
                                                          {urgent && <span className="flex items-center gap-1 px-2 py-0.5 rounded bg-red-100 text-red-700 text-[11px] font-black uppercase shrink-0 animate-pulse"><MdWarningAmber /> Urgent</span>}
                                                      </div>
                                                      <div className="flex items-center gap-2">
                                                          {/* Date color case-insensitivity fix */}
                                                          <p className={`text-sm font-semibold flex items-center gap-1.5 ${sch.date_type?.toLowerCase() === 'final' ? 'text-emerald-600' : 'text-amber-600'}`}>
                                                              <MdCalendarToday className="text-xs" /> 
                                                              {sch.exam_date ? new Date(sch.exam_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date TBD'}
                                                          </p>
                                                      </div>

                                                      {/* NEW: Compact School Info Row */}
<div className="flex items-center gap-4 mt-2 text-[11px] font-semibold text-slate-500 truncate">
    {sch.principal_name && sch.principal_name.trim() !== '' && (
        <span className="flex items-center gap-1.5 truncate" title={sch.principal_name}>
            <MdPerson className="text-slate-400 text-sm shrink-0"/> 
            <span className="truncate">{sch.principal_name}</span>
        </span>
    )}
    
    {sch.contact_phone && sch.contact_phone.trim() !== '' && (
        <span className="flex items-center gap-1.5 shrink-0" title={sch.contact_phone}>
            <MdPhone className="text-slate-400 text-sm shrink-0"/> 
            <span>{sch.contact_phone}</span>
        </span>
    )}
    
    {(sch.city || sch.state) && (
        <span className="flex items-center gap-1.5 truncate" title={[sch.city, sch.state].filter(Boolean).join(', ')}>
            <MdLocationOn className="text-slate-400 text-sm shrink-0"/> 
            <span className="truncate">{[sch.city, sch.state].filter(Boolean).join(', ')}</span>
        </span>
    )}
</div>
</div> {/* <--- THIS CLOSING DIV WAS MISSING */}
                                                  
                                                  {/* Progress Bar Block */}
                                                  <div className="w-full lg:w-48 flex items-center gap-3 shrink-0">
                                                      <div className="flex-1 bg-slate-100 border border-slate-200 rounded-full h-2.5 overflow-hidden">
                                                          <div className="bg-emerald-500 h-2.5 rounded-full transition-all duration-500" style={{ width: `${(completedTasksCount / (schoolTasks.length || 1)) * 100}%` }}></div>
                                                      </div>
                                                      <span className="text-xs font-black text-slate-500 w-10 text-right">{completedTasksCount}/{schoolTasks.length}</span>
                                                  </div>

                                                  {/* Action Buttons Block */}
                                                  <div className="flex items-center gap-3 w-full lg:w-auto shrink-0 relative">
                                                      <div className="relative w-full lg:w-64">
                                                          <button 
                                                              type="button"
                                                              onClick={() => setOpenDropdownId(isDropdownOpen ? null : sch.schedule_id)}
                                                              className={`w-full flex items-center justify-between px-3.5 py-2 rounded-lg border text-sm font-bold transition-colors ${assignedEx ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100' : 'bg-red-50 border-red-200 text-red-700 hover:bg-red-100'}`}
                                                          >
                                                              {assignedEx ? (
                                                                  <div className="flex items-center gap-2 truncate">
                                                                      <img src={getPhotoUrl(assignedEx.photo_url)} className="w-6 h-6 rounded-full bg-slate-200 object-cover shrink-0" alt="Profile" />
                                                                      <span className="truncate">{assignedEx.full_name}</span>
                                                                  </div>
                                                              ) : (
                                                                  <div className="flex items-center gap-1.5 truncate">
                                                                      <MdWarningAmber className="text-base" /> Assign Examiner
                                                                  </div>
                                                              )}
                                                              <MdKeyboardArrowDown className={`text-base shrink-0 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                                          </button>

                                                          {isDropdownOpen && (
                                                              <div className="absolute right-0 top-full mt-2 w-full lg:w-72 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 max-h-64 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
                                                                  <button 
                                                                      type="button"
                                                                      onClick={() => assignExaminer(sch.schedule_id, null)}
                                                                      className="w-full text-left px-4 py-3 text-xs font-bold text-red-600 hover:bg-red-50 border-b border-slate-100 transition-colors"
                                                                  >
                                                                      -- Unassign Examiner --
                                                                  </button>
                                                                  {examiners.map(ex => (
                                                                      <button 
                                                                          type="button"
                                                                          key={ex.id}
                                                                          onClick={() => assignExaminer(sch.schedule_id, ex.id)}
                                                                          className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 border-b border-slate-50 transition-colors"
                                                                      >
                                                                          <img src={getPhotoUrl(ex.photo_url)} className="w-7 h-7 rounded-full bg-slate-200 object-cover border border-slate-300" alt="Profile" />
                                                                          <div className="text-left min-w-0">
                                                                              <p className="text-sm font-bold text-slate-800 truncate">{ex.full_name}</p>
                                                                              <p className="text-[11px] font-medium text-slate-500 font-mono leading-none mt-0.5">{ex.phone}</p>
                                                                          </div>
                                                                      </button>
                                                                  ))}
                                                              </div>
                                                          )}
                                                      </div>

                                                      <button 
                                                          type="button"
                                                          onClick={() => {
                                                              setNewNote({ text: '', date: getLocalISOString() });
                                                              setSchoolTimelineModal(sch.schedule_id);
                                                          }}
                                                          className={`p-2 rounded-lg border transition-colors flex items-center justify-center shrink-0 bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-blue-600`}
                                                          title="School Conversations Timeline"
                                                      >
                                                          <MdOutlineAccessTime className="text-lg" />
                                                      </button>

                                                      <button 
                                                          type="button"
                                                          onClick={() => toggleAccordion(sch.schedule_id)}
                                                          className={`p-2 rounded-lg border transition-colors flex items-center justify-center shrink-0 ${isAccordionOpen ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'}`}
                                                          title="Toggle Tasks"
                                                      >
                                                          <MdOutlineAssignment className="text-lg" />
                                                      </button>
                                                  </div>
                                              </div>

                                              {/* Tasks Accordion */}
                                              {isAccordionOpen && (
                                                  <div className="p-4 md:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 bg-slate-50 border-t border-slate-100 rounded-b-xl shadow-inner animate-in fade-in slide-in-from-top-1 duration-200">
                                                      {schoolTasks.map(task => {
                                                          const isChecked = !!status[task.task_name];
                                                          const taskData = status[task.task_name];

                                                          return (
                                                              <div key={task.id} 
                                                                  onClick={() => handleTaskClick(sch.schedule_id, task.task_name, isChecked, taskData)}
                                                                  className={`flex items-start gap-3 p-3 rounded-lg border transition-all duration-200 cursor-pointer group ${isChecked ? 'bg-emerald-50/50 border-emerald-200' : 'bg-white border-slate-200 hover:border-blue-300 shadow-sm hover:shadow-md'}`}
                                                              >
                                                                  <div className={`w-5 h-5 mt-0.5 rounded flex items-center justify-center border shrink-0 transition-colors duration-200 ${isChecked ? 'bg-emerald-500 border-emerald-600 text-white' : 'bg-white border-slate-300 text-transparent group-hover:border-blue-400'}`}>
                                                                      {isChecked && <MdCheckCircle className="text-xs" />}
                                                                  </div>
                                                                  <div className="flex flex-col min-w-0">
                                                                      <span className={`text-sm font-bold leading-tight select-none truncate transition-colors ${isChecked ? 'text-slate-400 line-through' : 'text-slate-700 group-hover:text-blue-700'}`} title={task.task_name}>
                                                                          {task.task_name}
                                                                      </span>
                                                                      {isChecked && taskData && (
                                                                          <span className="text-[10px] font-bold text-emerald-600 mt-1.5 uppercase truncate">
                                                                              {new Date(taskData.completedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                                                                          </span>
                                                                      )}
                                                                  </div>
                                                              </div>
                                                          );
                                                      })}
                                                  </div>
                                              )}
                                          </div>
                                      );
                                  })}
                              </div>
                          </div>
                      ))}
                      
                      {visibleLimit < tabFilteredSchedules.length && (
                          <div className="text-center py-6 text-sm font-bold text-slate-400 animate-pulse">
                              Scroll to load more centers...
                          </div>
                      )}
                  </div>
              </div>
          )}

          {/* TASK RADAR VIEW */}
          {activeView === 'radar' && (
              <div className="flex flex-col h-full w-full p-3 md:p-4 animate-in fade-in duration-300 max-w-6xl mx-auto">
                  
                  <div className="shrink-0 mb-4">
                      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center gap-3">
                          <div className="flex items-center gap-2 text-slate-700 font-black text-xs uppercase tracking-wider w-full sm:w-auto shrink-0">
                              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                                  <MdFilterList className="text-lg" />
                              </div>
                              <span>Active Filter:</span>
                          </div>
                          
                          <div className="flex-1 w-full relative">
                              <select 
                                  value={selectedTaskFilter}
                                  onChange={(e) => setSelectedTaskFilter(e.target.value)}
                                  className="w-full text-sm font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 outline-none cursor-pointer appearance-none hover:bg-slate-100 transition-colors shadow-sm focus:ring-4 focus:ring-blue-500/10"
                                  style={{ background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%233b82f6' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") no-repeat right 12px center / 14px 14px, #f8fafc` }}
                              >
                                  {globalTasks.map(t => <option key={t.id} value={t.task_name}>{t.task_name}</option>)}
                              </select>
                          </div>
                      </div>
                  </div>

                  <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 min-h-0">
                      
                      {/* Pending Tasks Panel */}
                      <div className="bg-slate-100 rounded-2xl border border-slate-200 shadow-inner flex flex-col overflow-hidden">
                          <div className="p-4 bg-white border-b-4 border-amber-400 shadow-sm flex items-center justify-between shrink-0 z-10">
                              <h3 className="text-sm font-black text-amber-700 uppercase tracking-widest flex items-center gap-2">
                                  <MdOutlineAccessTime className="text-lg" /> Pending Action
                              </h3>
                              <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-md text-xs font-black shadow-sm border border-amber-200">
                                  {relevantSchedulesForRadar.filter(s => !s.operations_data?.tasks_status?.[selectedTaskFilter]).length}
                              </span>
                          </div>
                          
                          <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                              {relevantSchedulesForRadar.filter(s => !s.operations_data?.tasks_status?.[selectedTaskFilter]).map(sch => (
                                  <div key={sch.schedule_id} className="bg-white p-4 rounded-xl border border-slate-200 flex justify-between items-center group hover:border-amber-300 transition-all shadow-sm hover:shadow-md animate-in fade-in slide-in-from-bottom-2">
                                      <div className="min-w-0 pr-4">
                                          <p className="font-bold text-slate-800 text-base truncate" title={sch.school_name}>{sch.school_name}</p>
                                          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">
                                              {sch.exam_date ? new Date(sch.exam_date).toLocaleDateString('en-IN') : 'TBD'}
                                          </p>
                                      </div>
                                      <button 
                                          type="button"
                                          onClick={() => handleTaskClick(sch.schedule_id, selectedTaskFilter, false, null)}
                                          className="text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 px-4 py-2 rounded-lg transition-all hover:bg-amber-500 hover:text-white shrink-0 shadow-sm focus:outline-none focus:ring-4 focus:ring-amber-500/20"
                                      >
                                          Mark as Done
                                      </button>
                                  </div>
                              ))}
                              {relevantSchedulesForRadar.filter(s => !s.operations_data?.tasks_status?.[selectedTaskFilter]).length === 0 && (
                                  <p className="text-center text-sm font-semibold text-slate-400 py-10">All items completed!</p>
                              )}
                          </div>
                      </div>

                      {/* Completed Tasks Panel */}
                      <div className="bg-slate-100 rounded-2xl border border-slate-200 shadow-inner flex flex-col overflow-hidden">
                          <div className="p-4 bg-white border-b-4 border-emerald-400 shadow-sm flex items-center justify-between shrink-0 z-10">
                              <h3 className="text-sm font-black text-emerald-700 uppercase tracking-widest flex items-center gap-2">
                                  <MdCheckCircle className="text-lg" /> Completed
                              </h3>
                              <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-md text-xs font-black shadow-sm border border-emerald-200">
                                  {relevantSchedulesForRadar.filter(s => !!s.operations_data?.tasks_status?.[selectedTaskFilter]).length}
                              </span>
                          </div>

                          <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
                              {relevantSchedulesForRadar.filter(s => !!s.operations_data?.tasks_status?.[selectedTaskFilter]).map(sch => {
                                  const data = sch.operations_data.tasks_status[selectedTaskFilter];
                                  return (
                                      <div key={sch.schedule_id} className="bg-white p-4 rounded-xl border border-emerald-100 shadow-sm flex justify-between items-center group opacity-80 hover:opacity-100 transition-opacity animate-in fade-in slide-in-from-bottom-2">
                                          <div className="min-w-0 pr-4 cursor-pointer" onClick={() => handleTaskClick(sch.schedule_id, selectedTaskFilter, true, data)}>
                                              <p className="font-bold text-slate-500 text-base line-through decoration-slate-300 truncate hover:text-emerald-700 transition-colors" title={sch.school_name}>{sch.school_name}</p>
                                              <p className="text-[11px] font-black text-emerald-600 mt-1.5 uppercase tracking-widest truncate">
                                                  By {data.completedBy} on {new Date(data.completedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                                              </p>
                                          </div>
                                          <button 
                                              type="button"
                                              onClick={() => executeTaskToggle(sch.schedule_id, selectedTaskFilter, false, null)}
                                              className="text-xs font-bold text-slate-400 hover:text-red-500 underline opacity-0 group-hover:opacity-100 transition-all shrink-0 focus:outline-none focus:opacity-100"
                                          >
                                              Undo
                                          </button>
                                      </div>
                                  );
                              })}
                              {relevantSchedulesForRadar.filter(s => !!s.operations_data?.tasks_status?.[selectedTaskFilter]).length === 0 && (
                                  <p className="text-center text-sm font-semibold text-slate-400 py-10">No completed tasks yet.</p>
                              )}
                          </div>
                      </div>

                  </div>
              </div>
          )}
      </div>

      {openDropdownId && (
          <div className="fixed inset-0 z-20" onClick={() => setOpenDropdownId(null)}></div>
      )}

      {/* MODALS */}
      {taskModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-slate-200 animate-in zoom-in-95 duration-200">
                  <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                      <h3 className="text-lg font-black text-slate-900">Record Completion</h3>
                      <button type="button" onClick={() => setTaskModal(null)} className="text-slate-400 hover:text-red-500 transition-colors bg-white p-1 rounded-md border border-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"><MdClose className="text-xl" /></button>
                  </div>
                  
                  <div className="p-6 space-y-5">
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Target Task</label>
                          <div className="text-base font-bold text-slate-800 bg-slate-50 p-3.5 rounded-xl border border-slate-200 shadow-inner">
                              {taskModal.taskName}
                          </div>
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Date & Time Completed</label>
                          <input 
                              type="datetime-local" 
                              value={taskModal.date}
                              onChange={(e) => setTaskModal({...taskModal, date: e.target.value})}
                              className="w-full text-base font-bold border border-slate-300 rounded-xl px-4 py-3 bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none shadow-sm transition-all"
                          />
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Remark (Optional)</label>
                          <textarea 
                              placeholder="Add any specific notes or remarks..."
                              value={taskModal.remark}
                              onChange={(e) => setTaskModal({...taskModal, remark: e.target.value})}
                              className="w-full text-sm font-medium border border-slate-300 rounded-xl px-4 py-3 bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none shadow-sm transition-all resize-none h-24"
                          ></textarea>
                      </div>
                  </div>
                  
                  <div className="p-5 border-t border-slate-100 bg-slate-50 flex gap-4">
                      <button type="button" onClick={() => setTaskModal(null)} className="flex-1 py-3 rounded-xl font-bold text-sm text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors shadow-sm">Cancel</button>
                      <button type="button" onClick={() => { executeTaskToggle(taskModal.scheduleId, taskModal.taskName, true, taskModal.date, taskModal.remark); setTaskModal(null); }} className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm shadow-md hover:bg-emerald-700 hover:shadow-lg transition-all focus:ring-4 focus:ring-emerald-500/20">Lock Entry</button>
                  </div>
              </div>
          </div>
      )}

      {taskDetailsModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-slate-200 animate-in zoom-in-95 duration-200">
                  <div className="p-5 border-b border-slate-100 bg-emerald-50 flex items-center justify-between">
                      <h3 className="text-lg font-black text-emerald-900 flex items-center gap-2">
                          <MdCheckCircle className="text-emerald-600" /> Task Details
                      </h3>
                      <button type="button" onClick={() => setTaskDetailsModal(null)} className="text-slate-400 hover:text-red-500 transition-colors bg-white p-1 rounded-md border border-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"><MdClose className="text-xl" /></button>
                  </div>
                  
                  <div className="p-6 space-y-5">
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block">Task Name</label>
                          <div className="text-base font-bold text-slate-800">
                              {taskDetailsModal.taskName}
                          </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block">Completed By</label>
                              <div className="text-sm font-semibold text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-200">
                                  {taskDetailsModal.taskData.completedBy}
                              </div>
                          </div>
                          <div>
                              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block">Date & Time</label>
                              <div className="text-sm font-semibold text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-200 truncate">
                                  {new Date(taskDetailsModal.taskData.completedAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                              </div>
                          </div>
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block">Remark</label>
                          <div className="text-sm font-medium text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200 min-h-[4rem]">
                              {taskDetailsModal.taskData.remark || <span className="text-slate-400 italic">No remark provided.</span>}
                          </div>
                      </div>
                  </div>
                  
                  <div className="p-5 border-t border-slate-100 bg-slate-50 flex gap-4">
                      <button type="button" onClick={() => setTaskDetailsModal(null)} className="flex-1 py-3 rounded-xl font-bold text-sm text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors shadow-sm">Close</button>
                      <button type="button" onClick={() => { executeTaskToggle(taskDetailsModal.scheduleId, taskDetailsModal.taskName, false, null); setTaskDetailsModal(null); }} className="flex-1 py-3 bg-red-50 text-red-600 border border-red-200 rounded-xl font-bold text-sm shadow-sm hover:bg-red-500 hover:text-white transition-all focus:ring-4 focus:ring-red-500/20">Unmark Task</button>
                  </div>
              </div>
          </div>
      )}

      {schoolTimelineModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[200] flex flex-col justify-end md:items-center md:justify-center p-0 md:p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col border border-slate-200 h-[85vh] md:h-[650px] animate-in slide-in-from-bottom-10 md:zoom-in-95 duration-200">
                  
                  <div className="p-4 md:p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                              <MdOutlineAccessTime className="text-blue-600" /> Conversations Log
                          </h3>
                          <p className="text-xs font-semibold text-slate-500 mt-0.5 truncate max-w-[250px] md:max-w-xs">
                              {schedules.find(s => s.schedule_id === schoolTimelineModal)?.school_name}
                          </p>
                      </div>
                      <button type="button" onClick={() => setSchoolTimelineModal(null)} className="text-slate-400 hover:text-red-500 transition-colors bg-white p-2 rounded-md border border-slate-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500/20"><MdClose className="text-xl" /></button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 bg-slate-50/50 custom-scrollbar">
                      {(() => {
                          const sch = schedules.find(s => s.schedule_id === schoolTimelineModal);
                          const convs = sch?.operations_data?.conversations || [];
                          
                          if (convs.length === 0) {
                              return <div className="text-center py-10 text-sm font-semibold text-slate-400">No conversations recorded yet.</div>;
                          }
                          
                          return convs.map((conv, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
                                  <div className="flex justify-between items-start mb-2 gap-2">
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{conv.addedBy}</span>
                                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 shrink-0">
                                          {new Date(conv.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                      </span>
                                  </div>
                                  <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.text}</p>
                              </div>
                          ));
                      })()}
                  </div>
                  
                  <div className="p-4 md:p-5 border-t border-slate-200 bg-white shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                      <div className="flex flex-col gap-3">
                          <input 
                              type="datetime-local" 
                              value={newNote.date}
                              onChange={(e) => setNewNote({...newNote, date: e.target.value})}
                              className="w-full md:w-48 text-sm font-bold border border-slate-300 rounded-lg px-3 py-2.5 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                          />
                          <div className="flex flex-col md:flex-row gap-3">
                              <textarea
                                  placeholder="Type new conversation note..."
                                  value={newNote.text}
                                  onChange={(e) => setNewNote({...newNote, text: e.target.value})}
                                  className="flex-1 text-sm border border-slate-300 rounded-xl px-4 py-3 bg-slate-50 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none min-h-[50px]"
                              ></textarea>
                              <button 
                                  type="button"
                                  onClick={addSchoolNote}
                                  disabled={!newNote.text.trim()}
                                  className="px-5 py-3 md:py-0 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-md hover:bg-blue-700 hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shrink-0 focus:ring-4 focus:ring-blue-500/20"
                              >
                                  Save Note
                              </button>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}