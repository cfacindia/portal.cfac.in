"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter, usePathname } from 'next/navigation';
import { SplashScreen } from '@capacitor/splash-screen';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import AppTour from './AppTour';
import { 
  FiHome, FiUser, FiBook, FiBookOpen, FiCreditCard, FiDownloadCloud, 
  FiBell, FiFileText, FiCalendar, FiImage, FiAward, FiGlobe, FiMenu, 
  FiX, FiLogOut, FiLock, FiMail, FiInfo, FiChevronDown, FiAlertCircle,
  FiBriefcase, FiStar, FiFacebook, FiInstagram, FiPlayCircle
} from 'react-icons/fi';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NavigationBar } from '@capgo/capacitor-navigation-bar';
import { App as CapacitorApp } from '@capacitor/app'; // <--- NEW: Added Capacitor App Plugin

export default function PortalLayout({ children }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  
  const [studentData, setStudentData] = useState(null);
  const [firstName, setFirstName] = useState(t('student_default_name', 'Student'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [schoolFeatures, setSchoolFeatures] = useState({});
  const [enableTransitions, setEnableTransitions] = useState(false);
  const [vaultAccounts, setVaultAccounts] = useState([]);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotifMenuOpen, setIsNotifMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  
  const [pushHistory, setPushHistory] = useState([]);
  
  // ==========================================
  // LANGUAGE SWITCHER STATES & LOGIC
  // ==========================================
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [pendingLang, setPendingLang] = useState(null);

  const languages = [
    { code: 'en', label: t('lang_english'), native: 'English', flag: '🇮🇳' },
    { code: 'bn', label: t('lang_bengali'), native: 'বাংলা', flag: '🇮🇳' },
    { code: 'hi', label: t('lang_hindi'), native: 'हिन्दी', flag: '🇮🇳' },
    { code: 'gu', label: t('lang_gujarati'), native: 'ગુજરાતી', flag: '🇮🇳' },
    { code: 'mr', label: t('lang_marathi'), native: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', label: t('lang_tamil'), native: 'தமிழ்', flag: '🇮🇳' },
    { code: 'tl', label: t('lang_telugu'), native: 'తెలుగు', flag: '🇮🇳' },
    { code: 'kn', label: t('lang_kannada'), native: 'ಕನ್ನಡ', flag: '🇮🇳' },
    { code: 'ml', label: t('lang_malayalam'), native: 'മലയാളം', flag: '🇮🇳' },
    { code: 'pn', label: t('lang_punjabi'), native: 'ਪੰਜਾਬੀ', flag: '🇮🇳' },
    { code: 'od', label: t('lang_odia'), native: 'ଓଡ଼ିଆ', flag: '🇮🇳' },
    { code: 'asm', label: t('lang_assamese'), native: 'অসমীয়া', flag: '🇮🇳' }
  ];

  const handleLanguageSelect = (langCode) => {
    try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
    if (langCode === 'en') {
      i18n.changeLanguage('en');
      setCurrentLang('en');
      localStorage.setItem('cfac_language', 'en');
      setIsLangMenuOpen(false);
    } else {
      setPendingLang(langCode);
      setShowDisclaimer(true);
      setIsLangMenuOpen(false);
    }
  };

  const confirmLanguageSwitch = () => {
    try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
    i18n.changeLanguage(pendingLang);
    setCurrentLang(pendingLang);
    localStorage.setItem('cfac_language', pendingLang);
    setShowDisclaimer(false);
  };
  // ==========================================

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passForm, setPassForm] = useState({ dob: '', newPassword: '', confirmPassword: '' });
  const [passStatus, setPassStatus] = useState({ loading: false, error: '', success: '' });

  const [pageAnimation, setPageAnimation] = useState('app-page-enter');

  useEffect(() => {
    const savedLang = localStorage.getItem('cfac_language');
    if (savedLang) {
      setCurrentLang(savedLang);
      i18n.changeLanguage(savedLang);
    }
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const meta = document.createElement('meta');
    meta.name = 'viewport';
    meta.content = 'width=device-width, initial-scale=1, viewport-fit=cover';
    document.head.appendChild(meta);

    // ==========================================
    // CAPACITOR NATIVE PLUGINS INJECTION (SMART TIMING)
    // ==========================================
    try {
        NavigationBar.setColor({ color: '#ffffff', darkButtons: true }).catch(() => {});
        
        // THE FIX: Hold the Splash Screen until the UI is perfectly styled
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                setTimeout(() => SplashScreen.hide().catch(() => {}), 150);
            });
        } else {
            setTimeout(() => SplashScreen.hide().catch(() => {}), 800);
        }
    } catch (e) {
        console.warn('Capacitor initialization skipped (likely in browser).');
    }

    setMounted(true);

    // ==========================================
    // NEW: NATIVE HARDWARE BACK BUTTON
    // ==========================================
    try {
        CapacitorApp.addListener('backButton', ({ canGoBack }) => {
            if (canGoBack) {
                window.history.back();
            } else {
                CapacitorApp.exitApp();
            }
        });
    } catch (e) {
        console.warn('Capacitor App plugin not loaded (likely testing in browser).');
    }
    // ==========================================
	
	// --- NEW: LOAD VAULT ON BOOT ---
    setVaultAccounts(JSON.parse(localStorage.getItem('cfac_vault') || '[]'));
    
    const storedStudent = localStorage.getItem('cfac_student');
    
    if (!storedStudent && pathname !== '/portal/login') { 
      router.push('/portal/login'); 
      return;
    }
    
    if (storedStudent) {
      const parsed = JSON.parse(storedStudent);
      
      // 👉 FIX: The Passive Gatekeeper Intercept
      if (parsed.enrollment_type === 'Solo' || parsed.enrollment_type === 'School_Olympiad_Only') {
          // Stop ERP execution and beam them to the Olympiad server immediately
          const tokenPayload = { 
              id: parsed.id, 
              name: parsed.name || parsed.full_name || parsed.first_name || 'Student', 
              email: parsed.email, 
              role: 'Student',
              enrollment_type: parsed.enrollment_type
          };
          const jsonString = JSON.stringify(tokenPayload);
          const base64String = btoa(encodeURIComponent(jsonString));
          const token = encodeURIComponent(base64String); 
          
          const hostname = window.location.hostname;
          const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('172.');
          const baseUrl = isLocal ? `http://${hostname}:3000` : 'https://cfac.in';
          
          window.location.replace(`${baseUrl}/art-olympiad-2026/student/dashboard?source=direct&handover=${token}`);
          return; 
      }

      // If they are regular School_Associated students, proceed as normal
      fetchFullProfile(parsed.registration_no);
      fetchNotifications(parsed.registration_no);
      fetchLiveFeatures(parsed.school_code);
    }

    const transitionTimer = setTimeout(() => setEnableTransitions(true), 150);
	const syncPushes = () => setPushHistory(JSON.parse(localStorage.getItem('cfac_pushes') || '[]'));
    syncPushes();
    window.addEventListener('cfac_push_received', syncPushes);
    return () => window.removeEventListener('cfac_push_received', syncPushes);
  }, []);

  useEffect(() => {
      setPageAnimation('app-page-reset');
      const timer = setTimeout(() => { setPageAnimation('app-page-enter'); }, 10);
      return () => clearTimeout(timer);
  }, [pathname]);

  const fetchLiveFeatures = async (schoolCode) => {
      try {
          const res = await fetch(`http://localhost:5000/api/schools/code/${schoolCode}`);
          if (res.ok) {
              const liveSchool = await res.json();
              let liveConfig = {};
              try { 
                  liveConfig = typeof liveSchool.features_config === 'string' ? JSON.parse(liveSchool.features_config) : (liveSchool.features_config || {}); 
              } catch(e) {}
              setSchoolFeatures(liveConfig);
          }
      } catch (e) { console.error("Could not sync live features."); }
  };

  const fetchFullProfile = async (regNo) => {
    try {
        const res = await fetch('http://localhost:5000/api/students');
        const allStudents = await res.json();
        const me = allStudents.find(s => s.registration_no === regNo);
        if (me) {
            setStudentData(me);
            // SYNC PROMOTED CLASS/DATA TO LOCALSTORAGE AUTOMATICALLY
            try {
                localStorage.setItem('cfac_student', JSON.stringify(me));
            } catch(e) {}
            
            // THE FIX: Smart Name Detection to fix the "S" avatar issue!
            const fullName = me.name || me.full_name || me.first_name || 'Student';
            setFirstName(fullName.split(' ')[0]);

            // --- Sync the profile picture to the offline Vault ---
            let vault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
            const vaultIndex = vault.findIndex(acc => acc.registration_no === me.registration_no);
            
            if (vaultIndex !== -1 && vault[vaultIndex].photo_url !== me.photo_url) {
                vault[vaultIndex].photo_url = me.photo_url;
                localStorage.setItem('cfac_vault', JSON.stringify(vault));
                setVaultAccounts(vault); 
            }
            // --------------------------------------------------------
        }
    } catch (e) {}
  };

  const fetchNotifications = async (regNo) => {
      try {
          const res = await fetch(`http://localhost:5000/api/invoices/${regNo}`);
          const invoices = await res.json();
          
          const now = new Date();
          const endOfCurrentMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

          const pending = invoices.filter(inv => {
              if (inv.status !== 'Pending') return false;
              if (!inv.due_date) return true; 
              const dueDate = new Date(inv.due_date);
              return dueDate <= endOfCurrentMonth;
          });

          let notifs = [];
          if (pending.length > 0) {
              notifs.push({
                  id: 'fee_1',
                  type: 'alert',
                  title: t('action_required_pending_fees'),
                  message: `${t('you_have_prefix')} ${pending.length} ${t('pending_fee_invoices_suffix')}`,
                  icon: <FiAlertCircle />,
                  link: '/portal/fees',
                  color: 'bg-rose-100 text-rose-600'
              });
          }
          
          notifs.push({
              id: 'welcome_1',
              type: 'info',
              title: t('welcome_student_portal'),
              message: t('digital_dashboard_active'),
              icon: <FiGlobe />,
              link: '/portal/dashboard',
              color: 'bg-blue-100 text-blue-600'
          });

          setNotifications(notifs);
      } catch(e) {}
  };

  // ==========================================
  // MULTI-ACCOUNT ACTIONS
  // ==========================================
  const switchAccount = (account) => {
      try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}
      // Overwrite active student and instantly reload to fetch new data
      localStorage.setItem('cfac_student', JSON.stringify(account));
      setIsProfileMenuOpen(false);
      window.location.reload(); 
  };

  const handleRemoveAccount = () => {
      try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){}
      
      let vault = JSON.parse(localStorage.getItem('cfac_vault') || '[]');
      // Filter out the current active student
      vault = vault.filter(acc => acc.registration_no !== studentData?.registration_no);
      
      if (vault.length > 0) {
          // If other accounts exist, save new vault and switch to the next one automatically
          localStorage.setItem('cfac_vault', JSON.stringify(vault));
          localStorage.setItem('cfac_student', JSON.stringify(vault[0]));
          window.location.reload();
      } else {
          // If this was the last account, perform a full wipe
          handleLogoutAll();
      }
  };

  const handleLogoutAll = async () => {
      try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
      
      // Completely wipe all session data & vaults
      localStorage.removeItem('cfac_student');
      localStorage.removeItem('cfac_vault');
      localStorage.removeItem('cfac_bio_enabled');
      
      // Destroy the hardware Keystore credentials
      try { await NativeBiometric.deleteCredentials({ server: "cfac.in" }); } catch(e) {}
      
      window.location.href = '/portal/login';
  };

  const handleNavigation = (path) => {
      try { Haptics.impact({ style: ImpactStyle.Light }); } catch(e){}

      // =========================================================
      // INTERCEPT OLYMPIAD CLICK FOR MAGIC HANDOVER
      // =========================================================
      if (path === '/portal/olympiad') {
          
          // FAST-FETCH: Grab the data directly from storage
          let activeStudent = studentData;
          if (!activeStudent) {
              const stored = localStorage.getItem('cfac_student');
              if (stored) {
                  try { activeStudent = JSON.parse(stored); } catch(e){}
              }
          }

          if (!activeStudent) {
              alert("Student session data missing. Please log out and log back in.");
              return;
          }

          try {
              const tokenPayload = { 
                  id: activeStudent.id, 
                  name: activeStudent.name || activeStudent.full_name || activeStudent.first_name || 'Student', 
                  email: activeStudent.email, 
                  role: 'Student' 
              };
              const jsonString = JSON.stringify(tokenPayload);
              const base64String = btoa(encodeURIComponent(jsonString));
              const token = encodeURIComponent(base64String); 
              
              // 1. Safely grab the exact URL path to return to later
              const currentExactPath = encodeURIComponent(window.location.pathname || '/portal/dashboard');
              
              // 2. Smart Mobile & PC IP Detection
              const hostname = window.location.hostname;
              const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('172.');
              
              // 3. THE EXACT PORT MAPPING: Olympiad is on 3000
              const baseUrl = isLocal ? `http://${hostname}:3000` : 'https://cfac.in';
              
              // 4. Execute the Teleport
              window.location.href = `${baseUrl}/art-olympiad-2026/student/dashboard?source=erp&handover=${token}&returnTo=${currentExactPath}`;
          } catch (err) {
              console.error("Routing error:", err);
              alert("There was an error routing to the Olympiad server. Please try again.");
          }
          
          // CRITICAL: This stops the app from rendering a blank page!
          return; 
      }
      // =========================================================

      setIsMobileMenuOpen(false);
      setIsNotifMenuOpen(false);
      setIsProfileMenuOpen(false);
      router.push(path);
  };

  const handlePasswordChange = async (e) => {
      e.preventDefault();
      setPassStatus({ loading: true, error: '', success: '' });

      if (passForm.newPassword !== passForm.confirmPassword) {
          try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){} // Vibrate heavy on error
          setPassStatus({ loading: false, error: t('passwords_do_not_match'), success: '' });
          return;
      }
      let dbDob = '';
      if (studentData.dob) {
          try { dbDob = new Date(studentData.dob).toISOString().split('T')[0]; } catch(err){}
      }
      if (dbDob !== passForm.dob) {
          try { Haptics.impact({ style: ImpactStyle.Heavy }); } catch(e){}
          setPassStatus({ loading: false, error: t('incorrect_dob_error'), success: '' });
          return;
      }

      const submitData = new FormData();
      Object.keys(studentData).forEach(key => submitData.append(key, studentData[key] || ''));
      submitData.set('password', passForm.newPassword);

      try {
          const res = await fetch(`http://localhost:5000/api/students/${studentData.id}`, { method: 'PUT', body: submitData });
          if (res.ok) {
              try { Haptics.impact({ style: ImpactStyle.Medium }); } catch(e){} // Success vibe
              setPassStatus({ loading: false, error: '', success: t('password_updated_success') });
              setTimeout(() => {
                  setShowPasswordModal(false);
                  setPassForm({ dob: '', newPassword: '', confirmPassword: '' });
                  setPassStatus({ loading: false, error: '', success: '' });
              }, 2000);
          } else {
              setPassStatus({ loading: false, error: t('server_failed_password_update'), success: '' });
          }
      } catch (err) {
          setPassStatus({ loading: false, error: t('network_error'), success: '' });
      }
  };

  if (pathname === '/portal/login') return <>{children}</>;
  if (!mounted) return null;

  const menuItems = [
    { id: 'tour-menu-dashboard', name: t('menu_dashboard'), icon: <FiHome />, path: '/portal/dashboard', show: true, hideOnMobile: true, iconBg: 'bg-blue-100', iconColor: 'text-blue-600', activeText: 'text-blue-700' },
    { id: 'tour-menu-profile', name: t('menu_my_profile'), icon: <FiUser />, path: '/portal/profile', show: true, iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600', activeText: 'text-indigo-700' },
    { id: 'tour-menu-lesson', name: t('menu_lesson_plan'), icon: <FiBook />, path: '/portal/lesson', show: schoolFeatures?.syllabus?.enabled !== false, iconBg: 'bg-amber-100', iconColor: 'text-amber-600', activeText: 'text-amber-700' },
    { id: 'tour-menu-syllabus', name: t('menu_syllabus'), icon: <FiBookOpen />, path: '/portal/syllabus', show: schoolFeatures?.academic_syllabus?.enabled === true, iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600', activeText: 'text-emerald-700' },
    { id: 'tour-menu-fees', name: t('menu_fees_details'), icon: <FiBriefcase />, path: '/portal/fees', show: schoolFeatures?.student_portal_fees?.enabled !== false, iconBg: 'bg-teal-100', iconColor: 'text-teal-600', activeText: 'text-teal-700' },
    { id: 'tour-menu-downloads', name: t('menu_downloads'), icon: <FiDownloadCloud />, path: '/portal/downloads', show: schoolFeatures?.download_hub?.enabled !== false, iconBg: 'bg-cyan-100', iconColor: 'text-cyan-600', activeText: 'text-cyan-700' },
    { id: 'tour-menu-notices', name: t('menu_notices'), icon: <FiBell />, path: '/portal/notices', show: schoolFeatures?.notice_board?.enabled !== false, iconBg: 'bg-rose-100', iconColor: 'text-rose-600', activeText: 'text-rose-700' },
    { id: 'tour-menu-results', name: t('menu_results'), icon: <FiAward />, path: '/portal/exams', show: schoolFeatures?.results?.enabled !== false, iconBg: 'bg-violet-100', iconColor: 'text-violet-600', activeText: 'text-violet-700' },
    { id: 'tour-menu-events', name: t('menu_events'), icon: <FiCalendar />, path: '/portal/events', show: schoolFeatures?.news_events?.enabled !== false, iconBg: 'bg-pink-100', iconColor: 'text-pink-600', activeText: 'text-pink-700' },
    { id: 'tour-menu-gallery', name: t('menu_hall_of_fame'), icon: <FiImage />, path: '/portal/gallery', show: schoolFeatures?.hall_of_fame?.enabled !== false, iconBg: 'bg-fuchsia-100', iconColor: 'text-fuchsia-600', activeText: 'text-fuchsia-700' },
    { id: 'tour-menu-olympiad', name: t('menu_national_art_olympiad'), icon: <FiStar />, path: '/portal/olympiad', show: schoolFeatures?.national_art_olympiad?.student_portal === true, iconBg: 'bg-orange-100', iconColor: 'text-orange-600', activeText: 'text-orange-700' },
  ].filter(item => item.show);

  const photoUrl = studentData?.photo_url ? `http://localhost:5000/api${studentData.photo_url}` : null;
  const hasAlerts = notifications.some(n => n.type === 'alert');
  const combinedNotifications = [...notifications, ...pushHistory];

  return (
    <div className="min-h-screen bg-[#f4f7fb] flex flex-col md:flex-row text-slate-800 selection:bg-blue-200">
      
      {/* CONNECTED APP TOUR COMPONENT */}
      <AppTour setIsMobileMenuOpen={setIsMobileMenuOpen} />
      
      <style dangerouslySetInnerHTML={{__html: `
        * { font-family: 'Outfit', sans-serif !important; }
        
        body { 
            background-color: #f4f7fb; 
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            text-rendering: optimizeLegibility;
            letter-spacing: -0.01em;

            /* --- NEW: DISABLE COPY & PASTE --- */
            -webkit-user-select: none;
            user-select: none;
            -webkit-touch-callout: none;
        }
        
        .safe-top { padding-top: max(env(safe-area-inset-top), 1rem); }
        .safe-bottom { padding-bottom: max(env(safe-area-inset-bottom), 0px); }

        .max-w-5xl .bg-white {
            border-radius: 1.5rem !important; 
            box-shadow: 0 4px 25px -2px rgba(0, 0, 0, 0.05), 0 0 10px rgba(0, 0, 0, 0.02) !important;
            border: 1px solid rgba(226, 232, 240, 0.8) !important;
        }

        /* --- NEW: EXPLICITLY ALLOW INPUT FIELDS TO BE SELECTABLE --- */
        input, select, textarea {
            -webkit-user-select: auto !important;
            user-select: auto !important;
            background-color: #f8fafc !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 1rem !important;
            transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1) !important;
        }
        input:focus, select:focus, textarea:focus {
            background-color: #ffffff !important;
            border-color: #3b82f6 !important;
            box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.15) !important;
        }

        @keyframes swingBell {
          0%, 100% { transform: rotate(0deg); }
          20% { transform: rotate(15deg); }
          40% { transform: rotate(-10deg); }
          60% { transform: rotate(5deg); }
          80% { transform: rotate(-5deg); }
        }
        .bell-alert { animation: swingBell 1.2s ease-in-out infinite; transform-origin: top center; display: inline-block; }

        .app-page-reset { opacity: 0 !important; }
        .app-page-enter { animation: appFadeIn 0.4s ease-out forwards; }
        @keyframes appFadeIn { 0% { opacity: 0; } 100% { opacity: 1; } }
        
        .custom-scrollbar::-webkit-scrollbar { width: 5px; display: none; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        @media (min-width: 768px) { .custom-scrollbar::-webkit-scrollbar { display: block; } }
      `}} />

      {(isProfileMenuOpen || isNotifMenuOpen || isLangMenuOpen) && (
          <div className="fixed inset-0 z-[100002] bg-slate-900/10 backdrop-blur-sm transition-opacity duration-300" onClick={() => { setIsProfileMenuOpen(false); setIsNotifMenuOpen(false); setIsLangMenuOpen(false); }}></div>
      )}

      {/* --- EDTECH PREMIUM MOBILE TOP BAR --- */}
      <div className="md:hidden bg-white/95 backdrop-blur-3xl shadow-sm border-b border-slate-200/60 flex items-center justify-between px-4 pb-3 safe-top sticky top-0 z-[50]">
        <div className="flex items-center gap-3">
          <button onClick={() => { try{ Haptics.impact({ style: ImpactStyle.Light }); }catch(e){} setIsMobileMenuOpen(!isMobileMenuOpen); }} className="w-10 h-10 flex items-center justify-center text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-2xl shadow-sm active:scale-90 transition-all duration-300">
            <FiMenu className="text-xl" />
          </button>
          
          <div className="flex items-center">
             <img 
                 src="/logo 2.png" 
                 alt="My CFAC" 
                 className="h-10 object-contain drop-shadow-sm" 
                 onError={(e) => { e.target.onerror = null; e.target.src = "/logo 2.png"; }} 
             />
          </div>
        </div>

        <div className="flex items-center gap-2 relative">
          <button id="tour-mobile-lang" onClick={() => { setIsLangMenuOpen(!isLangMenuOpen); setIsNotifMenuOpen(false); setIsProfileMenuOpen(false); }} className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 shadow-sm flex items-center justify-center active:scale-90 transition-all duration-300">
              <FiGlobe className="text-[1.1rem] animate-[spin_8s_linear_infinite]" />
          </button>
          <button onClick={() => { setIsNotifMenuOpen(!isNotifMenuOpen); setIsProfileMenuOpen(false); }} className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 shadow-sm flex items-center justify-center active:scale-90 transition-all duration-300 relative">
              <div className={`${hasAlerts ? 'bell-alert' : ''}`}><FiBell className="text-[1.1rem]" /></div>
              {combinedNotifications.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm">{combinedNotifications.length}</span>}
          </button>
          <button id="tour-mobile-profile" onClick={() => { setIsProfileMenuOpen(!isProfileMenuOpen); setIsNotifMenuOpen(false); }} className="w-10 h-10 rounded-2xl border-2 border-white shadow-md overflow-hidden bg-indigo-50 flex items-center justify-center active:scale-90 transition-all duration-300 ml-1">
              {photoUrl ? <img src={photoUrl} className="w-full h-full object-cover" /> : <span className="font-bold text-indigo-700 text-sm">{firstName.charAt(0)}</span>}
          </button>
        </div>
      </div>

      {isMobileMenuOpen && <div className="fixed inset-0 bg-slate-900/40 z-[60] md:hidden backdrop-blur-sm transition-opacity duration-300" onClick={() => setIsMobileMenuOpen(false)}></div>}

      {/* SIDEBAR NAVIGATION */}
      <div className={`fixed top-0 bottom-0 left-0 h-[100dvh] transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0 z-[70] w-[280px] bg-white/95 backdrop-blur-3xl shadow-2xl md:shadow-none border-r border-slate-100 flex flex-col rounded-r-[2rem] md:rounded-none ${enableTransitions ? 'transition-transform duration-500 cubic-bezier(0.16, 1, 0.3, 1)' : ''}`}>
        
        <div className="py-4 px-5 border-b border-slate-50 flex items-center justify-between md:justify-center safe-top shrink-0">
            <div className="flex items-center gap-3">
                <img src="/logo.png" alt="CFAC Logo" className="h-10 object-contain drop-shadow-sm" onError={(e) => { e.target.onerror = null; e.target.src = "/logo 2.png"; }} />
                <div>
                    <h2 className="text-[22px] font-black bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent tracking-tighter leading-none uppercase drop-shadow-sm mt-1">MY CFAC</h2>
                    <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mt-0.5">{t('student_portal')}</p>
                </div>
            </div>
            <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-slate-400 hover:text-slate-800 p-2 bg-slate-100 rounded-full active:scale-90 transition-transform">
                <FiX className="w-5 h-5" />
            </button>
        </div>

        {/* Scrollable Menu area */}
        <div className="flex-1 overflow-y-auto pt-2 pb-6 px-4 flex flex-col custom-scrollbar">
          <div className="space-y-0.5">
              {menuItems.map((item) => {
                const isActive = pathname === item.path;
                
                const baseClasses = "flex items-center gap-3.5 px-3 py-2.5 rounded-[14px] text-[14.5px] transition-all duration-300 group active:scale-[0.98]";
                // RESTORED BLUISH PREMIUM ACTIVE TONE:
                const activeClasses = `bg-blue-50/80 shadow-sm font-bold border border-blue-100/50 ${item.activeText}`;
                const inactiveClasses = "text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900";
                
                const iconWrapper = `w-[34px] h-[34px] rounded-[10px] flex items-center justify-center transition-all duration-300 shrink-0 ${isActive ? `${item.iconBg} ${item.iconColor} shadow-sm scale-105` : `${item.iconBg} ${item.iconColor} bg-opacity-30 group-hover:bg-opacity-100 group-hover:scale-105`}`;

                if (item.hideOnMobile) {
                    return (
                        <button key={item.path} id={item.id} onClick={() => handleNavigation(item.path)} className="hidden md:block w-full text-left">
                            <div className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}>
                                <div className={iconWrapper}><span className="text-[17px]">{item.icon}</span></div>
                                {item.name}
                            </div>
                        </button>
                    );
                }

                return (
                  <button key={item.path} id={item.id} onClick={() => handleNavigation(item.path)} className="block w-full text-left">
                    <div className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}>
                        <div className={iconWrapper}><span className="text-[17px]">{item.icon}</span></div>
                        {item.name}
                    </div>
                  </button>
                );
              })}
          </div>

          {/* COMPACT & PREMIUM SUPPORT BOX */}
          <div className="mt-auto pt-4 pb-2">
              <div id="tour-menu-support" className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[20px] p-4 text-white shadow-xl relative overflow-hidden group border border-slate-700/50">
                  <div className="absolute right-0 top-0 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl pointer-events-none"></div>
                  
                  <div className="relative z-10 flex flex-col gap-3">
                      <div className="flex justify-between items-center">
                          <div>
                              <p className="text-[9px] font-bold uppercase tracking-widest text-blue-300 mb-0.5 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> {t('cfac_support_label')}</p>
                              {/* TEXT CHANGED HERE */}
                              <h4 className="font-semibold text-[13px] leading-tight">Connect Us for Assistance</h4>
                          </div>
                          <a href="mailto:support@cfac.in" className="bg-white/10 text-white p-2.5 rounded-[12px] backdrop-blur-md border border-white/10 hover:bg-white/20 active:scale-90 transition-all duration-300 shadow-sm">
                              <FiMail className="text-lg"/>
                          </a>
                      </div>
                      
                      <div className="flex justify-between items-center pt-3 border-t border-white/10">
                          <span className="text-[10px] font-medium text-slate-400 tracking-wider">@cfacindia</span>
                          <div className="flex gap-2">
                              <a href="https://facebook.com/cfacindia" target="_blank" rel="noopener noreferrer" className="bg-white/10 hover:bg-white/20 text-slate-300 p-1.5 rounded-lg active:scale-90 transition-all duration-300"><FiFacebook className="w-3.5 h-3.5" /></a>
                              <a href="https://instagram.com/cfacindia" target="_blank" rel="noopener noreferrer" className="bg-white/10 hover:bg-white/20 text-slate-300 p-1.5 rounded-lg active:scale-90 transition-all duration-300"><FiInstagram className="w-3.5 h-3.5" /></a>
                          </div>
                      </div>
                  </div>
              </div>
          </div>

        </div>
      </div>

      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        
        {/* DESKTOP TOP BAR */}
        <div className="hidden md:flex bg-white/80 backdrop-blur-2xl border-b border-slate-200/60 p-4 items-center justify-between sticky top-0 z-[50]">
          <h1 className="text-xl font-bold text-slate-800 tracking-tight pl-4">{pathname.split('/').pop().replace('-', ' ').toUpperCase()}</h1>
          
          <div className="flex items-center gap-3 pr-4">
            <button onClick={() => { setIsLangMenuOpen(!isLangMenuOpen); setIsNotifMenuOpen(false); setIsProfileMenuOpen(false); }} className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 shadow-sm flex items-center justify-center active:scale-90 transition-all duration-300 hover:bg-teal-100">
                <FiGlobe className="text-[1.1rem] animate-[spin_8s_linear_infinite]" />
            </button>
            <button onClick={() => { setIsNotifMenuOpen(!isNotifMenuOpen); setIsProfileMenuOpen(false); }} className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 shadow-sm flex items-center justify-center active:scale-90 transition-all duration-300 hover:bg-rose-100 relative">
                <div className={`transition-transform ${hasAlerts ? 'bell-alert' : ''}`}><FiBell className="text-[1.1rem]" /></div>
                {combinedNotifications.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-sm">{combinedNotifications.length}</span>}
            </button>
            <button onClick={() => { setIsProfileMenuOpen(!isProfileMenuOpen); setIsNotifMenuOpen(false); }} className="flex items-center gap-3 bg-white py-1.5 pl-4 pr-1.5 rounded-full border border-slate-200 shadow-sm hover:shadow-md active:scale-95 transition-all duration-300 ml-2 group">
                <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">{firstName}</span>
                <div className="w-9 h-9 rounded-full border-2 border-white shadow-sm overflow-hidden bg-indigo-50 flex items-center justify-center">
                    {photoUrl ? <img src={photoUrl} className="w-full h-full object-cover" /> : <span className="font-bold text-indigo-700 text-sm">{firstName.charAt(0)}</span>}
                </div>
                <FiChevronDown className="text-slate-400 mr-2 text-sm transition-transform group-hover:translate-y-0.5" />
            </button>
          </div>
        </div>

        {/* VIBRANT NOTIFICATION MENU */}
        {isNotifMenuOpen && (
            <div className="absolute top-20 right-4 md:right-8 w-[calc(100vw-2rem)] md:w-80 bg-white rounded-[1.5rem] shadow-2xl shadow-rose-900/10 border border-slate-100 overflow-hidden z-[100005] animate-fade-in transform origin-top-right">
                <div className="bg-gradient-to-r from-rose-500 to-pink-500 p-4 border-b border-rose-600/20 flex justify-between items-center text-white">
                    <h3 className="font-bold text-sm drop-shadow-sm">{t('notifications_title')}</h3>
                    <div className="flex gap-2 items-center">
                        {pushHistory.length > 0 && (
                            <button onClick={() => { localStorage.removeItem('cfac_pushes'); setPushHistory([]); }} className="text-[9px] text-rose-100 hover:text-white font-semibold uppercase tracking-widest transition-colors mr-1">{t('clear_button')}</button>
                        )}
                        <span className="bg-white/20 backdrop-blur-sm text-white text-[10px] px-2.5 py-1 rounded-md font-bold uppercase tracking-widest shadow-inner">{combinedNotifications.length} {t('new_badge')}</span>
                    </div>
                </div>
                <div className="max-h-[60vh] md:max-h-80 overflow-y-auto custom-scrollbar bg-white">
                    {combinedNotifications.length === 0 ? (
                        <p className="text-center text-sm text-slate-400 p-8 font-medium">{t('all_caught_up')}</p>
                    ) : (
                        combinedNotifications.map(n => (
                            <button key={n.id} onClick={() => handleNavigation(n.link)} className="block w-full text-left">
                                <div className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors flex gap-4 cursor-pointer ${n.type === 'alert' ? 'bg-rose-50/50' : ''}`}>
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm ${n.color} shrink-0`}>{n.icon}</div>
                                    <div>
                                        <p className="text-sm font-semibold text-slate-800 mb-0.5 leading-tight">{n.title}</p>
                                        <p className="text-xs text-slate-500 leading-relaxed mt-1">{n.message}</p>
                                    </div>
                                </div>
                            </button>
                        ))
                    )}
                </div>
            </div>
        )}

        {/* VIBRANT PROFILE MENU (MULTI-ACCOUNT ENABLED) */}
        {isProfileMenuOpen && (
            <div className="absolute top-20 right-4 md:right-8 w-[calc(100vw-2rem)] md:w-72 bg-white rounded-[1.5rem] shadow-2xl shadow-indigo-900/10 border border-slate-100 overflow-hidden z-[100005] animate-fade-in transform origin-top-right">
                
                {/* Profile Header (Active Account) */}
                <div className="p-5 bg-gradient-to-br from-blue-600 to-indigo-600 text-white relative overflow-hidden">
                    <div className="absolute -right-4 -top-4 w-24 h-24 bg-white opacity-10 rounded-full blur-xl"></div>
                    <p className="text-[10px] text-blue-100 font-bold uppercase tracking-widest mb-1 relative z-10">Active Account</p>
                    <p className="text-base font-bold text-white truncate tracking-tight drop-shadow-sm relative z-10">{studentData?.name || firstName}</p>
                    <p className="text-xs font-mono text-indigo-100 mt-1 relative z-10">{studentData?.registration_no}</p>
                </div>

                {/* MULTI-ACCOUNT SWITCHER */}
                <div className="bg-slate-50 border-b border-slate-100 p-2 space-y-1">
                    {vaultAccounts.filter(acc => acc.registration_no !== studentData?.registration_no).map((acc, idx) => (
                        <button key={idx} onClick={() => switchAccount(acc)} className="w-full flex items-center justify-between p-2 hover:bg-white rounded-xl transition-all active:scale-95 group border border-transparent hover:border-slate-200 hover:shadow-sm">
                            <div className="flex items-center gap-3">
    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 font-bold text-sm flex items-center justify-center shrink-0 overflow-hidden border border-white shadow-sm">
        {acc.photo_url ? (
            <img 
                src={`http://localhost:5000/api${acc.photo_url}`} 
                alt={acc.name} 
                className="w-full h-full object-cover" 
                onError={(e) => { e.target.style.display='none'; e.target.nextSibling.style.display='flex'; }}
            />
        ) : null}
        <span style={{ display: acc.photo_url ? 'none' : 'flex' }} className="w-full h-full items-center justify-center">
            {acc.name.charAt(0)}
        </span>
    </div>
    <div className="text-left overflow-hidden">
        <p className="text-xs font-bold text-slate-700 truncate">{acc.name}</p>
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{acc.registration_no}</p>
    </div>
</div>
                            <span className="text-slate-300 group-hover:text-indigo-500 font-bold text-lg leading-none">⇋</span>
                        </button>
                    ))}
                    
                    {vaultAccounts.length < 3 && (
                        <button onClick={() => { 
                            localStorage.removeItem('cfac_student'); 
                            sessionStorage.setItem('cfac_add_account', 'true'); 
                            window.location.href = '/portal/login'; 
                        }} className="w-full flex items-center gap-3 p-2 hover:bg-white rounded-xl transition-all active:scale-95 group text-left">
                            <div className="w-8 h-8 rounded-lg border-2 border-dashed border-slate-300 text-slate-400 flex items-center justify-center shrink-0 group-hover:border-indigo-400 group-hover:text-indigo-500 transition-colors">
                                <span className="text-lg leading-none mb-0.5">+</span>
                            </div>
                            <div className="text-left">
                                <p className="text-xs font-bold text-slate-500 group-hover:text-indigo-600 transition-colors">Add Account</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Max 3 accounts</p>
                            </div>
                        </button>
                    )}
                </div>

                {/* Menu Options */}
                <div className="p-2 space-y-1 bg-white">
                    <button onClick={() => handleNavigation('/portal/profile')} className="w-full text-left">
                        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-indigo-600 cursor-pointer transition-colors">
                            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-500 flex items-center justify-center"><FiUser className="text-sm" /></div>
                            {t('my_profile_menu')}
                        </div>
                    </button>
                    
                    <div onClick={() => { setShowPasswordModal(true); setIsProfileMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-purple-600 cursor-pointer transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-500 flex items-center justify-center"><FiLock className="text-sm" /></div>
                        {t('change_password_menu')}
                    </div>

                    <div onClick={() => { window.dispatchEvent(new Event('restart_cfac_tour')); setIsProfileMenuOpen(false); }} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-emerald-600 cursor-pointer transition-colors">
                        <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-500 flex items-center justify-center"><FiPlayCircle className="text-sm" /></div>
                        {t('replay_tour_menu', 'Replay App Tour')}
                    </div>
                </div>

                {/* SMART LOGOUT BUTTONS */}
                <div className="p-2 border-t border-slate-50 space-y-1 bg-slate-50/50">
                    <button onClick={handleRemoveAccount} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors active:scale-95">
                        <span className="flex items-center gap-2"><FiLogOut className="text-sm" /> Remove this account</span>
                    </button>
                    
                    {vaultAccounts.length > 1 && (
                        <button onClick={handleLogoutAll} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-500 hover:text-white transition-all duration-300 active:scale-95 mt-1">
                            <span className="flex items-center gap-2"><FiAlertCircle className="text-sm" /> Log out of all accounts</span>
                        </button>
                    )}
                </div>
            </div>
        )}

        {/* PAGE CONTENT */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-[100px] md:pb-8 relative z-10 custom-scrollbar">
            <div className={`max-w-5xl mx-auto ${pageAnimation}`}>
                {children}
            </div>
        </div>

        {/* RESTORED: SOLID NATIVE DOCK WITH COLORFUL ICONS */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-[60] bg-white/95 backdrop-blur-xl border-t border-slate-200/60 safe-bottom shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
            <div className="flex justify-around items-center h-[70px] px-2">
                {[
                    { id: 'tour-dock-home', name: t('dock_home'), icon: <FiHome />, path: '/portal/dashboard', color: 'text-blue-600' },
                    { id: 'tour-dock-lesson', name: t('dock_lesson_plan'), icon: <FiBook />, path: '/portal/lesson', show: schoolFeatures?.syllabus?.enabled !== false, color: 'text-amber-600' },
                    { id: 'tour-dock-fees', name: t('dock_fees'), icon: <FiBriefcase />, path: '/portal/fees', show: schoolFeatures?.student_portal_fees?.enabled !== false, color: 'text-teal-600' },
                    { id: 'tour-dock-menu', name: t('dock_menu_label'), icon: <FiMenu />, isMenu: true }
                ].filter(item => item.show !== false).map((item, idx) => {
                    const isActive = pathname === item.path;
                    
                    if (item.isMenu) {
                        return (
                            <button key="menu" id={item.id} onClick={() => { try{ Haptics.impact({ style: ImpactStyle.Light }); }catch(e){} setIsMobileMenuOpen(true); }} className="flex flex-col items-center justify-center w-16 h-14 relative group text-slate-400 active:scale-90 transition-transform duration-300">
                                <span className="text-2xl mb-1 active:scale-90 transition-transform">{item.icon}</span>
                                <span className="text-[10px] font-semibold tracking-wide">{t('dock_menu_label')}</span>
                            </button>
                        );
                    }

                    return (
                        <button key={item.path} id={item.id} onClick={() => handleNavigation(item.path)} className="flex flex-col items-center justify-center w-16 h-14 relative group transition-colors">
                            <span className={`text-2xl z-10 transition-transform duration-300 ${isActive ? `-translate-y-1.5 ${item.color} scale-110 drop-shadow-sm` : 'text-slate-400 active:scale-90'}`}>{item.icon}</span>
                            <span className={`text-[10px] font-bold tracking-wide absolute bottom-0.5 transition-all duration-300 ${isActive ? `${item.color} opacity-100 transform translate-y-0` : 'text-slate-400 opacity-0 transform translate-y-2'}`}>{item.name}</span>
                        </button>
                    );
                })}
            </div>
        </div>

        {/* ========================================== */}
        {/* VIBRANT LANGUAGE MENU DROPDOWN */}
        {/* ========================================== */}
        {isLangMenuOpen && (
            <div className="absolute top-[70px] md:top-[80px] right-4 md:right-20 w-[240px] md:w-[260px] bg-white rounded-[1.5rem] shadow-2xl shadow-teal-900/10 border border-slate-100 overflow-hidden z-[100005] animate-fade-in transform origin-top-right">
                <div className="px-4 py-3 bg-gradient-to-r from-teal-500 to-emerald-500 text-white sticky top-0 z-10">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-center drop-shadow-sm">{t('select_language')}</p>
                </div>
                <div className="max-h-[55vh] overflow-y-auto custom-scrollbar p-2 bg-white">
                    {languages.map(lang => (
                        <button 
                            key={lang.code}
                            onClick={() => !lang.comingSoon && handleLanguageSelect(lang.code)}
                            disabled={lang.comingSoon}
                            className={`flex items-center justify-between px-3 py-2.5 rounded-xl transition-all font-medium text-sm w-full text-left
                                ${lang.comingSoon ? 'opacity-40 cursor-not-allowed grayscale' : 
                                  currentLang === lang.code ? 'bg-teal-50 text-teal-700 font-bold border border-teal-100' : 'hover:bg-slate-50 text-slate-600 hover:text-slate-900'}
                            `}
                        >
                            <div className="flex items-center gap-3">
                                <span className="text-lg drop-shadow-sm">{lang.flag}</span>
                                <span className="flex flex-col">
                                    <span className="leading-tight">{lang.native}</span>
                                    {lang.native !== lang.label && <span className="text-[9px] text-slate-400 font-medium leading-none mt-0.5">{lang.label}</span>}
                                </span>
                            </div>
                            {lang.comingSoon && (
                                <span className="text-[8px] font-bold uppercase tracking-widest bg-slate-100 text-slate-400 px-2 py-1 rounded-md">
                                    {t('coming_soon_badge')}
                                </span>
                            )}
                        </button>
                    ))}
                </div>
            </div>
        )}

        {/* ========================================== */}
        {/* LANGUAGE DISCLAIMER MODAL */}
        {/* ========================================== */}
        {showDisclaimer && (
            <div className="fixed inset-0 z-[100005] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden relative animate-slide-up-fade p-6 md:p-8">
                    <div className="flex items-start gap-4 mb-5">
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl shrink-0 shadow-inner">
                            <FiInfo />
                        </div>
                        <div className="pt-1">
                            <h3 className="font-bold text-slate-800 text-lg leading-tight">{t('auto_generated_translation_title')}</h3>
                            <p className="text-xs font-semibold text-blue-500 uppercase tracking-widest mt-1">{t('important_notice_subtitle')}</p>
                        </div>
                    </div>
                    <p className="text-slate-600 font-medium text-sm leading-relaxed mb-6">
                        {t('translation_disclaimer_p1')} <strong className="text-slate-900">{languages.find(l => l.code === pendingLang)?.native}</strong> {t('translation_disclaimer_p2')} 
                        <br/><br/>
                        {t('translation_disclaimer_p3')} <strong className="text-blue-600">{t('english_language')}</strong> {t('translation_disclaimer_p4')}
                    </p>
                    <div className="flex gap-3">
                        <button onClick={() => setShowDisclaimer(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold py-3.5 rounded-[14px] active:scale-95 transition-all duration-300 text-sm">{t('cancel_button')}</button>
                        <button onClick={confirmLanguageSwitch} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 rounded-[14px] shadow-md shadow-blue-500/30 active:scale-95 transition-all duration-300 text-sm">{t('i_understand_button')}</button>
                    </div>
                </div>
            </div>
        )}
        
        {/* VIBRANT CHANGE PASSWORD MODAL */}
        {showPasswordModal && (
            <div className="fixed inset-0 z-[100005] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-md overflow-hidden relative">
                    <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-8 text-center relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/10 rounded-full blur-xl"></div>
                        <div className="w-16 h-16 bg-white/20 backdrop-blur-md border border-white/20 shadow-inner rounded-2xl flex items-center justify-center mx-auto mb-4 text-white text-3xl relative z-10">
                            <FiLock />
                        </div>
                        <h3 className="text-2xl font-black text-white tracking-tight relative z-10 drop-shadow-sm">{t('security_title')}</h3>
                        <p className="text-indigo-100 text-xs mt-1 font-bold tracking-wide relative z-10">{t('verify_identity_subtitle')}</p>
                    </div>
                    
                    <form onSubmit={handlePasswordChange} className="p-6 md:p-8 space-y-5">
                        {passStatus.error && <div className="bg-rose-50 text-rose-600 text-sm font-semibold p-3.5 rounded-xl border border-rose-100 flex items-center gap-2"><FiAlertCircle /> {passStatus.error}</div>}
                        {passStatus.success && <div className="bg-emerald-50 text-emerald-700 text-sm font-semibold p-3.5 rounded-xl border border-emerald-100 flex items-center gap-2"><FiAlertCircle /> {passStatus.success}</div>}

                        <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('registration_number_label')}</label>
                            <input type="text" disabled value={studentData?.registration_no || ''} className="w-full mt-1.5 p-3.5 rounded-[14px] bg-slate-50 text-slate-400 font-mono font-bold cursor-not-allowed border border-slate-200" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('verify_dob_label')} <span className="text-rose-500">*</span></label>
                            <input required type="date" value={passForm.dob} onChange={e => setPassForm({...passForm, dob: e.target.value})} className="w-full mt-1.5 p-3.5 border border-slate-200 bg-white rounded-[14px] font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none" />
                        </div>
                        <div className="pt-4 border-t border-slate-100 mt-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('new_password_label')} <span className="text-rose-500">*</span></label>
                            <input required type="password" placeholder={t('min_6_characters_placeholder')} minLength={6} value={passForm.newPassword} onChange={e => setPassForm({...passForm, newPassword: e.target.value})} className="w-full mt-1.5 p-3.5 border border-slate-200 bg-white rounded-[14px] font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none" />
                        </div>
                        <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t('confirm_new_password_label')} <span className="text-rose-500">*</span></label>
                            <input required type="password" value={passForm.confirmPassword} onChange={e => setPassForm({...passForm, confirmPassword: e.target.value})} className="w-full mt-1.5 p-3.5 border border-slate-200 bg-white rounded-[14px] font-bold focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none" />
                        </div>

                        <div className="flex gap-3 pt-4">
                            <button type="button" onClick={() => setShowPasswordModal(false)} className="flex-1 py-3.5 bg-slate-100 text-slate-600 font-bold rounded-[14px] active:scale-95 transition-all duration-300 text-sm">{t('cancel_button')}</button>
                            <button type="submit" disabled={passStatus.loading} className="flex-1 py-3.5 bg-indigo-600 text-white font-bold rounded-[14px] shadow-md shadow-indigo-500/30 active:scale-95 transition-all duration-300 disabled:opacity-50 text-sm">
                                {passStatus.loading ? t('updating_status') : t('save_password_button')}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        )}

      </div>
    </div>
  );
}