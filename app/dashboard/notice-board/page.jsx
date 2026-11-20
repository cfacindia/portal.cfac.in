"use client";
import React, { useState, useEffect } from 'react';

export default function AdminNoticeBoard() {
  const [notices, setNotices] = useState([]);
  const [schools, setSchools] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);

  const [formData, setFormData] = useState({ 
      title: '', content: '', priority: 'Normal', audience: 'All', publisher: 'CFAC' 
  });

  useEffect(() => { fetchNotices(); fetchSchools(); }, []);

  const fetchNotices = async () => {
      setLoading(true);
      try {
          const res = await fetch('http://localhost:5000/api/notices');
          if (res.ok) setNotices(await res.json());
      } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const fetchSchools = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/schools');
          if (res.ok) setSchools(await res.json());
      } catch (err) { console.error(err); }
  };

  const toggleSchool = (code) => {
      if (code === 'ALL') { setSelectedSchools(['ALL']); } else {
          let current = selectedSchools.filter(s => s !== 'ALL');
          if (current.includes(code)) current = current.filter(c => c !== code);
          else current.push(code);
          setSelectedSchools(current.length === 0 ? ['ALL'] : current);
      }
  };

  const openNewForm = () => {
      setFormData({ title: '', content: '', priority: 'Normal', audience: 'All', publisher: 'CFAC' });
      setSelectedSchools(['ALL']);
      setShowForm(true);
      setIsDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
      e.preventDefault();
      try {
          const payload = { ...formData, target_schools: JSON.stringify(selectedSchools) };
          const res = await fetch('http://localhost:5000/api/notices', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) { fetchNotices(); setShowForm(false); } 
          else alert("Failed to publish notice. Check server logs.");
      } catch (err) { alert("Network error. Could not publish notice."); }
  };

  const deleteNotice = async (id) => {
      if(!confirm("Delete this notice?")) return;
      await fetch(`http://localhost:5000/api/notices/${id}`, { method: 'DELETE' });
      fetchNotices();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12 font-sans">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Notice Board Management</h2>
          <p className="text-sm text-slate-500 mt-1">Broadcast targeted announcements with custom publisher identities.</p>
        </div>
        <button onClick={showForm ? () => setShowForm(false) : openNewForm} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-colors w-full md:w-auto">
          {showForm ? 'Cancel Draft' : '+ Draft New Notice'}
        </button>
      </div>

      {showForm && (
          <div className="bg-white rounded-3xl shadow-xl overflow-visible border border-slate-200 p-6 md:p-8">
              <h3 className="text-xl font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">Draft Targeted Announcement</h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                  
                  {/* PUBLISHER IDENTITY TOGGLE */}
                  <div className="relative z-10 bg-slate-50 p-5 rounded-2xl border border-slate-200">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 block">Publish As (Sender Identity)</label>
                      <div className="flex flex-wrap gap-4">
                          <label className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.publisher === 'CFAC' ? 'bg-blue-50 border-blue-500' : 'bg-white border-transparent hover:border-slate-300'}`}>
                              <input type="radio" name="publisher" value="CFAC" checked={formData.publisher === 'CFAC'} onChange={e => setFormData({...formData, publisher: e.target.value})} className="w-5 h-5 accent-blue-600" />
                              <span className="text-sm font-black text-slate-800">CFAC, New Delhi (Central Board)</span>
                          </label>
                          <label className={`flex items-center gap-2 p-3 rounded-xl border-2 cursor-pointer transition-all ${formData.publisher === 'School' ? 'bg-emerald-50 border-emerald-500' : 'bg-white border-transparent hover:border-slate-300'}`}>
                              <input type="radio" name="publisher" value="School" checked={formData.publisher === 'School'} onChange={e => setFormData({...formData, publisher: e.target.value})} className="w-5 h-5 accent-emerald-600" />
                              <span className="text-sm font-black text-slate-800">Local School Administration</span>
                          </label>
                      </div>
                  </div>

                  <div className="relative z-20">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 block">Target Schools</label>
                      <div onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold cursor-pointer flex justify-between items-center transition-colors hover:bg-slate-100">
                          <span className={selectedSchools.includes('ALL') ? 'text-amber-700' : 'text-blue-700'}>{selectedSchools.includes('ALL') ? '🌟 All Schools (Central Notice)' : `🏫 Specific Branches Selected (${selectedSchools.length})`}</span>
                          <span className={`text-slate-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}>▼</span>
                      </div>
                      {isDropdownOpen && (
                          <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto">
                              <div className="p-2 border-b border-slate-100 sticky top-0 bg-white z-10">
                                  <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-amber-50 cursor-pointer transition-colors"><input type="checkbox" checked={selectedSchools.includes('ALL')} onChange={() => toggleSchool('ALL')} className="w-5 h-5 accent-amber-500 rounded cursor-pointer" /><span className="font-bold text-amber-800">🌟 All Schools (Central Notice)</span></label>
                              </div>
                              <div className="p-2">
                                  {schools.map(sch => (
                                      <label key={sch.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-blue-50 cursor-pointer transition-colors"><input type="checkbox" checked={!selectedSchools.includes('ALL') && selectedSchools.includes(sch.code)} onChange={() => toggleSchool(sch.code)} className="w-5 h-5 accent-blue-600 rounded cursor-pointer" /><span className="font-bold text-slate-700">🏫 {sch.name} <span className="text-xs text-slate-400">({sch.code})</span></span></label>
                                  ))}
                              </div>
                          </div>
                      )}
                      {!selectedSchools.includes('ALL') && (
                          <div className="flex flex-wrap gap-2 mt-3">
                              {selectedSchools.map(code => {
                                  const sch = schools.find(s => s.code === code);
                                  return (<span key={code} className="bg-blue-50 border border-blue-100 text-blue-800 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-2 shadow-sm">{sch ? sch.name : code}<button type="button" onClick={() => toggleSchool(code)} className="text-blue-400 hover:text-red-500 ml-1 bg-white rounded-full w-4 h-4 flex items-center justify-center border border-blue-200">✕</button></span>);
                              })}
                          </div>
                      )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Target Audience</label>
                          <select value={formData.audience} onChange={e => setFormData({...formData, audience: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-indigo-900">
                              <option value="All">🌍 Everyone (Students & Teachers)</option>
                              <option value="Students">🧑‍🎓 Students Only</option>
                              <option value="Teachers">👨‍🏫 Teachers Only</option>
                          </select>
                      </div>
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Priority Level</label>
                          <select value={formData.priority} onChange={e => setFormData({...formData, priority: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold">
                              <option value="Normal">Normal (Blue Info)</option>
                              <option value="Important">Important (Orange Alert)</option>
                              <option value="Urgent">Urgent (Red Warning)</option>
                          </select>
                      </div>
                  </div>

                  <div className="relative z-10">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Notice Title</label>
                      <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" />
                  </div>
                  <div className="relative z-10">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Detailed Content</label>
                      <textarea required rows="5" value={formData.content} onChange={e => setFormData({...formData, content: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea>
                  </div>
                  <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-1 text-lg relative z-10">🚀 Publish Notice</button>
              </form>
          </div>
      )}

      <div className="grid grid-cols-1 gap-4">
          {loading ? <div className="text-center p-12 font-bold text-slate-400 animate-pulse">Loading notices...</div> : notices.map(notice => (
              <div key={notice.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row gap-6 items-start hover:shadow-md transition-shadow">
                  <div className="flex-1 w-full">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                          <span className={`text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest ${notice.priority === 'Urgent' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{notice.priority}</span>
                          <span className="text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-100">{notice.audience === 'All' ? '🌍 Everyone' : notice.audience}</span>
                          <span className="text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest bg-emerald-50 text-emerald-700 border border-emerald-100">✍️ Sender: {notice.publisher}</span>
                          <span className="text-xs text-slate-400 font-bold ml-auto">{new Date(notice.created_at).toLocaleDateString('en-IN', {month:'short', day:'numeric', year:'numeric'})}</span>
                      </div>
                      <h4 className="text-xl font-black text-slate-900 mb-2">{notice.title}</h4>
                      <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-wrap">{notice.content}</p>
                  </div>
                  <button onClick={() => deleteNotice(notice.id)} className="w-full md:w-auto text-red-500 hover:bg-red-50 px-4 py-2 rounded-lg transition-colors font-bold text-sm shrink-0 border border-transparent hover:border-red-200">Delete Notice</button>
              </div>
          ))}
      </div>
    </div>
  );
}