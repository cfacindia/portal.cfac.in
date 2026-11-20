"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolResultsTerminal() {
  const [school, setSchool] = useState(null);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [marksData, setMarksData] = useState({}); 
  const [marksStatusData, setMarksStatusData] = useState({}); 
  
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  
  // New Report Engine State
  const [reportLoading, setReportLoading] = useState(false);

  const getImageUrl = (url) => {
      if (!url) return null;
      if (url.startsWith('http')) return url;
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      return `http://localhost:5000/api${cleanPath}`;
  };

  useEffect(() => {
      const stored = localStorage.getItem('cfac_school_admin');
      if (!stored) {
          window.location.href = '/school-portal/login';
          return;
      }
      const parsedSchool = JSON.parse(stored);
      fetch(`http://localhost:5000/api/schools/code/${parsedSchool.code}`)
        .then(res => res.json())
        .then(data => setSchool(data))
        .catch(() => setSchool(parsedSchool));
        
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedStream, selectedCourse, session]);

  const fetchStreams = async () => {
      try { const res = await fetch('http://localhost:5000/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const fetchRules = async () => {
      try { 
          const res = await fetch('http://localhost:5000/api/grading-rules'); 
          if (res.ok) {
              const rules = await res.json();
              setGradingRules({ grades: rules.filter(r => r.rule_type === 'Grade'), divisions: rules.filter(r => r.rule_type === 'Division') });
          }
      } catch (e) {}
  };

  const loadRoster = async () => {
      if (!school || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true); setHasLoaded(false); 
      try {
          const stuRes = await fetch('http://localhost:5000/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === school.code && 
                  s.stream === selectedStream && 
                  s.class_grade === selectedCourse &&
                  s.enrollment_status === 'Active'
              );
              setStudents(filtered);
          }

          const subRes = await fetch(`http://localhost:5000/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          const marksRes = await fetch(`http://localhost:5000/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              const statusMap = {};
              
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) { marksMap[m.student_id] = {}; statusMap[m.student_id] = {}; }
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
                  statusMap[m.student_id][m.subject_id] = m.status; // Captures 'Pending' or 'Approved'
              });
              setMarksData(marksMap);
              setMarksStatusData(statusMap);
          }
      } catch (err) { console.error("Failed to load roster", err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const handleMarkChange = (studentId, subjectId, value, maxMarks) => {
      let numVal = parseFloat(value);
      if (numVal > parseFloat(maxMarks)) {
          alert(`Marks cannot exceed the maximum of ${maxMarks} for this subject.`);
          return;
      }
      setMarksData(prev => ({ ...prev, [studentId]: { ...prev[studentId], [subjectId]: value } }));
  };

  const saveStudentMarks = async (student) => {
      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      
      const internalSubjects = subjects.filter(sub => sub.subject_name.includes('(Internal)'));
      
      const payload = {
          student_id: student.id, 
          registration_no: student.registration_no, 
          exam_session: session,
          status: 'Pending', // Signals CFAC HQ
          marks_data: internalSubjects.map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] || 0 }))
      };

      try {
          const res = await fetch('http://localhost:5000/api/exam-marks/save', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) {
              setSuccessId(student.id); 
              setMarksStatusData(prev => {
                  const updatedStatuses = { ...prev[student.id] };
                  internalSubjects.forEach(sub => { 
                      if(studentMarks[sub.id] !== undefined && studentMarks[sub.id] !== '') {
                          updatedStatuses[sub.id] = 'Pending'; 
                      }
                  });
                  return { ...prev, [student.id]: updatedStatuses };
              });
              setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to submit marks for verification."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  // =========================================================================
  // RANK REPORT GENERATION ENGINE
  // =========================================================================
  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const generateRankReport = async (mode = 'course') => {
      if (mode === 'course' && (!selectedStream || !selectedCourse)) return alert("Please select a Stream and Course first.");
      
      setReportLoading(true);
      try {
          // Fetch Fresh Master Data
          const [stuRes, subRes, marksRes] = await Promise.all([
              fetch('http://localhost:5000/api/students'),
              fetch('http://localhost:5000/api/exam-subjects'),
              fetch(`http://localhost:5000/api/exam-marks?session=${encodeURIComponent(session)}`)
          ]);

          const allStu = await stuRes.json();
          const allSub = await subRes.json();
          const allMarks = await marksRes.json();

          let myStudents = allStu.filter(s => s.school_code === school.code && s.enrollment_status === 'Active');
          
          if (mode === 'course') {
              myStudents = myStudents.filter(s => s.stream === selectedStream && s.class_grade === selectedCourse);
          }

          if (myStudents.length === 0) {
              alert("No active students found to generate a report.");
              setReportLoading(false);
              return;
          }

          // Group by Course exactly
          const groupedByCourse = {};
          myStudents.forEach(stu => {
              const courseKey = stu.class_grade; 
              if (!groupedByCourse[courseKey]) {
                  groupedByCourse[courseKey] = {
                      courseName: courseKey,
                      stream: stu.stream,
                      subjects: allSub.filter(sub => sub.stream === stu.stream && sub.course === courseKey).sort((a,b)=>a.order_index - b.order_index),
                      students: []
                  };
              }
              groupedByCourse[courseKey].students.push(stu);
          });

          // Calculate Ranks and Grades for each group
          Object.values(groupedByCourse).forEach(group => {
              group.students.forEach(stu => {
                  let totalMax = 0;
                  let totalObtained = 0;
                  let hasFailed = false;
                  let subjectMarks = {};

                  group.subjects.forEach(sub => {
                      const markEntry = allMarks.find(m => m.student_id === stu.id && m.subject_id === sub.id);
                      const obtained = markEntry ? parseFloat(markEntry.marks_obtained) : 0;
                      const max = parseFloat(sub.max_marks);
                      const min = parseFloat(sub.min_marks);

                      totalMax += max;
                      totalObtained += obtained;
                      if (obtained < min) hasFailed = true;

                      subjectMarks[sub.id] = obtained;
                  });

                  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
                  const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');

                  stu.totalMax = totalMax;
                  stu.totalObtained = totalObtained;
                  stu.percentage = percentage;
                  stu.division = division;
                  stu.hasFailed = hasFailed;
                  stu.subjectMarks = subjectMarks;
              });

              // Sort High to Low Percentage
              group.students.sort((a, b) => b.percentage - a.percentage);
              
              // Assign Ranks based on sorted order
              let currentRank = 1;
              group.students.forEach(stu => { stu.rank = currentRank++; });
          });

          // Generate the PDF HTML
          const printWindow = window.open('', '_blank');
          const html = `
              <html>
              <head>
                  <title>Rank Report - ${school.name}</title>
                  <style>
                      body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #1e293b; }
                      .header { text-align: center; border-bottom: 4px solid #059669; padding-bottom: 20px; margin-bottom: 30px; }
                      .school-name { font-size: 28px; font-weight: 900; color: #064e3b; margin: 0; text-transform: uppercase; }
                      .report-title { font-size: 16px; color: #64748b; margin: 10px 0 0 0; letter-spacing: 2px; text-transform: uppercase; }
                      .course-section { margin-bottom: 50px; page-break-inside: avoid; }
                      .course-title { font-size: 18px; color: #0f172a; margin-bottom: 15px; border-left: 5px solid #f59e0b; padding-left: 12px; text-transform: uppercase; background: #f8fafc; padding-top: 8px; padding-bottom: 8px; }
                      table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
                      th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: center; }
                      th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; font-weight: bold; }
                      td.text-left { text-align: left; }
                      .rank-col { font-weight: 900; color: #0f172a; font-size: 13px; background: #f8fafc; }
                      .fail-text { color: #ef4444; font-weight: bold; }
                      .pass-text { color: #10b981; font-weight: bold; }
                  </style>
              </head>
              <body>
                  <div class="header">
                      ${school?.logo_url ? `<img src="${getImageUrl(school.logo_url)}" style="max-height: 80px; margin-bottom: 15px; object-fit: contain;" crossOrigin="anonymous" />` : ''}
                      <h1 class="school-name">${school.name}</h1>
                      <h2 class="report-title">Official Student Rank & Performance Report</h2>
                      <p style="margin-top: 8px; color: #64748b; font-size: 12px; font-weight: bold;">Session: ${session} | Scope: ${mode === 'all' ? 'All Courses (Master Report)' : selectedCourse.replace('Art & Craft - ', '')}</p>
                  </div>

                  ${Object.values(groupedByCourse).map(group => `
                      <div class="course-section">
                          <h3 class="course-title">${group.courseName.replace('Art & Craft - ', '')} <span style="font-size:12px; color:#64748b; margin-left: 10px; font-weight:normal;">(${group.students.length} Students)</span></h3>
                          ${group.students.length === 0 ? '<p style="color:#64748b; font-style:italic;">No active students in this course.</p>' : `
                          <table>
                              <thead>
                                  <tr>
                                      <th>Rank</th>
                                      <th class="text-left">Student Details</th>
                                      ${group.subjects.map(sub => `<th>${sub.subject_name.replace(' (Internal)', '')}<br/><span style="font-size:9px; color:#64748b">Max: ${sub.max_marks}</span></th>`).join('')}
                                      <th style="background:#e2e8f0;">Total Marks<br/><span style="font-size:9px; color:#64748b">Max: ${group.subjects.reduce((sum, s)=>sum+parseFloat(s.max_marks),0)}</span></th>
                                      <th>Percentage</th>
                                      <th>Grade/Div</th>
                                  </tr>
                              </thead>
                              <tbody>
                                  ${group.students.map(stu => `
                                      <tr>
                                          <td class="rank-col">#${stu.rank}</td>
                                          <td class="text-left">
                                              <strong style="font-size:12px;">${stu.name}</strong><br/>
                                              <span style="font-family: monospace; font-size: 10px; color:#64748b;">${stu.registration_no}</span>
                                          </td>
                                          ${group.subjects.map(sub => `<td style="font-weight: 500;">${stu.subjectMarks[sub.id]}</td>`).join('')}
                                          <td style="font-weight: 900; background:#f8fafc;">${stu.totalObtained}</td>
                                          <td style="font-weight: bold;">${stu.percentage.toFixed(2)}%</td>
                                          <td class="${stu.hasFailed ? 'fail-text' : 'pass-text'}">${stu.division}</td>
                                      </tr>
                                  `).join('')}
                              </tbody>
                          </table>
                          `}
                      </div>
                  `).join('')}

                  <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                      <p style="margin:0 0 10px 0;">Generated on: ${new Date().toLocaleString('en-IN')}</p>
                      <img src="/logo 2.png" style="max-height: 40px; object-fit: contain;" crossOrigin="anonymous" />
                      <p style="margin:5px 0 0 0; font-weight: bold; font-size:11px; color:#475569;">Powered by CFAC Smart ERP</p>
                  </div>
              </body>
              </html>
          `;
          printWindow.document.write(html);
          printWindow.document.close();
          setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);

      } catch(err) {
          console.error(err);
          alert("Failed to generate report. Please check your connection.");
      } finally {
          setReportLoading(false);
      }
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  if (!school) return null;

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 animate-fade-in pb-12 font-sans relative">
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-amber-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Internal Marks Entry</h2>
          <p className="text-slate-500 mt-2 font-medium">Enter internal marks or generate official Rank Reports for your students.</p>
        </div>
        
        {/* RANK REPORT BUTTONS */}
        <div className="relative z-10 flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <button onClick={() => generateRankReport('course')} disabled={reportLoading} className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-5 py-3 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 text-sm disabled:opacity-50">
                {reportLoading ? 'Processing...' : '📄 Course Rank Report'}
            </button>
            <button onClick={() => generateRankReport('all')} disabled={reportLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-5 py-3 rounded-xl transition-colors shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-50">
                {reportLoading ? 'Processing...' : '🏆 Master Rank Report (All)'}
            </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative z-20">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Academic Session</label><input type="text" value={session} onChange={e => setSession(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-700" /></div>
              <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Stream</label><select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-700"><option value="">-- Stream --</option>{uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}</select></div>
              <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Course / Grade</label><select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-700 disabled:opacity-50"><option value="">-- Course --</option>{availableCourses.map(crs => <option key={crs} value={crs}>{crs.replace('Art & Craft - ', '')}</option>)}</select></div>
              <div className="flex justify-end">
                  <button onClick={loadRoster} disabled={!selectedStream || !selectedCourse} className="w-full bg-amber-600 hover:bg-amber-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0">Load Roster</button>
              </div>
          </div>
      </div>

      {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400"><div className="w-12 h-12 border-4 border-slate-200 border-t-amber-500 rounded-full animate-spin mb-4"></div><p className="font-bold tracking-widest uppercase text-sm">Building Matrix...</p></div>
      ) : hasLoaded ? (
          subjects.length === 0 ? (
              <div className="bg-amber-50 p-12 rounded-3xl border border-amber-200 text-center shadow-sm"><div className="text-5xl mb-4">⚠️</div><h3 className="text-xl font-black text-amber-800 mb-2">No Subjects Found</h3><p className="text-amber-700 font-medium">CFAC HQ has not mapped subjects to <b>{selectedCourse}</b> yet.</p></div>
          ) : students.length === 0 ? (
              <div className="bg-white p-16 rounded-3xl border border-slate-200 text-center shadow-sm"><div className="text-5xl mb-4 opacity-50">🎓</div><h3 className="text-xl font-bold text-slate-700">No active students found in this course.</h3></div>
          ) : (
              <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
                  <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                      <h3 className="font-black text-slate-800 text-lg">Internal Marks Entry</h3>
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-3 py-1 rounded-lg uppercase tracking-widest">{students.length} Students</span>
                  </div>
                  <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
                          <thead>
                              <tr className="bg-slate-100 border-b border-slate-200">
                                  <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest sticky left-0 bg-slate-100 z-10 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">Student Details</th>
                                  {subjects.map((sub) => (
                                      <th key={sub.id} className="p-4 text-center border-r border-slate-200">
                                          <p className="text-xs font-black text-slate-800 mb-1">{sub.subject_name.replace(' (Internal)', '')}</p>
                                          <div className="flex justify-center gap-3 text-[10px] font-bold uppercase tracking-widest">
                                              <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Max: {sub.max_marks}</span>
                                          </div>
                                      </th>
                                  ))}
                                  <th className="p-4 text-center text-xs font-black text-slate-500 uppercase tracking-widest">Action</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                              {students.map(student => {
                                  const isSaving = savingId === student.id;
                                  const isSuccess = successId === student.id;
                                  
                                  const hasPendingMarks = subjects.some(sub => sub.subject_name.includes('(Internal)') && marksStatusData[student.id]?.[sub.id] === 'Pending');

                                  return (
                                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                                          <td className="p-4 sticky left-0 bg-white group-hover:bg-slate-50 z-10 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                              <div className="flex items-center gap-3">
                                                  <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0">{student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-black">{student.name.charAt(0)}</span>}</div>
                                                  <div><p className="font-black text-slate-900">{student.name}</p><p className="text-[10px] font-bold text-slate-400 font-mono mt-0.5">{student.registration_no}</p></div>
                                              </div>
                                          </td>
                                          {subjects.map(sub => {
                                              const val = marksData[student.id]?.[sub.id] || '';
                                              const status = marksStatusData[student.id]?.[sub.id]; // undefined if no mark exists
                                              
                                              const isPending = status === 'Pending';
                                              const isApproved = status === 'Approved';
                                              
                                              const isEditable = sub.subject_name.includes('(Internal)');
                                              
                                              // THE SMART LOCK: Completely disables the input if CFAC verified it!
                                              const isLockedByCFAC = isEditable && isApproved; 
                                              const isInputDisabled = !isEditable || isLockedByCFAC;

                                              return (
                                                  <td key={sub.id} className="p-4 border-r border-slate-100 align-middle text-center relative">
                                                      {!isEditable && <span className="absolute top-2 right-2 text-xs opacity-50" title="Locked by CFAC HQ">🔒</span>}
                                                      {isEditable && isPending && <span className="absolute -top-2 right-2 text-[9px] bg-amber-500 text-white font-black px-2 py-0.5 rounded shadow-sm">PENDING APPROVAL</span>}
                                                      
                                                      {/* APPROVED & LOCKED BADGE */}
                                                      {isLockedByCFAC && <span className="absolute -top-2 right-2 text-[9px] bg-emerald-500 text-white font-black px-2 py-0.5 rounded shadow-sm flex items-center gap-1"><span>✅</span> VERIFIED (LOCKED)</span>}

                                                      <input 
                                                          type="number" step="0.01" value={val} 
                                                          disabled={isInputDisabled}
                                                          onChange={(e) => handleMarkChange(student.id, sub.id, e.target.value, sub.max_marks)} 
                                                          className={`w-24 text-center p-2 rounded-xl border-2 outline-none font-black text-lg transition-colors 
                                                              ${isLockedByCFAC ? 'bg-slate-100 border-emerald-200 text-emerald-800 cursor-not-allowed' :
                                                                !isEditable ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' : 
                                                                isPending ? 'bg-amber-50 border-amber-400 text-amber-700' : 'bg-white border-slate-300 text-slate-800 focus:border-amber-500'}`} 
                                                          placeholder="-" 
                                                      />
                                                  </td>
                                              );
                                          })}
                                          <td className="p-4 text-center align-middle">
                                              <button onClick={() => saveStudentMarks(student)} disabled={isSaving} className={`px-6 py-2.5 rounded-xl font-black text-sm transition-all shadow-sm ${isSuccess ? 'bg-green-500 text-white' : isSaving ? 'bg-slate-200 text-slate-500' : hasPendingMarks ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-slate-900 hover:bg-black text-white hover:-translate-y-0.5'}`}>
                                                  {isSuccess ? '✅ Sent to CFAC' : isSaving ? 'Saving...' : hasPendingMarks ? 'Update Pending' : 'Submit Marks'}
                                              </button>
                                          </td>
                                      </tr>
                                  );
                              })}
                          </tbody>
                      </table>
                  </div>
              </div>
          )
      ) : (
          <div className="bg-slate-50 border border-slate-200 border-dashed p-16 rounded-3xl text-center shadow-sm"><div className="text-5xl mb-4 opacity-40">📊</div><h3 className="text-xl font-bold text-slate-700">Ready to Enter Marks</h3><p className="text-slate-500 mt-2">Select your filters above to load your students.</p></div>
      )}
    </div>
  );
}