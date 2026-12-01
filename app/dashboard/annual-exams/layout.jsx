"use client";
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Montserrat } from 'next/font/google';
import {
  MdSpaceDashboard,
  MdApartment,
  MdOutlineTimeline,
  MdEventNote,
  MdChecklistRtl,
  MdOutlineSupervisorAccount,
  MdFolderShared,
  MdArrowBack,
  MdMenu,
  MdMenuOpen,
  MdClose,
  MdChevronRight
} from 'react-icons/md';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap'
});

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { name: 'Command Center', path: '/dashboard/annual-exams', icon: MdSpaceDashboard }
    ]
  },
  {
    label: 'Operations',
    items: [
      { name: 'Exam Centres', path: '/dashboard/annual-exams/centers', icon: MdApartment },
      { name: 'Operations Tracker', path: '/dashboard/annual-exams/tracker', icon: MdOutlineTimeline },
      { name: 'Center Schedules', path: '/dashboard/annual-exams/schedule', icon: MdEventNote },
      { name: 'Workflow Tasks', path: '/dashboard/annual-exams/tasks', icon: MdChecklistRtl }
    ]
  },
  {
    label: 'Resources',
    items: [
      { name: 'Examiner Roster', path: '/dashboard/annual-exams/examiners', icon: MdOutlineSupervisorAccount },
      { name: 'Document Vault', path: '/dashboard/annual-exams/documents', icon: MdFolderShared }
    ]
  }
];

