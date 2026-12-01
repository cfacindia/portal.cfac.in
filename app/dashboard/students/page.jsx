"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  FaClipboardCheck,
  FaTimes,
  FaCheckCircle,
  FaFileExcel,
  FaFilePdf,
  FaSearch,
  FaPlus,
  FaEye,
  FaEdit,
  FaTrash,
  FaPause,
  FaPlay,
  FaGraduationCap,
} from 'react-icons/fa';

export default function StudentsDashboard() {
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [streamsData, setStreamsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState('add');
  const [editId, setEditId] = useState(null);

  const [activeTab, setActiveTab] = useState('Active');
  const [processingId, setProcessingId] = useState(null);

  // --- SEARCH & FILTER STATES ---
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSchool, setFilterSchool] = useState('');
  const [filterStream, setFilterStream] = useState('');
  const [filterCourse, setFilterCourse] = useState('');
  const [filterSession, setFilterSession] = useState('2026');
  const [sessionsList, setSessionsList] = useState([]);

  // --- NEW: BULK SELECTION STATE ---
  const [selectedStudents, setSelectedStudents] = useState(new Set());
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  // --- INFINITE SCROLL & UI STATES ---
  const [visibleCount, setVisibleCount] = useState(50);
  const formRef = useRef(null); // Ref to handle smooth scrolling

  const initialFormState = {
    name: '', email: '', school_code: '', class_grade: '', stream: '', contact_phone: '',
    father_name: '', mother_name: '', gender: '', dob: '', father_occupation: '',
    mother_occupation: '', address: '', age_proof_type: 'Birth Certificate',
    password: Math.random().toString(36).slice(-6),
    photo: null, age_proof: null
  };
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    fetchData('2026');
  }, []);

  // --- SEARCH DEBOUNCER ---
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setSearchTerm(searchInput);
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [searchInput]);

  // --- RESET VISIBLE COUNT WHEN FILTERS CHANGE ---
  useEffect(() => {
    setVisibleCount(50);
  }, [searchTerm, filterSchool, filterStream, filterCourse, filterSession, activeTab]);

  const fetchData = async (targetSession) => {
    try {
      const sess = targetSession !== undefined ? targetSession : filterSession;
      const studentsUrl = sess ? `https://cfac.in/api/students?session=${encodeURIComponent(sess)}` : 'https://cfac.in/api/students';
      const [studentsRes, schoolsRes, streamsRes, sessionsRes] = await Promise.all([
        fetch(studentsUrl),
        fetch('https://cfac.in/api/schools'),
        fetch('https://cfac.in/api/streams'),
        fetch('https://cfac.in/api/academic-sessions')
      ]);
      if (studentsRes.ok) setStudents(await studentsRes.json());
      if (schoolsRes.ok) setSchools(await schoolsRes.json());
      if (streamsRes.ok) setStreamsData(await streamsRes.json());
      if (sessionsRes && sessionsRes.ok) {
        const sessData = await sessionsRes.json();
        if (Array.isArray(sessData)) setSessionsList(sessData);
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSessionFilterChange = (newSess) => {
    setFilterSession(newSess);
    fetchData(newSess);
  };

  const handleTextChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFileChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.files[0] });

  // --- EXISTING LOGIC: FORM DROPDOWNS ---
  const getAvailableCourses = () => {
    const selectedSchool = schools.find(s => s.code === formData.school_code);
    if (!selectedSchool || !selectedSchool.courses_offered) return [];

    let allCourses = [];
    try {
      let raw = selectedSchool.courses_offered;
      while (typeof raw === 'string') {
        try { raw = JSON.parse(raw); } catch (e) { break; }
      }
      if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
        let joined = raw.join('');
        try { raw = JSON.parse(joined); }
        catch (e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
      }
      if (Array.isArray(raw)) {
        allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
      } else if (typeof raw === 'string') {
        allCourses = [raw];
      }
    } catch (e) { }

    if (formData.stream) {
      return allCourses.filter(c => c.startsWith(formData.stream + " - ")).map(c => c.split(" - ")[1]);
    }
    return allCourses.map(c => c.includes(" - ") ? c.split(" - ")[1] : c);
  };

  const getAvailableStreams = () => {
    const selectedSchool = schools.find(s => s.code === formData.school_code);
    if (!selectedSchool || !selectedSchool.courses_offered) return [];

    let allCourses = [];
    try {
      let raw = selectedSchool.courses_offered;
      while (typeof raw === 'string') {
        try { raw = JSON.parse(raw); } catch (e) { break; }
      }
      if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
        let joined = raw.join('');
        try { raw = JSON.parse(joined); }
        catch (e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
      }
      if (Array.isArray(raw)) {
        allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
      } else if (typeof raw === 'string') {
        allCourses = [raw];
      }
    } catch (e) { }

    const streams = allCourses.map(c => c.includes(" - ") ? c.split(" - ")[0] : "General");
    return [...new Set(streams)];
  };

  const getFilterStreams = () => {
    const targetSchools = filterSchool ? schools.filter(s => s.code === filterSchool) : schools;
    let allStreams = new Set();

    targetSchools.forEach(selectedSchool => {
      if (!selectedSchool || !selectedSchool.courses_offered) return;
      let allCourses = [];
      try {
        let raw = selectedSchool.courses_offered;
        while (typeof raw === 'string') {
          try { raw = JSON.parse(raw); } catch (e) { break; }
        }
        if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
          let joined = raw.join('');
          try { raw = JSON.parse(joined); } catch (e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
        }
        if (Array.isArray(raw)) {
          allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
        } else if (typeof raw === 'string') {
          allCourses = [raw];
        }
      } catch (e) { }

      allCourses.forEach(c => {
        allStreams.add(c.includes(" - ") ? c.split(" - ")[0] : "General");
      });
    });

    return [...allStreams];
  };

  const getFilterCourses = () => {
    const targetSchools = filterSchool ? schools.filter(s => s.code === filterSchool) : schools;
    let finalCourses = new Set();

    targetSchools.forEach(selectedSchool => {
      if (!selectedSchool || !selectedSchool.courses_offered) return;
      let allCourses = [];
      try {
        let raw = selectedSchool.courses_offered;
        while (typeof raw === 'string') {
          try { raw = JSON.parse(raw); } catch (e) { break; }
        }
        if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
          let joined = raw.join('');
          try { raw = JSON.parse(joined); } catch (e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
        }
        if (Array.isArray(raw)) {
          allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
        } else if (typeof raw === 'string') {
          allCourses = [raw];
        }
      } catch (e) { }

      if (filterStream) {
        allCourses.filter(c => c.startsWith(filterStream + " - ")).map(c => c.split(" - ")[1]).forEach(c => finalCourses.add(c));
      } else {
        allCourses.map(c => c.includes(" - ") ? c.split(" - ")[1] : c).forEach(c => finalCourses.add(c));
      }
    });

    return [...finalCourses];
  };

  // --- NEW: SMART IMAGE COMPRESSION ---
  const compressImage = (file) => {
    return new Promise((resolve) => {
      if (!file || !file.type || !file.type.startsWith('image/')) return resolve(file);
      const timeout = setTimeout(() => resolve(file), 5000);
      try {
        const reader = new FileReader();
        reader.onerror = () => { clearTimeout(timeout); resolve(file); };
        reader.onload = (event) => {
          const img = new Image();
          img.onerror = () => { clearTimeout(timeout); resolve(file); };
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              const MAX_WIDTH = 800;
              let scaleSize = MAX_WIDTH / img.width;
              if (scaleSize > 1) scaleSize = 1;
              canvas.width = img.width * scaleSize;
              canvas.height = img.height * scaleSize;
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error("Canvas context failed");
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              canvas.toBlob((blob) => {
                clearTimeout(timeout);
                if (blob) {
                  const safeName = (file.name || 'photo.jpg').replace(/\.[^/.]+$/, ".jpg");
                  resolve(new File([blob], safeName, { type: 'image/jpeg', lastModified: Date.now() }));
                } else {
                  resolve(file);
                }
              }, 'image/jpeg', 0.8);
            } catch (err) { clearTimeout(timeout); resolve(file); }
          };
          img.src = event.target.result;
        };
        reader.readAsDataURL(file);
      } catch (err) { clearTimeout(timeout); resolve(file); }
    });
  };

  // --- NEW: DIRECT PHP FILE UPLOADER (Bypasses Firewall) ---
  const uploadFileViaPHP = async (file) => {
    if (!file) return null;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('https://portal.cfac.in/upload.php', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success) return data.url;
      console.error("PHP Upload Error:", data.error);
      return null;
    } catch (err) {
      console.error("Network error during PHP upload:", err);
      return null;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.school_code || !formData.class_grade || !formData.contact_phone) {
      alert("Please fill out all required fields (Name, School, Class, Phone).");
      return;
    }

    setLoading(true);

    try {
      let uploadedPhotoUrl = null;
      let uploadedProofUrl = null;

      if (formData.photo) {
        const compressedPhoto = await compressImage(formData.photo);
        uploadedPhotoUrl = await uploadFileViaPHP(compressedPhoto);
      }
      if (formData.age_proof) {
        const compressedProof = await compressImage(formData.age_proof);
        uploadedProofUrl = await uploadFileViaPHP(compressedProof);
      }

      const payload = { ...formData };
      delete payload.photo;
      delete payload.age_proof;

      if (uploadedPhotoUrl) payload.photo_url = uploadedPhotoUrl;
      if (uploadedProofUrl) payload.age_proof_url = uploadedProofUrl;
      if (formMode === 'add') payload.enrollment_status = 'Active';

      const url = formMode === 'add' ? 'https://cfac.in/api/students/json' : `https://cfac.in/api/students/${editId}/json`;
      const method = formMode === 'add' ? 'POST' : 'PUT';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        alert(formMode === 'add' ? 'Student Registered Successfully!' : 'Student Updated Successfully!');
        setShowForm(false);
        fetchData();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Failed to save: ${errData.error || 'Server error, please check connection.'}`);
      }
    } catch (err) {
      alert("System Error. Could not process files or connect to the server.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (student) => {
    setFormMode('edit');
    setEditId(student.id);

    let safeDob = '';
    if (student.dob) {
      try { safeDob = new Date(student.dob).toISOString().split('T')[0]; } catch (e) { safeDob = ''; }
    }

    setFormData({
      name: student.name || '', email: student.email || '', school_code: student.school_code || '',
      class_grade: student.class_grade || '', stream: student.stream || '', contact_phone: student.contact_phone || '',
      father_name: student.father_name || '', mother_name: student.mother_name || '', gender: student.gender || '',
      dob: safeDob, father_occupation: student.father_occupation || '', mother_occupation: student.mother_occupation || '',
      address: student.address || '', age_proof_type: student.age_proof_type || 'Birth Certificate', password: student.password || '',
      photo: null, age_proof: null
    });

    setShowForm(true);

    setTimeout(() => {
      if (formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleDelete = async (id) => {
    if (window.confirm("WARNING: Delete this student permanently? This destroys historical data. Consider Suspending them instead!")) {
      const res = await fetch(`https://cfac.in/api/students/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    }
  };

  const handleApprove = async (student) => {
    if (!window.confirm(`Approve ${student.name} for enrollment in ${student.class_grade}? This will generate their invoices and trigger the welcome email.`)) return;

    setProcessingId(student.id);
    try {
      const res = await fetch(`https://cfac.in/api/students/${student.id}/approve`, { method: 'PUT' });
      if (res.ok) {
        alert("Student Approved & Fees Generated! Email Sent.");
        fetchData();
      } else { alert("Approval failed on the server."); }
    } catch (err) {
      alert("Network Error during approval.");
    } finally { setProcessingId(null); }
  };

  const handleDisable = async (id) => {
    if (window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
      try {
        const res = await fetch(`https://cfac.in/api/students/${id}/disable`, { method: 'PUT' });
        if (res.ok) { alert("Student ID Suspended Successfully."); fetchData(); }
        else { alert("Failed to suspend student."); }
      } catch (e) { alert("Network error."); }
    }
  };

  const handleEnable = async (id) => {
    if (window.confirm("Reactivate this student account and restore portal access?")) {
      try {
        const res = await fetch(`https://cfac.in/api/students/${id}/enable`, { method: 'PUT' });
        if (res.ok) { alert("Student ID Reactivated Successfully."); fetchData(); }
        else { alert("Failed to reactivate student."); }
      } catch (e) { alert("Network error."); }
    }
  };

  // --- NEW: TOGGLE EXAMEE STATUS ---
  const toggleExameeStatus = async (student) => {
    const newStatus = !student.is_examee;
    try {
      const res = await fetch(`https://cfac.in/api/students/${student.id}/examee`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_examee: newStatus })
      });
      if (res.ok) {
        setStudents(prev => prev.map(s => s.id === student.id ? { ...s, is_examee: newStatus ? 1 : 0 } : s));
      } else {
        alert("Failed to update Examee status.");
      }
    } catch (e) {
      alert("Network error.");
    }
  };

  // --- NEW: BULK SELECTION LOGIC ---
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      const newSelected = new Set(selectedStudents);
      displayStudents.forEach(s => newSelected.add(s.id));
      setSelectedStudents(newSelected);
    } else {
      const newSelected = new Set(selectedStudents);
      displayStudents.forEach(s => newSelected.delete(s.id));
      setSelectedStudents(newSelected);
    }
  };

  const handleSelectStudent = (id) => {
    const newSelected = new Set(selectedStudents);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelectedStudents(newSelected);
  };

  const handleBulkExameeUpdate = async (is_examee) => {
    const ids = Array.from(selectedStudents);
    if (ids.length === 0) return;

    setIsBulkUpdating(true);
    try {
      const res = await fetch(`https://cfac.in/api/students/bulk-examee`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ student_ids: ids, is_examee: is_examee })
      });
      if (res.ok) {
        setStudents(prev => prev.map(s => ids.includes(s.id) ? { ...s, is_examee: is_examee ? 1 : 0 } : s));
        setSelectedStudents(new Set());
      } else {
        alert("Failed to update bulk Examee status.");
      }
    } catch (e) {
      alert("Network error.");
    } finally {
      setIsBulkUpdating(false);
    }
  };

  // --- SMART FILTER ENGINE ---
  const { activeStudents, pendingStudents, disabledStudents, exameeStudents, graduatedStudents } = useMemo(() => {
    let filtered = students;

    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      filtered = students.filter(s =>
        (s.name && s.name.toLowerCase().includes(term)) ||
        (s.registration_no && s.registration_no.toLowerCase().includes(term)) ||
        (s.father_name && s.father_name.toLowerCase().includes(term))
      );
    } else {
      if (filterSchool) filtered = filtered.filter(s => s.school_code === filterSchool);
      if (filterStream) filtered = filtered.filter(s => s.stream === filterStream);
      if (filterCourse) filtered = filtered.filter(s => s.class_grade === filterCourse);
    }

    return {
      activeStudents: filtered.filter(s => s.enrollment_status === 'Active'),
      pendingStudents: filtered.filter(s => s.enrollment_status === 'Pending'),
      disabledStudents: filtered.filter(s => s.enrollment_status === 'Disabled'),
      exameeStudents: filtered.filter(s => s.is_examee === 1 || s.is_examee === true),
      graduatedStudents: filtered.filter(s => s.enrollment_status === 'Graduated' || s.promotion_status === 'Graduated' || s.class_grade === 'Graduated')
    };
  }, [students, searchTerm, filterSchool, filterStream, filterCourse]);

  let displayStudents = activeStudents;
  if (activeTab === 'Pending') displayStudents = pendingStudents;
  if (activeTab === 'Disabled') displayStudents = disabledStudents;
  if (activeTab === 'Examee') displayStudents = exameeStudents;
  if (activeTab === 'Graduated') displayStudents = graduatedStudents;

  // --- INFINITE SCROLL OBSERVER ---
  const observer = useRef();
  const lastStudentElementRef = useCallback(node => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && visibleCount < displayStudents.length) {
        setVisibleCount(prev => prev + 50);
      }
    });
    if (node) observer.current.observe(node);
  }, [loading, visibleCount, displayStudents.length]);

  const currentlyVisibleStudents = displayStudents.slice(0, visibleCount);
  const isAllVisibleSelected = displayStudents.length > 0 && displayStudents.every(s => selectedStudents.has(s.id));

  const exportToExcel = () => {
    const tableHTML = `
      <html xmlns:x="urn:schemas-microsoft-com:office:excel">
        <head><meta charset="utf-8"></head>
        <body>
          <table border="1">
            <tr>
              <th style="background-color: #2563eb; color: white;">Registration No.</th>
              <th style="background-color: #2563eb; color: white;">Student Name</th>
              <th style="background-color: #2563eb; color: white;">Institution</th>
              <th style="background-color: #2563eb; color: white;">Course / Grade</th>
              <th style="background-color: #2563eb; color: white;">Father's Name</th>
              <th style="background-color: #2563eb; color: white;">Contact Phone</th>
            </tr>
            ${displayStudents.map(s => `
              <tr>
                <td style="mso-number-format:'\@';">${s.registration_no || '-'}</td>
                <td><strong>${s.name || '-'}</strong></td>
                <td>${s.school_name || s.school_code || '-'}</td>
                <td>${s.class_grade || '-'}</td>
                <td>${s.father_name || '-'}</td>
                <td style="mso-number-format:'\@';">${s.contact_phone || '-'}</td>
              </tr>
            `).join('')}
          </table>
        </body>
      </html>
    `;
    const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Students_Directory_${activeTab}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const printPDF = () => {
    const selectedSchoolName = filterSchool
      ? schools.find(s => s.code === filterSchool)?.name
      : 'All Institutions';

    const printContent = document.getElementById('print-data-container').innerHTML;
    let printFrame = document.getElementById('print-frame');
    if (!printFrame) {
      printFrame = document.createElement('iframe');
      printFrame.id = 'print-frame';
      printFrame.style.display = 'none';
      document.body.appendChild(printFrame);
    }
    const frameDoc = printFrame.contentWindow.document;
    frameDoc.open();
    frameDoc.write(`
      <html>
        <head>
          <title>Students Report - ${activeTab}</title>
          <style>
            @page { 
              size: auto;
              margin: 20mm; 
            }
            body { font-family: sans-serif; color: #1e293b; }
            .print-header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
            .print-header h2 { margin: 0 0 8px 0; font-size: 22px; }
            .print-header h3 { margin: 0 0 8px 0; color: #475569; font-size: 16px; font-weight: bold; }
            .print-header p { margin: 0; font-size: 14px; color: #64748b; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th { background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
            td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
            thead { display: table-header-group; }
            tr { page-break-inside: avoid; }
          </style>
        </head>
        <body>
          <div class="print-header">
            <h2>CFAC Students Report - ${activeTab} Category</h2>
            <h3>Institution: ${selectedSchoolName}</h3>
            <p>Total Records: <strong>${displayStudents.length}</strong></p>
          </div>
          ${printContent}
        </body>
      </html>
    `);
    frameDoc.close();

    setTimeout(() => {
      printFrame.contentWindow.focus();
      printFrame.contentWindow.print();
    }, 500);
  };

  return (
    <div className="w-full max-w-full space-y-3 animate-fade-in p-0 m-0 font-sans">

      {/* HEADER SECTION */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center bg-white px-5 py-4 rounded-2xl shadow-sm border border-slate-200/80 gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Student Directory</h2>
          <p className="text-slate-500 text-xs mt-0.5">Manage active enrollments, examee lists, and pending applications.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            onClick={exportToExcel}
            className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border border-emerald-200 flex items-center justify-center gap-2"
          >
            <FaFileExcel className="text-sm" /> Export
          </button>
          <button
            onClick={printPDF}
            className="flex-1 sm:flex-none bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border border-rose-200 flex items-center justify-center gap-2"
          >
            <FaFilePdf className="text-sm" /> Print
          </button>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setFormMode('add');
              setFormData(initialFormState);
              if (!showForm) {
                setTimeout(() => {
                  if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
              }
            }}
            className="w-full sm:w-auto bg-blue-600 text-white px-4 py-2 rounded-xl text-xs font-bold hover:bg-blue-700 transition-colors shadow-sm flex items-center justify-center gap-2"
          >
            {showForm ? <><FaTimes /> Close Form</> : <><FaPlus /> Add New Student</>}
          </button>
        </div>
      </div>

      {/* FORM SECTION */}
      {showForm && (
        <div ref={formRef} className="bg-white p-6 rounded-2xl shadow-md border border-blue-100 relative overflow-hidden animate-fade-in scroll-mt-6">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-600"></div>
          <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                {formMode === 'add' ? 'Register New Student' : 'Edit Student Profile'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Fields marked with <span className="text-red-500 font-bold">*</span> are required.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
              title="Close Form"
            >
              <FaTimes />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" encType="multipart/form-data">
            {/* School & Course Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Select School <span className="text-red-500">*</span></label>
                <select name="school_code" value={formData.school_code} onChange={(e) => setFormData({ ...formData, school_code: e.target.value, stream: '', class_grade: '' })} className="w-full mt-1.5 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">-- Choose --</option>
                  {schools.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Stream</label>
                <select name="stream" value={formData.stream} onChange={(e) => setFormData({ ...formData, stream: e.target.value, class_grade: '' })} disabled={!formData.school_code} className="w-full mt-1.5 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 disabled:bg-slate-100 disabled:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">-- Choose --</option>
                  {getAvailableStreams().map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Course/Class <span className="text-red-500">*</span></label>
                <select name="class_grade" value={formData.class_grade} onChange={handleTextChange} disabled={!formData.school_code} className="w-full mt-1.5 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 disabled:bg-slate-100 disabled:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">-- Choose --</option>
                  {getAvailableCourses().map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Full Name <span className="text-red-500">*</span></label>
                <input type="text" name="name" value={formData.name} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-semibold text-slate-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>
            </div>

            {/* Personal & Guardian Details */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-slate-200/80">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Email Address <span className="text-red-500">*</span></label>
                <input type="email" name="email" value={formData.email} onChange={handleTextChange} placeholder="student@example.com" className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Contact Phone <span className="text-red-500">*</span></label>
                <input type="text" name="contact_phone" value={formData.contact_phone} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-medium focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Date of Birth</label>
                <input type="date" name="dob" value={formData.dob} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Gender</label>
                <select name="gender" value={formData.gender} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="">-- Select --</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Father's Name</label>
                <input type="text" name="father_name" value={formData.father_name} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Father's Occupation</label>
                <input type="text" name="father_occupation" value={formData.father_occupation} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Mother's Name</label>
                <input type="text" name="mother_name" value={formData.mother_name} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Mother's Occupation</label>
                <input type="text" name="mother_occupation" value={formData.mother_occupation} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Age Proof Type</label>
                <select name="age_proof_type" value={formData.age_proof_type} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-semibold bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none">
                  <option value="Birth Certificate">Birth Certificate</option>
                  <option value="Aadhar Card">Aadhar Card</option>
                  <option value="School Certificate">School Certificate</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Address</label>
                <textarea name="address" value={formData.address} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" rows="2"></textarea>
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Portal Password</label>
                <input type="text" name="password" value={formData.password} onChange={handleTextChange} className="w-full mt-1.5 px-3 py-2.5 border border-slate-200 rounded-lg text-sm font-bold text-blue-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none" />
              </div>

              {/* File Uploads */}
              <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-4 mt-2 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">Student Photo</label>
                  <input type="file" name="photo" accept="image/*" onChange={handleFileChange} className="w-full mt-1.5 p-2 bg-white border border-slate-200 rounded-lg text-xs" />
                  {formMode === 'edit' && students.find(s => s.id === editId)?.photo_url && <span className="text-xs text-emerald-600 font-medium mt-1 block">✓ Existing Photo found</span>}
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wide">Age Proof Document</label>
                  <input type="file" name="age_proof" accept="image/*,.pdf" onChange={handleFileChange} className="w-full mt-1.5 p-2 bg-white border border-slate-200 rounded-lg text-xs" />
                  {formMode === 'edit' && students.find(s => s.id === editId)?.age_proof_url && <span className="text-xs text-emerald-600 font-medium mt-1 block">✓ Existing Document found</span>}
                </div>
              </div>
            </div>

            <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl shadow-sm hover:bg-blue-700 transition-colors text-sm">
              {formMode === 'add' ? 'Register Student' : 'Save Changes'}
            </button>
          </form>
        </div>
      )}

      {/* --- GLOBAL SEARCH & FILTER BAR --- */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="sm:col-span-2 lg:col-span-4 relative">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            placeholder="Search Reg No, Name, or Father..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all font-medium text-xs text-slate-800 placeholder:text-slate-400"
          />
        </div>

        <div className="lg:col-span-2">
          <select
            value={filterSession}
            onChange={(e) => handleSessionFilterChange(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-xs font-semibold text-slate-700 bg-white truncate"
            title="Filter Academic Session"
          >
            <option value="">All Sessions</option>
            {sessionsList.map(s => (
              <option key={s.session_name} value={s.session_name}>
                Session {s.session_name} {s.is_current ? '(Active)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={filterSchool}
            onChange={(e) => { setFilterSchool(e.target.value); setFilterStream(''); setFilterCourse(''); }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-xs font-semibold text-slate-700 bg-white truncate"
          >
            <option value="">All Schools</option>
            {schools.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={filterStream}
            onChange={(e) => { setFilterStream(e.target.value); setFilterCourse(''); }}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-xs font-semibold text-slate-700 bg-white truncate"
          >
            <option value="">All Streams</option>
            {getFilterStreams().map(st => <option key={st} value={st}>{st}</option>)}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-xs font-semibold text-slate-700 bg-white truncate"
          >
            <option value="">All Courses</option>
            {getFilterCourses().map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* --- BULK ACTION BAR --- */}
      {selectedStudents.size > 0 && (
        <div className="sticky top-3 z-20 bg-blue-600 text-white px-4 py-3 rounded-2xl shadow-lg border border-blue-700 flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <span className="bg-white text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-extrabold">{selectedStudents.size}</span>
            <span>Students Selected</span>
          </div>
          <div className="flex gap-2.5 w-full sm:w-auto">
            <button
              disabled={isBulkUpdating}
              onClick={() => handleBulkExameeUpdate(true)}
              className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <FaClipboardCheck /> Mark as Examee
            </button>
            <button
              disabled={isBulkUpdating}
              onClick={() => handleBulkExameeUpdate(false)}
              className="flex-1 sm:flex-none bg-white/20 hover:bg-white/30 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <FaTimes /> Remove Examee
            </button>
          </div>
        </div>
      )}

      {/* TABS + TABLE CARD */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        {/* TABS SECTION */}
        <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-3 pt-2 bg-slate-50/60">
          <button
            onClick={() => setActiveTab('Active')}
            className={`whitespace-nowrap py-2.5 px-3.5 font-bold text-xs rounded-t-lg transition-colors border-b-2 ${activeTab === 'Active' ? 'text-blue-700 border-blue-600 bg-white' : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/60'}`}
          >
            Active Students <span className="ml-1 text-[11px] opacity-80">({activeStudents.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('Examee')}
            className={`whitespace-nowrap py-2.5 px-3.5 font-bold text-xs rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${activeTab === 'Examee' ? 'text-indigo-700 border-indigo-600 bg-white' : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/60'}`}
          >
            Examee List
            {exameeStudents.length > 0 && (
              <span className={`${activeTab === 'Examee' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'} text-[10px] px-1.5 py-0.5 rounded-full font-extrabold`}>
                {exameeStudents.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('Pending')}
            className={`whitespace-nowrap py-2.5 px-3.5 font-bold text-xs rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${activeTab === 'Pending' ? 'text-orange-600 border-orange-500 bg-white' : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/60'}`}
          >
            Pending Verification
            {pendingStudents.length > 0 && (
              <span className="bg-orange-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
                {pendingStudents.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('Disabled')}
            className={`whitespace-nowrap py-2.5 px-3.5 font-bold text-xs rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${activeTab === 'Disabled' ? 'text-red-600 border-red-600 bg-white' : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/60'}`}
          >
            Suspended IDs
            {disabledStudents.length > 0 && (
              <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-extrabold">
                {disabledStudents.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('Graduated')}
            className={`whitespace-nowrap py-2.5 px-3.5 font-bold text-xs rounded-t-lg transition-colors border-b-2 flex items-center gap-1.5 ${activeTab === 'Graduated' ? 'text-purple-700 border-purple-600 bg-white' : 'text-slate-500 border-transparent hover:text-slate-800 hover:bg-slate-100/60'}`}
          >
            <FaGraduationCap className="text-sm" /> Alumni / Graduated
            {graduatedStudents.length > 0 && (
              <span className={`${activeTab === 'Graduated' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-700'} text-[10px] px-1.5 py-0.5 rounded-full font-extrabold`}>
                {graduatedStudents.length}
              </span>
            )}
          </button>
        </div>

        {/* TABLE SECTION - Zero horizontal scroll on PC (lg:table-fixed) */}
        <div className="w-full overflow-x-auto lg:overflow-x-visible">
          <table className="w-full lg:table-fixed text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                <th className="py-3 px-2 w-10 lg:w-[4%] text-center">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={isAllVisibleSelected}
                    className="w-4 h-4 accent-blue-600 cursor-pointer rounded"
                    title="Select/Deselect All Visible"
                  />
                </th>
                <th className="py-3 px-3 lg:w-[24%]">Student ID & Name</th>
                <th className="py-3 px-3 lg:w-[23%]">Institution</th>
                <th className="py-3 px-3 lg:w-[17%]">Course</th>
                <th className="py-3 px-2 lg:w-[12%] text-center">Status</th>
                <th className="py-3 px-3 lg:w-[20%] text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-slate-400 text-sm font-semibold">
                    Loading records...
                  </td>
                </tr>
              ) : displayStudents.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-12 text-center text-slate-400 text-sm font-medium">
                    No students found matching your filters.
                  </td>
                </tr>
              ) : (
                currentlyVisibleStudents.map((student, index) => {
                  const isLastElement = currentlyVisibleStudents.length === index + 1;

                  return (
                    <tr
                      ref={isLastElement ? lastStudentElementRef : null}
                      key={student.id}
                      className={`transition-colors ${student.enrollment_status === 'Disabled' ? 'bg-red-50/40' : selectedStudents.has(student.id) ? 'bg-blue-50/60' : 'hover:bg-slate-50/80'}`}
                    >
                      <td className="py-3 px-2 text-center align-middle">
                        <input
                          type="checkbox"
                          checked={selectedStudents.has(student.id)}
                          onChange={() => handleSelectStudent(student.id)}
                          className="w-4 h-4 accent-blue-600 cursor-pointer rounded"
                        />
                      </td>

                      <td className="py-3 px-3 align-middle">
                        <div className="font-bold text-slate-900 text-[13px] leading-snug break-words">
                          {student.name}
                        </div>
                        <div className="text-[11px] font-mono font-semibold text-blue-600 mt-0.5 break-all">
                          {student.registration_no}
                        </div>
                      </td>

                      <td className="py-3 px-3 align-middle">
                        <div
                          className="font-semibold text-slate-700 text-xs leading-snug break-words"
                          title={student.school_name || student.school_code}
                        >
                          {student.school_name || student.school_code}
                        </div>
                      </td>

                      <td className="py-3 px-3 align-middle">
                        <span className="inline-block bg-purple-50 text-purple-700 text-[11px] font-bold px-2.5 py-1 rounded-md border border-purple-100 leading-tight break-words">
                          {student.class_grade}
                        </span>
                      </td>

                      <td className="py-3 px-2 text-center align-middle">
                        <div className="flex flex-col items-center gap-1">
                          {student.enrollment_status === 'Pending' && (
                            <span className="bg-orange-100 text-orange-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold animate-pulse whitespace-nowrap">
                              Under Review
                            </span>
                          )}
                          {student.enrollment_status === 'Active' && (
                            <span className="bg-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap">
                              Active
                            </span>
                          )}
                          {student.enrollment_status === 'Disabled' && (
                            <span className="bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-red-200 whitespace-nowrap">
                              Suspended
                            </span>
                          )}
                          {(student.enrollment_status === 'Graduated' || student.promotion_status === 'Graduated' || student.class_grade === 'Graduated') && (
                            <span className="bg-purple-100 text-purple-700 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-purple-200 whitespace-nowrap inline-flex items-center gap-1">
                              <FaGraduationCap /> Graduated
                            </span>
                          )}

                          {student.is_examee ? (
                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider border border-blue-200 inline-flex items-center gap-1 whitespace-nowrap">
                              <FaCheckCircle /> Examee
                            </span>
                          ) : (
                            <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border border-slate-200 whitespace-nowrap">
                              Non-Examee
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right align-middle">
                        <div className="flex flex-wrap justify-end items-center gap-1.5">
                          <button
                            onClick={() => toggleExameeStatus(student)}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all active:scale-95 text-xs ${student.is_examee ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm' : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'}`}
                            title={student.is_examee ? "Remove Examee Mark" : "Mark as Examee"}
                          >
                            <FaClipboardCheck />
                          </button>

                          {student.enrollment_status === 'Pending' && (
                            <button
                              onClick={() => handleApprove(student)}
                              disabled={processingId === student.id}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-2.5 h-7 rounded-lg text-[11px] transition-colors shadow-sm disabled:opacity-50 whitespace-nowrap"
                            >
                              {processingId === student.id ? '...' : 'Verify'}
                            </button>
                          )}

                          {student.enrollment_status === 'Active' && (
                            <button
                              onClick={() => handleDisable(student.id)}
                              title="Suspend Student"
                              className="w-7 h-7 flex items-center justify-center text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg text-xs border border-amber-200 transition-colors"
                            >
                              <FaPause className="text-[10px]" />
                            </button>
                          )}

                          {student.enrollment_status === 'Disabled' && (
                            <button
                              onClick={() => handleEnable(student.id)}
                              title="Re-activate Student"
                              className="w-7 h-7 flex items-center justify-center text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-xs border border-emerald-200 transition-colors"
                            >
                              <FaPlay className="text-[10px]" />
                            </button>
                          )}

                          <button
                            onClick={() => router.push(`/dashboard/students/${student.id}`)}
                            title="View Complete Profile"
                            className="w-7 h-7 flex items-center justify-center text-blue-600 bg-blue-50 hover:bg-blue-100 border border-blue-200/70 rounded-lg text-xs transition-colors"
                          >
                            <FaEye />
                          </button>

                          <button
                            onClick={() => handleEdit(student)}
                            title="Edit Student"
                            className="w-7 h-7 flex items-center justify-center text-orange-600 bg-orange-50 hover:bg-orange-100 border border-orange-200/70 rounded-lg text-xs transition-colors"
                          >
                            <FaEdit />
                          </button>

                          <button
                            onClick={() => handleDelete(student.id)}
                            title="Delete Forever"
                            className="w-7 h-7 flex items-center justify-center text-red-600 bg-red-50/60 hover:bg-red-100 border border-red-200/70 rounded-lg text-xs transition-colors"
                          >
                            <FaTrash className="text-[11px]" />
                          </button>
                        </div>

                        {student.enrollment_status === 'Disabled' && student.disabled_at && (
                          <span className="text-[10px] text-red-500 font-semibold block mt-1.5">
                            Disabled: {new Date(student.disabled_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* SUBTLE FOOTER COUNTER */}
        {!loading && displayStudents.length > 0 && (
          <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-700">{currentlyVisibleStudents.length}</strong> of{' '}
              <strong className="text-slate-700">{displayStudents.length}</strong> students
            </span>
            {currentlyVisibleStudents.length < displayStudents.length && (
              <span className="text-[11px] text-slate-400">Scroll down to load more</span>
            )}
          </div>
        )}
      </div>

      {/* HIDDEN PRINT CONTAINER */}
      <div id="print-data-container" style={{ display: 'none' }}>
        <table>
          <thead>
            <tr>
              <th>Reg. No.</th>
              <th>Student Name</th>
              <th>Institution</th>
              <th>Course / Grade</th>
              <th>Father's Name</th>
              <th>Contact Phone</th>
            </tr>
          </thead>
          <tbody>
            {displayStudents.map(student => (
              <tr key={'print-' + student.id}>
                <td>{student.registration_no || '-'}</td>
                <td><strong>{student.name || '-'}</strong></td>
                <td>{student.school_name || student.school_code || '-'}</td>
                <td>{student.class_grade || '-'}</td>
                <td>{student.father_name || '-'}</td>
                <td>{student.contact_phone || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}