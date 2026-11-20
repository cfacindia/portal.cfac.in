"use client";
import React, { useState, useEffect } from 'react';

export default function AdminEventsManager() {
  const [events, setEvents] = useState([]);
  const [schools, setSchools] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedSchools, setSelectedSchools] = useState(['ALL']);

  const [formData, setFormData] = useState({
    id: null, title: '', start_date: '', end_date: '', venue: '', time: '', description: '', status: 'Active', publisher: 'CFAC'
  });

  useEffect(() => { fetchEvents(); fetchSchools(); }, []);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/events');
      if (res.ok) setEvents(await res.json());
    } catch (err) {} finally { setLoading(false); }
  };

  const fetchSchools = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/schools');
      if (res.ok) setSchools(await res.json());
    } catch (err) {}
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
      setFormData({ id: null, title: '', start_date: '', end_date: '', venue: '', time: '', description: '', status: 'Active', publisher: 'CFAC' });
      setSelectedSchools(['ALL']); setSelectedFile(null); setIsEditing(false); setShowForm(true); setIsDropdownOpen(false);
  };

  const openEditForm = (event) => {
      let parsedSchools = ['ALL'];
      try { parsedSchools = JSON.parse(event.target_school); } catch(e) {}
      setFormData({
          id: event.id, title: event.title, start_date: event.start_date.split('T')[0], end_date: event.end_date.split('T')[0],
          venue: event.venue, time: event.time, description: event.description, status: event.status, publisher: event.publisher || 'CFAC'
      });
      setSelectedSchools(parsedSchools); setSelectedFile(null); setIsEditing(true); setShowForm(true); setIsDropdownOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    const data = new FormData();
    Object.keys(formData).forEach(key => { if(formData[key] !== null) data.append(key, formData[key]) });
    data.append('target_schools', JSON.stringify(selectedSchools)); 
    if (selectedFile) data.append('lesson_file', selectedFile);

    const url = isEditing ? `http://localhost:5000/api/events/${formData.id}` : 'http://localhost:5000/api/events';
    const method = isEditing ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, { method, body: data });
      if (res.ok) { fetchEvents(); setShowForm(false); } else { alert("Failed to save event."); }
    } catch (err) { alert("Network error."); } finally { setUploading(false); }
  };

  const updateStatus = async (id, currentStatus) => {
      const newStatus = currentStatus === 'Active' ? 'Completed' : 'Active';
      await fetch(`http://localhost:5000/api/events/${id}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: newStatus }) });
      fetchEvents();
  };

  const deleteEvent = async (id) => {
    if(!confirm("Delete this event entirely?")) return;
    await fetch(`http://localhost:5000/api/events/${id}`, { method: 'DELETE' });
    fetchEvents();
  };

  return (
    <div className="space-y-6 animate-fade-in pb-12 font-sans">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">News & Events Organizer</h2>
          <p className="text-sm text-slate-500 mt-1">Host central competitions or target specific branches.</p>
        </div>
        <button onClick={showForm ? () => setShowForm(false) : openNewForm} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-colors w-full md:w-auto">
          {showForm ? 'Cancel Form' : '+ Create New Event'}
        </button>
      </div>

      {showForm && (
          <div className="bg-white rounded-3xl shadow-xl overflow-visible border border-slate-200 p-6 md:p-8">
              <h3 className="text-xl font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">{isEditing ? 'Edit Event' : 'Event Details'}</h3>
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
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 block">Target Audience</label>
                      <div onClick={() => setIsDropdownOpen(!isDropdownOpen)} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold cursor-pointer flex justify-between items-center transition-colors hover:bg-slate-100">
                          <span className={selectedSchools.includes('ALL') ? 'text-amber-700' : 'text-blue-700'}>{selectedSchools.includes('ALL') ? '🌟 All Schools (Central Event)' : `🏫 Specific Branches Selected (${selectedSchools.length})`}</span>
                          <span className={`text-slate-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`}>▼</span>
                      </div>
                      {isDropdownOpen && (
                          <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-2xl max-h-72 overflow-y-auto">
                              <div className="p-2 border-b border-slate-100 sticky top-0 bg-white z-10">
                                  <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-amber-50 cursor-pointer transition-colors"><input type="checkbox" checked={selectedSchools.includes('ALL')} onChange={() => toggleSchool('ALL')} className="w-5 h-5 accent-amber-500 rounded cursor-pointer" /><span className="font-bold text-amber-800">🌟 All Schools (Central Event)</span></label>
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
                      <div className="md:col-span-2"><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Event Title</label><input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" /></div>
                      <div><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Start Date</label><input required type="date" value={formData.start_date} onChange={e => setFormData({...formData, start_date: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" /></div>
                      <div><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">End Date</label><input required type="date" value={formData.end_date} onChange={e => setFormData({...formData, end_date: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" /></div>
                      <div><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Venue / Location</label><input required type="text" value={formData.venue} onChange={e => setFormData({...formData, venue: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" /></div>
                      <div><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Time</label><input required type="text" value={formData.time} onChange={e => setFormData({...formData, time: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" /></div>
                  </div>
                  <div className="relative z-10"><label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Detailed Description</label><textarea required rows="6" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="w-full mt-2 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"></textarea></div>
                  <div className="border-2 border-dashed border-blue-200 rounded-2xl p-8 text-center bg-blue-50/50 hover:bg-blue-50 transition-colors relative z-10"><div className="text-4xl mb-3">🖼️</div><p className="text-sm font-bold text-slate-700 mb-2">{isEditing ? 'Update Event Banner (Optional)' : 'Upload Event Banner (Optional)'}</p><input type="file" accept="image/*" onChange={e => setSelectedFile(e.target.files[0])} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 cursor-pointer max-w-sm mx-auto" /></div>
                  <button type="submit" disabled={uploading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-1 text-lg disabled:opacity-50 relative z-10">{uploading ? 'Saving...' : (isEditing ? 'Update Event Details' : 'Publish Event')}</button>
              </form>
          </div>
      )}

      <div className="grid grid-cols-1 gap-6">
          {events.map(event => {
              const isAutoCompleted = new Date(event.end_date) < new Date(new Date().setHours(0,0,0,0));
              const isTrulyCompleted = event.status === 'Completed' || isAutoCompleted;
              const imgUrl = event.image_url ? `http://localhost:5000/api${event.image_url}` : null;

              return (
                  <div key={event.id} className={`bg-white rounded-2xl shadow-sm border ${isTrulyCompleted ? 'border-gray-200 opacity-80' : 'border-slate-100'} flex flex-col lg:flex-row overflow-hidden hover:shadow-md transition-shadow`}>
                      {imgUrl ? (
                          <div className="w-full lg:w-72 h-48 lg:h-auto bg-gray-900 flex-shrink-0 relative overflow-hidden border-r border-slate-100"><img src={imgUrl} alt="Event" className={`w-full h-full object-cover absolute inset-0 ${isTrulyCompleted ? 'grayscale opacity-80' : ''}`} /></div>
                      ) : (<div className="w-full lg:w-72 h-48 lg:h-auto bg-blue-50 border-r border-blue-100 flex items-center justify-center flex-shrink-0"><span className="text-5xl opacity-50">🗓️</span></div>)}
                      <div className="p-6 md:p-8 flex-1 flex flex-col">
                          <div>
                              <div className="flex flex-wrap gap-2 mb-3">
                                  <span className="text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest bg-indigo-50 text-indigo-700 border border-indigo-100">✍️ Sender: {event.publisher}</span>
                                  <span className={`text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest ${isTrulyCompleted ? 'bg-gray-100 text-gray-500' : 'bg-emerald-100 text-emerald-700'}`}>{isTrulyCompleted ? 'Completed' : 'Active'}</span>
                              </div>
                              <h3 className={`text-2xl font-black leading-tight mb-4 ${isTrulyCompleted ? 'text-gray-600' : 'text-slate-900'}`}>{event.title}</h3>
                              <p className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap bg-slate-50 p-4 rounded-xl border border-slate-100">{event.description}</p>
                          </div>
                          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                              <button onClick={() => updateStatus(event.id, event.status)} className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors border ${isTrulyCompleted ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}>{isTrulyCompleted ? 'Mark as Active' : 'Mark as Done'}</button>
                              <button onClick={() => openEditForm(event)} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-bold text-sm">Edit Details</button>
                              <button onClick={() => deleteEvent(event.id)} className="text-red-500 hover:bg-red-50 px-4 py-2 rounded-lg font-bold text-sm">Delete</button>
                          </div>
                      </div>
                  </div>
              );
          })}
      </div>
    </div>
  );
}