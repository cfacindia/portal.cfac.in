"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function ResultsAndGrading() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC (UPDATED) ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  
  // Now dynamically includes NEXT year (currentYear + 1) down to 4 years ago!
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  const isCurrentSession = parseInt(session) >= currentYear;
  // ------------------------------------------

  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  const [marksData, setMarksData] = useState({}); 
  const [marksStatusData, setMarksStatusData] = useState({}); 

  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  const [mounted, setMounted] = useState(false);

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A pan-India registered National level society),\nRegistered under the societies registration act XXI of 1860 (Govt. of India).Registration No-S/RS/DW(SW)/1618/2019.\nReg. Office- RZI-9/211, West Sagarpur, New Delhi-110046. Registered under the- e-ANUDAAN, Ministry of Social\nJustice & Empowerment, CSR,Ministry of Corporate Affairs and NITI Aayog- Govt. of India.\n\"Syllabus for child art & craft\"- recognized by The Global Open University, approved by the academic team of SOAD, K.R Mangalam University & registered under the\nGovt. of India (Copyright Act). Website-www.cfac.in. Email-contact@cfac.in.",
      courseStage: "", 
      examCenter: "", 
      issueDate: new Date().toISOString().split('T')[0],
      isRegeneration: false
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => { try { const res = await fetch('http://localhost:5000/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {} };
  const fetchStreams = async () => { try { const res = await fetch('http://localhost:5000/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {} };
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
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true); setHasLoaded(false); 
      setSelectedStudentIds([]); // Clear selection when fetching a new roster
      try {
          // FAST FETCH: Asks the DB for the exact examinees needed for the selected session
          const stuRes = await fetch(`http://localhost:5000/api/students/roster?school_code=${encodeURIComponent(selectedSchool)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}&session=${encodeURIComponent(session)}`);
          if (stuRes.ok) {
              setStudents(await stuRes.json());
          }

          // Fetch Subjects
          const subRes = await fetch(`http://localhost:5000/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          // Fetch Marks Status Data (Untouched - works exactly as before)
          const marksRes = await fetch(`http://localhost:5000/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              const statusMap = {};
              
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) { marksMap[m.student_id] = {}; statusMap[m.student_id] = {}; }
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
                  statusMap[m.student_id][m.subject_id] = m.status || 'Approved';
              });
              setMarksData(marksMap);
              setMarksStatusData(statusMap);
          }
      } catch (err) { 
          console.error("Failed to load roster", err); 
      } finally { 
          setLoading(false); setHasLoaded(true); 
      }
  };

  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const calculateStudentResult = (studentId) => {
      let total_max = 0; let total_obtained = 0; let hasFailed = false;
      const subResults = [];

      subjects.forEach(sub => {
          const max = parseFloat(sub.max_marks);
          const min = parseFloat(sub.min_marks);
          const obtained = parseFloat(marksData[studentId]?.[sub.id] || 0);
          
          total_max += max; total_obtained += obtained;
          if (obtained < min) hasFailed = true;

          const subPercent = max > 0 ? (obtained / max) * 100 : 0;
          const grade = getRuleName(subPercent, gradingRules.grades, '');
          subResults.push({ ...sub, obtained, grade, id: sub.id });
      });

      const percentage = total_max > 0 ? ((total_obtained / total_max) * 100).toFixed(2) : 0;
      const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');
      
      return { total_max, total_obtained, percentage, division, hasFailed, subResults };
  };

  // --- SMART EXEMPTION LOGIC (UPDATED FOR PROMOTIONS) ---
  const isStudentLocked = (studentId) => {
      const student = students.find(s => s.id === studentId);
      
      // 1. CHECK PROMOTION STATUS
      // If the student's current profile class is STILL the same as the course we are viewing,
      // it means they have NOT been promoted yet. We leave them UNLOCKED so you can fix their marks!
      if (student && student.class_grade === selectedCourse) {
          return false; 
      }

      // 2. CHECK PENDING APPROVALS
      // If they were promoted but a school admin uploaded an edit, unlock it for verification.
      const isPending = subjects.some(sub => marksStatusData[studentId]?.[sub.id] === 'Pending');
      if (isPending) return false; 

      // 3. VAULT LOCK
      // If they have been promoted and have no pending issues, lock their historical record.
      return true; 
  };

  const handleMarkChange = (studentId, subjectId, value, maxMarks) => {
      if (isStudentLocked(studentId)) return; 

      let numVal = parseFloat(value);
      if (numVal > parseFloat(maxMarks)) {
          alert(`Marks cannot exceed the maximum of ${maxMarks} for this subject.`);
          return;
      }
      setMarksData(prev => ({ ...prev, [studentId]: { ...prev[studentId], [subjectId]: value } }));
  };

  const saveStudentMarks = async (student) => {
      if (isStudentLocked(student.id)) return;

      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      
      // ONLY send subjects that have actual marks entered (ignores empty boxes)
      const validMarksData = subjects
          .filter(sub => studentMarks[sub.id] !== undefined && studentMarks[sub.id] !== '')
          .map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] }));

      if (validMarksData.length === 0) {
          alert("Please enter at least one mark before saving.");
          setSavingId(null);
          return;
      }

      const payload = {
          student_id: student.id, registration_no: student.registration_no, exam_session: session, status: 'Approved',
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
                  validMarksData.forEach(m => { updatedStatuses[m.subject_id] = 'Approved'; });
                  return { ...prev, [student.id]: updatedStatuses };
              });
              setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to save marks."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped!");

      // --- NEW: STRICT MARKS VALIDATION ---
      const eligibleStudents = [];
      const skippedStudents = [];

      studentList.forEach(student => {
          // Check if THIS student has any subject with 0 or missing marks
          const hasZeroOrMissing = subjects.some(sub => {
              const mark = marksData[student.id]?.[sub.id];
              // Catches undefined, empty strings (""), or explicitly "0"
              return !mark || parseFloat(mark) === 0; 
          });

          if (hasZeroOrMissing) {
              skippedStudents.push(`• ${student.name} (${student.registration_no})`);
          } else {
              eligibleStudents.push(student);
          }
      });

      // Scenario 1: Single Print failed, or Bulk Print had ZERO eligible students
      if (eligibleStudents.length === 0) {
          return alert(`Print Blocked: No eligible students found.\nAll selected students have missing or 0 marks.\n\nSkipped:\n${skippedStudents.join('\n')}`);
      }

      // Scenario 2: Bulk Print had a mix. Warn the admin about who was skipped, but continue!
      if (skippedStudents.length > 0) {
          alert(`Notice: ${skippedStudents.length} student(s) were skipped because they have missing or 0 marks.\n\nSkipped Students:\n${skippedStudents.join('\n')}`);
      }

      // Proceed ONLY with the fully eligible students
      setPrintTarget(eligibleStudents);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      const securityHash = Math.random().toString(36).substring(2, 6).toUpperCase();
      const studentsWithSerials = printTarget.map(st => {
          const baseNumber = 100100 + parseInt(st.id); 
          const serialNum = printSettings.isRegeneration ? `${session}/${baseNumber}-${securityHash}` : `${session}/${baseNumber}`;
          return { ...st, serial_number: serialNum };
      });
      setStudentsToPrint(studentsWithSerials);
      setTimeout(() => { window.print(); setTimeout(() => setStudentsToPrint([]), 500); }, 1500); 
  };

  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // Extract only the streams assigned to the selected school
  let uniqueStreams = [];
  if (activeSchoolData && activeSchoolData.streams_offered) {
      try {
          uniqueStreams = typeof activeSchoolData.streams_offered === 'string' 
              ? JSON.parse(activeSchoolData.streams_offered) 
              : activeSchoolData.streams_offered;
      } catch(e) {}
  } 
  
  if (uniqueStreams.length === 0) {
      uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  }

  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  // --- SELECTION HANDLERS ---
  const handleSelectAll = (e) => {
      if (e.target.checked) {
          setSelectedStudentIds(students.map(s => s.id));
      } else {
          setSelectedStudentIds([]);
      }
  };

  const handleSelectStudent = (id) => {
      if (selectedStudentIds.includes(id)) {
          setSelectedStudentIds(selectedStudentIds.filter(sId => sId !== id));
      } else {
          setSelectedStudentIds([...selectedStudentIds, id]);
      }
  };

  // =========================================================================
  // THE PERFECTED MARKHSEET TEMPLATE (Govt. Board Standard - Smart Scaling)
  // =========================================================================
  const pdfMarkhseets = (
      <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student, idx) => {
              const res = calculateStudentResult(student.id);
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              
              const watermarkCSS = `url("data:image/svg+xml,%3Csvg width='130' height='35' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='10' y='25' font-family='Arial' font-size='15' font-weight='bold' fill='%23000000' fill-opacity='0.15'%3E CFAC CFAC %3C/text%3E%3C/svg%3E")`;
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              const displayExamCenter = printSettings.examCenter.trim() !== "" ? printSettings.examCenter : `${activeSchoolData?.city || ''}, ${activeSchoolData?.state || ''}`;

              const subCount = res.subResults.length;
              const isFew = subCount <= 4;
              const isMedium = subCount > 4 && subCount <= 6;
              
              const tablePadding = isFew ? 'py-1.5' : isMedium ? 'py-1' : 'py-0.5';
              const tableTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const tableHeaderSize = isFew ? 'text-[15px]' : isMedium ? 'text-[14px]' : 'text-[12px]';
              const detailTextSize = isFew ? 'text-[14px]' : isMedium ? 'text-[13px]' : 'text-[12px]';
              const detailSpace = isFew ? 'gap-2.5' : isMedium ? 'gap-1.5' : 'gap-1';
              const photoSize = isFew ? 'w-[32mm] h-[40mm]' : isMedium ? 'w-[28mm] h-[35mm]' : 'w-[26mm] h-[33mm]';
              const titleSize = isFew ? 'text-[21px]' : isMedium ? 'text-[18px]' : 'text-[16px]';
              const sessionSize = isFew ? 'text-[17px]' : isMedium ? 'text-[15px]' : 'text-[14px]';
              const sectionGap = isFew ? 'mt-4' : isMedium ? 'mt-2' : 'mt-1';
              const boxPadding = isFew ? 'py-4 px-7' : isMedium ? 'py-2 px-7' : 'py-1.5 px-7';

              return (
                  <div key={student.id} className="w-[210mm] h-[297mm] relative page-break bg-white flex items-center justify-center overflow-hidden" style={printStyle}>
                      <div className="w-[200mm] h-[287mm] relative overflow-hidden text-black bg-[#FCE7A1] border-[12px] border-[#E88F23] box-border flex flex-col justify-between" style={printStyle}>
                          <div className="absolute top-3 right-4 font-mono text-[12px] font-bold text-gray-800 z-30 tracking-wider">
                              Sl No. {student.serial_number}
                          </div>

                          <div className="px-6 pt-2 pb-1 text-center flex flex-col items-center shrink-0">
                              <svg viewBox="-50 -20 1500 160" className="w-[115%] h-[100px] overflow-visible -ml-[7.5%]">
                                  <path id={`curve_${idx}`} d="M 50 120 Q 750 -10 1450 120" fill="transparent" />
                                  <text width="1600" textAnchor="middle">
                                      <textPath href={`#curve_${idx}`} startOffset="50%" className="font-black text-[45px]" style={{ fontFamily: 'Times New Roman, serif' }}>
                                          CONTEMPORARY FOUNDATION FOR ART &amp; CRAFT (C.F.A.C)
                                      </textPath>
                                  </text>
                              </svg>
                              <img src="/logo m.png" className="w-[85px] h-[85px] mx-auto -mt-8 object-contain relative z-10" />
                              <div className="text-[12px] leading-[1.3] text-center px-4 mt-0 text-gray-900 font-serif">
                                  {printSettings.headerText.split('\n').map((line, i, arr) => (
                                      <p key={i} className={i >= arr.length - 2 ? "font-bold" : "font-medium"}>{line}</p>
                                  ))}
                              </div>
                          </div>

                          <div className={`flex-1 bg-white mx-5 mb-2 relative border-[1.5px] border-gray-400 shadow-sm flex flex-col px-7 ${boxPadding} overflow-hidden z-10`} style={printStyle}>
                              <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: watermarkCSS, ...printStyle }}></div>
                              <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.25] pointer-events-none">
                                  <img src="/logo m.png" className="w-[400px] h-[400px] object-contain" />
                              </div>

                              <div className="relative z-10 flex flex-col h-full pt-1">
                                  <div className="text-center">
                                 <h2 className={`${titleSize} font-black underline tracking-wide uppercase font-serif`}>
                                 MARKSHEET OF THE ANNUAL {selectedStream ? `${selectedStream.toUpperCase()} ` : ''}EXAMINATION.
                                 </h2>
                                 <p className={`mt-1.5 ${sessionSize} font-black uppercase tracking-wide`}>
                                 {printSettings.courseStage ? `${printSettings.courseStage} - ` : ''}{selectedCourse}. SESSION {session}
                                 </p>
                                 </div>

                                  <div className={`${sectionGap} mx-auto w-max text-center`}>
                                      <p className="text-[12px] font-black mb-1 tracking-widest uppercase">Registration Number</p>
                                      <div className="border-[1.5px] border-black px-10 py-1.5 bg-white/80 text-[16px] font-black tracking-widest shadow-sm" style={printStyle}>
                                          {student.registration_no}
                                      </div>
                                  </div>

                                  <div className={`${sectionGap} flex justify-between items-start`}>
                                      <div className={`${detailTextSize} font-bold flex-1 uppercase bg-white/70 p-2 z-20 flex flex-col ${detailSpace}`} style={printStyle}>
                                          <div className="grid grid-cols-[230px_1fr] items-start"><span className="opacity-90">MR/MS :</span> <span className="font-black text-[115%]">{student.name}</span></div>
                                          <div className="grid grid-cols-[230px_1fr] items-start"><span className="opacity-90">FATHER'S / HUSBAND'S NAME :</span> <span className="font-black">{student.father_name || '-'}</span></div>
                                          <div className="grid grid-cols-[230px_1fr] items-start"><span className="opacity-90">MOTHER'S NAME :</span> <span className="font-black">{student.mother_name || '-'}</span></div>
                                          <div className="grid grid-cols-[230px_1fr] items-start"><span className="opacity-90">DATE OF BIRTH :</span> <span className="font-black">{student.dob ? new Date(student.dob).toLocaleDateString('en-IN', {day:'2-digit', month:'2-digit', year:'numeric'}).replace(/\//g, '-') : '-'}</span></div>
                                          <div className="grid grid-cols-[230px_1fr] items-start"><span className="opacity-90">INSTITUTE NAME :</span> <span className="font-black">{activeSchoolData?.name || ''}.</span></div>
                                          <div className="grid grid-cols-[230px_1fr] items-start"><span className="opacity-90">EXAM CENTER :</span> <span className="font-black">{displayExamCenter}.</span></div>
                                      </div>
                                      
                                      <div className={`${photoSize} border-[2px] border-black bg-white flex items-center justify-center overflow-hidden shrink-0 ml-4 p-0.5 z-20 shadow-md`} style={printStyle}>
                                          {student.photo_url ? (
                                              <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" />
                                          ) : (
                                              <span className="text-[10px] text-gray-400 font-bold">PHOTO</span>
                                          )}
                                      </div>
                                  </div>

                                  <div className={`${sectionGap} w-full flex-1 flex flex-col mb-1`}>
                                      <table className={`w-full h-full border-collapse border-[1.5px] border-black bg-transparent ${tableTextSize} font-bold z-20 relative`} style={printStyle}>
                                          <thead>
                                              <tr className={`border-[1.5px] border-black text-left bg-gray-100/60 ${tableHeaderSize}`}>
                                                  <th className={`border-[1.5px] border-black px-4 ${tablePadding} w-[45%]`}>Subjects</th>
                                                  <th className={`border-[1.5px] border-black px-3 ${tablePadding} w-[15%] text-center`}>Max. Marks</th>
                                                  <th className={`border-[1.5px] border-black px-3 ${tablePadding} w-[15%] text-center`}>Min. Marks</th>
                                                  <th className={`border-[1.5px] border-black px-3 ${tablePadding} w-[15%] text-center`}>Marks Obtained</th>
                                                  <th className={`border-[1.5px] border-black px-3 ${tablePadding} w-[10%] text-center`}>Grade</th>
                                              </tr>
                                          </thead>
                                          <tbody>
                                              {res.subResults.map(sub => (
                                                  <tr key={sub.id} className="border-[1.5px] border-black bg-transparent">
                                                      <td className={`border-[1.5px] border-black px-4 ${tablePadding}`}>
                                                      {sub.subject_name.replace(/\s?\(Internal\)/gi, '')}
                                                      </td>
                                                      <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center`}>{parseFloat(sub.max_marks).toFixed(2)}</td>
                                                      <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center`}>{parseFloat(sub.min_marks).toFixed(2)}</td>
                                                      <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center font-black`}>{parseFloat(sub.obtained).toFixed(2)}</td>
                                                      <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center font-black text-[115%]`}>{sub.grade}</td>
                                                  </tr>
                                              ))}
                                              
                                              <tr className="border-[1.5px] border-black font-black bg-gray-50/50" style={printStyle}>
                                                  <td className={`border-[1.5px] border-black px-4 ${tablePadding} text-right text-[90%] uppercase tracking-wider`}>Grand Total</td>
                                                  <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center`}>{res.total_max.toFixed(2)}</td>
                                                  <td className={`border-[1.5px] border-black px-3 ${tablePadding} bg-transparent`} style={printStyle}></td>
                                                  <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center`}>{res.total_obtained.toFixed(2)}</td>
                                                  <td className={`border-[1.5px] border-black px-3 ${tablePadding} bg-transparent`} style={printStyle}></td>
                                              </tr>

                                              <tr className="border-[1.5px] border-black font-black bg-gray-50/50" style={printStyle}>
                                                  <td className={`border-[1.5px] border-black px-4 ${tablePadding} text-right text-[90%] uppercase tracking-wider`}>Percentage</td>
                                                  <td className={`border-[1.5px] border-black px-3 ${tablePadding} text-center`} colSpan={4}>{res.percentage}%</td>
                                              </tr>
                                          </tbody>
                                      </table>
                                  </div>
                              </div>
                          </div>

                          <div className="px-8 pb-5 pt-1 flex justify-between items-end shrink-0">
                              <div className="flex gap-5 items-end">
                                  <div className="flex flex-col items-center">
                                      <div className="w-[20mm] h-[20mm] bg-white border-[1.5px] border-black p-0.5 shrink-0 shadow-sm relative flex items-center justify-center" style={printStyle}>
                                          <img src={qrUrl} alt="Verify QR" className="w-full h-full object-contain" crossOrigin="anonymous" />
                                          <div className="absolute inset-0 m-auto w-[5.5mm] h-[5.5mm] bg-white p-[1.5px] flex items-center justify-center rounded-sm">
                                               <img src="/logo m.png" className="w-full h-full object-contain" />
                                          </div>
                                      </div>
                                      <span className="text-[9px] font-black mt-1 uppercase tracking-widest text-black">Scan to Verify</span>
                                  </div>
                                  
                                  <div className="text-[14px] font-bold space-y-2 mb-1.5">
                                      <p className="flex w-[220px]"><span className="w-24 uppercase">Result</span><span className="font-black text-[15.5px]">{res.hasFailed ? 'Fail' : 'Pass'}</span></p>
                                      <p className="flex w-[220px]"><span className="w-24 uppercase">Division</span><span className="font-black text-[15.5px]">{res.division}</span></p>
                                      <p className="flex w-[220px]"><span className="w-24 uppercase">Date</span><span className="font-black">{new Date(printSettings.issueDate).toLocaleDateString('en-IN', {day:'2-digit', month:'2-digit', year:'numeric'}).replace(/\//g, '-')}</span></p>
                                  </div>
                              </div>
                              
                              <div className="text-center pb-2">
                                  <div className="w-[180px] h-[45px] border-b-[1.5px] border-black mb-1.5 flex items-end justify-center relative">
                                      <img src="/signature.png" className="h-12 object-contain absolute bottom-0 mix-blend-multiply" onError={(e) => e.target.style.display='none'} />
                                  </div>
                                  <p className="text-[14px] font-bold font-serif italic">Controller of Examinations</p>
                              </div>
                          </div>
                      </div>
                  </div>
              );
          })}
      </div>
  );

  return (
    <div className="max-w-[1600px] mx-auto space-y-3 animate-fade-in pb-0 font-sans relative -mt-2">
      
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
            @page { size: A4 portrait; margin: 0 !important; }
            body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body > * { display: none !important; }
            body > #print-portal { display: flex !important; flex-direction: column; width: 100%; align-items: center; background: white; }
            .page-break { page-break-after: always; }
            ::-webkit-scrollbar { display: none; }
        }
      `}} />

      {/* PRINT CONFIGURATION MODAL */}
      {showPrintModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 print-hide">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fade-in">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <div><h3 className="text-xl font-black text-slate-800">Print Configuration Panel</h3><p className="text-xs font-bold text-slate-500 mt-1">Configure Marksheet details for {printTarget.length} student(s) before generating PDF.</p></div>
                      <button onClick={() => setShowPrintModal(false)} className="w-8 h-8 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full flex items-center justify-center font-bold transition-colors">✕</button>
                  </div>
                  
                  <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                      <div><label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Organization Header Text (Editable)</label><textarea rows="6" value={printSettings.headerText} onChange={e => setPrintSettings({...printSettings, headerText: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-xs font-medium leading-relaxed resize-none"></textarea></div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div><label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Course Stage (Optional)</label><input type="text" placeholder="e.g. Prarambha, Part-I" value={printSettings.courseStage} onChange={e => setPrintSettings({...printSettings, courseStage: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-800" /></div>
                          <div><label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Issue Date (Backdating)</label><input type="date" value={printSettings.issueDate} onChange={e => setPrintSettings({...printSettings, issueDate: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-800" /></div>
                          <div className="md:col-span-2"><label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Manual Exam Center Override</label><input type="text" placeholder="Leave blank to use Institute's Default City/State" value={printSettings.examCenter} onChange={e => setPrintSettings({...printSettings, examCenter: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-800" /></div>
                      </div>

                      <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-center gap-4">
                          <input type="checkbox" id="regen" checked={printSettings.isRegeneration} onChange={e => setPrintSettings({...printSettings, isRegeneration: e.target.checked})} className="w-6 h-6 accent-amber-600 cursor-pointer" />
                          <label htmlFor="regen" className="cursor-pointer"><h4 className="text-sm font-black text-amber-900">This is a Re-generation / Re-print</h4><p className="text-xs text-amber-700 mt-0.5">Checking this adds a secure, unique hash to the Serial Number to track duplicates.</p></label>
                      </div>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                      <button onClick={() => setShowPrintModal(false)} className="px-6 py-3 font-bold text-slate-500 hover:text-slate-800 transition-colors">Cancel</button>
                      <button onClick={executePrint} className="bg-amber-500 hover:bg-amber-600 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 flex items-center gap-2">🖨️ Confirm & Print {printTarget.length} Marksheet(s)</button>
                  </div>
              </div>
          </div>
      )}

      {/* --- STANDARD ADMIN UI --- */}
      <div className="print-hide space-y-3 mt-0">
          <div className="bg-white p-4 md:px-6 md:py-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Results Verification Terminal</h2>
              <p className="text-slate-500 mt-2 font-medium">Verify pending uploads from Schools and generate official CFAC Marksheets.</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 relative z-20">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  
                  {/* --- NEW SESSION DROPDOWN --- */}
                  <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Academic Session</label>
                      <select 
                          value={session} 
                          onChange={e => setSession(e.target.value)} 
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700"
                      >
                          {availableSessions.map(year => {
                              let label = "(Archived)";
                              if (year === currentYear.toString()) label = "(Current)";
                              if (year === (currentYear + 1).toString()) label = "(Next Session)";
                              return <option key={year} value={year}>{year} {label}</option>
                          })}
                      </select>
                  </div>

                  <div className="lg:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Target School</label><select value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700"><option value="">-- Select School --</option>{schools.map(sch => <option key={sch.id} value={sch.code}>{sch.name} ({sch.code})</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Stream</label><select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700"><option value="">-- Stream --</option>{uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Course / Grade</label><select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700 disabled:opacity-50"><option value="">-- Course --</option>{availableCourses.map(crs => <option key={crs} value={crs}>{crs.replace('Art & Craft - ', '')}</option>)}</select></div>
              </div>
              
              {!isCurrentSession && (
                  <div className="mt-4 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold p-3 rounded-xl flex items-center justify-center gap-2">
                      🔓 Note: Viewing an archived session. Historical marks are locked 🔒. Unpromoted students remain unlocked so you can update their marks.
                  </div>
              )}

              <div className="mt-4 flex justify-end">
                  <button onClick={loadRoster} disabled={!selectedSchool || !selectedStream || !selectedCourse} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0">Load Examination Roster</button>
              </div>
          </div>

          {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400"><div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-500 rounded-full animate-spin mb-4"></div><p className="font-bold tracking-widest uppercase text-sm">Building Matrix...</p></div>
          ) : hasLoaded ? (
              subjects.length === 0 ? (
                  <div className="bg-amber-50 py-8 px-6 rounded-2xl border border-amber-200 text-center shadow-sm"><div className="text-5xl mb-4">⚠️</div><h3 className="text-xl font-black text-amber-800 mb-2">Subject Mapping Required!</h3><p className="text-amber-700 font-medium">You have not mapped any subjects to <b>{selectedCourse}</b> yet.</p><a href="/dashboard/exam-master" className="inline-block mt-6 bg-amber-600 hover:bg-amber-700 text-white font-black px-6 py-3 rounded-xl shadow-md">Go to Exam Subject Master ➔</a></div>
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
                      <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                              <h3 className="font-black text-slate-800 text-lg">Marks Entry & Verification</h3>
                              <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-widest">{students.length} Students</span>
                          </div>
                          
                          <div className="flex items-center gap-3">
                              <span className="text-sm font-bold text-slate-500">{selectedStudentIds.length} Selected</span>
                              <button 
                                  onClick={() => openPrintConfig(students.filter(s => selectedStudentIds.includes(s.id)))} 
                                  disabled={selectedStudentIds.length === 0}
                                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black px-6 py-2 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:hover:translate-y-0 flex items-center gap-2"
                              >
                                  🖨️ Print Selected
                              </button>
                          </div>
                      </div>
                      <div className="overflow-x-auto custom-scrollbar">
                          <table className="w-full text-left border-collapse min-w-full">
                              <thead>
                                  <tr className="bg-slate-50 border-b border-slate-200">
                                      <th className="p-3 text-xs font-bold text-slate-600 uppercase tracking-wider sticky left-0 bg-slate-50 z-10 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)] min-w-[220px]">
                                          <div className="flex items-center gap-3">
                                              <input 
                                                  type="checkbox" 
                                                  checked={students.length > 0 && selectedStudentIds.length === students.length}
                                                  onChange={handleSelectAll}
                                                  className="w-4 h-4 cursor-pointer accent-indigo-600 rounded"
                                              />
                                              <span>Student Details</span>
                                          </div>
                                      </th>
                                      {subjects.map((sub) => (
                                          <th key={sub.id} className="p-2 text-center border-r border-slate-200 min-w-[90px] max-w-[120px] align-bottom">
                                              <p className="text-xs font-bold text-slate-800 leading-tight mb-1 whitespace-normal break-words">{sub.subject_name.replace(/\s?\(Internal\)/gi, '')}</p>
                                              <p className="text-[10px] font-semibold text-slate-400">Max: {parseFloat(sub.max_marks)}</p>
                                          </th>
                                      ))}
                                      <th className="p-3 text-center text-xs font-bold text-slate-600 uppercase tracking-wider min-w-[90px]">Status</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                  {students.map(student => {
                                      const isSaving = savingId === student.id;
                                      const isSuccess = successId === student.id;
                                      
                                      const hasPendingMarks = subjects.some(sub => marksStatusData[student.id]?.[sub.id] === 'Pending');
                                      const isLocked = isStudentLocked(student.id); 

                                      return (
                                          <tr key={student.id} className={`transition-colors ${hasPendingMarks ? 'bg-amber-50/30' : 'hover:bg-slate-50/50'}`}>
                                              <td className={`p-3 sticky left-0 z-10 border-r border-slate-200 transition-colors ${hasPendingMarks ? 'bg-amber-50/80' : 'bg-white group-hover:bg-slate-50'}`}>
                                                  <div className="flex items-center gap-3">
                                                      <input 
                                                          type="checkbox" 
                                                          checked={selectedStudentIds.includes(student.id)}
                                                          onChange={() => handleSelectStudent(student.id)}
                                                          className="w-4 h-4 cursor-pointer accent-indigo-600 rounded shrink-0"
                                                      />
                                                      <div className="w-9 h-9 rounded-full bg-slate-200 overflow-hidden shrink-0">{student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-black">{student.name.charAt(0)}</span>}</div>
                                                      <div className="min-w-[130px] pr-2">
                                                          <p className="font-bold text-sm text-slate-900 leading-tight truncate max-w-[160px]" title={student.name}>{student.name}</p>
                                                          <p className="text-[10px] font-semibold text-slate-500 font-mono mt-0.5">{student.registration_no}</p>
                                                      </div>
                                                  </div>
                                              </td>
                                              {subjects.map(sub => {
                                                  const val = marksData[student.id]?.[sub.id] || '';
                                                  const status = marksStatusData[student.id]?.[sub.id] || 'Approved';
                                                  const isFailing = val !== '' && parseFloat(val) < parseFloat(sub.min_marks);
                                                  const isPending = status === 'Pending';

                                                  return (
                                                      <td key={sub.id} className={`p-2 border-r border-slate-100 align-middle text-center ${isPending ? 'bg-amber-50/30' : ''}`}>
                                                          <input 
                                                              type="number" step="0.01" value={val} 
                                                              onChange={(e) => handleMarkChange(student.id, sub.id, e.target.value, sub.max_marks)} 
                                                              disabled={isLocked}
                                                              className={`w-16 h-9 text-center rounded-lg border outline-none font-bold text-sm transition-all mx-auto block
                                                                  ${isLocked ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed' :
                                                                    isFailing ? 'bg-red-50 border-red-300 text-red-700 focus:border-red-500' : 
                                                                    isPending ? 'bg-amber-100 border-amber-400 text-amber-900 focus:border-amber-600' : 'bg-white border-slate-300 text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20'}`} 
                                                              placeholder="--" 
                                                          />
                                                      </td>
                                                  );
                                              })}
                                              <td className="p-3 text-center align-middle">
                                                  <div className="flex flex-col items-center justify-center gap-1.5 w-full max-w-[90px] mx-auto">
                                                      <button 
                                                          onClick={() => saveStudentMarks(student)} 
                                                          disabled={isSaving || isLocked} 
                                                          className={`w-full py-1.5 rounded-lg font-bold text-xs transition-all shadow-sm flex items-center justify-center
                                                              ${isLocked ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed' : 
                                                                isSuccess ? 'bg-emerald-500 text-white' : 
                                                                isSaving ? 'bg-slate-200 text-slate-500' : 
                                                                hasPendingMarks ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-slate-800 hover:bg-slate-900 text-white hover:-translate-y-0.5'}`}
                                                      >
                                                          {isLocked ? '🔒 Locked' : isSuccess ? '✅ Done' : isSaving ? 'Wait...' : hasPendingMarks ? 'Verify' : 'Save'}
                                                      </button>
                                                      <button onClick={() => openPrintConfig([student])} className="w-full py-1.5 rounded-lg font-bold text-xs transition-all shadow-sm bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center gap-1.5">🖨️ Print</button>
                                                  </div>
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
              <div className="bg-slate-50 border border-slate-200 border-dashed py-8 px-6 rounded-2xl text-center shadow-sm"><div className="text-5xl mb-4 opacity-40">📊</div><h3 className="text-xl font-bold text-slate-700">Ready to Enter Marks</h3><p className="text-slate-500 mt-2">Select your filters above and click "Load Examination Roster" to begin.</p></div>
          )}
      </div>

      {mounted && studentsToPrint.length > 0 && typeof document !== 'undefined' && createPortal(pdfMarkhseets, document.body)}

    </div>
  );
}