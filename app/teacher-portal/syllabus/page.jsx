"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
    FaAdjust, FaAppleAlt, FaBook, FaBookOpen, FaBrain, FaCube, FaCut, 
    FaDraftingCompass, FaEye, FaFeatherAlt, FaFillDrip, FaFont, FaGraduationCap, 
    FaHands, FaHandsHelping, FaHeart, FaLandmark, FaLeaf, FaLightbulb, FaMountain, 
    FaPaintBrush, FaPalette, FaPaw, FaPencilAlt, FaPencilRuler, FaPenFancy, FaPenNib, 
    FaPortrait, FaRecycle, FaRedo, FaRoute, FaSearch, FaSearchPlus, FaShapes, 
    FaSprayCan, FaTheaterMasks, FaTint, FaTree, FaUser, FaUserCircle, FaUserPlus, 
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, FaImages, FaObjectGroup, FaUserFriends,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaMusic, FaMicrophone,
    FaChevronUp, FaChevronDown, FaBullseye, FaChartLine, FaClipboardCheck, FaPenSquare
} from 'react-icons/fa';

// 20 Academic-Friendly Native App Themes
const appThemes = [
    { bg: "from-blue-600 via-blue-800 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600", pill: "bg-blue-600 text-white" },
    { bg: "from-emerald-500 via-teal-700 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600", pill: "bg-emerald-500 text-white" },
    { bg: "from-rose-500 via-rose-700 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600", pill: "bg-rose-500 text-white" },
    { bg: "from-amber-500 via-orange-600 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-100 text-amber-600", pill: "bg-amber-500 text-white" },
    { bg: "from-purple-600 via-purple-800 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-100 text-purple-600", pill: "bg-purple-600 text-white" },
    { bg: "from-cyan-600 via-cyan-700 to-blue-900", badge: "bg-cyan-400/20 text-cyan-100 border-cyan-400/30", icon: "bg-cyan-100 text-cyan-600", pill: "bg-cyan-600 text-white" },
    { bg: "from-pink-500 via-pink-700 to-rose-900", badge: "bg-pink-400/20 text-pink-100 border-pink-400/30", icon: "bg-pink-100 text-pink-600", pill: "bg-pink-500 text-white" },
    { bg: "from-violet-500 via-violet-700 to-purple-900", badge: "bg-violet-400/20 text-violet-100 border-violet-400/30", icon: "bg-violet-100 text-violet-600", pill: "bg-violet-500 text-white" },
    { bg: "from-teal-500 via-teal-600 to-emerald-900", badge: "bg-teal-400/20 text-teal-100 border-teal-400/30", icon: "bg-teal-100 text-teal-600", pill: "bg-teal-500 text-white" },
    { bg: "from-orange-500 via-red-600 to-red-900", badge: "bg-orange-400/20 text-orange-100 border-orange-400/30", icon: "bg-orange-100 text-orange-600", pill: "bg-orange-500 text-white" },
    { bg: "from-sky-500 via-indigo-600 to-indigo-900", badge: "bg-sky-400/20 text-sky-100 border-sky-400/30", icon: "bg-sky-100 text-sky-600", pill: "bg-sky-500 text-white" },
    { bg: "from-fuchsia-500 via-fuchsia-700 to-pink-900", badge: "bg-fuchsia-400/20 text-fuchsia-100 border-fuchsia-400/30", icon: "bg-fuchsia-100 text-fuchsia-600", pill: "bg-fuchsia-500 text-white" },
    { bg: "from-lime-600 via-green-700 to-emerald-900", badge: "bg-lime-400/20 text-lime-100 border-lime-400/30", icon: "bg-lime-100 text-lime-600", pill: "bg-lime-600 text-white" },
    { bg: "from-red-600 via-rose-700 to-rose-900", badge: "bg-red-400/20 text-red-100 border-red-400/30", icon: "bg-red-100 text-red-600", pill: "bg-red-600 text-white" },
    { bg: "from-indigo-500 via-indigo-700 to-violet-900", badge: "bg-indigo-400/20 text-indigo-100 border-indigo-400/30", icon: "bg-indigo-100 text-indigo-600", pill: "bg-indigo-500 text-white" },
    { bg: "from-slate-600 via-slate-700 to-slate-900", badge: "bg-slate-400/20 text-slate-100 border-slate-400/30", icon: "bg-slate-100 text-slate-600", pill: "bg-slate-600 text-white" },
    { bg: "from-stone-500 via-stone-700 to-stone-900", badge: "bg-stone-400/20 text-stone-100 border-stone-400/30", icon: "bg-stone-100 text-stone-600", pill: "bg-stone-500 text-white" },
    { bg: "from-blue-500 via-cyan-600 to-cyan-800", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600", pill: "bg-blue-500 text-white" },
    { bg: "from-rose-400 via-orange-500 to-orange-800", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600", pill: "bg-rose-400 text-white" },
    { bg: "from-emerald-600 via-emerald-800 to-stone-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600", pill: "bg-emerald-600 text-white" }
];

// Performing Arts Dynamic Themes
const paThemes = [
    { topPill: "bg-indigo-100 text-indigo-700", bgGrad: "from-slate-900 via-indigo-950 to-slate-900", badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30", iconBox: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30", moduleNum: "bg-indigo-50 text-indigo-600 border-indigo-100", headingIcon: "text-indigo-600", stageText: "text-indigo-300", marksBadge: "text-indigo-700 bg-indigo-50 border-indigo-200", hoverBorder: "hover:border-indigo-300" },
    { topPill: "bg-rose-100 text-rose-700", bgGrad: "from-slate-900 via-rose-950 to-slate-900", badge: "bg-rose-500/20 text-rose-200 border-rose-400/30", iconBox: "bg-rose-500/20 text-rose-300 border-rose-400/30", moduleNum: "bg-rose-50 text-rose-600 border-rose-100", headingIcon: "text-rose-600", stageText: "text-rose-300", marksBadge: "text-rose-700 bg-rose-50 border-rose-200", hoverBorder: "hover:border-rose-300" },
    { topPill: "bg-emerald-100 text-emerald-700", bgGrad: "from-slate-900 via-emerald-950 to-slate-900", badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30", iconBox: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30", moduleNum: "bg-emerald-50 text-emerald-600 border-emerald-100", headingIcon: "text-emerald-600", stageText: "text-emerald-300", marksBadge: "text-emerald-700 bg-emerald-50 border-emerald-200", hoverBorder: "hover:border-emerald-300" },
    { topPill: "bg-amber-100 text-amber-700", bgGrad: "from-slate-900 via-amber-950 to-slate-900", badge: "bg-amber-500/20 text-amber-200 border-amber-400/30", iconBox: "bg-amber-500/20 text-amber-300 border-amber-400/30", moduleNum: "bg-amber-50 text-amber-600 border-amber-100", headingIcon: "text-amber-600", stageText: "text-amber-300", marksBadge: "text-amber-700 bg-amber-50 border-amber-200", hoverBorder: "hover:border-amber-300" },
    { topPill: "bg-cyan-100 text-cyan-700", bgGrad: "from-slate-900 via-cyan-950 to-slate-900", badge: "bg-cyan-500/20 text-cyan-200 border-cyan-400/30", iconBox: "bg-cyan-500/20 text-cyan-300 border-cyan-400/30", moduleNum: "bg-cyan-50 text-cyan-600 border-cyan-100", headingIcon: "text-cyan-600", stageText: "text-cyan-300", marksBadge: "text-cyan-700 bg-cyan-50 border-cyan-200", hoverBorder: "hover:border-cyan-300" }
];

// Utility to strictly normalize strings by removing spaces, hyphens, and ampersands
const normalizeStr = (str) => {
    if (!str) return '';
    return str.toLowerCase().replace(/[^a-z0-9]/g, '');
};

const getStreamName = (item) => {
    return item?.stream && item.stream.trim() !== '' ? item.stream.trim() : 'General';
};

const safeParse = (data) => {
    if (!data) return null;
    if (typeof data === 'string') {
        try { return JSON.parse(data); } catch (e) { return null; }
    }
    return data;
};

export default function InteractiveSyllabus() {
    const { t } = useTranslation();
    const [authorizedSyllabuses, setAuthorizedSyllabuses] = useState([]);
    const [activeSyllabus, setActiveSyllabus] = useState(null);
    const [isDiplomaCourse, setIsDiplomaCourse] = useState(false);
    const [selectedStream, setSelectedStream] = useState(""); 
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    
    const [theme, setTheme] = useState(appThemes[0]);
    const [paTheme, setPaTheme] = useState(paThemes[0]);

    const iconMap = {
        FaAdjust: <FaAdjust />, FaAppleAlt: <FaAppleAlt />, FaBook: <FaBook />, 
        FaBookOpen: <FaBookOpen />, FaBrain: <FaBrain />, FaCube: <FaCube />, 
        FaCut: <FaCut />, FaDraftingCompass: <FaDraftingCompass />, FaEye: <FaEye />, 
        FaFeatherAlt: <FaFeatherAlt />, FaFillDrip: <FaFillDrip />, FaFont: <FaFont />, 
        FaGraduationCap: <FaGraduationCap />, FaHands: <FaHands />, 
        FaHandsHelping: <FaHandsHelping />, FaHeart: <FaHeart />, FaLandmark: <FaLandmark />, 
        FaLeaf: <FaLeaf />, FaLightbulb: <FaLightbulb />, FaMountain: <FaMountain />, 
        FaPaintBrush: <FaPaintBrush />, FaPalette: <FaPalette />, FaPaw: <FaPaw />, 
        FaPencilAlt: <FaPencilAlt />, FaPencilRuler: <FaPencilRuler />, 
        FaPenFancy: <FaPenFancy />, FaPenNib: <FaPenNib />, FaPortrait: <FaPortrait />, 
        FaRecycle: <FaRecycle />, FaRedo: <FaRedo />, FaRoute: <FaRoute />, 
        FaSearch: <FaSearch />, FaSearchPlus: <FaSearchPlus />, FaShapes: <FaShapes />, 
        FaSprayCan: <FaSprayCan />, FaTheaterMasks: <FaTheaterMasks />, FaTint: <FaTint />, 
        FaTree: <FaTree />, FaUser: <FaUser />, FaUserCircle: <FaUserCircle />, 
        FaUserPlus: <FaUserPlus />, FaUsers: <FaUsers />, FaWater: <FaWater />,
        FaCamera: <FaCamera />, FaCubes: <FaCubes />, FaFeather: <FaFeather />,
        FaFileSignature: <FaFileSignature />, FaGlobe: <FaGlobe />, FaHammer: <FaHammer />,
        FaImages: <FaImages />, FaObjectGroup: <FaObjectGroup />, FaUserFriends: <FaUserFriends />,
        FaMusic: <FaMusic />, FaMicrophone: <FaMicrophone />
    };

    const courseList = [
        "Beginner I", "Beginner-II", "Primary I", "Primary II", "Primary III", 
        "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "6th Year", "7th Year", 
        "FAD I", "FAD II", "FAD III", "FAD IV", "ACCDC I", "ACCDC II", "DDP I", "DDP II"
    ];

    useEffect(() => {
        const fetchAllSyllabuses = async () => {
            try {
                const storedTeacher = localStorage.getItem('cfac_teacher'); 
                if (!storedTeacher) {
                    setError(t('auth_error', 'Teacher session not found. Please log out and log back in.'));
                    setIsLoading(false);
                    return;
                }
                
                const localTeacherData = JSON.parse(storedTeacher);
                
                // Securely fetch live teacher profile to get up-to-date assignments
                const [teacherRes, syllabusRes] = await Promise.all([
                    fetch(`http://localhost:5000/api/teachers/${localTeacherData.school_code}`),
                    fetch(`http://localhost:5000/api/syllabus/all`)
                ]);

                const allTeachers = await teacherRes.json();
                const allData = await syllabusRes.json();

                const currentTeacher = allTeachers.find(t => t.id === localTeacherData.id || t.email === localTeacherData.email) || localTeacherData;

                // 1. Fully unravel double-stringified arrays from the DB
                let allowedCourses = [];
                let rawCourses = currentTeacher.assigned_courses || localTeacherData.assigned_courses || "[]";
                while (typeof rawCourses === 'string') {
                    try { rawCourses = JSON.parse(rawCourses); } catch(e) { break; }
                }
                if (Array.isArray(rawCourses)) allowedCourses = rawCourses;

                if (allowedCourses.length === 0) {
                    setError(t('no_courses_authorized', 'You have not been assigned any courses by the administration yet.'));
                    setIsLoading(false);
                    return;
                }

                // ====================================================
                // BULLETPROOF ASSIGNMENT MAP ENGINE
                // Categorizes assigned courses strictly by stream to prevent 
                // cross-contamination (e.g. Instrumental Music Beginner I)
                // ====================================================
                const assignedMap = {};
                
                allowedCourses.forEach(ac => {
                    if (typeof ac !== 'string') return;
                    
                    if (ac.includes(' - ')) {
                        // New Format (e.g. "Urban Hip-Hop - Beginner I")
                        const parts = ac.split(' - ');
                        const streamNorm = normalizeStr(parts[0]);
                        const courseNorm = normalizeStr(parts[1]);
                        
                        if (!assignedMap[streamNorm]) assignedMap[streamNorm] = [];
                        assignedMap[streamNorm].push(courseNorm);
                    } else {
                        // Legacy Format (e.g. "Beginner I") - Strictly lock to Art & Craft / General
                        const courseNorm = normalizeStr(ac);
                        if (!assignedMap['artcraft']) assignedMap['artcraft'] = [];
                        if (!assignedMap['general']) assignedMap['general'] = [];
                        assignedMap['artcraft'].push(courseNorm);
                        assignedMap['general'].push(courseNorm);
                    }
                });

                // ====================================================
                // STRICT SYLLABUS FILTER
                // ====================================================
                let filtered = allData.filter(s => {
                    const sysStream = normalizeStr(getStreamName(s));
                    const sysCourse = normalizeStr(s.course_name);

                    // If this exact stream exists in the teacher's map
                    if (assignedMap[sysStream]) {
                        // Check if the specific course is in that stream's bucket
                        return assignedMap[sysStream].some(acCourse => 
                            acCourse === sysCourse || 
                            acCourse.includes(sysCourse) || 
                            sysCourse.includes(acCourse)
                        );
                    }
                    // Block absolutely everything else (Fixes the "All Streams" bug)
                    return false;
                });
                
                if (filtered.length > 0) {
                    const secureFiltered = filtered.map(item => ({
                        ...item,
                        topics: safeParse(item.topics_json) || item.topics || [],
                        exams: safeParse(item.exams_json) || item.exams || [],
                        meta: safeParse(item.meta_json) || item.meta || {},
                        objectives: safeParse(item.objectives_json) || item.objectives || [],
                        outcomes: safeParse(item.outcomes_json) || item.outcomes || []
                    }));

                    setAuthorizedSyllabuses(secureFiltered);
                    
                    const uniqueStreams = [...new Set(secureFiltered.map(s => getStreamName(s)))];
                    setSelectedStream(uniqueStreams[0]);
                    
                    const firstCourseInStream = secureFiltered.find(s => getStreamName(s) === uniqueStreams[0]);
                    handleCourseSelect(firstCourseInStream || secureFiltered[0]); 
                } else {
                    setError(t('curriculum_updating', 'Authorized curriculum is currently being updated by the administration.'));
                }
            } catch (e) {
                setError(t('fetch_error', "An error occurred while loading the curriculum."));
            } finally {
                setIsLoading(false);
            }
        };
        fetchAllSyllabuses();
    }, [t]);

    const handleCourseSelect = (syllabusObj) => {
        setActiveSyllabus(syllabusObj);
        
        const diplomaCoursesList = ["DADP I", "DADP II", "DADP III", "DADP IV"];
        const currentCourseDbName = (syllabusObj.course_name || "").trim().toUpperCase();
        const isDiploma = diplomaCoursesList.some(course => course.toUpperCase() === currentCourseDbName);
        setIsDiplomaCourse(isDiploma);
        
        let themeIndex = courseList.indexOf(syllabusObj.course_name);
        if (themeIndex === -1) themeIndex = 0; 
        setTheme(appThemes[themeIndex % appThemes.length]);

        const strForHash = (getStreamName(syllabusObj) || "") + (syllabusObj.course_name || "");
        let hash = 0;
        for (let i = 0; i < strForHash.length; i++) hash = strForHash.charCodeAt(i) + ((hash << 5) - hash);
        setPaTheme(paThemes[Math.abs(hash) % paThemes.length]);
    };

    const currentIsArtAndCraft = useMemo(() => {
        if (!activeSyllabus) return true;
        const str = getStreamName(activeSyllabus).toLowerCase();
        return str.includes("art") || str.includes("craft") || str.includes("fine") || str.includes("general");
    }, [activeSyllabus]);

    const secureProps = {
        onContextMenu: (e) => e.preventDefault(),
        onDragStart: (e) => e.preventDefault(),
        style: { WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }
    };

    if (isLoading) return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
            <div className="w-10 h-10 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin mb-4"></div>
            <p className="text-slate-400 font-bold animate-pulse uppercase tracking-widest text-[10px]">{t('loading_module', 'Loading Master Curriculum...')}</p>
        </div>
    );

    if (error) return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-3xl mb-5 shadow-inner"><FaLock className="text-slate-300" /></div>
            <h2 className="text-2xl font-black text-slate-800 mb-2 tracking-tight">{t('curriculum_locked', 'Curriculum Locked')}</h2>
            <p className="text-slate-500 font-medium text-sm max-w-sm">{error}</p>
        </div>
    );

    return (
        <div {...secureProps} className="pb-10 max-w-3xl mx-auto font-sans relative">
            
            {/* ================= STREAM SELECTOR (NO SLIDERS) ================= */}
            <div className="mb-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">{t('authorized_streams', 'Assigned Streams')}</p>
                <div className="flex flex-wrap gap-2.5 items-center">
                    {[...new Set(authorizedSyllabuses.map(s => getStreamName(s)))].map((streamName, idx) => {
                        const isSelected = selectedStream === streamName;
                        return (
                            <button 
                                key={idx}
                                onClick={() => {
                                    setSelectedStream(streamName);
                                    const firstCourse = authorizedSyllabuses.find(s => getStreamName(s) === streamName);
                                    if(firstCourse) handleCourseSelect(firstCourse);
                                }}
                                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 border shadow-sm ${isSelected ? 'bg-slate-800 text-white border-slate-800 scale-105 shadow-md' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                            >
                                {streamName}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ================= FILTERED COURSE SELECTOR (NO SLIDERS) ================= */}
            <div className="mb-6">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 px-1">{t('authorized_courses', 'Assigned Courses')}</p>
                <div className="flex flex-wrap gap-2.5 items-center">
                    {authorizedSyllabuses.filter(s => getStreamName(s) === selectedStream).map((course, idx) => {
                        const isSelected = activeSyllabus?.id === course.id;
                        return (
                            <button 
                                key={idx}
                                onClick={() => handleCourseSelect(course)}
                                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 border shadow-sm ${isSelected ? `${currentIsArtAndCraft ? theme.pill : paTheme.topPill} border-transparent scale-105 shadow-md` : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                            >
                                {course.course_name}
                            </button>
                        );
                    })}
                </div>
            </div>

            <AnimatePresence mode="wait">
                <motion.div 
                    key={activeSyllabus.id} 
                    initial={{ opacity: 0, y: 15 }} 
                    animate={{ opacity: 1, y: 0 }} 
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.3 }}
                >
                    {isDiplomaCourse && currentIsArtAndCraft ? (
                        // ================= DIPLOMA RENDERING =================
                        <PremiumUniversitySyllabus syllabus={activeSyllabus} secureProps={secureProps} iconMap={iconMap} t={t} />
                    ) : currentIsArtAndCraft ? (
                        // ================= STANDARD ART & CRAFT =================
                        <>
                            <div className={`bg-gradient-to-br ${theme.bg} rounded-[1.5rem] p-6 text-white shadow-xl shadow-slate-900/10 relative overflow-hidden mb-8`}>
                                <div className="absolute -top-10 -right-10 w-48 h-48 bg-white opacity-5 rounded-full blur-3xl pointer-events-none"></div>
                                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-black opacity-20 rounded-full blur-2xl pointer-events-none"></div>
                                
                                <div className="relative z-10 flex flex-col">
                                    <div className="flex flex-wrap gap-2 mb-4">
                                        <span className={`px-3 py-1.5 backdrop-blur-md rounded-lg text-[9px] font-black uppercase tracking-widest border ${theme.badge}`}>
                                            {t('cfac_syllabus', 'CFAC SYLLABUS')}
                                        </span>
                                        {activeSyllabus.target_age && (
                                            <span className={`px-3 py-1.5 backdrop-blur-md rounded-lg text-[9px] font-black uppercase tracking-widest border ${theme.badge}`}>
                                                {t('target_age', 'TARGET AGE:')} {activeSyllabus.target_age}
                                            </span>
                                        )}
                                    </div>
                                    
                                    <div className="mb-3">
                                        <h1 className="text-3xl md:text-4xl font-black tracking-tighter mb-2 uppercase drop-shadow-sm leading-none">
                                            {activeSyllabus.course_name}
                                        </h1>
                                        <p className="text-white/85 text-xs md:text-sm font-medium max-w-xl leading-relaxed">
                                            {activeSyllabus.description}
                                        </p>
                                    </div>

                                    <div className="border-t border-white/20 my-3"></div>

                                    <div className="pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                                        <div className="flex flex-col gap-3 border-l-2 border-white/30 pl-3">
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[10px] tracking-wide text-white/80 font-semibold">
                                                    {t('recognised_by', 'Recognised by')}
                                                </span>
                                                <span className="text-[11px] uppercase tracking-widest font-black text-white leading-tight">
                                                    THE GLOBAL OPEN UNIVERSITY
                                                </span>
                                            </div>
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[10px] tracking-wide text-white/80 font-semibold">
                                                    {t('approved_by', 'Approved by the academic team of')}
                                                </span>
                                                <span className="text-[11px] uppercase tracking-widest font-black text-white leading-tight">
                                                    SOAD, K.R MANGALAM UNIVERSITY
                                                </span>
                                            </div>
                                        </div>

                                        {activeSyllabus.total_marks && (
                                            <div className={`inline-flex items-center gap-2 px-4 py-2 backdrop-blur-md border rounded-xl shadow-sm self-start sm:self-end mt-2 sm:mt-0 ${theme.badge}`}>
                                                <FaCheckCircle className="text-sm drop-shadow-sm" />
                                                <span className="text-[10px] font-black uppercase tracking-widest">{t('total_marks', 'TOTAL MARKS:')} {activeSyllabus.total_marks}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div className="mb-10">
                                <div className="flex items-center gap-3 mb-5 px-1">
                                    <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-md"><FaStar className="text-base" /></div>
                                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t('core_curriculum', 'Core Curriculum')}</h2>
                                </div>

                                <div className="flex flex-col gap-3">
                                    {activeSyllabus.topics && activeSyllabus.topics.map((topic, index) => (
                                        <div key={index} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-4 hover:shadow-md transition-shadow">
                                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 shadow-inner ${theme.icon}`}>
                                                {iconMap[topic.icon] || <FaPalette />}
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="font-bold text-slate-800 text-sm md:text-base leading-tight capitalize">
                                                    {topic.title}
                                                </h3>
                                                {topic.description && (
                                                    <p className="mt-2 text-sm text-slate-600 leading-relaxed border-t border-slate-50 pt-2">
                                                        {topic.description}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center gap-3 mb-5 px-1">
                                    <div className="p-2.5 bg-slate-900 text-white rounded-xl shadow-md"><FaTrophy className="text-base" /></div>
                                    <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t('examination_structure', 'Examination Structure')}</h2>
                                </div>

                                <div className="space-y-5">
                                    {activeSyllabus.exams && activeSyllabus.exams.map((examCat, index) => (
                                        <div key={index} className="bg-white rounded-[1.25rem] shadow-sm border border-slate-200/60 relative overflow-hidden flex flex-col">
                                            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-slate-900"></div>
                                            
                                            <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center ml-1.5">
                                                <div>
                                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">{t('testing_phase', 'Testing Phase')}</span>
                                                    <h3 className="font-black text-slate-900 text-lg tracking-tight capitalize">{examCat.category}</h3>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-600 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm uppercase tracking-widest">
                                                        <FaClock className="text-slate-400 text-sm" /> {examCat.total_time}
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <div className="p-5 ml-1.5">
                                                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-3">{t('subject_allocation', 'Subject Allocation')}</p>
                                                <div className="space-y-2.5">
                                                    {examCat.subjects && examCat.subjects.map((subject, subIdx) => (
                                                        <div key={subIdx} className="flex flex-col p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                                                            <div className="flex justify-between items-center">
                                                                <span className="font-bold text-slate-700 text-sm flex items-center gap-2.5">
                                                                    <div className="w-1.5 h-1.5 rounded-full bg-slate-400"></div>
                                                                    {subject.name}
                                                                </span>
                                                                <span className="font-black text-slate-900 text-sm bg-white px-3 py-1.5 rounded-lg shadow-sm border border-slate-100 flex items-center gap-1 shrink-0">
                                                                    {subject.marks} <span className="text-[9px] uppercase text-slate-400">{t('marks', 'Marks')}</span>
                                                                </span>
                                                            </div>
                                                            {subject.description && (
                                                                <div className="mt-2.5 text-sm text-slate-600 border-t border-slate-200/60 pt-2.5 pl-4">
                                                                    {subject.description}
                                                                </div>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    ) : (
                        // ================= PERFORMING ARTS / OTHER STREAMS VIEW =================
                        <>
                            <div className={`bg-gradient-to-r ${paTheme.bgGrad} rounded-[1.5rem] p-6 md:p-8 text-white shadow-xl mb-8 relative overflow-hidden border border-slate-800`}>
                                <div className="relative z-10">
                                    <div className="flex flex-wrap gap-2.5 mb-5">
                                        <span className={`px-3.5 py-1.5 ${paTheme.badge} border rounded-lg text-[9px] md:text-xs font-black tracking-widest uppercase`}>
                                            {getStreamName(activeSyllabus)} {t('curriculum_badge', 'CURRICULUM')}
                                        </span>
                                        {activeSyllabus.target_age && (
                                            <span className="px-3.5 py-1.5 bg-white/10 text-white/90 border border-white/20 rounded-lg text-[9px] md:text-xs font-bold uppercase tracking-wider">
                                                {t('target_age', 'Target Age:')} {activeSyllabus.target_age}
                                            </span>
                                        )}
                                    </div>

                                    <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-3 text-white">
                                        {activeSyllabus.meta?.display_title || activeSyllabus.course_name}
                                    </h1>

                                    <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-xl mb-6 font-normal">
                                        {activeSyllabus.description || t('default_pa_desc', "Comprehensive syllabus encompassing technical repertoire, rhythmic understanding, and stage presentation.")}
                                    </p>

                                    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-10 h-10 rounded-xl ${paTheme.iconBox} border flex items-center justify-center text-lg`}>
                                                <FaTheaterMasks />
                                            </div>
                                            <div>
                                                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{t('standard_framework', 'Standard Framework')}</p>
                                                <p className="text-[11px] font-bold text-white uppercase tracking-wide">{t('cfac_pa_division', 'CFAC Performing Arts Division')}</p>
                                            </div>
                                        </div>

                                        <div className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md flex items-center gap-2">
                                            <FaCheckCircle className="text-emerald-400 text-sm" />
                                            <span className="text-[10px] font-black uppercase tracking-widest">
                                                {t('total_marks', 'Total Marks:')} {activeSyllabus.total_marks || '100'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="mb-10">
                                <div className="flex items-center justify-between mb-5">
                                    <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tight">
                                        <FaBookOpen className={`${paTheme.headingIcon}`}/> {t('repertoire_content', 'Repertoire & Modules')}
                                    </h2>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hidden md:block">
                                        {activeSyllabus.topics?.length || 0} {t('modules', 'Modules')}
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 gap-4">
                                    {activeSyllabus.topics && activeSyllabus.topics.map((topic, idx) => (
                                        <div key={idx} className={`bg-white p-5 rounded-2xl border border-slate-200 shadow-sm transition-all ${paTheme.hoverBorder}`}>
                                            <div className="flex items-start gap-4">
                                                <div className={`w-10 h-10 ${paTheme.moduleNum} border rounded-xl flex items-center justify-center shrink-0 mt-1 font-bold`}>
                                                    {idx + 1}
                                                </div>
                                                <div className="flex-1">
                                                    <h3 className="font-bold text-slate-900 text-sm md:text-base leading-snug">{topic.title}</h3>
                                                    {topic.description ? (
                                                        <p className="text-xs md:text-sm text-slate-600 mt-2 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                                                            {topic.description}
                                                        </p>
                                                    ) : (
                                                        <p className="text-[11px] text-slate-400 italic mt-1">{t('core_pa_module', 'Core performance module component.')}</p>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-5">
                                    <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3 tracking-tight">
                                        <FaTrophy className="text-amber-500"/> {t('practical_assessment', 'Practical Assessment')}
                                    </h2>
                                </div>

                                <div className="grid grid-cols-1 gap-5">
                                    {activeSyllabus.exams && activeSyllabus.exams.map((examCat, index) => (
                                        <div key={index} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                                            <div className="p-5 bg-gradient-to-r from-slate-900 to-slate-800 text-white flex justify-between items-center">
                                                <div>
                                                    <span className={`text-[9px] font-black uppercase tracking-widest ${paTheme.stageText} block mb-0.5`}>{t('assessment_stage', 'Assessment Stage')}</span>
                                                    <h3 className="font-bold text-base md:text-lg text-white capitalize">{examCat.category}</h3>
                                                </div>
                                                <div className="text-[10px] font-bold bg-white/10 px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-2">
                                                    <FaClock className="text-slate-300"/> {examCat.total_time}
                                                </div>
                                            </div>

                                            <div className="p-4 md:p-5 space-y-3">
                                                {examCat.subjects && examCat.subjects.map((sub, subIdx) => (
                                                    <div key={subIdx} className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                                        <div className="flex justify-between items-center">
                                                            <span className="font-bold text-slate-800 text-sm">{sub.name}</span>
                                                            <span className={`font-black text-[10px] md:text-xs ${paTheme.marksBadge} px-3 py-1 rounded-md border shrink-0 ml-2`}>
                                                                {sub.marks} {t('marks', 'Marks')}
                                                            </span>
                                                        </div>
                                                        {sub.description && (
                                                            <p className="text-[11px] md:text-xs text-slate-600 mt-2 pt-2 border-t border-slate-200 leading-relaxed">
                                                                {sub.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </motion.div>
            </AnimatePresence>

            <div className="mt-8 -mb-10 text-center select-none flex flex-col gap-1">
                <p className="text-[13px] font-black text-slate-400">© {new Date().getFullYear()}</p>
                <p className="text-[12px] font-bold tracking-wide text-slate-400">{t('cfac_org_name', 'Contemporary Foundation For Art and Craft (CFAC)')}</p>
                <p className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">{t('all_rights_reserved', 'All Rights Reserved')}</p>
            </div>
            
        </div>
    );
}

// =================================================================================
// SMART PREMIUM INSTITUTIONAL LAYOUT (For Teachers too)
// =================================================================================
function PremiumUniversitySyllabus({ syllabus, secureProps, iconMap, t }) {
    const [activeModule, setActiveModule] = useState(null);
    const [activeAssessment, setActiveAssessment] = useState(null);

    const getSemester = (dbName, displayTitle) => {
        const combinedName = dbName + " " + (displayTitle || "");
        const match = combinedName.match(/\b(I|II|III|IV|V|VI|VII|VIII)\b/i);
        return match ? match[0].toUpperCase() : null;
    };
    const semester = getSemester(syllabus.course_name, syllabus.meta?.display_title);

    const toggleModule = (index) => {
        setActiveModule(activeModule === index ? null : index);
    };

    const toggleAssessment = (catIndex, subIndex) => {
        const id = `${catIndex}-${subIndex}`;
        setActiveAssessment(activeAssessment === id ? null : id);
    };

    const renderDuration = (durationStr) => {
        if (!durationStr) return null;
        const parts = durationStr.split('(');
        if (parts.length > 1) {
            return (
                <div className="text-sm font-bold text-slate-800 flex flex-col items-center leading-tight mt-1">
                    <span>{parts[0].trim()}</span>
                    <span className="text-[11px] text-slate-500 font-medium">({parts[1]}</span>
                </div>
            );
        }
        return <div className="text-sm font-bold text-slate-800 mt-1">{durationStr}</div>;
    };

    return (
        <div className="pb-10 max-w-3xl mx-auto font-sans text-slate-900 selection:bg-amber-100">
            
            {/* HERO SECTION */}
            <motion.div 
                initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
                className="bg-gradient-to-br from-white to-stone-50 border border-slate-200 rounded-[1.5rem] shadow-sm p-6 md:p-8 mb-6 relative overflow-hidden"
            >
                <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-amber-50/50 to-transparent rounded-full -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                
                <div className="relative z-10 flex flex-col md:flex-row md:justify-between md:items-start gap-4">
                    <div className="flex-1">
                        
                        {/* POLISHED UNIVERSITY BADGE */}
                        {syllabus.stream === 'Art & Craft' && (
                            <div className="inline-flex items-center gap-2.5 bg-amber-50/80 border border-amber-200/80 rounded-lg px-3 py-2 mb-4 shadow-sm">
                                <FaLandmark className="text-amber-600 text-[16px] shrink-0 opacity-90" />
                                <div className="flex flex-col">
                                    <span className="font-bold text-amber-700/90 text-[8px] md:text-[9px] uppercase tracking-widest leading-tight">
                                        Approved by the academic team of
                                    </span>
                                    <span className="font-black text-amber-900 text-[11px] md:text-[12px] uppercase tracking-widest leading-tight">
                                        SOAD, K.R. Mangalam University
                                    </span>
                                </div>
                            </div>
                        )}

                        <h1 className="text-3xl md:text-4xl font-serif text-slate-900 font-bold leading-tight tracking-tight mb-3">
                            {syllabus.meta?.display_title || syllabus.course_name}
                        </h1>
                        <p className="text-slate-600 text-[15px] md:text-base max-w-3xl leading-relaxed">
                            {syllabus.description}
                        </p>
                    </div>
                    {syllabus.meta?.course_code && (
                        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 shrink-0 text-center shadow-sm w-full md:w-auto mt-2 md:mt-0">
                            <p className="text-[11px] text-slate-500 uppercase tracking-widest font-bold mb-1">Program Code</p>
                            <p className="text-xl font-mono font-black text-slate-900">{syllabus.meta.course_code}</p>
                        </div>
                    )}
                </div>
            </motion.div>

            {/* COMPACT METADATA MATRIX */}
            <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
                className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8"
            >
                {syllabus.meta?.credits && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                        <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Credits (L-T-P-C)</p>
                        <p className="text-base font-mono font-bold text-slate-800 mt-1">{syllabus.meta.credits}</p>
                    </div>
                )}
                {syllabus.meta?.contact_hours && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                        <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Contact Hours</p>
                        <p className="text-[15px] font-bold text-slate-800 mt-1">{syllabus.meta.contact_hours}</p>
                    </div>
                )}
                {syllabus.meta?.duration && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                        <p className="text-[11px] font-bold tracking-widest text-slate-400 uppercase">Duration</p>
                        {renderDuration(syllabus.meta.duration)}
                    </div>
                )}
                <div className="bg-gradient-to-b from-amber-50 to-amber-100/50 border border-amber-200 rounded-xl p-4 flex flex-col items-center justify-center text-center shadow-sm">
                    <p className="text-[11px] font-bold tracking-widest text-amber-700 uppercase">Total Marks</p>
                    <p className="text-2xl font-mono font-black text-amber-900 mt-1">{syllabus.total_marks || '100'}</p>
                </div>
            </motion.div>

            {/* OBJECTIVES & OUTCOMES */}
            {(syllabus.objectives?.length > 0 || syllabus.outcomes?.length > 0) && (
                <motion.div 
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10"
                >
                    {syllabus.objectives?.length > 0 && (
                        <div className="bg-white rounded-[1.25rem] border border-slate-200 p-6 shadow-sm">
                            <h2 className="text-[15px] font-black text-slate-800 uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                                <FaBullseye className="text-amber-500 text-lg" /> Course Objectives
                            </h2>
                            <ul className="space-y-3">
                                {syllabus.objectives.map((obj, i) => (
                                    <li key={i} className="flex items-start gap-3 text-[14.5px] text-slate-600 leading-relaxed">
                                        <div className="w-1.5 h-1.5 bg-amber-400 rounded-full mt-2 shrink-0"></div>
                                        <span>{obj}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {syllabus.outcomes?.length > 0 && (
                        <div className="bg-white rounded-[1.25rem] border border-slate-200 p-6 shadow-sm">
                            <h2 className="text-[15px] font-black text-slate-800 uppercase tracking-wide mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
                                <FaChartLine className="text-emerald-500 text-lg" /> Learning Outcomes
                            </h2>
                            <ul className="space-y-3">
                                {syllabus.outcomes.map((out, i) => (
                                    <li key={i} className="flex items-start gap-3 text-[14.5px] text-slate-600 leading-relaxed">
                                        <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full mt-2 shrink-0"></div>
                                        <span>{out}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </motion.div>
            )}

            {/* DYNAMIC SYLLABUS MODULES */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mb-10">
                <div className="flex items-center gap-3 mb-5 px-1">
                    <div className="w-1.5 h-6 bg-amber-500 rounded-full"></div>
                    <h2 className="text-2xl font-serif font-bold text-slate-900">
                        {semester ? `Syllabus & Topics Covered in Semester ${semester}` : 'Syllabus & Topics Covered'}
                    </h2>
                </div>

                <div className="flex flex-col gap-3">
                    {syllabus.topics.map((topic, index) => (
                        <div key={index} className="bg-white border border-slate-200 rounded-[1.25rem] shadow-sm overflow-hidden transition-all hover:border-amber-200">
                            <button 
                                onClick={() => toggleModule(index)}
                                className="w-full px-5 py-4 flex items-center justify-between text-left focus:outline-none active:bg-slate-50"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-slate-50 text-slate-400 rounded-xl flex items-center justify-center text-xl border border-slate-100 shrink-0">
                                        {iconMap[topic.icon] || <FaBookOpen />}
                                    </div>
                                    <div>
                                        <span className="font-mono text-[10px] text-amber-600 font-bold tracking-widest uppercase block mb-1">
                                            MODULE {(index + 1).toString().padStart(2, '0')}
                                        </span>
                                        <h3 className="font-bold text-slate-900 text-[15px] md:text-base leading-tight pr-2">
                                            {topic.title}
                                        </h3>
                                    </div>
                                </div>
                                <div className={`w-8 h-8 flex items-center justify-center rounded-full shrink-0 transition-colors ${activeModule === index ? 'bg-amber-100 text-amber-700' : 'bg-slate-50 text-slate-400'}`}>
                                    {activeModule === index ? <FaChevronUp className="text-[11px]" /> : <FaChevronDown className="text-[11px]" />}
                                </div>
                            </button>
                            
                            <AnimatePresence initial={false}>
                                {activeModule === index && topic.description && (
                                    <motion.div 
                                        initial={{ height: 0, opacity: 0 }} 
                                        animate={{ height: 'auto', opacity: 1 }} 
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                        style={{ overflow: "hidden" }}
                                    >
                                        <div className="bg-slate-50/80 border-t border-slate-100">
                                            <div className="px-5 py-4 ml-[4rem] text-[14.5px] text-slate-600 leading-relaxed border-l-2 border-amber-300">
                                                {topic.description}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))}
                </div>
            </motion.div>

            {/* REVAMPED ASSESSMENT DASHBOARD */}
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                <div className="flex items-center gap-3 mb-5 px-1">
                    <div className="w-1.5 h-6 bg-slate-900 rounded-full"></div>
                    <h2 className="text-2xl font-serif font-bold text-slate-900">
                        {semester ? `Assessment Structure - Sem ${semester}` : 'Assessment & Evaluation Rubric'}
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {syllabus.exams.map((examCat, catIndex) => {
                        const isInternal = examCat.category.toLowerCase().includes('internal') || examCat.category.toLowerCase().includes('cia');
                        const CatIcon = isInternal ? FaClipboardCheck : FaPenSquare;
                        const cardColor = isInternal ? 'border-blue-200 bg-blue-50/30' : 'border-emerald-200 bg-emerald-50/30';
                        const iconColor = isInternal ? 'text-blue-500 bg-blue-100' : 'text-emerald-500 bg-emerald-100';
                        const accentColor = isInternal ? 'bg-blue-400' : 'bg-emerald-400';

                        return (
                            <div key={catIndex} className={`bg-white rounded-[1.25rem] border ${cardColor} p-6 shadow-sm flex flex-col relative overflow-hidden`}>
                                <div className={`absolute top-0 left-0 right-0 h-1 ${accentColor}`}></div>
                                
                                <div className="flex items-start gap-4 mb-5 pt-1">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl shrink-0 ${iconColor}`}>
                                        <CatIcon />
                                    </div>
                                    <div className="flex-1 pr-1">
                                        <h3 className="font-serif font-bold text-slate-900 text-[16px] md:text-lg leading-snug mb-2">
                                            {examCat.category}
                                        </h3>
                                        {examCat.total_time && (
                                            <span className="inline-flex items-center gap-1.5 bg-white text-slate-500 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-widest border border-slate-200 shadow-sm">
                                                <FaClock /> {examCat.total_time}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                
                                <div className="mt-auto space-y-3">
                                    {examCat.subjects && examCat.subjects.map((subject, subIdx) => {
                                        const isExpanded = activeAssessment === `${catIndex}-${subIdx}`;
                                        
                                        return (
                                            <div key={subIdx} className="bg-white border border-slate-100 rounded-xl shadow-sm overflow-hidden transition-all hover:border-slate-300">
                                                <button 
                                                    onClick={() => toggleAssessment(catIndex, subIdx)}
                                                    className={`w-full p-3.5 flex justify-between items-start text-left focus:outline-none ${subject.description ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default'}`}
                                                >
                                                    <div className="flex items-start gap-3 pr-2 flex-1">
                                                        <div className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${accentColor}`}></div>
                                                        <span className="text-[14px] text-slate-700 font-bold leading-tight">
                                                            {subject.name}
                                                        </span>
                                                    </div>
                                                    
                                                    <div className="flex items-center gap-2.5 shrink-0 mt-0.5">
                                                        <span className="font-mono font-black text-slate-900 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 text-[13px] shadow-sm whitespace-nowrap shrink-0">
                                                            {subject.marks} Marks
                                                        </span>
                                                        {subject.description && (
                                                            <span className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${isExpanded ? 'bg-slate-200 text-slate-600' : 'bg-slate-100 text-slate-400'}`}>
                                                                {isExpanded ? <FaChevronUp className="text-[10px]" /> : <FaChevronDown className="text-[10px]" />}
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                                
                                                <AnimatePresence initial={false}>
                                                    {isExpanded && subject.description && (
                                                        <motion.div 
                                                            initial={{ height: 0, opacity: 0 }} 
                                                            animate={{ height: 'auto', opacity: 1 }} 
                                                            exit={{ height: 0, opacity: 0 }}
                                                            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                                                            style={{ overflow: "hidden" }}
                                                        >
                                                            <div className="bg-slate-50 border-t border-slate-100">
                                                                <div className="px-4 py-3 text-[14px] text-slate-600 leading-relaxed border-l-2 border-slate-300 ml-2">
                                                                    {subject.description}
                                                                </div>
                                                            </div>
                                                        </motion.div>
                                                    )}
                                                </AnimatePresence>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </motion.div>

        </div>
    );
}