"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Outfit } from 'next/font/google';
import SessionSwitcher from '../components/SessionSwitcher';
import ArchivedBanner from '../components/ArchivedBanner';
import {
  MdSpaceDashboard,
  MdSchool,
  MdTune,
  MdPeople,
  MdMenuBook,
  MdAutoStories,
  MdPayments,
  MdFactCheck,
  MdCampaign,
  MdDownload,
  MdEvent,
  MdEditNote,
  MdRule,
  MdEmojiEvents,
  MdBadge,
  MdCreditCard,
  MdWorkspacePremium,
  MdApartment,
  MdPalette,
  MdAccountBalanceWallet,
  MdForum,
  MdAssignment,
  MdBuild,
  MdAccountBalance,
  MdBolt,
  MdDescription,
  MdExtension,
  MdLogout,
  MdLock,
  MdSettings,
  MdNotificationsNone,
  MdMenu,
  MdMenuOpen,
  MdClose,
  MdOpenInNew,
  MdCheckCircle,
  MdWarningAmber,
  MdVisibility,
  MdVisibilityOff,
  MdKeyboardArrowDown,
  MdSearch
} from 'react-icons/md';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navSearch, setNavSearch] = useState('');
  const [user, setUser] = useState(null);
  const [pendingWhatsAppCount, setPendingWhatsAppCount] = useState(0);
  const [toast, setToast] = useState(null);

  // --- PASSWORD CHANGE MODAL STATE ---
  const [isPwdModalOpen, setIsPwdModalOpen] = useState(false);
  const [pwdStep, setPwdStep] = useState(1);
  const [pwdData, setPwdData] = useState({ newPassword: '', confirmPassword: '', otp: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdMessage, setPwdMessage] = useState({ type: '', text: '' });
  const [maskedEmail, setMaskedEmail] = useState('');

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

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

      if (timeSpentSeconds > 3) {
        hasLogged = true;
        const minutes = Math.floor(timeSpentSeconds / 60);
        const seconds = timeSpentSeconds % 60;
        const timeString = minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
        const moduleName =
          currentPath === '/dashboard'
            ? 'Executive Overview'
            : currentPath.split('/').pop().replace(/-/g, ' ');

        const payload = new URLSearchParams();
        payload.append('admin_name', user.name || user.full_name || 'Admin');
        payload.append('admin_email', user.email || 'System');
        payload.append('action_type', 'Module Telemetry');
        payload.append(
          'details',
          `Monitored Activity: Spent ${timeString} actively viewing the [${moduleName.toUpperCase()}] module.`
        );

        fetch('https://cfac.in/api/admin-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          keepalive: true,
          body: payload
        }).catch((e) => console.error(e));
      }
    };

    window.addEventListener('beforeunload', logActivity);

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
        const logoutPayload = new URLSearchParams();
        logoutPayload.append('admin_name', parsedUser.name || parsedUser.full_name || 'Admin');
        logoutPayload.append('admin_email', parsedUser.email || 'System');
        logoutPayload.append('action_type', 'System Logout');
        logoutPayload.append('details', 'Securely logged out of the admin portal and terminated session.');

        await fetch('https://cfac.in/api/admin-logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: logoutPayload
        });
      } catch (e) {
        console.error('Logout logging failed', e);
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
        console.error('Failed to parse user data');
      }
    }

    fetch('https://cfac.in/api/admin/pending-whatsapp-apps')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setPendingWhatsAppCount(data.length);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isPwdModalOpen) setIsPwdModalOpen(false);
        if (isProfileMenuOpen) setIsProfileMenuOpen(false);
        if (mobileMenuOpen) setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPwdModalOpen, isProfileMenuOpen, mobileMenuOpen]);

  const isPathActive = (path, extraPaths = []) => {
    if (path === '/dashboard') return pathname === '/dashboard';
    if (path === '/dashboard/fees') return pathname === '/dashboard/fees';
    if (pathname.startsWith(path)) return true;
    return extraPaths.some((p) => pathname.startsWith(p));
  };

  const isChiefAdmin = user?.id === 1;

  // =======================================================================
  // SECURE PASSWORD CHANGE HANDLERS
  // =======================================================================
  const openPwdModal = () => {
    setPwdData({ newPassword: '', confirmPassword: '', otp: '' });
    setShowPwd(false);
    setPwdStep(1);
    setPwdMessage({ type: '', text: '' });
    setIsProfileMenuOpen(false);
    setIsPwdModalOpen(true);
  };

  const handleSendPwdOtp = async (e) => {
    e.preventDefault();
    if (pwdData.newPassword.length < 6) {
      return setPwdMessage({ type: 'error', text: 'Password must be at least 6 characters.' });
    }
    if (pwdData.newPassword !== pwdData.confirmPassword) {
      return setPwdMessage({ type: 'error', text: 'Passwords do not match.' });
    }

    setPwdLoading(true);
    setPwdMessage({ type: 'info', text: 'Preparing secure transmission...' });

    try {
      const res = await fetch('https://cfac.in/api/admin/send-password-otp', {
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
    if (pwdData.otp.length !== 6) {
      return setPwdMessage({ type: 'error', text: 'Please enter the full 6-digit code.' });
    }

    setPwdLoading(true);
    setPwdMessage({ type: 'info', text: 'Verifying Authorization Code...' });

    try {
      const res = await fetch('https://cfac.in/api/admin/change-password', {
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
        setTimeout(() => {
          handleLogout();
        }, 2500);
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
  // CROSS-SERVER MAGIC HANDOVER CLICK ROUTERS
  // =======================================================================
  const getActiveUserForHandover = () => {
    let activeUser = user;
    if (!activeUser) {
      const stored = localStorage.getItem('cfac_user');
      if (stored) {
        try {
          activeUser = JSON.parse(stored);
        } catch (e) {}
      }
    }
    if (!activeUser) {
      showToast('Session data missing. Please log out and log back into the main portal.', 'error');
      return null;
    }
    return activeUser;
  };

  const handleOlympiadClick = (e) => {
    e.preventDefault();
    const activeUser = getActiveUserForHandover();
    if (!activeUser) return;

    try {
      const tokenPayload = {
        id: activeUser.id,
        name: activeUser.full_name || activeUser.name || 'Admin',
        email: activeUser.email,
        role: activeUser.role
      };
      const base64String = btoa(encodeURIComponent(JSON.stringify(tokenPayload)));
      const token = encodeURIComponent(base64String);
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const baseUrl = isLocal ? 'http://localhost:3000' : 'https://cfac.in';
      window.location.href = `${baseUrl}/art-olympiad-2026/admin/olympiad?source=erp&handover=${token}`;
    } catch (err) {
      console.error('Routing error:', err);
    }
  };

  const handleWhatsAppClick = (e) => {
    e.preventDefault();
    const activeUser = getActiveUserForHandover();
    if (!activeUser) return;

    try {
      const tokenPayload = {
        id: activeUser.id,
        name: activeUser.full_name || activeUser.name || 'Admin',
        email: activeUser.email,
        role: activeUser.role,
        tenant_id: 'tenant_cfac_01'
      };
      const base64String = btoa(encodeURIComponent(JSON.stringify(tokenPayload)));
      const token = encodeURIComponent(base64String);
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const baseUrl = isLocal ? 'http://localhost:3000' : 'https://novamsg.cfac.in';
      window.location.href = `${baseUrl}/?source=erp&handover=${token}`;
    } catch (err) {
      console.error('WhatsApp Routing error:', err);
    }
  };

  const handleFinCoreClick = (e) => {
    e.preventDefault();
    const activeUser = getActiveUserForHandover();
    if (!activeUser) return;

    try {
      const tokenPayload = {
        id: activeUser.id,
        name: activeUser.full_name || activeUser.name || 'Admin',
        email: activeUser.email,
        role: activeUser.role
      };
      const base64String = btoa(encodeURIComponent(JSON.stringify(tokenPayload)));
      const token = encodeURIComponent(base64String);
      const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const baseUrl = isLocal ? 'http://localhost:3000' : 'https://cfac.in/fincore';
      window.location.href = `${baseUrl}/?source=erp&handover=${token}`;
    } catch (err) {
      console.error('FinCore Routing error:', err);
    }
  };

  // =======================================================================
  // STRUCTURED NAVIGATION CONFIG
  // =======================================================================
  const navGroups = useMemo(() => {
    return [
      {
        label: 'Core Modules',
        items: [
          { name: 'Overview', path: '/dashboard', icon: MdSpaceDashboard },
          { name: 'Network Schools', path: '/dashboard/schools', icon: MdSchool },
          { name: 'School Features', path: '/dashboard/school-features', icon: MdTune },
          { name: 'Student Registry', path: '/dashboard/students', icon: MdPeople }
        ]
      },
      {
        label: 'Academics & Finance',
        items: [
          {
            name: 'Course & Lesson Plan',
            path: '/dashboard/streams',
            extraPaths: ['/dashboard/lesson-plans'],
            icon: MdMenuBook
          },
          { name: 'Syllabus', path: '/dashboard/syllabus', icon: MdAutoStories },
          { name: 'Master Fee Builder', path: '/dashboard/fees', icon: MdPayments },
          { name: 'Fee Approvals', path: '/dashboard/fee-approvals', icon: MdFactCheck }
        ]
      },
      {
        label: 'Communication Hub',
        items: [
          { name: 'Notice Board', path: '/dashboard/notice-board', icon: MdCampaign },
          { name: 'Download Center', path: '/dashboard/downloads', icon: MdDownload },
          { name: 'News & Events', path: '/dashboard/events', icon: MdEvent }
        ]
      },
      {
        label: 'Examinations',
        items: [
          { name: 'Exam Subject Master', path: '/dashboard/exam-master', icon: MdEditNote },
          { name: 'Grading Rules Master', path: '/dashboard/grading-master', icon: MdRule },
          { name: 'Results & Grading', path: '/dashboard/results', icon: MdEmojiEvents },
          { name: 'Admit Cards', path: '/dashboard/admit-cards', icon: MdBadge },
          { name: 'ID Cards', path: '/dashboard/id-cards', icon: MdCreditCard },
          { name: 'Certificates', path: '/dashboard/certificates', icon: MdWorkspacePremium }
        ]
      },
      {
        label: 'Network & Special Ops',
        items: [
          { name: 'Exam & Center Ops', path: '/dashboard/annual-exams', icon: MdApartment },
          { name: 'Art Olympiad', external: true, onClick: handleOlympiadClick, icon: MdPalette },
          { name: 'Accounting Portal', external: true, onClick: handleFinCoreClick, icon: MdAccountBalanceWallet },
          { name: 'WhatsApp CRM', external: true, onClick: handleWhatsAppClick, icon: MdForum }
        ]
      },
      {
        label: 'System Settings',
        items: [
          { name: 'Work Register', path: '/dashboard/work-register', icon: MdAssignment },
          { name: 'System Operations', path: '/dashboard/system-operations', icon: MdBuild },
          { name: 'Payment Gateway Management', path: '/dashboard/gateway-approvals', icon: MdAccountBalance },
          {
            name: 'WhatsApp Activations',
            path: '/dashboard/whatsapp-requests',
            icon: MdBolt,
            badge: pendingWhatsAppCount > 0 ? pendingWhatsAppCount : null
          },
          { name: 'Forms & Leads', path: '/dashboard/forms', icon: MdDescription },
          ...(isChiefAdmin
            ? [{ name: 'System Management', path: '/dashboard/system-management', icon: MdExtension }]
            : [])
        ]
      }
    ];
  }, [isChiefAdmin, pendingWhatsAppCount, user]);

  // Filter nav groups when searching in sidebar
  const filteredNavGroups = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return navGroups;
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => item.name.toLowerCase().includes(q) || group.label.toLowerCase().includes(q)
        )
      }))
      .filter((group) => group.items.length > 0);
  }, [navGroups, navSearch]);

  const currentPageTitle = useMemo(() => {
    if (pathname === '/dashboard') return 'Executive Overview';
    const allInternal = navGroups.flatMap((g) => g.items).filter((i) => !i.external);
    const match = allInternal.find((item) => isPathActive(item.path, item.extraPaths));
    if (match) return match.name;
    return pathname.split('/').pop()?.replace(/-/g, ' ') || 'Dashboard';
  }, [pathname, navGroups]);

  const userName = user?.name || user?.full_name || 'Administrator';
  const userInitial = userName.charAt(0).toUpperCase();

  if (!mounted) return null;

  // Render Annual Exams directly without mounting the main portal shell underneath
  if (pathname.startsWith('/dashboard/annual-exams')) {
    return <>{children}</>;
  }

  const renderSidebarNav = (isSlim = false) => (
    <div className="space-y-4">
      {filteredNavGroups.length === 0 ? (
        <div className="px-3 py-6 text-center text-xs text-slate-500 font-medium">
          No modules match &ldquo;{navSearch}&rdquo;
        </div>
      ) : (
        filteredNavGroups.map((group) => (
          <div key={group.label}>
            {!isSlim && (
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.14em] px-3 mb-1.5">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;

                if (item.external) {
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={item.onClick}
                      title={isSlim ? `${item.name} (External Portal)` : undefined}
                      className={`w-full flex items-center rounded-xl text-[13px] font-semibold text-slate-400 hover:text-white hover:bg-white/[0.06] transition-all duration-200 group ${
                        isSlim ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="text-[18px] text-slate-400 group-hover:text-blue-400 shrink-0 transition-colors" />
                        {!isSlim && <span className="truncate">{item.name}</span>}
                      </span>
                      {!isSlim && (
                        <MdOpenInNew className="text-xs text-slate-600 group-hover:text-blue-400 shrink-0 transition-colors" />
                      )}
                    </button>
                  );
                }

                const active = isPathActive(item.path, item.extraPaths);

                return (
                  <Link
                    key={item.path}
                    href={item.path}
                    title={isSlim ? item.name : undefined}
                    className={`relative flex items-center rounded-xl text-[13px] font-semibold transition-colors duration-200 group ${
                      isSlim ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2.5'
                    } ${active ? 'text-white' : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.06]'}`}
                  >
                    {active && (
                      <motion.span
                        layoutId="my-cfac-active-pill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_6px_18px_rgba(59,130,246,0.35)] border border-blue-400/25 z-0"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <Icon
                        className={`text-[18px] shrink-0 transition-transform duration-200 ${
                          active
                            ? 'text-white scale-105'
                            : 'text-slate-400 group-hover:text-slate-200 group-hover:scale-105'
                        }`}
                      />
                      {!isSlim && <span className="truncate">{item.name}</span>}
                    </span>

                    {!isSlim && item.badge && (
                      <span className="relative z-10 bg-amber-400 text-slate-950 text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm shrink-0">
                        {item.badge}
                      </span>
                    )}

                    {isSlim && item.badge && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-[#0B1120] z-10" />
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div
      className={`flex h-screen bg-[#f1f5f9] text-slate-800 selection:bg-blue-200 selection:text-blue-900 overflow-hidden relative main-admin-root ${outfit.className}`}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .main-admin-root,
            .main-admin-root *:not(.font-mono) {
              font-family: ${outfit.style.fontFamily}, sans-serif !important;
            }
            .premium-scrollbar::-webkit-scrollbar { width: 4px; }
            .premium-scrollbar::-webkit-scrollbar-track { background: transparent; }
            .premium-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 999px; }
            .premium-scrollbar:hover::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); }
            .main-scrollbar::-webkit-scrollbar { width: 6px; }
            .main-scrollbar::-webkit-scrollbar-track { background: transparent; }
            .main-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; }
            .main-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
          `
        }}
      />

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[99999] max-w-md px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold animate-in slide-in-from-top-3 fade-in duration-200 ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-500'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === 'error' ? (
              <MdWarningAmber className="text-base shrink-0" />
            ) : (
              <MdCheckCircle className="text-base shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 text-white/75 hover:text-white">
              <MdClose className="text-base" />
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* DESKTOP SIGNATURE MIDNIGHT SIDEBAR (COLLAPSIBLE) */}
      {/* =================================================================== */}
      <aside
        className={`hidden lg:flex flex-col bg-[#0B1120] border-r border-slate-800/80 shadow-[12px_0_40px_rgba(11,17,32,0.12)] z-20 relative overflow-hidden shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-[272px]'
        }`}
      >
        {/* Subtle Ambient Top Glow */}
        <div className="absolute top-0 left-0 w-full h-56 bg-gradient-to-b from-blue-600/15 via-indigo-900/5 to-transparent pointer-events-none" />

{/* Brand Header (72px — flush with top header) */}
        <div
          className={`h-[72px] border-b border-slate-800/80 flex items-center relative z-10 shrink-0 ${
            collapsed ? 'justify-center px-2' : 'px-4 gap-3'
          }`}
        >
          <div className="w-11 h-11 rounded-xl overflow-hidden shadow-md ring-1 ring-white/20 shrink-0 bg-[#fdf6e3]">
            <img
              src="/icon2.png"
              alt="CFAC Logo"
              className="w-full h-full object-cover"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1 flex flex-col justify-center">
              <div className="flex items-center gap-2">
                <h1 className="text-[18px] font-black tracking-wide text-white leading-none shrink-0">
                  MY CFAC
                </h1>
                {isChiefAdmin ? (
                  <span className="inline-flex items-center gap-1 px-1.5 py-[3px] rounded bg-amber-500/15 border border-amber-400/35 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                    <span className="text-[8.5px] text-amber-300 uppercase tracking-wider font-extrabold leading-none">
                      Chief
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-1.5 py-[3px] rounded bg-blue-500/15 border border-blue-400/30 shrink-0">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                    <span className="text-[8.5px] text-blue-300 uppercase tracking-wider font-extrabold leading-none">
                      Admin
                    </span>
                  </span>
                )}
              </div>
              <p className="text-[11px] font-medium text-slate-400 tracking-wide leading-none mt-1.5 truncate">
                Central Management Portal
              </p>
            </div>
          )}
        </div>

        {/* Quick Module Search (Expanded Only) */}
        {!collapsed && (
          <div className="px-3.5 py-3 border-b border-slate-800/80 relative z-10 shrink-0 bg-[#0B1120]/90">
            <div className="relative">
              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base pointer-events-none" />
              <input
                type="text"
                placeholder="Search modules..."
                value={navSearch}
                onChange={(e) => setNavSearch(e.target.value)}
                className="w-full pl-9 pr-8 py-2 bg-slate-800/80 hover:bg-slate-800 focus:bg-slate-800 border border-slate-700/90 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/25 rounded-xl text-xs font-medium text-white placeholder:text-slate-400 outline-none transition-all shadow-inner"
              />
              {navSearch && (
                <button
                  type="button"
                  onClick={() => setNavSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors"
                >
                  <MdClose className="text-sm" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-3 overflow-y-auto premium-scrollbar relative z-10">
          {renderSidebarNav(collapsed)}
        </nav>

        {/* User Profile & Logout Footer */}
        <div className="p-3 relative z-10 border-t border-slate-800/80 shrink-0">
          <div
            className={`bg-white/[0.05] hover:bg-white/[0.08] border border-white/10 rounded-xl p-2.5 flex items-center transition-colors ${
              collapsed ? 'justify-center' : 'justify-between gap-2'
            }`}
          >
            <div
              className="flex items-center gap-2.5 min-w-0"
              title={collapsed ? `${userName} (Secured Session)` : undefined}
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm shrink-0 ${
                  isChiefAdmin
                    ? 'bg-gradient-to-br from-amber-400 to-orange-600'
                    : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                }`}
              >
                {userInitial}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white leading-tight truncate">{userName}</p>
                  <p className="text-[10px] font-semibold text-emerald-400 tracking-wide mt-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Secured Session
                  </p>
                </div>
              )}
            </div>

            {!collapsed && (
              <button
                type="button"
                onClick={handleLogout}
                title="End Secure Session"
                className="w-8 h-8 rounded-lg bg-slate-800/90 text-slate-400 hover:text-red-400 hover:bg-red-500/15 border border-transparent hover:border-red-500/30 flex items-center justify-center transition-all shrink-0"
              >
                <MdLogout className="text-base" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* =================================================================== */}
      {/* MOBILE SLIDE-OVER SIDEBAR */}
      {/* =================================================================== */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[250] lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className="relative z-10 w-[276px] max-w-[84vw] bg-[#0B1120] h-full shadow-2xl flex flex-col border-r border-slate-800"
            >
              <div className="h-[72px] px-4 border-b border-slate-800 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl overflow-hidden ring-1 ring-white/20 shrink-0 bg-[#fdf6e3]">
                    <img src="/icon2.png" alt="CFAC Logo" className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[16px] font-black text-white tracking-wide uppercase leading-none">
                        MY CFAC
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-[2px] rounded text-[8.5px] font-extrabold uppercase tracking-wider border ${
                          isChiefAdmin
                            ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                            : 'bg-blue-500/15 border-blue-400/30 text-blue-300'
                        }`}
                      >
                        {isChiefAdmin ? 'Chief' : 'Admin'}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-400 leading-none mt-1.5 truncate">
                      Central Management Portal
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
                >
                  <MdClose className="text-lg" />
                </button>
              </div>

              <div className="px-4 pt-3 pb-1 shrink-0">
                <div className="relative">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-base" />
                  <input
                    type="text"
                    placeholder="Jump to module..."
                    value={navSearch}
                    onChange={(e) => setNavSearch(e.target.value)}
                    className="w-full pl-9 pr-7 py-2 bg-white/[0.06] border border-slate-800 focus:border-blue-500/60 rounded-xl text-xs font-medium text-slate-200 placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-3 premium-scrollbar">{renderSidebarNav(false)}</nav>

              <div className="p-3 border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0 ${
                      isChiefAdmin
                        ? 'bg-gradient-to-br from-amber-400 to-orange-600'
                        : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                    }`}
                  >
                    {userInitial}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{userName}</p>
                    <p className="text-[10px] font-semibold text-emerald-400">Secured Session</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-8 h-8 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-500/15 flex items-center justify-center shrink-0"
                >
                  <MdLogout className="text-base" />
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* =================================================================== */}
      {/* MAIN CONTENT WORKSPACE */}
      {/* =================================================================== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* FROSTED GLASS TOP HEADER */}
        <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200/80 h-[72px] flex items-center justify-between px-4 md:px-6 z-30 sticky top-0 shrink-0 shadow-[0_2px_16px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-600 flex items-center justify-center transition-colors shrink-0"
              aria-label="Open menu"
            >
              <MdMenu className="text-xl" />
            </button>

            {/* Desktop Collapse Toggle */}
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:flex w-9 h-9 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 items-center justify-center transition-colors shrink-0"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <MdMenu className="text-xl" /> : <MdMenuOpen className="text-xl" />}
            </button>

            <h2 className="text-base md:text-lg font-extrabold text-slate-900 tracking-tight capitalize truncate">
              {currentPageTitle}
            </h2>

            {/* Global Academic Session Switcher */}
            <div className="hidden sm:block ml-1">
              <SessionSwitcher />
            </div>
            <div className="sm:hidden">
              <SessionSwitcher compact={true} />
            </div>

            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold uppercase tracking-widest rounded-lg">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Live System
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              className="relative w-9 h-9 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-blue-50 flex items-center justify-center transition-colors"
              title="Notifications"
            >
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
              <MdNotificationsNone className="text-xl" />
            </button>

            <div className="h-6 w-px bg-slate-200" />

            {/* System Access Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-xl hover:bg-slate-100/90 transition-colors border border-transparent hover:border-slate-200"
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-xs ${
                    isChiefAdmin
                      ? 'bg-gradient-to-br from-amber-400 to-orange-600'
                      : 'bg-gradient-to-br from-blue-600 to-indigo-600'
                  }`}
                >
                  {userInitial}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-xs font-bold text-slate-800 leading-none">System Access</p>
                  <p className="text-[10px] font-semibold text-slate-400 mt-0.5 max-w-[100px] truncate">{userName}</p>
                </div>
                <MdKeyboardArrowDown
                  className={`text-slate-400 text-lg transition-transform ${
                    isProfileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isProfileMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-[0_12px_40px_rgba(15,23,42,0.12)] border border-slate-200/80 overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div
                      className={`px-4 py-3.5 border-b border-slate-100 ${
                        isChiefAdmin ? 'bg-amber-50/70' : 'bg-slate-50'
                      }`}
                    >
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Session</p>
                      <p className="font-bold text-slate-900 text-sm truncate mt-0.5">{userName}</p>
                      <p className={`text-xs font-semibold mt-0.5 ${isChiefAdmin ? 'text-amber-700' : 'text-blue-700'}`}>
                        {isChiefAdmin ? 'Chief Administrator' : 'Super Administrator'}
                      </p>
                    </div>
                    <div className="p-2 space-y-1">
                      <Link
                        href="/dashboard/school-features"
                        className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                      >
                        <MdSettings className="text-base text-slate-400" /> Manage Settings
                      </Link>
                      <button
                        type="button"
                        onClick={openPwdModal}
                        className="flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl text-xs font-bold text-blue-600 hover:bg-blue-50 transition-colors"
                      >
                        <MdLock className="text-base text-blue-600" /> Change Password
                      </button>
                      <div className="h-px bg-slate-100 my-1" />
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <span>Terminate Session</span>
                        <MdLogout className="text-base" />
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

        {/* PAGE CONTENT */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 scroll-smooth main-scrollbar">
          <div className="max-w-[1600px] mx-auto pb-8">
            {children || (
              <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400">
                <div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-4" />
                <p className="font-bold tracking-widest uppercase text-xs">Loading Module...</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* =================================================================== */}
      {/* SECURITY GATEWAY — PASSWORD CHANGE MODAL */}
      {/* =================================================================== */}
      {isPwdModalOpen && (
        <div
          className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs z-[99999] flex items-center justify-center p-4"
          onClick={() => setIsPwdModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0B1120] px-6 py-5 text-center border-b-2 border-blue-500 relative">
              <button
                type="button"
                onClick={() => setIsPwdModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
              <div className="w-12 h-12 bg-blue-500/15 border border-blue-400/30 text-blue-400 rounded-xl flex items-center justify-center mx-auto mb-2.5">
                <MdLock className="text-2xl" />
              </div>
              <h3 className="text-base font-extrabold text-white uppercase tracking-widest">Security Gateway</h3>
              <p className="text-slate-400 text-xs mt-0.5">Admin Password Modification</p>
            </div>

            <div className="p-6">
              {pwdMessage.text && (
                <div
                  className={`p-3.5 rounded-xl mb-5 text-xs font-bold text-center border ${
                    pwdMessage.type === 'error'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : pwdMessage.type === 'success'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  {pwdMessage.text}
                </div>
              )}

              {pwdStep === 1 ? (
                <form onSubmit={handleSendPwdOtp} className="space-y-4">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        required
                        type={showPwd ? 'text' : 'password'}
                        value={pwdData.newPassword}
                        onChange={(e) => setPwdData({ ...pwdData, newPassword: e.target.value })}
                        className="w-full pl-3.5 pr-10 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none font-mono text-sm font-bold text-blue-700"
                        placeholder="Min 6 characters"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPwd((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPwd ? <MdVisibilityOff className="text-lg" /> : <MdVisibility className="text-lg" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      required
                      type={showPwd ? 'text' : 'password'}
                      value={pwdData.confirmPassword}
                      onChange={(e) => setPwdData({ ...pwdData, confirmPassword: e.target.value })}
                      className="w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 outline-none font-mono text-sm font-bold text-blue-700"
                      placeholder="Type again to confirm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={pwdLoading}
                    className="w-full bg-[#0B1120] hover:bg-slate-900 text-white font-bold py-3.5 rounded-xl shadow-md transition-colors disabled:opacity-50 mt-2 flex items-center justify-center gap-2 text-sm"
                  >
                    {pwdLoading ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Request Security Code'
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyPwdChange} className="space-y-5">
                  <div className="bg-blue-50 border border-blue-200 p-3.5 rounded-xl text-center">
                    <p className="text-xs font-semibold text-blue-800">
                      A 6-digit verification code has been sent to:
                      <span className="text-slate-900 font-bold block mt-1 text-sm">{maskedEmail}</span>
                    </p>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 block text-center">
                      Enter Verification Code
                    </label>
                    <input
                      type="text"
                      maxLength="6"
                      autoFocus
                      value={pwdData.otp}
                      onChange={(e) => setPwdData({ ...pwdData, otp: e.target.value.replace(/[^0-9]/g, '') })}
                      className="w-full py-3.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-blue-500 outline-none text-center font-mono text-2xl font-black tracking-[0.7em] text-slate-900"
                      placeholder="------"
                    />
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPwdStep(1)}
                      disabled={pwdLoading}
                      className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={pwdLoading || pwdData.otp.length !== 6 || pwdMessage.type === 'success'}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                    >
                      {pwdLoading ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        'Verify & Update Password'
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}