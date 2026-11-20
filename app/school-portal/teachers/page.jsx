"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { FaSearch, FaFilter } from 'react-icons/fa';

export default function TeacherRegistry() {
    const [school, setSchool] = useState(null);
    const [teachers, setTeachers] = useState([]);
    
    // Grouped Streams & Courses from Database
    const [groupedCourses, setGroupedCourses] = useState({});
    
    // UI States
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formMode, setFormMode] = useState('add');
    const [editId, setEditId] = useState(null);

    // Modal States
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [createdCredentials, setCreatedCredentials] = useState(null);

    // Search & Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStream, setFilterStream] = useState('');
    const [filterCourse, setFilterCourse] = useState('');

    const initialForm = { name: '', email: '', phone: '', password: '', assigned_courses: [] };
    const [formData, setFormData] = useState(initialForm);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        // Fetch the absolute latest profile directly from DB
        fetch(`http://localhost:5000/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(schoolData => {
                
                // 1. Safely Parse Streams
                let allStreams = [];
                try { 
                    allStreams = typeof schoolData.streams_offered === 'string' ? JSON.parse(schoolData.streams_offered) : schoolData.streams_offered; 
                } catch(e) {}
                if (!Array.isArray(allStreams)) allStreams = [];

                // 2. Safely Parse Courses
                let allCourses = [];
                try { 
                    allCourses = typeof schoolData.courses_offered === 'string' ? JSON.parse(schoolData.courses_offered) : schoolData.courses_offered; 
                } catch(e) {}
                if (!Array.isArray(allCourses)) allCourses = [];

                // 3. Smart Grouping Engine
                const grouped = {};
                
                // Initialize groups based on assigned streams
                allStreams.forEach(s => { grouped[s] = []; });

                // Distribute courses into their respective stream buckets
                allCourses.forEach(courseStr => {
                    if (courseStr.includes(' - ')) {
                        const parts = courseStr.split(' - ');
                        const streamName = parts[0].trim();
                        if (!grouped[streamName]) grouped[streamName] = [];
                        grouped[streamName].push(courseStr);
                    } else {
                        // Legacy fallback for old data without stream prefixes
                        if (!grouped['General']) grouped['General'] = [];
                        grouped['General'].push(courseStr);
                    }
                });

                // Remove empty stream buckets
                Object.keys(grouped).forEach(k => {
                    if (grouped[k].length === 0) delete grouped[k];
                });

                setGroupedCourses(grouped);
            })
            .catch(err => console.error("Failed to load live courses"));

        fetchTeachers(parsedSchool.code);
    }, []);

    const fetchTeachers = async (code) => {
        try {
            const res = await fetch(`http://localhost:5000/api/teachers/${code}`);
            if (res.ok) setTeachers(await res.json());
        } catch (e) {} finally { setLoading(false); }
    };

    const handleCourseToggle = (fullCourseStr) => {
        setFormData(prev => {
            const currentCourses = prev.assigned_courses || [];
            const courses = currentCourses.includes(fullCourseStr)
                ? currentCourses.filter(c => c !== fullCourseStr)
                : [...currentCourses, fullCourseStr];
            return { ...prev, assigned_courses: courses };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const submitData = new FormData();
        Object.keys(formData).forEach(key => {
            if (key === 'assigned_courses') submitData.append(key, JSON.stringify(formData[key]));
            else submitData.append(key, formData[key] || '');
        });
        submitData.append('school_code', school.code);

        const url = formMode === 'add' ? 'http://localhost:5000/api/teachers' : `http://localhost:5000/api/teachers/${editId}`;
        const method = formMode === 'add' ? 'POST' : 'PUT';

        try {
            const res = await fetch(url, { method, body: submitData });
            if (res.ok) {
                setShowForm(false);
                fetchTeachers(school.code);
                
                if (formMode === 'add') {
                    setCreatedCredentials({ name: formData.name, email: formData.email, password: formData.password });
                    setShowSuccessModal(true);
                } else {
                    alert("Teacher updated successfully!");
                }
            } else { alert("Failed to save teacher."); }
        } catch(e) { alert("Network Error"); }
    };

    const toggleStatus = async (teacher) => {
        const newStatus = teacher.status === 'Active' ? 'Disabled' : 'Active';
        if (!confirm(`Change ${teacher.name}'s status to ${newStatus}?`)) return;

        const submitData = new FormData();
        submitData.append('name', teacher.name);
        submitData.append('email', teacher.email);
        submitData.append('phone', teacher.phone);
        submitData.append('password', teacher.password);
        
        let safeCourses = teacher.assigned_courses;
        if(typeof safeCourses !== 'string') safeCourses = JSON.stringify(safeCourses || []);
        
        submitData.append('assigned_courses', safeCourses); 
        submitData.append('status', newStatus);

        try {
            const res = await fetch(`http://localhost:5000/api/teachers/${teacher.id}`, { method: 'PUT', body: submitData });
            if (res.ok) fetchTeachers(school.code);
        } catch(e) {}
    };

    const deleteTeacher = async (id) => {
        if (!confirm("Permanently delete this teacher?")) return;
        try {
            const res = await fetch(`http://localhost:5000/api/teachers/${id}`, { method: 'DELETE' });
            if (res.ok) fetchTeachers(school.code);
        } catch(e) {}
    };

    const handleCopyPopup = () => {
        const loginUrl = `${window.location.origin}/teacher-portal/login`;
        const textToCopy = `*Welcome to CFAC!*\n\nYou have been added as a Staff/Teacher for ${school.name}.\n\nAccess your Teacher Portal here:\n🔗 ${loginUrl}\n\n*Login ID (Email):* ${createdCredentials.email}\n*Password:* ${createdCredentials.password}\n\nPlease keep these credentials secure.`;
        
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy; document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); alert(`✅ Credentials copied to clipboard!`); } 
        catch (err) { alert("Failed to copy."); } document.body.removeChild(textArea);
    };

    const copyCredentials = (teacher) => {
        const loginUrl = `${window.location.origin}/teacher-portal/login`;
        const textToCopy = `*Welcome to CFAC!*\n\nYou have been added as a Staff/Teacher for ${school.name}.\n\nAccess your Teacher Portal here:\n🔗 ${loginUrl}\n\n*Login ID (Email):* ${teacher.email}\n*Password:* ${teacher.password}\n\nPlease keep these credentials secure.`;
        
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy; document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); alert(`✅ Credentials for ${teacher.name} copied to clipboard!`); } 
        catch (err) { alert("Failed to copy."); } document.body.removeChild(textArea);
    };

    // =========================================================================
    // SEARCH & FILTER ENGINE
    // =========================================================================
    const courseOptions = useMemo(() => {
        if (filterStream && groupedCourses[filterStream]) {
            return groupedCourses[filterStream].map(c => c.includes(' - ') ? c.split(' - ')[1].trim() : c);
        }
        let all = [];
        Object.values(groupedCourses).forEach(arr => {
            all = [...all, ...arr.map(c => c.includes(' - ') ? c.split(' - ')[1].trim() : c)];
        });
        return [...new Set(all)];
    }, [groupedCourses, filterStream]);

    const filteredTeachers = useMemo(() => {
        return teachers.filter(t => {
            // 1. Search Query
            const search = searchQuery.toLowerCase();
            const matchesSearch = t.name.toLowerCase().includes(search) || 
                                  t.email.toLowerCase().includes(search) || 
                                  (t.phone && t.phone.toLowerCase().includes(search));
            
            // 2. Parse assigned courses
            let assigned = [];
            try {
                let parsed = JSON.parse(t.assigned_courses || '[]');
                if (Array.isArray(parsed)) assigned = parsed;
                else if (typeof parsed === 'string') assigned = [parsed];
            } catch(e) {
                if (typeof t.assigned_courses === 'string' && t.assigned_courses.trim() !== '') {
                    assigned = [t.assigned_courses];
                }
            }

            // 3. Match Stream
            let matchesStream = true;
            if (filterStream) {
                matchesStream = assigned.some(c => {
                    const streamName = c.includes(' - ') ? c.split(' - ')[0].trim() : 'General';
                    return streamName === filterStream;
                });
            }

            // 4. Match Course
            let matchesCourse = true;
            if (filterCourse) {
                matchesCourse = assigned.some(c => {
                    const courseName = c.includes(' - ') ? c.split(' - ')[1].trim() : c;
                    return courseName === filterCourse || c === filterCourse;
                });
            }

            return matchesSearch && matchesStream && matchesCourse;
        });
    }, [teachers, searchQuery, filterStream, filterCourse]);


    if (loading) return <div className="p-20 text-center animate-pulse font-bold text-blue-600">Loading Teachers...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">👨‍🏫</span> Staff & Teachers
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Manage teacher access and assign specific courses to them.</p>
                </div>
                <button onClick={() => { 
                    setShowForm(!showForm); setFormMode('add'); 
                    setFormData({ ...initialForm, password: `TCHR-${Math.random().toString(36).substring(2,6).toUpperCase()}` }); 
                }} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md shrink-0">
                    {showForm ? 'Close Form' : '+ Add Teacher'}
                </button>
            </div>

            {showSuccessModal && createdCredentials && (
                <div className="fixed inset-0 z-[999] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-fade-in">
                        <div className="bg-emerald-500 p-6 text-center text-white">
                            <span className="text-5xl block mb-2">🎉</span>
                            <h2 className="text-2xl font-black">Teacher Created!</h2>
                            <p className="text-emerald-100 mt-1 font-medium">Their account is now active and ready.</p>
                        </div>
                        <div className="p-6 md:p-8 space-y-4">
                            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-center space-y-2">
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Login ID (Email)</p>
                                <p className="font-bold text-slate-900 text-lg">{createdCredentials.email}</p>
                                <hr className="my-2 border-slate-200" />
                                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Portal Password</p>
                                <p className="font-mono font-black text-blue-600 text-2xl tracking-widest">{createdCredentials.password}</p>
                            </div>
                            <button onClick={handleCopyPopup} className="w-full py-4 bg-slate-900 hover:bg-black text-white font-black rounded-xl shadow-lg transition-transform hover:-translate-y-1 flex items-center justify-center gap-2">
                                <span className="text-xl">🔗</span> Copy Credentials for WhatsApp
                            </button>
                            <button onClick={() => setShowSuccessModal(false)} className="w-full py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors">
                                Close & Continue
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {showForm && (
                <div className="bg-white p-8 rounded-3xl shadow-lg border border-blue-100 relative overflow-hidden animate-fade-in">
                    <div className="absolute top-0 left-0 w-2 h-full bg-blue-600"></div>
                    <h3 className="text-xl font-black text-slate-900 mb-6">{formMode === 'add' ? 'Register New Teacher' : 'Edit Teacher Profile'}</h3>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-200">
                            <div><label className="text-[10px] font-black text-slate-400 uppercase">Full Name <span className="text-red-500">*</span></label><input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full mt-1 p-3 border rounded-xl font-bold" required /></div>
                            <div><label className="text-[10px] font-black text-slate-400 uppercase">Contact Phone</label><input type="text" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} className="w-full mt-1 p-3 border rounded-xl font-bold" /></div>
                            <div><label className="text-[10px] font-black text-slate-400 uppercase">Email Address (Login ID) <span className="text-red-500">*</span></label><input type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full mt-1 p-3 border rounded-xl font-bold" required /></div>
                            <div><label className="text-[10px] font-black text-slate-400 uppercase">Portal Password <span className="text-red-500">*</span></label><input type="text" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full mt-1 p-3 border rounded-xl font-mono font-bold text-blue-600" required /></div>
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Assign Streams & Courses to Teacher</label>
                            
                            {Object.keys(groupedCourses).length === 0 && (
                                <p className="text-sm text-amber-600 font-bold bg-amber-50 p-4 rounded-xl border border-amber-200 text-center">
                                    No courses are currently assigned to your institution by CFAC.
                                </p>
                            )}

                            <div className="space-y-4">
                                {Object.keys(groupedCourses).map(streamName => (
                                    <div key={streamName} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                                        <h4 className="text-[11px] font-black text-indigo-500 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-slate-100 pb-2">
                                            <span className="w-2 h-2 rounded-full bg-indigo-400"></span> {streamName}
                                        </h4>
                                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                            {groupedCourses[streamName].map(fullCourseStr => {
                                                const displayName = fullCourseStr.includes(' - ') ? fullCourseStr.split(' - ')[1].trim() : fullCourseStr;
                                                const isSelected = (formData.assigned_courses || []).includes(fullCourseStr);
                                                
                                                return (
                                                    <label key={fullCourseStr} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${isSelected ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-sm' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'}`}>
                                                        <input type="checkbox" checked={isSelected} onChange={() => handleCourseToggle(fullCourseStr)} className="w-4 h-4 accent-blue-600" />
                                                        <span className="font-bold text-sm">{displayName}</span>
                                                    </label>
                                                )
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <button type="submit" className="w-full bg-slate-900 text-white font-black py-4 rounded-xl shadow-lg hover:bg-black transition-transform hover:-translate-y-0.5">
                            {formMode === 'add' ? 'Register Teacher' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            )}

            {/* ================= SEARCH & FILTER BAR ================= */}
            {!showForm && (
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 items-center">
                    <div className="relative flex-1 w-full">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <FaSearch className="text-slate-400" />
                        </div>
                        <input 
                            type="text" 
                            placeholder="Search teacher by name, email, or phone..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-medium focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        />
                    </div>
                    
                    <div className="flex w-full md:w-auto gap-3">
                        <div className="relative flex-1 md:w-48">
                            <select 
                                value={filterStream} 
                                onChange={(e) => {
                                    setFilterStream(e.target.value);
                                    setFilterCourse(''); // Reset course when stream changes
                                }}
                                className="w-full appearance-none pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500"
                            >
                                <option value="">All Streams</option>
                                {Object.keys(groupedCourses).map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                            <FaFilter className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-xs" />
                        </div>
                        
                        <div className="relative flex-1 md:w-48">
                            <select 
                                value={filterCourse} 
                                onChange={(e) => setFilterCourse(e.target.value)}
                                className="w-full appearance-none pl-4 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-700 cursor-pointer focus:outline-none focus:border-blue-500"
                            >
                                <option value="">All Courses</option>
                                {courseOptions.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                            <FaFilter className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-xs" />
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="w-full">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                <th className="p-5 font-black">Teacher Profile</th>
                                <th className="p-5 font-black">Assigned Courses</th>
                                <th className="p-5 font-black text-center">Status</th>
                                <th className="p-5 font-black text-right whitespace-nowrap w-[200px]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredTeachers.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="p-12 text-center text-slate-400 font-bold">
                                        No teachers found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                filteredTeachers.map(t => {
                                    let assigned = [];
                                    try { 
                                        let parsed = JSON.parse(t.assigned_courses || '[]'); 
                                        if (Array.isArray(parsed)) assigned = parsed;
                                        else if (typeof parsed === 'string') assigned = [parsed];
                                    } catch(e) {
                                        if (typeof t.assigned_courses === 'string' && t.assigned_courses.trim() !== '') assigned = [t.assigned_courses];
                                    }
                                    
                                    // Group the assigned courses for cleaner display in the table
                                    const displayGroups = assigned.reduce((acc, c) => {
                                        const stream = c.includes(' - ') ? c.split(' - ')[0].trim() : 'General';
                                        const course = c.includes(' - ') ? c.split(' - ')[1].trim() : c;
                                        if (!acc[stream]) acc[stream] = [];
                                        acc[stream].push(course);
                                        return acc;
                                    }, {});
                                    
                                    return (
                                        <tr key={t.id} className={t.status === 'Disabled' ? 'bg-red-50/30' : 'hover:bg-slate-50'}>
                                            <td className="p-5 align-top">
                                                <p className="font-black text-slate-900 text-base">{t.name}</p>
                                                <p className="text-xs font-bold text-slate-500 mt-1">📧 {t.email} &nbsp;|&nbsp; 📞 {t.phone || 'N/A'}</p>
                                                <p className="text-[10px] font-mono text-slate-400 font-bold mt-2 bg-slate-100 px-2 py-0.5 rounded inline-block border border-slate-200">Pass: {t.password || '••••••••'}</p>
                                            </td>
                                            <td className="p-5 align-top">
                                                <div className="flex flex-col gap-2">
                                                    {assigned.length === 0 ? <span className="text-xs text-slate-400 font-bold">No courses</span> : 
                                                        Object.entries(displayGroups).map(([stream, courses]) => (
                                                            <div key={stream} className="flex flex-col gap-1.5 bg-indigo-50/50 p-3 rounded-xl border border-indigo-50/80">
                                                                <span className="text-[9px] font-black text-indigo-500 uppercase tracking-widest leading-none">{stream}</span>
                                                                <div className="flex flex-wrap gap-1.5">
                                                                    {courses.map(c => <span key={c} className="bg-white border border-indigo-100 text-indigo-700 text-[10px] font-black px-2.5 py-1 rounded-md shadow-sm">{c}</span>)}
                                                                </div>
                                                            </div>
                                                        ))
                                                    }
                                                </div>
                                            </td>
                                            <td className="p-5 text-center align-top pt-7">
                                                <button onClick={() => toggleStatus(t)} className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-sm ${t.status === 'Active' ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200' : 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200'}`}>
                                                    {t.status}
                                                </button>
                                            </td>
                                            <td className="p-5 text-right align-top pt-6 whitespace-nowrap">
                                                <button onClick={() => copyCredentials(t)} title="Copy Details for WhatsApp" className="px-3 py-2 bg-slate-900 text-white font-bold text-xs rounded-lg hover:bg-black shadow-md transition-transform active:scale-95 mr-2">
                                                    🔗 Copy Access
                                                </button>
                                                <button onClick={() => {
                                                    setFormData({ name: t.name, email: t.email, phone: t.phone || '', password: t.password, assigned_courses: assigned });
                                                    setFormMode('edit'); setEditId(t.id); setShowForm(true); window.scrollTo({ top: 0, behavior: 'smooth' });
                                                }} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 shadow-sm transition-transform active:scale-95 mr-2">✏️</button>
                                                <button onClick={() => deleteTeacher(t.id)} className="p-2 bg-white border border-slate-200 text-red-600 rounded-lg hover:bg-red-50 shadow-sm transition-transform active:scale-95">🗑️</button>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}