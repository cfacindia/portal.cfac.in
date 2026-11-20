"use client";
import React, { useState, useEffect } from 'react';

export default function TeacherNotices() {
    const [teacher, setTeacher] = useState(null);
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_teacher');
        if (!stored) return;
        const parsed = JSON.parse(stored);
        setTeacher(parsed);
        fetchNotices(parsed.school_code);
    }, []);

    const fetchNotices = async (schoolCode) => {
        try {
            // Note: We use audience=Teachers to ensure they only see general/teacher notices
            const res = await fetch(`http://localhost:5000/api/notices/school/${schoolCode}?audience=Teachers`);
            if (res.ok) {
                setNotices(await res.json());
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-20 text-center text-blue-600 font-bold animate-pulse">Loading Notice Board...</div>;

    return (
        <div className="space-y-6 animate-fade-in pb-12 font-sans">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">📌</span> Campus Notice Board
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Official announcements and updates from CFAC and your School Administration.</p>
                </div>
            </div>

            {notices.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 shadow-sm">
                    <span className="text-5xl block mb-3 opacity-50">📭</span>
                    <p className="font-bold">No notices have been published.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {notices.map(notice => (
                        <div key={notice.id} className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-all flex flex-col relative overflow-hidden">
                            {notice.priority === 'High' && <div className="absolute top-0 left-0 w-full h-1.5 bg-red-500"></div>}
                            
                            <div className="flex justify-between items-start mb-4 mt-2">
                                <span className={`text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-widest border shadow-sm ${notice.publisher === 'CFAC' ? 'bg-blue-600 text-white border-blue-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                    {notice.publisher === 'CFAC' ? 'CFAC HQ' : 'School Admin'}
                                </span>
                                <span className="text-xs font-bold text-slate-400">
                                    {new Date(notice.created_at).toLocaleDateString('en-IN', {day:'numeric', month:'short'})}
                                </span>
                            </div>
                            
                            <h3 className="font-black text-lg text-slate-900 mb-3">{notice.title}</h3>
                            <p className="text-sm text-slate-600 font-medium leading-relaxed whitespace-pre-wrap flex-1">{notice.content}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}