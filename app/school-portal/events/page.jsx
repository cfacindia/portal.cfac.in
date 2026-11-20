"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolEventsManager() {
    const [school, setSchool] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); // 'HQ' or 'MINE'
    const [showForm, setShowForm] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    
    const [formData, setFormData] = useState({
        title: '',
        start_date: '',
        end_date: '',
        venue: '',
        time: '',
        description: ''
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        fetchEvents(parsedSchool);
    }, []);

    // BULLETPROOF OMNI-PARSER
    const getTargets = (n) => {
        try {
            let t = n.target_school || n.target_schools || n.school_code || 'ALL';
            let str = String(t).toUpperCase();
            str = str.replace(/[\[\]"']/g, ''); 
            return str.split(',').map(s => s.trim());
        } catch (e) {
            return ['ALL'];
        }
    };

    const fetchEvents = async (currentSchool) => {
        setLoading(true);
        try {
            // CACHE BUSTER
            const res = await fetch(`http://localhost:5000/api/events?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedEvents = Array.isArray(data) ? data.filter(event => {
                    const targets = getTargets(event);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                // Sort by date closest to today
                isolatedEvents.sort((a, b) => new Date(b.created_at || b.start_date) - new Date(a.created_at || a.start_date));
                setEvents(isolatedEvents);
            }
        } catch (error) {
            console.error("Failed to fetch events.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setUploading(true);

        const data = new FormData();
        data.append('title', formData.title);
        data.append('start_date', formData.start_date);
        data.append('end_date', formData.end_date);
        data.append('venue', formData.venue);
        data.append('time', formData.time);
        data.append('description', formData.description);
        data.append('status', 'Active');
        
        // Using Real Name ensures it cleanly sorts into the "My Events" tab!
        data.append('publisher', school.name); 
        
        // API ALIGNMENT: Super Admin uses `target_schools`, database uses `target_school`. Let's feed it correctly!
        data.append('target_schools', JSON.stringify([school.code])); 
        data.append('target_school', JSON.stringify([school.code])); 
        
        // API ALIGNMENT: Super Admin attaches images via the `lesson_file` key!
        if (selectedFile) data.append('lesson_file', selectedFile);

        try {
            const res = await fetch('http://localhost:5000/api/events', {
                method: 'POST',
                body: data
            });

            if (res.ok) {
                fetchEvents(school);
                setShowForm(false);
                setFormData({ title: '', start_date: '', end_date: '', venue: '', time: '', description: '' });
                setSelectedFile(null);
                setActiveTab('MINE'); 
            } else {
                const errData = await res.text();
                console.error("API Rejected:", errData);
                alert("Failed to publish event. Please check your inputs or image size.");
            }
        } catch (err) { 
            alert("Network error."); 
        } finally { 
            setUploading(false); 
        }
    };

    const updateStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'Active' ? 'Completed' : 'Active';
        try {
            await fetch(`http://localhost:5000/api/events/${id}/status`, { 
                method: 'PUT', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ status: newStatus }) 
            });
            fetchEvents(school);
        } catch(e) { alert("Failed to update status."); }
    };

    const deleteEvent = async (id) => {
        if(!window.confirm("Delete this event entirely? It will be removed from your students' portal.")) return;
        try {
            await fetch(`http://localhost:5000/api/events/${id}`, { method: 'DELETE' });
            fetchEvents(school);
        } catch(e) { alert("Failed to delete event."); }
    };

    // =======================================================================
    // SMART TAB FILTERING
    // =======================================================================
    const isMyEvent = (e) => {
        const pub = (e.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        return pub === myName && myName !== '';
    };

    const hqEvents = events.filter(e => !isMyEvent(e));
    const myEvents = events.filter(e => isMyEvent(e));
    const displayEvents = activeTab === 'HQ' ? hqEvents : myEvents;

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse text-lg">Loading Event Data...</div>;

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
            
            {/* Header Banner */}
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">🗓️</span> News & Events Organizer
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Host local school events or track centralized events from CFAC HQ.</p>
                </div>
                {!showForm && (
                    <button onClick={() => setShowForm(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2">
                        <span>➕</span> Create New Event
                    </button>
                )}
            </div>

            {/* Creation Form Modal */}
            {showForm && (
                <div className="bg-emerald-50/50 p-6 md:p-8 rounded-3xl shadow-inner border border-emerald-200 animate-fade-in">
                    <div className="flex justify-between items-center mb-6 border-b border-emerald-100 pb-4">
                        <div>
                            <h3 className="text-xl font-black text-slate-800">Publish Local Event</h3>
                            <p className="text-sm text-slate-500">This event will be visible exclusively to students of <strong className="text-emerald-700">{school.name}</strong>.</p>
                        </div>
                        <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-red-500 font-bold text-xl">✕</button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-6">
                        
                        <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Event Title <span className="text-red-500">*</span></label>
                            <input required type="text" name="title" value={formData.title} onChange={handleInputChange} placeholder="e.g. Annual Art Exhibition 2025" className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-800 shadow-sm" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Start Date <span className="text-red-500">*</span></label>
                                <input required type="date" name="start_date" value={formData.start_date} onChange={handleInputChange} className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700 shadow-sm" />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">End Date <span className="text-red-500">*</span></label>
                                <input required type="date" name="end_date" value={formData.end_date} onChange={handleInputChange} className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700 shadow-sm" />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Venue <span className="text-red-500">*</span></label>
                                <input required type="text" name="venue" value={formData.venue} onChange={handleInputChange} placeholder="e.g. Main Auditorium" className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700 shadow-sm" />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Time <span className="text-red-500">*</span></label>
                                <input required type="text" name="time" value={formData.time} onChange={handleInputChange} placeholder="e.g. 10:00 AM - 04:00 PM" className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold text-slate-700 shadow-sm" />
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Detailed Description <span className="text-red-500">*</span></label>
                            <textarea required name="description" value={formData.description} onChange={handleInputChange} rows="4" placeholder="Describe the event, rules, or requirements..." className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-slate-700 shadow-sm resize-y"></textarea>
                        </div>

                        <div className="border-2 border-dashed border-emerald-200 rounded-2xl p-8 text-center bg-white hover:bg-emerald-50 transition-colors">
                            <div className="text-4xl mb-3">🖼️</div>
                            <p className="text-sm font-bold text-slate-700 mb-2">Upload Event Banner Image (Optional)</p>
                            <input type="file" accept="image/*" onChange={(e) => setSelectedFile(e.target.files[0])} className="block w-full text-sm text-slate-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-emerald-100 file:text-emerald-700 hover:file:bg-emerald-200 cursor-pointer max-w-sm mx-auto" />
                        </div>

                        <div className="flex justify-end pt-2">
                            <button type="submit" disabled={uploading} className="bg-emerald-600 hover:bg-emerald-700 text-white font-black px-10 py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50">
                                {uploading ? 'Publishing Event...' : `🚀 Publish Event as ${school.name}`}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex gap-4 border-b border-slate-200">
                <button onClick={() => setActiveTab('HQ')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'HQ' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">🏛️ CFAC Central Events</span>
                    {activeTab === 'HQ' && <span className="absolute bottom-0 left-0 w-full h-1 bg-emerald-600 rounded-t-full"></span>}
                </button>
                <button onClick={() => setActiveTab('MINE')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'MINE' ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">🏫 Local School Events</span>
                    {activeTab === 'MINE' && <span className="absolute bottom-0 left-0 w-full h-1 bg-emerald-600 rounded-t-full"></span>}
                </button>
            </div>

            {/* Events List */}
            <div className="grid grid-cols-1 gap-6">
                {displayEvents.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 border-dashed p-16 rounded-3xl text-center">
                        <span className="text-5xl opacity-50 block mb-4">🗓️</span>
                        <h3 className="text-lg font-black text-slate-700">No Events Found</h3>
                        <p className="text-slate-500 mt-1">
                            {activeTab === 'HQ' ? "No central events have been assigned to your school." : "You haven't hosted any local school events yet."}
                        </p>
                    </div>
                ) : (
                    displayEvents.map((event) => {
                        const today = new Date(new Date().setHours(0,0,0,0));
                        const isAutoCompleted = new Date(event.end_date) < today;
                        const isTrulyCompleted = event.status === 'Completed' || isAutoCompleted;
                        const imgUrl = event.image_url ? `http://localhost:5000/api${event.image_url}` : null;
                        const sDate = new Date(event.start_date);

                        return (
                            <div key={event.id} className={`bg-white rounded-2xl shadow-sm border ${isTrulyCompleted ? 'border-slate-200 opacity-80' : 'border-slate-100'} flex flex-col lg:flex-row overflow-hidden hover:shadow-md transition-all`}>
                                
                                {imgUrl ? (
                                    <div className="w-full lg:w-72 h-56 lg:h-auto bg-slate-900 flex-shrink-0 relative overflow-hidden border-r border-slate-100">
                                        <img src={imgUrl} alt="Event" className={`w-full h-full object-cover absolute inset-0 ${isTrulyCompleted ? 'grayscale opacity-80' : ''}`} />
                                    </div>
                                ) : (
                                    <div className="w-full lg:w-72 h-48 lg:h-auto bg-emerald-50 border-r border-emerald-100 flex items-center justify-center flex-shrink-0">
                                        <span className="text-5xl opacity-50">🗓️</span>
                                    </div>
                                )}
                                
                                <div className="p-6 md:p-8 flex-1 flex flex-col">
                                    <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                                        
                                        {/* Smart Label Engine */}
                                        <span className="bg-slate-100 text-slate-700 text-[10px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest border border-slate-200 shadow-sm flex items-center gap-1.5">
                                            {activeTab === 'HQ' ? (
                                                <>🏛️ Published By: {event.publisher === 'School' ? 'CFAC HQ (Local Scope)' : (event.publisher || 'CFAC HQ')}</>
                                            ) : (
                                                <>🏫 Published By: {school.name}</>
                                            )}
                                        </span>
                                        
                                        <div className="flex items-center gap-4 text-right">
                                            <span className={`text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest shadow-sm ${isTrulyCompleted ? 'bg-slate-100 text-slate-500 border border-slate-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'}`}>
                                                {isTrulyCompleted ? 'Completed' : 'Active'}
                                            </span>
                                            <div className="text-right border-l border-slate-200 pl-4">
                                                <p className={`text-[10px] font-bold uppercase tracking-widest ${isTrulyCompleted ? 'text-slate-400' : 'text-red-500'}`}>{sDate.toLocaleDateString('en-IN', { month: 'short' })}</p>
                                                <p className={`text-2xl font-black leading-none ${isTrulyCompleted ? 'text-slate-500' : 'text-slate-900'}`}>{sDate.toLocaleDateString('en-IN', { day: '2-digit' })}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <h3 className={`text-2xl font-black leading-tight mb-4 ${isTrulyCompleted ? 'text-slate-600' : 'text-slate-900'}`}>{event.title}</h3>
                                    
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                        <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                            <span className={`text-xl ${isTrulyCompleted ? 'opacity-50' : ''}`}>📅</span>
                                            <div>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Duration</p>
                                                <p className={`font-bold text-sm ${isTrulyCompleted ? 'text-slate-500' : 'text-slate-800'}`}>{new Date(event.start_date).toLocaleDateString('en-IN', {day:'numeric', month:'short'})} - {new Date(event.end_date).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'})}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                            <span className={`text-xl ${isTrulyCompleted ? 'opacity-50' : ''}`}>📍</span>
                                            <div>
                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Location & Time</p>
                                                <p className={`font-bold text-sm ${isTrulyCompleted ? 'text-slate-500' : 'text-slate-800'}`}>{event.venue} ({event.time})</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-slate-100 pt-6 mt-auto">
                                        <p className={`leading-relaxed whitespace-pre-wrap text-[14px] ${isTrulyCompleted ? 'text-slate-500' : 'text-slate-700'}`}>{event.description}</p>
                                    </div>

                                    {/* LOCAL CONTROLS: Only allow status edits and deletion on THEIR OWN events */}
                                    {activeTab === 'MINE' && (
                                        <div className="mt-6 flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                            <button onClick={() => updateStatus(event.id, event.status)} className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors border shadow-sm ${isTrulyCompleted ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                                                {isTrulyCompleted ? 'Re-open Event' : 'Mark as Completed'}
                                            </button>
                                            <button onClick={() => deleteEvent(event.id)} className="bg-red-50 text-red-500 hover:bg-red-500 hover:text-white px-4 py-2 rounded-lg font-bold text-sm transition-colors shadow-sm">
                                                Delete Event
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

        </div>
    );
}