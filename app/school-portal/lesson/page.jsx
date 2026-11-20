"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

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

    // Premium Pop-up viewer states (Imported from Student UI)
    const [lightboxIndex, setLightboxIndex] = useState(null);
    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [slideDirection, setSlideDirection] = useState('next');
    const touchStartX = useRef(0);

    // FIXED: Exactly 48 Weeks for the Jan-Dec Session
    const totalWeeks = 48; 
    const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

    const normalize = (str) => (str || '').toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
	
	// NEW: Safely extracts "Primary I" from "Art & Craft - Primary I"
    const extractCourseName = (fullCourseString) => {
        if (!fullCourseString) return '';
        const parts = fullCourseString.split(' - ');
        const rawCourse = parts.length > 1 ? parts[1] : parts[0];
        return normalize(rawCourse);
    };

    // Prevent background scrolling when lightbox is open
    useEffect(() => {
        if (lightboxIndex !== null) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
            setDragOffset(0);
        }
        return () => { document.body.style.overflow = ''; };
    }, [lightboxIndex]);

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
                        const schoolCourse = extractCourseName(mc);
                        // STRICT EXACT MATCH ONLY
                        return schoolCourse === apiCourse; 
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
        const sel = extractCourseName(selectedCourse);
        // STRICT EXACT MATCH ONLY
        return sel === apiCourse;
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

    const getWeekDates = (weekNumber) => {
        const year = new Date().getFullYear();
        const janFirst = new Date(year, 0, 1);
        const startDay = new Date(janFirst.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
        const endDay = new Date(startDay.getTime() + 6 * 24 * 60 * 60 * 1000);
        
        const options = { month: 'short', day: 'numeric' };
        return `${startDay.toLocaleDateString('en-US', options)} - ${endDay.toLocaleDateString('en-US', options)}`;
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
    
    // Legacy Fields
    let objective = '';
    let materials = '';
    let procedure = '';
    let teachingMethod = '';
    let prevKnowledge = '';
    let evaluation = '';
    let homework = '';
    let learningOutcomes = '';
    let comprehensiveQuestion = '';
    
    // NEW: Dynamic Sections Field
    let dynamicSections = [];

    if (activeLessonData) {
        ytVideoId = getYouTubeId(activeLessonData.video_link || activeLessonData.video_url || activeLessonData.reference_video_url || '');

        const rawImgString = activeLessonData.file_path || activeLessonData.image_url || activeLessonData.photo_url || activeLessonData.lesson_pdf_url || '';
        if (rawImgString) {
            try {
                let parsedPaths = rawImgString.startsWith('[') ? JSON.parse(rawImgString) : rawImgString.split(','); 
                images = parsedPaths.map(link => {
                    let path = link.trim().replace(/^["']|["']$/g, ''); 
                    if (!path) return null; 
                    if (path.startsWith('http')) return path;
                    let cleanPath = path.replace(/^\/+/, ''); 
                    if (cleanPath.startsWith('uploads/')) return `http://localhost:5000/api/${cleanPath}`; 
                    return `https://cfac.in/${cleanPath}`;
                }).filter(Boolean);
            } catch(e) { console.error("Image parsing error", e); }
        }

        title = activeLessonData.topic || activeLessonData.topic_title || activeLessonData.title || "Untitled Lesson";
        
        // Parse NEW dynamic sections safely
        if (activeLessonData.dynamic_sections) {
            try {
                dynamicSections = typeof activeLessonData.dynamic_sections === 'string' 
                  ? JSON.parse(activeLessonData.dynamic_sections) 
                  : activeLessonData.dynamic_sections;
            } catch(e) {
                console.error("Failed to parse dynamic_sections", e);
            }
        }

        // Legacy fallback parsing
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

    // =======================================================================
    // APP-LIKE SWIPE LOGIC (Imported from Student UI)
    // =======================================================================
    const onTouchStart = (e) => {
        if (images.length <= 1) return;
        touchStartX.current = e.touches[0].clientX;
        setIsDragging(true);
    };

    const onTouchMove = (e) => {
        if (!isDragging || images.length <= 1) return;
        const currentX = e.touches[0].clientX;
        const diff = currentX - touchStartX.current;
        setDragOffset(diff);
    };

    const onTouchEnd = () => {
        if (!isDragging) return;
        setIsDragging(false);
        const threshold = 60; 
        if (dragOffset > threshold) {
            setSlideDirection('prev');
            setLightboxIndex(prev => prev === 0 ? images.length - 1 : prev - 1);
        } else if (dragOffset < -threshold) {
            setSlideDirection('next');
            setLightboxIndex(prev => prev === images.length - 1 ? 0 : prev + 1);
        }
        setDragOffset(0);
    };

    const nextImageDesktop = (e) => {
        e.stopPropagation();
        setSlideDirection('next');
        setLightboxIndex(prev => (prev + 1) % images.length);
    };

    const prevImageDesktop = (e) => {
        e.stopPropagation();
        setSlideDirection('prev');
        setLightboxIndex(prev => prev === 0 ? images.length - 1 : prev - 1);
    };

    // 🧠 SMART ICON & COLOR MATCHER
    const getSmartSectionStyles = (title) => {
        if (!title) return { IconComponent: FcBookmark, color: 'bg-slate-500' };
        const t = title.toLowerCase();
        
        if (t.includes('objective') || t.includes('aim') || t.includes('goal') || t.includes('help')) return { IconComponent: FcApproval, color: 'bg-blue-500' };
        if (t.includes('material') || t.includes('require') || t.includes('tool')) return { IconComponent: FcPackage, color: 'bg-rose-500' };
        if (t.includes('procedure') || t.includes('method') || t.includes('step') || t.includes('classwork')) return { IconComponent: FcReading, color: 'bg-indigo-600' };
        if (t.includes('knowledge') || t.includes('previous') || t.includes('background')) return { IconComponent: FcIdea, color: 'bg-purple-500' };
        if (t.includes('question') || t.includes('comprehensive') || t.includes('quiz')) return { IconComponent: FcQuestions, color: 'bg-amber-500' };
        if (t.includes('outcome') || t.includes('learn') || t.includes('result')) return { IconComponent: FcGraduationCap, color: 'bg-emerald-500' };
        if (t.includes('homework') || t.includes('home') || t.includes('assignment')) return { IconComponent: FcHome, color: 'bg-cyan-500' };
        if (t.includes('evaluate') || t.includes('assess') || t.includes('test') || t.includes('remark')) return { IconComponent: FcSurvey, color: 'bg-teal-500' };
        
        // Added specific matcher for Teachers/Schools
        if (t.includes('teach') || t.includes('guideline') || t.includes('instructor')) return { IconComponent: FcIdea, color: 'bg-orange-500' };

        // Default fallback if they type a completely random heading
        return { IconComponent: FcBookmark, color: 'bg-slate-500' };
    };

    const SectionBox = ({ title, IconComponent, content, accentColor }) => {
        if (!content || content.trim() === '') return null;
        return (
            <div className="bg-white p-6 md:p-8 rounded-2xl border border-gray-200 shadow-sm relative overflow-hidden flex flex-col w-full h-auto transition-all">
                <div className={`absolute top-0 left-0 w-1.5 h-full ${accentColor}`}></div>
                <h4 className="flex items-center gap-3 text-[14px] font-extrabold text-gray-800 uppercase tracking-widest mb-4 pb-3 border-b border-gray-100">
                    <span className="text-2xl drop-shadow-sm"><IconComponent /></span> {title}
                </h4>
                <div className="text-gray-700 rich-text-content leading-relaxed text-[15px]" dangerouslySetInnerHTML={{ __html: content }} />
            </div>
        );
    };

    const renderLightbox = () => {
        if (lightboxIndex === null || images.length === 0 || !images[lightboxIndex]) return null;
    
        const imageStyle = {
            transform: `translateX(${dragOffset}px) scale(${1 - Math.abs(dragOffset) / 3000})`, 
            transition: isDragging ? 'none' : 'transform 0.4s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.4s', 
            opacity: isDragging ? 1 - Math.abs(dragOffset) / 500 : 1, 
        };
    
        return (
            <div 
              className="bg-slate-900/95 backdrop-blur-md flex flex-col items-center justify-center touch-none animate-fade-in-bg"
              style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 999999 }}
              onClick={() => setLightboxIndex(null)}
            >
                <div 
                  className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
                  onClick={(e) => e.stopPropagation()} 
                  onTouchStart={onTouchStart}
                  onTouchMove={onTouchMove}
                  onTouchEnd={onTouchEnd}
                >
                    <div className="absolute top-4 right-4 md:top-8 md:right-8 z-50 flex gap-4">
                        <button 
                            onClick={() => setLightboxIndex(null)} 
                            className="bg-white/10 hover:bg-white/20 text-white w-10 h-10 flex items-center justify-center rounded-full text-2xl transition-colors backdrop-blur-md active:scale-90"
                        >
                            &times;
                        </button>
                    </div>
    
                    {images.length > 1 && (
                        <button onClick={prevImageDesktop} className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 text-white w-12 h-12 items-center justify-center rounded-full text-2xl z-50 transition-colors backdrop-blur-md active:scale-90">❮</button>
                    )}
    
                    <div 
                        className={`w-full h-full flex items-center justify-center ${!isDragging && dragOffset === 0 ? (slideDirection === 'next' ? 'animate-slide-in-right' : 'animate-slide-in-left') : ''}`}
                        style={imageStyle}
                    >
                        <img 
                            key={lightboxIndex}
                            src={encodeURI(images[lightboxIndex])} 
                            alt="Expanded view" 
                            className="max-w-full max-h-[85vh] md:max-h-[90vh] object-contain select-none pointer-events-none drop-shadow-2xl px-2" 
                        />
                    </div>
    
                    {images.length > 1 && (
                        <button onClick={nextImageDesktop} className="hidden md:flex absolute right-8 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 text-white w-12 h-12 items-center justify-center rounded-full text-2xl z-50 transition-colors backdrop-blur-md active:scale-90">❯</button>
                    )}
    
                    {images.length > 1 && (
                        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 z-50 transition-opacity duration-300" style={{ opacity: isDragging ? 0 : 1 }}>
                            <div className="flex gap-2">
                                {images.map((_, idx) => (
                                    <div key={idx} className={`w-2 h-2 rounded-full transition-all duration-300 ${idx === lightboxIndex ? 'bg-white w-5' : 'bg-white/30'}`} />
                                ))}
                            </div>
                            <span className="text-white/50 text-[10px] uppercase tracking-widest md:hidden">Swipe to browse</span>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse text-lg">Loading Interactive Curriculum...</div>;

    return (
        <>
            <style dangerouslySetInnerHTML={{__html: `
                .rich-text-content { word-wrap: break-word !important; overflow-wrap: break-word !important; white-space: normal !important; max-width: 100%; }
                .rich-text-content ul { list-style-type: disc !important; padding-left: 1.5rem !important; margin-top: 0.5rem; margin-bottom: 0.5rem; }
                .rich-text-content ol { list-style-type: decimal !important; padding-left: 1.5rem !important; margin-top: 0.5rem; margin-bottom: 0.5rem; }
                .rich-text-content li { margin-bottom: 0.5rem; line-height: 1.7; }
                .rich-text-content p { margin-bottom: 0.5rem; line-height: 1.7; }
                .rich-text-content strong, .rich-text-content b { font-weight: 800 !important; color: #111827; }
                
                .hide-scrollbar::-webkit-scrollbar { display: none; }
                
                .course-scrollbar::-webkit-scrollbar { height: 6px; }
                .course-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .course-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
                .course-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

                @keyframes fadeInBg { 0% { opacity: 0; } 100% { opacity: 1; } }
                .animate-fade-in-bg { animation: fadeInBg 0.3s ease-out forwards; }
                @keyframes slideInRight { 0% { transform: translateX(40px) scale(0.98); opacity: 0; } 100% { transform: translateX(0) scale(1); opacity: 1; } }
                @keyframes slideInLeft { 0% { transform: translateX(-40px) scale(0.98); opacity: 0; } 100% { transform: translateX(0) scale(1); opacity: 1; } }
                .animate-slide-in-right { animation: slideInRight 0.35s cubic-bezier(0.25, 1, 0.5, 1) forwards; }
                .animate-slide-in-left { animation: slideInLeft 0.35s cubic-bezier(0.25, 1, 0.5, 1) forwards; }
            `}} />

            {/* LIGHTBOX PORTAL */}
            {typeof window !== 'undefined' && createPortal(renderLightbox(), document.body)}

            <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12 overflow-x-hidden">
                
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
                        <p className="text-[10px] font-black text-blue-200 uppercase tracking-widest mb-1">Active Academic Week</p>
                        <p className="font-mono font-black text-white text-2xl mt-0.5 leading-none">Week {currentRealWeek}</p>
                        <p className="text-[10px] font-bold text-blue-200 mt-1.5 bg-blue-900/50 py-1 px-3 rounded-md inline-block">{getWeekDates(currentRealWeek)}</p>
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
                        {/* IDENTICAL WEEK TIMELINE SLIDER (From Student Portal) */}
                        <div className="relative">
                            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[#f8fafc] to-transparent z-10 pointer-events-none"></div>
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#f8fafc] to-transparent z-10 pointer-events-none"></div>

                            <div 
                                ref={sliderRef}
                                className="flex overflow-x-auto gap-3 py-4 px-2 snap-x snap-mandatory scroll-smooth hide-scrollbar items-center"
                            >
                                {weeksArray.map((week) => {
                                    const isCurrent = week === currentRealWeek;
                                    const isLocked = week > currentRealWeek + 12; // ADMIN 12-WEEK LOCK
                                    const isSelected = week === activeWeek;
                                    const hasData = activeCourseSyllabus.some(l => parseInt(l.week_number || l.week) === week);

                                    return (
                                        <button
                                            key={week}
                                            id={`week-${week}`}
                                            onClick={() => setActiveWeek(week)}
                                            className={`
                                                relative flex-shrink-0 snap-center w-28 h-28 rounded-2xl border-2 transition-all duration-300 flex flex-col items-center justify-center
                                                ${isSelected ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200/50 transform scale-105 z-10' : 'bg-white border-gray-100 text-gray-600 hover:border-blue-200'}
                                                ${isLocked ? 'opacity-60 cursor-not-allowed bg-gray-50 border-gray-100 text-gray-400' : 'cursor-pointer'}
                                            `}
                                        >
                                            {!isLocked && hasData && !isSelected && <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-green-400 rounded-full shadow-sm"></span>}
                                            {isCurrent && <span className={`absolute -top-3 px-2 py-0.5 text-[9px] font-black rounded-full uppercase tracking-wider shadow-sm ${isSelected ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'}`}>Live</span>}
                                            
                                            {isLocked ? <span className="text-xl mb-1 opacity-70">🔒</span> : <span className={`text-sm font-bold uppercase tracking-widest mb-1 ${isSelected ? 'text-blue-200' : 'text-gray-400'}`}>Wk</span>}
                                            <span className={`text-2xl font-black ${isLocked ? 'text-gray-300' : 'mb-1'}`}>{week}</span>
                                            
                                            {!isLocked && <span className={`text-[9px] font-bold uppercase tracking-wider ${isSelected ? 'text-blue-200' : 'text-gray-400'}`}>{getWeekDates(week)}</span>}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* FULL LESSON DISPLAY AREA */}
                        <div className="mt-4">
                            {isActiveWeekLocked ? (
                                <div className="bg-white rounded-3xl p-10 shadow-sm border border-gray-100 text-center relative overflow-hidden">
                                    <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-gray-100 shadow-inner">
                                        <span className="text-4xl filter drop-shadow-sm opacity-80">🔒</span>
                                    </div>
                                    <h3 className="text-2xl font-black text-gray-800 mb-2">Module Locked</h3>
                                    <p className="text-gray-500 max-w-md mx-auto leading-relaxed">
                                        You are viewing beyond your 12-week administrative threshold. Week {activeWeek} will automatically unlock in {activeWeek - (currentRealWeek + 12)} weeks.
                                    </p>
                                    <button onClick={() => setActiveWeek(currentRealWeek)} className="mt-8 bg-blue-50 text-blue-700 font-bold py-3 px-8 rounded-xl hover:bg-blue-100 transition-colors shadow-sm">
                                        Return to Live Week
                                    </button>
                                </div>

                            ) : activeLessonData ? (
                                
                                <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 flex flex-col">
                                    
                                    {/* IDENTICAL MEDIA SECTION (From Student Portal) */}
                                    {(ytVideoId || images.length > 0) && (
                                        <div className="w-full border-b border-gray-100 flex flex-col bg-white">
                                            
                                            {ytVideoId && (
                                                <div className="w-full bg-black aspect-video relative">
                                                    <iframe src={`https://www.youtube.com/embed/${ytVideoId}?rel=0`} title="Lesson Video" className="absolute inset-0 w-full h-full border-0" allowFullScreen></iframe>
                                                </div>
                                            )}

                                            {images.length > 0 && (
                                                <div className={`w-full ${ytVideoId ? 'p-5 bg-gray-50/50 border-t border-gray-200' : 'p-0 bg-gray-50/30'}`}>
                                                    
                                                    {ytVideoId && (
                                                        <h4 className="text-[11px] font-black text-gray-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                                                            <span>📸</span> Attached Reference Photos
                                                        </h4>
                                                    )}

                                                    <div className={`flex overflow-x-auto snap-x snap-mandatory hide-scrollbar ${ytVideoId ? 'gap-3 pb-2' : 'gap-0'}`} style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                                                        {images.map((img, idx) => (
                                                            <div 
                                                                key={idx} 
                                                                onClick={() => setLightboxIndex(idx)}
                                                                className={`relative flex-shrink-0 snap-center cursor-pointer group overflow-hidden ${ytVideoId ? 'w-32 h-24 rounded-xl shadow-sm border border-gray-200' : 'w-full aspect-[16/9] max-h-[600px] bg-black/5 flex items-center justify-center'}`}
                                                            >
                                                                <img src={encodeURI(img)} alt={`Slide ${idx+1}`} className={`w-full h-full ${ytVideoId ? 'object-cover transition-transform duration-500 group-hover:scale-110' : 'object-contain'}`} />
                                                                
                                                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                                    <span className={`bg-white/90 text-gray-900 font-bold rounded-full opacity-0 group-hover:opacity-100 backdrop-blur-sm shadow-sm transition-all transform translate-y-2 group-hover:translate-y-0 ${ytVideoId ? 'text-[10px] px-2 py-1' : 'text-sm px-4 py-2'}`}>
                                                                        Tap to expand
                                                                    </span>
                                                                </div>

                                                                {!ytVideoId && images.length > 1 && (
                                                                    <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1.5 rounded-full tracking-widest uppercase shadow-sm">
                                                                        {idx + 1} / {images.length}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {!ytVideoId && images.length > 1 && (
                                                        <div className="text-center py-3 bg-white border-t border-gray-100">
                                                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center justify-center gap-2">
                                                                <span>❮</span> Swipe to see more photos <span>❯</span>
                                                            </span>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* IDENTICAL TITLE SECTION (From Student Portal) */}
                                    <div className="p-6 md:p-10 bg-white border-b border-gray-100">
                                        <span className="bg-blue-50 text-blue-700 text-xs font-black px-4 py-1.5 rounded-lg w-max uppercase tracking-widest mb-4 inline-flex items-center gap-2">
                                            Week {activeWeek} <span className="w-1 h-1 rounded-full bg-blue-300"></span> {getWeekDates(activeWeek)}
                                        </span>
                                        <h3 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight leading-tight">
                                            {title}
                                        </h3>
                                    </div>

                                    {/* CONTENT GRID */}
                                    <div className="p-6 md:p-10 bg-gray-50/30">
                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                                            
                                            {/* DYNAMIC RENDERING LOGIC (No hidden sections for Admins!) */}
                                            {dynamicSections && dynamicSections.length > 0 ? (
                                                <>
                                                    <div className="lg:col-span-8 flex flex-col space-y-8">
                                                        {dynamicSections.filter((_, i) => i % 2 === 0).map((sec, idx) => {
                                                            const { IconComponent, color } = getSmartSectionStyles(sec.title || sec.heading);
                                                            return (
                                                                <SectionBox 
                                                                    key={sec.id || idx} 
                                                                    title={sec.title || sec.heading || 'Section Info'} 
                                                                    IconComponent={IconComponent} 
                                                                    content={decodeAndCleanHtml(sec.content)} 
                                                                    accentColor={color} 
                                                                />
                                                            );
                                                        })}
                                                    </div>
                                                    <div className="lg:col-span-4 flex flex-col space-y-8">
                                                        {dynamicSections.filter((_, i) => i % 2 !== 0).map((sec, idx) => {
                                                            const { IconComponent, color } = getSmartSectionStyles(sec.title || sec.heading);
                                                            return (
                                                                <SectionBox 
                                                                    key={sec.id || idx} 
                                                                    title={sec.title || sec.heading || 'Additional Info'} 
                                                                    IconComponent={IconComponent} 
                                                                    content={decodeAndCleanHtml(sec.content)} 
                                                                    accentColor={color} 
                                                                />
                                                            );
                                                        })}
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    {/* LEGACY RENDERING (Fallback for old lessons) */}
                                                    <div className="lg:col-span-8 flex flex-col space-y-8">
                                                        <SectionBox title="General Objectives" IconComponent={FcApproval} content={objective} accentColor="bg-blue-500" />
                                                        <SectionBox title="Previous Knowledge" IconComponent={FcIdea} content={prevKnowledge} accentColor="bg-purple-500" />
                                                        <SectionBox title="Classwork Procedure" IconComponent={FcReading} content={procedure} accentColor="bg-indigo-600" />
                                                        <SectionBox title="Comprehensive Question" IconComponent={FcQuestions} content={comprehensiveQuestion} accentColor="bg-amber-500" />
                                                    </div>
                                                    <div className="lg:col-span-4 flex flex-col space-y-8">
                                                        <SectionBox title="Learning Outcomes" IconComponent={FcGraduationCap} content={learningOutcomes} accentColor="bg-emerald-500" />
                                                        <SectionBox title="Materials Required" IconComponent={FcPackage} content={materials} accentColor="bg-rose-500" />
                                                        <SectionBox title="Teaching Method" IconComponent={FcIdea} content={teachingMethod} accentColor="bg-orange-500" />
                                                        <SectionBox title="Evaluation / Assessment" IconComponent={FcSurvey} content={evaluation} accentColor="bg-teal-500" />
                                                        <SectionBox title="Home Work" IconComponent={FcHome} content={homework} accentColor="bg-cyan-500" />
                                                    </div>
                                                </>
                                            )}

                                        </div>
                                    </div>

                                </div>

                            ) : (
                                <div className="bg-white rounded-3xl p-12 shadow-sm border border-gray-100 text-center border-dashed border-2">
                                    <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">🗓️</div>
                                    <h3 className="text-xl font-bold text-gray-800 mb-2">No Curriculum Assigned</h3>
                                    <p className="text-gray-500">The CFAC curriculum team has not uploaded specific lesson materials for Week {activeWeek} yet.</p>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </>
    );
}