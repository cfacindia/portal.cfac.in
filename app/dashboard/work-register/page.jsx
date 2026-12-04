"use client";
import React, { useState, useMemo, useEffect } from 'react';
import { 
  MdSearch, MdAddBox, MdClose, MdCheckCircle, MdOutlineAssignment, 
  MdPersonOutline, MdFilterList, MdOutlineAccessTime, MdRefresh, 
  MdInfoOutline, MdAssignmentTurnedIn, MdCancel, MdEdit, MdHistory,
  MdOutlineDomain, MdAttachFile, MdFlag, MdSend, MdWarningAmber, MdRestore
} from 'react-icons/md';

const API_BASE_URL = 'https://cfac.in';

// Helper to format ISO to HTML datetime-local input format
const formatForInput = (isoString) => isoString ? new Date(isoString).toISOString().slice(0,16) : '';

export default function WorkRegister() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [schools, setSchools] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [activeTab, setActiveTab] = useState('Pending'); 
  const [searchQuery, setSearchQuery] = useState('');
  
  // New States for Advanced Filtering
  const [selectedUserFilter, setSelectedUserFilter] = useState('All');
  const [searchRole, setSearchRole] = useState('All');
  
  // New State for School Search in the Form
  const [schoolSearchQuery, setSchoolSearchQuery] = useState('');
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  
  const [activeTask, setActiveTask] = useState(null);
  const [actionType, setActionType] = useState(''); 
  const [actionRemark, setActionRemark] = useState('');
  const [newTimelineNote, setNewTimelineNote] = useState('');

  const [formData, setFormData] = useState({
      id: null,
      title: '',
      description: '',
      priority: 'Medium',
      assigned_to: '',
      is_school_related: false,
      school_code: '',
      deadline: '',
      attachment: null
  });

  const showToast = (message, type = 'success') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
  };

  // --- SECURITY CHECK ---
  const isSuperUser = currentUser?.name === 'Shubojit Das' || 
                      currentUser?.full_name === 'Shubojit Das' || 
                      currentUser?.role === 'Chief Administrator' || 
                      currentUser?.id === 1;

  useEffect(() => {
      const storedUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
      setCurrentUser(storedUser);
      
      const loadInitialData = async () => {
          setLoading(true);
          try {
              const [tasksRes, usersRes, schoolsRes] = await Promise.all([
                  fetch(`${API_BASE_URL}/api/work-register`),
                  fetch(`${API_BASE_URL}/api/work-register/users`),
                  fetch(`${API_BASE_URL}/api/schools`)
              ]);
              
              if (tasksRes.ok) setTasks(await tasksRes.json());
              if (usersRes.ok) setUsers(await usersRes.json());
              if (schoolsRes.ok) setSchools(await schoolsRes.json());
          } catch (e) {
              console.error("Failed to load", e);
              showToast("Failed to connect to database.", "error");
          } finally {
              setLoading(false);
          }
      };
      loadInitialData();
  }, []);

  const openForm = (task = null) => {
      setSchoolSearchQuery(''); // Reset school search when opening form
      if (task) {
          setFormData({ 
              ...task, 
              deadline: formatForInput(task.deadline),
              attachment: null 
          });
      } else {
          setFormData({
              id: null, title: '', description: '', priority: 'Medium', 
              assigned_to: currentUser?.name || currentUser?.full_name || 'Admin', 
              is_school_related: false, school_code: '', deadline: '', attachment: null
          });
      }
      setIsFormOpen(true);
  };

  const handleSaveTask = async (e) => {
      e.preventDefault();
      const schoolDetails = schools.find(s => s.code === formData.school_code);
      const actualUser = currentUser?.name || currentUser?.full_name || 'Admin';
      
      const payload = new FormData();
      payload.append('id', formData.id || '');
      payload.append('title', formData.title);
      payload.append('description', formData.description);
      payload.append('priority', formData.priority);
      payload.append('assigned_to', formData.assigned_to);
      payload.append('is_school_related', formData.is_school_related);
      payload.append('school_code', formData.school_code);
      payload.append('school_name', schoolDetails ? schoolDetails.name : '');
      payload.append('deadline', formData.deadline ? new Date(formData.deadline).toISOString() : '');
      payload.append('admin_name', actualUser);
      if (formData.attachment) payload.append('attachment', formData.attachment);

      try {
          const res = await fetch(`${API_BASE_URL}/api/work-register`, { method: 'POST', body: payload });
          if (res.ok) {
              showToast(formData.id ? "Task updated." : "New task assigned.");
              setIsFormOpen(false);
              const refreshRes = await fetch(`${API_BASE_URL}/api/work-register`);
              setTasks(await refreshRes.json());
          } else {
              showToast("Failed to save task.", "error");
          }
      } catch(err) {
          showToast("Error saving task", "error");
      }
  };

  const openActionModal = (task, type) => {
      setActiveTask(task);
      setActionType(type);
      setActionRemark('');
      setIsActionModalOpen(true);
  };

  const handleProcessAction = async (e) => {
      e.preventDefault();
      if (!actionRemark.trim()) return showToast("Reason/Remarks are mandatory.", "error");
      const actualUser = currentUser?.name || currentUser?.full_name || 'Admin';

      try {
          const res = await fetch(`${API_BASE_URL}/api/work-register/${activeTask.id}/action`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  actionType, 
                  actionRemark, 
                  adminName: actualUser
              })
          });

          if (res.ok) {
              if (actionType === 'Reopen') {
                  await fetch(`${API_BASE_URL}/api/work-register/${activeTask.id}/timeline`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ text: `TASK REOPENED: ${actionRemark}`, adminName: actualUser })
                  });
              }

              showToast(`Task marked as ${actionType === 'Complete' ? 'Completed' : actionType === 'Reopen' ? 'Pending' : 'Rejected'}.`);
              setIsActionModalOpen(false);
              const refreshRes = await fetch(`${API_BASE_URL}/api/work-register`);
              setTasks(await refreshRes.json());
          } else {
              showToast("Failed to process action.", "error");
          }
      } catch(err) {
          showToast("Network error.", "error");
      }
  };

  const handleAddTimelineNote = async (e) => {
      e.preventDefault();
      if (!newTimelineNote.trim()) return;

      try {
          const res = await fetch(`${API_BASE_URL}/api/work-register/${activeTask.id}/timeline`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  text: newTimelineNote.trim(), 
                  adminName: currentUser?.name || currentUser?.full_name || 'Admin' 
              })
          });

          if (res.ok) {
              const data = await res.json();
              setTasks(tasks.map(t => t.id === activeTask.id ? { ...t, timeline: data.timeline } : t));
              setActiveTask({ ...activeTask, timeline: data.timeline }); 
              setNewTimelineNote('');
              showToast("Note added.");
          } else {
              showToast("Failed to save note.", "error");
          }
      } catch(err) {
          showToast("Failed to save note.", "error");
      }
  };

  const getTabCount = (tab) => {
      if (tab === 'School Tasks') {
          return tasks.filter(t => t.is_school_related === 1 || t.is_school_related === true).length;
      }
      return tasks.filter(t => t.status === tab && !(t.is_school_related === 1 || t.is_school_related === true)).length;
  };

  const filteredTasks = useMemo(() => {
      return tasks.filter(t => {
          // Tab Segregation Logic
          const isSchoolTask = t.is_school_related === 1 || t.is_school_related === true;
          if (activeTab === 'School Tasks') {
              if (!isSchoolTask) return false;
          } else {
              if (isSchoolTask) return false;
              if (t.status !== activeTab) return false;
          }

          // User Filter Logic
          if (selectedUserFilter !== 'All') {
              if (searchRole === 'Assigned To' && t.assigned_to !== selectedUserFilter) return false;
              if (searchRole === 'Assigned By' && t.created_by !== selectedUserFilter) return false;
              if (searchRole === 'All' && t.assigned_to !== selectedUserFilter && t.created_by !== selectedUserFilter) return false;
          }

          // Search Bar Logic
          if (searchQuery) {
              const query = searchQuery.toLowerCase();
              const matchesTitle = t.title?.toLowerCase().includes(query);
              const matchesDesc = t.description?.toLowerCase().includes(query);
              const matchesSchool = t.school_name?.toLowerCase().includes(query) || t.school_code?.toLowerCase().includes(query);
              
              let matchesName = false;
              if (searchRole === 'Assigned To' || searchRole === 'All') {
                  matchesName = matchesName || t.assigned_to?.toLowerCase().includes(query);
              }
              if (searchRole === 'Assigned By' || searchRole === 'All') {
                  matchesName = matchesName || t.created_by?.toLowerCase().includes(query);
              }

              if (!matchesTitle && !matchesDesc && !matchesSchool && !matchesName) return false;
          }
          return true;
      });
  }, [tasks, activeTab, searchQuery, selectedUserFilter, searchRole]);

  const getPriorityColor = (priority) => {
      switch(priority) {
          case 'Urgent': return 'bg-red-50 text-red-700 border-red-200';
          case 'Medium': return 'bg-amber-50 text-amber-700 border-amber-200';
          case 'Low': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
          default: return 'bg-slate-50 text-slate-700 border-slate-200';
      }
  };

  return (
    <div
      className="flex flex-col min-h-full w-full bg-[#f8fafc] text-slate-800"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');`,
        }}
      />

      {toast && (
        <div
          className={`fixed top-6 left-1/2 -translate-x-1/2 z-[300] px-6 py-3 rounded-full shadow-lg font-bold text-sm animate-in slide-in-from-top-4 fade-in duration-300 ${
            toast.type === 'error'
              ? 'bg-red-600 text-white shadow-red-200'
              : 'bg-emerald-600 text-white shadow-emerald-200'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* HEADER */}
      <div className="px-4 md:px-8 py-5 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Office Work Register
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Centralized task delegation and operations tracker.
          </p>
        </div>

        <button
          onClick={() => openForm(null)}
          className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-md whitespace-nowrap"
        >
          <MdAddBox className="text-lg" /> Create Task
        </button>
      </div>

      {/* TABS & ADVANCED FILTERS */}
      <div className="px-8 bg-slate-50 border-b border-slate-200 flex flex-col gap-4 shrink-0 pt-4 pb-4">
          {/* Tabs */}
          <div className="flex gap-6 border-b border-slate-200 w-full overflow-x-auto px-1">
              {['Pending', 'Completed', 'Rejected', 'School Tasks'].map(tab => (
                  <button 
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`pb-3 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${
                          activeTab === tab ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                      }`}
                  >
                      {tab}
                      <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded-full border border-slate-200">
                          {getTabCount(tab)}
                      </span>
                  </button>
              ))}
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row gap-4 w-full">
              <div className="flex gap-2 flex-col sm:flex-row w-full md:w-auto shrink-0">
                  <select 
                      value={searchRole}
                      onChange={(e) => setSearchRole(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all"
                  >
                      <option value="All">Any Role</option>
                      <option value="Assigned To">Assigned To</option>
                      <option value="Assigned By">Assigned By</option>
                  </select>
                  
                  <select 
                      value={selectedUserFilter}
                      onChange={(e) => setSelectedUserFilter(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all min-w-[160px]"
                  >
                      <option value="All">All Users</option>
                      {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                  </select>
              </div>

              <div className="relative w-full flex-1">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
                  <input 
                      type="text" 
                      placeholder="Search by task, keyword, school, or person name..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all"
                  />
              </div>
          </div>
      </div>

      {/* MAIN DATA LIST */}
      <div className="flex-1 p-4 md:p-8">
          <div className="max-w-[1400px] mx-auto space-y-4">
              
              {loading ? (
                  <div className="p-12 text-center text-slate-400 font-bold animate-pulse">Loading register...</div>
              ) : filteredTasks.length === 0 ? (
                  <div className="p-16 text-center bg-white border border-slate-200 rounded-2xl shadow-sm">
                      <MdOutlineAssignment className="text-5xl text-slate-200 mx-auto mb-3" />
                      <p className="text-sm font-bold text-slate-500">No {activeTab.toLowerCase()} tasks found.</p>
                  </div>
              ) : (
                  filteredTasks.map(task => {
                      const isOverdue = task.status === 'Pending' && task.deadline && new Date() > new Date(task.deadline);

                      return (
                          <div key={task.id} className={`bg-white p-5 rounded-2xl border shadow-sm hover:shadow-md transition-shadow flex flex-col lg:flex-row gap-5 ${isOverdue ? 'border-red-300 bg-red-50/20' : 'border-slate-200'}`}>
                              
                              <div className="flex-1 min-w-0">
                                  <div className="flex items-center flex-wrap gap-2 mb-2">
                                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border flex items-center gap-1 w-fit ${getPriorityColor(task.priority)}`}>
                                          <MdFlag className="text-sm" /> {task.priority}
                                      </span>
                                      {task.is_school_related ? (
                                          <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border border-indigo-200 bg-indigo-50 text-indigo-700 flex items-center gap-1 w-fit truncate">
                                              <MdOutlineDomain className="text-sm" /> {task.school_name}
                                          </span>
                                      ) : null}
                                      {isOverdue && (
                                          <span className="px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border border-red-500 bg-red-600 text-white flex items-center gap-1 w-fit animate-pulse">
                                              <MdWarningAmber className="text-sm" /> Overdue
                                          </span>
                                      )}
                                  </div>
                                  <h3 className="text-lg font-black text-slate-900 mb-1.5">{task.title}</h3>
                                  <p className="text-sm font-medium text-slate-600 line-clamp-2 leading-relaxed">{task.description}</p>
                              </div>

                              <div className={`w-full lg:w-64 shrink-0 rounded-xl p-4 border flex flex-col justify-center gap-3 ${isOverdue ? 'bg-red-50/50 border-red-100' : 'bg-slate-50 border-slate-100'}`}>
                                  <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Created On</span>
                                      <span className="text-xs font-semibold text-slate-700">
                                          {task.created_at ? new Date(task.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Unknown'}
                                      </span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Assigned To</span>
                                      <span className="text-sm font-bold text-blue-700 truncate max-w-[120px]" title={task.assigned_to}>{task.assigned_to}</span>
                                  </div>
                                  <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Created By</span>
                                      <span className="text-sm font-semibold text-slate-700 truncate max-w-[120px]" title={task.created_by}>{task.created_by}</span>
                                  </div>
                                  <div className={`flex items-center justify-between border-t pt-2 ${isOverdue ? 'border-red-200' : 'border-slate-200'}`}>
                                      <span className={`text-[10px] font-bold uppercase tracking-widest ${isOverdue ? 'text-red-500' : 'text-slate-400'}`}>Deadline</span>
                                      <span className={`text-xs font-bold ${isOverdue ? 'text-red-600' : 'text-slate-600'}`}>
                                          {task.deadline ? new Date(task.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute:'2-digit' }) : 'No Deadline'}
                                      </span>
                                  </div>
                              </div>

                              <div className="w-full lg:w-auto shrink-0 flex lg:flex-col items-center lg:items-end justify-end gap-2 border-t lg:border-t-0 border-slate-100 pt-4 lg:pt-0">
                                  <button 
                                      onClick={() => { setActiveTask(task); setIsTimelineOpen(true); }}
                                      className="w-full lg:w-auto px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-sm text-xs font-bold flex items-center justify-center gap-1.5"
                                  >
                                      <MdHistory className="text-lg" /> Timeline
                                  </button>
                                  
                                  {task.status === 'Pending' && (
                                      <>
                                          <button 
                                              onClick={() => openForm(task)}
                                              className="w-full lg:w-auto px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors shadow-sm text-xs font-bold flex items-center justify-center gap-1.5"
                                          >
                                              <MdEdit className="text-lg" /> Edit
                                          </button>
                                          <div className="flex gap-2 w-full lg:w-auto">
                                              <button 
                                                  onClick={() => openActionModal(task, 'Complete')}
                                                  className="flex-1 lg:flex-none px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                                              >
                                                  <MdCheckCircle className="text-base" /> Complete
                                              </button>
                                              <button 
                                                  onClick={() => openActionModal(task, 'Reject')}
                                                  className="flex-1 lg:flex-none px-4 py-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 transition-colors shadow-sm text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                                              >
                                                  <MdCancel className="text-base" /> Reject
                                              </button>
                                          </div>
                                      </>
                                  )}

                                  {/* REOPEN BUTTON FOR SUPER USERS ONLY */}
                                  {task.status === 'Completed' && isSuperUser && (
                                      <button 
                                          onClick={() => openActionModal(task, 'Reopen')}
                                          className="w-full lg:w-auto px-4 py-2 rounded-lg bg-amber-100 border border-amber-300 text-amber-800 hover:bg-amber-200 transition-colors shadow-sm text-xs font-bold flex items-center justify-center gap-1.5 mt-2"
                                      >
                                          <MdRestore className="text-lg" /> Reopen Task
                                      </button>
                                  )}
                                  
                                  {task.status !== 'Pending' && (
                                      <div className="text-right w-full lg:w-auto bg-slate-50 p-2.5 rounded-lg border border-slate-200 mt-2">
                                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Processed By</p>
                                          <p className={`text-xs font-black ${task.status === 'Completed' ? 'text-emerald-700' : 'text-red-700'}`}>
                                              {task.completed_by}
                                          </p>
                                      </div>
                                  )}
                              </div>
                          </div>
                      );
                  })
              )}
          </div>
      </div>

      {/* ================================================================= */}
      {/* MODAL 1: CREATE / EDIT TASK */}
      {/* ================================================================= */}
      {isFormOpen && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsFormOpen(false)}></div>
              
              <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300" style={{ fontFamily: "'Inter', sans-serif" }}>
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900">{formData.id ? 'Edit Work Task' : 'Assign New Work'}</h3>
                          <p className="text-xs font-medium text-slate-500 mt-1">Delegate responsibilities to the team.</p>
                      </div>
                      <button onClick={() => setIsFormOpen(false)} className="p-2 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors">
                          <MdClose className="text-lg" />
                      </button>
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                      <form id="task-form" onSubmit={handleSaveTask} className="space-y-5">
                          <div>
                              <label className="text-xs font-bold text-slate-600 mb-1.5 block">Task Title <span className="text-red-500">*</span></label>
                              <input 
                                  type="text" required 
                                  value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})}
                                  placeholder="e.g., Dispatch documents"
                                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-900 outline-none focus:border-blue-500 shadow-sm"
                              />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-slate-600 mb-1.5 block">Detailed Description <span className="text-red-500">*</span></label>
                              <textarea 
                                  required rows="4"
                                  value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})}
                                  placeholder="Provide clear instructions..."
                                  className="w-full px-4 py-3 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-900 outline-none focus:border-blue-500 shadow-sm resize-none"
                              ></textarea>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="text-xs font-bold text-slate-600 mb-1.5 block">Priority</label>
                                  <select 
                                      value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})}
                                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm cursor-pointer"
                                  >
                                      <option value="Urgent">🚨 Urgent</option>
                                      <option value="Medium">⚡ Medium</option>
                                      <option value="Low">🟢 Low</option>
                                  </select>
                              </div>
                              <div>
                                  <label className="text-xs font-bold text-slate-600 mb-1.5 block">Assign To <span className="text-red-500">*</span></label>
                                  <select 
                                      required value={formData.assigned_to} onChange={e => setFormData({...formData, assigned_to: e.target.value})}
                                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-bold text-blue-700 outline-none focus:border-blue-500 shadow-sm cursor-pointer"
                                  >
                                      <option value="">Select User...</option>
                                      {users.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                                  </select>
                              </div>
                          </div>

                          <div>
                              <label className="text-xs font-bold text-slate-600 mb-1.5 block">Deadline (Optional)</label>
                              <input 
                                  type="datetime-local" 
                                  value={formData.deadline} 
                                  onChange={e => setFormData({...formData, deadline: e.target.value})}
                                  disabled={formData.id && formData.created_by !== (currentUser?.name || currentUser?.full_name) && !isSuperUser}
                                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-900 outline-none focus:border-blue-500 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                              />
                              {formData.id && formData.created_by !== (currentUser?.name || currentUser?.full_name) && !isSuperUser && (
                                  <p className="text-[10px] text-red-500 mt-1 font-bold">Only the task creator can modify deadlines.</p>
                              )}
                          </div>

                          <div className="pt-2 border-t border-slate-100">
                              <label className="flex items-center gap-2 cursor-pointer mb-3">
                                  <input 
                                      type="checkbox" 
                                      checked={formData.is_school_related}
                                      onChange={e => setFormData({...formData, is_school_related: e.target.checked, school_code: ''})}
                                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                                  />
                                  <span className="text-sm font-bold text-slate-700">Is this task related to a specific school?</span>
                              </label>

                              {formData.is_school_related && (
                                  <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 animate-in fade-in slide-in-from-top-2">
                                      <label className="text-[10px] font-bold text-indigo-700 uppercase tracking-widest mb-3 block flex items-center gap-1.5">
                                          <MdOutlineDomain className="text-sm"/> Select Associated Institution <span className="text-red-500">*</span>
                                      </label>
                                      
                                      {/* Search Bar for Schools */}
                                      <div className="relative mb-3">
                                          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400 text-lg" />
                                          <input 
                                              type="text"
                                              placeholder="Search by school name or code..."
                                              value={schoolSearchQuery}
                                              onChange={(e) => setSchoolSearchQuery(e.target.value)}
                                              className="w-full pl-9 pr-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm font-medium text-slate-700 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-sm transition-all"
                                          />
                                      </div>

                                      {/* Filtered Dropdown Listbox */}
                                      <div className="bg-white border border-indigo-200 rounded-lg overflow-hidden shadow-sm">
                                          <select 
                                              required={formData.is_school_related}
                                              size="5"
                                              value={formData.school_code} 
                                              onChange={e => setFormData({...formData, school_code: e.target.value})}
                                              className="w-full p-2 bg-transparent text-sm font-bold text-slate-800 outline-none cursor-pointer custom-scrollbar"
                                              style={{ minHeight: '120px' }}
                                          >
                                              {schools
                                                  .filter(s => (s.name || '').toLowerCase().includes(schoolSearchQuery.toLowerCase()) || (s.code || '').toLowerCase().includes(schoolSearchQuery.toLowerCase()))
                                                  .map(s => (
                                                      <option key={s.code} value={s.code} className="p-2.5 hover:bg-indigo-50 border-b border-slate-50 last:border-0">
                                                          {s.name} ({s.code})
                                                      </option>
                                                  ))
                                              }
                                              {schools.filter(s => (s.name || '').toLowerCase().includes(schoolSearchQuery.toLowerCase()) || (s.code || '').toLowerCase().includes(schoolSearchQuery.toLowerCase())).length === 0 && (
                                                  <option disabled className="p-2.5 text-slate-400 italic font-medium">No institutions matched your search.</option>
                                              )}
                                          </select>
                                      </div>
                                      
                                      <p className="text-[10px] text-indigo-500 font-semibold mt-2 px-1">
                                          Click to select from the list above.
                                      </p>
                                  </div>
                              )}
                          </div>

                          <div>
                              <label className="text-xs font-bold text-slate-600 mb-1.5 block flex items-center gap-1"><MdAttachFile /> Attachments (Optional)</label>
                              <input 
                                  type="file" 
                                  onChange={e => setFormData({...formData, attachment: e.target.files[0]})}
                                  className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg p-2.5 font-medium cursor-pointer" 
                              />
                          </div>
                      </form>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 shrink-0">
                      <button onClick={() => setIsFormOpen(false)} className="py-2.5 rounded-lg font-bold text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors">Cancel</button>
                      <button type="submit" form="task-form" className="py-2.5 rounded-lg font-bold text-sm text-white bg-slate-900 hover:bg-black shadow-md transition-all">
                          {formData.id ? 'Save Changes' : 'Assign Task'}
                      </button>
                  </div>
              </div>
          </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: PROCESS ACTION (COMPLETE / REJECT / REOPEN) */}
      {/* ================================================================= */}
      {isActionModalOpen && activeTask && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4" style={{ fontFamily: "'Inter', sans-serif" }}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-slate-200 animate-in zoom-in-95 duration-200">
                  <div className={`p-5 border-b border-slate-100 flex items-center gap-3 ${actionType === 'Complete' ? 'bg-emerald-50' : actionType === 'Reopen' ? 'bg-amber-50' : 'bg-red-50'}`}>
                      {actionType === 'Complete' ? <MdAssignmentTurnedIn className="text-emerald-600 text-2xl" /> : actionType === 'Reopen' ? <MdRestore className="text-amber-600 text-2xl" /> : <MdCancel className="text-red-600 text-2xl" />}
                      <div>
                          <h3 className={`text-lg font-black ${actionType === 'Complete' ? 'text-emerald-900' : actionType === 'Reopen' ? 'text-amber-900' : 'text-red-900'}`}>
                              {actionType === 'Reopen' ? 'Reopen Completed Task' : `Mark as ${actionType}`}
                          </h3>
                          <p className={`text-xs font-semibold mt-0.5 ${actionType === 'Complete' ? 'text-emerald-700/70' : actionType === 'Reopen' ? 'text-amber-700/70' : 'text-red-700/70'}`}>
                              {actionType === 'Reopen' ? 'Reset status to Pending.' : 'Finalize this task and log it to the register.'}
                          </p>
                      </div>
                  </div>
                  
                  <form onSubmit={handleProcessAction}>
                      <div className="p-6 space-y-5">
                          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Target Task</p>
                              <p className="font-bold text-slate-900">{activeTask.title}</p>
                          </div>
                          <div>
                              <label className="text-xs font-bold text-slate-700 mb-2 block">
                                  {actionType === 'Complete' ? 'Closing Remarks / Summary' : actionType === 'Reopen' ? 'Reason for Reopening' : 'Reason for Rejection'} <span className="text-red-500">*</span>
                              </label>
                              <textarea 
                                  required rows="3"
                                  value={actionRemark} onChange={e => setActionRemark(e.target.value)}
                                  placeholder={actionType === 'Complete' ? "Briefly describe what was done..." : actionType === 'Reopen' ? "Why is this being reopened?" : "Why is this task being rejected?"}
                                  className={`w-full px-4 py-3 bg-white border border-slate-300 rounded-xl text-sm font-medium text-slate-900 outline-none focus:ring-2 shadow-sm resize-none ${actionType === 'Complete' ? 'focus:border-emerald-500 focus:ring-emerald-100' : actionType === 'Reopen' ? 'focus:border-amber-500 focus:ring-amber-100' : 'focus:border-red-500 focus:ring-red-100'}`}
                              ></textarea>
                          </div>
                      </div>
                      
                      <div className="p-5 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                          <button type="button" onClick={() => setIsActionModalOpen(false)} className="px-5 py-2.5 rounded-lg font-bold text-sm text-slate-600 bg-white border border-slate-300 hover:bg-slate-50 transition-colors">Cancel</button>
                          <button type="submit" className={`px-5 py-2.5 rounded-lg font-bold text-sm text-white shadow-md transition-all flex items-center gap-2 ${actionType === 'Complete' ? 'bg-emerald-600 hover:bg-emerald-700' : actionType === 'Reopen' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'}`}>
                              {actionType === 'Complete' ? <MdCheckCircle /> : actionType === 'Reopen' ? <MdRestore /> : <MdCancel />} Confirm {actionType}
                          </button>
                      </div>
                  </form>
              </div>
          </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: TIMELINE & LOGBOOK */}
      {/* ================================================================= */}
      {isTimelineOpen && activeTask && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsTimelineOpen(false)}></div>
              
              <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300" style={{ fontFamily: "'Inter', sans-serif" }}>
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900 mb-1 leading-snug flex items-center gap-2"><MdHistory className="text-blue-600" /> Task Timeline</h3>
                          <p className="text-xs font-bold text-slate-500 truncate w-64">{activeTask.title}</p>
                      </div>
                      <button onClick={() => setIsTimelineOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors shrink-0">
                          <MdClose className="text-xl" />
                      </button>
                  </div>

                  {activeTask.status !== 'Pending' && (
                      <div className={`m-5 p-4 rounded-xl border ${activeTask.status === 'Completed' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'} shrink-0`}>
                          <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${activeTask.status === 'Completed' ? 'text-emerald-700' : 'text-red-700'}`}>
                              Official {activeTask.status} Remarks
                          </p>
                          <p className="text-sm font-bold text-slate-900">"{activeTask.remarks}"</p>
                          <p className="text-[10px] font-bold text-slate-500 mt-2">By {activeTask.completed_by} on {new Date(activeTask.completed_at).toLocaleDateString('en-IN')}</p>
                      </div>
                  )}

                  <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50 custom-scrollbar">
                      {activeTask.timeline && activeTask.timeline.length > 0 ? (
                          activeTask.timeline.map((note, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-bottom-2">
                                  <div className="flex justify-between items-start mb-2 gap-2">
                                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">{note.addedBy}</span>
                                      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 shrink-0">
                                          {new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                      </span>
                                  </div>
                                  <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">{note.text}</p>
                              </div>
                          ))
                      ) : (
                          <div className="text-center py-10 text-sm font-semibold text-slate-400">No notes recorded in this timeline yet.</div>
                      )}
                  </div>

                  <div className="p-5 border-t border-slate-200 bg-white shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                      <form onSubmit={handleAddTimelineNote} className="flex flex-col gap-3">
                          <textarea
                              placeholder="Type a new update or note..."
                              value={newTimelineNote}
                              onChange={(e) => setNewTimelineNote(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleAddTimelineNote(e)}
                              className="w-full text-sm border border-slate-300 rounded-xl px-4 py-3 bg-slate-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all resize-none min-h-[60px]"
                          ></textarea>
                          <div className="flex justify-end">
                              <button 
                                  type="submit"
                                  disabled={!newTimelineNote.trim()}
                                  className="px-6 py-2.5 bg-slate-900 text-white rounded-lg font-bold text-sm shadow-md hover:bg-black transition-all disabled:opacity-50 flex items-center gap-2"
                              >
                                  <MdSend /> Post Note
                              </button>
                          </div>
                      </form>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}