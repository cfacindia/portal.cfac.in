"use client";
import React, { useState, useEffect, useRef } from 'react';

export default function SchoolSyllabusModule() {
    const [school, setSchool] = useState(null);
    const [authorizedCourses, setAuthorizedCourses] = useState([]);
    const [syllabusData, setSyllabusData] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [selectedCourse, setSelectedCourse] = useState('');
    
    // Timeline States
    const [currentRealWeek, setCurrentRealWeek] = useState(1);
    const [activeWeek, setActiveWeek] = useState(1);
    const sliderRef = useRef(null);

    // FIXED: Exactly 48 Weeks for the Jan-Dec Session
    const totalWeeks = 48; 
    const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

    const normalize = (str) => (str || '').toLowerCase().replace(/\s+/g, ' ').trim();

    // =======================================================================
    // FIXED: EXACT JAN-DEC CALENDAR ENGINE
    // =======================================================================
    useEffect(() => {
        const calculateAcademicWeek = () => {
            const now = new Date();
            const year = now.getFullYear();
            const janFirst = new Date(year, 0, 1);
            
            const diffTime = Math.abs(now - janFirst);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            let calcWeek = Math.floor(diffDays / 7) + 1;
            
            // Clamp it strictly within the 48-week boundary
            if (calcWeek > totalWeeks) calcWeek = totalWeeks;
            if (calcWeek < 1) calcWeek = 1;
            
            setCurrentRealWeek(calcWeek);
            setActiveWeek(calcWeek);
        };

        calculateAcademicWeek();

        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        loadDashboardData(parsedSchool.code);
    }, []);

    const loadDashboardData = async (schoolCode) => {
        try {
            const schoolRes = await fetch(`http://localhost:5000/api/schools/code/${schoolCode}`);
            let myCourses = [];
            
            if (schoolRes.ok) {
                const liveSchool = await schoolRes.json();
                if (liveSchool && liveSchool.courses_offered) {
                    let raw = liveSchool.courses_offered;
                    while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        try { raw = JSON.parse(raw.join('')); } catch(e) {}
                    }
                    if (Array.isArray(raw)) {
                        myCourses = raw.filter(c => typeof c === 'string' && c.length > 2);
                    }
                }
            }
            setAuthorizedCourses(myCourses);
            if (myCourses.length > 0) setSelectedCourse(myCourses[0]);

            const lpRes = await fetch('http://localhost:5000/api/lesson-plans');
            if (lpRes.ok) {
                const allSyllabus = await lpRes.json();
                
                const filteredSyllabus = allSyllabus.filter(item => {
                    const apiCourse = normalize(item.course_name || item.class_grade || item.course);
                    return myCourses.some(mc => {
                        const schoolCourse = normalize(mc);
                        return schoolCourse === apiCourse || schoolCourse.includes(apiCourse) || apiCourse.includes(schoolCourse);
                    });
                });
                setSyllabusData(filteredSyllabus);
            }
        } catch (error) {
            console.error("Failed to load syllabus.", error);
        } finally {
            setLoading(false);
        }
    };

    // =======================================================================
    // FIXED: BULLETPROOF AUTO-SCROLLER
    // =======================================================================
    useEffect(() => {
        if (!loading && sliderRef.current && authorizedCourses.length > 0) {
            const scrollToActive = () => {
                const activeEl = document.getElementById(`week-${activeWeek}`);
                if (activeEl) {
                    activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            };
            // Double-fire to ensure it executes after DOM paints perfectly
            setTimeout(scrollToActive, 100);
            setTimeout(scrollToActive, 400);
        }
    }, [loading, activeWeek, selectedCourse, authorizedCourses]);

    const handleCourseChange = (course) => {
        setSelectedCourse(course);
        setActiveWeek(currentRealWeek); // Reset view to the LIVE week
    };

    const activeCourseSyllabus = syllabusData.filter(item => {
        const apiCourse = normalize(item.course_name || item.class_grade || item.course);
        const sel = normalize(selectedCourse);
        return sel === apiCourse || sel.includes(apiCourse) || apiCourse.includes(sel);
    });

    const activeLessonData = activeCourseSyllabus.find(l => parseInt(l.week_number || l.week) === activeWeek);

    // =======================================================================
    // THE 12-WEEK ADMIN LOCK ENGINE
    // =======================================================================
    const isActiveWeekLocked = activeWeek > currentRealWeek + 12;

    const getYouTubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return (match && match[2].length === 11) ? match[2] : null;
    };

    const decodeAndCleanHtml = (htmlString) => {
        if (!htmlString || htmlString === '<p><br></p>') return '';
        return htmlString
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&amp;/g, '&')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/&nbsp;/g, ' '); 
    };

    let ytVideoId = null;
    let images = [];
    let title = '';
    let objective = '';
    let materials = '';
    let procedure = '';
    let teachingMethod = '';
    let prevKnowledge = '';
    let evaluation = '';
    let homework = '';
    let learningOutcomes = '';
    let comprehensiveQuestion = '';

    if (activeLessonData) {
        ytVideoId = getYouTubeId(activeLessonData.video_link || activeLessonData.video_url || activeLessonData.reference_video_url || '');

        const rawImgString = activeLessonData.file_path || activeLessonData.image_url || activeLessonData.photo_url || activeLessonData.lesson_pdf_url || '';
        if (rawImgString) {
            try {
                let parsedPaths = rawImgString.startsWith('[') ? JSON.parse(rawImgString) : rawImgString.split(','); 
                images = parsedPaths.map(link => {
                    let path = link.trim().replace(/^["']|["']$/g, ''); 
                    if (path.startsWith('http')) return path;
                    let cleanPath = path.replace(/^\/+/, ''); 
                    if (cleanPath.startsWith('uploads/')) return `http://localhost:5000/api/${cleanPath}`; 
                    return `https://cfac.in/${cleanPath}`;
                }).filter(p => p !== 'https://cfac.in/');
            } catch(e) { console.error("Image parsing error", e); }
        }

        title = activeLessonData.topic || activeLessonData.topic_title || activeLessonData.title || "Untitled Lesson";
        objective = decodeAndCleanHtml(activeLessonData.general_objectives || activeLessonData.learning_objective);
        procedure = decodeAndCleanHtml(activeLessonData.procedure || activeLessonData.classwork_procedure || activeLessonData.description);
        teachingMethod = decodeAndCleanHtml(activeLessonData.teaching_method);
        prevKnowledge = decodeAndCleanHtml(activeLessonData.previous_knowledge);
        evaluation = decodeAndCleanHtml(activeLessonData.evaluation || activeLessonData.assessment);
        homework = decodeAndCleanHtml(activeLessonData.home_work || activeLessonData.homework || activeLessonData.assignment);
        learningOutcomes = decodeAndCleanHtml(activeLessonData.learning_outcomes || activeLessonData.outcomes);
        materials = decodeAndCleanHtml(activeLessonData.material_required || activeLessonData.materials_required);
        comprehensiveQuestion = decodeAndCleanHtml(activeLessonData.comprehensive_question);
    }

    const SectionBox = ({ title, icon, content, accentColor }) => {
        if (!content || content.trim() === '') return null;
        return (
            <div className="bg-white p-6 md:p-8 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden flex flex-col w-full h-auto transition-all">
                <div className={`absolute top-0 left-0 w-1.5 h-full ${accentColor}`}></div>
                <h4 className="flex items-center gap-3 text-[14px] font-extrabold text-slate-800 uppercase tracking-widest mb-4 pb-3 border-b border-slate-100">
                    <span className="text-xl">{icon}</span> {title}
                </h4>
                <div className="text-slate-700 rich-text-content leading-relaxed text-[15px]" dangerouslySetInnerHTML={{ __html: content }} />
            </div>
        );
    };

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse text-lg">Loading Interactive Curriculum...</div>;

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12 overflow-x-hidden">
            
            <style dangerouslySetInnerHTML={{__html: `
                .rich-text-content { word-wrap: break-word !important; overflow-wrap: break-word !important; white-space: normal !important; max-width: 100%; }
                .rich-text-content ul { list-style-type: disc !important; padding-left: 1.5rem !important; margin-top: 0.5rem; margin-bottom: 0.5rem; }
                .rich-text-content ol { list-style-type: decimal !important; padding-left: 1.5rem !important; margin-top: 0.5rem; margin-bottom: 0.5rem; }
                .rich-text-content li { margin-bottom: 0.5rem; line-height: 1.7; }
                .rich-text-content p { margin-bottom: 0.5rem; line-height: 1.7; }
                .rich-text-content strong, .rich-text-content b { font-weight: 800 !important; color: #0f172a; }
                
                .hide-scrollbar::-webkit-scrollbar { display: none; }
                
                .course-scrollbar::-webkit-scrollbar { height: 6px; }
                .course-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .course-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                .course-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
            `}} />

            {/* Header Banner */}
            <div className="bg-gradient-to-r from-blue-900 to-indigo-900 p-6 md:p-8 rounded-3xl shadow-lg text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
                <div className="relative z-10">
                    <h2 className="text-2xl md:text-3xl font-black tracking-tight flex items-center gap-3">
                        <span className="bg-white/20 p-2 rounded-xl">📚</span> Interactive Curriculum
                    </h2>
                    <p className="text-blue-200 mt-2 font-medium text-sm md:text-base">
                        School Administration Panel. Viewing lessons <strong>12 weeks in advance</strong>.
                    </p>
                </div>
                <div className="relative z-10 bg-white/10 border border-white/20 px-6 py-3 rounded-2xl text-center backdrop-blur-sm shrink-0 w-full md:w-auto">
                    <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest">Active Academic Week</p>
                    <p className="font-mono font-black text-white text-2xl mt-0.5">Wk {currentRealWeek}</p>
                </div>
            </div>

            {/* Course Navigation Bar */}
            <div>
                {authorizedCourses.length === 0 ? (
                    <div className="bg-amber-50 border border-amber-200 p-8 rounded-3xl text-center shadow-sm">
                        <span className="text-4xl">⚠️</span>
                        <h3 className="text-lg font-black text-amber-800 mt-4">No Authorized Courses Found</h3>
                        <p className="text-amber-700 font-medium text-sm mt-1">Please contact CFAC Super Admin to assign courses to your institution.</p>
                    </div>
                ) : (
                    <div className="bg-white p-2 rounded-2xl shadow-sm border border-slate-200 flex overflow-x-auto course-scrollbar pb-3">
                        {authorizedCourses.map(course => (
                            <button
                                key={course}
                                onClick={() => handleCourseChange(course)}
                                className={`whitespace-nowrap px-6 py-3.5 rounded-xl font-bold text-sm transition-all ${selectedCourse === course ? 'bg-blue-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50 hover:text-blue-600'}`}
                            >
                                {course}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {authorizedCourses.length > 0 && (
                <>
                    {/* WEEK TIMELINE SLIDER */}
                    <div className="relative bg-slate-50 rounded-3xl border border-slate-200 py-4 shadow-inner">
                        <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-slate-50 to-transparent z-10 pointer-events-none rounded-l-3xl"></div>
                        <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-slate-50 to-transparent z-10 pointer-events-none rounded-r-3xl"></div>

                        <div 
                            ref={sliderRef}
                            className="flex overflow-x-auto gap-4 px-6 snap-x snap-mandatory scroll-smooth hide-scrollbar items-center"
                        >
                            {weeksArray.map((week) => {
                                const isCurrent = week === currentRealWeek;
                                const isLocked = week > currentRealWeek + 12; // 12-week advance lock
                                const isSelected = week === activeWeek;
                                const hasData = activeCourseSyllabus.some(l => parseInt(l.week_number || l.week) === week);

                                return (
                                    <button
                                        key={week}
                                        id={`week-${week}`}
                                        onClick={() => setActiveWeek(week)}
                                        className={`
                                            relative flex-shrink-0 snap-center w-[110px] h-[120px] rounded-2xl border-2 transition-all duration-300 flex flex-col items-center justify-center
                                            ${isSelected ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200/50 transform scale-110 z-10' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300'}
                                            ${isLocked ? 'opacity-50 bg-slate-100 border-slate-200 text-slate-400 border-dashed' : 'cursor-pointer'}
                                        `}
                                    >
                                        {!isLocked && hasData && !isSelected && <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-emerald-400 rounded-full shadow-sm animate-pulse"></span>}
                                        {isCurrent && <span className={`absolute -top-3 px-3 py-1 text-[9px] font-black rounded-full uppercase tracking-wider shadow-md ${isSelected ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'}`}>Live</span>}
                                        
                                        {isLocked ? (
                                            <span className="text-xl mb-1 opacity-60">🔒</span>
                                        ) : (
                                            <span className={`text-xs font-black uppercase tracking-widest mb-1 ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>Wk</span>
                                        )}
                                        
                                        <span className={`text-3xl font-black ${isLocked ? 'text-slate-400' : ''}`}>{week}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* FULL LESSON DISPLAY AREA */}
                    <div className="mt-8">
                        {isActiveWeekLocked ? (
                            <div className="bg-white rounded-3xl p-16 shadow-sm border border-slate-200 text-center relative overflow-hidden">
                                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-slate-100 shadow-inner">
                                    <span className="text-4xl filter drop-shadow-sm opacity-50">🔒</span>
                                </div>
                                <h3 className="text-2xl font-black text-slate-800 mb-3">Module Locked</h3>
                                <p className="text-slate-500 max-w-lg mx-auto leading-relaxed font-medium">
                                    You are viewing beyond your 12-week administrative threshold. Week {activeWeek} will automatically unlock in {activeWeek - (currentRealWeek + 12)} weeks.
                                </p>
                                <button onClick={() => setActiveWeek(currentRealWeek)} className="mt-8 bg-blue-50 text-blue-700 font-bold py-3.5 px-8 rounded-xl hover:bg-blue-100 transition-colors shadow-sm">
                                    Return to Live Week
                                </button>
                            </div>

                        ) : activeLessonData ? (
                            
                            <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200 flex flex-col animate-fade-in">
                                
                                {/* CLEAN MEDIA SECTION */}
                                {ytVideoId ? (
                                    <div className="w-full bg-black aspect-video">
                                        <iframe src={`https://www.youtube.com/embed/${ytVideoId}?rel=0`} title="Lesson Video" className="w-full h-full border-0" allowFullScreen></iframe>
                                    </div>
                                ) : images.length > 0 ? (
                                    <div className="w-full bg-slate-50 border-b border-slate-200">
                                        {images.length === 1 ? (
                                            <img src={images[0]} alt={title} className="w-full h-auto object-contain max-h-[700px] object-top" />
                                        ) : images.length === 2 ? (
                                            <div className="grid grid-cols-2 gap-1 bg-white">
                                                <img src={images[0]} className="w-full h-[300px] md:h-[500px] object-cover" />
                                                <img src={images[1]} className="w-full h-[300px] md:h-[500px] object-cover" />
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-1 bg-white h-auto md:h-[500px]">
                                                <div className="md:col-span-2 h-64 md:h-full">
                                                    <img src={images[0]} className="w-full h-full object-cover" />
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-1 md:grid-rows-2 gap-1 h-32 md:h-full">
                                                    <img src={images[1]} className="w-full h-full object-cover" />
                                                    {images[2] ? <img src={images[2]} className="w-full h-full object-cover" /> : <div className="bg-slate-50"></div>}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : null}

                                {/* TITLE SECTION */}
                                <div className="p-8 md:p-12 bg-white border-b border-slate-100">
                                    <div className="flex flex-wrap gap-3 mb-5">
                                        <span className="bg-blue-50 text-blue-700 text-[10px] font-black px-4 py-2 rounded-lg uppercase tracking-widest border border-blue-100">
                                            Academic Week {activeWeek}
                                        </span>
                                        <span className="bg-purple-50 text-purple-700 text-[10px] font-black px-4 py-2 rounded-lg uppercase tracking-widest border border-purple-100">
                                            {activeLessonData.module || activeLessonData.module_name || 'General Module'}
                                        </span>
                                    </div>
                                    <h3 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                                        {title}
                                    </h3>
                                </div>

                                {/* CONTENT GRID */}
                                <div className="p-8 md:p-12 bg-slate-50/50">
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                                        
                                        {/* LEFT COLUMN: Main Detailed Content */}
                                        <div className="lg:col-span-8 flex flex-col space-y-8">
                                            <SectionBox title="General Objectives" icon="🎯" content={objective} accentColor="bg-blue-500" />
                                            <SectionBox title="Previous Knowledge" icon="🧠" content={prevKnowledge} accentColor="bg-purple-500" />
                                            <SectionBox title="Classwork Procedure" icon="📖" content={procedure} accentColor="bg-indigo-600" />
                                            <SectionBox title="Comprehensive Question" icon="❓" content={comprehensiveQuestion} accentColor="bg-amber-500" />
                                        </div>

                                        {/* RIGHT COLUMN: Sidebar Meta Content */}
                                        <div className="lg:col-span-4 flex flex-col space-y-8">
                                            <SectionBox title="Learning Outcomes" icon="🌟" content={learningOutcomes} accentColor="bg-emerald-500" />
                                            <SectionBox title="Materials Required" icon="🎨" content={materials} accentColor="bg-rose-500" />
                                            <SectionBox title="Teaching Method" icon="👨‍🏫" content={teachingMethod} accentColor="bg-orange-500" />
                                            <SectionBox title="Evaluation / Assessment" icon="📝" content={evaluation} accentColor="bg-teal-500" />
                                            <SectionBox title="Home Work" icon="🏡" content={homework} accentColor="bg-cyan-500" />
                                        </div>

                                    </div>
                                </div>

                            </div>

                        ) : (
                            <div className="bg-white rounded-3xl p-16 shadow-sm border border-slate-200 text-center border-dashed border-2">
                                <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-slate-100">
                                    <span className="text-4xl">📭</span>
                                </div>
                                <h3 className="text-2xl font-black text-slate-800 mb-3">No Curriculum Assigned</h3>
                                <p className="text-slate-500 font-medium">The CFAC curriculum team has not uploaded specific lesson materials for Week {activeWeek} yet.</p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}