"use client";
import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import SessionSwitcher from '../components/SessionSwitcher';
import ArchivedBanner from '../components/ArchivedBanner';

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [pendingWhatsAppCount, setPendingWhatsAppCount] = useState(0);

  // --- PASSWORD CHANGE MODAL STATE ---
  const [isPwdModalOpen, setIsPwdModalOpen] = useState(false);
  const [pwdStep, setPwdStep] = useState(1); 
  const [pwdData, setPwdData] = useState({ newPassword: '', confirmPassword: '', otp: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMessage, setPwdMessage] = useState({ type: '', text: '' });
  const [maskedEmail, setMaskedEmail] = useState('');

  // =======================================================================
  // INVISIBLE TELEMETRY OBSERVER (THE BULLETPROOF UNLOAD ENGINE)
  // =======================================================================
  useEffect(() => {
      if (!user) return; 
      
      const entryTime = Date.now();
      const currentPath = pathname;
      let hasLogged = false;

      const logActivity = () => {
          if (hasLogged) return;
          
          const timeSpentSeconds = Math.floor((Date.now() - entryTime) / 1000);
          
          // Only log if they stayed on the page for more than 3 seconds
          if (timeSpentSeconds > 3) {
              hasLogged = true; // Prevent duplicate firing
              const minutes = Math.floor(timeSpentSeconds / 60);
              const seconds = timeSpentSeconds % 60;
              const timeString = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
              let moduleName = currentPath === '/dashboard' ? 'Executive Overview' : currentPath.split('/').pop().replace('-', ' ');

              // THE FIX: Use URLSearchParams to bypass CORS preflights during page unload!
              const payload = new URLSearchParams();
              payload.append('admin_name', user.name || user.full_name || 'Admin');
              payload.append('admin_email', user.email || 'System');
              payload.append('action_type', 'Module Telemetry');
              payload.append('details', `Monitored Activity: Spent ${timeString} actively viewing the [${moduleName.toUpperCase()}] module.`);

              fetch('http://localhost:5000/api/admin-logs', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                  keepalive: true, // Guarantees execution during unload
                  body: payload
              }).catch(e => console.error(e));
          }
      };

      // Trigger perfectly when clicking <a> tags, closing tabs, or refreshing
      window.addEventListener('beforeunload', logActivity);

      // Trigger if React unmounts naturally
      return () => {
          window.removeEventListener('beforeunload', logActivity);
          logActivity();
      };
  }, [pathname, user]); 

  // =======================================================================
  // LOGOUT ENGINE 
  // =======================================================================
  const handleLogout = async () => {
    const storedUser = localStorage.getItem('cfac_user');
    
    if (storedUser) {
        try {
            const parsedUser = JSON.parse(storedUser);
            
            // Send the System Logout activity using the bulletproof payload
            const logoutPayload = new URLSearchParams();
            logoutPayload.append('admin_name', parsedUser.name || parsedUser.full_name || 'Admin');
            logoutPayload.append('admin_email', parsedUser.email || 'System');
            logoutPayload.append('action_type', 'System Logout');
            logoutPayload.append('details', 'Securely logged out of the admin portal and terminated session.');

            await fetch('http://localhost:5000/api/admin-logs', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: logoutPayload
            });
        } catch (e) {
            console.error("Logout logging failed", e);
        }
    }

    localStorage.removeItem('cfac_token');
    localStorage.removeItem('cfac_user');
    window.location.href = '/'; 
  };
  
  // =======================================================================
  // INITIALIZATION & USER AUTH FETCH
  // =======================================================================
  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('cfac_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse user data");
      }
    }

    // Check live pending WhatsApp activation requests
    fetch('http://localhost:5000/api/admin/pending-whatsapp-apps')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setPendingWhatsAppCount(data.length);
      })
      .catch(() => {});
  }, []);

  const isPathActive = (path) => {
    if (path === '/dashboard') return pathname === '/dashboard';
    if (path === '/dashboard/fees') return pathname === '/dashboard/fees'; 
    return pathname.startsWith(path);
  };

  const isChiefAdmin = user?.id === 1;

  const getMenuClasses = (isActive) => {
    return isActive 
      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-[0_6px_20px_rgba(59,130,246,0.35)] border border-blue-400/30 scale-[1.02]' 
      : 'text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent';
  };

  const getIconClasses = (isActive) => {
      return `mr-3 text-lg transition-transform duration-300 ${isActive ? 'scale-110 drop-shadow-md' : 'opacity-70 group-hover:opacity-100 group-hover:scale-110'}`;
  };

  // =======================================================================
  // SECURE PASSWORD CHANGE HANDLERS
  // =======================================================================
  const openPwdModal = () => {
      setPwdData({ newPassword: '', confirmPassword: '', otp: '' });
      setPwdStep(1);
      setPwdMessage({ type: '', text: '' });
      setIsProfileMenuOpen(false);
      setIsPwdModalOpen(true);
  };

  const handleSendPwdOtp = async (e) => {
      e.preventDefault();
      if (pwdData.newPassword.length < 6) return setPwdMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
      if (pwdData.newPassword !== pwdData.confirmPassword) return setPwdMessage({ type: 'error', text: 'Passwords do not match.' });

      setPwdLoading(true);
      setPwdMessage({ type: 'info', text: 'Preparing secure transmission...' });

      try {
          const res = await fetch('http://localhost:5000/api/admin/send-password-otp', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ admin_id: user.id })
          });
          const data = await res.json();

          if (res.ok) {
              setMaskedEmail(data.maskedEmail);
              setPwdStep(2);
              setPwdMessage({ type: '', text: '' });
          } else {
              setPwdMessage({ type: 'error', text: data.error || 'Failed to send OTP.' });
          }
      } catch (err) {
          setPwdMessage({ type: 'error', text: 'Network error. Please try again.' });
      } finally {
          setPwdLoading(false);
      }
  };

  const handleVerifyPwdChange = async (e) => {
      e.preventDefault();
      if (pwdData.otp.length !== 6) return setPwdMessage({ type: 'error', text: 'Please enter the full 6-digit code.' });

      setPwdLoading(true);
      setPwdMessage({ type: 'info', text: 'Verifying Authorization Code...' });

      try {
          const res = await fetch('http://localhost:5000/api/admin/change-password', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  admin_id: user.id,
                  new_password: pwdData.newPassword,
                  otp: pwdData.otp
              })
          });
          const data = await res.json();

          if (res.ok) {
              setPwdMessage({ type: 'success', text: 'Password updated successfully! Redirecting...' });
              setTimeout(() => { handleLogout(); }, 2500); 
          } else {
              setPwdMessage({ type: 'error', text: data.error || 'Verification failed.' });
          }
      } catch (err) {
          setPwdMessage({ type: 'error', text: 'Network error. Please try again.' });
      } finally {
          setPwdLoading(false);
      }
  };

  // =======================================================================
  // CROSS-SERVER MAGIC HANDOVER CLICK ROUTER (BULLETPROOF VERSION)
  // =======================================================================
  const handleOlympiadClick = (e) => {
    e.preventDefault();
    
    let activeUser = user;
    if (!activeUser) {
      const stored = localStorage.getItem('cfac_user');
      if (stored) {
        try { activeUser = JSON.parse(stored); } catch (e) {}
      }
    }

    if (!activeUser) {
       alert("Session data missing. Please log out and log back into the main portal.");
       return;
    }

    try {
        const tokenPayload = { 
            id: activeUser.id, 
            name: activeUser.full_name || activeUser.name || 'Admin', 
            email: activeUser.email, 
            role: activeUser.role 
        };
        
        // --- THE FIX: Double-Encode to protect against URL corruption ---
        const jsonString = JSON.stringify(tokenPayload);
        const base64String = btoa(encodeURIComponent(jsonString));
        const token = encodeURIComponent(base64String); 
        
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const baseUrl = isLocal ? 'http://localhost:3000' : 'https://cfac.in';
        
        window.location.href = `${baseUrl}/art-olympiad-2026/admin/olympiad?source=erp&handover=${token}`;
    } catch (err) {
        console.error("Routing error:", err);
    }
  };
  
  // =======================================================================
  // CROSS-SERVER MAGIC HANDOVER CLICK ROUTER FOR WHATSAPP CRM
  // =======================================================================
  const handleWhatsAppClick = (e) => {
    e.preventDefault();
    
    let activeUser = user;
    if (!activeUser) {
      const stored = localStorage.getItem('cfac_user');
      if (stored) {
        try { activeUser = JSON.parse(stored); } catch (e) {}
      }
    }

    if (!activeUser) {
       alert("Session data missing. Please log out and log back into the main portal.");
       return;
    }

    try {
        const tokenPayload = { 
            id: activeUser.id, 
            name: activeUser.full_name || activeUser.name || 'Admin', 
            email: activeUser.email, 
            role: activeUser.role,
            tenant_id: 'tenant_cfac_01' 
        };
        
        const jsonString = JSON.stringify(tokenPayload);
        const base64String = btoa(encodeURIComponent(jsonString));
        const token = encodeURIComponent(base64String); 
        
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        
        // Kept https:// for localhost, updated live URL to the correct standalone subdomain
        const baseUrl = isLocal ? 'https://localhost:3000' : 'https://novamsg.cfac.in'; 
        
        window.location.href = `${baseUrl}/?source=erp&handover=${token}`;
    } catch (err) {
        console.error("WhatsApp Routing error:", err);
    }
  };
  
  // =======================================================================
  // CROSS-SERVER MAGIC HANDOVER CLICK ROUTER FOR FINCORE
  // =======================================================================
  const handleFinCoreClick = (e) => {
    e.preventDefault();
    
    let activeUser = user;
    if (!activeUser) {
      const stored = localStorage.getItem('cfac_user');
      if (stored) {
        try { activeUser = JSON.parse(stored); } catch (e) {}
      }
    }

    if (!activeUser) {
       alert("Session data missing. Please log out and log back into the main portal.");
       return;
    }

    try {
        // Construct the token payload
        const tokenPayload = { 
            id: activeUser.id, 
            name: activeUser.full_name || activeUser.name || 'Admin', 
            email: activeUser.email, 
            role: activeUser.role 
        };
        
        // Double-Encode for URL safety
        const jsonString = JSON.stringify(tokenPayload);
        const base64String = btoa(encodeURIComponent(jsonString));
        const token = encodeURIComponent(base64String); 
        
        // Detect Localhost (Main Portal is 3001, FinCore is 3000)
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        
        // 👉 THE FIX: Changed the live URL from the broken subdomain to the correct subfolder path!
        const baseUrl = isLocal ? 'http://localhost:3000' : 'https://cfac.in/fincore';
        
        window.location.href = `${baseUrl}/?source=erp&handover=${token}`;
    } catch (err) {
        console.error("FinCore Routing error:", err);
    }
  };

  if (!mounted) return null; 

  return (
    <div className="flex h-screen bg-[#f1f5f9] font-sans selection:bg-blue-200 selection:text-blue-900 overflow-hidden relative">
      
      {isPwdModalOpen && (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[99999] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in border border-slate-200">
                  
                  <div className="bg-slate-900 p-6 text-center border-b-4 border-blue-500 relative">
                      <button onClick={() => setIsPwdModalOpen(false)} className="absolute top-4 right-5 text-slate-400 hover:text-white font-bold text-xl">✕</button>
                      <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                          <span className="text-3xl">🔐</span>
                      </div>
                      <h3 className="text-xl font-black text-white uppercase tracking-widest">Security Gateway</h3>
                      <p className="text-slate-300 text-sm mt-1">Admin Password Modification</p>
                  </div>

                  <div className="p-8">
                      {pwdMessage.text && (
                          <div className={`p-4 rounded-xl mb-6 text-sm font-bold text-center border ${
                              pwdMessage.type === 'error' ? 'bg-red-50 text-red-700 border-red-200' : 
                              pwdMessage.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 
                              'bg-blue-50 text-blue-700 border-blue-200'
                          }`}>
                              {pwdMessage.text}
                          </div>
                      )}

                      {pwdStep === 1 ? (
                          <form onSubmit={handleSendPwdOtp} className="space-y-5">
                              <div>
                                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">New Password</label>
                                  <input required type="text" value={pwdData.newPassword} onChange={e => setPwdData({...pwdData, newPassword: e.target.value})} className="w-full mt-1.5 p-4 bg-slate-50 border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none font-mono font-bold text-blue-700" placeholder="Min 6 characters" />
                              </div>
                              <div>
                                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Confirm Password</label>
                                  <input required type="text" value={pwdData.confirmPassword} onChange={e => setPwdData({...pwdData, confirmPassword: e.target.value})} className="w-full mt-1.5 p-4 bg-slate-50 border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none font-mono font-bold text-blue-700" placeholder="Type again to confirm" />
                              </div>
                              <button type="submit" disabled={pwdLoading} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50 mt-4 flex items-center justify-center gap-2">
                                  {pwdLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Request Security Code'}
                              </button>
                          </form>
                      ) : (
                          <form onSubmit={handleVerifyPwdChange} className="space-y-6">
                              <div className="bg-blue-50 border border-blue-200 p-4 rounded-xl text-center">
                                  <p className="text-sm font-bold text-blue-800">
                                      A 6-digit verification code has been sent to:<br/>
                                      <span className="text-slate-900 block mt-1 tracking-wider text-base">{maskedEmail}</span>
                                  </p>
                              </div>
                              <div>
                                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block text-center">Enter Verification Code</label>
                                  <input type="text" maxLength="6" value={pwdData.otp} onChange={e => setPwdData({...pwdData, otp: e.target.value.replace(/[^0-9]/g, '')})} className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-xl focus:border-blue-500 outline-none text-center font-mono text-3xl font-black tracking-[1em]" placeholder="------" />
                              </div>
                              <button type="submit" disabled={pwdLoading || pwdData.otp.length !== 6 || pwdMessage.type === 'success'} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none flex items-center justify-center gap-2">
                                  {pwdLoading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Verify & Update Password'}
                              </button>
                          </form>
                      )}
                  </div>
              </div>
          </div>
      )}

      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
        body { font-family: 'Outfit', sans-serif !important; }
        
        .premium-scrollbar::-webkit-scrollbar { width: 4px; }
        .premium-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .premium-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.08); border-radius: 10px; }
        .premium-scrollbar:hover::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.15); }
        
        .main-scrollbar::-webkit-scrollbar { width: 6px; }
        .main-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .main-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .main-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}} />

      <div className="w-[280px] bg-[#0B1120] flex flex-col shadow-[20px_0_50px_rgba(0,0,0,0.1)] z-20 relative border-r border-slate-800/60 overflow-hidden shrink-0">
        <div className="absolute top-0 left-0 w-full h-64 bg-gradient-to-b from-blue-900/10 to-transparent pointer-events-none"></div>

        <div className="p-6 md:p-8 pb-6 border-b border-slate-800/80 relative z-10">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-white rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.05)] flex items-center justify-center p-2 border border-slate-700/50">
                <img src="/logo 2.png" alt="CFAC Logo" className="w-full h-full object-contain" />
             </div>
             <div>
                <h1 className="text-xl font-black tracking-widest text-white leading-none uppercase mb-1.5">My CFAC</h1>
                {isChiefAdmin ? (
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-400/30 shadow-[0_0_15px_rgba(251,191,36,0.15)]">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_5px_rgba(251,191,36,0.8)] animate-pulse"></span>
                        <p className="text-[8.5px] text-amber-300 uppercase tracking-widest font-black">Chief Admin Portal</p>
                    </div>
                ) : (
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_5px_rgba(96,165,250,0.8)] animate-pulse"></span>
                        <p className="text-[8.5px] text-blue-300 uppercase tracking-widest font-black">Super Admin Portal</p>
                    </div>
                )}
             </div>
          </div>
        </div>

        <nav className="flex-1 mt-2 px-4 space-y-1 overflow-y-auto premium-scrollbar pb-6 relative z-10">
          
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2 mt-4">Core Modules</div>
          
          <a href="/dashboard" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard'))}>📊</span> Overview
          </a>

          <a href="/dashboard/schools" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/schools'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/schools'))}>🏫</span> Network Schools
          </a>

         <a href="/dashboard/school-features" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/school-features'))}`}>
           <span className={getIconClasses(isPathActive('/dashboard/school-features'))}>⚙️</span> School Features
         </a>

          <a href="/dashboard/students" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/students'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/students'))}>🎓</span> Student Registry
          </a>

          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2 mt-6">Academics & Finance</div>

          <a href="/dashboard/streams" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/streams') || isPathActive('/dashboard/lesson-plans'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/streams') || isPathActive('/dashboard/lesson-plans'))}>📚</span> Course & Lesson Plan
          </a>
		  
		  <a href="/dashboard/syllabus" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/syllabus'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/syllabus'))}>📖</span> Syllabus
          </a>

          <a href="/dashboard/fees" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/fees'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/fees'))}>💳</span> Master Fee Builder
          </a>

          <a href="/dashboard/fee-approvals" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/fee-approvals'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/fee-approvals'))}>✅</span> Fee Approvals
          </a>
		  
          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2 mt-6">Communication Hub</div>

          <a href="/dashboard/notice-board" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/notice-board'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/notice-board'))}>📢</span> Notice Board
          </a>

          <a href="/dashboard/downloads" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/downloads'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/downloads'))}>📥</span> Download Center
          </a>
		  
		  <a href="/dashboard/events" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/events'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/events'))}>🗓️</span> News & Events
          </a>

          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2 mt-6">Examinations</div>
		  
		  <a href="/dashboard/exam-master" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/exam-master'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/exam-master'))}>📝</span> Exam Subject Master
          </a>
		  
		  <a href="/dashboard/grading-master" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/grading-master'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/grading-master'))}>⚖️</span> Grading Rules Master
          </a>

          <a href="/dashboard/results" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/results'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/results'))}>🏆</span> Results & Grading
          </a>
		  
		  <a href="/dashboard/admit-cards" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/admit-cards'))}`}>
            <span className={getIconClasses(isPathActive('/dashboard/admit-cards'))}>🎫</span> Admit Cards
          </a>
		  
		  <a href="/dashboard/id-cards" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/id-cards'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/id-cards'))}>🎴</span> ID Cards
          </a>
		  
          <a href="/dashboard/certificates" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/certificates'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/certificates'))}>🎓</span> Certificates
          </a>

          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2 mt-6">Network & Special Ops</div>
		  
          <a href="/dashboard/annual-exams" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/annual-exams'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/annual-exams'))}>🗺️</span> Exam & Center Ops
          </a>
		  
          {/* ========================================================= */}
          {/* MAGIC HANDOVER BUTTON FOR OLYMPIAD */}
          {/* ========================================================= */}
          <a 
            href="#" 
            onClick={handleOlympiadClick}
            className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent`}
          >
            <span className={getIconClasses(false)}>🎨</span> Art Olympiad
          </a>

          {/* ========================================================= */}
          {/* MAGIC HANDOVER BUTTON FOR FINCORE */}
          {/* ========================================================= */}
          <a 
            href="#" 
            onClick={handleFinCoreClick}
            className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent`}
          >
            <span className={getIconClasses(false)}>💼</span> Accounting Portal
          </a>
		  
		  <a 
  href="#" 
  onClick={handleWhatsAppClick}
  className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group text-slate-400 hover:bg-white/5 hover:text-slate-100 border border-transparent`}
>
  <span className={getIconClasses(false)}>💬</span> WhatsApp CRM
</a>

          <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2 mt-6">System Settings</div>

          {/* NEW: WORK REGISTER ADDED HERE */}
          <a href="/dashboard/work-register" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/work-register'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/work-register'))}>📋</span> Work Register
          </a>
		  
		  <a href="/dashboard/system-operations" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/system-operations'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/system-operations'))}>🛠</span> System Operations
          </a>
		  
		  <a href="/dashboard/gateway-approvals" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/gateway-approvals'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/gateway-approvals'))}>💰</span> Payment Gateway Management
          </a>

		  <a href="/dashboard/whatsapp-requests" className={`flex items-center justify-between px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/whatsapp-requests'))}`}>
             <div className="flex items-center">
               <span className={getIconClasses(isPathActive('/dashboard/whatsapp-requests'))}>⚡</span> WhatsApp Activations
             </div>
             {pendingWhatsAppCount > 0 && (
               <span className="bg-amber-400 text-slate-900 text-[10px] font-black px-2 py-0.5 rounded-full shadow-sm animate-pulse">
                 {pendingWhatsAppCount}
               </span>
             )}
          </a>
		  
		  <a href="/dashboard/forms" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/forms'))}`}>
             <span className={getIconClasses(isPathActive('/dashboard/forms'))}>📑</span> Forms & Leads
          </a>
		  
          {isChiefAdmin && (
              <a href="/dashboard/system-management" className={`flex items-center px-4 py-3 rounded-xl transition-all duration-300 font-bold text-sm group ${getMenuClasses(isPathActive('/dashboard/system-management'))}`}>
                 <span className={getIconClasses(isPathActive('/dashboard/system-management'))}>🧩</span> System Management
              </a>
          )}
        </nav>

        <div className="p-3.5 m-4 mt-2 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 shadow-inner relative z-10 flex items-center justify-between group transition-all hover:bg-white/10 hover:border-white/20">
          <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md ${isChiefAdmin ? 'bg-gradient-to-br from-amber-400 to-orange-600' : 'bg-gradient-to-br from-blue-500 to-indigo-600'}`}>
                  {user?.name ? user.name.charAt(0).toUpperCase() : (user?.full_name ? user.full_name.charAt(0).toUpperCase() : 'A')}
              </div>
              <div>
                  <p className="text-sm font-black text-white leading-tight truncate max-w-[110px]">
                      {user?.name || user?.full_name || 'Admin'}
                  </p>
                  <p className="text-[9px] font-bold text-emerald-400 tracking-widest uppercase mt-0.5">Secured Session</p>
              </div>
          </div>
          
          <button onClick={handleLogout} title="End Secure Session" className="w-10 h-10 rounded-xl bg-slate-800/80 text-slate-400 hover:text-red-400 hover:bg-red-500/15 flex items-center justify-center transition-all border border-transparent hover:border-red-500/30 shadow-sm">
              🚪
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden relative">
        <header className="bg-white/60 backdrop-blur-xl border-b border-slate-200/60 h-[80px] flex items-center justify-between px-8 md:px-10 z-40 sticky top-0 shadow-[0_4px_30px_rgba(0,0,0,0.01)]">
          <div className="flex items-center gap-4">
              <h2 className="text-xl font-black text-slate-900 tracking-tight capitalize">
                  {pathname === '/dashboard' ? 'Executive Overview' : pathname.split('/').pop().replace('-', ' ')}
              </h2>
              {/* GLOBAL ACADEMIC SESSION SWITCHER */}
              <div className="hidden sm:block">
                  <SessionSwitcher />
              </div>
              <div className="sm:hidden">
                  <SessionSwitcher compact={true} />
              </div>
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase tracking-widest rounded-lg shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Live System
              </span>
          </div>
          
          <div className="flex items-center gap-6 relative">
            <button className="relative p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path></svg>
            </button>
            <div className="h-8 w-[2px] bg-slate-200 rounded-full"></div>
            
            <div className="relative">
                <button onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)} className="text-sm text-slate-600 font-bold flex items-center gap-2.5 hover:text-blue-700 transition-colors group px-2 py-1">
                  <span>System Access</span>
                  <div className="p-1.5 bg-slate-100 rounded-lg group-hover:bg-blue-100 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                  </div>
                </button>

                {isProfileMenuOpen && (
                    <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)}></div>
                        <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden z-50 animate-fade-in">
                            <div className={`p-4 border-b border-slate-100 ${isChiefAdmin ? 'bg-amber-50/50' : 'bg-slate-50'}`}>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Active Session</p>
                                <p className="font-black text-slate-800 text-sm truncate">{user?.name || user?.full_name || 'Administrator'}</p>
                                <p className={`text-xs font-bold mt-0.5 ${isChiefAdmin ? 'text-amber-600' : 'text-blue-600'}`}>
                                    {isChiefAdmin ? 'Chief Administrator' : 'Super Administrator'}
                                </p>
                            </div>
                            <div className="p-2 space-y-1">
                                <a href="/dashboard/school-features" className="block w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors">⚙️ Manage Settings</a>
                                <button onClick={openPwdModal} className="block w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-blue-600 hover:bg-blue-50 transition-colors">
                                    🔐 Change Password
                                </button>
                                <div className="h-px bg-slate-100 my-1"></div>
                                <button onClick={handleLogout} className="w-full text-left px-4 py-2.5 rounded-xl text-sm font-bold text-red-600 hover:bg-red-50 transition-colors flex items-center justify-between">
                                    Terminate Session <span>🚪</span>
                                </button>
                            </div>
                        </div>
                    </>
                )}
            </div>
          </div>
        </header>

        {/* AUDIT MODE BANNER FOR ARCHIVED SESSIONS */}
        <ArchivedBanner />

        <main className="flex-1 overflow-y-auto p-6 md:p-8 lg:p-10 scroll-smooth main-scrollbar">
          <div className="max-w-[1600px] mx-auto pb-10">
            {children || (
              <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
                  <div className="w-16 h-16 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-5 shadow-sm"></div>
                  <p className="font-bold tracking-widest uppercase text-sm">Loading Module...</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}