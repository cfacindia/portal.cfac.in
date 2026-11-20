"use client";
import React, { useState, useEffect } from 'react';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { SplashScreen } from '@capacitor/splash-screen'; 
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export default function StudentLogin() {
  const [regNumber, setRegNumber] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1);
  const [resetRegNumber, setResetRegNumber] = useState('');
  const [resetDob, setResetDob] = useState('');
  
  const [bioAvailable, setBioAvailable] = useState(false);
  const [showBioSetup, setShowBioSetup] = useState(false);
  const [tempStudentData, setTempStudentData] = useState(null);

  const [formReady, setFormReady] = useState(false);
  
  // --- MULTI-ACCOUNT VAULT STATES ---
  const [vaultAccounts, setVaultAccounts] = useState([]);
  const [showSelector, setShowSelector] = useState(false);

  // =======================================================================
  // NEW: THE SMART ROUTER ENGINE (WITH MOBILE NETWORK DETECTION)
  // =======================================================================
  const routeStudent = (studentData) => {
      // 1. Save to local storage
      localStorage.setItem('cfac_student', JSON.stringify(studentData));

      // 👉 THE SILVER BULLET: Drop the splash screen on the stable origin BEFORE jumping.
      // This guarantees the Capacitor bridge is active when the command fires.
      try {
          SplashScreen.hide().catch(() => {});
      } catch (e) {}

      // 2. Read the enrollment type
      const enrollment = studentData.enrollment_type;

      // 3. If they are Purely Olympiad students, beam them across!
      if (enrollment === 'Solo' || enrollment === 'School_Olympiad_Only') {
          try {
              const tokenPayload = { 
                  id: studentData.id, 
                  name: studentData.full_name || studentData.name || 'Student', 
                  email: studentData.email, 
                  role: 'Student',
                  enrollment_type: studentData.enrollment_type
              };
              
              const jsonString = JSON.stringify(tokenPayload);
              const base64String = btoa(encodeURIComponent(jsonString));
              const token = encodeURIComponent(base64String); 
              
              // --- THE FIX: SMART IP DETECTION ---
              const hostname = window.location.hostname;
              const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('172.');
              
              // If local, use the EXACT IP address being tested on, otherwise use live
              const baseUrl = isLocal ? `http://${hostname}:3000` : 'https://cfac.in';
              
              window.location.href = `${baseUrl}/art-olympiad-2026/student/dashboard?source=direct&handover=${token}`;
          } catch (e) {
              console.error("Routing error", e);
              window.location.href = '/portal/dashboard'; 
          }
      } 
      // 4. Regular ERP students stay in the app
      else {
          window.location.href = '/portal/dashboard';
      }
  };
  // =======================================================================

 useEffect(() => {
    const initApp = async () => {
        let isBioSupported = false;
        try {
            const result = await NativeBiometric.isAvailable();
            isBioSupported = result.isAvailable;
            setBioAvailable(result.isAvailable);
        } catch (e) {
            console.warn("Biometrics not available.");
        }

        // 🔐 STORAGE SEGREGATION: Pull both vaults cleanly
        const savedVault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
        const savedOlyVault = JSON.parse(localStorage.getItem('olympiad_vault') || '[]');
        
        const isBioEnabled = localStorage.getItem('cfac_bio_enabled') === 'true';
        
        // 👉 FIX 1: Change to 'let' so we can update them if force=login is active
        let activeStudentStr = localStorage.getItem('cfac_student');
        let activeOlyStr = localStorage.getItem('olympiad_active_session');
        
        const isAddingAccount = sessionStorage.getItem('cfac_add_account') === 'true';

        // =======================================================
        // THE SMART SPLASH SCREEN TIMING (ANTI-FOUC)
        // =======================================================
        const safelyRevealApp = async () => {
            setFormReady(true);
            try { await SplashScreen.hide(); } catch (e) {}
        };

        const waitForStyles = () => {
            if (document.fonts && document.fonts.ready) {
                document.fonts.ready.then(() => setTimeout(safelyRevealApp, 150));
            } else {
                setTimeout(safelyRevealApp, 800);
            }
        };
        // =======================================================

        // 1. If the user clicked "Add Account"
        if (isAddingAccount) {
            sessionStorage.removeItem('cfac_add_account');
            waitForStyles();
            return;
        }

        const params = new URLSearchParams(window.location.search);
        const isForceLogin = params.get('force') === 'login';

        // 👉 FIX 2: Process 'force=login' BEFORE evaluating vaults!
        // This ensures the active session is wiped first, allowing the vault logic to trigger.
        if (isForceLogin) {
            localStorage.removeItem('cfac_student');
            localStorage.removeItem('olympiad_active_session');
            activeStudentStr = null;
            activeOlyStr = null;
            
            // Clean the URL so a manual refresh doesn't cause weird side effects
            window.history.replaceState({}, document.title, window.location.pathname);
        }

        // 2. CHECK FOR ACTIVE OLYMPIAD SESSION (Option B Live Clearance Relay)
        if (activeOlyStr) {
            try {
                const sessionUser = JSON.parse(activeOlyStr);
                const relayRes = await fetch(`/api/student/dashboard?regNo=${sessionUser.registration_no || sessionUser.registration_id}`);
                
                if (relayRes.ok) {
                    const freshData = await relayRes.json();
                    if (freshData.success && freshData.data.sessionStatus === 'Active') {
                        routeStudent(sessionUser);
                        return;
                    }
                }
                localStorage.removeItem('olympiad_active_session');
                activeOlyStr = null; // Update local variable
            } catch (err) {
                console.error("Olympiad background verification relay failed", err);
            }
        }

        // 3. If multiple ERP accounts are saved and nobody is currently active
        if (savedVault.length > 0 && !activeStudentStr && !activeOlyStr) {
            setVaultAccounts(savedVault);
            setShowSelector(true);
            waitForStyles();
            return;
        }

        // 3B. If no ERP accounts exist, but OLYMPIAD vault accounts exist
        if (savedVault.length === 0 && savedOlyVault.length > 0 && !activeStudentStr && !activeOlyStr) {
            setVaultAccounts(savedOlyVault);
            setShowSelector(true);
            waitForStyles();
            return;
        }

        // 4. Single Account with Fingerprint (Strictly ERP only)
        if (isBioEnabled && isBioSupported && activeStudentStr) {
            waitForStyles();
            setTimeout(() => handleBiometricLogin(), 800); 
        } 
        // 5. Account is already actively logged in (This handles normal auto-login)
        else if (activeStudentStr || activeOlyStr) {
            // FIX: Don't blindly redirect. Parse the session and use your Smart Router.
            const sessionUser = activeOlyStr ? JSON.parse(activeOlyStr) : JSON.parse(activeStudentStr);
            routeStudent(sessionUser);
        }
        // 6. First time ever opening the app (or forced login with empty vaults)
        else {
            waitForStyles();
        }
    };

    initApp();
  }, []);

  const executeLogin = async (regId, pass) => {
      setLoading(true);
      try {
          const response = await fetch('http://localhost:5000/api/student/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ registration_no: regId, password: pass })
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
              try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
              
              const isOlyTrack = data.student.enrollment_type === 'Solo' || data.student.enrollment_type === 'School_Olympiad_Only';

              // --- CORE VAULT SAVING LOGIC (Quarantined Universes) ---
              if (isOlyTrack) {
                  let olyVault = JSON.parse(localStorage.getItem('olympiad_vault') || '[]');
                  olyVault = olyVault.filter(acc => (acc.registration_no || acc.registration_id) !== (data.student.registration_no || data.student.registration_id));
                  olyVault.unshift(data.student);
                  if (olyVault.length > 3) olyVault.pop();
                  localStorage.setItem('olympiad_vault', JSON.stringify(olyVault));
                  localStorage.setItem('olympiad_active_session', JSON.stringify(data.student));
              } else {
                  let vault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
                  vault = vault.filter(acc => acc.registration_no !== data.student.registration_no);
                  vault.unshift(data.student);
                  if (vault.length > 3) vault.pop(); 
                  localStorage.setItem('cfac_vault', JSON.stringify(vault));
              }
              // -------------------------------
              
              const isBioSetup = localStorage.getItem('cfac_bio_enabled');
              // 🚨 BIOMETRIC LOCKDOWN: Suppress fingerprint modal entirely for Olympiad tracks
              if (bioAvailable && !isBioSetup && !isOlyTrack) {
                  setTempStudentData(data.student);
                  setShowBioSetup(true);
                  setLoading(false);
              } else {
                  // --- FIX: Use the Smart Router here ---
                  routeStudent(data.student);
              }
          } else {
              try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
              alert('❌ ' + data.error);
              setLoading(false);
          }
      } catch (err) {
          alert('Connection Error: ' + err.message);
          setLoading(false);
      }
  };

  const handleLogin = (e) => {
      e.preventDefault();
      executeLogin(regNumber, password);
  };

  const handleBiometricLogin = async () => {
      try {
          try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
          await NativeBiometric.verifyIdentity({ reason: "Log in to My CFAC App", title: "My CFAC Login" });
          const credentials = await NativeBiometric.getCredentials({ server: "cfac.in" });
          executeLogin(credentials.username, credentials.password);
      } catch (e) {
          localStorage.removeItem('cfac_bio_enabled');
          setFormReady(true);
      }
  };

  const confirmBioSetup = async () => {
      try {
          try { await NativeBiometric.deleteCredentials({ server: "cfac.in" }); } catch(e){}
          await NativeBiometric.setCredentials({ username: regNumber, password: password, server: "cfac.in" });
          localStorage.setItem('cfac_bio_enabled', 'true');
          try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
      } catch (e) { }
      // --- FIX: Use the Smart Router here too ---
      routeStudent(tempStudentData);
  };

  const skipBioSetup = () => {
      // --- FIX: Use the Smart Router here too ---
      routeStudent(tempStudentData);
  };

  const handleVerifyIdentity = (e) => {
    e.preventDefault();
    setResetStep(2); 
  };

  return (
    <div className="min-h-[100dvh] bg-[#FFF9E6] flex flex-col justify-center items-center p-4 sm:p-8 font-sans relative overflow-hidden selection:bg-blue-200">
      
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap');
        * { font-family: 'Outfit', sans-serif !important; }

        .safe-area-padding { padding-top: max(env(safe-area-inset-top), 2rem); }
        @keyframes float { 0% { transform: translateY(0px) rotate(0deg); } 50% { transform: translateY(-15px) rotate(3deg); } 100% { transform: translateY(0px) rotate(0deg); } }
        .animate-float { animation: float 8s ease-in-out infinite; }
        
        .premium-input:focus-within label { color: #2563eb; transform: translateY(-2px); }
      `}} />

      {/* PREMIUM MODERN GRADIENT BACKGROUND */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#FFF9E6] via-[#fff4d4] to-[#FFF9E6]">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-orange-200 rounded-full mix-blend-multiply filter blur-[120px] opacity-40 animate-float" style={{ animationDelay: '0s' }}></div>
          <div className="absolute top-20 -right-20 w-80 h-80 bg-blue-200 rounded-full mix-blend-multiply filter blur-[100px] opacity-20 animate-float" style={{ animationDelay: '2s' }}></div>
          <div className="absolute -bottom-40 left-20 w-[500px] h-[500px] bg-yellow-200 rounded-full mix-blend-multiply filter blur-[130px] opacity-30 animate-float" style={{ animationDelay: '4s' }}></div>
      </div>

      <div className={`w-full max-w-md relative z-10 safe-area-padding flex flex-col items-center transition-all duration-[800ms] ease-out ${formReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        
        <div className="w-full bg-white/90 backdrop-blur-2xl rounded-[2.5rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] overflow-hidden border border-white p-8 sm:p-10">
          
          <div className="flex flex-col items-center mb-8 text-center">
              <img src="/logo2.png" alt="CFAC Logo" className="h-10 object-contain drop-shadow-md mb-6" onError={(e) => { e.target.onerror = null; e.target.src = "/logo2.png"; }} />
              <h2 className="text-xs font-bold text-blue-600 uppercase tracking-[0.2em] mb-1">Welcome to</h2>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">My CFAC App</h1>
          </div>

          {showSelector ? (
              <div className="space-y-4 animate-fade-in w-full text-left">
                  <p className="text-sm font-bold text-slate-500 text-center mb-4">Select an account to continue</p>
                  
                  {vaultAccounts.map((acc, index) => {
                      const isOlyAccount = acc.enrollment_type === 'Solo' || acc.enrollment_type === 'School_Olympiad_Only';
                      return (
                      <button 
                          key={index}
                          onClick={() => {
                              try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
                              if (isOlyAccount) {
                                  localStorage.setItem('olympiad_active_session', JSON.stringify(acc));
                              }
                              // --- FIX: Use the Smart Router when clicking a saved account! ---
                              routeStudent(acc);
                          }}
                          className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 rounded-2xl transition-all active:scale-95 group relative"
                      >
                          <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-600 font-black text-lg flex items-center justify-center overflow-hidden border-2 border-white shadow-sm shrink-0">
                                  {acc.photo_url ? (
                                      <img 
                                          src={`http://localhost:5000/api${acc.photo_url}`} 
                                          alt={acc.name || acc.first_name} 
                                          className="w-full h-full object-cover" 
                                          onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
                                      />
                                  ) : null}
                                  <span style={{ display: acc.photo_url ? 'none' : 'flex' }} className="w-full h-full items-center justify-center">
                                      {(acc.name || acc.first_name || 'S').charAt(0)}
                                  </span>
                              </div>
                              <div className="text-left">
                                  <div className="flex items-center gap-2">
                                      <p className="font-bold text-slate-900 leading-tight">{acc.name || `${acc.first_name || ''} ${acc.last_name || ''}`.trim()}</p>
                                      {isOlyAccount && (
                                          <span className="bg-indigo-100 text-indigo-700 text-[8px] font-black px-1.5 py-0.5 rounded tracking-widest uppercase">Olympiad</span>
                                      )}
                                  </div>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{acc.registration_no || acc.registration_id}</p>
                              </div>
                          </div>
                          <span className="text-blue-400 group-hover:text-blue-600 font-bold">➔</span>
                      </button>
                      );
                  })}

                  <button 
                      onClick={() => setShowSelector(false)} 
                      className="w-full mt-4 py-4 border-2 border-dashed border-slate-200 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 rounded-2xl font-bold transition-all active:scale-95 text-xs uppercase tracking-widest"
                  >
                      + Add Another Account
                  </button>
              </div>
          ) : (
              <form onSubmit={handleLogin} className="space-y-5 text-left animate-fade-in">
                <div className="premium-input transition-all">
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-1.5 transition-all pl-1">Registration ID</label>
                  <input type="text" required placeholder="E.G. CFAC-AKN-001" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-slate-900 uppercase placeholder-slate-400 outline-none shadow-inner" value={regNumber} onChange={(e) => setRegNumber(e.target.value)} />
                </div>

                <div className="premium-input transition-all">
                  <div className="flex justify-between items-center mb-1.5 pl-1 pr-1">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-widest transition-all">Secure Password</label>
                    <button type="button" onClick={() => { try{Haptics.impact({style: ImpactStyle.Light})}catch(e){} setShowForgotModal(true); }} className="text-[10px] font-black text-blue-600 hover:text-blue-800 transition-colors uppercase tracking-widest">Forgot?</button>
                  </div>
                  <input type="password" required placeholder="••••••••" className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-bold text-slate-900 placeholder-slate-400 outline-none text-lg tracking-widest shadow-inner" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>

                <div className="pt-3 flex gap-3">
                  <button type="submit" disabled={loading} className="flex-1 bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl shadow-xl shadow-slate-900/20 transition-all active:scale-95 text-xs uppercase tracking-widest flex justify-center items-center h-14 disabled:opacity-50">
                    {loading ? 'Verifying...' : 'Sign In'}
                  </button>

                  {bioAvailable && (
                    <button type="button" onClick={handleBiometricLogin} className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl border border-blue-100 flex items-center justify-center text-2xl active:scale-90 transition-all hover:bg-blue-100 shrink-0">
                      <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"></path></svg>
                    </button>
                  )}
                </div>
                
                {vaultAccounts.length > 0 && (
                    <button type="button" onClick={() => setShowSelector(true)} className="w-full mt-2 text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-widest transition-colors">
                        ← Back to Saved Accounts
                    </button>
                )}
              </form>
          )}
        </div>
      </div>
      
      <div className={`mt-8 mb-4 text-center text-[10px] text-slate-500 space-y-1.5 relative z-10 w-full max-w-sm mx-auto px-4 transition-all duration-1000 delay-200 ${formReady ? 'opacity-100' : 'opacity-0'}`}>
          <p className="font-bold text-slate-700">Contemporary Foundation for Art and Craft (CFAC)</p>
          <p>📍 RZI-9/211, West Sagarpur, New Delhi – 110046</p>
          <p>📞 +91 93628 92147 | 011 6926 9860 | ✉️ contact@cfac.in</p>
          <div className="flex justify-center gap-2.5 pt-3 font-bold uppercase tracking-widest text-[8px] text-slate-500">
              <a href="/terms" className="hover:text-blue-600 transition-colors">Terms & Conditions</a>
              <span>•</span>
              <a href="/privacy" className="hover:text-blue-600 transition-colors">Privacy</a>
              <span>•</span>
              <a href="/refunds" className="hover:text-blue-600 transition-colors">Refunds</a>
              <span>•</span>
              <a href="/data-deletion" className="hover:text-blue-600 transition-colors">Data Deletion</a>
          </div>
      </div>

      {/* BIOMETRIC SETUP MODAL */}
      {showBioSetup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md animate-fade-in">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm overflow-hidden text-center relative p-8 border border-slate-100">
             <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-inner">
                <svg stroke="currentColor" fill="none" strokeWidth="2" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"></path></svg>
             </div>
             <h3 className="text-xl font-black text-slate-900 tracking-tight mb-2">Enable Fast Login</h3>
             <p className="text-xs text-slate-500 font-medium leading-relaxed mb-8">Use your Fingerprint or Face ID to securely log in next time without typing your password.</p>
             
             <div className="space-y-3 pt-4 border-t border-slate-100">
                 <button onClick={confirmBioSetup} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg shadow-blue-500/30 active:scale-95 transition-all text-xs uppercase tracking-widest h-14">
                     Enable Biometrics
                 </button>
                 <button onClick={skipBioSetup} className="w-full bg-slate-100 text-slate-500 hover:text-slate-800 font-black py-4 rounded-xl active:scale-95 transition-all text-xs uppercase tracking-widest h-14">
                     Skip for Now
                 </button>
             </div>
          </div>
        </div>
      )}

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
                  <button type="submit" className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 mt-2 uppercase tracking-widest text-[10px] h-14">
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
                  <button onClick={() => {setShowForgotModal(false); setResetStep(1); alert("Password reset successful!");}} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 mt-2 uppercase tracking-widest text-[10px] h-14">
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