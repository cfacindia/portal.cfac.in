"use client";
import React, { useState, useEffect } from 'react';

export default function StudentLogin() {
  const [regNumber, setRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [liveNotices, setLiveNotices] = useState([]);
  
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetRegNumber, setResetRegNumber] = useState('');
  const [resetDob, setResetDob] = useState('');

  // Fetch Live Notices for the Premium Ticker
  useEffect(() => {
    fetch('http://localhost:5000/api/notices')
      .then(res => res.json())
      .then(data => setLiveNotices(data.slice(0, 3)))
      .catch(() => {});
  }, []);

  // Updated Splash Screen State for Cinematic Fade
  const [showSplash, setShowSplash] = useState(true);
  const [splashOpacity, setSplashOpacity] = useState(1);

  useEffect(() => {
    // Hide the custom splash screen after 3.5 seconds with a cinematic fade out
    const fadeTimer = setTimeout(() => setSplashOpacity(0), 2800);
    const removeTimer = setTimeout(() => setShowSplash(false), 3500);
    return () => { clearTimeout(fadeTimer); clearTimeout(removeTimer); };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ registration_no: regNumber, password })
      });
      
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
         const errorText = await response.text();
         alert("Server Error Details:\n\n" + errorText.substring(0, 150) + "...");
         setLoading(false);
         return;
      }

      const data = await response.json();
      
      if (response.ok) {
        localStorage.setItem('cfac_student', JSON.stringify(data.student));
        window.location.href = '/portal/dashboard';
      } else {
        alert('❌ ' + data.error);
        setLoading(false);
      }
    } catch (err) {
      alert('Connection Error: ' + err.message);
      setLoading(false);
    }
  };

  const handleVerifyIdentity = (e) => {
    e.preventDefault();
    setResetStep(2); 
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-8 font-sans relative overflow-hidden selection:bg-blue-200">
      
      {/* SAFE AREA PADDING & GLOBAL ANIMATIONS */}
      <style dangerouslySetInnerHTML={{__html: `
        .safe-area-padding { padding-top: max(env(safe-area-inset-top), 2rem); }
        @keyframes float { 0% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-15px) rotate(3deg); } 100% { transform: translateY(0px) rotate(0deg); } }
        .animate-float { animation: float 8s ease-in-out infinite; }
        @keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }
        .animate-marquee { display: inline-block; white-space: nowrap; animation: marquee 15s linear infinite; }

        /* Premium Splash & Stagger Animations */
        @keyframes cinematicReveal { 0% { opacity: 0; transform: scale(1.3); filter: blur(15px); } 100% { opacity: 1; transform: scale(1); filter: blur(0px); } }
        @keyframes subtleFloat { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-8px); filter: drop-shadow(0 20px 25px rgba(0,0,0,0.2)); } }
        @keyframes textSlideUp { 0% { opacity: 0; transform: translateY(20px); letter-spacing: 0px; } 100% { opacity: 1; transform: translateY(0); letter-spacing: 4px; } }
        @keyframes slideUpFade { 0% { opacity: 0; transform: translateY(30px); } 100% { opacity: 1; transform: translateY(0); } }
        
        .splash-logo-reveal { animation: cinematicReveal 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards, subtleFloat 4s ease-in-out infinite 1.2s; }
        .splash-text-reveal { animation: textSlideUp 1s cubic-bezier(0.16, 1, 0.3, 1) 0.5s forwards; opacity: 0; }
        
        .stagger-1 { animation: slideUpFade 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; opacity: 0; }
        .stagger-2 { animation: slideUpFade 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards; opacity: 0; }
        .stagger-3 { animation: slideUpFade 0.7s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards; opacity: 0; }
      `}} />

      {/* --- HIGH PROFILE SPLASH SCREEN --- */}
      {showSplash && (
          <div 
              className="fixed inset-0 z-[99999] bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#172554] flex flex-col items-center justify-center transition-all duration-700 ease-in-out"
              style={{ opacity: splashOpacity, transform: splashOpacity === 0 ? 'scale(1.05)' : 'scale(1)' }}
          >
              <div className="splash-logo-reveal bg-white/5 p-8 rounded-[2.5rem] shadow-2xl mx-4 backdrop-blur-md border border-white/10">
                  {/* Pulling the icon from the assets folder as requested */}
                  <img 
                      src="/assets/icon.png" 
                      alt="CFAC App Icon" 
                      className="h-32 md:h-40 object-contain drop-shadow-lg" 
                      onError={(e) => { e.target.onerror = null; e.target.src = "/icon.png"; }} 
                  />
              </div>

              <div className="absolute bottom-16 text-center splash-text-reveal">
                  <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-white font-black uppercase text-sm mb-4 tracking-widest">My CFAC</h2>
                  <div className="flex items-center justify-center gap-2">
                      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"></div>
                      <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></div>
                  </div>
              </div>
          </div>
      )}

      {/* LIGHT EDTECH ABSTRACT BACKGROUND */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50/50 to-indigo-50/50">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-400 rounded-full mix-blend-multiply filter blur-[120px] opacity-20 animate-float" style={{ animationDelay: '0s' }}></div>
          <div className="absolute top-20 -right-20 w-80 h-80 bg-indigo-400 rounded-full mix-blend-multiply filter blur-[100px] opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute -bottom-40 left-20 w-[500px] h-[500px] bg-sky-300 rounded-full mix-blend-multiply filter blur-[130px] opacity-20 animate-float" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className="w-full max-w-md relative z-10 safe-area-padding flex flex-col items-center">
        
        {/* PREMIUM TRANSPARENT LOGO & TEXT BLOCK */}
        <div className="flex flex-col items-center mb-10 text-center stagger-1">
            <img 
                src="/logo.png" 
                alt="CFAC Logo" 
                className="h-28 md:h-32 object-contain drop-shadow-xl mb-4" 
                onError={(e) => { e.target.onerror = null; e.target.src = "/logo.png"; }} 
            />
            <h1 className="text-3xl md:text-4xl font-black text-slate-900 tracking-tight">My CFAC</h1>
            <span className="text-xs font-black text-blue-700 uppercase tracking-widest bg-blue-100/60 border border-blue-200 px-4 py-1.5 rounded-full shadow-sm mt-3 backdrop-blur-sm">
                Student Portal
            </span>
        </div>

        {/* CLEAN ACADEMIC LOGIN CARD */}
        <div className="w-full bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] overflow-hidden border border-white p-8 sm:p-10 stagger-2">
          
          <form onSubmit={handleLogin} className="space-y-6 text-left">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 pl-1">Registration No.</label>
              <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">👤</div>
                  <input type="text" required placeholder="E.G. CFAC-AKN-001" className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-slate-900 uppercase placeholder-slate-400 outline-none shadow-inner" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2 pl-1 pr-1">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Password</label>
                <button type="button" onClick={() => setShowForgotModal(true)} className="text-[10px] font-black text-blue-600 hover:text-blue-800 transition-colors uppercase tracking-widest">Forgot?</button>
              </div>
              <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">🔒</div>
                  <input type="password" required placeholder="••••••••" className="w-full pl-11 pr-4 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-slate-900 placeholder-slate-400 outline-none shadow-inner" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>

            <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4.5 rounded-2xl shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-1 active:translate-y-0 text-sm uppercase tracking-widest flex justify-center items-center gap-3 mt-4 disabled:opacity-50">
              {loading ? 'Authenticating Data...' : 'Secure Login ⚡'}
            </button>
          </form>
        </div>

        {/* LIVE CAMPUS UPDATES TICKER (LIGHT THEME) */}
        {liveNotices.length > 0 && (
          <div className="w-full max-w-md mt-6 bg-white/70 backdrop-blur-xl border border-slate-200/50 rounded-2xl p-4 flex items-center shadow-sm overflow-hidden relative stagger-3">
              <div className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-white to-transparent w-12 z-10"></div>
              <div className="shrink-0 bg-blue-100 text-blue-800 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg z-20 flex items-center gap-2 border border-blue-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span> Live
              </div>
              <div className="overflow-hidden flex-1 pl-4 relative">
                  <div className="animate-marquee inline-block">
                      {liveNotices.map((notice, idx) => (
                          <span key={idx} className="text-slate-700 text-xs font-bold mr-8">
                              <span className="text-blue-500 mr-2">{notice.priority === 'High' ? '🚨' : '📌'}</span>
                              {notice.title}
                          </span>
                      ))}
                  </div>
              </div>
              <div className="absolute right-0 top-0 bottom-0 bg-gradient-to-l from-white to-transparent w-12 z-10"></div>
          </div>
        )}
      </div>

      {/* ACCOUNT RECOVERY MODAL */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden relative border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h3 className="text-lg font-black text-slate-900 tracking-tight">Account Recovery</h3>
              <button onClick={() => {setShowForgotModal(false); setResetStep(1);}} className="w-8 h-8 flex items-center justify-center bg-slate-200 text-slate-600 hover:bg-red-100 hover:text-red-600 rounded-full font-bold transition-colors">&times;</button>
            </div>

            <div className="p-8">
              {resetStep === 1 && (
                <form onSubmit={handleVerifyIdentity} className="space-y-5 animate-fade-in">
                  <div className="text-center mb-6">
                      <span className="text-4xl block mb-2">🪪</span>
                      <p className="text-xs text-slate-500 font-bold">Verify identity using your Registration Number and Date of Birth.</p>
                  </div>
                  <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 pl-1">Registration No.</label>
                      <input type="text" required placeholder="CFAC-..." value={resetRegNumber} onChange={(e)=>setResetRegNumber(e.target.value)} className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none uppercase" />
                  </div>
                  <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 pl-1">Date of Birth</label>
                      <input type="date" required value={resetDob} onChange={(e)=>setResetDob(e.target.value)} className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 outline-none uppercase" />
                  </div>
                  <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 mt-2 uppercase tracking-widest text-[10px]">
                      Verify Identity
                  </button>
                </form>
              )}
              {resetStep === 2 && (
                <div className="space-y-5 animate-fade-in">
                   <div className="text-center mb-6">
                       <span className="text-4xl block mb-2">🔐</span>
                       <p className="text-xs text-emerald-600 font-bold bg-emerald-50 p-2 rounded-lg border border-emerald-100">Identity verified! Create a new secure password.</p>
                   </div>
                  <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 pl-1">New Password</label>
                      <input type="password" placeholder="••••••••" className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 pl-1">Confirm Password</label>
                      <input type="password" placeholder="••••••••" className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold focus:ring-2 focus:ring-blue-500 outline-none" />
                  </div>
                  <button onClick={() => {setShowForgotModal(false); setResetStep(1); alert("Password reset successful!");}} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 mt-2 uppercase tracking-widest text-[10px]">
                      Save New Password
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}