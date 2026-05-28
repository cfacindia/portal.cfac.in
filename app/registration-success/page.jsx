"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { FaCheckCircle, FaHome } from 'react-icons/fa';

export default function RegistrationSuccess() {
    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden font-sans flex items-center justify-center p-4">
            {/* Aurora Background */}
            <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-400/20 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '8s' }}></div>
                <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[50%] bg-emerald-400/10 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '10s' }}></div>
            </div>

            <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                transition={{ type: "spring", stiffness: 200, damping: 20 }}
                className="relative z-10 bg-white/80 backdrop-blur-2xl border border-white/80 rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] p-10 max-w-lg w-full text-center"
            >
                <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-5xl text-white mx-auto mb-6 shadow-lg shadow-teal-200">
                    <FaCheckCircle />
                </div>
                
                <h1 className="text-3xl font-black text-slate-800 mb-2 tracking-tight">Application Submitted!</h1>
                <p className="text-slate-500 font-medium mb-8 leading-relaxed">
                    Thank you for applying to join the CFAC Network. Your application is now securely logged and is <span className="text-indigo-600 font-bold">Under Verification</span>.
                </p>

                <div className="bg-slate-50 border border-slate-100 rounded-xl p-5 mb-8 text-left">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-3">What happens next?</h3>
                    <ul className="space-y-3 text-sm text-slate-600 font-medium">
                        <li className="flex gap-3"><span className="text-emerald-500">1.</span> You will receive an acknowledgment email shortly.</li>
                        <li className="flex gap-3"><span className="text-emerald-500">2.</span> Our administration will review your submitted KYC and institutional details.</li>
                        <li className="flex gap-3"><span className="text-emerald-500">3.</span> Upon approval, your official CFAC Certificate and Dashboard credentials will be emailed to you.</li>
                    </ul>
                </div>

                <a href="https://cfac.in" className="inline-flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-8 py-3 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95">
                    <FaHome /> Return to Homepage
                </a>
            </motion.div>
        </div>
    );
}