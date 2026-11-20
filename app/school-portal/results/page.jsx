"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolResultsTerminal() {
  const [school, setSchool] = useState(null);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState('2026'); 
  const [isLocked, setIsLocked] = useState(false);
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  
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
        
      const savedSession = localStorage.getItem('cfac_selected_session') || '2026';
      setSession(savedSession);

      const checkLock = async (sess) => {
          try {
              const res = await fetch(`http://localhost:5000/api/school-sessions/${parsedSchool.code}`);
              if (res.ok) {
                  const data = await res.json();
                  const match = (data.sessions || []).find(s => s.session_name === sess);
                  setIsLocked(match ? (match.is_locked === true || match.is_locked === 1 || match.status === 'Archived') : false);
              }
          } catch(e) {}
      };
      checkLock(savedSession);

      const handleSessionChange = (e) => {
          if (e.detail && e.detail.session) {
              setSession(e.detail.session);
              if (typeof e.detail.isLocked !== 'undefined') {
                  setIsLocked(e.detail.isLocked || e.detail.isArchived || false);
              } else {
                  checkLock(e.detail.session);
              }
          }
      };
      window.addEventListener('cfac_session_changed', handleSessionChange);

      fetchStreams();
      fetchRules();

      return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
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
          const stuRes = await fetch(`http://localhost:5000/api/students/roster?school_code=${encodeURIComponent(school.code)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}&session=${encodeURIComponent(session)}`);
          if (stuRes.ok) {
              const roster = await stuRes.json();
              setStudents(roster || []);
          } else {
              setStudents([]);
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
      if (isLocked) {
          alert(`Session ${session} is locked by school administration. Marks submissions are disabled.`);
          return;
      }
      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      const currentStatuses = marksStatusData[student.id] || {};
      
      // ONLY send Internal subjects that have marks AND are not already locked by CFAC
      const validMarksData = subjects
          .filter(sub => 
              sub.subject_name.includes('(Internal)') && 
              studentMarks[sub.id] !== undefined && 
              studentMarks[sub.id] !== '' &&
              currentStatuses[sub.id] !== 'Approved'
          )
          .map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] }));

      if (validMarksData.length === 0) {
          alert("No new or editable marks to submit.");
          setSavingId(null);
          return;
      }
      
      const payload = {
          student_id: student.id, 
          registration_no: student.registration_no, 
          exam_session: session,
          status: 'Pending',
          marks_data: validMarksData
      };

      try {
          const res = await fetch('http://localhost:5000/api/exam-marks/save', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) {
              setSuccessId(student.id); 
              setMarksStatusData(prev => {
                  const updatedStatuses = { ...prev[student.id] };
                  validMarksData.forEach(m => { updatedStatuses[m.subject_id] = 'Pending'; });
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
          // Fetch Fresh Master Data with exact school and session
          const stuUrl = mode === 'course'
              ? `http://localhost:5000/api/students/roster?school_code=${encodeURIComponent(school.code)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}&session=${encodeURIComponent(session)}`
              : `http://localhost:5000/api/students/roster?school_code=${encodeURIComponent(school.code)}&session=${encodeURIComponent(session)}`;

          const [stuRes, subRes, marksRes] = await Promise.all([
              fetch(stuUrl),
              fetch('http://localhost:5000/api/exam-subjects'),
              fetch(`http://localhost:5000/api/exam-marks?session=${encodeURIComponent(session)}`)
          ]);

          const myStudents = stuRes.ok ? await stuRes.json() : [];
          const allSub = subRes.ok ? await subRes.json() : [];
          const allMarks = marksRes.ok ? await marksRes.json() : [];

          if (!myStudents || myStudents.length === 0) {
              alert(`No active examinee students found for Session ${session}.`);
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

  // Extract only the streams assigned to this specific school
  let uniqueStreams = [];
  if (school && school.streams_offered) {
      try {
          uniqueStreams = typeof school.streams_offered === 'string' 
              ? JSON.parse(school.streams_offered) 
              : school.streams_offered;
      } catch(e) {}
  } 
  
  if (uniqueStreams.length === 0) {
      uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  }

  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  if (!school) return null;

  return (
    <div className="max-w-[1600px] mx-auto space-y-3 animate-fade-in pb-0 font-sans relative -mt-2">
      <div className="bg-white p-4 md:px-6 md:py-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 relative overflow-hidden">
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

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 relative z-20">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
              <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Academic Session</label>
                  <select 
                      value={session} 
                      onChange={e => setSession(e.target.value)} 
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-700"
                  >
                      {availableSessions.map(year => (
                          <option key={year} value={year}>{year} {year === currentYear.toString() ? "(Current)" : ""}</option>
                      ))}
                  </select>
              </div>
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
              <div className="bg-amber-50 py-8 px-6 rounded-2xl border border-amber-200 text-center shadow-sm"><div className="text-5xl mb-4">⚠️</div><h3 className="text-xl font-black text-amber-800 mb-2">No Subjects Found</h3><p className="text-amber-700 font-medium">CFAC HQ has not mapped subjects to <b>{selectedCourse}</b> yet.</p></div>
          ) : students.length === 0 ? (
              <div className="bg-white py-12 px-8 rounded-2xl border border-slate-200 text-center shadow-sm max-w-xl mx-auto">
                  <div className="text-5xl mb-4 opacity-50">🎓</div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2">No Students in Roster for Session {session}</h3>
                  <p className="text-slate-500 text-sm leading-relaxed">
                      {session && session !== '2026' ? (
                          <>Students will appear here once previous session final examination results are declared and students are officially promoted to <b>{selectedCourse}</b> for Session {session}.</>
                      ) : (
                          <>No active examinee students found in <b>{selectedCourse}</b> for Session {session}.</>
                      )}
                  </p>
              </div>
          ) : (
              <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
                  <div className="p-5 border-b border-slate-200 bg-slate-50 flex items-center gap-3">
                      <h3 className="font-black text-slate-800 text-lg">Internal Marks Entry</h3>
                      <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-3 py-1 rounded-lg uppercase tracking-widest">{students.length} Students</span>
                  </div>
                  <div className="overflow-x-auto custom-scrollbar">
                      <table className="w-full text-left border-collapse min-w-full">
                          <thead>
                              <tr className="bg-slate-50 border-b border-slate-200">
                                  <th className="p-3 text-xs font-bold text-slate-600 uppercase tracking-wider sticky left-0 bg-slate-50 z-10 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] min-w-[220px]">Student Details</th>
                                  {subjects.map((sub) => (
                                      <th key={sub.id} className="p-2 text-center border-r border-slate-200 min-w-[90px] max-w-[120px] align-bottom">
                                          <p className="text-xs font-bold text-slate-800 leading-tight mb-1 whitespace-normal break-words">{sub.subject_name.replace(/\s?\(Internal\)/gi, '')}</p>
                                          <p className="text-[10px] font-semibold text-slate-400">Max: {parseFloat(sub.max_marks)}</p>
                                      </th>
                                  ))}
                                  <th className="p-3 text-center text-xs font-bold text-slate-600 uppercase tracking-wider min-w-[120px]">Action</th>
                              </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                              {students.map(student => {
                                  const isSaving = savingId === student.id;
                                  const isSuccess = successId === student.id;
                                  
                                  const hasPendingMarks = subjects.some(sub => sub.subject_name.includes('(Internal)') && marksStatusData[student.id]?.[sub.id] === 'Pending');

                                  return (
                                      <tr key={student.id} className={`transition-colors ${hasPendingMarks ? 'bg-amber-50/80' : 'hover:bg-slate-50/50'}`}>
                                          <td className="p-3 sticky left-0 z-10 border-r border-slate-200 bg-white group-hover:bg-slate-50">
                                              <div className="flex items-center gap-3">
                                                  <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden shrink-0">{student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-black">{student.name.charAt(0)}</span>}</div>
                                                  <div className="min-w-[130px] pr-2">
                                                      <p className="font-bold text-sm text-slate-900 leading-tight truncate max-w-[160px]" title={student.name}>{student.name}</p>
                                                      <p className="text-[10px] font-semibold text-slate-500 font-mono mt-0.5">{student.registration_no}</p>
                                                  </div>
                                              </div>
                                          </td>
                                          {subjects.map(sub => {
                                              const val = marksData[student.id]?.[sub.id] || '';
                                              const status = marksStatusData[student.id]?.[sub.id]; 
                                              
                                              const isPending = status === 'Pending';
                                              const isApproved = status === 'Approved';
                                              
                                              const isEditable = sub.subject_name.includes('(Internal)');
                                              const isLockedByCFAC = isApproved; 
                                              const isInputDisabled = !isEditable || isLockedByCFAC;

                                              return (
                                                  <td key={sub.id} className={`p-2 border-r border-slate-100 align-middle text-center ${isPending ? 'bg-amber-50/30' : ''}`}>
                                                      <input 
                                                          type="number" step="0.01" value={val} 
                                                          disabled={isInputDisabled}
                                                          onChange={(e) => handleMarkChange(student.id, sub.id, e.target.value, sub.max_marks)} 
                                                          className={`w-16 h-9 text-center rounded-lg border outline-none font-bold text-sm transition-all mx-auto block
                                                              ${isLockedByCFAC ? 'bg-emerald-50 border-emerald-200 text-emerald-800 cursor-not-allowed' :
                                                                !isEditable ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed opacity-60' : 
                                                                isPending ? 'bg-amber-100 border-amber-400 text-amber-900 focus:border-amber-600' : 'bg-white border-slate-300 text-slate-800 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20'}`} 
                                                          placeholder="--" 
                                                      />
                                                      
                                                      {/* VERIFIED BADGE (Green) */}
                                                      {isLockedByCFAC && <p className="text-[8px] text-emerald-600 font-bold uppercase mt-1">Verified</p>}
                                                      
                                                      {/* CFAC EXTERNAL LOCK BADGE (Gray) */}
                                                      {!isEditable && !isLockedByCFAC && <p className="text-[8px] text-slate-400 font-bold uppercase mt-1" title="Marks will be updated directly by CFAC HQ">🔒 CFAC Only</p>}
                                                  </td>
                                              );
                                          })}
                                          <td className="p-3 text-center align-middle">
                                              <button onClick={() => saveStudentMarks(student)} disabled={isSaving} className={`w-full py-1.5 rounded-lg font-bold text-xs transition-all shadow-sm max-w-[90px] mx-auto block
                                                  ${isSuccess ? 'bg-emerald-500 text-white' : 
                                                    isSaving ? 'bg-slate-200 text-slate-500' : 
                                                    hasPendingMarks ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-slate-800 hover:bg-slate-900 text-white hover:-translate-y-0.5'}`}>
                                                  {isSuccess ? '✅ Submitted' : isSaving ? 'Wait...' : hasPendingMarks ? 'Update' : 'Submit'}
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
          <div className="bg-slate-50 border border-slate-200 border-dashed py-8 px-6 rounded-2xl text-center shadow-sm"><div className="text-5xl mb-4 opacity-40">📊</div><h3 className="text-xl font-bold text-slate-700">Ready to Enter Marks</h3><p className="text-slate-500 mt-2">Select your filters above to load your students.</p></div>
      )}
    </div>
  );
}