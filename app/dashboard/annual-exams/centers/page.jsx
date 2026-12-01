"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  MdSearch,
  MdAdd,
  MdClose,
  MdEdit,
  MdDeleteOutline,
  MdApartment,
  MdSchool,
  MdPeople,
  MdEventNote,
  MdLocationOn,
  MdPhone,
  MdCheckCircle,
  MdWarningAmber,
  MdFlashOn,
  MdKeyboardArrowDown,
  MdPerson,
  MdAccessTime,
  MdCheck
} from 'react-icons/md';
import ExamSessionSelector from '../components/ExamSessionSelector';

const API_BASE = 'https://cfac.in';

export default function ExamCentresManagement() {
  const router = useRouter();
  const [session, setSession] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all', 'scheduled', 'unscheduled', 'has_schools'
  const [expandedCenterId, setExpandedCenterId] = useState(null);

  // Modals state
  const [centerModal, setCenterModal] = useState({ open: false, isEdit: false, data: null });
  const [quickCreateModal, setQuickCreateModal] = useState({ open: false, selectedSchool: '' });
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [assignModal, setAssignModal] = useState({ open: false, center: null, pool: null, loading: false });
  const [breakdownModal, setBreakdownModal] = useState({ open: false, title: '', breakdown: {}, total: 0 });
  const [schoolsModal, setSchoolsModal] = useState({ open: false, center: null, search: '' });
  const [deleteModal, setDeleteModal] = useState({ open: false, center: null });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Form State for Create / Edit Center
  const [centerForm, setCenterForm] = useState({
    id: null,
    center_code: '',
    center_name: '',
    venue_name: '',
    address: '',
    city: '',
    state: '',
    contact_person: '',
    contact_phone: '',
    capacity: 0,
    notes: ''
  });

  // Assign Schools State inside Modal
  const [selectedSchoolCodes, setSelectedSchoolCodes] = useState([]);
  const [schoolSearchQuery, setSchoolSearchQuery] = useState('');
  const [allSchoolsList, setAllSchoolsList] = useState([]);

  // Toast Helper
  const showToast = (message, type = 'success', extra = null) => {
    setToast({ message, type, extra });
    setTimeout(() => setToast(null), 4500);
  };

  useEffect(() => {
    fetchCenters();
    fetchAllSchools();
  }, [session]);

  const fetchCenters = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/centers?session=${session}`);
      if (res.ok) {
        const raw = await res.json();
        // Defensive deduplication by center id
        const uniqueMap = new Map();
        (raw || []).forEach(c => {
          if (!uniqueMap.has(c.id)) {
            uniqueMap.set(c.id, c);
          }
        });
        setCenters(Array.from(uniqueMap.values()));
      } else {
        setCenters([]);
      }
    } catch (err) {
      console.error("Failed to fetch exam centers", err);
      setCenters([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllSchools = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/schools`);
      if (res.ok) {
        setAllSchoolsList(await res.json());
      }
    } catch (err) {
      console.error("Failed to fetch schools master", err);
    }
  };

  // Toggle expandable horizontal bar
  const toggleExpand = (id) => {
    setExpandedCenterId((prev) => (prev === id ? null : id));
  };

  // 1. OPEN CREATE / EDIT MODAL
  const openCreateEditModal = (center = null) => {
    if (center) {
      setCenterForm({
        id: center.id,
        center_code: center.center_code || '',
        center_name: center.center_name || '',
        venue_name: center.venue_name || '',
        address: center.address || '',
        city: center.city || '',
        state: center.state || '',
        contact_person: center.contact_person || '',
        contact_phone: center.contact_phone || '',
        capacity: center.capacity || 0,
        notes: center.notes || ''
      });
      setCenterModal({ open: true, isEdit: true, data: center });
    } else {
      const nextNum = (centers.length + 1).toString().padStart(3, '0');
      setCenterForm({
        id: null,
        center_code: `EC-${nextNum}`,
        center_name: '',
        venue_name: '',
        address: '',
        city: '',
        state: '',
        contact_person: '',
        contact_phone: '',
        capacity: 0,
        notes: ''
      });
      setCenterModal({ open: true, isEdit: false, data: null });
    }
  };

  const handleSaveCenter = async (e) => {
    e.preventDefault();
    if (!centerForm.center_name.trim()) {
      showToast("Centre name is required.", "error");
      return;
    }
    setSaving(true);

    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/centers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(centerForm)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(centerForm.id ? "Exam Centre updated successfully." : "Exam Centre created successfully.");
        setCenterModal({ open: false, isEdit: false, data: null });
        fetchCenters();
      } else {
        showToast(data.error || "Failed to save exam centre.", "error");
      }
    } catch (err) {
      showToast("Network error saving exam centre.", "error");
    } finally {
      setSaving(false);
    }
  };

  // 2. QUICK-CREATE FROM EXISTING SCHOOL
  const openQuickCreateModal = () => {
    setQuickSearchQuery('');
    setQuickCreateModal({ open: true, selectedSchool: '' });
  };

  const handleQuickCreateFromSchool = async (e) => {
    e.preventDefault();
    const school = allSchoolsList.find((s) => s.code === quickCreateModal.selectedSchool);
    if (!school) {
      showToast("Please select a school to create a centre.", "error");
      return;
    }

    setSaving(true);
    const newCenterPayload = {
      center_code: `EC-${school.code}`,
      center_name: `${school.name} Exam Centre`,
      venue_name: school.name,
      address: school.address || '',
      city: school.city || '',
      state: school.state || '',
      contact_person: school.principal_name || '',
      contact_phone: school.contact_phone || '',
      capacity: 100,
      notes: `Established as venue for ${school.name}`
    };

    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/centers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCenterPayload)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await fetch(`${API_BASE}/api/exam-ops/centers/${data.id}/assign-schools`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ school_codes: [school.code], session })
        });

        showToast(`Created Centre for ${school.name} & auto-assigned.`);
        setQuickCreateModal({ open: false, selectedSchool: '' });
        setQuickSearchQuery('');
        fetchCenters();
      } else {
        showToast(data.error || "Failed to create centre from school.", "error");
      }
    } catch (err) {
      showToast("Network error while creating centre.", "error");
    } finally {
      setSaving(false);
    }
  };

  // 3. DELETE CENTER
  const confirmDeleteCenter = async () => {
    const center = deleteModal.center;
    if (!center) return;
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/centers/${center.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`${center.center_name} deleted.`);
        if (expandedCenterId === center.id) setExpandedCenterId(null);
        setDeleteModal({ open: false, center: null });
        fetchCenters();
      } else {
        showToast("Failed to delete exam centre.", "error");
      }
    } catch (err) {
      showToast("Network error while deleting centre.", "error");
    } finally {
      setSaving(false);
    }
  };

  // 4. OPEN ASSIGN SCHOOLS MODAL
  const openAssignSchoolsModal = async (center) => {
    setAssignModal({ open: true, center, pool: null, loading: true });
    setSchoolSearchQuery('');

    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/centers/${center.id}/schools-pool?session=${session}`);
      if (res.ok) {
        const data = await res.json();
        setAssignModal({ open: true, center, pool: data, loading: false });
        setSelectedSchoolCodes(data.assigned_schools.map((s) => s.school_code));
      } else {
        showToast("Failed to load schools pool.", "error");
        setAssignModal({ open: false, center: null, pool: null, loading: false });
      }
    } catch (err) {
      showToast("Network error loading schools.", "error");
      setAssignModal({ open: false, center: null, pool: null, loading: false });
    }
  };

  const toggleSchoolSelection = (code) => {
    setSelectedSchoolCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  const handleSaveAssignedSchools = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/exam-ops/centers/${assignModal.center.id}/assign-schools`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ school_codes: selectedSchoolCodes, session })
      });
      const data = await res.json();

      if (res.ok && data.success) {
        if (data.gained_examees > 0) {
          showToast(
            `Gained +${data.gained_examees} Examee Students`,
            'gained',
            data.gained_course_breakdown
          );
        } else {
          showToast("School allotments updated successfully.");
        }
        setAssignModal({ open: false, center: null, pool: null, loading: false });
        fetchCenters();
      } else {
        showToast(data.error || "Failed to update assigned schools.", "error");
      }
    } catch (err) {
      showToast("Network error saving allotments.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Filtered Centers
  const filteredCenters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return centers.filter((c) => {
      const matchesSearch =
        !q ||
        c.center_name?.toLowerCase().includes(q) ||
        c.center_code?.toLowerCase().includes(q) ||
        c.venue_name?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        (c.assigned_schools || []).some(
          (s) => s.school_name?.toLowerCase().includes(q) || s.school_code?.toLowerCase().includes(q)
        );

      if (!matchesSearch) return false;
      if (statusFilter === 'scheduled') return !!c.schedule_id;
      if (statusFilter === 'unscheduled') return !c.schedule_id;
      if (statusFilter === 'has_schools') return (c.assigned_schools || []).length > 0;
      return true;
    });
  }, [centers, searchQuery, statusFilter]);

  // Filtered Schools for Quick-Create Modal
  const filteredQuickSchools = useMemo(() => {
    const q = quickSearchQuery.trim().toLowerCase();
    if (!q) return allSchoolsList;
    return allSchoolsList.filter(
      (s) =>
        s.name?.toLowerCase().includes(q) ||
        s.code?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.state?.toLowerCase().includes(q)
    );
  }, [allSchoolsList, quickSearchQuery]);

  // Summary Metrics
  const totalAssignedSchoolsCount = useMemo(() => {
    const set = new Set();
    centers.forEach((c) => (c.assigned_schools || []).forEach((s) => set.add(s.school_code)));
    return set.size;
  }, [centers]);

  const totalExameesCount = useMemo(() => {
    return centers.reduce((sum, c) => sum + (c.total_examees || 0), 0);
  }, [centers]);

  const scheduledCount = useMemo(() => centers.filter((c) => c.schedule_id).length, [centers]);

  return (
    <div className="flex flex-col h-full font-sans bg-[#f8fafc] absolute inset-0 overflow-hidden">
      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[300] max-w-md px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in slide-in-from-top-3 fade-in duration-200 ${
            toast.type === 'gained'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : toast.type === 'error'
              ? 'bg-red-600 text-white border-red-500'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {toast.type === 'error' ? (
              <MdWarningAmber className="text-base shrink-0 mt-0.5" />
            ) : (
              <MdCheckCircle className="text-base shrink-0 mt-0.5 text-emerald-300" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm leading-snug">{toast.message}</p>
              {toast.extra && Object.keys(toast.extra).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {Object.entries(toast.extra).map(([crs, cnt]) => (
                    <span key={crs} className="px-2 py-0.5 rounded bg-white/20 text-[11px] font-semibold">
                      {crs}: <strong>{cnt}</strong>
                    </span>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-white/75 hover:text-white p-0.5"
              aria-label="Close notification"
            >
              <MdClose className="text-base" />
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
            <MdApartment className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Exam Centres & School Allotments
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Manage exam venues, allot participating schools, and track examinee counts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Dynamic Database Session Selector */}
          <ExamSessionSelector value={session} onChange={(s) => setSession(s)} />

          {/* Quick-Create from School */}
          <button
            onClick={openQuickCreateModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold transition-colors"
            title="Convert an existing institution into an exam centre"
          >
            <MdFlashOn className="text-amber-600 text-sm" />
            <span>Quick Add from School</span>
          </button>

          {/* Create Exam Centre */}
          <button
            onClick={() => openCreateEditModal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <MdAdd className="text-base" />
            <span>New Centre</span>
          </button>
        </div>
      </div>

      {/* UNIFIED KPI & FILTER TOOLBAR */}
      <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Compact Inline Stats */}
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Centres:</span>
            <span className="font-bold text-slate-900">{centers.length}</span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Schools:</span>
            <span className="font-bold text-indigo-600">{totalAssignedSchoolsCount}</span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Examees:</span>
            <span className="font-bold text-emerald-600">{totalExameesCount}</span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Scheduled:</span>
            <span className="font-bold text-blue-600">
              {scheduledCount}/{centers.length}
            </span>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-64">
            <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
            <input
              type="text"
              placeholder="Search centre, code, city, school..."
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

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg px-2.5 py-1.5 outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="unscheduled">Unscheduled</option>
            <option value="has_schools">With Schools</option>
          </select>
        </div>
      </div>

      {/* SLEEK HORIZONTAL ROSTER LIST */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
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
                  <div className="h-5 w-16 bg-slate-100 rounded-md" />
                  <div className="h-5 w-20 bg-slate-100 rounded-md" />
                  <div className="h-5 w-24 bg-slate-100 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredCenters.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-10 text-center max-w-lg mx-auto my-8">
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center text-2xl mx-auto mb-3">
              <MdApartment />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {searchQuery || statusFilter !== 'all' ? 'No Matching Exam Centres' : 'No Exam Centres Configured Yet'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {searchQuery || statusFilter !== 'all'
                ? 'Try clearing your search or status filter to view all centres.'
                : 'Create your first Exam Centre or use Quick Add from School to register an associated institution as a venue.'}
            </p>
            {!searchQuery && statusFilter === 'all' && (
              <div className="flex justify-center gap-2.5 mt-4">
                <button
                  onClick={openQuickCreateModal}
                  className="px-3.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold transition-colors"
                >
                  Quick Add from School
                </button>
                <button
                  onClick={() => openCreateEditModal(null)}
                  className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                >
                  + New Centre
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Subtle Column Header for Desktop Alignment */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <div className="col-span-4">Exam Centre & Venue</div>
              <div className="col-span-2">Schools & Examees</div>
              <div className="col-span-2">Exam Schedule</div>
              <div className="col-span-2">Assigned Examiner</div>
              <div className="col-span-2 text-right">Quick Actions</div>
            </div>

            {filteredCenters.map((center) => {
              const isExpanded = expandedCenterId === center.id;
              const assignedSchools = center.assigned_schools || [];
              const assignedCount = assignedSchools.length;
              const exameeCount = center.total_examees || 0;
              const courseBreakdown = center.course_breakdown || {};
              const courseEntries = Object.entries(courseBreakdown);
              const topCourses = courseEntries.slice(0, 5);
              const remainingCoursesCount = courseEntries.length - topCourses.length;
              const capacityPct =
                center.capacity > 0 ? Math.min(100, Math.round((exameeCount / center.capacity) * 100)) : 0;

              return (
                <div
                  key={center.id}
                  className={`bg-white rounded-xl border transition-all duration-200 overflow-hidden ${
                    isExpanded
                      ? 'border-blue-300 shadow-md ring-1 ring-blue-100'
                      : 'border-slate-200 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  {/* HORIZONTAL SLEEK BAR (ROSTER ROW) */}
                  <div
                    onClick={() => toggleExpand(center.id)}
                    className={`px-4 py-3 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 cursor-pointer select-none transition-colors ${
                      isExpanded ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                    }`}
                  >
                    {/* COL 1: Chevron + Code + Centre Name & City */}
                    <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all ${
                          isExpanded
                            ? 'bg-blue-600 text-white rotate-180'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                        aria-label="Toggle centre details"
                      >
                        <MdKeyboardArrowDown className="text-lg" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              center.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-300'
                            }`}
                            title={center.status === 'Active' ? 'Active' : 'Inactive'}
                          />
                          <h3 className="text-sm font-bold text-slate-900 truncate">{center.center_name}</h3>
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                            {center.center_code}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5 flex items-center gap-1">
                          <MdLocationOn className="text-slate-400 text-xs shrink-0" />
                          <span className="truncate">
                            {center.venue_name || center.center_name}
                            {center.city ? ` • ${center.city}${center.state ? `, ${center.state}` : ''}` : ''}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* COL 2: Schools & Examees Pills */}
                    <div className="lg:col-span-2 flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border ${
                          assignedCount > 0
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        <MdSchool className="text-xs" />
                        {assignedCount} {assignedCount === 1 ? 'School' : 'Schools'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold border ${
                          exameeCount > 0
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-50 text-slate-400 border-slate-200'
                        }`}
                      >
                        <MdPeople className="text-xs" />
                        {exameeCount}
                      </span>
                    </div>

                    {/* COL 3: Schedule Status */}
                    <div className="lg:col-span-2 flex items-center gap-1.5">
                      {center.schedule_id ? (
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-800 whitespace-nowrap">
                              {new Date(center.exam_date).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              })}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide ${
                                center.date_type === 'final'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {center.date_type === 'final' ? 'Final' : 'Est.'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono">
                            {center.start_time || '10:00'}–{center.end_time || '13:00'}
                          </p>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          Unscheduled
                        </span>
                      )}
                    </div>

                    {/* COL 4: Assigned Examiner (Supports Multi-Examiners) */}
                    <div className="lg:col-span-2 min-w-0">
                      {center.assigned_examiners && center.assigned_examiners.length > 0 ? (
                        <div className="min-w-0">
                          {center.assigned_examiners.length === 1 ? (
                            <div>
                              <p className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1">
                                <MdPerson className="text-blue-500 text-sm shrink-0" />
                                <span className="truncate">{center.assigned_examiners[0].examiner_name}</span>
                              </p>
                              {center.assigned_examiners[0].examiner_phone && (
                                <p className="text-[11px] text-slate-400 truncate pl-4">
                                  {center.assigned_examiners[0].examiner_phone}
                                </p>
                              )}
                            </div>
                          ) : (
                            <div>
                              <p className="text-xs font-bold text-blue-700 truncate flex items-center gap-1">
                                <MdPeople className="text-blue-600 text-sm shrink-0" />
                                <span>{center.assigned_examiners.length} Invigilators</span>
                              </p>
                              <p className="text-[11px] text-slate-500 truncate" title={center.assigned_examiners.map(e => e.examiner_name).join(', ')}>
                                {center.assigned_examiners.map(e => e.examiner_name).join(', ')}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : center.assigned_examiner_name ? (
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1">
                            <MdPerson className="text-slate-400 text-sm shrink-0" />
                            <span className="truncate">{center.assigned_examiner_name}</span>
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">No Examiner</span>
                      )}
                    </div>

                    {/* COL 5: Quick Action Buttons */}
                    <div
                      className="lg:col-span-2 flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
  onClick={() => openAssignSchoolsModal(center)}
  className="px-2.5 py-1.5 bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 hover:border-blue-300 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap"
  title="Allot or manage participating schools"
>
  Allot Schools
</button>
                      <button
                        onClick={() => openCreateEditModal(center)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Centre"
                      >
                        <MdEdit className="text-base" />
                      </button>
                      <button
                        onClick={() => setDeleteModal({ open: true, center })}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Delete Centre"
                      >
                        <MdDeleteOutline className="text-base" />
                      </button>
                    </div>
                  </div>

                  {/* EXPANDED TASK & DETAIL DRAWER */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 bg-slate-50/50 px-5 py-4 animate-in fade-in duration-150">
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                        {/* SECTION 1: VENUE & LOGISTICS */}
                        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                          <div>
                            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                              Venue & Coordinator Details
                            </h4>
                            <div className="space-y-2 text-xs text-slate-600">
                              <div className="flex items-start gap-2">
                                <MdLocationOn className="text-slate-400 text-sm shrink-0 mt-0.5" />
                                <span>
                                  <strong className="text-slate-800">{center.venue_name || center.center_name}</strong>
                                  {center.address ? `, ${center.address}` : ''}
                                  {center.city ? `, ${center.city}` : ''}
                                  {center.state ? `, ${center.state}` : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <MdPerson className="text-slate-400 text-sm shrink-0" />
                                <span>{center.contact_person || 'No in-charge assigned'}</span>
                              </div>
                              {center.contact_phone && (
                                <div className="flex items-center gap-2">
                                  <MdPhone className="text-slate-400 text-sm shrink-0" />
                                  <span className="font-mono">{center.contact_phone}</span>
                                </div>
                              )}
                            </div>

                            {center.notes && (
                              <p className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                                {center.notes}
                              </p>
                            )}
                          </div>

                          {/* Capacity Progress Bar */}
                          {center.capacity > 0 && (
                            <div className="pt-2.5 border-t border-slate-100">
                              <div className="flex items-center justify-between text-[11px] mb-1">
                                <span className="font-semibold text-slate-500">Seating Utilization</span>
                                <span className="font-bold text-slate-800">
                                  {exameeCount} / {center.capacity} desks ({capacityPct}%)
                                </span>
                              </div>
                              <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    capacityPct > 95 ? 'bg-red-500' : capacityPct > 75 ? 'bg-amber-500' : 'bg-blue-600'
                                  }`}
                                  style={{ width: `${capacityPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* SECTION 2: PARTICIPATING SCHOOLS & COURSE BREAKDOWN */}
                        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                          <div className="flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                Participating Schools ({assignedCount})
                              </h4>
                              <div className="flex items-center gap-3">
                                {assignedCount > 3 && (
                                  <button
                                    onClick={() => setSchoolsModal({ open: true, center, search: '' })}
                                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline"
                                  >
                                    View All
                                  </button>
                                )}
                                <button
                                  onClick={() => openAssignSchoolsModal(center)}
                                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                                >
                                  Manage Allotments
                                </button>
                              </div>
                            </div>

                            {assignedCount === 0 ? (
                              <div className="flex flex-col items-center justify-center py-5 bg-slate-50 rounded-lg border border-dashed border-slate-200 text-center px-3">
                                <p className="text-xs text-slate-500 font-medium">
                                  No schools allotted to this centre yet.
                                </p>
                                <button
                                  onClick={() => openAssignSchoolsModal(center)}
                                  className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
                                >
                                  <MdAdd className="text-sm" /> Allot Schools
                                </button>
                              </div>
                            ) : (
                              /* Fixed-height scrollable 2-column grid — card height stays locked even with 50+ schools */
                              <div className="max-h-[116px] overflow-y-auto pr-1 grid grid-cols-1 sm:grid-cols-2 gap-1.5 content-start">
                                {assignedSchools.map((sch) => (
                                  <div
                                    key={sch.school_code}
                                    title={`${sch.school_name} (${sch.school_code})`}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 min-w-0"
                                  >
                                    <span className="truncate">{sch.school_name}</span>
                                    <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold shrink-0">
                                      {sch.total_examees || 0}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Course Breakdown */}
                          {topCourses.length > 0 && (
                            <div className="pt-2.5 border-t border-slate-100">
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                                Course-Wise Examees
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {topCourses.map(([crs, cnt]) => (
                                  <span
                                    key={crs}
                                    className="px-2 py-0.5 rounded-md bg-blue-50/70 border border-blue-200/80 text-[11px] font-medium text-slate-700"
                                  >
                                    {crs}: <strong className="text-blue-700">{cnt}</strong>
                                  </span>
                                ))}
                                {remainingCoursesCount > 0 && (
                                  <button
                                    onClick={() =>
                                      setBreakdownModal({
                                        open: true,
                                        title: `${center.center_name} — Course Breakdown`,
                                        breakdown: courseBreakdown,
                                        total: exameeCount
                                      })
                                    }
                                    className="px-2 py-0.5 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-800 text-[11px] font-bold transition-colors"
                                  >
                                    +{remainingCoursesCount} more
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* SECTION 3: OPERATIONS & TASKS */}
                        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between gap-3">
                          <div>
                            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5">
                              Centre Operations
                            </h4>
                            <div className="space-y-2 text-xs">
                              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                  <MdEventNote className="text-slate-400" /> Schedule
                                </span>
                                <span className="font-semibold text-slate-800">
                                  {center.schedule_id
                                    ? new Date(center.exam_date).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric'
                                      })
                                    : 'Pending'}
                                </span>
                              </div>
                              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                                <span className="text-slate-500 flex items-center gap-1.5">
                                  <MdAccessTime className="text-slate-400" /> Timing
                                </span>
                                <span className="font-mono text-[11px] font-semibold text-slate-700">
                                  {center.schedule_id ? `${center.start_time || '10:00'} - ${center.end_time || '13:00'}` : '—'}
                                </span>
                              </div>
                              <div className="py-1.5 flex flex-col gap-1">
                                <div className="flex items-center justify-between">
                                  <span className="text-slate-500 flex items-center gap-1.5">
                                    <MdPerson className="text-slate-400" /> Invigilators ({center.assigned_examiners?.length || (center.assigned_examiner_name ? 1 : 0)})
                                  </span>
                                  {!center.assigned_examiners?.length && !center.assigned_examiner_name && (
                                    <span className="font-semibold text-slate-400 text-xs">Not Assigned</span>
                                  )}
                                </div>
                                {center.assigned_examiners && center.assigned_examiners.length > 0 ? (
                                  <div className="flex flex-col gap-1 pl-4 pt-0.5">
                                    {center.assigned_examiners.map((ex) => (
                                      <div key={ex.examiner_id} className="flex items-center justify-between text-xs">
                                        <span className="font-semibold text-slate-800">{ex.examiner_name}</span>
                                        {ex.examiner_phone && <span className="text-[11px] text-slate-400 font-mono">{ex.examiner_phone}</span>}
                                      </div>
                                    ))}
                                  </div>
                                ) : center.assigned_examiner_name ? (
                                  <div className="pl-4">
                                    <span className="font-semibold text-slate-800 text-xs">{center.assigned_examiner_name}</span>
                                  </div>
                                ) : null}
                              </div>
                            </div>
                          </div>

                          <div className="space-y-2 pt-2 border-t border-slate-100">
                            <button
                              onClick={() => openAssignSchoolsModal(center)}
                              className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                            >
                              <MdSchool className="text-sm" /> Allot / Manage Schools
                            </button>
                            <div className="grid grid-cols-2 gap-2">
                              <button
                                onClick={() => router.push('/dashboard/annual-exams/schedule')}
                                className="py-1.5 px-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1"
                              >
                                <MdEventNote className="text-sm" /> Schedule
                              </button>
                              <button
                                onClick={() => openCreateEditModal(center)}
                                className="py-1.5 px-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1"
                              >
                                <MdEdit className="text-sm" /> Edit Info
                              </button>
                            </div>
                          </div>
                        </div>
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
      {/* 1. MODAL: ASSIGN SCHOOLS & PREVIEW EXAMEES GAINED */}
      {/* ========================================================================= */}
      {assignModal.open && (
        <div className="fixed inset-0 z-[250] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                    {assignModal.center?.center_code}
                  </span>
                  <h2 className="text-base font-bold text-slate-900 truncate">Allot Schools to Exam Centre</h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {assignModal.center?.center_name} • {assignModal.center?.venue_name || assignModal.center?.city}
                </p>
              </div>
              <button
                onClick={() => setAssignModal({ open: false, center: null, pool: null, loading: false })}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            {/* Modal Body */}
            {assignModal.loading ? (
              <div className="p-12 space-y-3">
                <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
                <div className="h-48 bg-slate-50 rounded-xl animate-pulse" />
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                {/* Live Tally Bar */}
                <div className="bg-blue-600 text-white rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                      Selected Examee Tally
                    </p>
                    <p className="text-xl font-bold mt-0.5">
                      {(() => {
                        const allCombined = [
                          ...(assignModal.pool?.assigned_schools || []),
                          ...(assignModal.pool?.available_schools || [])
                        ];
                        const total = allCombined
                          .filter((s) => selectedSchoolCodes.includes(s.school_code))
                          .reduce((sum, s) => sum + (s.total_examees || 0), 0);
                        return `${total} Examee Students`;
                      })()}
                    </p>
                    <p className="text-xs text-blue-100">
                      Across {selectedSchoolCodes.length} participating {selectedSchoolCodes.length === 1 ? 'school' : 'schools'}
                    </p>
                  </div>

                  {/* Course Breakdown */}
                  <div className="bg-white/10 p-2.5 rounded-lg border border-white/15 max-w-sm">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200 mb-1">
                      Course Breakdown
                    </p>
                    <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                      {(() => {
                        const allCombined = [
                          ...(assignModal.pool?.assigned_schools || []),
                          ...(assignModal.pool?.available_schools || [])
                        ];
                        const courseMap = {};
                        allCombined
                          .filter((s) => selectedSchoolCodes.includes(s.school_code))
                          .forEach((s) => {
                            Object.entries(s.course_breakdown || {}).forEach(([crs, cnt]) => {
                              courseMap[crs] = (courseMap[crs] || 0) + cnt;
                            });
                          });
                        const entries = Object.entries(courseMap);
                        if (entries.length === 0)
                          return <span className="text-xs text-blue-200">No candidates selected</span>;
                        return entries.map(([crs, cnt]) => (
                          <span key={crs} className="px-2 py-0.5 bg-white/20 text-white rounded text-[11px] font-medium">
                            {crs}: <strong>{cnt}</strong>
                          </span>
                        ));
                      })()}
                    </div>
                  </div>
                </div>

                {/* Search Input */}
                <div className="relative">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                  <input
                    type="text"
                    placeholder="Search schools by name, code, or city..."
                    value={schoolSearchQuery}
                    onChange={(e) => setSchoolSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:bg-white focus:border-blue-500 transition-colors"
                  />
                  {schoolSearchQuery && (
                    <button
                      onClick={() => setSchoolSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <MdClose className="text-sm" />
                    </button>
                  )}
                </div>

                {/* Schools Checklist */}
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                  {(() => {
                    const allCombined = [
                      ...(assignModal.pool?.assigned_schools || []),
                      ...(assignModal.pool?.available_schools || [])
                    ];
                    const uniqueSchools = [];
                    const seen = new Set();
                    allCombined.forEach((s) => {
                      if (!seen.has(s.school_code)) {
                        seen.add(s.school_code);
                        uniqueSchools.push(s);
                      }
                    });

                    const q = schoolSearchQuery.trim().toLowerCase();
                    const filtered = uniqueSchools.filter(
                      (s) =>
                        !q ||
                        s.school_name?.toLowerCase().includes(q) ||
                        s.school_code?.toLowerCase().includes(q) ||
                        s.city?.toLowerCase().includes(q)
                    );

                    if (filtered.length === 0) {
                      return (
                        <div className="p-8 text-center text-xs text-slate-400 font-medium">
                          No schools match your search.
                        </div>
                      );
                    }

                    return filtered.map((school) => {
                      const isSelected = selectedSchoolCodes.includes(school.school_code);
                      const isAssignedToOther =
                        school.assigned_center_id &&
                        parseInt(school.assigned_center_id) !== parseInt(assignModal.center?.id);

                      return (
                        <button
                          type="button"
                          key={school.school_code}
                          onClick={() => toggleSchoolSelection(school.school_code)}
                          className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer select-none transition-colors ${
                            isSelected ? 'bg-blue-50/70 hover:bg-blue-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                isSelected
                                  ? 'bg-blue-600 border-blue-600 text-white'
                                  : 'bg-white border-slate-300'
                              }`}
                            >
                              {isSelected && <MdCheck className="text-xs" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-xs font-semibold text-slate-900 truncate">{school.school_name}</p>
                                <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                  {school.school_code}
                                </span>
                                {isAssignedToOther && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                    At: {school.assigned_center_name || 'Another Centre'}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {school.city ? `${school.city}${school.state ? `, ${school.state}` : ''}` : 'Location unlisted'}
                              </p>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${
                              school.total_examees > 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            +{school.total_examees || 0} Examees
                          </span>
                        </button>
                      );
                    });
                  })()}
                </div>
              </div>
            )}

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">
                {selectedSchoolCodes.length} {selectedSchoolCodes.length === 1 ? 'school' : 'schools'} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAssignModal({ open: false, center: null, pool: null, loading: false })}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveAssignedSchools}
                  disabled={saving || assignModal.loading}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Allotments'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MODAL: CREATE / EDIT EXAM CENTRE */}
      {/* ========================================================================= */}
      {centerModal.open && (
        <div className="fixed inset-0 z-[250] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">
                {centerModal.isEdit ? 'Edit Exam Centre' : 'Create New Exam Centre'}
              </h2>
              <button
                onClick={() => setCenterModal({ open: false, isEdit: false, data: null })}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <form onSubmit={handleSaveCenter} className="p-5 overflow-y-auto max-h-[76vh] space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                    Centre Code <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. EC-001"
                    value={centerForm.center_code}
                    onChange={(e) => setCenterForm({ ...centerForm, center_code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Capacity (Desks)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 150"
                    value={centerForm.capacity}
                    onChange={(e) => setCenterForm({ ...centerForm, capacity: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Exam Conducted By <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Siliguri Fine Arts Exam Centre"
                  value={centerForm.center_name}
                  onChange={(e) => setCenterForm({ ...centerForm, center_name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Venue / Campus Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. St. Xavier's High School Auditorium"
                  value={centerForm.venue_name}
                  onChange={(e) => setCenterForm({ ...centerForm, venue_name: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Siliguri"
                    value={centerForm.city}
                    onChange={(e) => setCenterForm({ ...centerForm, city: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">State</label>
                  <input
                    type="text"
                    placeholder="e.g. West Bengal"
                    value={centerForm.state}
                    onChange={(e) => setCenterForm({ ...centerForm, state: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Contact Person</label>
                  <input
                    type="text"
                    placeholder="Centre In-Charge Name"
                    value={centerForm.contact_person}
                    onChange={(e) => setCenterForm({ ...centerForm, contact_person: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-600 block mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. 9876543210"
                    value={centerForm.contact_phone}
                    onChange={(e) => setCenterForm({ ...centerForm, contact_phone: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">Notes & Facilities</label>
                <textarea
                  rows="2"
                  placeholder="Hall with drawing tables, power backup, etc."
                  value={centerForm.notes}
                  onChange={(e) => setCenterForm({ ...centerForm, notes: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCenterModal({ open: false, isEdit: false, data: null })}
                  className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : centerModal.isEdit ? 'Update Centre' : 'Create Centre'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. MODAL: QUICK-CREATE FROM EXISTING SCHOOL (WITH SEARCH BAR) */}
      {/* ========================================================================= */}
      {quickCreateModal.open && (
        <div className="fixed inset-0 z-[250] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-amber-50/70">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <MdFlashOn className="text-base" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Quick Add Centre from School</h2>
                  <p className="text-[11px] text-slate-500">
                    Registers an associated institution as a centre and auto-allots its examinees.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setQuickCreateModal({ open: false, selectedSchool: '' })}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <form onSubmit={handleQuickCreateFromSchool} className="p-5 flex flex-col gap-3.5">
              {/* Search Bar */}
              <div className="relative">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Search institution by name, code, city, or state..."
                  value={quickSearchQuery}
                  onChange={(e) => setQuickSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-amber-500 transition-colors"
                />
                {quickSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setQuickSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <MdClose className="text-sm" />
                  </button>
                )}
              </div>

              {/* Searchable School List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                {filteredQuickSchools.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400 font-medium">
                    No institutions found matching &ldquo;{quickSearchQuery}&rdquo;.
                  </div>
                ) : (
                  filteredQuickSchools.map((s) => {
                    const isSelected = quickCreateModal.selectedSchool === s.code;
                    return (
                      <div
                        key={s.code}
                        onClick={() => setQuickCreateModal({ ...quickCreateModal, selectedSchool: s.code })}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                          isSelected ? 'bg-amber-50 border-l-2 border-l-amber-500' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-xs font-semibold text-slate-900 truncate">{s.name}</p>
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                              {s.code}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {s.city ? `${s.city}${s.state ? `, ${s.state}` : ''}` : 'Location unlisted'}
                            {s.principal_name ? ` • ${s.principal_name}` : ''}
                          </p>
                        </div>
                        <div
                          className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-amber-600 border-amber-600 text-white' : 'border-slate-300 bg-white'
                          }`}
                        >
                          {isSelected && <MdCheck className="text-[11px]" />}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                <span className="text-[11px] text-slate-500 font-medium">
                  {filteredQuickSchools.length} institutions available
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickCreateModal({ open: false, selectedSchool: '' })}
                    className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !quickCreateModal.selectedSchool}
                    className="px-4 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                  >
                    <MdFlashOn className="text-sm" />
                    {saving ? 'Creating...' : 'Convert to Centre'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MODAL: DETAILED COURSE BREAKDOWN VIEWER */}
      {/* ========================================================================= */}
      {breakdownModal.open && (
        <div className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{breakdownModal.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Total Examees: <strong className="text-blue-600">{breakdownModal.total}</strong>
                </p>
              </div>
              <button
                onClick={() => setBreakdownModal({ open: false, title: '', breakdown: {}, total: 0 })}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 max-h-80 overflow-y-auto divide-y divide-slate-100">
              {Object.entries(breakdownModal.breakdown).map(([crs, cnt]) => (
                <div key={crs} className="py-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">{crs}</span>
                  <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {cnt} candidates
                  </span>
                </div>
              ))}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 text-right">
              <button
                onClick={() => setBreakdownModal({ open: false, title: '', breakdown: {}, total: 0 })}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: DELETE CONFIRMATION */}
      {/* ========================================================================= */}
      {deleteModal.open && (
        <div className="fixed inset-0 z-[270] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl mb-3">
                <MdDeleteOutline />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Delete Exam Centre?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to delete{' '}
                <strong className="text-slate-800">{deleteModal.center?.center_name}</strong>? All assigned schools
                will be unlinked from this centre.
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                onClick={() => setDeleteModal({ open: false, center: null })}
                disabled={saving}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteCenter}
                disabled={saving}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete Centre'}
              </button>
            </div>
          </div>
        </div>
      )}
	  
	  {/* ========================================================================= */}
{/* 6. MODAL: VIEW ALL PARTICIPATING SCHOOLS */}
{/* ========================================================================= */}
{schoolsModal.open && schoolsModal.center && (
  <div className="fixed inset-0 z-[265] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
    <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg max-h-[82vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-900 truncate">
            {schoolsModal.center.center_name} — Participating Schools
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {(schoolsModal.center.assigned_schools || []).length} schools •{' '}
            <strong className="text-blue-600">{schoolsModal.center.total_examees || 0}</strong> total examinees
          </p>
        </div>
        <button
          onClick={() => setSchoolsModal({ open: false, center: null, search: '' })}
          className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors shrink-0"
        >
          <MdClose className="text-lg" />
        </button>
      </div>

      <div className="p-4 border-b border-slate-100">
        <div className="relative">
          <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
          <input
            type="text"
            placeholder="Filter allotted schools by name or code..."
            value={schoolsModal.search}
            onChange={(e) => setSchoolsModal({ ...schoolsModal, search: e.target.value })}
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-blue-500 transition-colors"
          />
          {schoolsModal.search && (
            <button
              onClick={() => setSchoolsModal({ ...schoolsModal, search: '' })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <MdClose className="text-sm" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-slate-100 px-5">
        {(() => {
          const q = schoolsModal.search.trim().toLowerCase();
          const list = (schoolsModal.center.assigned_schools || []).filter(
            (s) =>
              !q ||
              s.school_name?.toLowerCase().includes(q) ||
              s.school_code?.toLowerCase().includes(q)
          );
          if (list.length === 0) {
            return <div className="py-8 text-center text-xs text-slate-400">No matching schools found.</div>;
          }
          return list.map((sch) => (
            <div key={sch.school_code} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{sch.school_name}</p>
                <p className="text-[11px] font-mono text-slate-400">{sch.school_code}</p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold shrink-0">
                {sch.total_examees || 0} Examees
              </span>
            </div>
          ));
        })()}
      </div>

      <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
        <button
          onClick={() => {
            const target = schoolsModal.center;
            setSchoolsModal({ open: false, center: null, search: '' });
            openAssignSchoolsModal(target);
          }}
          className="text-xs font-semibold text-blue-600 hover:text-blue-800 hover:underline"
        >
          Manage Allotments
        </button>
        <button
          onClick={() => setSchoolsModal({ open: false, center: null, search: '' })}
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