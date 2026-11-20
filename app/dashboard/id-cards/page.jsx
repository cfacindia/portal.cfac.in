"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function IDCardGenerator() {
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
  const [studentsToPrint, setStudentsToPrint] = useState([]); 

  useEffect(() => {
      setMounted(true);
      fetchSchools();
      fetchStreams();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedSchool, selectedStream, selectedCourse, session]);

  const fetchSchools = async () => {
      try { const res = await fetch('http://localhost:5000/api/schools'); if (res.ok) setSchools(await res.json()); } catch (e) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('http://localhost:5000/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const loadRoster = async () => {
      if (!selectedSchool || !selectedStream || !selectedCourse || !session) return;
      setLoading(true); setHasLoaded(false); 
      try {
          const stuRes = await fetch('http://localhost:5000/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === selectedSchool && s.stream === selectedStream && s.class_grade === selectedCourse
              );
              setStudents(filtered);
          }
      } catch (err) { console.error(err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const executePrint = (studentList) => {
      setStudentsToPrint(studentList);
      setTimeout(() => {
          window.print();
          setTimeout(() => setStudentsToPrint([]), 500); 
      }, 1500); 
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);
  const activeSchoolData = schools.find(s => s.code === selectedSchool);

  // Helper for dynamic image URLs
  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `http://localhost:5000/api${url}`) : null;

// =========================================================================
  // PREMIUM CR80 PORTRAIT ID CARD TEMPLATE (54mm x 86mm)
  // =========================================================================
  const pdfIDCards = (
      <div id="print-portal" className="print-only bg-white w-full flex flex-wrap justify-start content-start gap-[8mm] p-[8mm] z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student) => {
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              
              // Fallback variables - Explicitly checking contact_phone
              const studentAddress = student.address || student.city || activeSchoolData?.city || '-';
              const studentPhone = student.contact_phone || student.mobile_no || student.phone || student.contact || '-';

              return (
                  // EXACT 54x86mm dimensions (CR80 Standard PVC Card)
                  <div key={student.id} className="w-[54mm] h-[86mm] relative bg-white border border-slate-300 rounded-[3mm] shadow-lg flex flex-col overflow-hidden page-break-inside-avoid shrink-0" style={printStyle}>
                      
                      {/* --- LEFT & RIGHT COLORED ACCENT BARS --- */}
                      <div className="absolute top-[38mm] left-0 flex flex-col w-[1.5mm] z-0 shadow-sm">
                          <div className="h-[4.5mm] bg-amber-400" style={printStyle}></div>
                          <div className="h-[4.5mm] bg-orange-500" style={printStyle}></div>
                          <div className="h-[4.5mm] bg-red-600" style={printStyle}></div>
                          <div className="h-[4.5mm] bg-slate-800" style={printStyle}></div>
                      </div>
                      <div className="absolute top-[38mm] right-0 flex flex-col w-[1.5mm] z-0 shadow-sm">
                          <div className="h-[4.5mm] bg-amber-400" style={printStyle}></div>
                          <div className="h-[4.5mm] bg-orange-500" style={printStyle}></div>
                          <div className="h-[4.5mm] bg-red-600" style={printStyle}></div>
                          <div className="h-[4.5mm] bg-slate-800" style={printStyle}></div>
                      </div>

                      {/* 1. PREMIUM HEADER: Tightened padding (pt-2, pb-4) to prevent bottom clipping */}
                      <div className="bg-slate-900 flex flex-col items-center pt-2 pb-4 px-1.5 shrink-0 relative z-0 border-b-2 border-amber-500 overflow-hidden" style={printStyle}>
                          
                          {/* Subtle background glow effect for premium feel */}
                          <div className="absolute -top-4 -right-4 w-16 h-16 bg-white/5 rounded-full blur-xl pointer-events-none"></div>
                          <div className="absolute -bottom-4 -left-4 w-16 h-16 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>

                          {/* Circular Official Logo/Crest */}
                          <div className="bg-white p-[1.5px] rounded-full shadow-lg mb-1.5 flex items-center justify-center h-[12mm] w-[12mm] border-[1.5px] border-amber-400 relative z-10" style={printStyle}>
                              {activeSchoolData?.logo_url ? (
                                  <img src={getImageUrl(activeSchoolData.logo_url)} className="w-full h-full object-contain rounded-full" />
                              ) : (
                                  <div className="text-slate-800 flex items-center justify-center text-[3.5px] font-black tracking-widest">LOGO</div>
                              )}
                          </div>
                          
                          {/* School Name */}
                          <h1 className="text-[9px] font-black text-white text-center leading-[1.1] uppercase px-1 tracking-wide drop-shadow-md relative z-10 w-full">
                              {activeSchoolData?.name || 'INSTITUTE NAME NOT SET'}
                          </h1>
                          
                          {/* Premium Pill-Shaped School Contact Row */}
                          <div className="flex items-center justify-center gap-1.5 mt-1 text-[4.5px] font-bold text-amber-50 tracking-wider bg-white/10 rounded-full px-2.5 py-[1.5px] border border-white/10 relative z-10 shadow-sm" style={printStyle}>
                              <span className="flex items-center">📍 {activeSchoolData?.city || 'City'}, {activeSchoolData?.state || 'State'}</span>
                              {activeSchoolData?.contact_phone && <span className="flex items-center">| 📞 {activeSchoolData.contact_phone}</span>}
                          </div>
                      </div>

                      {/* 2. OVERLAPPING CENTER: Adjusted margin (-mt-4) to sync with smaller header */}
                      <div className="flex justify-center -mt-4 shrink-0 relative z-20">
                          <div className="w-[18mm] h-[23mm] bg-white rounded-[2mm] p-[2px] shadow-md border-[1.5px] border-slate-200" style={printStyle}>
                              {student.photo_url ? (
                                  <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover rounded-[1mm]" />
                              ) : ( 
                                  <span className="flex items-center justify-center h-full w-full bg-slate-50 rounded-[1mm] text-[5px] text-slate-400 font-bold tracking-widest">PHOTO</span> 
                              )}
                          </div>
                      </div>

                      {/* BACKGROUND WATERMARK */}
                      <div className="absolute top-[35mm] left-0 right-0 flex items-center justify-center opacity-[0.04] pointer-events-none z-0">
                          {activeSchoolData?.logo_url ? (
                              <img src={getImageUrl(activeSchoolData.logo_url)} className="w-[32mm] h-[32mm] object-contain grayscale" />
                          ) : (
                              <img src="/logo m.png" className="w-[32mm] h-[32mm] object-contain grayscale" />
                          )}
                      </div>

                      {/* 3. DETAILS: Added min-h-0 to ensure it safely compresses inside the flexbox */}
                      <div className="px-3.5 mt-1 flex flex-col flex-1 relative z-10 mb-1 min-h-0">
                          
                          {/* Emphasized Name & ID */}
                          <div className="text-center mb-1.5">
                              <h2 className="text-[9.5px] font-black text-slate-900 uppercase tracking-wider leading-tight px-1">
                                  {student.name}
                              </h2>
                              <p className="text-[5.5px] font-black text-blue-700 uppercase tracking-widest mt-[1px]">
                                  ID: {student.registration_no}
                              </p>
                          </div>

                          {/* Clean Data Grid */}
                          <div className="w-full space-y-[2.5px] mt-0.5">
                              <div className="flex justify-between items-end border-b border-slate-100 pb-[1px]">
                                  <span className="text-[4.5px] font-bold text-slate-500 uppercase tracking-wider w-[12mm]">D.O.B</span>
                                  <span className="text-[5px] font-black text-slate-800 text-right">{student.dob ? new Date(student.dob).toLocaleDateString('en-IN', {day:'2-digit', month:'2-digit', year:'numeric'}).replace(/\//g, '-') : '-'}</span>
                              </div>
                              <div className="flex justify-between items-end border-b border-slate-100 pb-[1px]">
                                  <span className="text-[4.5px] font-bold text-slate-500 uppercase tracking-wider w-[12mm]">Father</span>
                                  <span className="text-[5px] font-black text-slate-800 text-right uppercase truncate pl-1 flex-1">{student.father_name || '-'}</span>
                              </div>
                              <div className="flex justify-between items-end border-b border-slate-100 pb-[1px]">
                                  <span className="text-[4.5px] font-bold text-slate-500 uppercase tracking-wider w-[12mm]">Mother</span>
                                  <span className="text-[5px] font-black text-slate-800 text-right uppercase truncate pl-1 flex-1">{student.mother_name || '-'}</span>
                              </div>
                              <div className="flex justify-between items-end border-b border-slate-100 pb-[1px]">
                                  <span className="text-[4.5px] font-bold text-slate-500 uppercase tracking-wider w-[12mm]">Contact</span>
                                  <span className="text-[5px] font-black text-slate-800 text-right uppercase truncate pl-1 flex-1">{studentPhone}</span>
                              </div>
                              <div className="flex justify-between items-start pt-[1px]">
                                  <span className="text-[4.5px] font-bold text-slate-500 uppercase tracking-wider w-[12mm] mt-[1px]">Address</span>
                                  <span className="text-[5px] font-bold text-slate-800 text-right uppercase line-clamp-2 leading-[5.5px] pl-1 flex-1">{studentAddress}</span>
                              </div>
                          </div>
                      </div>

                      {/* 4. SIGNATURE & QR ROW */}
                      <div className="px-3 pb-1 flex justify-between items-end shrink-0 relative z-10 mt-auto">
                          {/* Premium Minimalist QR */}
                          <div className="w-[8.5mm] h-[8.5mm] border border-slate-200 p-[1px] bg-white shrink-0 rounded-[1px] shadow-sm" style={printStyle}>
                              <img src={qrUrl} alt="QR" className="w-full h-full object-contain" crossOrigin="anonymous" />
                          </div>
                          
                          {/* Signature Block (Increased size from 4.5mm to 6.5mm) */}
                          <div className="text-center flex flex-col items-center justify-end w-[20mm]">
                              {activeSchoolData?.signature_url ? (
                                  <img src={getImageUrl(activeSchoolData.signature_url)} className="h-[6mm] object-contain mix-blend-multiply opacity-90 mb-0" onError={(e) => e.target.style.display='none'} />
                              ) : (
                                  <div className="h-[6.5mm] w-full mb-[1px]"></div>
                              )}
                              <p className="text-[4px] font-bold text-slate-600 uppercase tracking-widest border-t border-slate-300 w-full pt-0.5 mt-0.5">
                                  Principal
                              </p>
                          </div>
                      </div>

                      {/* 5. FOOTER: Added z-20 to ensure it perfectly sits on top without clipping */}
                      <div className="h-[5.5mm] bg-[#FCE7A1] flex items-center justify-center gap-1.5 w-full shrink-0 border-t border-[#E88F23] relative z-20" style={printStyle}>
                          <img src="/logo 2.png" className="h-[3.5mm] object-contain" />
                          <div className="flex flex-col border-l border-[#d4811f] pl-1.5 justify-center h-[4mm]">
                              <span className="text-[3.5px] font-bold text-slate-800 uppercase leading-none tracking-wide">Associated With</span>
                              <span className="text-[5.5px] font-black text-slate-900 uppercase leading-none mt-[1px] tracking-wide">C.F.A.C New Delhi</span>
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
            @page { size: A4 portrait; margin: 10mm !important; }
            body { margin: 0 !important; padding: 0 !important; background: #ffffff !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body > * { display: none !important; }
            body > #print-portal { display: flex !important; flex-wrap: wrap; gap: 15px; width: 100%; justify-content: flex-start; background: white; }
            .page-break-inside-avoid { break-inside: avoid; page-break-inside: avoid; }
            ::-webkit-scrollbar { display: none; }
        }
      `}} />

      <div className="print-hide space-y-6">
          <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">ID Card Generator</h2>
              <p className="text-slate-500 mt-2 font-medium">Generate custom CR80 physical ID cards carrying the School's branding.</p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 relative z-20">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Session</label><input type="text" value={session} onChange={e => setSession(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold" /></div>
                  <div className="lg:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Target School</label><select value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold"><option value="">-- Select School --</option>{schools.map(sch => <option key={sch.id} value={sch.code}>{sch.name}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Stream</label><select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold"><option value="">-- Stream --</option>{uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}</select></div>
                  <div><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Course / Grade</label><select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold disabled:opacity-50"><option value="">-- Course --</option>{availableCourses.map(crs => <option key={crs} value={crs}>{crs}</option>)}</select></div>
              </div>
              <div className="mt-4 flex justify-end">
                  <button onClick={loadRoster} disabled={!selectedSchool || !selectedStream || !selectedCourse} className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-8 py-3 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50">Load Students</button>
              </div>
          </div>

          {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400"><div className="w-12 h-12 border-4 border-slate-200 border-t-indigo-500 rounded-full animate-spin mb-4"></div><p className="font-bold tracking-widest uppercase text-sm">Building Deck...</p></div>
          ) : hasLoaded ? (
              students.length === 0 ? (
                  <div className="bg-white p-16 rounded-3xl border border-slate-200 text-center shadow-sm"><div className="text-5xl mb-4 opacity-50">🪪</div><h3 className="text-xl font-bold text-slate-700">No students found</h3></div>
              ) : (
                  <div className="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden">
                      <div className="p-5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-3"><h3 className="font-black text-slate-800 text-lg">ID Card Roster</h3><span className="bg-indigo-100 text-indigo-800 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-widest">{students.length} Cards Ready</span></div>
                          <button onClick={() => executePrint(students)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-6 py-2 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 flex items-center gap-2">🖨️ Print All Cards (PDF)</button>
                      </div>
                      <div className="overflow-x-auto p-4 flex flex-wrap gap-4 bg-slate-50 justify-center">
                          {/* Desktop Preview Grid */}
                          {students.slice(0,8).map(student => (
                             <div key={student.id} className="w-[200px] bg-white border border-gray-200 rounded-lg p-3 flex flex-col items-center text-center shadow-sm">
                                 <div className="w-16 h-20 bg-gray-100 border border-gray-300 rounded overflow-hidden mb-2">{student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover"/> : <span className="text-[10px] text-gray-400 flex items-center justify-center h-full">NO PHOTO</span>}</div>
                                 <p className="font-black text-sm text-gray-800 truncate w-full">{student.name}</p>
                                 <p className="text-xs font-bold text-indigo-600 mt-1">{student.registration_no}</p>
                                 <button onClick={() => executePrint([student])} className="mt-3 w-full py-1.5 bg-gray-100 hover:bg-indigo-100 hover:text-indigo-700 text-gray-600 font-bold text-xs rounded transition-colors">Print Single</button>
                             </div>
                          ))}
                          {students.length > 8 && <div className="w-full text-center py-4 text-slate-500 font-bold text-sm">+ {students.length - 8} more students ready to print</div>}
                      </div>
                  </div>
              )
          ) : (
              <div className="bg-slate-50 border border-slate-200 border-dashed p-16 rounded-3xl text-center shadow-sm"><div className="text-5xl mb-4 opacity-40">🪪</div><h3 className="text-xl font-bold text-slate-700">Ready to Generate</h3><p className="text-slate-500 mt-2">Select your filters above and load the roster.</p></div>
          )}
      </div>

      {mounted && studentsToPrint.length > 0 && typeof document !== 'undefined' && createPortal(pdfIDCards, document.body)}
    </div>
  );
}