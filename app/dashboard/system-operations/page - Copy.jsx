"use client";
import React, { useState } from 'react';

export default function SystemOperations() {
    const [activeTab, setActiveTab] = useState('migration');
    
    // --- CSV Migration State ---
    const [uploadType, setUploadType] = useState('students'); 
    const [csvFile, setCsvFile] = useState(null);
    const [parsedData, setParsedData] = useState([]);
    const [uploadStatus, setUploadStatus] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [sendWelcomeEmails, setSendWelcomeEmails] = useState(true);

    // --- Session Promotion State ---
    const currentYear = new Date().getFullYear();
    const [currentSession, setCurrentSession] = useState(currentYear.toString()); 
    const [nextSession, setNextSession] = useState((currentYear + 1).toString()); 
    const [promoteOnlyPassed, setPromoteOnlyPassed] = useState(true);
    const [isPromoting, setIsPromoting] = useState(false);
    const [promotionLog, setPromotionLog] = useState('');

    // --- Unpromoted Management State ---
    const [skippedStudents, setSkippedStudents] = useState([]); 
    const [isLoadingSkipped, setIsLoadingSkipped] = useState(false);
    const [searchQ, setSearchQ] = useState('');
    const [filterStream, setFilterStream] = useState('');
    const [filterCourse, setFilterCourse] = useState('');

    // --- CSV LOGIC ---
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        setCsvFile(file);
        
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const text = event.target.result;
                const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                const rows = normalizedText.split('\n');
                
                const headers = rows[0].split(',').map(h => h.trim());
                const data = [];

                // 1. MAPPING DICTIONARY: Add any Excel variations here
                const courseMapping = {
                    "BEGINNER-I": "Beginner-I",
					"BEGINNER-II": "Beginner-II",
					"PRIMARY I": "Primary I",
					"PRIMARY II": "Primary II",
					"PRIMARY III": "Primary III",
					"1ST YEAR": "1st Year",
                    "2ND YEAR": "2nd Year",
                    "3RD YEAR": "3rd Year",
                    "4TH YEAR": "4th Year",
                    "5TH YEAR": "5th Year",
                    "6TH YEAR": "6th Year",
                    "7TH YEAR": "7th Year",
                    "CCDC - 1ST YEAR": "ACCDC I",
                    "CCDC - 2ND YEAR": "ACCDC II",
					"FAC - 1ST YEAR": "FAD I",
					"FAC - 2ND YEAR": "FAD II",
					"FAC - 3RD YEAR": "FAD III",
					"FAC - 4TH YEAR": "FAD IV"
                };
                
                for (let i = 1; i < rows.length; i++) {
                    if (!rows[i].trim()) continue;
                    
                    // FIX 1: Split by comma, but ignore commas inside double quotes (for Addresses)
                    const rowData = rows[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
                    const parsedRow = {};
                    
                    headers.forEach((header, index) => {
                        const cleanHeader = header.trim().toLowerCase().replace(/ /g, '_');
                        let val = rowData[index] ? rowData[index].trim() : '';

                        // FIX 1.5: Remove the outer quotes that Google Sheets adds
                        if (val.startsWith('"') && val.endsWith('"')) {
                            val = val.substring(1, val.length - 1).trim();
                        }
                        val = val.replace(/""/g, '"');

                        // FIX 2: Intercept and format the course names
                        if (cleanHeader === 'class_grade') {
                            const upperVal = val.toUpperCase();
                            if (courseMapping[upperVal]) {
                                val = courseMapping[upperVal]; // Swap with dictionary value
                            } else {
                                // Fallback: Capitalize first letters just in case
                                val = val.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
                            }
                        }

                        parsedRow[cleanHeader] = val;
                    });
                    data.push(parsedRow);
                }
                setParsedData(data);
                setUploadStatus(`Found ${data.length} records ready for processing.`);
            };
            reader.readAsText(file);
        }
    };

    const downloadSampleCSV = () => {
        if (uploadType === 'students') {
            const headers = "Name,Email,School Code,Class Grade,Stream,Contact Phone,Gender,DOB,Father Name,Mother Name,Father Occupation,Mother Occupation,Address\n";
            const sampleData = "Ankan Das,ankan@example.com,AKN-101,1st Year,Fine Arts,9876543210,Male,15-08-2005,Ramesh Das,Sunita Das,Business,Teacher,123 Main Street Dharmanagar\n";
            const blob = new Blob([headers + sampleData], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'Sample_Students_Format.csv'; a.click(); window.URL.revokeObjectURL(url);
        } else if (uploadType === 'schools') {
            const headers = "Name,Code,City,State,Principal Name,Contact Email,Contact Phone,Payment Mode,UPI ID\n";
            const sampleData = "Ankan Neer Art School,AKN-101,Dharmanagar,Tripura,Mr. Principal,admin@school.com,9876543210,UPI,school@upi\n";
            const blob = new Blob([headers + sampleData], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'Sample_Schools_Format.csv'; a.click(); window.URL.revokeObjectURL(url);
        }
    };

    const executeMigration = async () => {
        if (parsedData.length === 0) return;
        setIsUploading(true);
        setUploadStatus(`Processing 0 / ${parsedData.length}...`);
        let successCount = 0; let errorCount = 0;

        for (let i = 0; i < parsedData.length; i++) {
            const item = parsedData[i];
            const formData = new FormData();
            try {
                if (uploadType === 'students') {
                    const payload = { ...item };
                    if (!payload.registration_no || payload.registration_no === '') {
                        const schoolCode = payload.school_code || 'CFAC';
                        payload.registration_no = `${schoolCode}-${Math.floor(10000 + Math.random() * 90000)}`;
                    }
                    if (!payload.password || payload.password === '') payload.password = Math.random().toString(36).slice(-6);
                    if (payload.dob) {
    // 1. Replace all slashes with hyphens to standardize the format
    let standardizedDob = payload.dob.replace(/\//g, '-');
    
    // 2. Format to YYYY-MM-DD if it's currently DD-MM-YYYY
    if (standardizedDob.includes('-')) {
        const parts = standardizedDob.split('-');
        // If year is the last part (e.g. 15-08-2005)
        if (parts.length === 3 && parts[2].length === 4) {
            // Pad single digits with 0 (e.g., 5 becomes 05)
            const day = parts[0].padStart(2, '0');
            const month = parts[1].padStart(2, '0');
            payload.dob = `${parts[2]}-${month}-${day}`;
        } else if (parts.length === 3 && parts[0].length === 4) {
             // It's already YYYY-MM-DD, just ensure padding
             const month = parts[1].padStart(2, '0');
             const day = parts[2].padStart(2, '0');
             payload.dob = `${parts[0]}-${month}-${day}`;
        }
    }
}

                    Object.entries(payload).forEach(([key, value]) => { if (value !== undefined && value !== null && value !== '') formData.append(key, value); });

                    const res = await fetch('http://localhost:5000/api/students', { method: 'POST', body: formData });
                    if (!res.ok) throw new Error('Failed to save student');

                    if (sendWelcomeEmails && payload.email && payload.email !== '') {
                        await fetch('http://localhost:5000/api/email/welcome-student', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email: payload.email, name: payload.name, registration_no: payload.registration_no, password: payload.password, school_code: payload.school_code })
                        }).catch(err => console.error('Email failed'));
                    }
                    successCount++;
                } else if (uploadType === 'schools') {
                    Object.entries(item).forEach(([key, value]) => { if(value) formData.append(key, value); });
                    const res = await fetch('http://localhost:5000/api/schools', { method: 'POST', body: formData });
                    if (!res.ok) throw new Error('Failed to save school');
                    successCount++;
                }
                setUploadStatus(`Processing ${i + 1} / ${parsedData.length}...`);
            } catch (error) { errorCount++; }
        }
        setUploadStatus(`Migration Complete! Successfully added: ${successCount}. Errors: ${errorCount}.`);
        setIsUploading(false);
        if (errorCount === 0) { setParsedData([]); setCsvFile(null); document.getElementById('csv-upload-input').value = ''; }
    };

    // --- PROMOTION LOGIC ---
    const executePromotion = async () => {
        if (!window.confirm(`WARNING: Promote students from ${currentSession} to ${nextSession}?`)) return;
        setIsPromoting(true);
        setPromotionLog(`Initializing database connection...\nAnalyzing student academic records and exam results for ${currentSession}...`);
        
        try {
            const res = await fetch('http://localhost:5000/api/system/promote-session', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ current_session: currentSession, next_session: nextSession, promote_only_passed: promoteOnlyPassed })
            });
            const data = await res.json();
            if (res.ok) {
                setPromotionLog(data.log); 
                fetchSkippedStudents(); // Auto-load skipped students after bulk promote
            } else {
                setPromotionLog(`❌ Error: ${data.error || 'Server rejected the request.'}`);
            }
        } catch (error) { setPromotionLog(`❌ Network Error.`); } finally { setIsPromoting(false); }
    };

    // --- MANUAL PROMOTION & UNPROMOTED FETCHING ---
    const fetchSkippedStudents = async () => {
        setIsLoadingSkipped(true);
        try {
            const res = await fetch(`http://localhost:5000/api/system/skipped-students?session=${currentSession}`);
            if (res.ok) setSkippedStudents(await res.json());
        } catch (e) { alert("Failed to fetch unpromoted students."); } finally { setIsLoadingSkipped(false); }
    };

    const handleManualPromote = async (student) => {
        if (!window.confirm(`Attempt to manually promote ${student.name} to the next class?`)) return;
        try {
            const res = await fetch('http://localhost:5000/api/system/manual-promote', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_id: student.id, session: currentSession })
            });
            const data = await res.json();
            if (res.ok) {
                alert(`✅ Success: ${data.message}`);
                // Remove the student from the local list instantly
                setSkippedStudents(prev => prev.filter(s => s.id !== student.id));
            } else {
                alert(`❌ ${data.error}`);
            }
        } catch (e) { alert("Network Error during manual promotion."); }
    };

    // --- FILTERING LOGIC ---
    const filteredSkipped = skippedStudents.filter(st => {
        const matchesQ = st.name.toLowerCase().includes(searchQ.toLowerCase()) || st.registration_no.toLowerCase().includes(searchQ.toLowerCase());
        const matchesStream = filterStream ? st.stream === filterStream : true;
        const matchesCourse = filterCourse ? st.class_grade === filterCourse : true;
        return matchesQ && matchesStream && matchesCourse;
    });

    const uniqueStreams = [...new Set(skippedStudents.map(s => s.stream).filter(Boolean))];
    const uniqueCourses = [...new Set(skippedStudents.map(s => s.class_grade).filter(Boolean))];

    return (
        <div className="space-y-8 animate-fade-in font-sans pb-12">
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-8 md:p-10 rounded-[2rem] shadow-xl relative overflow-hidden">
                <div className="relative z-10">
                    <p className="text-blue-400 font-black uppercase tracking-widest text-xs mb-2">⚙️ Super Admin Controls</p>
                    <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white mb-6">System Operations</h1>
                    
                    <div className="flex gap-4">
                        <button onClick={() => setActiveTab('migration')} className={`px-6 py-3 rounded-xl font-black transition-all ${activeTab === 'migration' ? 'bg-blue-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}`}>Data Migration</button>
                        <button onClick={() => setActiveTab('promotion')} className={`px-6 py-3 rounded-xl font-black transition-all ${activeTab === 'promotion' ? 'bg-emerald-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'}`}>Yearly Promotion</button>
                    </div>
                </div>
            </div>

            {/* --- TAB 1: CSV BULK MIGRATION --- */}
            {activeTab === 'migration' && (
                <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-200">
                    <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3"><span className="text-3xl">📤</span> Bulk CSV Import</h2>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                        <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">1. Select Target Table</label>
                            <select value={uploadType} onChange={(e) => setUploadType(e.target.value)} className="w-full p-4 border border-slate-200 bg-slate-50 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-none">
                                <option value="students">Students Database</option>
                                <option value="schools">Schools Database</option>
                            </select>
                            <button onClick={downloadSampleCSV} className="mt-3 text-xs font-black text-emerald-600 hover:text-emerald-800 flex items-center gap-1.5 transition-colors bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-100 active:scale-95"><span>📥</span> Download Sample CSV Format</button>
                        </div>
                        <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">2. Upload CSV File</label>
                            <input id="csv-upload-input" type="file" accept=".csv" onChange={handleFileUpload} className="w-full p-3.5 border border-slate-200 bg-slate-50 rounded-xl font-bold text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-black file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 cursor-pointer outline-none" />
                        </div>
                    </div>

                    <div className="bg-blue-50/50 border border-blue-100 p-6 rounded-2xl mb-8 flex justify-between items-center">
                        <div><h4 className="font-black text-slate-800 text-sm mb-1">Send Welcome Emails</h4><p className="text-xs text-slate-500 font-medium">Automatically dispatch login credentials.</p></div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={sendWelcomeEmails} onChange={() => setSendWelcomeEmails(!sendWelcomeEmails)} className="sr-only peer" />
                            <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
                        </label>
                    </div>

                    <div className="text-center pt-4 border-t border-slate-100">
                        {uploadStatus && <p className="text-sm font-bold text-blue-600 mb-6 bg-blue-50 py-3 rounded-xl border border-blue-100 animate-pulse">{uploadStatus}</p>}
                        <button onClick={executeMigration} disabled={isUploading || parsedData.length === 0} className="bg-blue-600 hover:bg-blue-700 text-white font-black px-10 py-5 rounded-2xl shadow-xl shadow-blue-500/30 transition-all transform hover:-translate-y-1 text-lg disabled:opacity-50 disabled:hover:translate-y-0 w-full md:w-auto">
                            {isUploading ? 'Executing Bulk Import...' : 'Start Secure Upload'}
                        </button>
                    </div>
                </div>
            )}

            {/* --- TAB 2: SESSION PROMOTION --- */}
            {activeTab === 'promotion' && (
                <div className="space-y-6">
                    {/* Bulk Promotion Block */}
                    <div className="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-slate-200">
                        <h2 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-3"><span className="text-3xl">🔄</span> Session Transition</h2>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                            <div><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Analyze Results From (Year)</label><input type="text" value={currentSession} onChange={e => setCurrentSession(e.target.value)} className="w-full p-4 border border-slate-200 bg-slate-50 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500 outline-none" /></div>
                            <div><label className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 block">Promote To (Year)</label><input type="text" value={nextSession} onChange={e => setNextSession(e.target.value)} className="w-full p-4 border border-slate-200 bg-slate-50 rounded-xl font-bold focus:ring-2 focus:ring-emerald-500 outline-none" /></div>
                        </div>

                        <div className="bg-emerald-50/50 border border-emerald-100 p-6 rounded-2xl mb-8 flex justify-between items-center">
                            <div><h4 className="font-black text-slate-800 text-sm mb-1">Promote Passed Students Only</h4><p className="text-xs text-slate-500 font-medium">Verify exam results before upgrading class grades. Failed students remain unpromoted.</p></div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" checked={promoteOnlyPassed} onChange={() => setPromoteOnlyPassed(!promoteOnlyPassed)} className="sr-only peer" />
                                <div className="w-14 h-7 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                            </label>
                        </div>

                        <div className="text-center pt-4 border-t border-slate-100">
                            <button onClick={executePromotion} disabled={isPromoting} className="bg-slate-900 hover:bg-black text-white font-black px-10 py-5 rounded-2xl shadow-xl transition-all transform hover:-translate-y-1 text-lg disabled:opacity-50 w-full md:w-auto">
                                {isPromoting ? 'Executing Database Update...' : 'Execute Yearly Promotion Cycle'}
                            </button>
                            {promotionLog && <div className="mt-8 bg-slate-900 text-emerald-400 p-6 rounded-2xl font-mono text-sm text-left shadow-inner border border-slate-800 whitespace-pre-line leading-relaxed">{promotionLog}</div>}
                        </div>
                    </div>

                    {/* Unpromoted Students Management Block */}
                    <div className="bg-white rounded-[2rem] shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50">
                            <div>
                                <h3 className="font-black text-slate-800 text-xl flex items-center gap-2"><span>⚠️</span> Unpromoted Students Manager</h3>
                                <p className="text-xs font-bold text-slate-500 mt-1">Review students who failed or missed exams for <b>{currentSession}</b> and promote them manually.</p>
                            </div>
                            <button onClick={fetchSkippedStudents} disabled={isLoadingSkipped} className="bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-black px-5 py-2.5 rounded-xl shadow-sm transition-all disabled:opacity-50 flex items-center gap-2">
                                {isLoadingSkipped ? 'Scanning...' : '🔍 Load Unpromoted List'}
                            </button>
                        </div>

                        {skippedStudents.length > 0 && (
                            <div className="p-6">
                                {/* Filters */}
                                <div className="flex flex-col md:flex-row gap-4 mb-6">
                                    <input type="text" placeholder="Search Name or Reg No..." value={searchQ} onChange={e => setSearchQ(e.target.value)} className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500" />
                                    <select value={filterStream} onChange={e => setFilterStream(e.target.value)} className="p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                                        <option value="">All Streams</option>
                                        {uniqueStreams.map(str => <option key={str} value={str}>{str}</option>)}
                                    </select>
                                    <select value={filterCourse} onChange={e => setFilterCourse(e.target.value)} className="p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-sm focus:ring-2 focus:ring-blue-500">
                                        <option value="">All Courses</option>
                                        {uniqueCourses.map(crs => <option key={crs} value={crs}>{crs}</option>)}
                                    </select>
                                </div>

                                {/* Table */}
                                <div className="overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full text-left bg-white text-sm whitespace-nowrap">
                                        <thead className="bg-slate-50 border-b border-slate-200">
                                            <tr>
                                                <th className="p-4 font-black text-slate-500 uppercase tracking-widest text-[10px]">Student Info</th>
                                                <th className="p-4 font-black text-slate-500 uppercase tracking-widest text-[10px]">Current Class</th>
                                                <th className="p-4 font-black text-slate-500 uppercase tracking-widest text-[10px]">Hold Reason</th>
                                                <th className="p-4 font-black text-slate-500 uppercase tracking-widest text-[10px] text-right">Action</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {filteredSkipped.map((st) => (
                                                <tr key={st.id} className="hover:bg-red-50/30 transition-colors">
                                                    <td className="p-4">
                                                        <p className="font-bold text-slate-900">{st.name}</p>
                                                        <p className="font-mono text-[10px] font-bold text-slate-500 mt-0.5">{st.registration_no}</p>
                                                    </td>
                                                    <td className="p-4">
                                                        <span className="bg-slate-100 text-slate-700 font-bold px-2 py-1 rounded text-xs">{st.class_grade}</span>
                                                    </td>
                                                    <td className="p-4">
                                                        <span className="text-red-600 font-black text-xs flex items-center gap-1">❌ {st.reason}</span>
                                                    </td>
                                                    <td className="p-4 text-right">
                                                        <button onClick={() => handleManualPromote(st)} className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-black px-4 py-2 rounded-lg text-xs shadow-sm transition-colors">
                                                            Manual Promote
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {filteredSkipped.length === 0 && (
                                                <tr><td colSpan="4" className="p-8 text-center font-bold text-slate-400">No students match your search filters.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}