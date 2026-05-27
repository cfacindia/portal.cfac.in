"use client";
import React, { useState, useEffect } from 'react';

export default function TeacherRegistry() {
    const [school, setSchool] = useState(null);
    const [teachers, setTeachers] = useState([]);
    const [availableCourses, setAvailableCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [showForm, setShowForm] = useState(false);
    const [formMode, setFormMode] = useState('add');
    const [editId, setEditId] = useState(null);

    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [createdCredentials, setCreatedCredentials] = useState(null);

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
        
        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(schoolData => {
                let allCourses = [];
                try {
                    let raw = schoolData.courses_offered;
                    while (typeof raw === 'string') {
                        try { raw = JSON.parse(raw); } catch(e) { break; }
                    }
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        let joined = raw.join('');
                        try { raw = JSON.parse(joined); } 
                        catch(e) { raw = [joined.replace(/[\[\]"']/g, '')]; }
                    }
                    if (Array.isArray(raw)) {
                        allCourses = raw.filter(c => typeof c === 'string' && c.length > 1);
                    } else if (typeof raw === 'string') {
                        allCourses = [raw];
                    }
                    const cleanCourses = allCourses.map(c => c.includes(" - ") ? c.split(" - ")[1] : c);
                    setAvailableCourses([...new Set(cleanCourses)]);
                } catch(e) {}
            })
            .catch(err => console.error("Failed to load live courses"));

        fetchTeachers(parsedSchool.code);
    }, []);

    const fetchTeachers = async (code) => {
        try {
            const res = await fetch(`https://cfac.in/api/teachers/${code}`);
            if (res.ok) setTeachers(await res.json());
        } catch (e) {} finally { setLoading(false); }
    };

    const handleCourseToggle = (course) => {
        setFormData(prev => {
            const currentCourses = prev.assigned_courses || [];
            const courses = currentCourses.includes(course)
                ? currentCourses.filter(c => c !== course)
                : [...currentCourses, course];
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

        const url = formMode === 'add' ? 'https://cfac.in/api/teachers' : `https://cfac.in/api/teachers/${editId}`;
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
            const res = await fetch(`https://cfac.in/api/teachers/${teacher.id}`, { method: 'PUT', body: submitData });
            if (res.ok) fetchTeachers(school.code);
        } catch(e) {}
    };

    const deleteTeacher = async (id) => {
        if (!confirm("Permanently delete this teacher?")) return;
        try {
            const res = await fetch(`https://cfac.in/api/teachers/${id}`, { method: 'DELETE' });
            if (res.ok) fetchTeachers(school.code);
        } catch(e) {}
    };

    // COPY CREDENTIALS FROM THE SUCCESS MODAL
    const handleCopyPopup = () => {
        const loginUrl = `${window.location.origin}/teacher-portal/login`;
        const textToCopy = `*Welcome to CFAC!*\n\nYou have been added as a Staff/Teacher for ${school.name}.\n\nAccess your Teacher Portal here:\n🔗 ${loginUrl}\n\n*Login ID (Email):* ${createdCredentials.email}\n*Password:* ${createdCredentials.password}\n\nPlease keep these credentials secure.`;
        
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy; document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); alert(`✅ Credentials copied to clipboard!`); } 
        catch (err) { alert("Failed to copy."); } document.body.removeChild(textArea);
    };

    // COPY CREDENTIALS FROM THE TABLE BUTTON (RESTORED!)
    const copyCredentials = (teacher) => {
        const loginUrl = `${window.location.origin}/teacher-portal/login`;
        const textToCopy = `*Welcome to CFAC!*\n\nYou have been added as a Staff/Teacher for ${school.name}.\n\nAccess your Teacher Portal here:\n🔗 ${loginUrl}\n\n*Login ID (Email):* ${teacher.email}\n*Password:* ${teacher.password}\n\nPlease keep these credentials secure.`;
        
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy; document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); alert(`✅ Credentials for ${teacher.name} copied to clipboard!`); } 
        catch (err) { alert("Failed to copy."); } document.body.removeChild(textArea);
    };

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
                }} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-md">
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
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 block">Assign Courses to Teacher</label>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                {availableCourses.map(course => (
                                    <label key={course} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${(formData.assigned_courses || []).includes(course) ? 'bg-blue-50 border-blue-500 text-blue-800 shadow-sm' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                                        <input type="checkbox" checked={(formData.assigned_courses || []).includes(course)} onChange={() => handleCourseToggle(course)} className="w-4 h-4 accent-blue-600" />
                                        <span className="font-bold text-sm">{course}</span>
                                    </label>
                                ))}
                            </div>
                            {availableCourses.length === 0 && <p className="text-sm text-amber-600 font-bold bg-amber-50 p-3 rounded-xl border border-amber-200">No courses setup in School Master yet. Ensure courses are added in Super Admin panel.</p>}
                        </div>

                        <button type="submit" className="w-full bg-slate-900 text-white font-black py-4 rounded-xl shadow-lg hover:bg-black transition-transform hover:-translate-y-0.5">
                            {formMode === 'add' ? 'Register Teacher' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                <th className="p-5 font-black">Teacher Profile</th>
                                <th className="p-5 font-black">Assigned Courses</th>
                                <th className="p-5 font-black text-center">Status</th>
                                <th className="p-5 font-black text-right min-w-[200px]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {teachers.length === 0 ? (
                                <tr><td colSpan="4" className="p-10 text-center text-slate-400 font-bold">No teachers registered yet.</td></tr>
                            ) : (
                                teachers.map(t => {
                                    let assigned = [];
                                    try { 
                                        let parsed = JSON.parse(t.assigned_courses || '[]'); 
                                        if (Array.isArray(parsed)) assigned = parsed;
                                        else if (typeof parsed === 'string') assigned = [parsed];
                                    } catch(e) {
                                        if (typeof t.assigned_courses === 'string' && t.assigned_courses.trim() !== '') assigned = [t.assigned_courses];
                                    }
                                    
                                    return (
                                        <tr key={t.id} className={t.status === 'Disabled' ? 'bg-red-50/30' : 'hover:bg-slate-50'}>
                                            <td className="p-5">
                                                <p className="font-black text-slate-900 text-base">{t.name}</p>
                                                <p className="text-xs font-bold text-slate-500 mt-1">📧 {t.email} &nbsp;|&nbsp; 📞 {t.phone || 'N/A'}</p>
                                                <p className="text-[10px] font-mono text-slate-400 font-bold mt-1 bg-slate-100 px-2 py-0.5 rounded inline-block border border-slate-200">Pass: ••••••••</p>
                                            </td>
                                            <td className="p-5">
                                                <div className="flex flex-wrap gap-1.5 max-w-[250px]">
                                                    {assigned.length === 0 ? <span className="text-xs text-slate-400 font-bold">No courses</span> : 
                                                    assigned.map(c => <span key={c} className="bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-black px-2 py-1 rounded-md">{c}</span>)}
                                                </div>
                                            </td>
                                            <td className="p-5 text-center">
                                                <button onClick={() => toggleStatus(t)} className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-sm ${t.status === 'Active' ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-200' : 'bg-red-100 text-red-700 border-red-200 hover:bg-red-200'}`}>
                                                    {t.status}
                                                </button>
                                            </td>
                                            <td className="p-5 text-right space-x-2">
                                                <button onClick={() => copyCredentials(t)} title="Copy Details for WhatsApp" className="px-3 py-2 bg-slate-900 text-white font-bold text-xs rounded-lg hover:bg-black shadow-md transition-transform active:scale-95">
                                                    🔗 Copy Access
                                                </button>
                                                <button onClick={() => {
                                                    setFormData({ name: t.name, email: t.email, phone: t.phone || '', password: t.password, assigned_courses: assigned });
                                                    setFormMode('edit'); setEditId(t.id); setShowForm(true); window.scrollTo(0,0);
                                                }} className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 shadow-sm transition-transform active:scale-95">✏️</button>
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