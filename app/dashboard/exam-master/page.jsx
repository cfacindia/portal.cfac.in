"use client";
import React, { useState, useEffect } from 'react';

export default function ExamMaster() {
  const [streamsDb, setStreamsDb] = useState([]);
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // NEW: State for the Internal Toggle
  const [isInternal, setIsInternal] = useState(false);

  const [formData, setFormData] = useState({
      subject_name: '',
      max_marks: '100',
      min_marks: '34'
  });

  useEffect(() => {
      const fetchStreams = async () => {
          try {
              const res = await fetch('http://localhost:5000/api/streams');
              if (res.ok) setStreamsDb(await res.json());
          } catch (err) { console.error("Failed to load streams"); }
      };
      fetchStreams();
  }, []);

  useEffect(() => {
      if (selectedStream && selectedCourse) {
          fetchMappedSubjects();
      } else {
          setSubjects([]);
      }
  }, [selectedStream, selectedCourse]);

  const fetchMappedSubjects = async () => {
      setLoading(true);
      try {
          const res = await fetch(`http://localhost:5000/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (res.ok) setSubjects(await res.json());
      } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleAddSubject = async (e) => {
      e.preventDefault();
      if (!selectedStream || !selectedCourse) return alert("Please select a Stream and Course first.");
      
      setSaving(true);
      
      // MAGIC LOGIC: Automatically tags the subject if the checkbox is ticked!
      const finalSubjectName = isInternal ? `${formData.subject_name.trim()} (Internal)` : formData.subject_name.trim();

      const payload = {
          stream: selectedStream,
          course: selectedCourse,
          subject_name: finalSubjectName,
          max_marks: formData.max_marks,
          min_marks: formData.min_marks,
          order_index: subjects.length 
      };

      try {
          const res = await fetch('http://localhost:5000/api/exam-subjects', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          if (res.ok) {
              fetchMappedSubjects();
              setFormData({ ...formData, subject_name: '' }); 
              setIsInternal(false); // Reset toggle
          } else {
              alert("Failed to map subject.");
          }
      } catch (err) { alert("Network error."); } finally { setSaving(false); }
  };

  const deleteSubject = async (id) => {
      if(!confirm("Remove this subject from the course? This will not delete existing student marks, but will remove it from future marksheets.")) return;
      try {
          await fetch(`http://localhost:5000/api/exam-subjects/${id}`, { method: 'DELETE' });
          fetchMappedSubjects();
      } catch (err) { console.error(err); }
  };

  const uniqueStreams = [...new Set(streamsDb.map(s => s.category).filter(Boolean))];
  const availableCourses = streamsDb.filter(s => s.category === selectedStream).map(s => s.name);

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in pb-12 font-sans">
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
        <div className="relative z-10">
          <h2 className="text-3xl font-black text-slate-900 tracking-tight">Exam Subject Master</h2>
          <p className="text-slate-500 mt-2 font-medium">Map dynamic subjects, papers, and passing criteria to specific courses.</p>
        </div>
      </div>

      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs">1</span>
              Select Target Course
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-widest mb-2 block">Stream / Department</label>
                  <select value={selectedStream} onChange={e => { setSelectedStream(e.target.value); setSelectedCourse(''); }} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-indigo-900">
                      <option value="">-- Select Stream --</option>
                      {uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}
                  </select>
              </div>

              <div>
                  <label className="text-xs font-black text-slate-700 uppercase tracking-widest mb-2 block">Specific Course / Grade</label>
                  <select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)} disabled={!selectedStream} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-emerald-900 disabled:opacity-50">
                      <option value="">-- Select Course --</option>
                      {availableCourses.map(crs => <option key={crs} value={crs}>{crs}</option>)}
                  </select>
              </div>
          </div>
      </div>

      {selectedStream && selectedCourse && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
              <div className="lg:col-span-1 bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 h-max sticky top-24">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">2</span>
                      Add Subject
                  </h3>
                  
                  <form onSubmit={handleAddSubject} className="space-y-5">
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Subject / Paper Name</label>
                          <input required type="text" value={formData.subject_name} onChange={e => setFormData({...formData, subject_name: e.target.value})} className="w-full mt-2 p-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" placeholder="e.g. Paper-I (Practical)" />
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                          <div>
                              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Max Marks</label>
                              <input required type="number" step="0.01" value={formData.max_marks} onChange={e => setFormData({...formData, max_marks: e.target.value})} className="w-full mt-2 p-3.5 bg-blue-50/50 border border-blue-100 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-black text-blue-700" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Min Passing</label>
                              <input required type="number" step="0.01" value={formData.min_marks} onChange={e => setFormData({...formData, min_marks: e.target.value})} className="w-full mt-2 p-3.5 bg-red-50/50 border border-red-100 rounded-xl focus:ring-2 focus:ring-red-500 outline-none font-black text-red-700" />
                          </div>
                      </div>

                      {/* NEW: THE SCHOOL DELEGATION TOGGLE */}
                      <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mt-2 flex items-start gap-3">
                          <input type="checkbox" id="internalToggle" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} className="w-5 h-5 accent-amber-600 mt-0.5 cursor-pointer" />
                          <label htmlFor="internalToggle" className="cursor-pointer">
                              <span className="text-sm font-black text-amber-900 block leading-tight">Allow School Admin to enter marks</span>
                              <span className="block text-[10px] font-bold text-amber-700 mt-1 leading-snug">This will tag the subject as (Internal) and unlock it in the School Portal.</span>
                          </label>
                      </div>

                      <button type="submit" disabled={saving} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-md transition-transform hover:-translate-y-0.5 disabled:opacity-50 mt-4">
                          {saving ? 'Saving...' : '+ Map Subject to Course'}
                      </button>
                  </form>
              </div>

              <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                  <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
                      <div>
                          <h3 className="text-lg font-black text-slate-800">Mapped Subjects</h3>
                          <p className="text-xs font-bold text-slate-500 mt-1">For: <span className="text-indigo-600">{selectedCourse}</span></p>
                      </div>
                      <span className="bg-blue-100 text-blue-800 text-xs font-black px-3 py-1 rounded-lg">{subjects.length} Papers</span>
                  </div>

                  <div className="flex-1 overflow-x-auto p-6">
                      {loading ? (
                          <div className="text-center py-12 text-slate-400 font-bold animate-pulse">Loading course architecture...</div>
                      ) : subjects.length === 0 ? (
                          <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
                              <div className="text-4xl mb-3 opacity-50">📚</div>
                              <h3 className="text-lg font-bold text-slate-700">No subjects mapped yet</h3>
                              <p className="text-sm text-slate-500 mt-1">Use the form on the left to add papers to this course.</p>
                          </div>
                      ) : (
                          <div className="space-y-3">
                              {subjects.map((sub, index) => (
                                  <div key={sub.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-shadow group">
                                      <div className="flex items-center gap-4 mb-3 sm:mb-0">
                                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center font-black text-xs shrink-0">
                                              {index + 1}
                                          </div>
                                          <div>
                                              <h4 className="text-base font-black text-slate-800 flex items-center gap-2">
    {/* This removes " (Internal)" from the display text only, protecting the database logic */}
    {sub.subject_name.replace(/\s?\(Internal\)/gi, '')}
    
    {/* Leave this line here if you still want the little yellow "School Entry" badge to show, 
        or you can delete this line entirely if you want absolutely NO visual indicator! */}
    {sub.subject_name.includes('(Internal)') && <span className="bg-amber-100 text-amber-800 text-[9px] px-2 py-0.5 rounded uppercase tracking-widest">School Entry</span>}
</h4>
                                              <p className="text-xs font-bold text-slate-400 mt-0.5">Database ID: #{sub.id}</p>
                                          </div>
                                      </div>
                                      
                                      <div className="flex items-center gap-6 ml-12 sm:ml-0">
                                          <div className="text-right">
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Max</p>
                                              <p className="font-black text-blue-700">{sub.max_marks}</p>
                                          </div>
                                          <div className="text-right">
                                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Min</p>
                                              <p className="font-black text-red-600">{sub.min_marks}</p>
                                          </div>
                                          <button onClick={() => deleteSubject(sub.id)} className="w-8 h-8 rounded-lg bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors flex items-center justify-center ml-2">✕</button>
                                      </div>
                                  </div>
                              ))}
                              
                              <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-center px-4">
                                  <span className="text-sm font-bold text-slate-500 uppercase tracking-widest">Course Total Base</span>
                                  <div className="text-right">
                                      <span className="text-2xl font-black text-slate-900">{subjects.reduce((sum, sub) => sum + parseFloat(sub.max_marks), 0)}</span>
                                      <span className="text-xs font-bold text-slate-400 ml-1">Marks</span>
                                  </div>
                              </div>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}