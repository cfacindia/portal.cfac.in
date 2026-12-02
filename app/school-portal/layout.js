"use client";
import React, { useEffect, useState } from 'react';
import SessionSwitcher from '../components/SessionSwitcher';
import ArchivedBanner from '../components/ArchivedBanner';
import { 
    LineChart, Users, UserPlus, Briefcase, Image as ImageIcon, BookOpen, 
    Book, Pin, Download, Calendar, Wallet, CheckSquare, BarChart3, Settings, 
    FileText, PieChart, BadgeInfo, Ticket, Award, Trophy, LogOut, School, Globe 
} from 'lucide-react';

export default function SchoolPortalLayout({ children }) {
    const [school, setSchool] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentPath, setCurrentPath] = useState('');
    const [mounted, setMounted] = useState(false);
    const [hasUpcomingSession, setHasUpcomingSession] = useState(false);

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [pageAnimation, setPageAnimation] = useState('app-page-enter');

    useEffect(() => {
        setMounted(true);
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        setCurrentPath(path);

        if (path === '/school-portal/login') {
            setLoading(false);
            return;
        }

        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }

        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);

        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedSchool.features_config || {};
                }
                setFeatures(liveFeatures);
                localStorage.setItem('cfac_school_admin', JSON.stringify({ ...parsedSchool, features_config: liveFeatures }));
                setLoading(false);

                // Check if any upcoming academic session exists globally
                fetch('https://cfac.in/api/academic-sessions')
                    .then(res => res.json())
                    .then(sessions => {
                        if (Array.isArray(sessions)) {
                            setHasUpcomingSession(sessions.some(s => s.status === 'Upcoming'));
                        }
                    })
                    .catch(() => {});
                
                const currSession = localStorage.getItem('cfac_selected_session') || '2026';
                const cacheKey = `cfac_inv_cache_${parsedSchool.code}_${currSession}`;
                if (!sessionStorage.getItem(cacheKey)) {
                    fetch(`https://cfac.in/api/invoices/school/${parsedSchool.code}?session=${encodeURIComponent(currSession)}`)
                        .then(r => r.json())
                        .then(d => sessionStorage.setItem(cacheKey, JSON.stringify(d)))
                        .catch(()=>{});
                }
            })
            .catch(err => {
                setFeatures(parsedSchool.features_config || {});
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        let timeoutId;
        const enhanceTables = () => {
            if (window.innerWidth > 768) return; 
            
            const tables = document.querySelectorAll('table:not(.mobile-optimized)');
            tables.forEach(table => {
                const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.innerText || th.textContent || 'Details');
                if (headers.length === 0) return;
                
                table.querySelectorAll('tbody tr').forEach(row => {
                    row.querySelectorAll('td').forEach((cell, idx) => {
                        if (headers[idx] && !cell.hasAttribute('data-label')) {
                            cell.setAttribute('data-label', headers[idx]);
                        }
                    });
                });
                table.classList.add('mobile-optimized');
            });
        };

        enhanceTables(); 

        const observer = new MutationObserver((mutationsList) => {
            for (const mutation of mutationsList) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    clearTimeout(timeoutId);
                    timeoutId = setTimeout(enhanceTables, 150);
                    break;
                }
            }
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
        return () => { observer.disconnect(); clearTimeout(timeoutId); };
    }, [currentPath]);

    useEffect(() => {
        setPageAnimation('app-page-reset');
        const timer = setTimeout(() => { setPageAnimation('app-page-enter'); }, 10);
        return () => clearTimeout(timer);
    }, [currentPath]);

    const handleLogout = () => {
        localStorage.removeItem('cfac_school_admin');
        window.location.href = '/school-portal/login';
    };

    const handleNavigation = (path) => {
        setIsMobileMenuOpen(false);
        setIsProfileMenuOpen(false);
        
        if (path === 'OLYMPIAD_SSO') {
            const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
            const targetBaseUrl = isLocal ? 'http://localhost:3000' : 'https://cfac.in';
            window.location.href = `${targetBaseUrl}/art-olympiad-2026/school?sso_code=${school.code}`;
            return;
        }

        window.location.href = path;
    };

    const isEnabled = (moduleKey) => {
        if (moduleKey === 'whatsapp_crm' || moduleKey === 'financial_statement' || moduleKey === 'session_transition') {
            return features?.[moduleKey]?.enabled === true;
        }
        if (!features[moduleKey]) return true; 
        return features[moduleKey].enabled !== false;
    };

    if (currentPath === '/school-portal/login') return <>{children}</>;
    if (!mounted) return null;
    if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#f1f5f9] font-black text-slate-400 tracking-widest uppercase animate-pulse text-sm">Initializing Executive Portal...</div>;

    const schoolLogo = school?.logo_url ? `https://cfac.in/api${school.logo_url}` : null;
    const pageTitle = currentPath.split('/').filter(Boolean).pop()?.replace('-', ' ').toUpperCase() || 'DASHBOARD';

    // Added bold strokeWidths and specific vibrant colors for dark backgrounds
    const menuSections = [
        { title: "Core Hub", items: [
            { name: 'Executive Dashboard', iconColor: 'text-sky-400', icon: <LineChart className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal', show: true },
            { name: 'My School Website', iconColor: 'text-cyan-400', icon: <Globe className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/website', show: isEnabled('school_website') }
        ] },
        { title: "Students & Admissions", showSection: isEnabled('student_registry') || isEnabled('enroll_students'),
            items: [ 
                { name: 'Student Registry', iconColor: 'text-indigo-400', icon: <Users className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/registry', show: isEnabled('student_registry') }, 
                { name: 'Enroll Student', iconColor: 'text-emerald-400', icon: <UserPlus className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/enroll', show: isEnabled('enroll_students') } 
            ] 
        },
        { title: "Academics & Comms", showSection: isEnabled('syllabus') || isEnabled('notice_board') || isEnabled('download_hub') || isEnabled('news_events'),
            items: [ 
                { name: 'Staff & Teachers', iconColor: 'text-orange-400', icon: <Briefcase className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/teachers', show: true },
                { name: 'Hall of Fame', iconColor: 'text-pink-400', icon: <ImageIcon className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/gallery', show: isEnabled('hall_of_fame') },
                { name: 'Lesson Plan', iconColor: 'text-amber-400', icon: <BookOpen className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/lesson', show: isEnabled('syllabus') },
                { name: 'Syllabus', iconColor: 'text-violet-400', icon: <Book className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/syllabus', show: features?.academic_syllabus?.enabled === true },
                { name: 'Notice Board', iconColor: 'text-rose-400', icon: <Pin className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/notices', show: isEnabled('notice_board') }, 
                { name: 'Download Hub', iconColor: 'text-cyan-400', icon: <Download className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/downloads', show: isEnabled('download_hub') }, 
                { name: 'News & Events', iconColor: 'text-fuchsia-400', icon: <Calendar className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/events', show: isEnabled('news_events') } 
            ] 
        },
        { title: "Fees & Finance", showSection: isEnabled('fee_master') || isEnabled('fee_approvals') || isEnabled('payment_gateway') || features?.fee_approvals?.show_reports !== false,
            items: [ 
                { name: 'Fee Master Builder', iconColor: 'text-emerald-500', icon: <Wallet className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/fee-master', show: isEnabled('fee_master') }, 
                { name: 'Next Session Setup', iconColor: 'text-amber-400', icon: <Calendar className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/session-transition', show: isEnabled('session_transition') },
                { name: 'Fee Approvals', iconColor: 'text-teal-400', icon: <CheckSquare className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/fee-approvals', show: isEnabled('fee_approvals') },
                { name: 'Fee Analytics', iconColor: 'text-blue-400', icon: <BarChart3 className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/fee-analytics', show: features?.fee_approvals?.show_reports !== false },
                { name: 'Fee Gateway Setup', iconColor: 'text-slate-300', icon: <Settings className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/payment-setup', show: isEnabled('payment_gateway') },
                { name: 'CFAC Ledger', iconColor: 'text-amber-300', icon: <FileText className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/financial-statement', show: isEnabled('financial_statement') }
            ] 
        },
        { title: "Examinations & Docs", showSection: isEnabled('results') || isEnabled('id_cards') || isEnabled('admit_cards') || isEnabled('certificates'),
            items: [ 
                { name: 'View Results', iconColor: 'text-purple-400', icon: <PieChart className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/results', show: isEnabled('results') }, 
                { name: 'Generate ID Cards', iconColor: 'text-sky-400', icon: <BadgeInfo className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/id-cards', show: isEnabled('id_cards') }, 
                { name: 'Generate Admit Cards', iconColor: 'text-orange-400', icon: <Ticket className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/admit-cards', show: isEnabled('admit_cards') }, 
                { name: 'Generate Certificates', iconColor: 'text-yellow-400', icon: <Award className="w-5 h-5" strokeWidth={2.5} />, path: '/school-portal/certificates', show: isEnabled('certificates') } 
            ] 
        },
        { title: "Competitions", showSection: features?.national_art_olympiad?.school_portal === true,
            items: [ 
                { name: 'National Art Olympiad', iconColor: 'text-yellow-500', icon: <Trophy className="w-5 h-5" strokeWidth={2.5} />, path: 'OLYMPIAD_SSO', show: features?.national_art_olympiad?.school_portal === true } 
            ] 
        }, 
        { title: "Premium Integrations", showSection: true,
            items: [ 
                { 
                    name: 'WhatsApp Portal', 
                    icon: <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>, 
                    path: '/school-portal/whatsapp', 
                    show: true,
                    isHighlight: true 
                } 
            ] 
        }
    ];

    return (
        <div className="h-screen w-full bg-[#f1f5f9] flex flex-col md:flex-row font-sans text-slate-800 selection:bg-blue-200 overflow-hidden">
            
            <style dangerouslySetInnerHTML={{__html: `
                @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
                
                body { 
                    font-family: 'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important; 
                    background-color: #f1f5f9; 
                    -webkit-font-smoothing: antialiased;
                    -moz-osx-font-smoothing: grayscale;
                    letter-spacing: -0.01em;
                }
                
                .max-w-7xl .bg-white, .max-w-6xl .bg-white, .max-w-[1600px] .bg-white, .max-w-5xl .bg-white {
                    border-radius: 1.25rem !important; 
                    box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.03), 0 0 3px rgba(0, 0, 0, 0.02) !important;
                    border: 1px solid rgba(226, 232, 240, 0.8) !important;
                }

                input[type="text"], input[type="email"], input[type="password"], input[type="number"], input[type="date"], select, textarea {
                    background-color: #f8fafc !important;
                    border: 1px solid #e2e8f0 !important;
                    border-radius: 0.75rem !important;
                    font-size: 14px !important;
                    transition: all 0.2s ease !important;
                }
                input:focus, select:focus, textarea:focus {
                    background-color: #ffffff !important;
                    border-color: #3b82f6 !important;
                    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1) !important;
                }

                @media (max-width: 768px) {
                    table.mobile-optimized, .mobile-optimized tbody, .mobile-optimized tr, .mobile-optimized td {
                        display: block; width: 100%;
                    }
                    .mobile-optimized thead { display: none; }
                    
                    .mobile-optimized tr {
                        background: #ffffff;
                        margin-bottom: 2rem !important;
                        border-radius: 1.25rem !important;
                        padding: 1.25rem !important;
                        box-shadow: 0 10px 30px -5px rgba(0,0,0,0.15) !important; 
                        border: 2px solid #cbd5e1 !important; 
                        border-top: 6px solid #3b82f6 !important; 
                        position: relative;
                    }
                    
                    .mobile-optimized td {
                        display: flex; flex-direction: column;
                        padding: 1rem 0 !important;
                        border-bottom: 1px dashed #cbd5e1 !important; 
                        text-align: left;
                    }
                    .mobile-optimized td:last-child { border-bottom: none !important; padding-bottom: 0 !important; }
                    
                    .mobile-optimized td::before {
                        content: attr(data-label);
                        font-size: 0.7rem; font-weight: 900; text-transform: uppercase;
                        color: #64748b; margin-bottom: 0.5rem; letter-spacing: 0.05em;
                    }
                    
                    .mobile-optimized td input, .mobile-optimized td select {
                        width: 100% !important; padding: 0.875rem !important;
                        border-radius: 0.75rem !important; background: #f8fafc !important;
                        border: 1px solid #94a3b8 !important; font-weight: 700; font-size: 16px !important;
                    }

                    .max-w-7xl .bg-white, .max-w-6xl .bg-white, .max-w-[1600px] .bg-white, .max-w-5xl .bg-white { padding: 1rem !important; border-radius: 1rem !important; }
                    h2.text-3xl { font-size: 1.5rem !important; line-height: 1.3 !important; }
                    h2.text-2xl { font-size: 1.25rem !important; line-height: 1.3 !important; }
                }

                .app-page-reset { opacity: 0 !important; }
                .app-page-enter { animation: fadeSlideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; }
                @keyframes fadeSlideUp { 
                    0% { opacity: 0; transform: translateY(20px) scale(0.99); } 
                    100% { opacity: 1; transform: none; } 
                }

                .custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; display: none; }
                @media (min-width: 768px) { .custom-scrollbar::-webkit-scrollbar { display: block; } }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
            `}} />

            {isProfileMenuOpen && (
                <div className="fixed inset-0 z-[65] bg-slate-900/10 backdrop-blur-sm md:bg-transparent" onClick={() => setIsProfileMenuOpen(false)}></div>
            )}

            <div className="md:hidden bg-white/95 backdrop-blur-2xl shadow-xs border-b border-slate-200/90 flex items-center justify-between px-3.5 py-3 sticky top-0 z-[60]">
                <div className="flex items-center gap-2.5">
                    <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-700 focus:outline-none bg-slate-100 hover:bg-slate-200 p-2 rounded-xl border border-slate-200 active:scale-95 transition-transform">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 6h16M4 12h16M4 18h16"></path></svg>
                    </button>
                    <img src="/logo 2.png" alt="CFAC" className="h-6 object-contain" />
                </div>
                <div className="flex items-center gap-2 relative">
                    <SessionSwitcher compact={true} />
                    <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="w-9 h-9 rounded-xl border border-slate-200 shadow-xs overflow-hidden bg-slate-100 flex items-center justify-center active:scale-95 transition-transform">
                        {schoolLogo ? <img src={schoolLogo} className="w-full h-full object-cover" /> : <School className="w-4 h-4 text-slate-500" strokeWidth={2.5} />}
                    </button>
                </div>
            </div>

            {isMobileMenuOpen && <div className="fixed inset-0 bg-slate-900/60 z-[70] md:hidden backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>}

            <div className={`fixed inset-y-0 left-0 transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 z-[80] w-[280px] bg-[#0f172a] text-slate-300 shadow-2xl md:shadow-none transition-transform duration-400 ease-in-out flex flex-col`}>
                
                <div className="p-6 border-b border-slate-800 flex items-center justify-between md:justify-center">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center overflow-hidden p-1 shadow-sm">
                            <img src="/icon.png" alt="CFAC Logo" className="w-full h-full object-contain" />
                        </div>
                        <div>
                            <h2 className="text-sm font-black text-white tracking-tight leading-tight">MY CFAC</h2>
                            <p className="text-[9px] text-blue-400 font-black uppercase tracking-widest mt-0.5">School Admin</p>
                        </div>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-white p-2 bg-slate-800 rounded-xl">✕</button>
                </div>

                <div className="p-4 border-b border-slate-800 bg-slate-800/40 mx-4 mt-5 rounded-2xl border border-slate-700/50 shadow-inner">
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mb-1.5">Authorized Institute</p>
                    <p className="font-black text-sm text-white truncate">{school?.name}</p>
                    <p className="text-[11px] font-mono text-blue-400 mt-1 bg-slate-900/50 px-2 py-0.5 rounded inline-block border border-slate-800 shadow-sm">{school?.code}</p>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-scrollbar pb-2">
                    {menuSections.map((section, secIdx) => {
                        if (section.showSection === false) return null;
                        return (
                            <div key={secIdx}>
                                <p className="px-3 text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">{section.title}</p>
                                <div className="space-y-1">
                                    {section.items.map((item, idx) => {
                                        if (!item.show) return null;
                                        const isActive = item.path === '/school-portal' 
                                            ? currentPath === '/school-portal' || currentPath === '/school-portal/' 
                                            : currentPath.includes(item.path);

                                        const activeClass = item.isHighlight 
                                            ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/30 translate-x-1 border border-emerald-500' 
                                            : 'bg-blue-600 text-white shadow-lg shadow-blue-900/20 translate-x-1 border border-transparent';
                                            
                                        const inactiveClass = item.isHighlight
                                            ? 'text-emerald-400 bg-emerald-900/20 hover:bg-emerald-900/40 hover:text-emerald-300 border border-emerald-900/50 hover:border-emerald-500/50 hover:translate-x-1 shadow-[0_0_15px_rgba(16,185,129,0.05)]'
                                            : 'text-slate-300 hover:bg-slate-800 hover:text-white hover:translate-x-1 border border-transparent';

                                        return (
                                            <button key={idx} onClick={() => handleNavigation(item.path)} className="block w-full text-left mt-1">
                                                <div className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all duration-200 group ${isActive ? activeClass : inactiveClass}`}>
                                                    
                                                    {/* Injects the specific color variable when inactive, ensuring white on active/hover */}
                                                    <span className={`flex items-center justify-center transition-transform duration-200 ${isActive ? 'scale-110 drop-shadow-sm text-white' : `opacity-90 group-hover:opacity-100 group-hover:scale-110 ${item.isHighlight ? '' : item.iconColor} group-hover:text-white`}`}>
                                                        {item.icon}
                                                    </span>
                                                    
                                                    {item.name}
                                                    
                                                    {item.isHighlight && !isActive && (
                                                        <span className="ml-auto flex h-2 w-2">
                                                            <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-emerald-400 opacity-75"></span>
                                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                                        </span>
                                                    )}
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
                    <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl text-sm font-black text-red-400 bg-slate-800/50 hover:bg-red-500 hover:text-white transition-all border border-slate-700/50 shadow-sm">
                        <LogOut className="w-5 h-5" strokeWidth={2.5} /> Secure Logout
                    </button>
                </div>
            </div>

            <div className="flex-1 flex flex-col h-full overflow-hidden relative">
                
                <div className="hidden md:flex bg-white/80 backdrop-blur-xl border-b border-slate-200/90 px-6 lg:px-8 py-3.5 items-center justify-between sticky top-0 z-[50] shadow-[0_2px_12px_rgba(0,0,0,0.02)]">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">School Administration</span>
                        <h1 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2 mt-0.5">{pageTitle}</h1>
                    </div>
                    <div className="flex items-center gap-3.5 relative">
                        {/* SCHOOL PORTAL ACADEMIC SESSION SWITCHER */}
                        <SessionSwitcher />
                        
                        <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="flex items-center gap-3.5 bg-white hover:bg-slate-50/90 py-1.5 pl-4 pr-2.5 rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md hover:border-slate-300 transition-all group">
                            <div className="text-right hidden lg:block">
                                <p className="text-sm font-black text-slate-800 group-hover:text-blue-600 transition-colors leading-tight">{school?.principal_name || 'Principal'}</p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{school?.code}</p>
                            </div>
                            <div className="w-9 h-9 rounded-xl border border-slate-200 shadow-inner overflow-hidden bg-slate-50 flex items-center justify-center">
                                {schoolLogo ? <img src={schoolLogo} className="w-full h-full object-cover" /> : <School className="w-4 h-4 text-slate-500" strokeWidth={2.5} />}
                            </div>
                            <span className="text-[9px] text-slate-400 opacity-60">▼</span>
                        </button>
                    </div>
                </div>

                {/* AUDIT MODE BANNER FOR ARCHIVED SESSIONS */}
                <ArchivedBanner />

                {isProfileMenuOpen && (
                    <div className="absolute right-4 md:right-8 top-20 md:top-24 w-[calc(100vw-2rem)] md:w-72 bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-[90] animate-fade-in transform origin-top-right">
                        <div className="p-6 border-b border-slate-100 bg-slate-50">
                            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest mb-2">Authorized Identity</p>
                            <p className="text-base font-black text-slate-900 truncate">{school?.principal_name || 'Administrator'}</p>
                            <p className="text-xs font-mono text-blue-600 mt-1 bg-white px-2 py-0.5 rounded inline-block border border-slate-200 shadow-sm">{school?.contact_email}</p>
                        </div>
                        <div className="p-3 bg-white">
                            <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-black text-red-600 hover:bg-red-50 transition-all">
                                <LogOut className="w-5 h-5" strokeWidth={2.5} /> Terminate Session
                            </button>
                        </div>
                    </div>
                )}
                
                <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8 relative z-10 custom-scrollbar pb-6 md:pb-8">
                    <div className={`max-w-[1600px] mx-auto w-full ${pageAnimation}`}>
                        {children}
                    </div>
                </div>

            </div>
        </div>
    );
}