"use client";
import React, { useState, useEffect } from 'react';

export default function AdminDownloadHub() {
  const [files, setFiles] = useState([]);
  const [schools, setSchools] = useState([]);
  const [dbStreams, setDbStreams] = useState([]); 
  
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  // Dropdown Toggles
  const [isSchoolOpen, setIsSchoolOpen] = useState(false);
  const [isStreamOpen, setIsStreamOpen] = useState(false);
  const [isCourseOpen, setIsCourseOpen] = useState(false);

  // Targeting States
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);
  const [selectedStreams, setSelectedStreams] = useState(['ALL']);
  const [selectedCourses, setSelectedCourses] = useState(['ALL']);

  const [formData, setFormData] = useState({ id: null, title: '', category: 'Study Material', publisher: 'CFAC' });

  useEffect(() => { 
      fetchDownloads(); fetchSchools(); fetchStreams();
  }, []);

  const fetchDownloads = async () => {
      setLoading(true);
      try { const res = await fetch('http://localhost:5000/api/downloads'); if (res.ok) setFiles(await res.json()); } 
      catch (err) {} finally { setLoading(false); }
  };

  const fetchSchools = async () => {
      try { const res = await fetch('http://localhost:5000/api/schools'); if (res.ok) setSchools(await res.json()); } catch (err) {}
  };

  const fetchStreams = async () => {
      try { const res = await fetch('http://localhost:5000/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (err) {}
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = [...new Set(dbStreams.filter(s => selectedStreams.includes('ALL') || selectedStreams.includes(s.category)).map(s => s.name))];

  const toggleSelection = (item, selectedArray, setArray, isStreamToggle = false) => {
      if (item === 'ALL') {
          setArray(['ALL']);
          if (isStreamToggle) setSelectedCourses(['ALL']);
      } else {
          let current = selectedArray.filter(i => i !== 'ALL');
          if (current.includes(item)) current = current.filter(c => c !== item);
          else current.push(item);
          
          if (current.length === 0) {
              setArray(['ALL']);
              if (isStreamToggle) setSelectedCourses(['ALL']);
          } else {
              setArray(current);
              if (isStreamToggle && !selectedCourses.includes('ALL')) {
                  const validCourses = dbStreams.filter(s => current.includes(s.category)).map(s => s.name);
                  const nextCourses = selectedCourses.filter(c => validCourses.includes(c));
                  setSelectedCourses(nextCourses.length ? nextCourses : ['ALL']);
              }
          }
      }
  };

  const openNewForm = () => {
      setFormData({ id: null, title: '', category: 'Study Material', publisher: 'CFAC' });
      setSelectedSchools(['ALL']); setSelectedStreams(['ALL']); setSelectedCourses(['ALL']);
      setSelectedFile(null); setIsEditing(false); setShowForm(true);
  };

  const openEditForm = (file) => {
      let tSchools = ['ALL']; let tStreams = ['ALL']; let tCourses = ['ALL'];
      try { tSchools = JSON.parse(file.target_school); } catch(e){}
      try { tStreams = JSON.parse(file.target_stream); } catch(e){}
      try { tCourses = JSON.parse(file.target_course); } catch(e){}

      setFormData({ id: file.id, title: file.title, category: file.category, publisher: file.publisher || 'CFAC' });
      setSelectedSchools(tSchools); setSelectedStreams(tStreams); setSelectedCourses(tCourses);
      setSelectedFile(null); setIsEditing(true); setShowForm(true);
      setIsSchoolOpen(false); setIsStreamOpen(false); setIsCourseOpen(false);
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      if (!isEditing && !selectedFile) return alert("Please select a file to upload.");
      setUploading(true);
      
      const data = new FormData();
      data.append('title', formData.title);
      data.append('category', formData.category);
      data.append('publisher', formData.publisher);
      data.append('target_schools', JSON.stringify(selectedSchools));
      data.append('target_streams', JSON.stringify(selectedStreams));
      data.append('target_courses', JSON.stringify(selectedCourses));
      if (selectedFile) data.append('lesson_file', selectedFile);

      const url = isEditing ? `http://localhost:5000/api/downloads/${formData.id}` : 'http://localhost:5000/api/downloads';
      const method = isEditing ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, { method: method, body: data });
          if (res.ok) {
              fetchDownloads(); setShowForm(false); setSelectedFile(null);
          } else { 
              const errData = await res.json();
              alert(`Failed: ${errData.error}`); 
          }
      } catch (err) { alert("Network error during upload."); } finally { setUploading(false); }
  };

  const deleteDownload = async (id) => {
      if(!confirm("Delete this resource?")) return;
      await fetch(`http://localhost:5000/api/downloads/${id}`, { method: 'DELETE' });
      fetchDownloads();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12 font-sans">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Resource Download Center</h2>
          <p className="text-sm text-slate-500 mt-1">Upload targeted study materials for specific schools, streams, or courses.</p>
        </div>
        <button onClick={showForm ? () => setShowForm(false) : openNewForm} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-colors w-full md:w-auto">
          {showForm ? 'Cancel Upload' : '+ Upload Targeted Resource'}
        </button>
      </div>

      {showForm && (
          <div className="bg-white rounded-3xl shadow-xl overflow-visible border border-slate-200 p-6 md:p-8 relative z-50">
              <h3 className="text-xl font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">{isEditing ? 'Edit Document Settings' : 'Targeted File Uploader'}</h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                  
                  <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 block">Publish As (Sender Identity)</label>
                      <div className="flex flex-wrap gap-4">
                          <label className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.publisher === 'CFAC' ? 'bg-blue-50 border-blue-500' : 'bg-white border-transparent hover:border-slate-300'}`}>
                              <input type="radio" name="publisher" value="CFAC" checked={formData.publisher === 'CFAC'} onChange={e => setFormData({...formData, publisher: e.target.value})} className="w-5 h-5 accent-blue-600" />
                              <span className="text-sm font-black text-slate-800">CFAC, New Delhi</span>
                          </label>
                          <label className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.publisher === 'School' ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-transparent hover:border-slate-300'}`}>
                              <input type="radio" name="publisher" value="School" checked={formData.publisher === 'School'} onChange={e => setFormData({...formData, publisher: e.target.value})} className="w-5 h-5 accent-emerald-600" />
                              <span className="text-sm font-black text-slate-800">Local School Admin</span>
                          </label>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      <div className="relative">
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Target Schools</label>
                          <div onClick={() => { setIsSchoolOpen(!isSchoolOpen); setIsStreamOpen(false); setIsCourseOpen(false); }} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold cursor-pointer flex justify-between items-center text-sm">
                              <span className={selectedSchools.includes('ALL') ? 'text-slate-700' : 'text-blue-700'}>{selectedSchools.includes('ALL') ? '🌍 All Schools' : `🏫 ${selectedSchools.length} Selected`}</span>
                              <span className="text-slate-400">▼</span>
                          </div>
                          {isSchoolOpen && (
                              <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                  <div className="p-2 border-b border-slate-100 sticky top-0 bg-white"><label className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={selectedSchools.includes('ALL')} onChange={() => toggleSelection('ALL', selectedSchools, setSelectedSchools)} className="w-4 h-4 accent-blue-600" /><span className="font-bold text-slate-800 text-sm">🌍 All Schools</span></label></div>
                                  <div className="p-2">{schools.map(sch => (<label key={sch.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={!selectedSchools.includes('ALL') && selectedSchools.includes(sch.code)} onChange={() => toggleSelection(sch.code, selectedSchools, setSelectedSchools)} className="w-4 h-4 accent-blue-600" /><span className="font-bold text-slate-600 text-xs">🏫 {sch.name}</span></label>))}</div>
                              </div>
                          )}
                      </div>

                      <div className="relative">
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Target Stream</label>
                          <div onClick={() => { setIsStreamOpen(!isStreamOpen); setIsSchoolOpen(false); setIsCourseOpen(false); }} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold cursor-pointer flex justify-between items-center text-sm">
                              <span className={selectedStreams.includes('ALL') ? 'text-slate-700' : 'text-purple-700'}>{selectedStreams.includes('ALL') ? '📚 All Streams' : `🎨 ${selectedStreams.length} Selected`}</span>
                              <span className="text-slate-400">▼</span>
                          </div>
                          {isStreamOpen && (
                              <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                  <div className="p-2 border-b border-slate-100 sticky top-0 bg-white"><label className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={selectedStreams.includes('ALL')} onChange={() => toggleSelection('ALL', selectedStreams, setSelectedStreams, true)} className="w-4 h-4 accent-purple-600" /><span className="font-bold text-slate-800 text-sm">📚 All Streams</span></label></div>
                                  <div className="p-2">{uniqueStreams.map(str => (<label key={str} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={!selectedStreams.includes('ALL') && selectedStreams.includes(str)} onChange={() => toggleSelection(str, selectedStreams, setSelectedStreams, true)} className="w-4 h-4 accent-purple-600" /><span className="font-bold text-slate-600 text-xs">🎨 {str}</span></label>))}</div>
                              </div>
                          )}
                      </div>

                      <div className="relative">
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Target Course / Grade</label>
                          <div onClick={() => { setIsCourseOpen(!isCourseOpen); setIsSchoolOpen(false); setIsStreamOpen(false); }} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-bold cursor-pointer flex justify-between items-center text-sm">
                              <span className={selectedCourses.includes('ALL') ? 'text-slate-700' : 'text-emerald-700'}>{selectedCourses.includes('ALL') ? '🎓 All Courses' : `🎯 ${selectedCourses.length} Selected`}</span>
                              <span className="text-slate-400">▼</span>
                          </div>
                          {isCourseOpen && (
                              <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-60 overflow-y-auto">
                                  <div className="p-2 border-b border-slate-100 sticky top-0 bg-white"><label className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={selectedCourses.includes('ALL')} onChange={() => toggleSelection('ALL', selectedCourses, setSelectedCourses)} className="w-4 h-4 accent-emerald-600" /><span className="font-bold text-slate-800 text-sm">🎓 All Available Courses</span></label></div>
                                  <div className="p-2">{availableCourses.map(crs => (<label key={crs} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 cursor-pointer"><input type="checkbox" checked={!selectedCourses.includes('ALL') && selectedCourses.includes(crs)} onChange={() => toggleSelection(crs, selectedCourses, setSelectedCourses)} className="w-4 h-4 accent-emerald-600" /><span className="font-bold text-slate-600 text-xs">🎯 {crs}</span></label>))}</div>
                              </div>
                          )}
                      </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                      <div><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Document Title</label><input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" /></div>
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Category</label>
                          <select value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold">
                              <option value="Study Material">📚 Study Material</option><option value="Syllabus PDF">📋 Syllabus PDF</option><option value="Official Form">📝 Official Form</option><option value="Event Circular">🎪 Event Circular</option>
                          </select>
                      </div>
                  </div>
                  <div className="border-2 border-dashed border-blue-300 rounded-2xl p-10 text-center bg-blue-50/50 hover:bg-blue-50 transition-colors relative z-10">
                      <div className="text-5xl mb-4">📄</div>
                      <p className="text-base font-bold text-slate-700 mb-3">{isEditing ? 'Upload Replacement File (Optional)' : 'Select a Document to Upload'}</p>
                      <p className="text-xs text-slate-500 mb-4">Supported: PDF, DOC, DOCX, XLS, PPT, Images (Max 15MB)</p>
                      <input type={isEditing ? "file" : "file"} required={!isEditing} onChange={(e) => setSelectedFile(e.target.files[0])} className="block w-full text-sm text-slate-500 file:mr-4 file:py-3 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 cursor-pointer max-w-sm mx-auto" />
                  </div>
                  <button type="submit" disabled={uploading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-1 disabled:opacity-50 text-lg relative z-10">
                      {uploading ? 'Processing securely...' : (isEditing ? 'Update Document Settings' : 'Save & Distribute Resource')}
                  </button>
              </form>
          </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden relative z-10">
          <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse whitespace-nowrap">
                  <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                          <th className="p-5 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Document Info</th>
                          <th className="p-5 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Target Audience</th>
                          <th className="p-5 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest">Date Uploaded</th>
                          <th className="p-5 text-[11px] font-extrabold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                      {files.map(file => {
                          let tSchools = ['ALL']; let tStreams = ['ALL']; let tCourses = ['ALL'];
                          try { tSchools = JSON.parse(file.target_school); } catch(e){}
                          try { tStreams = JSON.parse(file.target_stream); } catch(e){}
                          try { tCourses = JSON.parse(file.target_course); } catch(e){}

                          return (
                          <tr key={file.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-5">
                                  <p className="font-bold text-slate-900 text-base">{file.title}</p>
                                  <div className="flex gap-2 mt-1 items-center">
                                      <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold rounded-lg">{file.category}</span>
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[9px] font-black rounded uppercase tracking-widest">✍️ {file.publisher || 'CFAC'}</span>
                                  </div>
                              </td>
                              <td className="p-5">
                                  <div className="flex flex-col gap-2">
                                      <div className="flex items-start flex-col gap-1">
                                          {tSchools.includes('ALL') ? (
                                              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">🌍 All Schools</span>
                                          ) : (
                                              <div className="flex flex-wrap gap-1 mt-1">
                                                  {tSchools.map(code => {
                                                      const sch = schools.find(s => s.code === code);
                                                      return <span key={code} className="bg-blue-50 border border-blue-100 text-blue-700 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest flex items-center gap-1">🏫 {sch ? sch.name : code}</span>
                                                  })}
                                              </div>
                                          )}
                                      </div>
                                      <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">
                                          {tStreams.includes('ALL') && tCourses.includes('ALL') ? '🎓 Global Access' : `🎯 Targeted Material`}
                                      </span>
                                  </div>
                              </td>
                              <td className="p-5 text-sm font-medium text-slate-600">{new Date(file.created_at).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</td>
                              <td className="p-5 text-right">
                                  <button onClick={() => openEditForm(file)} className="text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors font-bold text-sm mr-2">Edit</button>
                                  <button onClick={() => deleteDownload(file.id)} className="text-red-500 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors font-bold text-sm">Delete</button>
                              </td>
                          </tr>
                      )})}
                  </tbody>
              </table>
          </div>
      </div>
    </div>
  );
}