export default function AnnualExamsLayout({ children }) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    const storedUser = localStorage.getItem('cfac_user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const currentModule = useMemo(() => {
    const allItems = NAV_GROUPS.flatMap((g) => g.items);
    const exact = allItems.find((item) => item.path === pathname);
    if (exact) return exact.name;
    const prefix = allItems.find(
      (item) => item.path !== '/dashboard/annual-exams' && pathname.startsWith(item.path)
    );
    return prefix ? prefix.name : 'Command Center';
  }, [pathname]);

  const userName = user?.full_name || user?.name || 'Administrator';
  const userInitial = userName.charAt(0).toUpperCase();

  if (!mounted) return null;

  const renderNavLinks = (isSlim = false) => (
    <div className="space-y-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          {!isSlim && (
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2.5 mb-1.5">
              {group.label}
            </p>
          )}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.path === '/dashboard/annual-exams'
                  ? pathname === item.path
                  : pathname.startsWith(item.path);

              return (
                <Link
                  key={item.path}
                  href={item.path}
                  title={isSlim ? item.name : undefined}
                  className={`relative flex items-center gap-2.5 rounded-lg text-xs font-semibold transition-colors group ${
                    isSlim ? 'justify-center px-2 py-2.5' : 'px-2.5 py-2'
                  } ${isActive ? 'text-blue-700' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-exam-nav"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 rounded-lg bg-blue-50 border border-blue-200/80 -z-0"
                    />
                  )}
                  <Icon
                    className={`relative z-10 text-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  {!isSlim && <span className="relative z-10 truncate">{item.name}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div
      className={`fixed inset-0 z-[100] flex h-screen bg-[#f8fafc] overflow-hidden exam-module-root ${montserrat.className}`}
    >
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .exam-module-root,
            .exam-module-root * {
              font-family: ${montserrat.style.fontFamily}, sans-serif !important;
            }
          `
        }}
      />

      {/* DESKTOP SIDEBAR */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-slate-200 shrink-0 z-20 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
      >
        {/* Brand Header (48px — flush with top bar) */}
        <div
          className={`h-12 border-b border-slate-200 flex items-center shrink-0 ${
            collapsed ? 'justify-center px-2' : 'px-4 gap-2.5'
          }`}
        >
          <img src="/icon.png" alt="CFAC Logo" className="w-7 h-7 object-contain rounded-md shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900 tracking-tight leading-none truncate">
                My CFAC Portal
              </p>
              <p className="text-[9px] font-bold text-blue-600 uppercase tracking-wider mt-0.5 truncate">
                Exam Operations
              </p>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5">{renderNavLinks(collapsed)}</nav>

        {/* User Session & Exit Footer */}
        <div className="border-t border-slate-200 bg-slate-50/70 p-2.5 space-y-2 shrink-0">
          <div
            className={`flex items-center gap-2.5 px-1.5 py-1 ${collapsed ? 'justify-center' : ''}`}
            title={collapsed ? `${userName} (Active Session)` : undefined}
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center font-bold text-xs shrink-0">
              {userInitial}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 truncate leading-tight">{userName}</p>
                <p className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active Session
                </p>
              </div>
            )}
          </div>

          <Link
            href="/dashboard"
            title={collapsed ? 'Exit to Main Portal' : undefined}
            className={`flex items-center justify-center gap-1.5 w-full py-2 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition-colors border border-slate-200 shadow-2xs ${
              collapsed ? 'px-0' : 'px-3'
            }`}
          >
            <MdArrowBack className="text-sm shrink-0" />
            {!collapsed && <span className="truncate">Exit to Main Portal</span>}
          </Link>
        </div>
      </aside>

      {/* MOBILE SLIDE-OVER SIDEBAR */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-[250] lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              className="relative z-10 w-[260px] max-w-[82vw] bg-white h-full shadow-2xl flex flex-col border-r border-slate-200"
            >
              <div className="h-12 px-4 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img src="/icon.png" alt="CFAC Logo" className="w-7 h-7 object-contain rounded-md shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 leading-none truncate">My CFAC Portal</p>
                    <p className="text-[9px] font-bold text-blue-600 uppercase tracking-wider mt-0.5">
                      Exam Operations
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center"
                  aria-label="Close navigation menu"
                >
                  <MdClose className="text-base" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-3 py-4">{renderNavLinks(false)}</nav>

              <div className="border-t border-slate-200 bg-slate-50 p-3 space-y-2.5 shrink-0">
                <div className="flex items-center gap-2.5 px-1">
                  <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 border border-blue-200 flex items-center justify-center font-bold text-xs shrink-0">
                    {userInitial}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-800 truncate">{userName}</p>
                    <p className="text-[10px] font-semibold text-emerald-600 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Active Session
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  className="flex items-center justify-center gap-1.5 w-full py-2 px-3 bg-white hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition-colors border border-slate-200"
                >
                  <MdArrowBack className="text-sm" /> Exit to Main Portal
                </Link>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* MAIN WORKSPACE COLUMN */}
      <div className="flex-1 flex flex-col min-w-0 relative overflow-hidden bg-[#f8fafc]">
        {/* COMPACT TOP HEADER BAR (48px) */}
        <header className="h-12 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-3 shrink-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors shrink-0"
              aria-label="Open navigation menu"
            >
              <MdMenu className="text-xl" />
            </button>

            {/* Desktop Sidebar Collapse Toggle */}
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              className="hidden lg:flex w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 items-center justify-center transition-colors shrink-0"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {collapsed ? <MdMenu className="text-lg" /> : <MdMenuOpen className="text-lg" />}
            </button>

            <div className="h-4 w-px bg-slate-200 hidden sm:block" />

            {/* Live Breadcrumb */}
            <div className="flex items-center gap-1.5 text-xs min-w-0">
              <span className="font-semibold text-slate-400 hidden sm:inline truncate">
                Annual Exam Management
              </span>
              <MdChevronRight className="text-slate-300 text-base shrink-0 hidden sm:inline" />
              <span className="font-bold text-slate-800 truncate">{currentModule}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-md text-[10px] font-bold uppercase tracking-wider">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
              </span>
              Live System
            </span>
          </div>
        </header>

        {/* PAGE CONTENT AREA */}
        <main className="flex-1 relative overflow-hidden">
          <motion.div
            key={pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="h-full w-full relative flex flex-col"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}