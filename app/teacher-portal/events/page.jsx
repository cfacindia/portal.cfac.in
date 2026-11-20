"use client";
import React, { useState, useEffect } from 'react';

export default function TeacherEvents() {
    const [teacher, setTeacher] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_teacher');
        if (!stored) return;
        const parsed = JSON.parse(stored);
        setTeacher(parsed);
        fetchEvents(parsed.school_code);
    }, []);

    const fetchEvents = async (schoolCode) => {
        try {
            const res = await fetch(`http://localhost:5000/api/events/school/${schoolCode}`);
            if (res.ok) {
                // Filter to only show Active events to teachers
                const allEvents = await res.json();
                setEvents(allEvents.filter(e => e.status === 'Active'));
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-20 text-center text-blue-600 font-bold animate-pulse">Loading Events...</div>;

    return (
        <div className="space-y-6 animate-fade-in pb-12 font-sans">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">🗓️</span> News & Events
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Upcoming campus events, holidays, and art exhibitions.</p>
                </div>
            </div>

            {events.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 shadow-sm">
                    <span className="text-5xl block mb-3 opacity-50">📅</span>
                    <p className="font-bold">No upcoming events scheduled.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {events.map(event => (
                        <div key={event.id} className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-full group hover:shadow-md transition-shadow">
                            
                            <div className="h-48 bg-slate-100 relative overflow-hidden shrink-0">
                                {event.image_url ? (
                                    <img src={`http://localhost:5000/api${event.image_url}`} alt={event.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-6xl opacity-20">🎨</div>
                                )}
                                
                                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-xl shadow-sm text-center min-w-[60px]">
                                    <p className="text-xs font-black text-slate-500 uppercase leading-none">{new Date(event.start_date).toLocaleDateString('en-IN', {month:'short'})}</p>
                                    <p className="text-xl font-black text-slate-900 mt-0.5 leading-none">{new Date(event.start_date).toLocaleDateString('en-IN', {day:'2-digit'})}</p>
                                </div>
                            </div>
                            
                            <div className="p-6 flex flex-col flex-1">
                                <div className="flex items-center gap-2 mb-3">
                                    <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest border shadow-sm ${event.publisher === 'CFAC' ? 'bg-blue-600 text-white border-blue-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                        {event.publisher === 'CFAC' ? 'CFAC HQ' : 'School Admin'}
                                    </span>
                                </div>
                                <h3 className="font-black text-xl text-slate-900 mb-3 leading-tight">{event.title}</h3>
                                <p className="text-sm text-slate-600 font-medium leading-relaxed mb-6 flex-1 line-clamp-3">{event.description}</p>
                                
                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-2 mt-auto">
                                    {event.venue && (
                                        <div className="flex gap-2 items-start text-xs font-bold text-slate-700">
                                            <span className="shrink-0 text-slate-400">📍</span>
                                            <span>{event.venue}</span>
                                        </div>
                                    )}
                                    {event.time && (
                                        <div className="flex gap-2 items-start text-xs font-bold text-slate-700">
                                            <span className="shrink-0 text-slate-400">⏰</span>
                                            <span>{event.time}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}