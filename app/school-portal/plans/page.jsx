"use client";
import React, { useState } from 'react';

export default function FeesPlanPage() {
    const [billingCycle, setBillingCycle] = useState('annual');

    return (
        <div className="min-h-screen bg-slate-50 font-sans pb-20 selection:bg-blue-200">
            
            <style dangerouslySetInnerHTML={{__html: `
                @keyframes float { 0% { transform: translateY(0px); } 50% { transform: translateY(-10px); } 100% { transform: translateY(0px); } }
                .animate-float { animation: float 6s ease-in-out infinite; }
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
            `}} />

            {/* HEADER SECTION */}
            <div className="bg-[#0f172a] text-white pt-20 pb-32 px-4 text-center relative overflow-hidden">
                <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-[800px] h-[400px] bg-blue-600/20 rounded-full blur-[100px] pointer-events-none"></div>
                <div className="relative z-10 max-w-3xl mx-auto">
                    <p className="text-blue-400 font-black uppercase tracking-widest text-sm mb-4">CFAC Institutional Partnership</p>
                    <h1 className="text-4xl md:text-6xl font-black tracking-tight mb-6 leading-tight">Choose the right pathway for your institution.</h1>
                    <p className="text-slate-400 text-lg md:text-xl font-medium leading-relaxed">
                        From traditional certification to complete digital transformation. Upgrade your academy, automate your administration, and give your students a world-class experience.
                    </p>
                </div>
            </div>

            {/* PRICING CARDS GRID */}
            <div className="max-w-7xl mx-auto px-4 -mt-20 relative z-20">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
                    
                    {/* TIER 1: FOUNDATION */}
                    <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden flex flex-col hover:-translate-y-2 transition-transform duration-300">
                        <div className="p-8 border-b border-slate-100 bg-slate-50/50">
                            <h3 className="text-2xl font-black text-slate-900">Foundation Plan</h3>
                            <p className="text-slate-500 text-sm mt-2 font-medium h-10">Perfect for small centers focused strictly on traditional exam & certification.</p>
                            <div className="mt-6 flex items-baseline gap-1">
                                <span className="text-4xl font-black text-slate-900">₹150</span>
                                <span className="text-slate-500 font-bold">/student</span>
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Billed Annually</p>
                        </div>
                        <div className="p-8 flex-1 bg-white">
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Core Academics Included</p>
                            <ul className="space-y-4 mb-8">
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-blue-500">✓</span> NEP 2020 Aligned Syllabus</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-blue-500">✓</span> Annual Standardized Assessments</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-blue-500">✓</span> Hard Copy Admit Card & Marksheet</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-blue-500">✓</span> Soft Copy Theory Notes & Syllabus</li>
                            </ul>
                            
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Events & Branding</p>
                            <ul className="space-y-4">
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-blue-500">✓</span> 1 "Admission Open" Social Post/Year</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-blue-500">✓</span> Shiromani Samman Nomination</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-500"><span className="text-slate-300">✓</span> Convocation (Teachers Only)</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-500"><span className="text-slate-300">✓</span> Art Olympiad (₹200 Entry Fee)</li>
                            </ul>
                        </div>
                    </div>

                    {/* TIER 2: GROWTH */}
                    <div className="bg-white rounded-3xl shadow-xl border-[3px] border-blue-500 overflow-hidden flex flex-col hover:-translate-y-2 transition-transform duration-300 relative scale-100 md:scale-105 z-10">
                        <div className="absolute top-0 inset-x-0 bg-blue-500 text-white text-[10px] font-black uppercase tracking-widest text-center py-1.5 shadow-sm">Most Popular for Growing Schools</div>
                        <div className="p-8 border-b border-blue-50 bg-gradient-to-b from-blue-50/50 to-white mt-4">
                            <h3 className="text-2xl font-black text-blue-900">Growth Plan</h3>
                            <p className="text-slate-500 text-sm mt-2 font-medium h-10">For emerging schools needing digital tools to professionalize their administration.</p>
                            <div className="mt-6 flex items-baseline gap-1">
                                <span className="text-4xl font-black text-blue-600">₹300</span>
                                <span className="text-slate-500 font-bold">/student</span>
                            </div>
                            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mt-1">Billed Annually</p>
                        </div>
                        <div className="p-8 flex-1 bg-white">
                            <p className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4">Everything in Foundation, plus:</p>
                            <ul className="space-y-4 mb-8">
                                <li className="flex gap-3 text-sm font-bold text-slate-800"><span className="text-emerald-500">✦</span> Lesson Plan Access (Teachers Only)</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-800"><span className="text-emerald-500">✦</span> 1 Free Marksheet/Admit Correction</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-800"><span className="text-emerald-500">✦</span> Soft Copy Fee Cards & Admission Forms</li>
                            </ul>
                            
                            <p className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4">Digital ERP Access <span className="text-slate-400 lowercase font-medium">(Unlocks at 25+ Std)</span></p>
                            <ul className="space-y-4 mb-8">
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500">✓</span> Basic School Management Portal</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500">✓</span> Digital Student Profiles</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500">✓</span> Dedicated Teacher Logins</li>
                            </ul>

                            <p className="text-xs font-black text-blue-500 uppercase tracking-widest mb-4">Upgraded Opportunities</p>
                            <ul className="space-y-4">
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500">✓</span> Convocation (Teachers + Top 5 Students)</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500">✓</span> Art Olympiad (Discounted ₹60 Entry Fee)*<br/><span className="text-[10px] text-slate-400 font-normal leading-tight block mt-1">*Minimum 30 students required for discount.</span></li>
                            </ul>
                        </div>
                    </div>

                    {/* TIER 3: VISIONARY */}
                    <div className="bg-slate-900 rounded-3xl shadow-2xl border border-slate-700 overflow-hidden flex flex-col hover:-translate-y-2 transition-transform duration-300 relative text-white">
                        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500 opacity-20 rounded-full blur-[50px] pointer-events-none"></div>
                        <div className="p-8 border-b border-slate-800 bg-slate-800/30">
                            <h3 className="text-2xl font-black text-emerald-400 drop-shadow-sm">Visionary Plan</h3>
                            <p className="text-slate-300 text-sm mt-2 font-medium h-10">A complete upgrade. Full enterprise ERP, brand transformation, and zero-hassle admin.</p>
                            <div className="mt-6 flex items-baseline gap-1">
                                <span className="text-4xl font-black text-white">₹500</span>
                                <span className="text-slate-400 font-bold">/student</span>
                            </div>
                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-1">Billed Annually</p>
                        </div>
                        <div className="p-8 flex-1 bg-slate-900 relative z-10">
                            <p className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-4">Everything in Growth, plus:</p>
                            <ul className="space-y-4 mb-8">
                                <li className="flex gap-3 text-sm font-bold text-slate-100"><span className="text-emerald-400">🔥</span> Lesson Plans for Both Teachers & Students</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-100"><span className="text-emerald-400">🔥</span> 3 Free Marksheet/Admit Corrections</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-100"><span className="text-emerald-400">🔥</span> Hard Copy Custom Admission Forms</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-100"><span className="text-emerald-400">🔥</span> Custom Hard Copy Signboards & Leaflets</li>
                            </ul>
                            
                            <p className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-4">Full Enterprise ERP <span className="text-slate-400 lowercase font-medium">(Unlocks at 35+ Std)</span></p>
                            <ul className="space-y-4 mb-8">
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Automated Fees Management & Gateway</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Online Admissions & ID Card Generator</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Staff & Inventory Management</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Student Homework & Assignment App</li>
                            </ul>

                            <p className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-4">Elite Branding & Perks</p>
                            <ul className="space-y-4">
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> 2 Customized Social Media Posts / Month</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Special Feature on CFAC National Website</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Free Legal & Gov. Grant Consultancy</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Convocation Access for ALL Students</li>
                                <li className="flex gap-3 text-sm font-bold text-slate-200"><span className="text-emerald-400">✓</span> Art Olympiad (₹60 Entry Fee - No Min. Req)</li>
                            </ul>
                        </div>
                    </div>

                </div>
            </div>

            {/* INSTITUTIONAL EXCELLENCE WAIVER BANNER */}
            <div className="max-w-5xl mx-auto px-4 mt-16">
                <div className="bg-gradient-to-r from-emerald-900 to-teal-900 rounded-3xl p-8 md:p-10 shadow-2xl text-white relative overflow-hidden border border-emerald-700/50">
                    <div className="absolute right-0 bottom-0 text-[150px] opacity-10 transform translate-x-10 translate-y-10 pointer-events-none">🏆</div>
                    <div className="flex flex-col md:flex-row gap-8 items-center relative z-10">
                        <div className="shrink-0 w-20 h-20 bg-emerald-500/20 border border-emerald-400/30 rounded-2xl flex items-center justify-center text-4xl shadow-inner">
                            🎁
                        </div>
                        <div className="flex-1 text-center md:text-left">
                            <p className="text-emerald-400 font-black uppercase tracking-widest text-xs mb-2">Exclusive to the Visionary (₹500) Plan</p>
                            <h3 className="text-2xl md:text-3xl font-black tracking-tight mb-3">The "Institutional Excellence" Waiver</h3>
                            <p className="text-emerald-50 text-sm md:text-base leading-relaxed max-w-2xl font-medium">
                                We invest in academies that invest in Art. If your institution successfully enrolls <strong className="text-white font-black bg-emerald-800/50 px-2 py-0.5 rounded">50 or more students</strong> in a single academic year under the Visionary Plan, CFAC will <strong className="text-emerald-300">waive 100% of your Annual Registration Renewal Fee (₹1,000/-)</strong> for the subsequent year!
                            </p>
                        </div>
                        <div className="shrink-0 w-full md:w-auto">
                            <button className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-black px-8 py-4 rounded-xl shadow-lg transition-transform active:scale-95 whitespace-nowrap">
                                Claim the Visionary Plan
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* FAQ / TRUST SECTION */}
            <div className="max-w-4xl mx-auto px-4 mt-20 text-center">
                <h3 className="text-2xl font-black text-slate-900 mb-8">Why partner with CFAC?</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="text-3xl mb-3">🎓</div>
                        <h4 className="font-black text-slate-800 mb-2">NEP 2020 Compliant</h4>
                        <p className="text-xs text-slate-500 font-medium">All our curriculums in Visual Art, Dance, Music, and Drama strictly follow the latest national education frameworks.</p>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="text-3xl mb-3">💻</div>
                        <h4 className="font-black text-slate-800 mb-2">Enterprise Technology</h4>
                        <p className="text-xs text-slate-500 font-medium">Stop using messy spreadsheets. Our customized ERP handles fees, admissions, and reports automatically.</p>
                    </div>
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                        <div className="text-3xl mb-3">🚀</div>
                        <h4 className="font-black text-slate-800 mb-2">National Exposure</h4>
                        <p className="text-xs text-slate-500 font-medium">Through the CFAC Marketplace, Shiromani Samman, and our social networks, your school gets nationwide visibility.</p>
                    </div>
                </div>
            </div>

        </div>
    );
}