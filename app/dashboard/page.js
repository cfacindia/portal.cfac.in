"use client";
import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next'; // 1. IMPORTED TRANSLATION HOOK

export default function DashboardHome() {
  const { t, i18n } = useTranslation(); // 2. INITIALIZED ENGINE

  const [stats, setStats] = useState({ 
    schoolsCount: 0, 
    studentsCount: 0, 
    olympiadCount: 0 
  });
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(new Date());

  // =======================================================================
  // LIVE SYNC ENGINE: Fetches actual data from your existing APIs
  // =======================================================================
  const fetchStats = useCallback(async (isManual = false) => {
    if (isManual) setIsSyncing(true);
    try {
      // Fetching from the actual endpoints present in your app.js
      const [schoolsRes, studentsRes] = await Promise.all([
        fetch('http://localhost:5000/api/schools'),
        fetch('http://localhost:5000/api/students')
      ]);

      let sCount = 0;
      let stuCount = 0;

      if (schoolsRes.ok) {
        const schoolsData = await schoolsRes.json();
        sCount = schoolsData.length;
      }
      
      if (studentsRes.ok) {
        const studentsData = await studentsRes.json();
        // Filters only Active students for accurate live metrics
        stuCount = studentsData.filter(s => s.enrollment_status === 'Active').length;
      }

      setStats({
        schoolsCount: sCount,
        studentsCount: stuCount,
        olympiadCount: 0 // Placeholder until an Olympiad table is added to DB
      });
      
      setLastSyncTime(new Date());
    } catch (error) {
      console.error("Failed to fetch dashboard stats", error);
    } finally {
      setLoading(false);
      if (isManual) {
        setTimeout(() => setIsSyncing(false), 600); // Smooth UI feedback
      }
    }
  }, []);

  useEffect(() => {
    fetchStats();
    // Auto-polls every 30 seconds to keep the dashboard live
    const interval = setInterval(() => fetchStats(false), 30000);
    return () => clearInterval(interval);
  }, [fetchStats]);

  const MetricCard = ({ title, value, subtitle, icon, colorClass, gradientClass }) => (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgb(0,0,0,0.08)] transition-all duration-500 relative overflow-hidden group hover:-translate-y-1 cursor-default">
      {/* Floating Accent Gradient */}
      <div className={`absolute -right-10 -top-10 w-32 h-32 rounded-full opacity-[0.08] blur-2xl group-hover:scale-150 group-hover:opacity-20 transition-all duration-700 ${gradientClass}`}></div>
      
      <div className="flex justify-between items-start mb-4 relative z-10">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shadow-sm transition-transform duration-300 group-hover:scale-110 ${colorClass}`}>
          {icon}
        </div>
      </div>
      
      <div className="relative z-10">
        <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1">{title}</h3>
        <p className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-1.5">
          {loading ? <span className="animate-pulse opacity-30">...</span> : value}
        </p>
        <p className="text-[10px] font-bold text-slate-500">{subtitle}</p>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 animate-fade-in font-sans">
      
      <style dangerouslySetInnerHTML={{__html: `
        .spin-slow { animation: spin 2s linear infinite; }
        @keyframes pulse-ring {
            0% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.4); }
            70% { box-shadow: 0 0 0 10px rgba(34, 197, 94, 0); }
            100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
        }
        .live-dot { animation: pulse-ring 2s infinite; }
      `}} />

      {/* ========================================================= */}
      {/* PREMIUM HERO BANNER */}
      {/* ========================================================= */}
      <div className="bg-[#030712] rounded-3xl p-6 md:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.2)] text-white relative overflow-hidden flex flex-col lg:flex-row justify-between items-start lg:items-center border border-slate-800 gap-6">
        
        {/* Animated Orbs Background */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-blue-600/30 to-emerald-500/20 rounded-full blur-[80px] transform translate-x-1/3 -translate-y-1/3 pointer-events-none"></div>
        <div className="absolute bottom-0 left-10 w-[300px] h-[300px] bg-gradient-to-br from-indigo-500/20 to-purple-600/20 rounded-full blur-[60px] pointer-events-none"></div>
        
        {/* --- TEMPORARY TEST BUTTONS FOR LANGUAGE SWITCHING --- */}
        <div className="absolute top-4 right-4 z-50 flex gap-2 bg-white/5 backdrop-blur-md p-1.5 rounded-lg border border-white/10">
            <button onClick={() => i18n.changeLanguage('en')} className="text-[10px] font-black tracking-widest uppercase bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md transition-all">EN</button>
            <button onClick={() => i18n.changeLanguage('hi')} className="text-[10px] font-black tracking-widest uppercase bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md transition-all">HI</button>
            <button onClick={() => i18n.changeLanguage('bn')} className="text-[10px] font-black tracking-widest uppercase bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md transition-all">BN</button>
        </div>

        <div className="relative z-10 max-w-3xl mt-8 lg:mt-0">
          <div className="flex flex-wrap items-center gap-3 mb-3">
              <span className="inline-flex items-center gap-2 py-1 px-3 rounded-lg bg-blue-500/10 border border-blue-400/20 text-[9px] font-black tracking-[0.2em] uppercase text-blue-300 shadow-sm backdrop-blur-sm">
                {t('master_command_center', 'Master Command Center')}
              </span>
              <span className="inline-flex items-center gap-2 py-1 px-3 rounded-lg bg-emerald-500/10 border border-emerald-400/20 text-[9px] font-black tracking-widest uppercase text-emerald-400 shadow-sm backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-dot"></span> {t('system_live', 'System Live')}
              </span>
          </div>
          
          <h2 className="text-2xl md:text-3xl xl:text-4xl font-black tracking-tight mb-3 leading-tight">
              {t('welcome_text', 'Welcome to My CFAC.')}
          </h2>
          <p className="text-slate-400 text-xs md:text-sm leading-relaxed font-medium max-w-2xl">
            {t('dashboard_description', 'Monitor real-time infrastructure, process national enrollments, audit financial collections, and oversee academic syllabus distribution across all registered branches.')}
          </p>
        </div>

        {/* Live Sync Widget */}
        <div className="relative z-10 shrink-0 w-full lg:w-auto flex flex-col items-center lg:items-end gap-2">
           <button 
                onClick={() => fetchStats(true)} 
                disabled={isSyncing}
                className="w-full lg:w-auto bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 px-5 py-3 rounded-xl text-xs font-black text-white transition-all flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
            >
                <svg className={`w-4 h-4 ${isSyncing ? 'spin-slow text-blue-400' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                {isSyncing ? t('synchronizing', 'Synchronizing...') : t('sync_live_data', 'Sync Live Data')}
           </button>
           <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest text-center lg:text-right mt-1">
               {t('last_synced', 'Last Synced')}: {lastSyncTime.toLocaleTimeString('en-IN')}
           </p>
        </div>
      </div>

      {/* ========================================================= */}
      {/* STATISTICS GRID - Updated to 3 Columns (Removed Fees)     */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <MetricCard 
          title={t('network_schools', 'Network Schools')}
          value={stats.schoolsCount} 
          subtitle={t('total_registered_branches', 'Total Registered Branches')}
          icon="🏫"
          colorClass="bg-blue-50 text-blue-600 border border-blue-100"
          gradientClass="bg-blue-500"
        />
        
        <MetricCard 
          title={t('active_students', 'Active Students')}
          value={stats.studentsCount} 
          subtitle={t('across_all_programs', 'Across all programs')}
          icon="🎓"
          colorClass="bg-indigo-50 text-indigo-600 border border-indigo-100"
          gradientClass="bg-indigo-500"
        />

        <MetricCard 
          title={t('olympiad_entries', 'Olympiad Entries')}
          value={stats.olympiadCount} 
          subtitle={t('national_art_olympiad', 'National Art Olympiad')}
          icon="🏆"
          colorClass="bg-amber-50 text-amber-600 border border-amber-100"
          gradientClass="bg-amber-500"
        />
      </div>

      {/* ========================================================= */}
      {/* FUNCTIONAL QUICK ACTIONS */}
      {/* ========================================================= */}
      <div>
        <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-xs font-black text-slate-800 tracking-widest uppercase flex items-center gap-2">
                <span className="text-lg">⚡</span> {t('quick_operations', 'Quick Operations')}
            </h3>
            <a href="/dashboard/notice-board" className="text-[10px] font-black text-blue-600 hover:text-blue-800 transition-colors uppercase tracking-widest bg-blue-50 px-3 py-1.5 rounded-md">{t('view_all_alerts', 'View All Alerts →')}</a>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          
          <a href="/dashboard/schools" className="group bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg group-hover:bg-blue-50 group-hover:border-blue-200 group-hover:scale-110 transition-all shrink-0">➕</div>
            <div className="flex-1">
                <h4 className="font-black text-xs text-slate-800 group-hover:text-blue-700 transition-colors">{t('onboard_school', 'Onboard School')}</h4>
                <p className="text-[9px] font-bold text-slate-500 mt-0.5 uppercase tracking-widest">{t('register_branch', 'Register Branch')}</p>
            </div>
          </a>

          <a href="/dashboard/students" className="group bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg group-hover:bg-indigo-50 group-hover:border-indigo-200 group-hover:scale-110 transition-all shrink-0">📝</div>
            <div className="flex-1">
                <h4 className="font-black text-xs text-slate-800 group-hover:text-indigo-700 transition-colors">{t('enrollments', 'Enrollments')}</h4>
                <p className="text-[9px] font-bold text-slate-500 mt-0.5 uppercase tracking-widest">{t('approve_students', 'Approve Students')}</p>
            </div>
          </a>

          <a href="/dashboard/notice-board" className="group bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-rose-300 transition-all flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg group-hover:bg-rose-50 group-hover:border-rose-200 group-hover:scale-110 transition-all shrink-0">📢</div>
            <div className="flex-1">
                <h4 className="font-black text-xs text-slate-800 group-hover:text-rose-700 transition-colors">{t('notice_board', 'Notice Board')}</h4>
                <p className="text-[9px] font-bold text-slate-500 mt-0.5 uppercase tracking-widest">{t('publish_alerts', 'Publish Alerts')}</p>
            </div>
          </a>

          <a href="/dashboard/school-features" className="group bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-amber-300 transition-all flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-lg group-hover:bg-amber-50 group-hover:border-amber-200 group-hover:scale-110 transition-all shrink-0">⚙️</div>
            <div className="flex-1">
                <h4 className="font-black text-xs text-slate-800 group-hover:text-amber-700 transition-colors">{t('system_settings', 'System Settings')}</h4>
                <p className="text-[9px] font-bold text-slate-500 mt-0.5 uppercase tracking-widest">{t('module_access', 'Module Access')}</p>
            </div>
          </a>

        </div>
      </div>

    </div>
  );
}