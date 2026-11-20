"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolDownloadHub() {
    const [school, setSchool] = useState(null);
    const [authorizedCourses, setAuthorizedCourses] = useState([]);
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); 
    const [showForm, setShowForm] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadData, setUploadData] = useState({
        title: '',
        category: 'Study Material',
        audience: 'All', // NEW: Audience state tracking
    });
    
    const [selectedCourses, setSelectedCourses] = useState(['ALL']);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        loadDashboardData(parsedSchool);
    }, []);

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

    const loadDashboardData = async (currentSchool) => {
        try {
            const schoolRes = await fetch(`http://localhost:5000/api/schools/code/${currentSchool.code}`);
            if (schoolRes.ok) {
                const liveSchool = await schoolRes.json();
                if (liveSchool && liveSchool.courses_offered) {
                    let raw = liveSchool.courses_offered;
                    while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        try { raw = JSON.parse(raw.join('')); } catch(e) {}
                    }
                    if (Array.isArray(raw)) {
                        setAuthorizedCourses(raw.filter(c => typeof c === 'string' && c.length > 2));
                    }
                }
            }

            const res = await fetch(`http://localhost:5000/api/downloads?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedFiles = Array.isArray(data) ? data.filter(file => {
                    const targets = getTargets(file);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                isolatedFiles.sort((a, b) => b.id - a.id);
                setFiles(isolatedFiles);
            }
        } catch (error) {
            console.error("Failed to fetch downloads.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => { setUploadData({ ...uploadData, [e.target.name]: e.target.value }); };
    const handleFileChange = (e) => { setSelectedFile(e.target.files[0]); };

    const toggleCourse = (course) => {
        if (course === 'ALL') {
            setSelectedCourses(['ALL']);
            return;
        }
        
        let newSelection = selectedCourses.filter(c => c !== 'ALL');
        if (newSelection.includes(course)) {
            newSelection = newSelection.filter(c => c !== course);
        } else {
            newSelection.push(course);
        }
        
        if (newSelection.length === 0) newSelection = ['ALL'];
        setSelectedCourses(newSelection);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedFile) {
            alert("Please select a file to upload.");
            return;
        }
        setFormLoading(true);

        const finalTargetCourses = selectedCourses.includes('ALL') ? ['ALL'] : selectedCourses;

        const formData = new FormData();
        formData.append('title', uploadData.title);
        formData.append('category', uploadData.category);
        
        // =========================================================================
        // ADMIN MECHANISM MATCH: Attaching audience to the payload
        // =========================================================================
        formData.append('audience', uploadData.audience); 
        formData.append('publisher', school.name); 
        
        formData.append('target_schools', JSON.stringify([school.code])); 
        formData.append('target_streams', JSON.stringify(['ALL'])); 
        formData.append('target_courses', JSON.stringify(finalTargetCourses)); 
        formData.append('lesson_file', selectedFile); 

        try {
            const res = await fetch('http://localhost:5000/api/downloads', {
                method: 'POST',
                body: formData
            });

            if (res.ok) {
                setShowForm(false);
                setUploadData({ title: '', category: 'Study Material', audience: 'All' }); 
                setSelectedCourses(['ALL']);
                setSelectedFile(null);
                loadDashboardData(school);
                setActiveTab('MINE'); 
            } else {
                const errData = await res.text();
                console.error("API Rejected Upload:", errData);
                alert("Failed to upload. The file might be too large or invalid.");
            }
        } catch (error) {
            alert("Network Error.");
        } finally {
            setFormLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to permanently delete this resource? It will be removed from student portals.")) return;
        
        // Optimistically remove it from the screen immediately for a snappy feel
        setFiles(prevFiles => prevFiles.filter(file => file.id !== id));

        try {
            const res = await fetch(`http://localhost:5000/api/downloads/${id}`, { method: 'DELETE' });
            
            if (res.ok) {
                // Fetch fresh data in the background just to be safe
                loadDashboardData(school); 
            } else {
                // If it fails, put it back on the screen and show why
                const errText = await res.text();
                console.error("Backend Error on Delete:", errText);
                alert("Failed to delete the file. The server rejected the request.");
                loadDashboardData(school); 
            }
        } catch (error) {
            console.error("Network Error:", error);
            alert("Network error. Make sure you are connected to the internet.");
            loadDashboardData(school); 
        }
    };

    const isMyUpload = (f) => {
        const pub = (f.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        return pub === myName && myName !== '';
    };

    const hqFiles = files.filter(f => !isMyUpload(f));
    const myFiles = files.filter(f => isMyUpload(f));

    const displayFiles = activeTab === 'HQ' ? hqFiles : myFiles;

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse text-lg">Loading Resource Hub...</div>;

    return (
        <div className="max-w-6xl mx-auto space-y-6 animate-fade-in font-sans pb-12">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600"></div>
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">📂</span> Resource Hub
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Download official CFAC documents or share specific files with your students.</p>
                </div>
                {!showForm && (
                    <button onClick={() => setShowForm(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-xl transition-all shadow-md flex items-center gap-2">
                        <span>📤</span> Upload File
                    </button>
                )}
            </div>

            {showForm && (
                <div className="bg-indigo-50/50 p-6 md:p-8 rounded-3xl shadow-inner border border-indigo-200 animate-fade-in">
                    <div className="flex justify-between items-center mb-6 border-b border-indigo-100 pb-4">
                        <div>
                            <h3 className="text-xl font-black text-slate-800">Share Resource with Students</h3>
                            <p className="text-sm text-slate-500">Files uploaded here are strictly visible to students of <strong className="text-indigo-600">{school.name}</strong>.</p>
                        </div>
                        <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-red-500 font-bold text-xl">✕</button>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Document Title <span className="text-red-500">*</span></label>
                                <input required type="text" name="title" value={uploadData.title} onChange={handleInputChange} placeholder="e.g. Mid-Term Routine" className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-800 shadow-sm" />
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resource Category</label>
                                <select name="category" value={uploadData.category} onChange={handleInputChange} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-800 shadow-sm">
                                    <option value="Study Material">📖 Study Material</option>
                                    <option value="Syllabus">📝 Syllabus / Curriculum</option>
                                    <option value="Exam Schedule">⏰ Exam Schedule</option>
                                    <option value="Administrative">📑 Administrative Form</option>
                                    <option value="Event Details">🎉 Event Details</option>
									<option value="Others">📃 Others</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Target Audience</label>
                                <select name="audience" value={uploadData.audience} onChange={handleInputChange} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-800 shadow-sm">
                                    <option value="All">🌍 Everyone (Students & Teachers)</option>
                                    <option value="Students">🧑‍ Students Only</option>
                                    <option value="Teachers">👨‍🏫 Teachers Only</option>
                                </select>
                            </div>
                        </div>

                        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Target Courses (Select Multiple) <span className="text-red-500">*</span></label>
                            <div className="flex flex-wrap gap-2">
                                <button 
                                    type="button" 
                                    onClick={() => toggleCourse('ALL')}
                                    className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border shadow-sm ${selectedCourses.includes('ALL') ? 'bg-indigo-600 text-white border-indigo-700 ring-2 ring-indigo-200' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'}`}
                                >
                                    🌍 All Courses
                                </button>
                                {authorizedCourses.map(c => (
                                    <button 
                                        key={c}
                                        type="button" 
                                        onClick={() => toggleCourse(c)}
                                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all border shadow-sm ${selectedCourses.includes(c) && !selectedCourses.includes('ALL') ? 'bg-indigo-600 text-white border-indigo-700 ring-2 ring-indigo-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                                    >
                                        🎯 {c.replace('Art & Craft - ', '')}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Select File (PDF, DOCX, JPG) <span className="text-red-500">*</span></label>
                            <input required type="file" onChange={handleFileChange} className="w-full text-slate-600 font-medium file:mr-4 file:py-3 file:px-6 file:rounded-xl file:border-0 file:text-sm file:font-black file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition-all cursor-pointer" />
                        </div>

                        <div className="flex justify-end pt-2">
                            <button type="submit" disabled={formLoading} className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-10 py-3.5 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50">
                                {formLoading ? 'Uploading File...' : `📤 Upload Document`}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="flex gap-4 border-b border-slate-200">
                <button onClick={() => setActiveTab('HQ')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'HQ' ? 'text-indigo-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">🏛️ CFAC HQ Resources</span>
                    {activeTab === 'HQ' && <span className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></span>}
                </button>
                <button onClick={() => setActiveTab('MINE')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'MINE' ? 'text-blue-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">📁 My Uploads</span>
                    {activeTab === 'MINE' && <span className="absolute bottom-0 left-0 w-full h-1 bg-blue-600 rounded-t-full"></span>}
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayFiles.length === 0 ? (
                    <div className="col-span-full bg-slate-50 border border-slate-200 border-dashed p-16 rounded-3xl text-center">
                        <span className="text-5xl opacity-50 block mb-4">📂</span>
                        <h3 className="text-lg font-black text-slate-700">No Resources Found</h3>
                        <p className="text-slate-500 mt-1">
                            {activeTab === 'HQ' ? "CFAC HQ hasn't shared any global documents yet." : "You haven't uploaded any documents for your students yet."}
                        </p>
                    </div>
                ) : (
                    displayFiles.map((file) => {
                        const downloadUrl = `http://localhost:5000/api${file.file_path}`;
                        
                        let tCourses = ['ALL'];
                        try { 
                            let parsed = JSON.parse(file.target_course); 
                            tCourses = Array.isArray(parsed) ? parsed : [parsed];
                        } catch(e){
                            if (file.target_course) tCourses = [file.target_course];
                        }
                        const isSpecific = !tCourses.includes('ALL') && tCourses.length > 0;

                        return (
                            <div key={file.id} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 hover:shadow-lg transition-all duration-300 flex flex-col h-full group hover:-translate-y-1">
                                
                                <div className="flex items-start justify-between mb-5">
                                    <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform shrink-0">
                                        {(file.file_name || '').toLowerCase().includes('.pdf') ? '📕' : '📄'}
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                            <span className="text-[9px] font-black text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg uppercase tracking-widest border border-slate-200">{file.category}</span>
                                            {file.audience && (
                                                <span className="text-[9px] font-black text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg uppercase tracking-widest border border-slate-200 shadow-sm">
                                                    {file.audience === 'All' ? '🌍 Everyone' : file.audience === 'Teachers' ? '👨‍🏫 Teachers' : '🧑‍ Students'}
                                                </span>
                                            )}
                                        </div>
                                        
                                        {isSpecific && (
                                            <div className="flex flex-col items-end gap-1 mt-1">
                                                {tCourses.slice(0, 2).map((c, i) => (
                                                    <span key={i} className="text-[8px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded uppercase tracking-widest border border-emerald-100">🎯 {c.replace('Art & Craft - ', '')}</span>
                                                ))}
                                                {tCourses.length > 2 && <span className="text-[8px] font-black text-slate-400">+{tCourses.length - 2} more</span>}
                                            </div>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="flex-1">
                                    <h3 className="text-lg font-black text-slate-900 leading-tight mb-4">{file.title}</h3>
                                    
                                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-lg text-[9px] font-black text-slate-500 tracking-wider uppercase mb-2 shadow-sm">
                                        {activeTab === 'HQ' ? (
                                            <><span>🏛️</span> Published By: <span className="text-indigo-700">{file.publisher === 'School' ? 'CFAC HQ (Local Scope)' : (file.publisher || 'CFAC HQ')}</span></>
                                        ) : (
                                            <><span>🏫</span> Published By: <span className="text-blue-700">{school.name}</span></>
                                        )}
                                    </div>
                                </div>

                                <div className="pt-5 mt-4 border-t border-slate-100 flex gap-2">
                                    <a href={downloadUrl} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 bg-slate-900 hover:bg-black text-white font-bold py-3 rounded-xl shadow-md transition-colors text-xs">
                                        ⬇ Download
                                    </a>
                                    
                                    {activeTab === 'MINE' && (
                                        <button onClick={() => handleDelete(file.id)} className="px-4 bg-red-50 hover:bg-red-500 text-red-500 hover:text-white rounded-xl transition-colors shadow-sm font-bold text-sm" title="Delete Resource">
                                            🗑️
                                        </button>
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