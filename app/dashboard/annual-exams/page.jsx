"use client";
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MdOutlineDomain, 
  MdOutlineAssignmentLate, 
  MdOutlineBadge, 
  MdOutlineFactCheck,
  MdAddBox,
  MdPersonAddAlt1,
  MdArrowForwardIos,
  MdFolderZip
} from 'react-icons/md';

export default function AnnualExamsDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState('2026'); 
  
  const [stats, setStats] = useState({
    upcomingExams: 0,
    completedCenters: 0,
    totalExaminers: 0,
    activeTasks: 0
  });

  useEffect(() => {
    fetchDashboardStats();
  }, [session]);

  const fetchDashboardStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/exam-ops/stats?session=${session}`);
      if (res.ok) {
          const data = await res.json();
          setStats(data);
      } else {
          setStats({ upcomingExams: 12, completedCenters: 4, totalExaminers: 45, activeTasks: 8 });
      }
    } catch (err) {
      console.error("Failed to load dashboard stats", err);
      setStats({ upcomingExams: 12, completedCenters: 4, totalExaminers: 45, activeTasks: 8 });
    } finally {
      setLoading(false);
    }
  };

  // Redesigned Metric Card for an Enterprise Software Look
  const MetricCard = ({ title, value, subtitle, icon, iconColor, bgSoft }) => (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col group cursor-default">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl ${bgSoft} ${iconColor} border border-white/50 shadow-sm group-hover:scale-105 transition-transform duration-300`}>
          {icon}
        </div>
      </div>
      <div>
        <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">{title}</h3>
        <p className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1.5">
            {loading ? <span className="animate-pulse text-slate-300">...</span> : value}
        </p>
        <p className="text-xs font-semibold text-slate-500">{subtitle}</p>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full font-sans animate-fade-in bg-[#f8fafc] absolute inset-0 overflow-hidden">
      
      {/* EDGE-TO-EDGE PINNED HEADER */}
      <div className="px-5 py-4 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0 z-10 shadow-sm">
        <div>
            <h1 className="text-lg font-black text-slate-900 tracking-tight leading-none">Annual Operations Command</h1>
            <p className="text-xs font-semibold text-slate-500 mt-1">Monitor scheduled centers, examiner allocations, and task progress.</p>
        </div>
        
        {/* Interactive Session Selector */}
        <div className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-3 hover:border-blue-300 transition-colors cursor-pointer focus-within:ring-2 focus-within:ring-blue-500/20">
            <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">Session</span>
            <div className="h-4 w-px bg-slate-200"></div>
            <select 
                value={session}
                onChange={(e) => setSession(e.target.value)}
                className="text-sm font-bold text-slate-800 bg-transparent outline-none cursor-pointer pr-5 appearance-none"
                style={{ background: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E") no-repeat right center` }}
            >
                <option value="2028">2028</option>
                <option value="2027">2027</option>
                <option value="2026">2026</option>
            </select>
        </div>
      </div>

      {/* SCROLLABLE CONTENT AREA */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 custom-scrollbar flex flex-col">
        <div className="max-w-[1600px] mx-auto w-full flex-1 flex flex-col">
            
            {/* STATS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 mb-5 shrink-0">
                <MetricCard 
                    title="Upcoming Exams" 
                    value={stats.upcomingExams} 
                    subtitle="Scheduled & pending centers" 
                    icon={<MdOutlineDomain />} 
                    iconColor="text-blue-600"
                    bgSoft="bg-blue-50 border-blue-100"
                />
                <MetricCard 
                    title="Active Workflows" 
                    value={stats.activeTasks} 
                    subtitle="Mandatory tasks configured" 
                    icon={<MdOutlineAssignmentLate />} 
                    iconColor="text-amber-600"
                    bgSoft="bg-amber-50 border-amber-100"
                />
                <MetricCard 
                    title="Active Examiners" 
                    value={stats.totalExaminers} 
                    subtitle="Registered in active roster" 
                    icon={<MdOutlineBadge />} 
                    iconColor="text-indigo-600"
                    bgSoft="bg-indigo-50 border-indigo-100"
                />
                <MetricCard 
                    title="Completed Centers" 
                    value={stats.completedCenters} 
                    subtitle="Exams successfully finished" 
                    icon={<MdOutlineFactCheck />} 
                    iconColor="text-emerald-600"
                    bgSoft="bg-emerald-50 border-emerald-100"
                />
            </div>

            {/* QUICK ACTIONS & SYSTEM STATUS (NOW STRETCHES TO FILL HEIGHT) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-[300px]">
                
                {/* Left Column: Quick Actions */}
                <div className="lg:col-span-8 bg-white rounded-xl p-5 md:p-6 border border-slate-200 shadow-sm flex flex-col h-full">
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-5 border-b border-slate-100 pb-3 shrink-0">
                        Operational Shortcuts
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
                        <button 
                            onClick={() => router.push('/dashboard/annual-exams/schedule')}
                            className="bg-slate-50 p-5 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-white transition-all text-left flex flex-col gap-3 group shadow-sm hover:shadow-md h-full"
                        >
                            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-blue-600 text-xl shadow-sm">
                                <MdAddBox />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-sm flex items-center justify-between">
                                    Schedule Center <MdArrowForwardIos className="text-[10px] text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-5px] group-hover:translate-x-0" />
                                </h4>
                                <p className="text-xs font-medium text-slate-500 mt-1.5 leading-relaxed">Assign execution dates for upcoming school exams.</p>
                            </div>
                        </button>
                        
                        <button 
                            onClick={() => router.push('/dashboard/annual-exams/examiners')}
                            className="bg-slate-50 p-5 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-white transition-all text-left flex flex-col gap-3 group shadow-sm hover:shadow-md h-full"
                        >
                            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600 text-xl shadow-sm">
                                <MdPersonAddAlt1 />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-sm flex items-center justify-between">
                                    Allocate Examiners <MdArrowForwardIos className="text-[10px] text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-5px] group-hover:translate-x-0" />
                                </h4>
                                <p className="text-xs font-medium text-slate-500 mt-1.5 leading-relaxed">Assign duty rosters to registered exam invigilators.</p>
                            </div>
                        </button>

                        <button 
                            onClick={() => router.push('/dashboard/annual-exams/documents')}
                            className="bg-slate-50 p-5 rounded-lg border border-slate-200 hover:border-amber-300 hover:bg-white transition-all text-left flex flex-col gap-3 group shadow-sm hover:shadow-md h-full"
                        >
                            <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-amber-600 text-xl shadow-sm">
                                <MdFolderZip />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-900 text-sm flex items-center justify-between">
                                    Document Vault <MdArrowForwardIos className="text-[10px] text-amber-500 opacity-0 group-hover:opacity-100 transition-opacity translate-x-[-5px] group-hover:translate-x-0" />
                                </h4>
                                <p className="text-xs font-medium text-slate-500 mt-1.5 leading-relaxed">Distribute papers and collect center documents.</p>
                            </div>
                        </button>
                    </div>
                </div>

                {/* Right Column: Status */}
                <div className="lg:col-span-4 bg-white rounded-xl p-5 md:p-6 border border-slate-200 shadow-sm flex flex-col h-full">
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-5 flex items-center gap-2 border-b border-slate-100 pb-3 shrink-0">
                        <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        System Telemetry
                    </h3>
                    
                    <div className="space-y-3 flex-1">
                        <div className="flex items-center gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50 transition-colors hover:bg-white">
                            <div className="w-8 h-8 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 font-black text-[10px]">
                                OK
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 leading-none">Database Connection</p>
                                <p className="text-[10px] text-emerald-600 mt-1 font-bold uppercase tracking-widest leading-none">Synchronized</p>
                            </div>
                        </div>
                        
                        <div className="flex items-center gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50 transition-colors hover:bg-white">
                            <div className="w-8 h-8 rounded-md border border-blue-200 bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 font-black text-xs font-mono">
                                {stats.upcomingExams + stats.completedCenters}
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 leading-none">Exam Centers Loaded</p>
                                <p className="text-[10px] text-slate-500 mt-1 font-bold uppercase tracking-widest leading-none">Records Secured</p>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
      </div>
    </div>
  );
}