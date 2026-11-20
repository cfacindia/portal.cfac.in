"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; // IMPORTED PORTALS TO FIX LAYOUT BUG!

export default function SchoolStudentRegistry() {
    const [school, setSchool] = useState(null);
    const [permissions, setPermissions] = useState({});
    
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mounted, setMounted] = useState(false); // NEEDED FOR PORTALS
    
    const [activeTab, setActiveTab] = useState('Active'); 
    const [courseFilter, setCourseFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const [viewStudent, setViewStudent] = useState(null);
    const [editStudent, setEditStudent] = useState(null);
    const [cashStudent, setCashStudent] = useState(null);
    
    const [studentInvoices, setStudentInvoices] = useState([]);
    const [invoiceLoading, setInvoiceLoading] = useState(false);

    // --- TIMELINE STATE ---
    const [timeline, setTimeline] = useState([]);
    const [timelineLoading, setTimelineLoading] = useState(false);
    const [newTimeline, setNewTimeline] = useState({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
    const [isSubmittingTimeline, setIsSubmittingTimeline] = useState(false);
    const [editTimelineId, setEditTimelineId] = useState(null); // Tracks if we are editing an entry

    useEffect(() => {
        setMounted(true);
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        const regConfig = parsedSchool.features_config?.student_registry || {};
        setPermissions({
            download_report: regConfig.download_report !== false,
            edit_profile: regConfig.edit_profile !== false,
            mark_fees_cash: regConfig.mark_fees_cash !== false,
            suspend_students: regConfig.suspend_students !== false,
            student_timeline: regConfig.student_timeline !== false
        });

        fetchMyStudents(parsedSchool.code);
    }, []);

    const fetchMyStudents = async (code) => {
        try {
            const res = await fetch('http://localhost:5000/api/students');
            if (res.ok) {
                const allStudents = await res.json();
                const myStudents = allStudents.filter(s => s.school_code === code);
                setStudents(myStudents);
                setFilteredStudents(myStudents);
            }
        } catch (error) {
            console.error("Failed to fetch students", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let result = students;
        if (courseFilter) result = result.filter(s => s.class_grade === courseFilter);
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(s => 
                s.name.toLowerCase().includes(q) || 
                s.registration_no.toLowerCase().includes(q) ||
                (s.contact_phone && s.contact_phone.includes(q))
            );
        }
        setFilteredStudents(result);
    }, [courseFilter, searchQuery, students]);

    const availableCourses = [...new Set(students.map(s => s.class_grade))].filter(Boolean);

    const activeStudents = filteredStudents.filter(s => s.enrollment_status === 'Active');
    const disabledStudents = filteredStudents.filter(s => s.enrollment_status === 'Disabled');

    let displayStudents = activeStudents;
    if (activeTab === 'Disabled') displayStudents = disabledStudents;

    const handleDisable = async (id) => {
        if(window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
            try {
                const res = await fetch(`http://localhost:5000/api/students/${id}/disable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Suspended Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to suspend student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    const handleEnable = async (id) => {
        if(window.confirm("Reactivate this student account and restore portal access?")) {
            try {
                const res = await fetch(`http://localhost:5000/api/students/${id}/enable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Reactivated Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to reactivate student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    // --- TIMELINE LOGIC ---
    const fetchTimeline = async (registration_no) => {
        setTimelineLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/timeline/${registration_no}`);
            if (res.ok) setTimeline(await res.json());
        } catch (e) { console.error(e); } finally { setTimelineLoading(false); }
    };

    const handleOpenViewProfile = (student) => {
        setViewStudent(student);
        if (permissions.student_timeline) {
            fetchTimeline(student.registration_no);
        }
    };

    const submitTimelineEntry = async (e) => {
        e.preventDefault();
        setIsSubmittingTimeline(true);
        
        const formData = new FormData();
        formData.append('registration_no', viewStudent.registration_no);
        formData.append('school_code', school.code);
        formData.append('category', newTimeline.category);
        formData.append('title', newTimeline.title);
        formData.append('message', newTimeline.message);
        formData.append('is_visible_to_student', newTimeline.is_visible_to_student);
        formData.append('created_by', 'School Administration');
        if (newTimeline.attachment) formData.append('attachment', newTimeline.attachment);

        try {
            // Uses PUT if editing, POST if creating new
            const url = editTimelineId ? `http://localhost:5000/api/timeline/${editTimelineId}` : 'http://localhost:5000/api/timeline';
            const method = editTimelineId ? 'PUT' : 'POST';

            const res = await fetch(url, { method, body: formData });
            if (res.ok) {
                setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
                setEditTimelineId(null);
                fetchTimeline(viewStudent.registration_no);
            } else { alert("Failed to save entry."); }
        } catch (err) { alert("Network Error"); } finally { setIsSubmittingTimeline(false); }
    };

    const handleEditTimelineClick = (entry) => {
        setNewTimeline({
            title: entry.title,
            category: entry.category,
            message: entry.message,
            is_visible_to_student: entry.is_visible_to_student,
            attachment: null
        });
        setEditTimelineId(entry.id);
    };

    const toggleTimelineVisibility = async (id, currentStatus) => {
        try {
            const res = await fetch(`http://localhost:5000/api/timeline/${id}/visibility`, { 
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_visible_to_student: !currentStatus })
            });
            if (res.ok) fetchTimeline(viewStudent.registration_no);
        } catch (e) { alert("Failed to update visibility"); }
    };

    const deleteTimelineEntry = async (id) => {
        if (!window.confirm("Delete this timeline entry completely?")) return;
        try {
            const res = await fetch(`http://localhost:5000/api/timeline/${id}`, { method: 'DELETE' });
            if (res.ok) {
                if (editTimelineId === id) {
                    setEditTimelineId(null);
                    setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
                }
                fetchTimeline(viewStudent.registration_no);
            }
        } catch (e) { alert("Failed to delete"); }
    };

    const getTimelineIcon = (category) => {
        switch(category) {
            case 'Warning': return <span className="text-red-500 bg-red-100 p-1.5 rounded-full">🔴</span>;
            case 'Appreciation': return <span className="text-emerald-500 bg-emerald-100 p-1.5 rounded-full">⭐</span>;
            case 'Fee Reminder': return <span className="text-orange-500 bg-orange-100 p-1.5 rounded-full">💰</span>;
            default: return <span className="text-blue-500 bg-blue-100 p-1.5 rounded-full">📘</span>;
        }
    };

    const exportToPremiumExcel = () => {
        const tableHTML = `
            <html xmlns:x="urn:schemas-microsoft-com:office:excel">
            <head>
                <meta charset="utf-8">
                <style>
                    table { border-collapse: collapse; width: 100%; font-family: 'Segoe UI', Arial, sans-serif; }
                    th { background-color: #1e3a8a; color: white; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                    td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
                    .title-row { background-color: #ffffff; color: #0f172a; font-size: 20px; font-weight: bold; text-align: center; border: none; }
                    .subtitle-row { background-color: #ffffff; color: #475569; font-size: 14px; text-align: center; border: none; font-weight: bold; }
                    .meta-row { background-color: #ffffff; color: #64748b; font-size: 12px; text-align: center; border: none; }
                </style>
            </head>
            <body>
                <table>
                    <tr><td colspan="12" class="title-row">CONTEMPORARY FOUNDATION FOR ART AND CRAFT (CFAC)</td></tr>
                    <tr><td colspan="12" class="subtitle-row">Official Student Registry Report - ${school?.name} (${school?.code})</td></tr>
                    <tr><td colspan="12" class="meta-row">Report Generated on: ${new Date().toLocaleString()} | Category: ${activeTab} | Records: ${displayStudents.length}</td></tr>
                    <tr><td colspan="12" style="border: none;"></td></tr>
                    <tr>
                        <th>Registration No.</th>
                        <th>Student Name</th>
                        <th>Course / Grade</th>
                        <th>Status</th>
                        <th>Date of Birth</th>
                        <th>Gender</th>
                        <th>Father's Name</th>
                        <th>Mother's Name</th>
                        <th>Contact Phone</th>
                        <th>Email Address</th>
                        <th>Full Address</th>
                        <th>Portal Password</th>
                    </tr>
                    ${displayStudents.map(s => `
                        <tr>
                            <td style="mso-number-format:'\@';">${s.registration_no}</td>
                            <td><strong>${s.name}</strong></td>
                            <td>${s.class_grade}</td>
                            <td style="color: ${s.enrollment_status === 'Active' ? '#166534' : '#b45309'}; font-weight: bold;">${s.enrollment_status}</td>
                            <td>${s.dob ? new Date(s.dob).toLocaleDateString() : 'N/A'}</td>
                            <td>${s.gender || 'N/A'}</td>
                            <td>${s.father_name || 'N/A'}</td>
                            <td>${s.mother_name || 'N/A'}</td>
                            <td style="mso-number-format:'\@';">${s.contact_phone || 'N/A'}</td>
                            <td>${s.email || 'N/A'}</td>
                            <td>${s.address || 'N/A'}</td>
                            <td style="font-family: monospace; font-weight: bold; color: #2563eb;">
                                ${s.enrollment_status === 'Pending' ? '[Hidden - Pending]' : (s.password || 'N/A')}
                            </td>
                        </tr>
                    `).join('')}
                </table>
            </body>
            </html>
        `;
        
        const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `CFAC_Registry_${school?.code}_${activeTab}_${new Date().getTime()}.xls`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handlePrintPDF = () => {
        const printContent = document.getElementById('print-data-container').innerHTML;
        
        let printFrame = document.getElementById('cfac-print-frame');
        if (!printFrame) {
            printFrame = document.createElement('iframe');
            printFrame.id = 'cfac-print-frame';
            printFrame.style.position = 'absolute';
            printFrame.style.top = '-9999px';
            printFrame.style.left = '-9999px';
            document.body.appendChild(printFrame);
        }
        
        const frameDoc = printFrame.contentWindow.document;
        frameDoc.open();
        frameDoc.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Student Registry - ${school?.name}</title>
                    <style>
                        @page { size: landscape; margin: 15mm; }
                        body { 
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                            -webkit-print-color-adjust: exact !important; 
                            print-color-adjust: exact !important; 
                            color: #0f172a; 
                            background: white;
                        }
                        .print-header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 10px; margin-bottom: 20px; }
                        .print-header h1 { font-size: 22px; font-weight: 900; margin: 0; color: #0f172a; text-transform: uppercase; }
                        .print-header h2 { font-size: 16px; font-weight: bold; margin: 5px 0 0 0; color: #334155; }
                        .print-header p { font-size: 12px; color: #64748b; margin: 5px 0 0 0; }
                        
                        table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 20px; page-break-inside: auto; }
                        tr { page-break-inside: avoid; page-break-after: auto; }
                        thead { display: table-header-group; }
                        
                        th { background-color: #1e3a8a !important; color: white !important; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-weight: bold; }
                        td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
                        
                        .font-mono { font-family: monospace; }
                        .text-blue { color: #1e40af; font-weight: bold; }
                        .text-green { color: #166534; font-weight: bold; }
                        .text-orange { color: #b45309; font-weight: bold; }
                        .print-footer { margin-top: 30px; text-align: right; font-size: 10px; color: #64748b; page-break-inside: avoid; }
                        strong { font-weight: bold; }
                    </style>
                </head>
                <body>
                    ${printContent}
                </body>
            </html>
        `);
        frameDoc.close();
        
        setTimeout(() => {
            printFrame.contentWindow.focus();
            printFrame.contentWindow.print();
        }, 500);
    };

    const openCashModal = async (student) => {
        if (student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled') {
            alert(`Cannot collect fees. This student is currently ${student.enrollment_status}.`);
            return;
        }
        setCashStudent(student);
        setInvoiceLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/invoices/${student.registration_no}`);
            if (res.ok) setStudentInvoices(await res.json());
        } catch (e) {} finally { setInvoiceLoading(false); }
    };

    const markAsCashPaid = async (invoiceId) => {
        if (!confirm("Are you sure you want to mark this fee as PAID via Cash? This will immediately generate a receipt.")) return;
        try {
            const res = await fetch(`http://localhost:5000/api/invoices/${invoiceId}/approve`, { method: 'PUT' });
            if (res.ok) {
                alert("Fee successfully marked as Paid!");
                openCashModal(cashStudent); 
            }
        } catch (e) { alert("Network error."); }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`http://localhost:5000/api/students/${editStudent.id}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editStudent)
            });
            if (res.ok) {
                alert("Profile Updated Successfully!");
                setEditStudent(null);
                fetchMyStudents(school.code);
            } else { alert("Failed to update profile."); }
        } catch (error) { alert("Network Error"); }
    };

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse">Loading Student Registry...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12 relative">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">🎓</span> Student Registry
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Manage enrollments, passwords, and fee collections for your school.</p>
                </div>
                
                {permissions.download_report && (
                    <div className="flex gap-3 w-full md:w-auto">
                        <button onClick={exportToPremiumExcel} className="flex-1 md:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-5 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 border border-emerald-200 shadow-sm">
                            <span>📊</span> Export Excel
                        </button>
                        <button onClick={handlePrintPDF} className="flex-1 md:flex-none bg-red-50 hover:bg-red-100 text-red-700 font-bold px-5 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 border border-red-200 shadow-sm">
                            <span>📄</span> Print PDF
                        </button>
                    </div>
                )}
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
                    <input 
                        type="text" placeholder="Search by Name, Reg No, or Phone..." 
                        value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium"
                    />
                </div>
                <div className="w-full md:w-64 shrink-0">
                    <select 
                        value={courseFilter} onChange={e => setCourseFilter(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700"
                    >
                        <option value="">All Courses</option>
                        {availableCourses.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            <div className="flex border-b border-slate-200 mb-4 overflow-x-auto custom-scrollbar">
                <button onClick={() => setActiveTab('Active')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-black text-sm transition-colors ${activeTab === 'Active' ? 'text-blue-700 border-b-4 border-blue-600' : 'text-slate-400 hover:text-slate-700'}`}>
                    Active Students ({activeStudents.length})
                </button>
                <button onClick={() => setActiveTab('Disabled')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-black text-sm transition-colors flex items-center gap-2 ${activeTab === 'Disabled' ? 'text-red-600 border-b-4 border-red-600' : 'text-slate-400 hover:text-slate-700'}`}>
                    Suspended IDs
                    {disabledStudents.length > 0 && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full shadow-sm">{disabledStudents.length}</span>}
                </button>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse whitespace-nowrap min-w-max">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                <th className="p-4 font-black">Student Info</th>
                                <th className="p-4 font-black">Course / Grade</th>
                                <th className="p-4 font-black">Contact</th>
                                <th className="p-4 font-black text-center">Status</th>
                                <th className="p-4 font-black text-right min-w-[150px]">Operations</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {displayStudents.length === 0 ? (
                                <tr><td colSpan="5" className="p-8 text-center text-slate-400 font-bold">No students found matching your criteria in this tab.</td></tr>
                            ) : (
                                displayStudents.map(student => (
                                    <tr key={student.id} className={`transition-colors ${student.enrollment_status === 'Disabled' ? 'bg-red-50/30' : 'hover:bg-blue-50/30'}`}>
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-300 shadow-sm">
                                                    {student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 font-black text-xs">{student.name.charAt(0)}</span>}
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900">{student.name}</p>
                                                    <p className="text-[10px] font-bold text-blue-600 font-mono mt-0.5">{student.registration_no}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <span className="bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-lg border border-slate-200 shadow-sm">{student.class_grade}</span>
                                        </td>
                                        <td className="p-4 text-xs font-medium text-slate-600">
                                            <p>📞 {student.contact_phone || 'N/A'}</p>
                                            <p className="mt-1">📧 {student.email || 'N/A'}</p>
                                        </td>
                                        <td className="p-4 text-center">
                                            {student.enrollment_status === 'Pending' && <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse border border-orange-200 shadow-sm">Under Review</span>}
                                            {student.enrollment_status === 'Active' && <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-200 shadow-sm">Active</span>}
                                            {student.enrollment_status === 'Disabled' && <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-red-200 shadow-sm">Suspended</span>}
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button onClick={() => handleOpenViewProfile(student)} className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-colors text-sm shadow-sm" title="View Profile">👁️</button>
                                                
                                                {permissions.edit_profile && (
                                                    <button onClick={() => setEditStudent(student)} className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors text-sm shadow-sm" title="Edit Profile">✏️</button>
                                                )}
                                                
                                                {permissions.suspend_students && student.enrollment_status === 'Active' && (
                                                    <button onClick={() => handleDisable(student.id)} title="Suspend Student" className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg text-sm border border-amber-200 shadow-sm transition-transform active:scale-90">
                                                        ⏸️
                                                    </button>
                                                )}
                                                {permissions.suspend_students && student.enrollment_status === 'Disabled' && (
                                                    <button onClick={() => handleEnable(student.id)} title="Re-activate Student" className="p-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-sm border border-emerald-200 shadow-sm transition-transform active:scale-90">
                                                        ▶️
                                                    </button>
                                                )}

                                                {permissions.mark_fees_cash && (
                                                    <button onClick={() => openCashModal(student)} className={`p-2 rounded-lg transition-colors text-sm shadow-sm ${student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200'}`} title="Collect Cash">💵</button>
                                                )}
                                            </div>

                                            {student.enrollment_status === 'Disabled' && student.disabled_at && (
                                               <span className="text-[9px] text-red-500 font-bold block mt-2 tracking-widest uppercase">
                                                   Disabled: {new Date(student.disabled_at).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})}
                                               </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div id="print-data-container" style={{ display: 'none' }}>
                <div className="print-header">
                    <h1>Contemporary Foundation For Art and Craft (CFAC)</h1>
                    <h2>Official Student Registry Report - {activeTab} Category</h2>
                    <p>Institution: <strong>{school?.name} ({school?.code})</strong> | Generated: {new Date().toLocaleString()}</p>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>Reg. No.</th>
                            <th>Student Name</th>
                            <th>Course</th>
                            <th>Status</th>
                            <th>Gender / DOB</th>
                            <th>Parents Info</th>
                            <th>Contact Details</th>
                            <th>Address</th>
                            <th>Portal Password</th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayStudents.map(student => (
                            <tr key={'print-'+student.id}>
                                <td className="font-mono">{student.registration_no}</td>
                                <td><strong>{student.name}</strong></td>
                                <td>{student.class_grade}</td>
                                <td className={student.enrollment_status === 'Active' ? 'text-green' : 'text-orange'}>{student.enrollment_status}</td>
                                <td>{student.gender || '-'}<br/>{student.dob ? new Date(student.dob).toLocaleDateString() : '-'}</td>
                                <td>F: {student.father_name || '-'}<br/>M: {student.mother_name || '-'}</td>
                                <td>{student.contact_phone || '-'}<br/>{student.email || '-'}</td>
                                <td>{student.address || '-'}</td>
                                <td className="font-mono text-blue">
                                    {student.enrollment_status === 'Pending' ? '[Pending]' : (student.password || '-')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="print-footer">
                    <p>Total Records: {displayStudents.length}</p>
                    <p>Authorized Signature: _______________________</p>
                </div>
            </div>

            {/* ======================================================================================= */}
            {/* PORTALS: ALL MODALS WRAPPED IN createPortal TO BYPASS LAYOUT CSS BUGS                     */}
            {/* ======================================================================================= */}
            
            {mounted && typeof document !== 'undefined' && viewStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-2 sm:p-4">
                    <div className={`bg-white rounded-3xl shadow-2xl w-full ${permissions.student_timeline ? 'max-w-6xl' : 'max-w-lg'} overflow-hidden animate-fade-in flex flex-col max-h-[95vh] sm:max-h-[90vh]`}>
                        
                        {/* Header */}
                        <div className={`bg-gradient-to-r shrink-0 ${viewStudent.enrollment_status === 'Disabled' ? 'from-red-600 to-red-800' : 'from-blue-600 to-indigo-600'} p-5 sm:p-6 text-white flex justify-between items-center`}>
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/20 border-2 border-white/50 overflow-hidden p-0.5 shrink-0">
                                    {viewStudent.photo_url ? <img src={`http://localhost:5000/api${viewStudent.photo_url}`} className="w-full h-full object-cover rounded-full" /> : <div className="w-full h-full bg-white/20 rounded-full flex items-center justify-center font-black">{viewStudent.name.charAt(0)}</div>}
                                </div>
                                <div>
                                    <h3 className="text-lg sm:text-xl font-black">{viewStudent.name}</h3>
                                    <p className="text-white/80 font-mono text-xs sm:text-sm">{viewStudent.registration_no}</p>
                                </div>
                            </div>
                            <button onClick={() => { setViewStudent(null); setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/30 text-white font-bold text-xl transition-colors">✕</button>
                        </div>

                        {/* Body */}
                        <div className={`flex flex-col ${permissions.student_timeline ? 'lg:flex-row' : ''} overflow-y-auto custom-scrollbar flex-1 bg-slate-50`}>
                            
                            {/* LEFT COLUMN: Student Details */}
                            <div className={`p-5 sm:p-6 space-y-4 ${permissions.student_timeline ? 'lg:w-[35%] lg:border-r border-slate-200 bg-white' : 'w-full bg-white'}`}>
                                {viewStudent.enrollment_status === 'Pending' && (
                                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-bold text-center">
                                        ⏳ Application is pending verification from CFAC HQ.
                                    </div>
                                )}
                                {viewStudent.enrollment_status === 'Disabled' && (
                                    <div className="bg-red-50 p-3 rounded-xl border border-red-200 text-red-700 text-xs font-bold text-center flex flex-col">
                                        <span>⚠️ ACCOUNT SUSPENDED</span>
                                        <span className="text-[10px] mt-0.5">They currently have no access to the Student Portal.</span>
                                    </div>
                                )}
                                <div className="grid grid-cols-2 gap-3 sm:gap-4 text-sm">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100"><p className="text-[10px] font-bold text-slate-400 uppercase">Course</p><p className="font-bold text-slate-800">{viewStudent.class_grade}</p></div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Portal Password</p>
                                        <p className={`font-mono font-bold ${viewStudent.enrollment_status === 'Pending' ? 'text-amber-500 text-xs' : 'text-blue-600'}`}>
                                            {viewStudent.enrollment_status === 'Pending' ? 'Hidden (Pending)' : viewStudent.password}
                                        </p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100"><p className="text-[10px] font-bold text-slate-400 uppercase">Father's Name</p><p className="font-bold text-slate-800">{viewStudent.father_name || '-'}</p></div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100"><p className="text-[10px] font-bold text-slate-400 uppercase">Phone</p><p className="font-bold text-slate-800">{viewStudent.contact_phone || '-'}</p></div>
                                </div>
                                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-sm">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Full Address</p>
                                    <p className="font-bold text-slate-800">{viewStudent.address || '-'}</p>
                                </div>
                            </div>

                            {/* RIGHT COLUMN: Student Timeline */}
                            {permissions.student_timeline && (
                                <div className="flex-1 p-5 sm:p-6 flex flex-col gap-6 lg:w-[65%]">
                                    
                                    {/* Add / Edit Entry Form */}
                                    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden shrink-0 ${editTimelineId ? 'border-amber-400 shadow-amber-100' : 'border-blue-100'}`}>
                                        <div className={`p-3 border-b px-4 flex justify-between items-center ${editTimelineId ? 'bg-amber-50 border-amber-200' : 'bg-blue-50/50 border-blue-100'}`}>
                                            <h4 className={`text-sm font-black uppercase tracking-widest ${editTimelineId ? 'text-amber-700' : 'text-blue-900'}`}>
                                                {editTimelineId ? '✏️ Edit Timeline Entry' : '📝 Add Timeline Entry'}
                                            </h4>
                                            {editTimelineId && (
                                                <button onClick={() => { setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="text-xs font-bold text-amber-800 hover:underline">
                                                    Cancel Edit
                                                </button>
                                            )}
                                        </div>
                                        <form onSubmit={submitTimelineEntry} className="p-4 space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <div className="sm:col-span-2">
                                                    <input type="text" placeholder="Title (e.g., Warning Letter, Top Performer)" value={newTimeline.title} onChange={e => setNewTimeline({...newTimeline, title: e.target.value})} required className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 font-bold" />
                                                </div>
                                                <div>
                                                    <select value={newTimeline.category} onChange={e => setNewTimeline({...newTimeline, category: e.target.value})} className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 font-bold text-slate-700">
                                                        <option value="Info">📘 Info</option>
                                                        <option value="Warning">🔴 Warning</option>
                                                        <option value="Appreciation">⭐ Appreciation</option>
                                                        <option value="Fee Reminder">💰 Fee Reminder</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <textarea placeholder="Write your official remarks here..." value={newTimeline.message} onChange={e => setNewTimeline({...newTimeline, message: e.target.value})} required className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 font-medium" rows="2"></textarea>
                                            
                                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                <div className="flex items-center gap-3 w-full sm:w-auto overflow-hidden">
                                                    <label className="shrink-0 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-100 shadow-sm flex items-center gap-2">
                                                        📎 {editTimelineId ? 'Replace File' : 'Attach File'}
                                                        <input type="file" className="hidden" onChange={e => setNewTimeline({...newTimeline, attachment: e.target.files[0]})} />
                                                    </label>
                                                    {newTimeline.attachment && <span className="text-[10px] text-emerald-600 font-bold truncate pr-2">{newTimeline.attachment.name}</span>}
                                                </div>

                                                <label className="flex items-center gap-2 cursor-pointer group bg-white border border-slate-200 px-3 py-1.5 rounded-lg w-full sm:w-auto justify-center shadow-sm">
                                                    <input type="checkbox" checked={newTimeline.is_visible_to_student} onChange={e => setNewTimeline({...newTimeline, is_visible_to_student: e.target.checked})} className="w-3.5 h-3.5 accent-blue-600" />
                                                    <span className={`text-[10px] font-black uppercase tracking-wider ${newTimeline.is_visible_to_student ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
                                                        {newTimeline.is_visible_to_student ? '👀 Visible to Student' : '🔒 Hidden (Admin Only)'}
                                                    </span>
                                                </label>
                                                
                                                <button type="submit" disabled={isSubmittingTimeline} className={`text-white font-bold text-xs px-5 py-2 rounded-lg transition-transform active:scale-95 disabled:opacity-50 w-full sm:w-auto shadow-sm ${editTimelineId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-black'}`}>
                                                    {isSubmittingTimeline ? 'Saving...' : (editTimelineId ? 'Update Entry' : 'Post Entry')}
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    {/* Timeline List */}
                                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex-1 flex flex-col min-h-[300px]">
                                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Historical Records</h4>
                                        
                                        {timelineLoading ? (
                                            <div className="flex-1 flex items-center justify-center text-slate-400 font-bold animate-pulse text-sm">Loading records...</div>
                                        ) : timeline.length === 0 ? (
                                            <div className="flex-1 flex items-center justify-center text-slate-400 font-medium text-sm">No timeline entries found for this student.</div>
                                        ) : (
                                            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                                                {timeline.map(entry => (
                                                    <div key={entry.id} className="relative pl-8 pb-4 group">
                                                        <div className="absolute left-0 top-0 h-full w-px bg-slate-200 ml-3.5 group-last:bg-transparent"></div>
                                                        <div className="absolute left-0 top-0 border-[3px] border-white shadow-sm rounded-full bg-white z-10">
                                                            {getTimelineIcon(entry.category)}
                                                        </div>
                                                        <div className={`bg-slate-50 border ${entry.id === editTimelineId ? 'border-amber-300 ring-2 ring-amber-100' : (entry.category==='Warning'?'border-red-100':entry.category==='Appreciation'?'border-emerald-100':entry.category==='Fee Reminder'?'border-orange-100':'border-slate-200')} p-3.5 rounded-2xl shadow-sm transition-colors hover:shadow-md`}>
                                                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                                                                <div>
                                                                    <h5 className="font-bold text-slate-900 text-sm leading-tight">{entry.title}</h5>
                                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{new Date(entry.created_at).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}</p>
                                                                </div>
                                                                <div className="flex items-center gap-2 shrink-0">
                                                                    <button onClick={() => toggleTimelineVisibility(entry.id, entry.is_visible_to_student)} title="Toggle Student Visibility" className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider border ${entry.is_visible_to_student ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-slate-200 text-slate-500 border-slate-300'}`}>
                                                                        {entry.is_visible_to_student ? '👀 Visible' : '🔒 Hidden'}
                                                                    </button>
                                                                    
                                                                    {/* EDIT BUTTON ADDED */}
                                                                    <button onClick={() => handleEditTimelineClick(entry)} className="text-blue-500 hover:text-blue-700 bg-white border border-slate-200 rounded p-1 shadow-sm transition-colors" title="Edit">✏️</button>
                                                                    
                                                                    <button onClick={() => deleteTimelineEntry(entry.id)} className="text-red-400 hover:text-red-600 bg-white border border-slate-200 rounded p-1 shadow-sm transition-colors" title="Delete">🗑️</button>
                                                                </div>
                                                            </div>
                                                            <p className="text-slate-700 text-xs sm:text-sm font-medium leading-relaxed bg-white p-3 rounded-xl border border-slate-100 whitespace-pre-wrap">{entry.message}</p>
                                                            {entry.attachment_url && (
                                                                <div className="mt-3">
                                                                    <a href={`http://localhost:5000/api${entry.attachment_url}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-colors shadow-sm">
                                                                        📎 View Attachment
                                                                    </a>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                        </div>
                    </div>
                </div>
            , document.body)}

            {/* CASH MODAL WRAPPED IN PORTAL */}
            {mounted && typeof document !== 'undefined' && cashStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="text-xl font-black text-slate-800">Cash Collection</h3>
                                <p className="text-sm font-medium text-slate-500 mt-1">Accepting cash for <span className="font-bold text-blue-600">{cashStudent.name}</span></p>
                            </div>
                            <button onClick={() => setCashStudent(null)} className="w-8 h-8 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full font-bold transition-colors">✕</button>
                        </div>
                        <div className="p-6 overflow-y-auto bg-slate-50/50 flex-1 custom-scrollbar">
                            {invoiceLoading ? (
                                <p className="text-center text-slate-400 font-bold py-10 animate-pulse">Loading fees...</p>
                            ) : (
                                <div className="space-y-3">
                                    {studentInvoices.filter(i => i.status !== 'Paid').length === 0 ? (
                                        <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl shadow-sm">
                                            <span className="text-4xl">🎉</span><p className="font-bold text-slate-700 mt-3">No pending fees!</p>
                                        </div>
                                    ) : (
                                        studentInvoices.filter(i => i.status !== 'Paid').map(inv => (
                                            <div key={inv.id} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-4 hover:border-emerald-200 transition-colors">
                                                <div>
                                                    <p className="font-bold text-slate-800">{inv.fee_category}</p>
                                                    <p className="text-xs font-bold text-slate-400 mt-0.5 uppercase tracking-widest">Due: {inv.due_date ? new Date(inv.due_date).toLocaleDateString() : 'N/A'}</p>
                                                </div>
                                                <div className="flex items-center gap-4 w-full md:w-auto">
                                                    <p className="text-xl font-black text-emerald-700 tracking-tighter">₹{inv.amount}</p>
                                                    <button onClick={() => markAsCashPaid(inv.id)} className="flex-1 md:flex-none bg-slate-900 hover:bg-black text-white font-black px-5 py-3 rounded-xl shadow-md text-sm whitespace-nowrap transition-transform active:scale-95">💵 Collect Cash</button>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            , document.body)}

            {/* EDIT MODAL WRAPPED IN PORTAL */}
            {mounted && typeof document !== 'undefined' && editStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                            <h3 className="text-xl font-black text-slate-800">Edit Student Profile</h3>
                            <button onClick={() => setEditStudent(null)} className="w-8 h-8 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full font-bold transition-colors">✕</button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="overflow-y-auto flex-1 p-6 space-y-4 custom-scrollbar">
                            {editStudent.enrollment_status === 'Pending' && (
                                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-bold text-center mb-4">
                                    ⏳ Editing a Pending application. CFAC HQ will review these changes during verification.
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Student Name</label><input type="text" value={editStudent.name} onChange={e => setEditStudent({...editStudent, name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" required /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Phone Number</label><input type="text" value={editStudent.contact_phone || ''} onChange={e => setEditStudent({...editStudent, contact_phone: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Email Address</label><input type="email" value={editStudent.email || ''} onChange={e => setEditStudent({...editStudent, email: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" /></div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Portal Password</label>
                                    {editStudent.enrollment_status === 'Pending' ? (
                                        <div className="w-full p-3 bg-slate-100 border border-slate-200 rounded-xl mt-1 font-mono font-bold text-slate-400 cursor-not-allowed text-sm flex items-center justify-center">🔒 Hidden until Verification</div>
                                    ) : (
                                        <input type="text" value={editStudent.password || ''} onChange={e => setEditStudent({...editStudent, password: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-mono font-bold text-blue-600 outline-none focus:ring-2 focus:ring-blue-500" required />
                                    )}
                                </div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Father's Name</label><input type="text" value={editStudent.father_name || ''} onChange={e => setEditStudent({...editStudent, father_name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Date of Birth</label><input type="date" value={editStudent.dob ? editStudent.dob.split('T')[0] : ''} onChange={e => setEditStudent({...editStudent, dob: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" /></div>
                                <div className="md:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Full Address</label><textarea value={editStudent.address || ''} onChange={e => setEditStudent({...editStudent, address: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500" rows="2"></textarea></div>
                            </div>
                            <div className="pt-4 border-t border-slate-100 flex justify-end">
                                <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-3 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5">💾 Save Profile</button>
                            </div>
                        </form>
                    </div>
                </div>
            , document.body)}
        </div>
    );
}