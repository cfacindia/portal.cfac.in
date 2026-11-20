"use client";
import React, { useState, useEffect } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
      setMounted(true);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('cfac_token', data.token);
        localStorage.setItem('cfac_user', JSON.stringify(data.user));
        window.location.href = '/dashboard';
      } else {
        setError(data.error || 'Invalid credentials. Access denied.');
      }
    } catch (err) {
      setError('Cannot connect to the CFAC secure server.');
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return null;

  return (
    <div className="h-screen w-full flex font-sans overflow-hidden bg-white selection:bg-blue-300 selection:text-blue-900">
      
      {/* PREMIUM ENTERPRISE STYLES & ANIMATIONS */}
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
        body { font-family: 'Outfit', sans-serif !important; margin: 0; padding: 0; background: #ffffff; }
        
        /* Ambient Background Animations - Optimized for GPU */
        .ambient-orb-1 { animation: float-orb 14s ease-in-out infinite; will-change: transform; }
        .ambient-orb-2 { animation: float-orb 20s ease-in-out infinite reverse; will-change: transform; }
        .ambient-orb-3 { animation: float-orb 16s ease-in-out infinite 2s; will-change: transform; }
        
        @keyframes float-orb {
            0% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(40px, -60px) scale(1.1); }
            66% { transform: translate(-30px, 30px) scale(0.9); }
            100% { transform: translate(0px, 0px) scale(1); }
        }

        /* Staggered Cinematic Entrance */
        .fade-up-1 { animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.1s forwards; opacity: 0; will-change: transform, opacity; }
        .fade-up-2 { animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards; opacity: 0; will-change: transform, opacity; }
        .fade-up-3 { animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.3s forwards; opacity: 0; will-change: transform, opacity; }
        .fade-up-4 { animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards; opacity: 0; will-change: transform, opacity; }
        .fade-up-form { animation: fadeRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards; opacity: 0; will-change: transform, opacity; }
        
        @keyframes fadeUp {
            0% { opacity: 0; transform: translateY(40px); }
            100% { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeRight {
            0% { opacity: 0; transform: translateX(40px); }
            100% { opacity: 1; transform: translateX(0); }
        }

        /* Chrome Autofill Override to maintain premium look */
        input:-webkit-autofill,
        input:-webkit-autofill:hover, 
        input:-webkit-autofill:focus, 
        input:-webkit-autofill:active{
            -webkit-box-shadow: 0 0 0 30px #ffffff inset !important;
            -webkit-text-fill-color: #0f172a !important;
            transition: background-color 5000s ease-in-out 0s;
        }
      `}} />

      {/* ========================================== */}
      {/* LEFT PANE - BRANDING & AMBIENT ART           */}
      {/* ========================================== */}
      <div className="hidden lg:flex w-[50%] lg:w-[55%] xl:w-[60%] bg-[#030712] relative flex-col justify-between py-10 px-10 lg:px-14 xl:px-20 border-r border-slate-800 shadow-[20px_0_50px_rgba(0,0,0,0.5)] z-20 overflow-hidden min-h-screen">
          
          {/* Animated Background Mesh - Performance Optimized */}
          <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.15)_0%,transparent_70%)] ambient-orb-1"></div>
              <div className="absolute bottom-[-10%] right-[-20%] w-[45vw] h-[45vw] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.1)_0%,transparent_70%)] ambient-orb-2"></div>
              <div className="absolute top-[30%] left-[30%] w-[30vw] h-[30vw] rounded-full bg-[radial-gradient(circle,rgba(79,70,229,0.12)_0%,transparent_70%)] ambient-orb-3"></div>
          </div>

          {/* Top Logo Section (SOLID WHITE BOX WITH ORIGINAL LOGO) */}
          <div className="relative z-10 flex flex-col items-start gap-4 fade-up-1 mt-2">
              <div className="w-16 h-16 lg:w-20 lg:h-20 bg-white rounded-2xl flex items-center justify-center p-3 shadow-[0_0_30px_rgba(255,255,255,0.15)] border border-slate-200">
                  <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
              </div>
              <div>
                  <h1 className="text-2xl lg:text-3xl font-black text-white tracking-widest uppercase mb-1.5">My CFAC</h1>
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse shadow-[0_0_10px_rgba(96,165,250,0.8)]"></span>
                      <span className="text-blue-300 text-[9px] font-black uppercase tracking-[0.2em]">Official Headquarters</span>
                  </div>
              </div>
          </div>

          {/* Center Typography (SCALED DOWN TO FIT ALL SCREENS) */}
          <div className="relative z-10 fade-up-2 my-auto py-8">
              <h2 className="text-4xl lg:text-[2.75rem] xl:text-5xl font-black text-white leading-[1.15] tracking-tight">
                  Contemporary<br />
                  Foundation<br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-emerald-300 to-teal-200 drop-shadow-sm">
                      for Art and Craft
                  </span>
              </h2>
              <div className="w-16 h-1 bg-gradient-to-r from-blue-500 to-emerald-400 rounded-full mt-6 mb-5 opacity-90 shadow-[0_0_15px_rgba(59,130,246,0.4)]"></div>
              <p className="text-slate-400 text-sm xl:text-base max-w-md leading-relaxed font-medium">
                  The centralized, enterprise-grade management ecosystem designed to control operations, academic syllabi, and multi-branch infrastructure.
              </p>
          </div>

          {/* Bottom Legal */}
          <div className="relative z-10 text-slate-500 text-xs font-medium fade-up-3 pt-4 border-t border-slate-800/50 mb-2">
              &copy; {new Date().getFullYear()} CFAC India. All rights reserved.<br/>
              Strictly restricted to authorized administrative personnel.
          </div>
      </div>

      {/* ========================================== */}
      {/* RIGHT PANE - ULTRA CLEAN LOGIN FORM          */}
      {/* ========================================== */}
      <div className="w-full lg:w-[50%] lg:flex-1 flex items-center justify-center bg-[#f8fafc] relative z-10 min-h-screen py-10">
          
          {/* Subtle Premium Dot Pattern */}
          <div className="absolute inset-0 opacity-[0.5] bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>

          <div className="w-full max-w-[400px] px-8 relative z-10 fade-up-form">
              
              {/* Login Header */}
              <div className="mb-8">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[9px] font-black uppercase tracking-widest text-slate-500 mb-3 shadow-sm">
                      <svg className="w-3.5 h-3.5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                      Security Level 1
                  </div>
                  <h3 className="text-3xl font-black text-slate-900 tracking-tight">Super Admin Portal</h3>
                  <p className="text-slate-500 font-medium mt-1.5 text-sm">Enter your master credentials to securely access the system dashboard.</p>
              </div>

              {/* Error Alert */}
              {error && (
                <div className="mb-6 p-4 bg-red-50/80 backdrop-blur-sm text-red-600 text-sm font-bold rounded-xl border border-red-200 flex items-center gap-3 animate-fade-in shadow-sm">
                  <span className="text-xl shrink-0">⚠️</span> 
                  <span>{error}</span>
                </div>
              )}

              {/* Form Inputs */}
              <form onSubmit={handleLogin} className="space-y-5">
                  
                  {/* Email Input */}
                  <div className="space-y-1.5 group">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 transition-colors group-focus-within:text-blue-600">Master Email ID</label>
                      <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors z-10">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"></path></svg>
                          </div>
                          <input
                              type="email"
                              required
                              autoComplete="off"
                              spellCheck="false"
                              className="w-full pl-12 pr-5 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-bold text-slate-900 shadow-sm text-sm"
                              placeholder="admin@cfac.in"
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                          />
                      </div>
                  </div>
                  
                  {/* Password Input */}
                  <div className="space-y-1.5 group">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 transition-colors group-focus-within:text-blue-600">Secure Password</label>
                      <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors z-10">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"></path></svg>
                          </div>
                          <input
                              type="password"
                              required
                              autoComplete="new-password" 
                              className="w-full pl-12 pr-5 py-3.5 bg-white border border-slate-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all font-mono font-bold tracking-widest text-blue-600 shadow-sm text-base"
                              placeholder="••••••••"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                          />
                      </div>
                  </div>
                  
                  {/* Submit Button */}
                  <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 mt-2 bg-slate-900 text-white font-black rounded-xl hover:bg-blue-600 hover:shadow-xl hover:shadow-blue-600/30 hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-70 disabled:hover:translate-y-0 flex items-center justify-center gap-3 text-sm tracking-wide group"
                  >
                      {loading ? (
                          <>
                              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                              Authenticating...
                          </>
                      ) : (
                          <>
                              Authorize Access 
                              <span className="text-lg transition-transform group-hover:translate-x-1">→</span>
                          </>
                      )}
                  </button>
              </form>

              {/* Mobile-only branding fallback */}
              <div className="lg:hidden mt-10 pt-6 border-t border-slate-200 text-center">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">A Digital Initiative By</p>
                  <h4 className="text-sm font-bold text-slate-700 mt-1">Contemporary Foundation<br/>for Art and Craft</h4>
              </div>

          </div>
      </div>
    </div>
  );
}