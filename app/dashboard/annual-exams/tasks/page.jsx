"use client";
import React, { useState, useEffect, useMemo } from 'react';
import {
  MdSearch,
  MdAdd,
  MdClose,
  MdPublic,
  MdOutlineDomain,
  MdEdit,
  MdDeleteOutline,
  MdCheckCircleOutline,
  MdCheckCircle,
  MdWarningAmber,
  MdRefresh,
  MdPlaylistAddCheck,
  MdCheck,
  MdFilterList,
  MdApartment,
  MdAccountBalance,
  MdPlace
} from 'react-icons/md';

export default function WorkflowTasks() {
  const [tasks, setTasks] = useState([]);
  const [schools, setSchools] = useState([]);
  const [centers, setCenters] = useState([]);
  const [centerFilter, setCenterFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Search, Tab, and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('global'); // 'global' | 'school' | 'center'
  const [schoolFilter, setSchoolFilter] = useState('');

  // Modal & Drawer States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, task: null });
  const [activeTask, setActiveTask] = useState(null);
  const [saving, setSaving] = useState(false);
  const [schoolPickerSearch, setSchoolPickerSearch] = useState('');
  const [centerPickerSearch, setCenterPickerSearch] = useState('');
  const [toast, setToast] = useState(null);

  const [formData, setFormData] = useState({
    task_name: '',
    description: '',
    is_global: true,
    task_type: 'global', // 'global' | 'school' | 'center'
    target_school_code: 'ALL',
    target_center_code: 'ALL'
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetchTasks(false);
    fetchSchools();
    fetchCenters();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (deleteModal.open) setDeleteModal({ open: false, task: null });
        else if (isModalOpen) setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteModal.open, isModalOpen]);

  const fetchTasks = async (isBackgroundSync = false) => {
    if (isBackgroundSync) setSyncing(true);
    else setLoading(true);

    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/tasks`);
      if (res.ok) {
        setTasks(await res.json());
        if (isBackgroundSync) showToast('Workflow tasks synced.');
      } else {
        setTasks([]);
      }
    } catch (err) {
      console.error("Failed to load tasks", err);
      showToast('Connection error. Could not load tasks.', 'error');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  const fetchCenters = async () => {
    try {
      const res = await fetch('https://cfac.in/api/exam-ops/centers?session=2026');
      if (res.ok) setCenters(await res.json());
    } catch (err) {
      console.error("Failed to load centers in tasks:", err);
    }
  };

  const fetchSchools = async () => {
    try {
      const res = await fetch('https://cfac.in/api/schools');
      if (res.ok) setSchools(await res.json());
    } catch (err) {
      console.error(err);
    }
  };

  // Lookup map to display school names alongside codes
  const schoolMap = useMemo(() => {
    const map = {};
    schools.forEach((s) => {
      map[s.code] = s;
    });
    return map;
  }, [schools]);

  // Lookup map to display exam center names alongside codes
  const centerMap = useMemo(() => {
    const map = {};
    centers.forEach((c) => {
      map[c.center_code] = c;
    });
    return map;
  }, [centers]);

  const openTaskModal = (task = null) => {
    setActiveTask(task);
    setSchoolPickerSearch('');
    setCenterPickerSearch('');
    if (task) {
      const isGlobal = task.is_global === 1 || task.is_global === true || task.task_type === 'global';
      const isCenter = !isGlobal && task.task_type === 'center';
      const resolvedType = isGlobal ? 'global' : isCenter ? 'center' : 'school';

      setFormData({
        task_name: task.task_name || '',
        description: task.description || '',
        is_global: isGlobal,
        task_type: resolvedType,
        target_school_code: isGlobal || isCenter ? 'ALL' : task.target_school_code || '',
        target_center_code: isGlobal || !isCenter ? 'ALL' : task.target_center_code || ''
      });
    } else {
      const defaultType = activeTab === 'center' ? 'center' : activeTab === 'school' ? 'school' : 'global';
      setFormData({
        task_name: '',
        description: '',
        is_global: defaultType === 'global',
        task_type: defaultType,
        target_school_code: defaultType === 'school' ? (schoolFilter || '') : 'ALL',
        target_center_code: defaultType === 'center' ? (centerFilter || '') : 'ALL'
      });
    }
    setIsModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();

    if (!formData.task_name.trim()) {
      showToast('Task name is required.', 'error');
      return;
    }

    if (formData.task_type === 'school' && (!formData.target_school_code || formData.target_school_code === 'ALL')) {
      showToast('Please select a target institution for this school-specific task.', 'error');
      return;
    }

    if (formData.task_type === 'center' && (!formData.target_center_code || formData.target_center_code === 'ALL')) {
      showToast('Please select a target exam centre for this centre-specific task.', 'error');
      return;
    }

    setSaving(true);
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');

    const url = activeTask
      ? `https://cfac.in/api/exam-ops/tasks/${activeTask.id}`
      : 'https://cfac.in/api/exam-ops/tasks';
    const method = activeTask ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_name: formData.task_name.trim(),
          description: formData.description.trim(),
          is_global: formData.task_type === 'global',
          task_type: formData.task_type,
          target_school_code: formData.task_type === 'school' ? formData.target_school_code : 'ALL',
          target_center_code: formData.task_type === 'center' ? formData.target_center_code : 'ALL',
          admin_name: currentUser.name || currentUser.full_name || 'Admin'
        })
      });

      if (res.ok) {
        showToast(activeTask ? 'Workflow task updated.' : 'Workflow task created.');
        setIsModalOpen(false);
        setActiveTab(formData.task_type);
        fetchTasks(true);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || 'Failed to save task.', 'error');
      }
    } catch (err) {
      showToast('Network error while saving task.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const executeDeleteTask = async () => {
    const task = deleteModal.task;
    if (!task) return;
    setSaving(true);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/tasks/${task.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`"${task.task_name}" deleted.`);
        setDeleteModal({ open: false, task: null });
        fetchTasks(true);
      } else {
        showToast('Failed to delete task.', 'error');
      }
    } catch (err) {
      showToast('Network error while deleting task.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Counts
  const globalCount = useMemo(
    () => tasks.filter((t) => t.is_global === 1 || t.is_global === true || t.task_type === 'global').length,
    [tasks]
  );
  const schoolCount = useMemo(
    () => tasks.filter((t) => !(t.is_global === 1 || t.is_global === true || t.task_type === 'global') && t.task_type !== 'center').length,
    [tasks]
  );
  const centerCount = useMemo(
    () => tasks.filter((t) => t.task_type === 'center').length,
    [tasks]
  );

  // Filtered Tasks
  const displayedTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      const isGlobal = t.is_global === 1 || t.is_global === true || t.task_type === 'global';

      if (activeTab === 'global' && !isGlobal) return false;
      if (activeTab === 'school') {
        if (isGlobal || t.task_type === 'center') return false;
        if (schoolFilter && t.target_school_code !== schoolFilter) return false;
      }
      if (activeTab === 'center') {
        if (isGlobal || t.task_type !== 'center') return false;
        if (centerFilter && t.target_center_code !== centerFilter) return false;
      }

      if (!q) return true;
      const targetSchoolName = schoolMap[t.target_school_code]?.name || '';
      const targetCenterName = centerMap[t.target_center_code]?.center_name || '';
      return (
        t.task_name?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.target_school_code?.toLowerCase().includes(q) ||
        t.target_center_code?.toLowerCase().includes(q) ||
        targetSchoolName.toLowerCase().includes(q) ||
        targetCenterName.toLowerCase().includes(q)
      );
    });
  }, [tasks, activeTab, schoolFilter, centerFilter, searchQuery, schoolMap, centerMap]);

  // Filtered Schools inside Drawer Picker
  const filteredPickerSchools = useMemo(() => {
    const q = schoolPickerSearch.trim().toLowerCase();
    if (!q) return schools;
    return schools.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q)
    );
  }, [schools, schoolPickerSearch]);

  // Filtered Centers inside Drawer Picker
  const filteredPickerCenters = useMemo(() => {
    const q = centerPickerSearch.trim().toLowerCase();
    if (!q) return centers;
    return centers.filter(
      (c) =>
        c.center_name?.toLowerCase().includes(q) ||
        c.center_code?.toLowerCase().includes(q) ||
        c.venue_name?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q)
    );
  }, [centers, centerPickerSearch]);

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
            <MdPlaylistAddCheck className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Workflow Tasks
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Define mandatory pre-exam and execution checklists globally, per exam centre, or per school.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => fetchTasks(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync Latest Tasks"
          >
            <MdRefresh className={`text-sm ${syncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={() => openTaskModal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <MdAdd className="text-base" />
            <span>New Task</span>
          </button>
        </div>
      </div>

      {/* UNIFIED SCOPE, SEARCH & FILTER TOOLBAR */}
      <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* 3 Scope Switcher Tabs */}
        <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('global')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'global'
                ? 'bg-emerald-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdPublic className="text-sm" />
            <span>Global Tasks</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                activeTab === 'global' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {globalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('school')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'school'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdOutlineDomain className="text-sm" />
            <span>School Specific</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                activeTab === 'school' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {schoolCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('center')}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'center'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MdAccountBalance className="text-sm" />
            <span>Centre Specific</span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                activeTab === 'center' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {centerCount}
            </span>
          </button>
        </div>

        {/* Search & Dynamic Dropdown Filters */}
        <div className="flex items-center gap-2 flex-wrap flex-1 sm:flex-initial justify-end">
          {/* School filter dropdown */}
          {activeTab === 'school' && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
              <MdFilterList className="text-slate-400 text-sm" />
              <select
                value={schoolFilter}
                onChange={(e) => setSchoolFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer max-w-[170px]"
              >
                <option value="">All Schools</option>
                {schools.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} - {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Centre filter dropdown */}
          {activeTab === 'center' && (
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
              <MdFilterList className="text-slate-400 text-sm" />
              <select
                value={centerFilter}
                onChange={(e) => setCenterFilter(e.target.value)}
                className="bg-transparent font-medium text-slate-700 outline-none cursor-pointer max-w-[190px]"
              >
                <option value="">All Exam Centres</option>
                {centers.map((c) => (
                  <option key={c.center_code || c.id} value={c.center_code}>
                    {c.center_code} - {c.center_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="relative w-full sm:w-64">
            <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
            <input
              type="text"
              placeholder={
                activeTab === 'global'
                  ? 'Search global tasks...'
                  : activeTab === 'school'
                  ? 'Search task or school...'
                  : 'Search task or exam centre...'
              }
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
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-slate-100 rounded-lg shrink-0" />
                  <div className="space-y-2">
                    <div className="h-4 w-48 bg-slate-100 rounded" />
                    <div className="h-3 w-72 bg-slate-100 rounded" />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-4 w-24 bg-slate-100 rounded" />
                  <div className="h-7 w-16 bg-slate-100 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : displayedTasks.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto my-8">
            <div
              className={`w-12 h-12 rounded-xl border flex items-center justify-center text-2xl mx-auto mb-3 ${
                activeTab === 'global'
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-600'
                  : activeTab === 'school'
                  ? 'bg-blue-50 border-blue-100 text-blue-600'
                  : 'bg-indigo-50 border-indigo-100 text-indigo-600'
              }`}
            >
              {activeTab === 'global' ? (
                <MdPublic />
              ) : activeTab === 'school' ? (
                <MdOutlineDomain />
              ) : (
                <MdAccountBalance />
              )}
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {searchQuery || schoolFilter || centerFilter
                ? 'No Matching Tasks Found'
                : activeTab === 'global'
                ? 'No Global Tasks Defined Yet'
                : activeTab === 'school'
                ? 'No School-Specific Tasks Yet'
                : 'No Centre-Specific Tasks Yet'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {searchQuery || schoolFilter || centerFilter
                ? 'Try clearing your search query or filter.'
                : activeTab === 'global'
                ? 'Create a global task to automatically apply it to every scheduled checklist.'
                : activeTab === 'school'
                ? 'Create a custom task targeted at a specific participating school.'
                : 'Create a task designated exclusively for specific exam centres.'}
            </p>
            {!searchQuery && !schoolFilter && !centerFilter && (
              <button
                type="button"
                onClick={() => openTaskModal(null)}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                <MdAdd className="text-base" /> Create First Task
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Desktop Column Header */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <div className="col-span-5">Task Details</div>
              <div className="col-span-3">Scope / Target</div>
              <div className="col-span-2">Added By</div>
              <div className="col-span-2 text-right">Actions</div>
            </div>

            {displayedTasks.map((task) => {
              const isGlobal = task.is_global === 1 || task.is_global === true || task.task_type === 'global';
              const isCenter = !isGlobal && task.task_type === 'center';
              const targetSchool = !isGlobal && !isCenter ? schoolMap[task.target_school_code] : null;
              const targetCenter = isCenter ? centerMap[task.target_center_code] : null;

              return (
                <div
                  key={task.id}
                  className="bg-white rounded-xl border border-slate-200 hover:border-slate-300 shadow-2xs px-4 py-3 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 transition-colors hover:bg-slate-50/70"
                >
                  {/* COL 1: Icon + Task Name + Description */}
                  <div className="lg:col-span-5 flex items-start gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg mt-0.5 flex items-center justify-center shrink-0 border ${
                        isGlobal
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                          : isCenter
                          ? 'bg-indigo-50 text-indigo-600 border-indigo-200'
                          : 'bg-blue-50 text-blue-600 border-blue-200'
                      }`}
                    >
                      <MdCheckCircleOutline className="text-base" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-slate-900 truncate" title={task.task_name}>
                        {task.task_name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-1" title={task.description}>
                        {task.description || 'No additional instructions provided.'}
                      </p>
                    </div>
                  </div>

                  {/* COL 2: Scope / Target Institution or Centre */}
                  <div className="lg:col-span-3 min-w-0">
                    {isGlobal ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                        <MdPublic className="text-xs" /> All Centres & Schools
                      </span>
                    ) : isCenter ? (
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold shrink-0">
                            <MdAccountBalance className="text-xs" /> {task.target_center_code}
                          </span>
                          {targetCenter && (
                            <span
                              className="text-xs font-semibold text-slate-700 truncate"
                              title={targetCenter.center_name}
                            >
                              {targetCenter.center_name}
                            </span>
                          )}
                        </div>
                        {targetCenter?.venue_name && (
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            Venue: {targetCenter.venue_name}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold shrink-0">
                            <MdOutlineDomain className="text-xs" /> {task.target_school_code}
                          </span>
                          {targetSchool && (
                            <span
                              className="text-xs font-semibold text-slate-700 truncate"
                              title={targetSchool.name}
                            >
                              {targetSchool.name}
                            </span>
                          )}
                        </div>
                        {targetSchool?.city && (
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">{targetSchool.city}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* COL 3: Added By & Date */}
                  <div className="lg:col-span-2 min-w-0">
                    <p className="text-xs font-semibold text-slate-700 truncate">{task.created_by || 'Admin'}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {task.created_at
                        ? new Date(task.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })
                        : '—'}
                    </p>
                  </div>

                  {/* COL 4: Actions */}
                  <div className="lg:col-span-2 flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openTaskModal(task)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Edit Task"
                    >
                      <MdEdit className="text-base" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteModal({ open: true, task })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete Task"
                    >
                      <MdDeleteOutline className="text-base" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1. CREATE / EDIT TASK SLIDE-OVER DRAWER */}
      {/* ========================================================================= */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-[250] bg-slate-900/50 backdrop-blur-[2px] flex justify-end"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {activeTask ? 'Edit Workflow Task' : 'New Workflow Task'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Configure checklist requirement</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              <form id="task-form" onSubmit={handleSaveTask} className="space-y-4">
                {/* 3-Tier Scope Selection */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1.5">Task Scope</label>
                  <div className="bg-slate-100 p-1 rounded-xl border border-slate-200 grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          is_global: true,
                          task_type: 'global',
                          target_school_code: 'ALL',
                          target_center_code: 'ALL'
                        })
                      }
                      className={`py-2 text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
                        formData.task_type === 'global'
                          ? 'bg-white shadow-2xs text-emerald-700 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdPublic className="text-sm" /> Global Task
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          is_global: false,
                          task_type: 'school',
                          target_school_code:
                            formData.target_school_code === 'ALL' ? '' : formData.target_school_code,
                          target_center_code: 'ALL'
                        })
                      }
                      className={`py-2 text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
                        formData.task_type === 'school'
                          ? 'bg-white shadow-2xs text-blue-700 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdOutlineDomain className="text-sm" /> School
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          is_global: false,
                          task_type: 'center',
                          target_school_code: 'ALL',
                          target_center_code:
                            formData.target_center_code === 'ALL' ? '' : formData.target_center_code
                        })
                      }
                      className={`py-2 text-[11px] font-semibold rounded-lg transition-all flex items-center justify-center gap-1 ${
                        formData.task_type === 'center'
                          ? 'bg-white shadow-2xs text-indigo-700 border border-slate-200/70'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <MdAccountBalance className="text-sm" /> Centre
                    </button>
                  </div>
                </div>

                {/* Target Institution Picker (Only for School Specific) */}
                {formData.task_type === 'school' && (
                  <div className="space-y-2 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold text-blue-700">
                        Target Institution <span className="text-red-500">*</span>
                      </label>
                      {formData.target_school_code && formData.target_school_code !== 'ALL' && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                          Selected: {formData.target_school_code}
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                      <input
                        type="text"
                        placeholder="Search school by name, code, or city..."
                        value={schoolPickerSearch}
                        onChange={(e) => setSchoolPickerSearch(e.target.value)}
                        className="w-full pl-9 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                      />
                      {schoolPickerSearch && (
                        <button
                          type="button"
                          onClick={() => setSchoolPickerSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          <MdClose className="text-sm" />
                        </button>
                      )}
                    </div>

                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                      {filteredPickerSchools.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-400 font-medium">
                          No institutions match &ldquo;{schoolPickerSearch}&rdquo;.
                        </div>
                      ) : (
                        filteredPickerSchools.map((s) => {
                          const isSelected = formData.target_school_code === s.code;
                          return (
                            <div
                              key={s.code}
                              onClick={() => setFormData({ ...formData, target_school_code: s.code })}
                              className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-50 border-l-2 border-l-blue-600' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">{s.name}</p>
                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                  {s.code}
                                  {s.city ? ` • ${s.city}` : ''}
                                </p>
                              </div>
                              <div
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <MdCheck className="text-[11px]" />}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* Target Exam Centre Picker (Only for Centre Specific) */}
                {formData.task_type === 'center' && (
                  <div className="space-y-2 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-semibold text-indigo-700">
                        Target Exam Centre <span className="text-red-500">*</span>
                      </label>
                      {formData.target_center_code && formData.target_center_code !== 'ALL' && (
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Selected: {formData.target_center_code}
                        </span>
                      )}
                    </div>

                    <div className="relative">
                      <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                      <input
                        type="text"
                        placeholder="Search centre by name, code, venue, city..."
                        value={centerPickerSearch}
                        onChange={(e) => setCenterPickerSearch(e.target.value)}
                        className="w-full pl-9 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-colors"
                      />
                      {centerPickerSearch && (
                        <button
                          type="button"
                          onClick={() => setCenterPickerSearch('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          <MdClose className="text-sm" />
                        </button>
                      )}
                    </div>

                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                      {filteredPickerCenters.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-400 font-medium">
                          No exam centres match &ldquo;{centerPickerSearch}&rdquo;.
                        </div>
                      ) : (
                        filteredPickerCenters.map((c) => {
                          const isSelected = formData.target_center_code === c.center_code;
                          return (
                            <div
                              key={c.center_code || c.id}
                              onClick={() => setFormData({ ...formData, target_center_code: c.center_code })}
                              className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                                isSelected ? 'bg-indigo-50 border-l-2 border-l-indigo-600' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">{c.center_name}</p>
                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                  {c.center_code}
                                  {c.venue_name ? ` • ${c.venue_name}` : ''}
                                  {c.city ? ` • ${c.city}` : ''}
                                </p>
                              </div>
                              <div
                                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                  isSelected
                                    ? 'bg-indigo-600 border-indigo-600 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <MdCheck className="text-[11px]" />}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* Task Name */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Task Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dispatch Question Papers"
                    value={formData.task_name}
                    onChange={(e) => setFormData({ ...formData, task_name: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Detailed Instructions (Optional)
                  </label>
                  <textarea
                    rows="3"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Provide instructions for the coordinator executing this task..."
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                {/* Scope Info Banner */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start gap-2.5">
                  <MdCheckCircleOutline className="text-blue-600 text-base shrink-0 mt-0.5" />
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {formData.task_type === 'global'
                      ? 'This task will automatically appear on the execution checklist for all scheduled centres and schools.'
                      : formData.task_type === 'center'
                      ? 'This task will only appear on the execution checklist for the selected exam centre.'
                      : 'This task will only appear on the execution checklist for the selected school.'}
                  </p>
                </div>
              </form>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg font-semibold text-xs text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="task-form"
                disabled={saving}
                className="px-5 py-2 rounded-lg font-semibold text-xs text-white bg-blue-600 hover:bg-blue-700 transition-colors shadow-xs disabled:opacity-50"
              >
                {saving ? 'Saving...' : activeTask ? 'Update Task' : 'Save Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. DELETE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteModal.open && deleteModal.task && (
        <div
          className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setDeleteModal({ open: false, task: null })}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl mb-3">
                <MdDeleteOutline />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Delete Workflow Task?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to permanently remove{' '}
                <strong className="text-slate-800">&ldquo;{deleteModal.task.task_name}&rdquo;</strong>? This will
                also clear progress logs associated with this task across all schedules.
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, task: null })}
                disabled={saving}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteTask}
                disabled={saving}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}