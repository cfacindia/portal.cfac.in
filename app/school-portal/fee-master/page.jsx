"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';

export default function SchoolFeeBuilder() {
  const [school, setSchool] = useState(null);
  const [feeStructures, setFeeStructures] = useState([]);
  const [authorizedCourses, setAuthorizedCourses] = useState([]);
  const [batches, setBatches] = useState([]); 
  const [students, setStudents] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState('2026');
  const [activatedSessions, setActivatedSessions] = useState([]);
  const [isCurrentSessionLocked, setIsCurrentSessionLocked] = useState(false);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  const [editingSignature, setEditingSignature] = useState(null);

  const [formConfig, setFormConfig] = useState({ target_courses: [] });
  
  // Batch Mode States
  const [isBatchMode, setIsBatchMode] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [newBatchName, setNewBatchName] = useState('');

  const [feeSetup, setFeeSetup] = useState({});
  const [customFees, setCustomFees] = useState([]); 
  
  // Master Values for Quick Fill
  const [masterAmount, setMasterAmount] = useState('');
  const [masterLateFine, setMasterLateFine] = useState('');
  const [masterGraceDays, setMasterGraceDays] = useState('');
  const [masterLateFeeType, setMasterLateFeeType] = useState('Flat');

  // Assign Students Modal States
  const [assignModalData, setAssignModalData] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState(new Set());
  const [initialStudentIds, setInitialStudentIds] = useState(new Set());
  const [assignProcessing, setAssignProcessing] = useState(false);
  const [expandedCourse, setExpandedCourse] = useState(null);

  const defaultFeeCategories = [
      "School Admission Fees",
      "CFAC Course Admission Fees",
      "Examination Fee",
      "School Development Fee",
      "Monthly Fee - January", "Monthly Fee - February", "Monthly Fee - March",
      "Monthly Fee - April", "Monthly Fee - May", "Monthly Fee - June",
      "Monthly Fee - July", "Monthly Fee - August", "Monthly Fee - September",
      "Monthly Fee - October", "Monthly Fee - November", "Monthly Fee - December"
  ];

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    setSchool(parsedSchool);
    
    const savedSession = localStorage.getItem('cfac_selected_session') || '2026';
    setSelectedSession(savedSession);
    fetchData(parsedSchool, savedSession);

    // Dynamic Academic Session Change Listener
    const handleSessionChange = (e) => {
        if (e.detail && e.detail.session) {
            setSelectedSession(e.detail.session);
            if (typeof e.detail.isLocked !== 'undefined') {
                setIsCurrentSessionLocked(e.detail.isLocked || e.detail.isArchived || false);
            }
            fetchData(parsedSchool, e.detail.session);
        }
    };
    window.addEventListener('cfac_session_changed', handleSessionChange);
    return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
  }, []);

  useEffect(() => {
      if (assignModalData) {
          document.body.style.overflow = 'hidden';
      } else {
          document.body.style.overflow = 'unset';
      }
      return () => { document.body.style.overflow = 'unset'; };
  }, [assignModalData]);

  const fetchData = async (currentSchool, targetSession) => {
    const sessionToFetch = targetSession || selectedSession || localStorage.getItem('cfac_selected_session') || '2026';
    setLoading(true);
    try {
        const schoolRes = await fetch(`http://localhost:5000/api/schools/code/${currentSchool.code}`);
        if (schoolRes.ok) {
            const liveSchool = await schoolRes.json();
            if (liveSchool && liveSchool.courses_offered) {
                let raw = liveSchool.courses_offered;
                while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                    try { raw = JSON.parse(raw.join('')); } catch(e) {}
                }
                if (Array.isArray(raw)) {
                    setAuthorizedCourses(raw.filter(c => typeof c === 'string' && c.length > 2));
                }
            }
        }

        try {
            const batchRes = await fetch(`http://localhost:5000/api/batches/${currentSchool.code}`);
            if (batchRes.ok) setBatches(await batchRes.json());
        } catch(e) { console.error("Batch fetch failed"); }

        try {
            const sessRes = await fetch(`http://localhost:5000/api/school-sessions/${currentSchool.code}`);
            if (sessRes.ok) {
                const sessData = await sessRes.json();
                const available = (sessData.sessions || []).filter(s => s.is_activated || s.status === 'Active' || s.session_name === '2026');
                setActivatedSessions(available);
                const currSessionObj = (sessData.sessions || []).find(s => s.session_name === sessionToFetch);
                const isLocked = currSessionObj ? (currSessionObj.is_locked === true || currSessionObj.is_locked === 1 || currSessionObj.status === 'Archived') : false;
                setIsCurrentSessionLocked(isLocked);
            }
        } catch(e) { console.error("School sessions fetch failed"); }

        try {
            const stuRes = await fetch(`http://localhost:5000/api/students?school_code=${encodeURIComponent(currentSchool.code)}&session=${encodeURIComponent(sessionToFetch)}`);
            if (stuRes.ok) {
                const schoolStu = await stuRes.json();
                setStudents(schoolStu.filter(s => s.enrollment_status === 'Active'));
            }
        } catch(e) { console.error("Students fetch failed"); }

        const res = await fetch(`http://localhost:5000/api/fee-structures?session=${encodeURIComponent(sessionToFetch)}&t=${new Date().getTime()}`);
        
        if (res.ok) {
            const allFees = await res.json();
            const myFees = allFees.filter(f => f.school_code === currentSchool.code);

            const cleanedFeesMap = {};
            myFees.forEach(fee => {
                const feeSession = fee.session_name || '2026';
                if (feeSession === sessionToFetch) {
                    const uniqueKey = `${fee.stream_name}_${fee.course_name}_${fee.fee_category}_${fee.batch_name || 'GLOBAL'}`;
                    cleanedFeesMap[uniqueKey] = fee; 
                }
            });
            const deduplicatedFees = Object.values(cleanedFeesMap);

            setFeeStructures(deduplicatedFees);
        }
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          const batchTag = fee.batch_name || 'GLOBAL';
          const key = `${fee.stream_name} - ${fee.course_name} [${batchTag}]`;
          
          if (!courseFeesMap[key]) {
              courseFeesMap[key] = {
                  fees: [],
                  batch_name: fee.batch_name,
                  courseStr: `${fee.stream_name} - ${fee.course_name}`
              };
          }
          courseFeesMap[key].fees.push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(key => {
          const groupData = courseFeesMap[key];
          const fees = groupData.fees;
          const batchName = groupData.batch_name;

          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###') + `_BATCH_${batchName || 'GLOBAL'}`;

          if (!smartGroups[signature]) {
              smartGroups[signature] = {
                  signature,
                  batch_name: batchName,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[signature].courses.push(groupData.courseStr);
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  const assignedInCurrentMode = useMemo(() => {
      const activeBatchName = isBatchMode ? (selectedBatch === 'NEW' ? newBatchName : selectedBatch) : null;
      return [...new Set(
          feeStructures
              .filter(f => (isBatchMode ? f.batch_name === activeBatchName : !f.batch_name))
              .map(f => `${f.stream_name} - ${f.course_name}`)
      )];
  }, [feeStructures, isBatchMode, selectedBatch, newBatchName]);

  const coursesInEdit = useMemo(() => {
      if (!editingSignature) return [];
      const group = groupedFeeMasters.find(g => g.signature === editingSignature);
      return group ? group.courses : [];
  }, [editingSignature, groupedFeeMasters]);

  const availableToSelect = useMemo(() => {
      return authorizedCourses.filter(c => !assignedInCurrentMode.includes(c) || coursesInEdit.includes(c));
  }, [authorizedCourses, assignedInCurrentMode, coursesInEdit]);

  const resetForm = () => {
      setShowForm(false);
      setFeeSetup({});
      setCustomFees([]);
      setFormConfig({ target_courses: [] });
      setEditingSignature(null);
      setIsBatchMode(false);
      setSelectedBatch('');
      setNewBatchName('');
      setMasterAmount('');
      setMasterLateFine('');
      setMasterGraceDays('');
      setMasterLateFeeType('Flat');
  };

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableToSelect.length) {
          setFormConfig({ target_courses: [] });
      } else {
          setFormConfig({ target_courses: availableToSelect });
      }
  };

  const applyMasterSettings = () => {
      setFeeSetup(prev => {
          const updated = { ...prev };
          Object.keys(updated).forEach(key => {
              if (masterAmount !== '') updated[key].amount = masterAmount;
              if (masterLateFine !== '') updated[key].late_fee_amount = masterLateFine;
              if (masterGraceDays !== '') updated[key].grace_days = masterGraceDays;
              if (masterLateFeeType !== '') updated[key].late_fee_type = masterLateFeeType;
          });
          return updated;
      });
      setCustomFees(prev => prev.map(f => ({ 
          ...f, 
          amount: masterAmount !== '' ? masterAmount : f.amount,
          late_fee_amount: masterLateFine !== '' ? masterLateFine : f.late_fee_amount,
          grace_days: masterGraceDays !== '' ? masterGraceDays : f.grace_days,
          late_fee_type: masterLateFeeType !== '' ? masterLateFeeType : f.late_fee_type
      })));
  };

  const toggleDefaultFee = (category) => {
      setFeeSetup(prev => {
          const newSetup = { ...prev };
          if (newSetup[category]) delete newSetup[category];
          else newSetup[category] = { amount: masterAmount || '', due_date: '', description: '', late_fee_amount: masterLateFine || '', grace_days: masterGraceDays || '', late_fee_type: masterLateFeeType || 'Flat' };
          return newSetup;
      });
  };

  const updateDefaultFee = (category, field, value) => {
      setFeeSetup(prev => ({ ...prev, [category]: { ...prev[category], [field]: value } }));
  };

  const addCustomFee = () => setCustomFees([...customFees, { id: Date.now(), category: '', amount: masterAmount || '', due_date: '', description: '', late_fee_amount: masterLateFine || '', grace_days: masterGraceDays || '', late_fee_type: masterLateFeeType || 'Flat' }]);
  const updateCustomFee = (id, field, value) => setCustomFees(customFees.map(f => f.id === id ? { ...f, [field]: value } : f));
  const removeCustomFee = (id) => setCustomFees(customFees.filter(f => f.id !== id));

  const handleEditMaster = (group) => {
      setEditingSignature(group.signature);
      setFormConfig({ target_courses: group.courses });
      
      setIsBatchMode(!!group.batch_name);
      setSelectedBatch(group.batch_name || '');

      const setup = {};
      const custom = [];
      
      group.raw_fees.forEach(fee => {
          if (defaultFeeCategories.includes(fee.fee_category)) {
              setup[fee.fee_category] = { 
                  amount: fee.amount, 
                  due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', 
                  description: fee.description || '',
                  late_fee_amount: fee.late_fee_amount || '',
                  grace_days: fee.grace_days || '',
                  late_fee_type: fee.late_fee_type || 'Flat'
              };
          } else {
              custom.push({ 
                  id: Math.random(), 
                  category: fee.fee_category, 
                  amount: fee.amount, 
                  due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', 
                  description: fee.description || '',
                  late_fee_amount: fee.late_fee_amount || '',
                  grace_days: fee.grace_days || '',
                  late_fee_type: fee.late_fee_type || 'Flat'
              });
          }
      });
      
      setFeeSetup(setup);
      setCustomFees(custom);
      setMasterAmount('');
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMaster = async (group) => {
      if(window.confirm(`Are you sure you want to delete this fee structure for ${group.courses.length} course(s)?`)) {
          try {
              const res = await fetch(`http://localhost:5000/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ 
                      school_code: school.code, 
                      session_name: selectedSession || '2026',
                      target_courses: group.courses,
                      batch_name: group.batch_name 
                  })
              });
              if (res.ok) fetchData(school, selectedSession);
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    let finalBatchName = null;
    if (isBatchMode) {
        if (selectedBatch === 'NEW') {
            if (!newBatchName.trim()) return alert("Please provide a name for the new batch.");
            finalBatchName = newBatchName.trim();
            try {
                fetch('http://localhost:5000/api/batches', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ school_code: school.code, batch_name: finalBatchName, assigned_courses: formConfig.target_courses })
                });
            } catch(e) {}
        } else {
            if (!selectedBatch) return alert("Please select a batch.");
            finalBatchName = selectedBatch;
        }
    }

    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, 
        amount: feeSetup[category].amount, 
        due_date: feeSetup[category].due_date, 
        description: feeSetup[category].description || '',
        late_fee_amount: feeSetup[category].late_fee_amount || 0,
        grace_days: feeSetup[category].grace_days || 0,
        late_fee_type: feeSetup[category].late_fee_type || 'Flat'
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ 
                fee_category: f.category.trim(), 
                amount: f.amount, 
                due_date: f.due_date, 
                description: f.description || '',
                late_fee_amount: f.late_fee_amount || 0,
                grace_days: f.grace_days || 0,
                late_fee_type: f.late_fee_type || 'Flat'
            });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: school.code,
        session_name: selectedSession || '2026',
        target_courses: formConfig.target_courses,
        fees: finalFeesArray,
        batch_name: finalBatchName
    };

    try {
      const response = await fetch('http://localhost:5000/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        resetForm();
        fetchData(school, selectedSession); 
      } else {
        alert('Failed to save fee structure.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  const openAssignModal = (group) => {
      const batchName = group.batch_name;
      const inBatch = new Set(students.filter(s => s.batch_name === batchName).map(s => s.id));
      
      setAssignModalData({ 
          batch_name: batchName, 
          rawCourses: group.courses 
      });
      setSelectedStudentIds(inBatch);
      setInitialStudentIds(new Set(inBatch));
      setExpandedCourse(group.courses[0] || null);
  };

  const toggleStudentSelection = (id) => {
      const newSet = new Set(selectedStudentIds);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      setSelectedStudentIds(newSet);
  };

  const toggleAllStudentsInCourse = (courseStudents, isAllSelected) => {
      const newSet = new Set(selectedStudentIds);
      courseStudents.forEach(s => {
          if (isAllSelected) newSet.delete(s.id);
          else newSet.add(s.id);
      });
      setSelectedStudentIds(newSet);
  };

  const saveAssignments = async () => {
      setAssignProcessing(true);
      const added = [...selectedStudentIds].filter(id => !initialStudentIds.has(id));
      const removed = [...initialStudentIds].filter(id => !selectedStudentIds.has(id));
      
      const promises = [];
      
      for (const id of added) {
          const stu = students.find(s => s.id === id);
          promises.push(fetch(`http://localhost:5000/api/students/${id}/assign-batch`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ batch_name: assignModalData.batch_name, school_code: school.code, stream: stu.stream, class_grade: stu.class_grade })
          }));
      }
      
      for (const id of removed) {
          const stu = students.find(s => s.id === id);
          promises.push(fetch(`http://localhost:5000/api/students/${id}/assign-batch`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ batch_name: '', school_code: school.code, stream: stu.stream, class_grade: stu.class_grade })
          }));
      }
      
      try {
          await Promise.all(promises);
          const stuRes = await fetch('http://localhost:5000/api/students');
          if (stuRes.ok) {
              const allStu = await stuRes.json();
              setStudents(allStu.filter(s => s.school_code === school.code && s.enrollment_status === 'Active'));
          }
          setAssignModalData(null);
      } catch (err) {
          alert("Some assignments failed. Please refresh and check.");
      } finally {
          setAssignProcessing(false);
      }
  };
  
  // --- DYNAMIC PENALTY CALCULATOR ---
  const getPenaltyPreview = (amount, dueDate, graceDays, type) => {
      const fine = parseFloat(amount) || 0;
      if (fine <= 0) return null;
      if (!dueDate) return <span className="text-amber-500 font-bold">Set a due date to see penalty schedule.</span>;
      
      const date = new Date(dueDate);
      if (isNaN(date.getTime())) return null;
      
      const days = parseInt(graceDays) || 0;
      date.setDate(date.getDate() + days + 1); 
      const formattedDate = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      
      const typeStr = type || 'Flat';
      let msg = '';
      if (typeStr === 'Flat') msg = `A one-time ₹${fine} fine applies`;
      else if (typeStr === 'Daily') msg = `A daily ₹${fine} fine begins`;
      else msg = `A ₹${fine} fine applies every ${days > 0 ? days : 1} days starting`;

      return <span>If unpaid, <strong>{msg}</strong> on <strong>{formattedDate}</strong>.</span>;
  };

  if (loading) return <div className="py-20 text-center text-emerald-600 font-bold animate-pulse text-sm">Loading Fee Configurations...</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-fade-in font-sans pb-2">
      
      {/* HEADER */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500"></div>
        <div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
              <span className="text-2xl">💳</span> Fee Master Builder
              <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                  Academic Session {selectedSession}
              </span>
          </h2>
          <p className="text-slate-500 text-xs font-medium mt-1">Configure stacked payment schedules directly mapped to courses or cohorts.</p>
        </div>
        {isCurrentSessionLocked ? (
          <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-black shadow-sm">
            <span>🔒</span>
            <span>Session Locked (Read-Only)</span>
          </div>
        ) : (
          <button 
            onClick={showForm ? resetForm : () => { resetForm(); setShowForm(true); }}
            className={`${showForm ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-slate-900 text-white hover:bg-black shadow-md'} px-5 py-2.5 rounded-lg text-sm font-bold transition-all`}
          >
            {showForm ? 'Cancel Editor' : '➕ Build New Master'}
          </button>
        )}
      </div>

      {/* ACADEMIC SESSION BAR - Rendered only once the school activates the next session */}
      {activatedSessions.length > 1 && (
        <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest pl-2 pr-1 hidden sm:inline">
              Academic Session:
            </span>
            {activatedSessions.map(sess => {
              const isSelected = selectedSession === sess.session_name;
              return (
                <button
                  key={sess.session_name}
                  onClick={() => {
                    if (selectedSession !== sess.session_name) {
                      setSelectedSession(sess.session_name);
                      localStorage.setItem('cfac_selected_session', sess.session_name);
                      window.dispatchEvent(new CustomEvent('cfac_session_changed', { 
                        detail: { 
                          session: sess.session_name,
                          sessionObj: sess,
                          isArchived: sess.status === 'Archived'
                        } 
                      }));
                      fetchData(school, sess.session_name);
                    }
                  }}
                  className={`flex-1 sm:flex-none px-4 py-2 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 ${
                    isSelected
                      ? 'bg-slate-900 text-white shadow-md'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
                  }`}
                >
                  <span>Session {sess.session_name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                    sess.status === 'Active' 
                      ? (isSelected ? 'bg-emerald-400/20 text-emerald-300' : 'bg-emerald-100 text-emerald-700')
                      : (isSelected ? 'bg-blue-400/20 text-blue-300' : 'bg-blue-100 text-blue-700')
                  }`}>
                    {sess.status === 'Active' ? 'Active' : 'Upcoming'}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="text-xs text-slate-500 font-bold px-2 hidden md:block">
            {selectedSession === '2026' ? 'Managing Active Session Tuition Rates' : 'Configuring Next Session Advance Tuition Rates'}
          </div>
        </div>
      )}

      {/* BULK EDITOR FORM */}
      {showForm && (
        <div className="bg-slate-50 p-5 rounded-2xl shadow-inner border border-slate-200 animate-fade-in relative">
          <div className="flex justify-between items-center mb-5 border-b border-slate-200 pb-3">
              <h3 className="text-lg font-black text-slate-800">
                  {editingSignature ? 'Edit Existing Master' : 'New Fee Configuration'}
              </h3>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-5">

            {/* MODE SELECTION (GLOBAL VS BATCH) */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Pricing Context</h4>
                <div className="flex flex-col md:flex-row gap-3">
                    <label className={`flex-1 p-3 rounded-lg border cursor-pointer transition-all ${!isBatchMode ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
                        <input type="radio" className="hidden" checked={!isBatchMode} onChange={() => { setIsBatchMode(false); setFormConfig({ target_courses: [] }); }} />
                        <div className="font-bold text-sm flex items-center gap-1.5"><span className="text-lg">🌐</span> Global Course Fee</div>
                        <div className="text-[11px] mt-1 opacity-80">Applies to all standard students in the selected course.</div>
                    </label>
                    <label className={`flex-1 p-3 rounded-lg border cursor-pointer transition-all ${isBatchMode ? 'border-purple-500 bg-purple-50 text-purple-900 shadow-sm' : 'border-slate-200 text-slate-500 hover:bg-slate-50'}`}>
                        <input type="radio" className="hidden" checked={isBatchMode} onChange={() => { setIsBatchMode(true); setFormConfig({ target_courses: [] }); }} />
                        <div className="font-bold text-sm flex items-center gap-1.5"><span className="text-lg">🏷️</span> Batch-Specific Fee</div>
                        <div className="text-[11px] mt-1 opacity-80">Special cohort pricing (e.g., Weekend Batch, Summer Camp).</div>
                    </label>
                </div>

                {isBatchMode && (
                    <div className="pt-3 border-t border-slate-100 animate-fade-in space-y-2 mt-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Select or Create Batch <span className="text-red-500">*</span></label>
                        <select 
                            value={selectedBatch} 
                            onChange={e => { setSelectedBatch(e.target.value); setFormConfig({ target_courses: [] }); }} 
                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-bold text-slate-700 text-sm"
                        >
                            <option value="">-- Choose a Batch --</option>
                            {batches.map(b => <option key={b.id} value={b.batch_name}>{b.batch_name}</option>)}
                            <option value="NEW">+ Create New Batch</option>
                        </select>

                        {selectedBatch === 'NEW' && (
                            <div className="animate-fade-in mt-2">
                                <input 
                                    type="text" 
                                    placeholder="Enter New Batch Name (e.g. Sunday Morning Batch)" 
                                    value={newBatchName}
                                    onChange={e => setNewBatchName(e.target.value)}
                                    className="w-full p-2.5 bg-white border border-purple-200 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none font-bold text-purple-900 shadow-inner text-sm"
                                />
                            </div>
                        )}
                    </div>
                )}
            </div>
            
            {/* Target Selection with Duplication Lock */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                {isBatchMode && !selectedBatch ? (
                     <div className="text-purple-600 font-bold p-4 bg-purple-50 rounded-lg border border-purple-200 text-center text-sm">
                         Please select or create a batch above before assigning courses.
                     </div>
                ) : authorizedCourses.length > 0 ? (
                     <div className="animate-fade-in">
                         <div className="flex justify-between items-center mb-3">
                             <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Assign Courses <span className="text-red-500">*</span></label>
                             {availableToSelect.length > 0 && (
                                 <button type="button" onClick={selectAllCourses} className="text-[9px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-800 bg-blue-50 px-2.5 py-1.5 rounded border border-blue-100">
                                     {formConfig.target_courses.length === availableToSelect.length ? 'Deselect Available' : 'Select All Available'}
                                 </button>
                             )}
                         </div>
                         
                         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
                             {authorizedCourses.map(courseStr => {
                                 const isAssignedToThisContext = assignedInCurrentMode.includes(courseStr);
                                 const isBeingEdited = editingSignature && coursesInEdit.includes(courseStr);
                                 
                                 const isLocked = isAssignedToThisContext && !isBeingEdited;
                                 const isChecked = formConfig.target_courses.includes(courseStr);

                                 if (isLocked) {
                                     return (
                                         <div key={courseStr} title="Already assigned in this mode" className="flex items-center gap-2 p-2 rounded-lg border bg-slate-50 text-slate-400 cursor-not-allowed opacity-75">
                                             <span className="text-sm">🔒</span>
                                             <span className="font-bold text-[10px] line-through truncate">{courseStr.replace('Art & Craft - ', '')}</span>
                                         </div>
                                     );
                                 }

                                 return (
                                     <label key={courseStr} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer transition-all ${isChecked ? (isBatchMode ? 'bg-purple-50 border-purple-500 text-purple-900 shadow-sm' : 'bg-emerald-50 border-emerald-500 text-emerald-900 shadow-sm') : 'bg-white text-slate-600 hover:bg-slate-50 border-slate-200'}`}>
                                         <input type="checkbox" className="hidden" checked={isChecked} onChange={() => toggleCourse(courseStr)} />
                                         <span className="font-bold text-[10px] truncate">{courseStr.replace('Art & Craft - ', '')}</span>
                                     </label>
                                 );
                             })}
                         </div>
                     </div>
                 ) : (
                     <div className="text-amber-600 font-bold p-4 bg-amber-50 rounded-lg border border-amber-200 text-center text-sm">
                        No courses authorized for your school.
                     </div>
                 )}
            </div>

            {/* The Fee Configuration */}
            {formConfig.target_courses.length > 0 && (
                <div className="space-y-4 animate-fade-in">
                    
                    {/* STANDARD FEES */}
                    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-100">
                            <h4 className="font-black text-slate-800 text-sm flex items-center gap-2"><span className="text-lg">📋</span> Standard Categories</h4>
                            
                            {/* QUICK FILL AMOUNT & PENALTIES */}
                            <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200 w-full lg:w-auto mt-3 md:mt-0 shadow-inner">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1">Bulk Fill:</span>
                                
                                <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg p-1.5 px-2.5 shadow-sm focus-within:border-blue-400 focus-within:ring-1 focus-within:ring-blue-400 transition-all">
                                    <span className="text-[10px] font-bold text-slate-400">Amt:</span>
                                    <input type="number" min="0" step="0.01" placeholder="₹0" value={masterAmount} onChange={e => setMasterAmount(e.target.value)} className="w-16 p-0.5 text-xs font-black text-slate-700 outline-none" />
                                </div>

                                <div className="flex items-center gap-2 bg-white border border-red-100 rounded-lg p-1.5 px-2.5 shadow-sm focus-within:border-red-400 focus-within:ring-1 focus-within:ring-red-400 transition-all">
                                    <span className="text-[10px] font-bold text-red-400">Fine:</span>
                                    <input type="number" min="0" step="0.01" placeholder="₹0" value={masterLateFine} onChange={e => setMasterLateFine(e.target.value)} className="w-14 p-0.5 text-xs font-black text-red-600 outline-none" />
                                </div>

                                <div className="flex items-center gap-2 bg-white border border-amber-100 rounded-lg p-1.5 px-2.5 shadow-sm focus-within:border-amber-400 focus-within:ring-1 focus-within:ring-amber-400 transition-all">
                                    <span className="text-[10px] font-bold text-amber-500">Buffer:</span>
                                    <input type="number" min="0" placeholder="Days" value={masterGraceDays} onChange={e => setMasterGraceDays(e.target.value)} className="w-12 p-0.5 text-xs font-black text-amber-600 outline-none" />
                                </div>

                                <div className="flex items-center gap-2 bg-white border border-indigo-100 rounded-lg p-1.5 px-2.5 shadow-sm focus-within:border-indigo-400 focus-within:ring-1 focus-within:ring-indigo-400 transition-all">
                                    <span className="text-[10px] font-bold text-indigo-500">Mode:</span>
                                    <select value={masterLateFeeType} onChange={e => setMasterLateFeeType(e.target.value)} className="w-24 p-0.5 text-xs font-black text-indigo-700 outline-none cursor-pointer">
                                        <option value="Flat">Flat</option>
                                        <option value="Daily">Daily</option>
                                        <option value="Recurring">Interval</option>
                                    </select>
                                </div>

                                <button type="button" onClick={applyMasterSettings} className="bg-slate-900 hover:bg-black text-white font-bold px-4 py-2 rounded-lg text-[10px] transition-all uppercase tracking-wider shadow-sm hover:shadow-md active:scale-95 ml-auto md:ml-0">
                                    Apply All
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                            {defaultFeeCategories.map(category => {
                                const isEnabled = !!feeSetup[category];
                                return (
                                    <div key={category} className={`p-3 rounded-lg border transition-all ${isEnabled ? 'bg-emerald-50/50 border-emerald-300 shadow-sm' : 'bg-slate-50 border-transparent hover:border-slate-200'}`}>
                                        <label className="flex items-center gap-2 cursor-pointer mb-2">
                                            <input type="checkbox" checked={isEnabled} onChange={() => toggleDefaultFee(category)} className="w-4 h-4 accent-emerald-600 rounded cursor-pointer" />
                                            <span className={`font-bold text-[11px] truncate ${isEnabled ? 'text-emerald-800' : 'text-slate-500'}`} title={category}>{category}</span>
                                        </label>
                                        {isEnabled && (
                                            <div className="bg-slate-50/50 p-3 rounded-xl mt-3 border border-emerald-100 animate-fade-in shadow-inner space-y-3">
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Base Fee (₹)</label>
                                                        <input required type="number" min="0" step="0.01" value={feeSetup[category].amount} onChange={(e) => updateDefaultFee(category, 'amount', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-xs font-black text-emerald-700 bg-white outline-none focus:border-emerald-500 shadow-sm" placeholder="0.00" />
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Due Date</label>
                                                        <input type="date" value={feeSetup[category].due_date} onChange={(e) => updateDefaultFee(category, 'due_date', e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 bg-white outline-none focus:border-emerald-500 shadow-sm" />
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                    <div>
                                                        <label className="text-[9px] font-black text-red-500 uppercase tracking-widest block mb-1.5">Late Fine (₹)</label>
                                                        <input type="number" min="0" step="0.01" value={feeSetup[category].late_fee_amount} onChange={(e) => updateDefaultFee(category, 'late_fee_amount', e.target.value)} className="w-full p-2 border border-red-200 rounded-lg text-xs font-black text-red-700 bg-white outline-none focus:border-red-500 shadow-sm" placeholder="0.00" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5">Buffer Days</label>
                                                        <input type="number" min="0" value={feeSetup[category].grace_days} onChange={(e) => updateDefaultFee(category, 'grace_days', e.target.value)} className="w-full p-2 border border-amber-200 rounded-lg text-xs font-bold text-slate-700 bg-white outline-none focus:border-amber-500 shadow-sm" placeholder="e.g. 5" />
                                                    </div>
                                                    <div>
                                                        <label className="text-[9px] font-black text-indigo-500 uppercase tracking-widest block mb-1.5">Penalty Mode</label>
                                                        <select value={feeSetup[category].late_fee_type || 'Flat'} onChange={(e) => updateDefaultFee(category, 'late_fee_type', e.target.value)} className="w-full p-2 border border-indigo-200 rounded-lg text-xs font-bold text-slate-700 bg-white outline-none focus:border-indigo-500 shadow-sm cursor-pointer">
                                                            <option value="Flat">Flat (One-Time)</option>
                                                            <option value="Daily">Daily Charge</option>
                                                            <option value="Recurring">Interval</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                
                                                {/* THE DYNAMIC PREVIEW BANNER */}
                                                {feeSetup[category].late_fee_amount > 0 && (
                                                    <div className="pt-2.5 border-t border-slate-200/80">
                                                        <p className="text-[10px] text-slate-600 flex items-center gap-1.5 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                                                            <span className="text-red-500 text-sm">⏰</span> 
                                                            {getPenaltyPreview(feeSetup[category].late_fee_amount, feeSetup[category].due_date, feeSetup[category].grace_days, feeSetup[category].late_fee_type)}
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* CUSTOM FEES */}
                    <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 shadow-sm">
                        <div className="flex justify-between items-center mb-4">
                            <h4 className="font-black text-slate-800 text-sm flex items-center gap-2"><span className="text-lg">✨</span> Custom Categories</h4>
                            <button type="button" onClick={addCustomFee} className="bg-white border border-slate-300 hover:border-slate-500 text-slate-700 font-bold px-3 py-1.5 rounded-md text-[10px] transition-colors shadow-sm uppercase tracking-widest">
                                + Add Fee
                            </button>
                        </div>
                        
                        <div className="space-y-3">
                            {customFees.map((fee) => (
                                <div key={fee.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col animate-fade-in relative mt-2 space-y-3">
                                    <button type="button" onClick={() => removeCustomFee(fee.id)} className="absolute right-3 top-3 text-slate-300 hover:text-red-500 font-black text-xl leading-none transition-colors z-10">&times;</button>
                                    
                                    <div className="flex flex-col md:flex-row gap-4 items-start md:items-center flex-wrap pr-6">
                                        <div className="flex-1 w-full min-w-[150px]">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Custom Fee Name</label>
                                            <input required type="text" placeholder="e.g. Sports Fee" value={fee.category} onChange={(e) => updateCustomFee(fee.id, 'category', e.target.value)} className="w-full p-2.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/25 transition-all shadow-sm" />
                                        </div>
                                        
                                        <div className="w-full md:w-24">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Amt (₹)</label>
                                            <input required type="number" min="0" step="0.01" value={fee.amount} onChange={(e) => updateCustomFee(fee.id, 'amount', e.target.value)} className="w-full p-2.5 border border-slate-200 rounded-lg text-xs font-black text-emerald-700 outline-none focus:border-emerald-500 transition-all shadow-sm" />
                                        </div>
                                        
                                        <div className="w-full md:w-32">
                                            <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Due Date</label>
                                            <input type="date" value={fee.due_date} onChange={(e) => updateCustomFee(fee.id, 'due_date', e.target.value)} className="w-full p-2.5 border border-slate-200 rounded-lg text-[11px] font-bold text-slate-700 outline-none focus:border-blue-500 transition-all shadow-sm" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                        <div>
                                            <label className="text-[9px] font-black text-red-500 uppercase tracking-widest block mb-1.5">Late Fine (₹)</label>
                                            <input type="number" min="0" step="0.01" value={fee.late_fee_amount} onChange={(e) => updateCustomFee(fee.id, 'late_fee_amount', e.target.value)} className="w-full p-2 border border-red-200 rounded-lg text-xs font-black text-red-700 bg-white outline-none focus:border-red-500 shadow-sm" placeholder="0.00" />
                                        </div>
                                        <div>
                                            <label className="text-[9px] font-black text-amber-600 uppercase tracking-widest block mb-1.5">Buffer Days</label>
                                            <input type="number" min="0" value={fee.grace_days} onChange={(e) => updateCustomFee(fee.id, 'grace_days', e.target.value)} className="w-full p-2 border border-amber-200 rounded-lg text-xs font-bold text-slate-700 bg-white outline-none focus:border-amber-500 shadow-sm" placeholder="e.g. 5" />
                                        </div>
                                        <div>
                                            <label className="text-[9px] font-black text-indigo-500 uppercase tracking-widest block mb-1.5">Penalty Mode</label>
                                            <select value={fee.late_fee_type || 'Flat'} onChange={(e) => updateCustomFee(fee.id, 'late_fee_type', e.target.value)} className="w-full p-2 border border-indigo-200 rounded-lg text-xs font-bold text-slate-700 bg-white outline-none focus:border-indigo-500 shadow-sm cursor-pointer">
                                                <option value="Flat">Flat (One-Time)</option>
                                                <option value="Daily">Daily Charge</option>
                                                <option value="Recurring">Interval</option>
                                            </select>
                                        </div>
                                    </div>
                                    
                                    {fee.late_fee_amount > 0 && (
                                        <div className="pt-2.5 border-t border-slate-100 w-full">
                                            <p className="text-[10px] text-slate-600 flex items-center gap-1.5 bg-slate-50 p-2 rounded-lg border border-slate-200 shadow-sm w-max">
                                                <span className="text-red-500 text-sm">⏰</span> 
                                                {getPenaltyPreview(fee.late_fee_amount, fee.due_date, fee.grace_days, fee.late_fee_type)}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <button type="submit" disabled={formLoading || formConfig.target_courses.length === 0} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-xl shadow-md transition-transform transform hover:-translate-y-0.5 text-sm disabled:opacity-50 disabled:cursor-not-allowed">
                {formLoading ? 'Saving...' : `💾 Save ${isBatchMode ? 'Batch' : 'Global'} Master for ${formConfig.target_courses.length} Course(s)`}
            </button>
          </form>
        </div>
      )}

      {/* EXISTING MASTERS LIST */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        
        <div className="p-5 border-b border-slate-100 bg-slate-50">
            <h3 className="font-black text-slate-800 text-sm flex items-center gap-2">
                <span className="text-lg">📊</span> Active Fee Configurations
            </h3>
        </div>

        <div className="p-5">
            {groupedFeeMasters.length === 0 ? (
                <div className="text-center p-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <span className="text-3xl opacity-50 block mb-2">📭</span>
                    <h3 className="text-sm font-black text-slate-700">No Fee Masters Built</h3>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4">
                    {groupedFeeMasters.map((group, index) => {
                        const amountSummary = {};
                        group.raw_fees.forEach(f => {
                            const amt = parseFloat(f.amount).toFixed(2);
                            if (!amountSummary[amt]) amountSummary[amt] = 0;
                            amountSummary[amt]++;
                        });

                        return (
                            <div key={index} className={`border rounded-xl p-4 hover:shadow-md transition-all flex flex-col lg:flex-row gap-4 items-start lg:items-center ${group.batch_name ? 'border-purple-200 bg-purple-50/20' : 'border-slate-200 bg-white'}`}>
                                
                                <div className="flex-1 w-full">
                                    <div className="flex flex-wrap items-center gap-2 mb-3">
                                        {group.batch_name ? (
                                            <span className="bg-purple-100 text-purple-800 font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded border border-purple-200 flex items-center gap-1">
                                                🏷️ BATCH: {group.batch_name}
                                            </span>
                                        ) : (
                                            <span className="bg-blue-50 text-blue-800 font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded border border-blue-200 flex items-center gap-1">
                                                🌐 Global Course Fee
                                            </span>
                                        )}
                                        <span className="bg-emerald-50 text-emerald-700 font-bold text-[9px] uppercase tracking-wider px-2 py-1 rounded border border-emerald-200">
                                            ✅ Active
                                        </span>
                                        
                                        {group.batch_name && (
                                            <button 
                                                onClick={() => openAssignModal(group)} 
                                                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[9px] uppercase tracking-wider px-3 py-1 rounded shadow-sm flex items-center gap-1.5 transition-colors ml-auto lg:ml-0"
                                            >
                                                👥 Assign Students
                                            </button>
                                        )}
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-1.5 mb-3">
                                        {group.courses.map((c, idx) => (
                                            <span key={idx} className={`px-2 py-1 rounded text-[10px] font-semibold border ${group.batch_name ? 'bg-purple-50 text-purple-700 border-purple-100' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                                                🎯 {c.replace('Art & Craft - ', '')}
                                            </span>
                                        ))}
                                    </div>

                                    <div className="flex flex-wrap gap-2 items-center">
                                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Rate Structure:</span>
                                        {Object.entries(amountSummary).map(([amt, count], idx) => (
                                            <span key={idx} className="text-[10px] font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                                                ₹{amt} <span className="text-slate-400 font-medium ml-0.5">x {count} {count > 1 ? 'rules' : 'rule'}</span>
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                <div className="lg:w-48 w-full flex lg:flex-col items-center lg:items-end justify-between border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-4 shrink-0 text-left lg:text-right">
                                    <div>
                                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Total Value</p>
                                        <div className="font-black text-2xl text-slate-900 tracking-tight">₹{group.total_amount.toLocaleString('en-IN')}</div>
                                    </div>
                                    
                                    {!isCurrentSessionLocked ? (
                                        <div className="flex items-center gap-2 mt-0 lg:mt-3">
                                            <button onClick={() => handleEditMaster(group)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-1.5 px-4 rounded-md transition-colors text-xs shadow-sm">
                                                Edit
                                            </button>
                                            <button onClick={() => handleDeleteMaster(group)} className="bg-red-50 hover:bg-red-500 text-red-500 hover:text-white font-bold py-1.5 px-3 rounded-md transition-colors text-xs shadow-sm">
                                                🗑️
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md mt-0 lg:mt-3 flex items-center gap-1">
                                            <span>🔒</span> Locked Record
                                        </div>
                                    )}
                                </div>

                            </div>
                        );
                    })}
                </div>
            )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* STUDENT BATCH ASSIGNMENT MODAL (PORTAL)                                   */}
      {/* ========================================================================= */}
      {assignModalData && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[99999] bg-slate-900/80 backdrop-blur-sm flex flex-col justify-end md:justify-center items-center">
              
              <div className="bg-white w-full md:w-[700px] h-[90vh] md:h-auto md:max-h-[85vh] md:rounded-2xl rounded-t-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in pb-safe">
                  
                  {/* MODAL HEADER */}
                  <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center shrink-0">
                      <div>
                          <h3 className="text-sm font-black text-slate-900">Manage Batch Rosters</h3>
                          <p className="text-[10px] font-bold text-purple-600 uppercase tracking-widest mt-0.5 flex items-center gap-1">
                              🏷️ {assignModalData.batch_name}
                          </p>
                      </div>
                      <button onClick={() => setAssignModalData(null)} disabled={assignProcessing} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 font-bold disabled:opacity-50">✕</button>
                  </div>

                  {/* MODAL BODY */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
                      
                      {assignModalData.rawCourses.map((courseStr, idx) => {
                          const [stream, grade] = courseStr.split(' - ');
                          const safeGrade = grade ? grade.trim() : '';
                          const safeStream = stream.trim();
                          
                          const courseStudents = students.filter(s => s.stream === safeStream && s.class_grade === safeGrade);
                          
                          const isExpanded = expandedCourse === courseStr;
                          const isAllSelected = courseStudents.length > 0 && courseStudents.every(s => selectedStudentIds.has(s.id));
                          
                          return (
                              <div key={idx} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                                  <div 
                                      className="p-3 bg-white flex justify-between items-center cursor-pointer select-none"
                                      onClick={() => setExpandedCourse(isExpanded ? null : courseStr)}
                                  >
                                      <div className="flex items-center gap-3">
                                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black transition-colors ${isExpanded ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                                              {isExpanded ? '▼' : '▶'}
                                          </div>
                                          <div>
                                              <p className="text-xs font-bold text-slate-800 leading-tight">{courseStr.replace('Art & Craft - ', '')}</p>
                                              <p className="text-[9px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">{courseStudents.length} Students</p>
                                          </div>
                                      </div>
                                      
                                      <button 
                                          onClick={(e) => { e.stopPropagation(); toggleAllStudentsInCourse(courseStudents, isAllSelected); }}
                                          className={`px-3 py-1.5 rounded text-[9px] font-black uppercase tracking-widest border transition-colors ${isAllSelected ? 'bg-indigo-50 border-indigo-200 text-indigo-700' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                                      >
                                          {isAllSelected ? 'Deselect All' : 'Select All'}
                                      </button>
                                  </div>

                                  {isExpanded && (
                                      <div className="border-t border-slate-100 bg-slate-50 p-3">
                                          {courseStudents.length === 0 ? (
                                              <div className="text-center p-4 text-xs font-bold text-slate-400 italic">No active students found in this course.</div>
                                          ) : (
                                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                  {courseStudents.map(stu => {
                                                      const isSelected = selectedStudentIds.has(stu.id);
                                                      const isForeignBatch = stu.batch_name && stu.batch_name !== assignModalData.batch_name;

                                                      return (
                                                          <div 
                                                              key={stu.id} 
                                                              onClick={() => toggleStudentSelection(stu.id)}
                                                              className={`flex items-center gap-3 p-2.5 rounded-lg border cursor-pointer transition-all ${isSelected ? 'bg-indigo-50 border-indigo-300 shadow-sm' : 'bg-white border-slate-200 hover:border-slate-300'}`}
                                                          >
                                                              <div className="shrink-0">
                                                                  <input type="checkbox" checked={isSelected} readOnly className="w-4 h-4 accent-indigo-600 rounded" />
                                                              </div>
                                                              <div className="w-8 h-8 rounded-full bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center text-slate-400 text-[10px] font-black">
                                                                  {stu.photo_url ? <img src={`http://localhost:5000/api${stu.photo_url}`} className="w-full h-full object-cover" /> : stu.name.charAt(0)}
                                                              </div>
                                                              <div className="min-w-0 flex-1">
                                                                  <p className="text-xs font-bold text-slate-900 truncate">{stu.name}</p>
                                                                  <div className="flex items-center gap-2 mt-0.5">
                                                                      <p className="text-[9px] font-mono text-slate-500">{stu.registration_no}</p>
                                                                      {isForeignBatch && !isSelected && (
                                                                          <span className="text-[8px] font-bold bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded uppercase" title={`Currently in: ${stu.batch_name}`}>In Other Batch</span>
                                                                      )}
                                                                  </div>
                                                              </div>
                                                          </div>
                                                      );
                                                  })}
                                              </div>
                                          )}
                                      </div>
                                  )}
                              </div>
                          );
                      })}
                  </div>

                  {/* MODAL STICKY FOOTER */}
                  <div className="p-4 bg-white border-t border-slate-200 shrink-0">
                      <button 
                          onClick={saveAssignments} 
                          disabled={assignProcessing}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-black py-3.5 rounded-xl shadow-md transition-transform active:scale-95 text-sm"
                      >
                          {assignProcessing ? 'Saving Assignments & Updating Invoices...' : `💾 Save Roster (${selectedStudentIds.size} Selected)`}
                      </button>
                      <p className="text-center text-[10px] font-bold text-slate-400 mt-2">Any unselected students will be returned to the Global Course Fee.</p>
                  </div>
              </div>
          </div>,
          document.body
      )}

    </div>
  );
}