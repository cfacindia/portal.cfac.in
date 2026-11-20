"use client";
import React, { useState, useEffect } from 'react';

export default function TeacherLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_teacher');
        if (stored) {
            window.location.href = '/teacher-portal';
        }
    }, []);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('http://localhost:5000/api/teacher/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (res.ok) {
                // Stores the exact features_config belonging to their school!
                localStorage.setItem('cfac_teacher', JSON.stringify(data.teacher));
                window.location.href = '/teacher-portal';
            } else {
                setError(data.error || 'Login failed. Please check credentials.');
            }
        } catch (err) {
            setError('Network error. Unable to connect to the server.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4 font-sans selection:bg-blue-200">
            <div className="max-w-md w-full space-y-8 bg-white p-8 md:p-10 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
                
                <div className="text-center">
                    <div className="w-20 h-20 bg-slate-50 rounded-full mx-auto flex items-center justify-center border border-slate-100 shadow-sm mb-4 p-2">
                        <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">Teacher Portal</h2>
                    <p className="mt-2 text-sm font-medium text-slate-500">Access lesson plans, resources, and campus updates.</p>
                </div>

                {error && (
                    <div className="bg-red-50 border border-red-200 text-red-600 text-sm font-bold p-4 rounded-xl text-center flex items-center justify-center gap-2 animate-fade-in">
                        <span>⚠️</span> {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                        <input 
                            type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                            className="w-full mt-1.5 p-4 border border-slate-200 bg-slate-50 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none"
                            placeholder="teacher@school.com"
                        />
                    </div>
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Password</label>
                        <input 
                            type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                            className="w-full mt-1.5 p-4 border border-slate-200 bg-slate-50 rounded-xl font-mono font-bold text-blue-600 focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all outline-none tracking-widest"
                            placeholder="••••••••"
                        />
                    </div>

                    <button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 disabled:opacity-50 mt-4 text-sm tracking-wide">
                        {loading ? 'Authenticating...' : 'Secure Login'}
                    </button>
                </form>

                <p className="text-center text-xs font-bold text-slate-400 mt-6 pt-6 border-t border-slate-100">
                    Protected by CFAC National ERP
                </p>
            </div>
        </div>
    );
}