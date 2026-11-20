"use client";
import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function SystemManagement() {
    const [user, setUser] = useState(null);
    const [activeTab, setActiveTab] = useState('LOGS');
    const [admins, setAdmins] = useState([]);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    const [filterDate, setFilterDate] = useState('ALL');
    const [filterUser, setFilterUser] = useState('ALL');

    const [showAdminForm, setShowAdminForm] = useState(false);
    const [newAdmin, setNewAdmin] = useState({ full_name: '', email: '', password: '', role: 'Super Admin' });

    useEffect(() => {
        const init = async () => {
            const storedUser = localStorage.getItem('cfac_user');
            let parsedUser = null;
            if (storedUser) {
                try {
                    parsedUser = JSON.parse(storedUser);
                    setUser(parsedUser);
                    
                    if (parsedUser.id !== 1) {
                        window.location.href = '/dashboard';
                        return;
                    }
                } catch (e) {}
            }
            await fetchData();
        };
        init();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [adminRes, logRes] = await Promise.all([
                fetch('http://localhost:5000/api/admins'),
                fetch('http://localhost:5000/api/admin-logs')
            ]);
            if (adminRes.ok) setAdmins(await adminRes.json());
            if (logRes.ok) setLogs(await logRes.json());
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const recordAction = async (actionType, details) => {
        if (!user) return;
        try {
            await fetch('http://localhost:5000/api/admin-logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    admin_name: user.name || 'Admin',
                    admin_email: user.email || 'System',
                    action_type: actionType,
                    details: details
                })
            });
            fetchData(); 
        } catch (e) {}
    };

    const handleAddAdmin = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('http://localhost:5000/api/admins', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newAdmin)
            });
            if (res.ok) {
                alert("New Administrator Created Successfully!");
                setShowAdminForm(false);
                recordAction("System Security", `Created a new admin account for ${newAdmin.full_name}`);
                setNewAdmin({ full_name: '', email: '', password: '', role: 'Super Admin' });
                fetchData();
            } else {
                alert("Failed to create admin.");
            }
        } catch (e) { alert("Network error."); }
    };

    const handleDeleteAdmin = async (id, name) => {
        if (!confirm(`Are you sure you want to revoke system access for ${name}?`)) return;
        try {
            const res = await fetch(`http://localhost:5000/api/admins/${id}`, { method: 'DELETE' });
            if (res.ok) {
                recordAction("System Security", `Revoked access for administrator: ${name}`);
                fetchData();
            } else {
                const err = await res.json();
                alert(err.error || "Failed to delete.");
            }
        } catch (e) {}
    };

    const getFilteredLogs = () => {
        let result = logs;
        if (filterUser !== 'ALL') result = result.filter(log => log.admin_name === filterUser);
        
        if (filterDate !== 'ALL') {
            const now = new Date();
            result = result.filter(log => {
                const logDate = new Date(log.timestamp);
                if (filterDate === 'TODAY') return logDate.toDateString() === now.toDateString();
                if (filterDate === 'THIS_MONTH') return logDate.getMonth() === now.getMonth() && logDate.getFullYear() === now.getFullYear();
                return true;
            });
        }
        return result;
    };

    const displayLogs = getFilteredLogs();
    const uniqueLogUsers = [...new Set(logs.map(l => l.admin_name))];

    // =======================================================================
    // EXPORT: NATIVE EXCEL (CSV) GENERATION
    // =======================================================================
    const handleExcelExport = () => {
        recordAction("Log Export", `Downloaded activity logs as Excel (${displayLogs.length} records)`);

        const headers = ['Date', 'Time', 'Administrator', 'IP Address', 'Action Module', 'Activity Description'];
        
        const csvRows = displayLogs.map(log => {
            const date = new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
            const time = new Date(log.timestamp).toLocaleTimeString();
            const logUser = `"${log.admin_name}"`; 
            const ip = log.ip_address || 'N/A';
            const action = `"${log.action_type}"`;
            const details = `"${(log.details || '').replace(/"/g, '""')}"`;

            return [date, time, logUser, ip, action, details].join(',');
        });

        const csvContent = [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        
        link.setAttribute('href', url);
        link.setAttribute('download', `CFAC_Activity_Logs_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // =======================================================================
    // EXPORT: UPGRADED PREMIUM PDF GENERATOR 
    // =======================================================================
    const handlePdfExport = () => {
        recordAction("Log Export", `Generated PDF activity report (${displayLogs.length} records)`);

        const doc = new jsPDF('landscape'); // A4 Landscape
        
        const logoImg = new Image();
        logoImg.src = '/logo 2.png'; 

        logoImg.onload = () => generateDocument(doc, logoImg);
        logoImg.onerror = () => generateDocument(doc, null); 
    };

    const generateDocument = (doc, logoImg) => {
        const pageWidth = doc.internal.pageSize.width;
        const pageHeight = doc.internal.pageSize.height;

        const tableColumn = ["Date & Time", "Administrator Details", "Action Module", "Activity Description"];
        const tableRows = [];

        displayLogs.forEach(log => {
            const date = new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'});
            const time = new Date(log.timestamp).toLocaleTimeString();
            tableRows.push([
                `${date}\n${time}`,
                `${log.admin_name}\nIP: ${log.ip_address || 'N/A'}`,
                (log.action_type || '').toUpperCase(),
                log.details || ''
            ]);
        });

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: 45, // Started lower to give the header plenty of premium breathing room
            theme: 'grid',
            styles: {
                font: 'helvetica',
                fontSize: 9,
                cellPadding: 5,
                textColor: [51, 65, 85], // Slate-700
                lineColor: [226, 232, 240], // Slate-200
            },
            headStyles: {
                fillColor: [15, 23, 42], // Deep Slate-900 (Premium Dark Header)
                textColor: [255, 255, 255], 
                fontStyle: 'bold',
                halign: 'left'
            },
            alternateRowStyles: {
                fillColor: [248, 250, 252] // Very subtle Slate-50 alternating rows
            },
            columnStyles: {
                0: { cellWidth: 35 }, 
                1: { cellWidth: 50 },
                2: { cellWidth: 35 },
                3: { cellWidth: 'auto' } // Activity description naturally takes the remaining space
            },
            didDrawPage: function (data) {
                // --- PAGE HEADER ---
                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(15, 23, 42); // Slate-900
                doc.text("ADMINISTRATOR ACTIVITY LOGS", 14, 20);

                doc.setFontSize(10);
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(71, 85, 105); // Slate-500
                doc.text("Contemporary Foundation for Art & Craft (C.F.A.C)", 14, 26);

                doc.setFontSize(8);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(100, 116, 139); // Slate-400
                doc.text(`Generated: ${new Date().toLocaleString('en-IN')}   |   Total Records: ${displayLogs.length}   |   Filters: User: ${filterUser} / Period: ${filterDate.replace('_', ' ')}`, 14, 32);

                // Insert CFAC Logo Perfectly Aligned to the Right Margin
                if (logoImg) {
                    const logoWidth = 35;
                    const logoHeight = 18;
                    const marginRight = 14;
                    doc.addImage(logoImg, 'PNG', pageWidth - marginRight - logoWidth, 12, logoWidth, logoHeight, '', 'FAST');
                }

                // Decorative Header Separator Line
                doc.setDrawColor(226, 232, 240); // Slate-200
                doc.setLineWidth(0.5);
                doc.line(14, 36, pageWidth - 14, 36);

                // --- PAGE FOOTER ---
                const footerText = `Securely Generated from My CFAC Portal • Confidential System Data • ${new Date().getFullYear()} © C.F.A.C`;
                doc.setFontSize(8);
                doc.setTextColor(148, 163, 184); // Slate-400
                doc.text(footerText, pageWidth / 2, pageHeight - 10, { align: 'center' });

                const pageStr = `Page ${doc.internal.getNumberOfPages()}`;
                doc.text(pageStr, pageWidth - 14, pageHeight - 10, { align: 'right' });
            },
            margin: { top: 45, bottom: 20, left: 14, right: 14 }
        });

        doc.save(`CFAC_Activity_Logs_${new Date().toISOString().slice(0,10)}.pdf`);
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center h-[60vh] text-blue-600">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mb-5 shadow-sm"></div>
            <p className="font-black tracking-widest uppercase text-sm animate-pulse">Loading System Data...</p>
        </div>
    );

    return (
        <div className="space-y-6 animate-fade-in font-sans pb-12">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-2 h-full bg-slate-900"></div>
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">🛠️</span> System Management
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Manage system administrators and track operational activity.</p>
                </div>
            </div>

            <div className="flex gap-4 border-b border-slate-200">
                <button onClick={() => setActiveTab('LOGS')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'LOGS' ? 'text-blue-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">📋 Admin Activity Logs</span>
                    {activeTab === 'LOGS' && <span className="absolute bottom-0 left-0 w-full h-1 bg-blue-600 rounded-t-full"></span>}
                </button>
                <button onClick={() => setActiveTab('ADMINS')} className={`py-4 px-6 font-black text-sm transition-all relative ${activeTab === 'ADMINS' ? 'text-indigo-700' : 'text-slate-400 hover:text-slate-600'}`}>
                    <span className="flex items-center gap-2">🛡️ Manage Admins</span>
                    {activeTab === 'ADMINS' && <span className="absolute bottom-0 left-0 w-full h-1 bg-indigo-600 rounded-t-full"></span>}
                </button>
            </div>

            {/* TAB 1: ACTIVITY LOGS */}
            {activeTab === 'LOGS' && (
                <div className="space-y-6">
                    
                    {/* Controls Row */}
                    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200 flex flex-col lg:flex-row items-center gap-4 justify-between">
                        <div className="flex flex-wrap gap-4 w-full lg:w-auto">
                            <select value={filterDate} onChange={e => setFilterDate(e.target.value)} className="bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-xl px-4 py-2 outline-none flex-1 lg:flex-none">
                                <option value="ALL">🗓️ All Time</option>
                                <option value="TODAY">⏳ Today</option>
                                <option value="THIS_MONTH">📅 This Month</option>
                            </select>
                            
                            <select value={filterUser} onChange={e => setFilterUser(e.target.value)} className="bg-slate-50 border border-slate-200 text-slate-700 font-bold rounded-xl px-4 py-2 outline-none flex-1 lg:flex-none">
                                <option value="ALL">👤 All Administrators</option>
                                {uniqueLogUsers.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>
                        
                        {/* Native Export Buttons */}
                        <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                            <button onClick={handleExcelExport} className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-5 py-2.5 rounded-xl font-bold transition-all shadow-sm flex items-center justify-center gap-2 flex-1 lg:flex-none">
                                <span>📊</span> Excel
                            </button>
                            <button onClick={handlePdfExport} className="bg-slate-900 hover:bg-black text-white px-5 py-2.5 rounded-xl font-bold transition-all shadow-md flex items-center justify-center gap-2 flex-1 lg:flex-none">
                                <span>🖨️</span> Download PDF
                            </button>
                        </div>
                    </div>

                    {/* UI Display Table */}
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="p-5 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
                            <div>
                                <h3 className="font-black text-slate-800 text-lg uppercase tracking-wide">Administrator Activity Logs</h3>
                                <p className="text-xs text-slate-500 font-medium mt-0.5">Showing {displayLogs.length} records based on applied filters.</p>
                            </div>
                        </div>
                        
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                        <th className="p-4 font-black">Date & Time</th>
                                        <th className="p-4 font-black">Administrator</th>
                                        <th className="p-4 font-black">Action Module</th>
                                        <th className="p-4 font-black">Activity Description</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {displayLogs.length === 0 ? (
                                        <tr><td colSpan="4" className="p-10 text-center text-slate-400 font-bold">No logs found for this filter.</td></tr>
                                    ) : (
                                        displayLogs.map(log => (
                                            <tr key={log.id} className="hover:bg-slate-50/50">
                                                <td className="p-4 align-top w-[130px]">
                                                    <p className="font-bold text-slate-800 text-xs md:text-sm">{new Date(log.timestamp).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}</p>
                                                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">{new Date(log.timestamp).toLocaleTimeString()}</p>
                                                </td>
                                                <td className="p-4 align-top w-[160px]">
                                                    <p className="font-black text-slate-900 text-xs md:text-sm">{log.admin_name}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold mt-0.5 uppercase">{log.ip_address}</p>
                                                </td>
                                                <td className="p-4 align-top w-[140px]">
                                                    <span className="px-2 py-1 bg-slate-100 border border-slate-200 text-[9px] md:text-[10px] font-black text-slate-600 rounded uppercase tracking-widest block w-max">{log.action_type}</span>
                                                </td>
                                                <td className="p-4 align-top text-xs md:text-sm font-medium text-slate-700 break-words">
                                                    {log.details}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* TAB 2: ADMIN MANAGEMENT */}
            {activeTab === 'ADMINS' && (
                <div className="space-y-6">
                    {!showAdminForm ? (
                        <div className="flex justify-end">
                            <button onClick={() => setShowAdminForm(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-all">
                                + Create New Administrator
                            </button>
                        </div>
                    ) : (
                        <div className="bg-indigo-50/50 p-6 md:p-8 rounded-3xl shadow-inner border border-indigo-200 animate-fade-in relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500"></div>
                            <div className="flex justify-between items-center mb-6 border-b border-indigo-100 pb-4">
                                <div>
                                    <h3 className="text-xl font-black text-slate-800">Grant System Access</h3>
                                    <p className="text-sm text-slate-500">Create a new login for a staff member.</p>
                                </div>
                                <button onClick={() => setShowAdminForm(false)} className="text-slate-400 hover:text-red-500 font-bold text-xl">✕</button>
                            </div>
                            
                            <form onSubmit={handleAddAdmin} className="space-y-5">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                                        <input required type="text" value={newAdmin.full_name} onChange={e => setNewAdmin({...newAdmin, full_name: e.target.value})} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold" placeholder="John Doe" />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email / Login ID</label>
                                        <input required type="email" value={newAdmin.email} onChange={e => setNewAdmin({...newAdmin, email: e.target.value})} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold" placeholder="staff@cfac.in" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Initial Password</label>
                                    <input required type="text" value={newAdmin.password} onChange={e => setNewAdmin({...newAdmin, password: e.target.value})} className="w-full mt-1 p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none font-mono font-bold text-blue-600" placeholder="••••••••" />
                                    <p className="text-xs text-slate-500 mt-2 font-medium">The user can change this via the OTP portal after their first login.</p>
                                </div>
                                <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5">
                                    Authorize New Administrator
                                </button>
                            </form>
                        </div>
                    )}

                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                    <th className="p-5 font-black">Staff Profile</th>
                                    <th className="p-5 font-black text-center">System Role</th>
                                    <th className="p-5 font-black text-right">Access Control</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {admins.map(admin => (
                                    <tr key={admin.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="p-5 flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm">
                                                {admin.full_name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-900">{admin.full_name}</p>
                                                <p className="text-xs font-bold text-slate-400 mt-0.5">{admin.email}</p>
                                            </div>
                                        </td>
                                        <td className="p-5 text-center">
                                            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-black uppercase tracking-widest">
                                                {admin.id === 1 ? 'Chief Admin' : 'Super Admin'}
                                            </span>
                                        </td>
                                        <td className="p-5 text-right">
                                            {admin.id === 1 ? (
                                                <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg">Master Key (Locked)</span>
                                            ) : (
                                                <button onClick={() => handleDeleteAdmin(admin.id, admin.full_name)} className="text-red-500 hover:text-white bg-red-50 hover:bg-red-500 px-4 py-2 rounded-xl font-bold text-xs transition-colors shadow-sm">
                                                    Revoke Access
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}