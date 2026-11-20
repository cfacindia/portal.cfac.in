"use client";
import React, { useState, useEffect } from 'react';

export default function TeacherDownloads() {
    const [teacher, setTeacher] = useState(null);
    const [downloads, setDownloads] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_teacher');
        if (!stored) return;
        const parsed = JSON.parse(stored);
        setTeacher(parsed);
        fetchDownloads(parsed);
    }, []);

    // =======================================================================
    // 1. IMPROVED OMNI-PARSER (Handles JSON arrays and comma strings safely)
    // =======================================================================
    const cleanArrayString = (raw) => {
        if (!raw) return ['ALL'];
        if (typeof raw === 'string') {
            try {
                let parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) return parsed.map(s => String(s).toUpperCase().trim());
            } catch (e) {}
            // Fallback for messy comma-separated strings
            let str = String(raw).toUpperCase().replace(/[\[\]"']/g, ''); 
            return str.split(',').map(s => s.trim()).filter(Boolean);
        }
        if (Array.isArray(raw)) return raw.map(s => String(s).toUpperCase().trim());
        return ['ALL'];
    };

    // =======================================================================
    // 2. STRICT COURSE NORMALIZER (Prevents false matches)
    // =======================================================================
    const normalizeCourseName = (courseStr) => {
        if (!courseStr) return '';
        let str = String(courseStr).toUpperCase().trim();
        // Remove prefixes so "Art & Craft - 1st Year" and "1st Year" become exactly the same
        str = str.replace('ART & CRAFT -', '').replace('ART & CRAFT', '').trim();
        if (str.startsWith('-')) str = str.substring(1).trim(); // Remove lingering hyphens
        return str;
    };

    // =======================================================================
    // 3. THE STRICT FILTER ENGINE
    // =======================================================================
    const fetchDownloads = async (teacherData) => {
        try {
            const res = await fetch('http://localhost:5000/api/downloads');
            if (res.ok) {
                const allDocs = await res.json();
                
                // Extract teacher's courses and school
                const rawTeacherCourses = cleanArrayString(teacherData.assigned_courses);
                const cleanTeacherCourses = rawTeacherCourses.map(normalizeCourseName);
                const tSchool = String(teacherData.school_code).toUpperCase().trim();

                const filteredDocs = allDocs.filter(doc => {
                    
                    // A. Check School Match (Must be 'ALL' or match teacher's school code)
                    const docSchools = cleanArrayString(doc.target_school || doc.target_schools || doc.school_code);
                    const matchSchool = docSchools.includes('ALL') || docSchools.includes(tSchool);
                    
                    // B. Check Audience Match (MUST be 'All', 'Teachers', or legacy empty)
                    const aud = (doc.audience || '').trim().toLowerCase();
                    const matchAudience = aud === 'all' || aud === 'teachers' || aud === '';

                    // C. Check Course Match
                    const rawDocCourses = cleanArrayString(doc.target_course || doc.target_courses);
                    const docCourses = rawDocCourses.map(normalizeCourseName);
                    
                    let matchCourse = false;
                    if (docCourses.includes('ALL')) {
                        matchCourse = true; // Admin explicitly selected 'All Courses'
                    } else if (cleanTeacherCourses.length > 0) {
                        // STRICT EXACT MATCH: The teacher's course must exactly equal the document's course
                        matchCourse = cleanTeacherCourses.some(tc => docCourses.includes(tc));
                    }

                    // Document MUST pass all three gates to be shown to this teacher
                    return matchSchool && matchAudience && matchCourse;
                });

                setDownloads(filteredDocs);
            }
        } catch (error) {
            console.error("Failed to load downloads", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <div className="p-20 text-center text-blue-600 font-bold animate-pulse">Loading Documents...</div>;

    return (
        <div className="space-y-6 animate-fade-in pb-12 font-sans">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                        <span className="text-3xl">📥</span> Download Hub
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Access official resources and study materials specifically for your subjects.</p>
                </div>
            </div>

            {downloads.length === 0 ? (
                <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center text-slate-400 shadow-sm">
                    <span className="text-5xl block mb-3 opacity-50">📁</span>
                    <p className="font-bold">No documents available for your assigned courses at this time.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {downloads.map(doc => (
                        <div key={doc.id} className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6 flex flex-col h-full group hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-4">
                                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center text-xl font-black shrink-0">
                                    {doc.category === 'Syllabus' ? '📑' : doc.category === 'Previous Question Paper' ? '📝' : '📚'}
                                </div>
                                <span className={`text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest border shadow-sm ${doc.publisher === 'CFAC' ? 'bg-blue-600 text-white border-blue-700' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                    {doc.publisher === 'CFAC' ? 'CFAC HQ' : 'School Admin'}
                                </span>
                            </div>
                            
                            <h3 className="font-black text-slate-900 mb-1">{doc.title}</h3>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 flex-1">{doc.category}</p>
                            
                            <a href={`http://localhost:5000/api${doc.file_path}`} download className="w-full bg-slate-50 hover:bg-indigo-50 text-indigo-700 font-black py-3 rounded-xl border border-slate-200 hover:border-indigo-200 transition-colors text-center text-sm flex items-center justify-center gap-2">
                                <span>⬇️</span> Download File
                            </a>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}