"use client";
import React, { useState } from 'react';

export default function SchoolLogin() {
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true); setError('');
        
        try {
            const res = await fetch('http://localhost:5000/api/school/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                // Securely store the school's session data and their toggle switches!
                localStorage.setItem('cfac_school_admin', JSON.stringify(data.school));
                window.location.href = '/school-portal';
            } else {
                setError(data.error || 'Login failed');
            }
        } catch (err) {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans relative overflow-hidden">
            
            {/* Background Decorations */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-200/40 rounded-full blur-3xl"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-200/40 rounded-full blur-3xl"></div>

            <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
                <div className="flex justify-center">
                    <img src="/logo m.png" alt="CFAC" className="w-24 h-24 object-contain drop-shadow-md" />
                </div>
                <h2 className="mt-6 text-center text-3xl font-black text-slate-900 tracking-tight">School Administration</h2>
                <p className="mt-2 text-center text-sm text-slate-600 font-bold uppercase tracking-widest">Partner Login Portal</p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
                <div className="bg-white py-10 px-8 shadow-2xl rounded-3xl border border-slate-100">
                    <form className="space-y-6" onSubmit={handleLogin}>
                        
                        {error && <div className="p-4 bg-red-50 text-red-700 text-sm font-bold rounded-xl border border-red-100 text-center">{error}</div>}
                        
                        <div>
                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">School Code (Username)</label>
                            <input required type="text" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="e.g. CFAC-DEL-01" className="appearance-none block w-full px-4 py-4 border border-slate-200 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono font-bold text-slate-900 text-lg uppercase transition-all" />
                        </div>

                        <div>
                            <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Secure Password</label>
                            <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="appearance-none block w-full px-4 py-4 border border-slate-200 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono font-bold text-slate-900 text-lg transition-all" />
                        </div>

                        <button type="submit" disabled={loading} className="w-full flex justify-center py-4 px-4 border border-transparent rounded-xl shadow-lg text-sm font-black text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-transform transform hover:-translate-y-0.5 disabled:opacity-50">
                            {loading ? 'Authenticating...' : 'Secure Login ➔'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}