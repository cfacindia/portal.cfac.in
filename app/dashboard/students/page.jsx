"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { FaClipboardCheck, FaTimes, FaCheckCircle, FaFileExcel, FaFilePdf } from 'react-icons/fa';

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
        const studentsUrl = sess ? `http://localhost:5000/api/students?session=${encodeURIComponent(sess)}` : 'http://localhost:5000/api/students';
        const [studentsRes, schoolsRes, streamsRes, sessionsRes] = await Promise.all([
            fetch(studentsUrl),
            fetch('http://localhost:5000/api/schools'),
            fetch('http://localhost:5000/api/streams'),
            fetch('http://localhost:5000/api/academic-sessions')
        ]);
        if(studentsRes.ok) setStudents(await studentsRes.json());
        if(schoolsRes.ok) setSchools(await schoolsRes.json());
        if(streamsRes.ok) setStreamsData(await streamsRes.json());
        if(sessionsRes && sessionsRes.ok) {
            const sessData = await sessionsRes.json();
            if (Array.isArray(sessData)) setSessionsList(sessData);
        }
    } catch(err) {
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
              try { raw = JSON.parse(raw); } catch(e) { break; }
          }
          if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
              let joined = raw.join('');
              try { raw = JSON.parse(joined); } 
              catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
          }
          if (Array.isArray(raw)) {
              allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
          } else if (typeof raw === 'string') {
              allCourses = [raw];
          }
      } catch(e) {}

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
              try { raw = JSON.parse(raw); } catch(e) { break; }
          }
          if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
              let joined = raw.join('');
              try { raw = JSON.parse(joined); } 
              catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
          }
          if (Array.isArray(raw)) {
              allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
          } else if (typeof raw === 'string') {
              allCourses = [raw];
          }
      } catch(e) {}

      const streams = allCourses.map(c => c.includes(" - ") ? c.split(" - ")[0] : "General");
      return [...new Set(streams)];
  };

  const getFilterStreams = () => {
      // If a school is selected, use it; otherwise, use all schools
      const targetSchools = filterSchool ? schools.filter(s => s.code === filterSchool) : schools;
      let allStreams = new Set();
      
      targetSchools.forEach(selectedSchool => {
          if (!selectedSchool || !selectedSchool.courses_offered) return;
          let allCourses = [];
          try {
              let raw = selectedSchool.courses_offered;
              while (typeof raw === 'string') {
                  try { raw = JSON.parse(raw); } catch(e) { break; }
              }
              if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                  let joined = raw.join('');
                  try { raw = JSON.parse(joined); } catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
              }
              if (Array.isArray(raw)) {
                  allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
              } else if (typeof raw === 'string') {
                  allCourses = [raw];
              }
          } catch(e) {}

          allCourses.forEach(c => {
              allStreams.add(c.includes(" - ") ? c.split(" - ")[0] : "General");
          });
      });

      return [...allStreams];
  };

  const getFilterCourses = () => {
      // If a school is selected, use it; otherwise, use all schools
      const targetSchools = filterSchool ? schools.filter(s => s.code === filterSchool) : schools;
      let finalCourses = new Set();
      
      targetSchools.forEach(selectedSchool => {
          if (!selectedSchool || !selectedSchool.courses_offered) return;
          let allCourses = [];
          try {
              let raw = selectedSchool.courses_offered;
              while (typeof raw === 'string') {
                  try { raw = JSON.parse(raw); } catch(e) { break; }
              }
              if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                  let joined = raw.join('');
                  try { raw = JSON.parse(joined); } catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
              }
              if (Array.isArray(raw)) {
                  allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
              } else if (typeof raw === 'string') {
                  allCourses = [raw];
              }
          } catch(e) {}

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
          // 1. Upload files first using the lightweight PHP handler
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

          // 2. Build lightweight JSON payload with the returned URLs
          const payload = { ...formData };
          delete payload.photo; // Remove raw files so they don't break JSON.stringify
          delete payload.age_proof;

          if (uploadedPhotoUrl) payload.photo_url = uploadedPhotoUrl;
          if (uploadedProofUrl) payload.age_proof_url = uploadedProofUrl;
          if (formMode === 'add') payload.enrollment_status = 'Active';

          // 3. Point to the JSON Tunnel endpoints
          const url = formMode === 'add' ? 'http://localhost:5000/api/students/json' : `http://localhost:5000/api/students/${editId}/json`;
          const method = formMode === 'add' ? 'POST' : 'PUT';

          // 4. Submit lightweight text data to the Node API
          const res = await fetch(url, {
              method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          
          if(res.ok) {
              alert(formMode === 'add' ? 'Student Registered Successfully!' : 'Student Updated Successfully!');
              setShowForm(false); 
              fetchData();
          } else {
              const errData = await res.json().catch(() => ({}));
              alert(`Failed to save: ${errData.error || 'Server error, please check connection.'}`);
          }
      } catch(err) { 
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
          try { safeDob = new Date(student.dob).toISOString().split('T')[0]; } catch(e) { safeDob = ''; }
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
      
      // THE FIX: Wait 100ms for the form to render, then scroll smoothly right to it
      setTimeout(() => {
          if (formRef.current) {
              formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
      }, 100);
  };

  const handleDelete = async (id) => {
      if(window.confirm("WARNING: Delete this student permanently? This destroys historical data. Consider Suspending them instead!")) {
          const res = await fetch(`http://localhost:5000/api/students/${id}`, { method: 'DELETE' });
          if(res.ok) fetchData();
      }
  };

  const handleApprove = async (student) => {
      if(!window.confirm(`Approve ${student.name} for enrollment in ${student.class_grade}? This will generate their invoices and trigger the welcome email.`)) return;
      
      setProcessingId(student.id);
      try {
          const res = await fetch(`http://localhost:5000/api/students/${student.id}/approve`, { method: 'PUT' });
          if(res.ok) {
              alert("Student Approved & Fees Generated! Email Sent.");
              fetchData();
          } else { alert("Approval failed on the server."); }
      } catch(err) { alert("Network Error during approval."); 
      } finally { setProcessingId(null); }
  };

  const handleDisable = async (id) => {
      if(window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
          try {
              const res = await fetch(`http://localhost:5000/api/students/${id}/disable`, { method: 'PUT' });
              if(res.ok) { alert("Student ID Suspended Successfully."); fetchData(); } 
              else { alert("Failed to suspend student."); }
          } catch(e) { alert("Network error."); }
      }
  };

  const handleEnable = async (id) => {
      if(window.confirm("Reactivate this student account and restore portal access?")) {
          try {
              const res = await fetch(`http://localhost:5000/api/students/${id}/enable`, { method: 'PUT' });
              if(res.ok) { alert("Student ID Reactivated Successfully."); fetchData(); } 
              else { alert("Failed to reactivate student."); }
          } catch(e) { alert("Network error."); }
      }
  };

  // --- NEW: TOGGLE EXAMEE STATUS ---
  const toggleExameeStatus = async (student) => {
      const newStatus = !student.is_examee;
      try {
          const res = await fetch(`http://localhost:5000/api/students/${student.id}/examee`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ is_examee: newStatus })
          });
          if (res.ok) {
              // Note: Update the base students state to trigger useMemo re-calc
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
          const res = await fetch(`http://localhost:5000/api/students/bulk-examee`, {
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
  const { activeStudents, pendingStudents, disabledStudents, exameeStudents } = useMemo(() => {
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
              setVisibleCount(prev => prev + 50); // Load 50 more rows when reaching bottom
          }
      });
      if (node) observer.current.observe(node);
  }, [loading, visibleCount, displayStudents.length]);

  // Slice the data to only render what's visible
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
        // 1. Get the school name based on the current filter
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
                        /* THIS FIXES THE BREATHING SPACE ON PAGE 2 ONWARDS */
                        @page { 
                            size: auto;
                            margin: 20mm; 
                        }
                        body { font-family: sans-serif; color: #1e293b; }
                        
                        /* HEADER STYLING */
                        .print-header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px; margin-bottom: 20px; }
                        .print-header h2 { margin: 0 0 8px 0; font-size: 22px; }
                        .print-header h3 { margin: 0 0 8px 0; color: #475569; font-size: 16px; font-weight: bold; }
                        .print-header p { margin: 0; font-size: 14px; color: #64748b; }
                        
                        /* TABLE STYLING */
                        table { width: 100%; border-collapse: collapse; font-size: 12px; }
                        th { background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                        td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
                        
                        /* PREVENTS ROWS FROM BREAKING IN HALF AND REPEATS HEADERS */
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
    <div className="space-y-6 animate-fade-in pb-12 font-sans">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100 gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Student Directory</h2>
          <p className="text-gray-500 text-sm mt-1">Manage active enrollments and verify new applications.</p>
        </div>
        
        {/* ADD THIS WRAPPER & REPORT BUTTONS */}
        <div className="flex flex-wrap gap-3 w-full sm:w-auto">
            <button onClick={exportToExcel} className="flex-1 sm:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-4 py-3 rounded-xl font-bold transition-colors border border-emerald-200 shadow-sm flex items-center justify-center gap-2">
                <FaFileExcel className="text-lg" /> Export
            </button>
            <button onClick={printPDF} className="flex-1 sm:flex-none bg-red-50 hover:bg-red-100 text-red-700 px-4 py-3 rounded-xl font-bold transition-colors border border-red-200 shadow-sm flex items-center justify-center gap-2">
                <FaFilePdf className="text-lg" /> Print
            </button>
            <button onClick={() => { 
                setShowForm(!showForm); 
                setFormMode('add'); 
                setFormData(initialFormState); 
                if (!showForm) {
                    setTimeout(() => {
                        if (formRef.current) formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 100);
                }
            }} className="w-full sm:w-auto bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md">
                {showForm ? 'Close Form' : '+ Add New Student'}
            </button>
        </div>
      </div>

      {/* FORM SECTION */}
      {showForm && (
        <div ref={formRef} className="bg-white p-8 rounded-2xl shadow-lg border border-blue-100 relative overflow-hidden animate-fade-in scroll-mt-6">
            <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
            <h3 className="text-xl font-extrabold text-gray-900 mb-6">{formMode === 'add' ? 'Register New Student' : 'Edit Student Profile'}</h3>
            <form onSubmit={handleSubmit} className="space-y-6" encType="multipart/form-data">
                
                {/* School & Course Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-xl border border-gray-200">
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Select School <span className="text-red-500">*</span></label>
                        <select name="school_code" value={formData.school_code} onChange={(e) => setFormData({...formData, school_code: e.target.value, stream: '', class_grade: ''})} className="w-full mt-2 p-3 border rounded-lg font-bold">
                            <option value="">-- Choose --</option>
                            {schools.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Stream</label>
                        <select name="stream" value={formData.stream} onChange={(e) => setFormData({...formData, stream: e.target.value, class_grade: ''})} disabled={!formData.school_code} className="w-full mt-2 p-3 border rounded-lg font-bold">
                            <option value="">-- Choose --</option>
                            {getAvailableStreams().map(st => <option key={st} value={st}>{st}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Course/Class <span className="text-red-500">*</span></label>
                        <select name="class_grade" value={formData.class_grade} onChange={handleTextChange} disabled={!formData.school_code} className="w-full mt-2 p-3 border rounded-lg font-bold">
                            <option value="">-- Choose --</option>
                            {getAvailableCourses().map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Full Name <span className="text-red-500">*</span></label><input type="text" name="name" value={formData.name} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg font-bold" /></div>
                </div>

                {/* Personal & Guardian Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Email Address <span className="text-red-500">*</span></label><input type="email" name="email" value={formData.email} onChange={handleTextChange} placeholder="student@example.com" className="w-full mt-2 p-3 border rounded-lg font-bold" /></div>
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Contact Phone <span className="text-red-500">*</span></label><input type="text" name="contact_phone" value={formData.contact_phone} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg font-bold" /></div>
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Date of Birth</label><input type="date" name="dob" value={formData.dob} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg" /></div>
                    
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Gender</label>
                        <select name="gender" value={formData.gender} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg">
                            <option value="">-- Select --</option><option value="Male">Male</option><option value="Female">Female</option>
                        </select>
                    </div>
                    
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Father's Name</label><input type="text" name="father_name" value={formData.father_name} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg" /></div>
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Father's Occupation</label><input type="text" name="father_occupation" value={formData.father_occupation} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg" /></div>
                    
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Mother's Name</label><input type="text" name="mother_name" value={formData.mother_name} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg" /></div>
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Mother's Occupation</label><input type="text" name="mother_occupation" value={formData.mother_occupation} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg" /></div>
                    
                    <div>
                        <label className="text-xs font-bold text-gray-500 uppercase">Age Proof Type</label>
                        <select name="age_proof_type" value={formData.age_proof_type} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg font-bold">
                            <option value="Birth Certificate">Birth Certificate</option>
                            <option value="Aadhar Card">Aadhar Card</option>
                            <option value="School Certificate">School Certificate</option>
                        </select>
                    </div>

                    <div className="md:col-span-2"><label className="text-xs font-bold text-gray-500 uppercase">Address</label><textarea name="address" value={formData.address} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg" rows="2"></textarea></div>
                    <div><label className="text-xs font-bold text-gray-500 uppercase">Portal Password</label><input type="text" name="password" value={formData.password} onChange={handleTextChange} className="w-full mt-2 p-3 border rounded-lg font-bold text-blue-600" /></div>
                    
                    {/* File Uploads */}
                    <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6 mt-4 p-4 bg-blue-50/50 rounded-xl border border-blue-100">
                        <div>
                            <label className="text-xs font-bold text-gray-700 uppercase">Student Photo</label>
                            <input type="file" name="photo" accept="image/*" onChange={handleFileChange} className="w-full mt-2 p-2 bg-white border rounded-lg text-sm" />
                            {formMode === 'edit' && students.find(s => s.id === editId)?.photo_url && <span className="text-xs text-green-600 mt-1 block">✓ Existing Photo found</span>}
                        </div>
                        <div>
                            <label className="text-xs font-bold text-gray-700 uppercase">Age Proof Document</label>
                            <input type="file" name="age_proof" accept="image/*,.pdf" onChange={handleFileChange} className="w-full mt-2 p-2 bg-white border rounded-lg text-sm" />
                            {formMode === 'edit' && students.find(s => s.id === editId)?.age_proof_url && <span className="text-xs text-green-600 mt-1 block">✓ Existing Document found</span>}
                        </div>
                    </div>

                </div>

                <button type="submit" className="w-full bg-blue-600 text-white font-extrabold py-4 rounded-xl shadow-lg hover:bg-blue-700 transition-colors">
                    {formMode === 'add' ? 'Register Student' : 'Save Changes'}
                </button>
            </form>
        </div>
      )}

      {/* --- GLOBAL SEARCH & FILTER BAR --- */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 mb-6 flex flex-col md:flex-row gap-4 items-center">
          <div className="w-full md:w-1/3 relative">
              <span className="absolute left-3 top-3 text-gray-400">🔍</span>
              <input 
                  type="text" 
                  placeholder="Search Reg No, Name, or Father..." 
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all font-medium text-sm"
              />
          </div>
          <div className="w-full md:w-2/3 flex flex-col sm:flex-row gap-4">
              <select 
                  value={filterSession} 
                  onChange={(e) => handleSessionFilterChange(e.target.value)}
                  className="w-full sm:w-44 p-3 rounded-xl border border-gray-200 outline-none text-sm font-bold text-gray-700 bg-white"
                  title="Filter Academic Session"
              >
                  <option value="">All Sessions</option>
                  {sessionsList.map(s => (
                      <option key={s.session_name} value={s.session_name}>
                          Session {s.session_name} {s.is_current ? '(Active)' : ''}
                      </option>
                  ))}
              </select>
              <select 
                  value={filterSchool} 
                  onChange={(e) => { setFilterSchool(e.target.value); setFilterStream(''); setFilterCourse(''); }}
                  className="w-full p-3 rounded-xl border border-gray-200 outline-none text-sm font-bold text-gray-700"
              >
                  <option value="">All Schools</option>
                  {schools.map(s => <option key={s.code} value={s.code}>{s.name}</option>)}
              </select>
              <select 
                  value={filterStream} 
                  onChange={(e) => { setFilterStream(e.target.value); setFilterCourse(''); }}
                  className="w-full p-3 rounded-xl border border-gray-200 outline-none text-sm font-bold text-gray-700"
              >
                  <option value="">All Streams</option>
                  {getFilterStreams().map(st => <option key={st} value={st}>{st}</option>)}
              </select>
              <select 
                  value={filterCourse} 
                  onChange={(e) => setFilterCourse(e.target.value)}
                  className="w-full p-3 rounded-xl border border-gray-200 outline-none text-sm font-bold text-gray-700"
              >
                  <option value="">All Courses</option>
                  {getFilterCourses().map(c => <option key={c} value={c}>{c}</option>)}
              </select>
          </div>
      </div>

      {/* --- BULK ACTION BAR --- */}
      {selectedStudents.size > 0 && (
          <div className="bg-blue-600 text-white p-4 rounded-2xl shadow-lg border border-blue-700 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in mb-4 relative">
              <div className="flex items-center gap-3 font-bold">
                  <span className="bg-white text-blue-700 px-3 py-1 rounded-full text-sm">{selectedStudents.size}</span>
                  <span>Students Selected</span>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                  <button 
                      disabled={isBulkUpdating}
                      onClick={() => handleBulkExameeUpdate(true)} 
                      className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                      <FaClipboardCheck /> Mark as Examee
                  </button>
                  <button 
                      disabled={isBulkUpdating}
                      onClick={() => handleBulkExameeUpdate(false)} 
                      className="flex-1 sm:flex-none bg-white/20 hover:bg-white/30 text-white font-black text-xs px-4 py-2.5 rounded-xl transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                      <FaTimes /> Remove Examee
                  </button>
              </div>
          </div>
      )}

      {/* TABS SECTION */}
      <div className="flex border-b border-gray-200 mb-6 overflow-x-auto">
          <button onClick={() => setActiveTab('Active')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-extrabold text-sm transition-colors ${activeTab === 'Active' ? 'text-blue-700 border-b-4 border-blue-600' : 'text-gray-400 hover:text-gray-700'}`}>
              Active Students ({activeStudents.length})
          </button>
          
          {/* ADD THE EXAMEE TAB HERE */}
          <button onClick={() => setActiveTab('Examee')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-extrabold text-sm transition-colors flex items-center gap-2 ${activeTab === 'Examee' ? 'text-indigo-600 border-b-4 border-indigo-600' : 'text-gray-400 hover:text-gray-700'}`}>
              Examee List
              {exameeStudents.length > 0 && <span className={`${activeTab === 'Examee' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'} text-[10px] px-2 py-0.5 rounded-full`}>{exameeStudents.length}</span>}
          </button>

          <button onClick={() => setActiveTab('Pending')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-extrabold text-sm transition-colors flex items-center gap-2 ${activeTab === 'Pending' ? 'text-orange-600 border-b-4 border-orange-500' : 'text-gray-400 hover:text-gray-700'}`}>
              Pending Verification 
              {pendingStudents.length > 0 && <span className="bg-orange-500 text-white text-[10px] px-2 py-0.5 rounded-full">{pendingStudents.length}</span>}
          </button>
          <button onClick={() => setActiveTab('Disabled')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-extrabold text-sm transition-colors flex items-center gap-2 ${activeTab === 'Disabled' ? 'text-red-600 border-b-4 border-red-600' : 'text-gray-400 hover:text-gray-700'}`}>
              Suspended IDs
              {disabledStudents.length > 0 && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full">{disabledStudents.length}</span>}
          </button>

          <button onClick={() => setActiveTab('Graduated')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-extrabold text-sm transition-colors flex items-center gap-2 ${activeTab === 'Graduated' ? 'text-purple-600 border-b-4 border-purple-600' : 'text-gray-400 hover:text-gray-700'}`}>
              🎓 Alumni / Graduated
              {graduatedStudents.length > 0 && <span className={`${activeTab === 'Graduated' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-700'} text-[10px] px-2 py-0.5 rounded-full`}>{graduatedStudents.length}</span>}
          </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 text-[10px] uppercase tracking-widest">
                <th className="p-4 w-12 text-center">
                    <input 
                        type="checkbox" 
                        onChange={handleSelectAll} 
                        checked={isAllVisibleSelected} 
                        className="w-4 h-4 accent-blue-600 cursor-pointer"
                        title="Select/Deselect All Visible"
                    />
                </th>
                <th className="p-4">Student ID & Name</th>
                <th className="p-4">Institution</th>
                <th className="p-4">Course</th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right min-w-[200px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan="6" className="p-8 text-center text-gray-400 font-bold">Loading records...</td></tr>
              ) : displayStudents.length === 0 ? (
                <tr><td colSpan="6" className="p-12 text-center text-gray-400 font-medium">No students found matching your filters.</td></tr>
              ) : (
                currentlyVisibleStudents.map((student, index) => {
                  const isLastElement = currentlyVisibleStudents.length === index + 1;

                  return (
                      <tr 
                          ref={isLastElement ? lastStudentElementRef : null} 
                          key={student.id} 
                          className={`transition-colors ${student.enrollment_status === 'Disabled' ? 'bg-red-50/30' : selectedStudents.has(student.id) ? 'bg-blue-50/50' : 'hover:bg-blue-50/30'}`}
                      >
                        <td className="p-4 text-center border-r border-gray-100">
                            <input 
                                type="checkbox" 
                                checked={selectedStudents.has(student.id)} 
                                onChange={() => handleSelectStudent(student.id)} 
                                className="w-4 h-4 accent-blue-600 cursor-pointer"
                            />
                        </td>
                        <td className="p-4">
                          <div className="font-extrabold text-gray-900">{student.name}</div>
                          <div className="text-xs font-mono text-blue-600 mt-0.5">{student.registration_no}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-gray-800 text-sm">{student.school_name || student.school_code}</div>
                        </td>
                        <td className="p-4">
                          <span className="bg-purple-50 text-purple-700 text-xs font-bold px-2 py-1 rounded border border-purple-100">{student.class_grade}</span>
                        </td>
                        <td className="p-4 text-center">
                            <div className="flex flex-col items-center gap-1.5">
                                {student.enrollment_status === 'Pending' && <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold animate-pulse">Under Review</span>}
                                {student.enrollment_status === 'Active' && <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">Active</span>}
                                {student.enrollment_status === 'Disabled' && <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold border border-red-200">Suspended</span>}
                                {(student.enrollment_status === 'Graduated' || student.promotion_status === 'Graduated' || student.class_grade === 'Graduated') && <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-xs font-black border border-purple-200 shadow-sm">🎓 Graduated</span>}
                                
                                {student.is_examee ? (
                                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border border-blue-200 shadow-sm flex items-center justify-center gap-1">
                                        <FaCheckCircle className="inline" /> Examee
                                    </span>
                                ) : (
                                    <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border border-slate-200 shadow-sm flex items-center justify-center gap-1">
                                        Non-Examee
                                    </span>
                                )}
                            </div>
                        </td>
                        <td className="p-4 text-right">
                            <div className="flex justify-end items-center gap-2">
                                {/* NEW TOGGLE BUTTON */}
                                <button onClick={() => toggleExameeStatus(student)} className={`p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm ${student.is_examee ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title={student.is_examee ? "Remove Examee Mark" : "Mark as Examee"}>
                                    <FaClipboardCheck />
                                </button>

                                {student.enrollment_status === 'Pending' && (
                                    <button onClick={() => handleApprove(student)} disabled={processingId === student.id} className="bg-green-500 hover:bg-green-600 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors shadow-sm disabled:opacity-50">
                                        {processingId === student.id ? '...' : 'Verify & Enroll'}
                                    </button>
                                )}
                                
                                {student.enrollment_status === 'Active' && (
                                    <button onClick={() => handleDisable(student.id)} title="Suspend Student" className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg text-sm border border-amber-200">
                                        ⏸️
                                    </button>
                                )}
                                {student.enrollment_status === 'Disabled' && (
                                    <button onClick={() => handleEnable(student.id)} title="Re-activate Student" className="p-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-sm border border-emerald-200 shadow-sm">
                                        ▶️
                                    </button>
                                )}

                                <button onClick={() => router.push(`/dashboard/students/${student.id}`)} title="View Complete Profile" className="p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg">👁️</button>
                                <button onClick={() => handleEdit(student)} className="p-2 text-orange-600 bg-orange-50 hover:bg-orange-100 rounded-lg">✏️</button>
                                <button onClick={() => handleDelete(student.id)} title="Delete Forever" className="p-2 text-red-600 bg-white hover:bg-red-50 border border-gray-200 rounded-lg">🗑️</button>
                            </div>
                            
                            {student.enrollment_status === 'Disabled' && student.disabled_at && (
                               <span className="text-[10px] text-red-500 font-bold block mt-2 tracking-wide">
                                   Disabled on: {new Date(student.disabled_at).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})}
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
      </div>
	  
	  {/* ⬇️ ADD THE HIDDEN PRINT CONTAINER EXACTLY HERE ⬇️ */}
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
                      <tr key={'print-'+student.id}>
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
      {/* ⬆️ END OF HIDDEN PRINT CONTAINER ⬆️ */}
	  
    </div>
  );
}