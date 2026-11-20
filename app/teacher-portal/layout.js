"use client";
import React, { useEffect, useState } from 'react';

export default function TeacherPortalLayout({ children }) {
    const [teacher, setTeacher] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentPath, setCurrentPath] = useState('');
    const [mounted, setMounted] = useState(false);

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [pageAnimation, setPageAnimation] = useState('app-page-enter');

    useEffect(() => {
        setMounted(true);
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        setCurrentPath(path);

        if (path === '/teacher-portal/login') {
            setLoading(false);
            return;
        }

        const stored = localStorage.getItem('cfac_teacher');
        if (!stored) {
            window.location.href = '/teacher-portal/login';
            return;
        }

        const parsedTeacher = JSON.parse(stored);
        setTeacher(parsedTeacher);
        
        // =========================================================
        // FIXED: LIVE SYNC WITH SCHOOL FEATURES CONFIG
        // =========================================================
        fetch(`http://localhost:5000/api/schools/code/${parsedTeacher.school_code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedTeacher.features_config || {};
                }
                setFeatures(liveFeatures);
                // Update local storage invisibly so the session stays perfectly synced!
                localStorage.setItem('cfac_teacher', JSON.stringify({ ...parsedTeacher, features_config: liveFeatures }));
                setLoading(false);
            })
            .catch(err => {
                setFeatures(parsedTeacher.features_config || {});
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        setPageAnimation('app-page-reset');
        const timer = setTimeout(() => { setPageAnimation('app-page-enter'); }, 10);
        return () => clearTimeout(timer);
    }, [currentPath]);

    const handleLogout = () => {
        localStorage.removeItem('cfac_teacher');
        window.location.href = '/teacher-portal/login';
    };

    const handleNavigation = (path) => {
        setIsMobileMenuOpen(false);
        setIsProfileMenuOpen(false);
        window.location.href = path;
    };

    const isEnabled = (moduleKey) => {
        if (!features[moduleKey]) return true; 
        return features[moduleKey].enabled !== false;
    };

    if (currentPath === '/teacher-portal/login') return <>{children}</>;
    if (!mounted) return null;
    if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#f1f5f9] font-black text-blue-600 tracking-widest uppercase animate-pulse text-sm">Loading Workspace...</div>;

    const pageTitle = currentPath.split('/').filter(Boolean).pop()?.replace('-', ' ').toUpperCase() || 'DASHBOARD';

    const menuSections = [
        { title: "Workspace", showSection: true, items: [ 
            { name: 'My Dashboard', icon: '🏠', path: '/teacher-portal', show: true } 
        ]},
        { title: "Academics", showSection: isEnabled('syllabus') || isEnabled('download_hub'), items: [ 
            { name: 'Lesson Plan', icon: '📚', path: '/teacher-portal/lessons', show: isEnabled('syllabus') },
            { name: 'Syllabus', icon: '📖', path: '/teacher-portal/syllabus', show: isEnabled('syllabus') },
            { name: 'Download Hub', icon: '📥', path: '/teacher-portal/downloads', show: isEnabled('download_hub') }
        ]},
        { title: "Campus", showSection: isEnabled('notice_board') || isEnabled('news_events'), items: [ 
            { name: 'Notice Board', icon: '📌', path: '/teacher-portal/notices', show: isEnabled('notice_board') }, 
            { name: 'News & Events', icon: '🗓️', path: '/teacher-portal/events', show: isEnabled('news_events') },
			{ name: 'Hall of Fame', icon: '🖼️', path: '/teacher-portal/gallery', show: isEnabled('hall_of_fame') },
        ]}
    ];

    return (
        <div className="min-h-screen bg-[#f1f5f9] flex flex-col md:flex-row font-sans text-slate-800">
            
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
                body { font-family: 'Outfit', sans-serif !important; background-color: #f1f5f9; }
                .app-page-reset { opacity: 0 !important; }
                .app-page-enter { animation: fadeSlideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
                @keyframes fadeSlideUp { 0% { opacity: 0; transform: translateY(20px) scale(0.99); } 100% { opacity: 1; transform: translateY(0) scale(1); } }
            `}} />

            {isProfileMenuOpen && <div className="fixed inset-0 z-[65]" onClick={() => setIsProfileMenuOpen(false)}></div>}

            <div className="md:hidden bg-white shadow-sm border-b border-slate-200 flex items-center justify-between p-4 sticky top-0 z-[60]">
                <div className="flex items-center gap-3">
                    <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-700 bg-slate-100 p-2.5 rounded-xl border">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                    </button>
                    <img src="/logo 2.png" alt="CFAC" className="h-7 object-contain" />
                </div>
                <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-black flex items-center justify-center">
                    {teacher?.name?.charAt(0)}
                </button>
            </div>

            {isMobileMenuOpen && <div className="fixed inset-0 bg-slate-900/60 z-[70] md:hidden" onClick={() => setIsMobileMenuOpen(false)}></div>}

            <div className={`fixed inset-y-0 left-0 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 z-[80] w-[280px] bg-[#0f172a] text-slate-300 transition-transform duration-400 flex flex-col`}>
                <div className="p-6 border-b border-slate-800 flex items-center justify-between md:justify-center">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-1"><img src="/logo.png" className="w-full h-full object-contain" /></div>
                        <div>
                            <h2 className="text-sm font-black text-white">MY CFAC</h2>
                            <p className="text-[9px] text-emerald-400 font-black uppercase tracking-widest">Teacher Portal</p>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-5">
                    {menuSections.map((section, secIdx) => {
                        if (section.showSection === false) return null;
                        return (
                            <div key={secIdx}>
                                <p className="px-3 text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{section.title}</p>
                                <div className="space-y-1">
                                    {section.items.map((item, idx) => {
                                        if (!item.show) return null;
                                        const isActive = item.path === '/teacher-portal' ? currentPath === '/teacher-portal' : currentPath.includes(item.path);
                                        return (
                                            <button key={idx} onClick={() => handleNavigation(item.path)} className="block w-full text-left">
                                                <div className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all group ${isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
                                                    <span className="text-lg">{item.icon}</span> {item.name}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="p-4 border-t border-slate-800">
                    <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-black text-red-400 bg-slate-800 hover:bg-red-500 hover:text-white transition-all">
                        <span className="text-lg">🚪</span> Logout
                    </button>
                </div>
            </div>

            <div className="flex-1 flex flex-col h-screen overflow-hidden">
                <div className="hidden md:flex bg-white border-b border-slate-200 p-5 items-center justify-between z-[50]">
                    <h1 className="text-xl font-black text-slate-800 pl-4">{pageTitle}</h1>
                    <div className="flex items-center pr-4 relative">
                        <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="flex items-center gap-4 bg-slate-50 py-2 pl-4 pr-2 rounded-2xl border border-slate-200">
                            <div className="text-right">
                                <p className="text-sm font-black text-slate-800">{teacher?.name}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase">{teacher?.school_name}</p>
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 font-black flex items-center justify-center text-lg">
                                {teacher?.name?.charAt(0)}
                            </div>
                        </button>
                    </div>
                </div>

                {isProfileMenuOpen && (
                    <div className="absolute right-4 top-20 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-[90] animate-fade-in">
                        <div className="p-4 border-b border-slate-100 bg-slate-50">
                            <p className="text-[10px] text-slate-500 font-black uppercase">Logged in as</p>
                            <p className="text-sm font-black text-slate-900 truncate">{teacher?.email}</p>
                        </div>
                        <div className="p-2">
                            <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-black text-red-600 hover:bg-red-50">🚪 Logout</button>
                        </div>
                    </div>
                )}
                
                <div className="flex-1 overflow-y-auto p-4 md:p-8 relative z-10 custom-scrollbar pb-24 md:pb-8">
                    <div className={`max-w-7xl mx-auto w-full ${pageAnimation}`}>
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}