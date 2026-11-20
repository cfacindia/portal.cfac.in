"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolNoticeBoard() {
    const [school, setSchool] = useState(null);
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); 
    const [showForm, setShowForm] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        priority: 'Normal',
        audience: 'All',
        date_posted: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        fetchNotices(parsedSchool);
    }, []);

    // BULLETPROOF OMNI-PARSER: Decodes any format Super Admin uses safely
    const getTargets = (n) => {
        try {
            let t = n.target_schools || n.school_code || 'ALL';
            let str = String(t).toUpperCase();
            str = str.replace(/[\[\]"']/g, ''); // Strips out JSON brackets and quotes
            return str.split(',').map(s => s.trim());
        } catch (e) {
            return ['ALL'];
        }
    };

    const fetchNotices = async (currentSchool) => {
        try {
            // CACHE BUSTER: Forces the browser to grab the freshest data from the DB so new notices never "vanish"
            const res = await fetch(`http://localhost:5000/api/notices?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedNotices = Array.isArray(data) ? data.filter(notice => {
                    const targets = getTargets(notice);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                isolatedNotices.sort((a, b) => {
                    const dateA = a.created_at || a.date_posted;
                    const dateB = b.created_at || b.date_posted;
                    return new Date(dateB) - new Date(dateA);
                });
                
                setNotices(isolatedNotices);
            }
        } catch (error) {
            console.error("Failed to fetch notices.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);

        const payload = {
            title: formData.title,
            content: formData.content,
            date_posted: formData.date_posted,
            priority: formData.priority,
            audience: formData.audience,
            target_schools: JSON.stringify([school.code]), 
            school_code: school.code, 
            publisher: school.name, 
            posted_by: school.code // HIDDEN TRACKER: 100% guarantees it lands in "My Broadcasts" tab
        };

        try {
            const res = await fetch('http://localhost:5000/api/notices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setShowForm(false);
                setFormData({ title: '', content: '', priority: 'Normal', audience: 'All', date_posted: new Date().toISOString().split('T')[0] });
                fetchNotices(school);
                setActiveTab('MINE'); 
            } else {
                alert("Failed to publish notice.");
            }
        } catch (error) {
            alert("Network Error.");
        } finally {
            setFormLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this notice permanently? It will be removed from your students' portals.")) return;
        
        try {
            const res = await fetch(`http://localhost:5000/api/notices/${id}`, { method: 'DELETE' });
            if (res.ok) fetchNotices(school);
        } catch (error) {
            alert("Network error.");
        }
    };

    // =======================================================================
    // BULLETPROOF TAB FILTERING 
    // =======================================================================
    const isMyBroadcast = (n) => {
        // Trims hidden spaces and standardizes case to prevent matching errors
        const pub = (n.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        const postedBy = (n.posted_by || '').trim().toLowerCase();
        const myCode = (school?.code || '').trim().toLowerCase();

        if (pub === myName && myName !== '') return true;
        if (postedBy === myCode && myCode !== '') return true; // Uses the hidden tracker
        return false;
    };

    const hqNotices = notices.filter(n => !isMyBroadcast(n));
    const myNotices = notices.filter(n => isMyBroadcast(n));

    const displayNotices = activeTab === 'HQ' ? hqNotices : myNotices;

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse text-lg">Loading Communications...</div>;

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">📌</span> Notice Board
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Read updates from CFAC HQ and broadcast announcements.</p>
                </div>
                {!showForm && (
                    <button onClick={() => setShowForm(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2">
                        <span>📢</span> Create Broadcast
                    </button>
                )}
            </div>

            {showForm && (
                <div className="bg-blue-50/50 p-6 md:p-8 rounded-3xl shadow-inner border border-blue-200 animate-fade-in">
                    <div className="flex justify-between items-center mb-6 border-b border-blue-100 pb-4">
                        <div>
                            <h3 className="text-xl font-black text-slate-800">New Student Broadcast</h3>
                            <p className="text-sm text-slate-500">Visible to students of <strong className="text-blue-600">{school.name}</strong>.</p>
                        </div>
                        <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-red-500 font-bold text-xl">✕</button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Target Audience</label>
                                <select name="audience" value={formData.audience} onChange={handleInputChange} className="w-full mt-2 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-indigo-900 shadow-sm">
                                    <option value="All">🌍 Everyone (Students & Teachers)</option>
                                    <option value="Students">🧑‍🎓 Students Only</option>
                                    <option value="Teachers">👨‍🏫 Teachers Only</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest">Priority Level</label>
                                <select name="priority" value={formData.priority} onChange={handleInputChange} className="w-full mt-2 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold shadow-sm">
                                    <option value="Normal">Normal (Blue Info)</option>
                                    <option value="Important">Important (Orange Alert)</option>
                                    <option value="Urgent">Urgent (Red Warning)</option>
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
                            <div className="md:col-span-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Notice Title <span className="text-red-500">*</span></label>
                                <input required type="text" name="title" value={formData.title} onChange={handleInputChange} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-800 shadow-sm" />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Publish Date <span className="text-red-500">*</span></label>
                                <input required type="date" name="date_posted" value={formData.date_posted} onChange={handleInputChange} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700 shadow-sm" />
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Detailed Content <span className="text-red-500">*</span></label>
                            <textarea required name="content" value={formData.content} onChange={handleInputChange} rows="5" className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-700 shadow-sm resize-y"></textarea>
                        </div>

                        <div className="flex justify-end pt-2">
                            <button type="submit" disabled={formLoading} className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 py-3.5 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50">
                                {formLoading ? 'Publishing...' : `🚀 Publish as ${school.name}`}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="flex gap-4 border-b border-slate-200">
                <button onClick={() => setActiveTab('HQ')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'HQ' ? 'text-indigo-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">🏛️ CFAC HQ Updates</span>
                    {activeTab === 'HQ' && <span className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></span>}
                </button>
                <button onClick={() => setActiveTab('MINE')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'MINE' ? 'text-blue-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">📢 My Broadcasts</span>
                    {activeTab === 'MINE' && <span className="absolute bottom-0 left-0 w-full h-1 bg-blue-600 rounded-t-full"></span>}
                </button>
            </div>

            <div className="space-y-4">
                {displayNotices.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 border-dashed p-16 rounded-3xl text-center">
                        <span className="text-5xl opacity-50 block mb-4">📭</span>
                        <h3 className="text-lg font-black text-slate-700">No Notices Found</h3>
                    </div>
                ) : (
                    displayNotices.map((notice) => {
                        const isUrgent = notice.priority === 'Urgent';
                        const isImportant = notice.priority === 'Important';
                        const displayDate = notice.created_at || notice.date_posted || new Date().toISOString();

                        return (
                            <div key={notice.id} className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all hover:shadow-md ${isUrgent ? 'border-red-200' : isImportant ? 'border-orange-200' : 'border-slate-200'}`}>
                                <div className={`px-6 py-3 border-b flex justify-between items-center ${isUrgent ? 'bg-red-50 border-red-100' : isImportant ? 'bg-orange-50 border-orange-100' : 'bg-slate-50 border-slate-100'}`}>
                                    <div className="flex flex-wrap items-center gap-3">
                                        
                                        {activeTab === 'HQ' ? (
                                            <span className="bg-indigo-600 text-white text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1">
                                                {/* FIXED: Professional Terminology */}
                                                🏛️ {notice.publisher === 'School' ? 'CFAC HQ (Published as School)' : (notice.publisher || 'CFAC HQ')}
                                            </span>
                                        ) : (
                                            <span className="bg-blue-100 text-blue-700 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-widest flex items-center gap-1">
                                                📢 {school.name}
                                            </span>
                                        )}
                                        
                                        {notice.priority && notice.priority !== 'Normal' && <span className={`text-[9px] font-black px-3 py-1 rounded-md uppercase tracking-widest ${isUrgent ? 'bg-red-600 text-white' : 'bg-orange-500 text-white'}`}>{notice.priority}</span>}
                                        {notice.audience && <span className="text-[9px] font-black px-3 py-1 rounded-md uppercase tracking-widest bg-slate-200 text-slate-700">Audience: {notice.audience === 'All' ? '🌍 Everyone' : notice.audience}</span>}
                                        <span className="text-xs font-bold text-slate-500">{new Date(displayDate).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</span>
                                    </div>
                                    
                                    {activeTab === 'MINE' && (
                                        <button onClick={() => handleDelete(notice.id)} className="text-red-400 hover:text-red-600 p-1 bg-white rounded-lg border border-slate-200 hover:border-red-200 transition-colors shadow-sm shrink-0">🗑️ Delete</button>
                                    )}
                                </div>
                                <div className="p-6 md:p-8">
                                    <h3 className="text-xl md:text-2xl font-black text-slate-900 mb-4 tracking-tight">{notice.title}</h3>
                                    <div className="text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">{notice.content}</div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}