"use client";
import React, { useState, useEffect } from 'react';

export default function TeacherDashboard() {
    const [teacher, setTeacher] = useState(null);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_teacher');
        if (stored) {
            setTeacher(JSON.parse(stored));
        }
    }, []);

    if (!teacher) return null;

    const firstName = teacher.name ? teacher.name.split(' ')[0] : 'Teacher';
    const courses = teacher.assigned_courses || [];

    return (
        <div className="space-y-8 animate-fade-in">
            
            <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-[2rem] p-8 md:p-10 shadow-xl text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
                <div className="relative z-10">
                    <p className="text-blue-300 font-bold uppercase tracking-widest text-xs mb-2">Workspace Dashboard</p>
                    <h2 className="text-3xl md:text-4xl font-black tracking-tight">Welcome, {firstName}! 👨‍🏫</h2>
                    <p className="text-blue-100 mt-2 font-medium">You are logged into the secure portal for {teacher.school_name}.</p>
                </div>
            </div>

            <div>
                <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <span className="text-2xl">🎯</span> Your Assigned Courses
                </h3>
                
                {courses.length === 0 ? (
                    <div className="bg-amber-50 p-8 rounded-3xl border border-amber-200 text-center text-amber-800">
                        <span className="text-4xl mb-3 block">⚠️</span>
                        <h4 className="text-lg font-black">No Courses Assigned</h4>
                        <p className="text-sm font-medium mt-1">Please ask your School Administrator to assign classes to your profile.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {courses.map((course, idx) => (
                            <div key={idx} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-md transition-all flex items-center gap-4">
                                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center text-xl font-black shrink-0">
                                    📚
                                </div>
                                <div>
                                    <p className="font-black text-slate-900">{course}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Assignment</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm text-center">
                <span className="text-4xl block mb-3">🚀</span>
                <h4 className="text-lg font-black text-slate-800">Ready to teach?</h4>
                <p className="text-sm font-medium text-slate-500 mt-1 mb-4">Use the menu on the left to upload lesson plans, share study materials in the download hub, or check the notice board.</p>
            </div>

        </div>
    );
}