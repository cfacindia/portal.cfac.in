"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, 
  MdAddBox, 
  MdClose,
  MdPublic,
  MdOutlineDomain,
  MdEdit,
  MdDeleteOutline,
  MdCheckCircleOutline,
  MdFilterList
} from 'react-icons/md';

export default function WorkflowTasks() {
  const [tasks, setTasks] = useState([]);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Search, Tab, and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('global'); // 'global' or 'specific'
  const [schoolFilter, setSchoolFilter] = useState(''); // Empty string means 'All Schools'
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState(null);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
      task_name: '',
      description: '',
      is_global: true,
      target_school_code: 'ALL'
  });

  useEffect(() => {
    fetchTasks();
    fetchSchools();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/exam-ops/tasks`);
      if (res.ok) setTasks(await res.json());
    } catch (err) {
      console.error("Failed to load tasks", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchSchools = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/schools');
          if (res.ok) setSchools(await res.json());
      } catch (err) { console.error(err); }
  };

  const openTaskModal = (task = null) => {
      setActiveTask(task);
      if (task) {
          setFormData({
              task_name: task.task_name,
              description: task.description || '',
              is_global: task.is_global === 1,
              target_school_code: task.target_school_code || 'ALL'
          });
      } else {
          setFormData({
              task_name: '',
              description: '',
              is_global: activeTab === 'global', // Default to current tab
              target_school_code: 'ALL'
          });
      }
      setIsModalOpen(true);
  };

  const handleSaveTask = async (e) => {
      e.preventDefault();
      setSaving(true);
      const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

      const url = activeTask ? `http://localhost:5000/api/exam-ops/tasks/${activeTask.id}` : 'http://localhost:5000/api/exam-ops/tasks';
      const method = activeTask ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, {
              method: method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  task_name: formData.task_name,
                  description: formData.description,
                  is_global: formData.is_global,
                  target_school_code: formData.is_global ? 'ALL' : formData.target_school_code,
                  admin_name: currentUser.name || currentUser.full_name || 'Admin'
              })
          });

          if (res.ok) {
              fetchTasks();
              setIsModalOpen(false);
              // Switch tab automatically if they created a task for the other tab
              setActiveTab(formData.is_global ? 'global' : 'specific');
          } else {
              alert("Failed to save task.");
          }
      } catch (err) {
          alert("Network error.");
      } finally {
          setSaving(false);
      }
  };

  const handleDeleteTask = async (id) => {
      if (!confirm("Are you sure you want to permanently delete this task requirement?")) return;
      try {
          const res = await fetch(`http://localhost:5000/api/exam-ops/tasks/${id}`, { method: 'DELETE' });
          if (res.ok) fetchTasks();
      } catch (err) {
          alert("Network error.");
      }
  };

  // Complex Filter Logic: Tab -> School Dropdown -> Search Query
  const displayedTasks = tasks.filter(t => {
      // 1. Text Search Filter
      const matchesSearch = t.task_name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            t.target_school_code.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      // 2. Tab Filter
      if (activeTab === 'global') {
          return t.is_global === 1;
      } else {
          // 'specific' tab
          if (t.is_global === 1) return false;
          
          // 3. School Dropdown Filter (only applies if on 'specific' tab)
          if (schoolFilter && schoolFilter !== '') {
              return t.target_school_code === schoolFilter;
          }
          return true; // If no specific school is selected, show all specific tasks
      }
  });

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-white">
      
      {/* EDGE-TO-EDGE HEADER */}
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Workflow Tasks</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Define mandatory operational checklists for exam execution.</p>
        </div>

        <button 
            onClick={() => openTaskModal(null)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-sm"
        >
            <MdAddBox className="text-lg" /> Create New Task
        </button>
      </div>

      {/* TAB NAVIGATION BAR */}
      <div className="flex border-b border-slate-200 px-8 bg-white shrink-0 pt-2">
          <button 
              onClick={() => setActiveTab('global')}
              className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === 'global' ? 'border-blue-600 text-blue-700 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
          >
              <MdPublic className="text-lg" /> Global Tasks 
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] ml-1">{tasks.filter(t => t.is_global === 1).length}</span>
          </button>
          <button 
              onClick={() => setActiveTab('specific')}
              className={`py-3 px-6 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${
                  activeTab === 'specific' ? 'border-blue-600 text-blue-700 bg-blue-50/50' : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
          >
              <MdOutlineDomain className="text-lg" /> School Specific Tasks
              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full text-[10px] ml-1">{tasks.filter(t => t.is_global === 0).length}</span>
          </button>
      </div>

      {/* EDGE-TO-EDGE TOOLBAR */}
      <div className="px-8 py-3 bg-slate-50 border-b border-slate-200 flex flex-col md:flex-row items-center justify-between gap-6 shrink-0 h-[70px]">
          <div className="relative w-full md:max-w-md">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl" />
              <input 
                  type="text" 
                  placeholder="Search tasks..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-all"
              />
          </div>
          
          {/* DYNAMIC SCHOOL FILTER (Only visible on Specific tab) */}
          {activeTab === 'specific' && (
              <div className="flex items-center gap-3 w-full md:w-auto animate-fade-in">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest whitespace-nowrap flex items-center gap-1"><MdFilterList /> Filter:</span>
                  <select 
                      value={schoolFilter} 
                      onChange={(e) => setSchoolFilter(e.target.value)}
                      className="w-full md:w-64 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 outline-none focus:border-blue-500 shadow-sm transition-colors cursor-pointer"
                  >
                      <option value="">All Schools</option>
                      {schools.map(s => (
                          <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
                      ))}
                  </select>
              </div>
          )}
      </div>

      {/* FULL-BLEED DATA TABLE */}
      <div className="flex-1 overflow-y-auto bg-white relative">
          <table className="w-full text-left border-collapse table-fixed">
              <thead className="sticky top-0 z-10 bg-slate-100 shadow-sm border-b border-slate-200">
                  <tr>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[45%]">Task Details</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[20%]">Scope / Target</th>
                      <th className="px-4 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest w-[15%]">Added By</th>
                      <th className="px-8 py-4 text-[11px] font-bold text-slate-500 uppercase tracking-widest text-right w-[20%]">Action</th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                  {loading ? (
                      <tr><td colSpan="4" className="p-12 text-center text-slate-400 font-bold animate-pulse">Loading task definitions...</td></tr>
                  ) : displayedTasks.length === 0 ? (
                      <tr><td colSpan="4" className="p-12 text-center text-slate-500 font-medium">No tasks found in this category.</td></tr>
                  ) : (
                      displayedTasks.map((task) => (
                          <tr key={task.id} className="hover:bg-slate-50/70 transition-colors group">
                              <td className="px-8 py-4 truncate">
                                  <div className="flex items-start gap-4">
                                      <div className={`w-8 h-8 rounded-lg mt-0.5 flex items-center justify-center shrink-0 ${task.is_global ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-blue-50 text-blue-600 border border-blue-100'}`}>
                                          <MdCheckCircleOutline className="text-lg" />
                                      </div>
                                      <div className="truncate">
                                          <p className="font-bold text-slate-900 text-sm truncate" title={task.task_name}>{task.task_name}</p>
                                          <p className="text-xs text-slate-500 mt-1 truncate pr-6" title={task.description}>{task.description || 'No description provided.'}</p>
                                      </div>
                                  </div>
                              </td>
                              <td className="px-4 py-4">
                                  {task.is_global ? (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase tracking-widest border border-emerald-200">
                                          <MdPublic /> Global Task
                                      </span>
                                  ) : (
                                      <div>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 text-[10px] font-bold uppercase tracking-widest border border-blue-200 mb-1">
                                            <MdOutlineDomain /> School Specific
                                        </span>
                                        <p className="text-[10px] font-mono font-bold text-slate-500 truncate" title={task.target_school_code}>{task.target_school_code}</p>
                                      </div>
                                  )}
                              </td>
                              <td className="px-4 py-4">
                                  <p className="text-xs font-semibold text-slate-700 truncate">{task.created_by}</p>
                                  <p className="text-[10px] font-medium text-slate-400 mt-0.5">{new Date(task.created_at).toLocaleDateString('en-IN')}</p>
                              </td>
                              <td className="px-8 py-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                      <button 
                                          onClick={() => openTaskModal(task)}
                                          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-all shadow-sm"
                                          title="Edit Task"
                                      >
                                          <MdEdit className="text-lg" />
                                      </button>
                                      <button 
                                          onClick={() => handleDeleteTask(task.id)}
                                          className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-300 hover:bg-red-50 transition-all shadow-sm"
                                          title="Delete Task"
                                      >
                                          <MdDeleteOutline className="text-lg" />
                                      </button>
                                  </div>
                              </td>
                          </tr>
                      ))
                  )}
              </tbody>
          </table>
      </div>

      {/* TASK DEFINITION MODAL */}
      {isModalOpen && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
              
              <div className="w-full max-w-md bg-white h-full shadow-2xl relative z-10 flex flex-col animate-fade-in border-l border-slate-200">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900">{activeTask ? 'Edit Workflow Task' : 'New Workflow Task'}</h3>
                          <p className="text-xs font-semibold text-slate-500 mt-1">Checklist Configuration</p>
                      </div>
                      <button onClick={() => setIsModalOpen(false)} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-red-500 transition-colors shadow-sm">
                          <MdClose className="text-lg" />
                      </button>
                  </div>

                  <div className="p-6 flex-1 overflow-y-auto">
                      <form id="task-form" onSubmit={handleSaveTask} className="space-y-6">
                          
                          {/* Scope Selection */}
                          <div className="bg-slate-50 p-1.5 rounded-xl border border-slate-200 flex">
                              <button 
                                  type="button"
                                  onClick={() => setFormData({...formData, is_global: true})}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${formData.is_global ? 'bg-white shadow-sm text-slate-900 border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  <MdPublic className="text-base" /> Global Task
                              </button>
                              <button 
                                  type="button"
                                  onClick={() => setFormData({...formData, is_global: false})}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${!formData.is_global ? 'bg-white shadow-sm text-slate-900 border border-slate-200/50' : 'text-slate-500 hover:text-slate-700'}`}
                              >
                                  <MdOutlineDomain className="text-base" /> School Specific
                              </button>
                          </div>

                          {/* Conditional School Dropdown */}
                          {!formData.is_global && (
                              <div className="animate-fade-in">
                                  <label className="text-[11px] font-bold text-blue-600 uppercase tracking-widest block mb-2">Target Institution <span className="text-red-500">*</span></label>
                                  <select 
                                      required
                                      value={formData.target_school_code}
                                      onChange={(e) => setFormData({...formData, target_school_code: e.target.value})}
                                      className="w-full px-4 py-3 bg-white border border-blue-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors cursor-pointer"
                                  >
                                      <option value="ALL" disabled>-- Select a School --</option>
                                      {schools.map(school => (
                                          <option key={school.code} value={school.code}>{school.name} ({school.code})</option>
                                      ))}
                                  </select>
                              </div>
                          )}

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Task Name <span className="text-red-500">*</span></label>
                              <input 
                                  type="text" 
                                  required
                                  placeholder="e.g. Dispatch Question Papers"
                                  value={formData.task_name}
                                  onChange={e => setFormData({...formData, task_name: e.target.value})}
                                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors"
                              />
                          </div>

                          <div>
                              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-2">Detailed Description (Optional)</label>
                              <textarea 
                                  rows="4"
                                  value={formData.description}
                                  onChange={e => setFormData({...formData, description: e.target.value})}
                                  placeholder="Provide instructions for the admin executing this task..."
                                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-blue-500 shadow-sm transition-colors resize-none"
                              ></textarea>
                          </div>
                          
                          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-3 mt-4">
                              <MdCheckCircleOutline className="text-slate-400 text-xl shrink-0 mt-0.5" />
                              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                                  {formData.is_global 
                                    ? "This task will automatically appear on the pre-exam checklist for ALL scheduled centers." 
                                    : "This task will ONLY appear on the checklist for the specifically selected school."}
                              </p>
                          </div>
                      </form>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 shrink-0">
                      <button 
                          onClick={() => setIsModalOpen(false)}
                          className="py-3 rounded-xl font-bold text-sm text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors shadow-sm"
                      >
                          Cancel
                      </button>
                      <button 
                          type="submit"
                          form="task-form"
                          disabled={saving}
                          className="py-3 rounded-xl font-bold text-sm text-white bg-blue-600 hover:bg-blue-700 shadow-md transition-all disabled:opacity-50 flex justify-center items-center gap-2 border border-transparent"
                      >
                          {saving ? 'Saving...' : 'Save Task'}
                      </button>
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}