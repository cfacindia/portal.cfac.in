"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Montserrat } from 'next/font/google';
import { 
  MdSpaceDashboard, 
  MdOutlineTimeline, // <-- NEW ICON IMPORTED
  MdEventNote, 
  MdChecklistRtl, 
  MdOutlineSupervisorAccount, 
  MdFolderZip, 
  MdArrowBack
} from 'react-icons/md';

// 1. Initialize Montserrat
const montserrat = Montserrat({ 
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export default function AnnualExamsLayout({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('cfac_user');
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); } catch (e) {}
    }
  }, []);

  // --- UPDATED NAVIGATION ARRAY ---
  const navItems = [
    { name: 'Command Center', path: '/dashboard/annual-exams', icon: <MdSpaceDashboard /> },
    { name: 'Operations Tracker', path: '/dashboard/annual-exams/tracker', icon: <MdOutlineTimeline /> }, // <-- ADDED HERE
    { name: 'Center Schedules', path: '/dashboard/annual-exams/schedule', icon: <MdEventNote /> },
    { name: 'Workflow Tasks', path: '/dashboard/annual-exams/tasks', icon: <MdChecklistRtl /> },
    { name: 'Examiner Roster', path: '/dashboard/annual-exams/examiners', icon: <MdOutlineSupervisorAccount /> },
    { name: 'Document Vault', path: '/dashboard/annual-exams/documents', icon: <MdFolderZip /> },
  ];

  if (!mounted) return null;

  return (
    <div className={`fixed inset-0 z-[100] flex h-screen bg-slate-50 overflow-hidden exam-module-root`}>
      
      <style dangerouslySetInnerHTML={{__html: `
        .exam-module-root, 
        .exam-module-root * {
          font-family: ${montserrat.style.fontFamily} !important;
        }
      `}} />

      {/* SIDEBAR */}
      <div className="w-[260px] bg-white flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.04)] border-r border-slate-200 relative z-20 shrink-0">
        
        <div className="p-6 border-b border-slate-100 flex items-center gap-3">
          <img src="/icon.png" alt="CFAC Logo" className="w-8 h-8 object-contain rounded-md" />
          <div>
            <h1 className="text-sm font-extrabold text-blue-900 tracking-tight leading-tight">My CFAC Portal</h1>
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Exam Operations</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 px-2 mt-2">
            System Modules
          </p>
          {navItems.map(item => {
            const isActive = pathname === item.path || (item.path !== '/dashboard/annual-exams' && pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 group ${
                  isActive 
                    ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-600 shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-l-4 border-transparent'
                }`}
              >
                <span className={`text-[18px] transition-transform duration-200 ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
                  {item.icon}
                </span>
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 bg-slate-50 flex flex-col">
          <div className="p-4 flex items-center gap-3 border-b border-slate-200/60">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm border border-blue-200 shrink-0">
              {user?.full_name ? user.full_name.charAt(0).toUpperCase() : user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">{user?.full_name || user?.name || 'Administrator'}</p>
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest flex items-center gap-1 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Active Session
              </p>
            </div>
          </div>
          <div className="p-4">
            <Link 
              href="/dashboard" 
              className="flex items-center justify-center gap-2 w-full py-2.5 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border border-slate-200 shadow-sm"
            >
              <MdArrowBack className="text-base" /> Exit to Main Portal
            </Link>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT WORKSPACE */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-slate-50">
        
        <header className="h-16 bg-white border-b border-slate-200 flex items-center px-8 shadow-sm shrink-0 z-10 justify-between">
          <h2 className="text-lg font-extrabold text-slate-800 tracking-tight">CFAC Annual Exam Management System</h2>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-[10px] font-bold uppercase tracking-widest shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Live System
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto relative">
          <motion.div 
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="h-full flex flex-col"
          >
            {children}
          </motion.div>
        </main>
      </div>

    </div>
  );
}