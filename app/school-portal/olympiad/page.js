"use client";
import React, { useEffect, useState } from 'react';

export default function OlympiadComingSoon() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return (
        <div className="w-full max-w-5xl mx-auto pb-4 md:pb-8 animate-fade-in">
            
            <div className="bg-white rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-200 overflow-hidden relative">
                
                {/* --- PREMIUM HERO BANNER --- */}
                <div className="relative bg-[#0a0f1c] px-6 py-16 md:py-20 text-center overflow-hidden">
                    {/* Glowing Mesh Background Elements */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-900/40 via-[#0a0f1c] to-[#0a0f1c] pointer-events-none"></div>
                    <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/30 rounded-full mix-blend-screen filter blur-[100px] animate-pulse"></div>
                    <div className="absolute top-1/2 -right-32 w-96 h-96 bg-purple-600/20 rounded-full mix-blend-screen filter blur-[100px]" style={{ animationDelay: '2s' }}></div>

                    <div className="relative z-10 flex flex-col items-center">
                        <div className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-b from-slate-700/50 to-slate-800/50 backdrop-blur-xl border border-white/10 rounded-3xl flex items-center justify-center mb-6 shadow-2xl transform transition-transform hover:scale-105 duration-500">
                            <span className="text-5xl md:text-6xl drop-shadow-lg">🏆</span>
                        </div>
                        
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-900/30 border border-blue-500/30 backdrop-blur-md mb-8">
                            <span className="relative flex h-2.5 w-2.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                            </span>
                            <span className="text-[10px] md:text-xs font-black text-blue-200 uppercase tracking-[0.2em]">Major Update Incoming</span>
                        </div>

                        {/* Improved Text Hierarchy */}
                        <div className="text-blue-300/80 font-black tracking-[0.2em] uppercase text-sm md:text-base mb-2 md:mb-1">
                            CFAC National
                        </div>
                        <h1 className="text-5xl md:text-7xl font-black text-white tracking-tight mb-5 leading-tight">
                            Art Olympiad <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-400 to-amber-500">2026</span>
                        </h1>
                        <p className="text-base md:text-xl font-medium text-slate-300 max-w-2xl mx-auto leading-relaxed px-4">
                            The ultimate art competition management portal is almost here.
                        </p>
                    </div>
                </div>

                {/* --- CONTENT & FEATURES TEASER --- */}
                <div className="p-6 md:p-12 bg-white relative">
                    <div className="text-center max-w-3xl mx-auto mb-10 md:mb-14">
                        <h2 className="text-2xl md:text-3xl font-black text-slate-800 mb-4 tracking-tight">
                            A Massive Ecosystem, Beautifully Simplified.
                        </h2>
                        <p className="text-slate-500 font-medium md:text-lg leading-relaxed">
                            We are building a vast, interconnected software suite directly into your executive dashboard. Managing thousands of participants will soon be as easy as a few clicks. Get ready for a seamless, automated, and powerful Olympiad experience.
                        </p>
                    </div>

                    {/* Updated Features Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 max-w-4xl mx-auto">
                        
                        {/* Feature Card 1 */}
                        <div className="p-6 md:p-8 rounded-[1.5rem] bg-white border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:border-blue-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                            <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-3xl mb-5 group-hover:scale-110 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300 shadow-sm">⚡</div>
                            <h3 className="text-xl font-black text-slate-800 mb-2">Lightning Fast Enrollments</h3>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed">Bulk upload and register hundreds of students instantly without manual data entry bottlenecks.</p>
                        </div>

                        {/* Feature Card 2 (NEW) */}
                        <div className="p-6 md:p-8 rounded-[1.5rem] bg-white border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:border-emerald-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center text-3xl mb-5 group-hover:scale-110 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300 shadow-sm">💳</div>
                            <h3 className="text-xl font-black text-slate-800 mb-2">Secure Fee Collections</h3>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed">Integrated payment gateways to seamlessly track, manage, and reconcile Olympiad registration fees with zero hassle.</p>
                        </div>

                        {/* Feature Card 3 (Fixed Typo) */}
                        <div className="p-6 md:p-8 rounded-[1.5rem] bg-white border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:border-purple-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                            <div className="w-14 h-14 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center text-3xl mb-5 group-hover:scale-110 group-hover:bg-purple-600 group-hover:text-white transition-all duration-300 shadow-sm">📊</div>
                            <h3 className="text-xl font-black text-slate-800 mb-2">Real-Time Leaderboards</h3>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed">Track zone-wise performance, manage judging criteria, and publish results instantly with stunning analytics.</p>
                        </div>

                        {/* Feature Card 4 (NEW) */}
                        <div className="p-6 md:p-8 rounded-[1.5rem] bg-white border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:border-amber-200 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
                            <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center text-3xl mb-5 group-hover:scale-110 group-hover:bg-amber-500 group-hover:text-white transition-all duration-300 shadow-sm">📦</div>
                            <h3 className="text-xl font-black text-slate-800 mb-2">Manage Awards & Logistics</h3>
                            <p className="text-sm text-slate-500 font-medium leading-relaxed">Effortlessly manage inventory, shipping details, and distribution of medals and trophies to participating zones.</p>
                        </div>

                    </div>

                    {/* "Much More" Teaser */}
                    <div className="mt-8 flex justify-center">
                        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-600 shadow-sm">
                            <span className="text-xl animate-bounce">✨</span> 
                            Plus automated admit cards, certifications, and much more...
                        </div>
                    </div>

                    {/* Progress Bar Footer (Spacing adjusted) */}
                    <div className="mt-12 md:mt-16 max-w-md mx-auto text-center">
                        <div className="flex justify-between items-end mb-2 px-1">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Portal Assembly</span>
                            <span className="text-xs font-black text-blue-600 uppercase tracking-wider">Preparing Modules...</span>
                        </div>
                        <div className="w-full h-2 md:h-3 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                            <div className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-600 w-full rounded-full animate-[shimmer_2s_infinite] bg-[length:200%_100%]"></div>
                        </div>
                    </div>

                </div>
            </div>

            <style dangerouslySetInnerHTML={{__html: `
                @keyframes shimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }
                .animate-fade-in { animation: fadeIn 0.5s ease-out forwards; }
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}} />
        </div>
    );
}