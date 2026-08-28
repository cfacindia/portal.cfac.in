"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function CertificateGenerator() {
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]);
  
  const [selectedSchool, setSelectedSchool] = useState('');
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);

  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printTarget, setPrintTarget] = useState([]); 
  const [studentsToPrint, setStudentsToPrint] = useState([]); 
  
  const [printSettings, setPrintSettings] = useState({
      issueDate: new Date().toISOString().split('T')[0],
      divisionOverride: "" // Leave blank to let them write it manually, or fill it to print it
  });

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('https://cfac.in/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      setLoading(true); setHasLoaded(false); 
      try {
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === selectedSchool && s.stream === selectedStream && s.class_grade === selectedCourse
              );
              setStudents(filtered);
          }
      } catch (err) { console.error(err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const openPrintConfig = (studentList) => {
      setPrintTarget(studentList);
      setShowPrintModal(true); 
  };

  const executePrint = () => {
      setShowPrintModal(false);
      setStudentsToPrint(printTarget);
      setTimeout(() => {
          window.print();
          setTimeout(() => setStudentsToPrint([]), 500); 
      }, 1500); 
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // =========================================================================
  // GRAND A4 LANDSCAPE CERTIFICATE TEMPLATE
  // =========================================================================
  const pdfCertificates = (
      <div id="print-portal" className="print-only bg-white w-full flex-col items-center z-[99999]" style={{ fontFamily: 'Times New Roman, serif' }}>
          {studentsToPrint.map((student, idx) => {
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              const watermarkCSS = `url("data:image/svg+xml,%3Csvg width='250' height='70' xmlns='http://www.w3.org/2000/svg'%3E%3Ctext x='10' y='50' font-family='Arial' font-size='28' font-weight='bold' fill='%23000000' fill-opacity='0.05'%3E CFAC CFAC %3C/text%3E%3C/svg%3E")`;
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              const serialNo = `CFAC-CERT/${session.replace(/[^0-9]/g, '')}/${10000 + parseInt(student.id)}`;

              return (
                  // EXACT A4 LANDSCAPE DIMENSIONS
                  <div key={student.id} className="w-[297mm] h-[210mm] relative page-break bg-white flex items-center justify-center overflow-hidden" style={printStyle}>
                      
                      {/* OUTER ORANGE/GOLD FRAME */}
                      <div className="w-[280mm] h-[193mm] relative overflow-hidden text-black bg-[#FDF9F1] border-[16px] border-[#D4AF37] box-border block shadow-inner" style={printStyle}>
                          
                          {/* Inner Border */}
                          <div className="absolute inset-2 border-[2px] border-[#8B6508]" style={printStyle}></div>

                          {/* WATERMARKS */}
                          <div className="absolute inset-0 z-0 pointer-events-none" style={{ backgroundImage: watermarkCSS, ...printStyle }}></div>
                          <div className="absolute inset-0 z-0 flex items-center justify-center opacity-[0.10] pointer-events-none">
                              <img src="/logo m.png" className="w-[500px] h-[500px] object-contain" />
                          </div>

                          {/* SERIAL NO */}
                          <div className="absolute top-6 left-8 font-mono text-[12px] font-bold text-gray-500 z-30 tracking-widest font-sans">
                              Sl No. {serialNo}
                          </div>

                          <div className="relative z-10 flex flex-col items-center h-full px-12 pt-10 text-center">
                              
                              <img src="/logo m.png" className="w-[90px] h-[90px] object-contain mb-2" />
                              
                              <h1 className="text-[38px] font-black tracking-wide text-[#8B6508] uppercase leading-tight" style={printStyle}>
                                  Contemporary Foundation<br/>For Art & Craft
                              </h1>
                              
                              <p className="text-[12px] font-bold mt-2 font-sans tracking-widest uppercase text-gray-600">
                                  Registered under Societies Registration Act XXI of 1860, Govt of India
                              </p>

                              <div className="mt-8 mb-6">
                                  <h2 className="text-[46px] font-black text-gray-900 tracking-widest" style={{ fontFamily: 'Georgia, serif' }}>CERTIFICATE OF MERIT</h2>
                              </div>

                              <p className="text-[18px] font-medium italic text-gray-700">This is to certify that</p>
                              
                              {/* Student Name */}
                              <div className="border-b-[2px] border-dashed border-gray-500 min-w-[60%] mt-2 pb-1">
                                  <h3 className="text-[32px] font-black uppercase text-[#8B6508]" style={printStyle}>{student.name}</h3>
                              </div>

                              {/* Course Details */}
                              <p className="text-[18px] font-medium italic text-gray-700 mt-4 leading-relaxed">
                                  has successfully completed the prescribed syllabus and passed the <br/>
                                  <span className="font-bold text-gray-900 not-italic text-[20px] uppercase">"{selectedCourse}"</span> examination in the academic session <span className="font-bold text-gray-900 not-italic">{session}</span>.
                              </p>

                              <p className="text-[18px] font-medium italic text-gray-700 mt-4">
                                  Division / Grade Secured: <span className="font-bold text-gray-900 not-italic text-[20px] border-b-[2px] border-dashed border-gray-500 inline-block min-w-[150px] px-4">{printSettings.divisionOverride || '\u00A0'}</span>
                              </p>

                          </div>

                          {/* FOOTER SIGNATURES */}
                          <div className="absolute bottom-8 left-0 w-full px-16 flex justify-between items-end z-20 font-sans">
                              
                              <div className="flex gap-4 items-end">
                                  <div className="w-[25mm] h-[25mm] bg-white border-[2px] border-[#D4AF37] p-1 shrink-0 shadow-sm" style={printStyle}>
                                      <img src={qrUrl} alt="Verify QR" className="w-full h-full object-contain" crossOrigin="anonymous" />
                                  </div>
                                  <div className="pb-1">
                                      <p className="text-[12px] font-bold text-gray-600 uppercase tracking-widest">Date of Issue</p>
                                      <p className="text-[16px] font-black">{new Date(printSettings.issueDate).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</p>
                                  </div>
                              </div>
                              
                              <div className="text-center relative">
                                  <div className="w-[200px] h-[40px] border-b-[2px] border-gray-800 mb-2 flex items-end justify-center">
                                      <img src="/signature.png" className="h-14 object-contain absolute bottom-2 mix-blend-multiply" onError={(e) => e.target.style.display='none'} />
                                  </div>
                                  <p className="text-[16px] font-bold font-serif italic text-gray-800">Controller of Examinations</p>
                              </div>

                          </div>
                      </div>
                  </div>
              );
          })}
      </div>
  );

  return (
    <div className="max-w-[1600px] mx-auto space-y-6 animate-fade-in pb-12 font-sans relative">
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
            @page { size: A4 landscape; margin: 0 !important; }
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
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in">
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                      <h3 className="text-xl font-black text-slate-800">Certificate Settings</h3>
                      <button onClick={() => setShowPrintModal(false)} className="w-8 h-8 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full font-bold">✕</button>
                  </div>
                  
                  <div className="p-6 space-y-6">
                      <div>
                          <label className="text-xs font-black text-slate-500 uppercase block mb-2">Issue Date</label>
                          <input type="date" value={printSettings.issueDate} onChange={e => setPrintSettings({...printSettings, issueDate: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold" />
                      </div>
                      <div>
                          <label className="text-xs font-black text-slate-500 uppercase block mb-2">Pre-fill Division/Grade (Optional)</label>
                          <input type="text" placeholder="e.g. 1st Division, Distinction" value={printSettings.divisionOverride} onChange={e => setPrintSettings({...printSettings, divisionOverride: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold" />
                          <p className="text-[10px] text-slate-400 mt-1">Leave blank to allow manual writing with a pen.</p>
                      </div>
                  </div>

                  <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                      <button onClick={executePrint} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 w-full">🖨️ Print Certificates</button>
                  </div>
              </div>
          </div>
      )}

      {/* ADMIN UI */}
      <div className="print-hide space-y-6">
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">Certificate Generator</h2>
              <p className="text-slate-500 mt-2 font-medium">Issue official A4 Landscape Diploma Certificates.</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative z-20">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Session</label><input type="text" value={session} onChange={e => setSession(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold" /></div>
                  <div className="lg:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Target School</label><select value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold"><option value="">-- Select School --</option>{schools.map(sch => <option key={sch.id} value={sch.code}>{sch.name}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Stream</label><select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold"><option value="">-- Stream --</option>{uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Course / Grade</label><select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 outline-none font-bold disabled:opacity-50"><option value="">-- Course --</option>{availableCourses.map(crs => <option key={crs} value={crs}>{crs}</option>)}</select></div>
              </div>
              <div className="mt-4 flex justify-end">
                  <button onClick={loadRoster} disabled={!selectedSchool || !selectedStream || !selectedCourse} className="bg-amber-600 hover:bg-amber-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50">Load Students</button>
              </div>
          </div>

          {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400"><div className="w-12 h-12 border-4 border-slate-200 border-t-amber-500 rounded-full animate-spin mb-4"></div><p className="font-bold tracking-widest uppercase text-sm">Building Certificates...</p></div>
          ) : hasLoaded ? (
              students.length === 0 ? (
                  <div className="bg-white p-16 rounded-3xl border border-slate-200 text-center shadow-sm"><div className="text-5xl mb-4 opacity-50">🎓</div><h3 className="text-xl font-bold text-slate-700">No students found</h3></div>
              ) : (
                  <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
                      <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3"><h3 className="font-black text-slate-800 text-lg">Certificate Batch</h3><span className="bg-amber-100 text-amber-800 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-widest">{students.length} Ready</span></div>
                          <button onClick={() => openPrintConfig(students)} className="bg-amber-500 hover:bg-amber-600 text-white font-black px-6 py-2 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 flex items-center gap-2">🖨️ Generate All Certificates</button>
                      </div>
                      <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
                              <thead>
                                  <tr className="bg-slate-100 border-b border-slate-200">
                                      <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest sticky left-0 bg-slate-100 z-10 border-r border-slate-200">Student Details</th>
                                      <th className="p-4 text-center text-xs font-black text-slate-500 uppercase tracking-widest">Actions</th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                  {students.map(student => (
                                      <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                                          <td className="p-4 sticky left-0 bg-white group-hover:bg-slate-50 z-10 border-r border-slate-100">
                                              <div className="flex items-center gap-3">
                                                  <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0">{student.photo_url ? <img src={`https://cfac.in/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-black">{student.name.charAt(0)}</span>}</div>
                                                  <div><p className="font-black text-slate-900">{student.name}</p><p className="text-[10px] font-bold text-slate-400 font-mono mt-0.5">{student.registration_no}</p></div>
                                              </div>
                                          </td>
                                          <td className="p-4 text-center align-middle">
                                              <button onClick={() => openPrintConfig([student])} className="px-4 py-2 rounded-xl font-black text-sm transition-all shadow-sm bg-amber-100 hover:bg-amber-200 text-amber-800">🖨️ Print Single</button>
                                          </td>
                                      </tr>
                                  ))}
                              </tbody>
                          </table>
                      </div>
                  </div>
              )
          ) : (
              <div className="bg-slate-50 border border-slate-200 border-dashed p-16 rounded-3xl text-center shadow-sm"><div className="text-5xl mb-4 opacity-40">🎓</div><h3 className="text-xl font-bold text-slate-700">Ready to Issue Certificates</h3><p className="text-slate-500 mt-2">Select your filters above to begin.</p></div>
          )}
      </div>

      {mounted && studentsToPrint.length > 0 && typeof document !== 'undefined' && createPortal(pdfCertificates, document.body)}
    </div>
  );
} 