"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolOverview() {
    const [school, setSchool] = useState(null);
    const [stats, setStats] = useState({
        activeStudents: 0,
        pendingFees: 0
    });
    const [loading, setLoading] = useState(true);
    const [selectedSession, setSelectedSession] = useState('2026');

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (stored) {
            const parsed = JSON.parse(stored);
            setSchool(parsed);
            const savedSession = localStorage.getItem('cfac_selected_session') || '2026';
            setSelectedSession(savedSession);
            fetchDashboardStats(parsed.code, savedSession);

            const handleSessionChange = (e) => {
                if (e.detail && e.detail.session) {
                    setSelectedSession(e.detail.session);
                    fetchDashboardStats(parsed.code, e.detail.session);
                }
            };
            window.addEventListener('cfac_session_changed', handleSessionChange);
            return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
        } else {
            window.location.href = '/school-portal/login';
        }
    }, []);

    const fetchDashboardStats = async (schoolCode, targetSession) => {
        const sessionToFetch = targetSession || selectedSession || localStorage.getItem('cfac_selected_session') || '2026';
        try {
            // Hit the efficient stats endpoint scoped to session
            const res = await fetch(`http://localhost:5000/api/school/${schoolCode}/stats?session=${encodeURIComponent(sessionToFetch)}&t=${Date.now()}`);
            if (res.ok) {
                const data = await res.json();
                setStats({
                    activeStudents: data.activeStudents || 0,
                    pendingFees: data.pendingFees || 0
                });
            }
        } catch (e) {
            console.error("Failed to load dashboard stats", e);
        } finally {
            setLoading(false);
        }
    };

    if (!school || loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 font-bold text-blue-600 animate-pulse text-lg">Loading Live Dashboard...</div>;

    // Safely check which Quick Actions they are allowed to see based on Super Admin toggles
    const features = school?.features_config || {};
    const isEnabled = (key) => {
        if (!features[key]) return true; // Default to true if not strictly defined
        return features[key].enabled !== false;
    };

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-fade-in font-sans pb-12">
            
            {/* Live Welcome Banner */}
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 opacity-60"></div>
                <div className="relative z-10 flex items-center gap-6 w-full md:w-auto">
                    <div className="w-20 h-20 bg-slate-50 border-2 border-slate-100 rounded-full flex items-center justify-center p-2 shadow-inner shrink-0 overflow-hidden hidden md:flex">
                        {school.logo_url ? (
                            <img src={`http://localhost:5000/api${school.logo_url}`} className="w-full h-full object-contain" />
                        ) : (
                            <span className="text-3xl">🏫</span>
                        )}
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Welcome, Principal</h1>
                        <p className="text-slate-500 font-medium mt-1">You are managing <span className="font-bold text-blue-600">{school.name}</span></p>
                    </div>
                </div>
                <div className="relative z-10 bg-slate-50 px-6 py-3 rounded-2xl border border-slate-200 text-center shadow-inner shrink-0 w-full md:w-auto">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Selected Session</p>
                    <p className="font-mono font-black text-slate-800 text-lg mt-0.5">{selectedSession}</p>
                </div>
            </div>

            {/* Live Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center gap-5 hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className="absolute right-0 top-0 w-32 h-32 bg-blue-50 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
                    <div className="w-14 h-14 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 text-2xl shadow-inner shrink-0 relative z-10">🎓</div>
                    <div className="relative z-10">
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Active Students</p>
                        <h3 className="text-4xl font-black text-slate-800">{stats.activeStudents}</h3>
                    </div>
                </div>
                
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center gap-5 hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className="absolute right-0 top-0 w-32 h-32 bg-amber-50 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
                    <div className="w-14 h-14 rounded-2xl bg-amber-100 flex items-center justify-center text-amber-600 text-2xl shadow-inner shrink-0 relative z-10">⏳</div>
                    <div className="relative z-10">
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Pending Fee Verifications</p>
                        <h3 className="text-4xl font-black text-slate-800">{stats.pendingFees}</h3>
                    </div>
                </div>
                
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center gap-5 hover:shadow-md transition-shadow relative overflow-hidden group">
                    <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-50 rounded-full blur-2xl -mr-10 -mt-10 transition-transform group-hover:scale-150"></div>
                    <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 text-2xl shadow-inner shrink-0 relative z-10">🏅</div>
                    <div className="relative z-10">
                        <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">Olympiad Entries</p>
                        <h3 className="text-4xl font-black text-slate-800">--</h3>
                    </div>
                </div>
            </div>

            {/* Smart Quick Actions Panel (Hides disabled features) */}
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 md:p-8">
                <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">⚡ Quick Operations</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    
                    {isEnabled('enroll_students') && (
                        <a href="/school-portal/enroll" className="bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 p-5 rounded-2xl flex flex-col items-center text-center transition-all group hover:shadow-sm">
                            <span className="text-3xl mb-3 group-hover:scale-110 transition-transform">📝</span>
                            <span className="font-bold text-sm text-slate-700 group-hover:text-blue-700">Enroll Student</span>
                        </a>
                    )}
                    
                    {isEnabled('fee_approvals') && (
                        <a href="/school-portal/fee-approvals" className="bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 p-5 rounded-2xl flex flex-col items-center text-center transition-all group hover:shadow-sm">
                            <span className="text-3xl mb-3 group-hover:scale-110 transition-transform">✅</span>
                            <span className="font-bold text-sm text-slate-700 group-hover:text-emerald-700">Verify Fees</span>
                        </a>
                    )}

                    {isEnabled('id_cards') && (
                        <a href="/school-portal/id-cards" className="bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-purple-300 p-5 rounded-2xl flex flex-col items-center text-center transition-all group hover:shadow-sm">
                            <span className="text-3xl mb-3 group-hover:scale-110 transition-transform">🪪</span>
                            <span className="font-bold text-sm text-slate-700 group-hover:text-purple-700">Print ID Cards</span>
                        </a>
                    )}

                    {isEnabled('notice_board') && (
                        <a href="/school-portal/notices" className="bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 p-5 rounded-2xl flex flex-col items-center text-center transition-all group hover:shadow-sm">
                            <span className="text-3xl mb-3 group-hover:scale-110 transition-transform">📌</span>
                            <span className="font-bold text-sm text-slate-700 group-hover:text-amber-700">Post a Notice</span>
                        </a>
                    )}

                </div>
            </div>

        </div>
    );
}