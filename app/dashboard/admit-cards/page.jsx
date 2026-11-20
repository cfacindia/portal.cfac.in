"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function AdmitCardGenerator() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  
  // Filter States
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  // --- SMART ACADEMIC CALENDAR LOGIC ---
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  // Dynamically includes NEXT year down to 4 years ago
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  // ------------------------------------------
  
  // Data States
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  
  // UI & Print States
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);

  // Print Configuration States
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [printProgress, setPrintProgress] = useState(0);
  
  const [printSettings, setPrintSettings] = useState({
      headerText: "(A pan-India registered National level society), Registered under the Societies Registration Act XXI of 1860 (Govt. of India). Registration No-S/RS/DW(SW)/1618/2019.\nReg. Office-RZI-9/211, West Sagarpur, New Delhi-110046. Registered Under E-Anudaan (Ministry of Social Justice & Empowerment), CSR (Ministry of Corporate Affairs), Niti Aayog (Govt. of India).\n\"Syllabus for child art & craft\" - Recognized by The Global Open University & Approved by the academic team of SOAD, K.R Mangalam University. Registered under the Copyright Act (Govt. of India). www.cfac.in",
      courseStage: "", 
      examCenter: "" 
  });
  
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => {
      setHasLoaded(false);
  }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('http://localhost:5000/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('http://localhost:5000/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true);
      setHasLoaded(false); 
	  setSelectedStudentIds([]); // Clear selection when fetching a new roster
      try {
          // FAST FETCH: Asks the DB for the exact examinees needed for the selected session
          const stuRes = await fetch(`http://localhost:5000/api/students/roster?school_code=${encodeURIComponent(selectedSchool)}&stream=${encodeURIComponent(selectedStream)}&class_grade=${encodeURIComponent(selectedCourse)}&session=${encodeURIComponent(session)}`);
          
          if (stuRes.ok) {
              setStudents(await stuRes.json());
          }

          // Fetch Subjects (No marks needed for admit cards!)
          const subRes = await fetch(`http://localhost:5000/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

      } catch (err) { 
          console.error("Failed to load roster", err); 
      } finally { 
          setLoading(false); 
          setHasLoaded(true); 
      }
  };

  const openPrintConfig = (studentList) => {
      if(subjects.length === 0) return alert("No subjects mapped to this course yet!");
      setPrintTarget(studentList);
      setShowPrintModal(true); 
  };

  const executePrint = async () => {
      setShowPrintModal(false);
      setIsPreparingPrint(true);
      setPrintProgress(0);

      const total = printTarget.length;
      // Chunk size 12 means 6 A4 pages per tick. Keeps UI perfectly smooth.
      const chunkSize = 12; 
      let renderedSoFar = [];

      // Progressive Rendering Loop
      for (let i = 0; i < total; i += chunkSize) {
          const chunk = printTarget.slice(i, i + chunkSize);
          renderedSoFar = [...renderedSoFar, ...chunk];
          setStudentsToPrint(renderedSoFar);
          
          setPrintProgress(Math.min(100, Math.round((renderedSoFar.length / total) * 100)));
          
          // Yield thread: Lets browser paint the DOM and fetch images without freezing!
          await new Promise(resolve => setTimeout(resolve, 80)); 
      }

      // Wait slightly longer for the very last batch of photos to download
      setTimeout(() => {
          window.print();
          setTimeout(() => {
              setStudentsToPrint([]);
              setIsPreparingPrint(false);
              setPrintProgress(0);
          }, 1000); 
      }, 2000); 
  };
  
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
  
  // Fallback to all streams ONLY if no school is selected yet
  if (uniqueStreams.length === 0) {
      uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  }

  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  // =========================================================================
  // THE ADMIT CARD TEMPLATE (A4 PORTRAIT - HIGH SPEED PRINT PREVIEW OPTIMIZED)
  // =========================================================================
  const pdfAdmitCards = (() => {
      const chunkedStudents = [];
      for (let i = 0; i < studentsToPrint.length; i += 2) {
          chunkedStudents.push(studentsToPrint.slice(i, i + 2));
      }

      return (
          <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
              {chunkedStudents.map((pageStudents, pageIdx) => (
                  <div key={`page-${pageIdx}`} className="w-[210mm] h-[297mm] bg-white flex flex-col items-center justify-start page-break box-border">
                      {pageStudents.map((student, idx) => {
                          
                          const watermarkCSS = `url("data:image/svg+xml,%3Csvg width='110' height='24' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='5' y='18' font-family='Arial' font-size='12.5' font-weight='900' fill='%23000000' fill-opacity='0.20'%3E CFAC CFAC %3C/text%3E%3C/svg%3E")`;
                          const displayExamCenter = printSettings.examCenter.trim() !== "" ? printSettings.examCenter : `${activeSchoolData?.city || ''}, ${activeSchoolData?.state || ''}`;

                          const subCount = subjects.length;
                          const isFew = subCount <= 3;
                          const isMedium = subCount > 3 && subCount <= 5;
                          const isDense = subCount >= 7; 
                          
                          const tablePadding = isFew ? 'py-1.5' : isMedium ? 'py-1' : isDense ? 'py-[2px]' : 'py-0.5';
                          const tableTextSize = isFew ? 'text-[12px]' : isMedium ? 'text-[11px]' : isDense ? 'text-[9.5px]' : 'text-[10px]';
                          const tableHeaderSize = isFew ? 'text-[11px]' : isMedium ? 'text-[10px]' : isDense ? 'text-[9px]' : 'text-[9.5px]';
                          const detailTextSize = isFew ? 'text-[10.5px]' : isMedium ? 'text-[10px]' : isDense ? 'text-[9px]' : 'text-[9.5px]';
                          const detailSpace = isFew ? 'space-y-1.5' : isDense ? 'space-y-[1px]' : 'space-y-[3px]';

                          return (
                              <div key={student.id} className="w-[210mm] h-[148.5mm] relative bg-white flex items-center justify-center overflow-hidden shrink-0">
                                  
                                  {/* OUTER YELLOW/ORANGE FRAME (Removed shadow-sm & printStyle) */}
                                  <div className="w-[200mm] h-[138.5mm] relative overflow-hidden text-black bg-[#FCE7A1] border-[8px] border-[#E88F23] box-border flex flex-col justify-between">
                                      
                                      <div className="px-5 pt-2 pb-1 flex items-center shrink-0 z-20 gap-3">
                                          <img src="/logo m.png" className="w-[52px] h-[52px] object-contain shrink-0" />
                                          <div className="flex-1 flex flex-col items-center text-center">
                                              <h1 className="font-black text-[21px] tracking-tight leading-none w-full whitespace-nowrap" style={{ fontFamily: 'Times New Roman, serif' }}>
                                                  CONTEMPORARY FOUNDATION FOR ART &amp; CRAFT (C.F.A.C)
                                              </h1>
                                              <div className="text-[8px] leading-[1.2] mt-1 text-gray-900 font-serif w-full font-bold uppercase">
                                                  {printSettings.headerText.split('\n').map((line, i) => {
                                                      if (line.includes('www.cfac.in')) {
                                                          const parts = line.split('www.cfac.in');
                                                          return (
                                                              <p key={i}>
                                                                  {parts[0]}
                                                                  <svg className="w-[8.5px] h-[8.5px] inline-block mb-[1.5px] opacity-80 mr-[2px]" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
                                                                  www.cfac.in{parts[1]}
                                                              </p>
                                                          );
                                                      }
                                                      return <p key={i}>{line}</p>;
                                                  })}
                                              </div>
                                          </div>
                                      </div>

                                      <div className={`flex-1 min-h-0 mx-4 mb-1 bg-white border-[1px] border-gray-400 flex flex-col px-4 py-1.5 relative overflow-hidden z-10`}>
                                          <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: watermarkCSS }}></div>
                                          <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.40] pointer-events-none">
                                              <img src="/logo m.png" className="w-[180px] h-[180px] object-contain" />
                                          </div>
                                          <div className="relative z-10 flex flex-col h-full">
                                              <div className="text-center mb-1">
                                                  <h2 className="text-[12px] font-black underline tracking-widest uppercase">
                                                      ADMIT CARD {selectedStream ? `(${selectedStream}) ` : ''}- {printSettings.courseStage ? `${printSettings.courseStage} ` : ''}{selectedCourse} ({session})
                                                  </h2>
                                              </div>

                                              <div className="flex justify-between items-start mb-1">
                                                  <div className={`${detailTextSize} font-bold flex-1 uppercase bg-white/70 p-1 z-20 flex flex-col ${detailSpace}`}>
                                                      <div className="flex items-start w-full">
                                                          <div className="flex w-[290px] pr-2"><span className="w-[125px] shrink-0 opacity-90 whitespace-nowrap">REGISTRATION NO :</span> <span className="font-black text-[110%]">{student.registration_no}</span></div>
                                                          <div className="flex flex-1"><span className="w-[50px] shrink-0 opacity-90 whitespace-nowrap">D.O.B :</span> <span className="font-black">{student.dob ? new Date(student.dob).toLocaleDateString('en-IN', {day:'2-digit', month:'2-digit', year:'numeric'}).replace(/\//g, '-') : '-'}</span></div>
                                                      </div>
                                                      <div className="grid grid-cols-[125px_1fr]"><span className="opacity-90 whitespace-nowrap">NAME :</span> <span className="font-black text-[110%]">{student.name}</span></div>
                                                      <div className="flex items-start w-full">
                                                          <div className="flex w-[290px] pr-2"><span className="w-[125px] shrink-0 opacity-90 whitespace-nowrap">FATHER'S NAME :</span> <span className="font-black truncate">{student.father_name || '-'}</span></div>
                                                          <div className="flex flex-1"><span className="w-[107px] shrink-0 opacity-90 whitespace-nowrap">MOTHER'S NAME :</span> <span className="font-black truncate">{student.mother_name || '-'}</span></div>
                                                      </div>
                                                      <div className="grid grid-cols-[125px_1fr]"><span className="opacity-90 whitespace-nowrap">SCHOOL NAME :</span> <span className="font-black leading-tight truncate">{activeSchoolData?.name || ''}.</span></div>
                                                      <div className="grid grid-cols-[125px_1fr]"><span className="opacity-90 whitespace-nowrap">EXAM CENTER :</span> <span className="font-black leading-tight truncate">{displayExamCenter}.</span></div>
                                                  </div>
                                                  <div className="w-[20mm] h-[26mm] border-[1.5px] border-black bg-white flex items-center justify-center overflow-hidden shrink-0 ml-2 p-0.5 z-20">
                                                      {student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="text-[7px] text-gray-400 font-bold">PHOTO</span>}
                                                  </div>
                                              </div>

                                              <div className="w-full flex-1 flex flex-col min-h-0 overflow-hidden pb-0.5 mt-0.5">
                                                  <table className={`w-full h-full border-collapse border-[1.5px] border-black bg-transparent ${tableTextSize} font-bold z-20 relative`}>
                                                      <thead>
                                                          <tr className={`border-[1.5px] border-black text-center bg-gray-100/60 ${tableHeaderSize}`}>
                                                              <th className={`border-[1.5px] border-black px-2 py-1 w-[40%] text-left`}>PAPER & SUBJECTS</th>
                                                              <th className={`border-[1.5px] border-black px-1 py-1 w-[20%]`}>EXAM DATE</th>
                                                              <th className={`border-[1.5px] border-black px-1 py-1 w-[20%]`}>EXAM TIME</th>
                                                              <th className={`border-[1.5px] border-black px-1 py-1 w-[20%] leading-tight`}>EXAM INCHARGE<br/>SIGNATURE</th>
                                                          </tr>
                                                      </thead>
                                                      <tbody>
                                                          {subjects.map(sub => (
                                                              <tr key={sub.id} className="border-[1.5px] border-black bg-transparent">
                                                                  <td className={`border-[1.5px] border-black px-2 ${tablePadding} text-left`}>{sub.subject_name}</td>
                                                                  <td className={`border-[1.5px] border-black px-1 ${tablePadding}`}></td>
                                                                  <td className={`border-[1.5px] border-black px-1 ${tablePadding}`}></td>
                                                                  <td className={`border-[1.5px] border-black px-1 ${tablePadding}`}></td>
                                                              </tr>
                                                          ))}
                                                      </tbody>
                                                  </table>
                                              </div>
                                          </div>
                                      </div>

                                      <div className="px-10 pb-3 pt-1 flex justify-between items-end shrink-0 z-20">
                                          <div className="text-center pb-0.5">
                                              <div className="w-[160px] border-b-[1.5px] border-black mb-1.5"></div>
                                              <p className="text-[11px] font-bold">In-charge of Institution</p>
                                          </div>
                                          <div className="text-center pb-0.5">
                                              <div className="w-[160px] h-[35px] border-b-[1.5px] border-black mb-1.5 relative flex items-end justify-center">
                                                  {/* Signature without mix-blend-multiply */}
                                                  <img src="/signature.png" className="h-7 object-contain absolute bottom-0" onError={(e) => e.target.style.display='none'} />
                                              </div>
                                              <p className="text-[11px] font-bold font-serif italic">Controller of Examinations</p>
                                          </div>
                                      </div>
                                  </div>
                              </div>
                          );
                      })}
                  </div>
              ))}
          </div>
      );
  })();

  return (
    <div className="max-w-[1600px] mx-auto space-y-3 animate-fade-in pb-0 font-sans relative -mt-2">
      
      {/* MAGIC A4 PORTRAIT CSS (Upgraded for High-Speed Rendering) */}
      <style dangerouslySetInnerHTML={{__html: `
        @media screen {
            #print-portal {
                position: fixed !important;
                top: 0; left: 0;
                width: 1px; height: 1px;
                overflow: hidden;
                opacity: 0.01;
                pointer-events: none;
                z-index: -9999;
            }
        }
        @media print {
            @page { size: A4 portrait; margin: 0 !important; }
            body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body > * { display: none !important; }
            body > #print-portal { display: flex !important; flex-direction: column; width: 100%; align-items: center; background: white; opacity: 1 !important; position: static !important; width: 100% !important; height: auto !important; overflow: visible !important; }
            .page-break { page-break-after: always; }
            ::-webkit-scrollbar { display: none; }
        }
      `}} />
	  
	  {/* FULL SCREEN PROGRESS BAR OVERLAY */}
      {isPreparingPrint && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[9999] flex flex-col items-center justify-center p-4 print-hide text-white">
              <div className="w-20 h-20 border-4 border-slate-600 border-t-blue-500 rounded-full animate-spin mb-6"></div>
              <h3 className="text-2xl font-black mb-2">Preparing High-Res Print Spooler...</h3>
              <p className="text-slate-300 font-bold mb-8">Please wait. Processing large batches can take a few seconds.</p>
              
              <div className="w-full max-w-md bg-slate-800 rounded-full h-4 overflow-hidden border border-slate-700 p-0.5 shadow-inner">
                  <div 
                      className="bg-blue-500 h-full rounded-full transition-all duration-300 shadow-[0_0_15px_rgba(59,130,246,0.6)]"
                      style={{ width: `${printProgress}%` }}
                  ></div>
              </div>
              <p className="mt-3 font-mono font-bold text-blue-400">{printProgress}% Completed</p>
          </div>
      )}

      {/* PRINT CONFIGURATION MODAL */}
      {showPrintModal && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 print-hide">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fade-in">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <div>
                          <h3 className="text-xl font-black text-slate-800">Admit Card Configuration</h3>
                          <p className="text-xs font-bold text-slate-500 mt-1">Configure details for {printTarget.length} Admit Card(s) before printing.</p>
                      </div>
                      <button onClick={() => setShowPrintModal(false)} className="w-8 h-8 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full flex items-center justify-center font-bold transition-colors">✕</button>
                  </div>
                  
                  <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
                      <div>
                          <label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Organization Header Text (Editable)</label>
                          <textarea 
                              rows="5"
                              value={printSettings.headerText} 
                              onChange={e => setPrintSettings({...printSettings, headerText: e.target.value})}
                              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none text-xs font-medium leading-relaxed resize-none"
                          ></textarea>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                              <label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Course Stage (Optional)</label>
                              <input type="text" placeholder="e.g. 7th Year" value={printSettings.courseStage} onChange={e => setPrintSettings({...printSettings, courseStage: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-800" />
                          </div>
                          <div>
                              <label className="text-xs font-black text-slate-500 uppercase tracking-widest block mb-2">Manual Exam Center Override</label>
                              <input type="text" placeholder="Leave blank to use Institute's City/State" value={printSettings.examCenter} onChange={e => setPrintSettings({...printSettings, examCenter: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold text-slate-800" />
                          </div>
                      </div>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                      <button onClick={() => setShowPrintModal(false)} className="px-6 py-3 font-bold text-slate-500 hover:text-slate-800 transition-colors">Cancel</button>
                      <button onClick={executePrint} className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 flex items-center gap-2">🖨️ Generate Admit Cards</button>
                  </div>
              </div>
          </div>
      )}

     {/* --- STANDARD ADMIN UI --- */}
      <div className="print-hide space-y-3 mt-0">
          <div className="bg-white p-4 md:px-6 md:py-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Admit Card Generator</h2>
              <p className="text-slate-500 mt-2 font-medium">Load student rosters and generate A5 landscape Admit Cards in bulk.</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative z-20">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  {/* --- NEW SESSION DROPDOWN --- */}
                  <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Academic Session</label>
                      <select 
                          value={session} 
                          onChange={e => setSession(e.target.value)} 
                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"
                      >
                          {availableSessions.map(year => {
                              let label = "(Archived)";
                              if (year === currentYear.toString()) label = "(Current)";
                              if (year === (currentYear + 1).toString()) label = "(Next Session)";
                              return <option key={year} value={year}>{year} {label}</option>
                          })}
                      </select>
                  </div>

                  <div className="lg:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Target School</label><select value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"><option value="">-- Select School --</option>{schools.map(sch => <option key={sch.id} value={sch.code}>{sch.name} ({sch.code})</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Stream</label><select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"><option value="">-- Stream --</option>{uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Course / Grade</label><select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700 disabled:opacity-50"><option value="">-- Course --</option>{availableCourses.map(crs => <option key={crs} value={crs}>{crs}</option>)}</select></div>
              </div>
              <div className="mt-4 flex justify-end">
                  <button onClick={loadRoster} disabled={!selectedSchool || !selectedStream || !selectedCourse} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0">Load Exam Roster</button>
              </div>
          </div>

          {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400"><div className="w-12 h-12 border-4 border-slate-200 border-t-blue-500 rounded-full animate-spin mb-4"></div><p className="font-bold tracking-widest uppercase text-sm">Building Admit Cards...</p></div>
          ) : hasLoaded ? (
              subjects.length === 0 ? (
                  <div className="bg-amber-50 p-12 rounded-3xl border border-amber-200 text-center shadow-sm"><div className="text-5xl mb-4">⚠️</div><h3 className="text-xl font-black text-amber-800 mb-2">Subject Mapping Required!</h3><p className="text-amber-700 font-medium">You have not mapped any subjects to <b>{selectedCourse}</b> yet.</p><a href="/dashboard/exam-master" className="inline-block mt-6 bg-amber-600 hover:bg-amber-700 text-white font-black px-6 py-3 rounded-xl shadow-md">Go to Exam Subject Master ➔</a></div>
              ) : students.length === 0 ? (
                  <div className="bg-white py-12 px-8 rounded-2xl border border-slate-200 text-center shadow-sm max-w-xl mx-auto">
                      <div className="text-5xl mb-4 opacity-50">🎓</div>
                      <h3 className="text-xl font-bold text-slate-800 mb-2">No Students in Roster for Session {session}</h3>
                      <p className="text-slate-500 text-sm leading-relaxed">
                          {session && session !== '2026' ? (
                              <>Admit cards for Session {session} will be available once previous session final examination results are declared and students are officially promoted to <b>{selectedCourse}</b>.</>
                          ) : (
                              <>No active examinee students found in <b>{selectedCourse}</b> for Session {session}.</>
                          )}
                      </p>
                  </div>
              ) : (
                 <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
                      <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3"><h3 className="font-black text-slate-800 text-lg">Examination Roster</h3><span className="bg-blue-100 text-blue-800 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-widest">{students.length} Students</span></div>
                          
                          {/* UPDATED PRINT BUTTON SECTION */}
                          <div className="flex items-center gap-3">
                              <span className="text-sm font-bold text-slate-500">{selectedStudentIds.length} Selected</span>
                              <button 
                                  onClick={() => openPrintConfig(students.filter(s => selectedStudentIds.includes(s.id)))} 
                                  disabled={selectedStudentIds.length === 0}
                                  className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black px-6 py-2 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:hover:translate-y-0 flex items-center gap-2"
                              >
                                  🖨️ Print Selected
                              </button>
                          </div>
                      </div>
                      <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
                              <thead>
                                  <tr className="bg-slate-100 border-b border-slate-200">
                                      {/* UPDATED HEADER WITH 'SELECT ALL' CHECKBOX */}
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest sticky left-0 bg-slate-100 z-10 border-r border-slate-200 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                                          <div className="flex items-center gap-3">
                                              <input 
                                                  type="checkbox" 
                                                  checked={students.length > 0 && selectedStudentIds.length === students.length}
                                                  onChange={handleSelectAll}
                                                  className="w-4 h-4 cursor-pointer accent-blue-600 rounded"
                                              />
                                              <span>Student Details</span>
                                          </div>
                                      </th>
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Course Mapped Subjects ({subjects.length})</th>
                                      <th className="p-4 text-center text-xs font-black text-slate-500 uppercase tracking-widest">Actions</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                  {students.map(student => (
                                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                                          {/* UPDATED ROW WITH INDIVIDUAL CHECKBOX */}
                                          <td className="p-4 sticky left-0 bg-white group-hover:bg-slate-50 z-10 border-r border-slate-100 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                                              <div className="flex items-center gap-3">
                                                  <input 
                                                      type="checkbox" 
                                                      checked={selectedStudentIds.includes(student.id)}
                                                      onChange={() => handleSelectStudent(student.id)}
                                                      className="w-4 h-4 cursor-pointer accent-blue-600 rounded"
                                                  />
                                                  <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0">{student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-black">{student.name.charAt(0)}</span>}</div>
                                                  <div><p className="font-black text-slate-900">{student.name}</p><p className="text-[10px] font-bold text-slate-400 font-mono mt-0.5">{student.registration_no}</p></div>
                                              </div>
                                          </td>
                                          <td className="p-4">
                                              <div className="flex flex-wrap gap-2">
                                                  {subjects.map(sub => (
                                                      <span key={sub.id} className="bg-slate-100 text-slate-600 text-[10px] font-bold px-2 py-1 rounded border border-slate-200">{sub.subject_name}</span>
                                                  ))}
                                              </div>
                                          </td>
                                          <td className="p-4 text-center align-middle">
                                              <button onClick={() => openPrintConfig([student])} className="px-4 py-2 rounded-xl font-black text-sm transition-all shadow-sm bg-blue-100 hover:bg-blue-200 text-blue-800">🖨️ Print Single</button>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </div>
              )
          ) : (
              <div className="bg-slate-50 border border-slate-200 border-dashed py-8 px-6 rounded-2xl text-center shadow-sm"><div className="text-5xl mb-4 opacity-40">🎫</div><h3 className="text-xl font-bold text-slate-700">Ready to Generate Admit Cards</h3><p className="text-slate-500 mt-2">Select your filters above and click "Load Exam Roster".</p></div>
          )}
      </div>

      {mounted && studentsToPrint.length > 0 && typeof document !== 'undefined' && createPortal(pdfAdmitCards, document.body)}

    </div>
  );
}