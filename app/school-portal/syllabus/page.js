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
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaMusic, FaMicrophone 
} from 'react-icons/fa';

// The exact 20 Academic-Friendly Native App Themes (For Art & Craft)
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

export default function SchoolInteractiveSyllabus() {
    const { t } = useTranslation();
    const [authorizedSyllabuses, setAuthorizedSyllabuses] = useState([]);
    const [activeSyllabus, setActiveSyllabus] = useState(null);
    const [selectedStream, setSelectedStream] = useState(""); 
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    
    const [theme, setTheme] = useState(appThemes[0]);
    const [paTheme, setPaTheme] = useState(paThemes[0]);

    const iconMap = {
        FaAdjust: <FaAdjust />, FaAppleAlt: <FaAppleAlt />, FaBook: <FaBook />, FaBookOpen: <FaBookOpen />, FaBrain: <FaBrain />, FaCube: <FaCube />, 
        FaCut: <FaCut />, FaDraftingCompass: <FaDraftingCompass />, FaEye: <FaEye />, FaFeatherAlt: <FaFeatherAlt />, FaFillDrip: <FaFillDrip />, FaFont: <FaFont />, 
        FaGraduationCap: <FaGraduationCap />, FaHands: <FaHands />, FaHandsHelping: <FaHandsHelping />, FaHeart: <FaHeart />, FaLandmark: <FaLandmark />, 
        FaLeaf: <FaLeaf />, FaLightbulb: <FaLightbulb />, FaMountain: <FaMountain />, FaPaintBrush: <FaPaintBrush />, FaPalette: <FaPalette />, FaPaw: <FaPaw />, 
        FaPencilAlt: <FaPencilAlt />, FaPencilRuler: <FaPencilRuler />, FaPenFancy: <FaPenFancy />, FaPenNib: <FaPenNib />, FaPortrait: <FaPortrait />, 
        FaRecycle: <FaRecycle />, FaRedo: <FaRedo />, FaRoute: <FaRoute />, FaSearch: <FaSearch />, FaSearchPlus: <FaSearchPlus />, FaShapes: <FaShapes />, 
        FaSprayCan: <FaSprayCan />, FaTheaterMasks: <FaTheaterMasks />, FaTint: <FaTint />, FaTree: <FaTree />, FaUser: <FaUser />, FaUserCircle: <FaUserCircle />, 
        FaUserPlus: <FaUserPlus />, FaUsers: <FaUsers />, FaWater: <FaWater />, FaCamera: <FaCamera />, FaCubes: <FaCubes />, FaFeather: <FaFeather />,
        FaFileSignature: <FaFileSignature />, FaGlobe: <FaGlobe />, FaHammer: <FaHammer />, FaImages: <FaImages />, FaObjectGroup: <FaObjectGroup />, FaUserFriends: <FaUserFriends />,
        FaMusic: <FaMusic />, FaMicrophone: <FaMicrophone />
    };

    const courseList = [
        "Beginner I", "Beginner-II", "Primary I", "Primary II", "Primary III", 
        "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "6th Year", "7th Year", 
        "FAD I", "FAD II", "FAD III", "FAD IV", "ACCDC I", "ACCDC II", "DDP I", "DDP II"
    ];

    const getStreamName = (item) => {
        return item?.stream && item.stream.trim() !== '' ? item.stream.trim() : 'General';
    };

    useEffect(() => {
        const fetchAllSyllabuses = async () => {
            try {
                const storedSchool = localStorage.getItem('cfac_school_admin'); 
                
                if (!storedSchool) {
                    setError(t('auth_error', 'School session not found. Please log out and log back in.'));
                    setIsLoading(false);
                    return;
                }
                
                const localSchoolData = JSON.parse(storedSchool);

                // Fetch the absolute latest profile directly from DB
                const schoolRes = await fetch(`http://localhost:5000/api/schools/code/${localSchoolData.code}`);
                const schoolData = await schoolRes.json();
                
                // ====================================================
                // SAFELY PARSE ARRAYS
                // ====================================================
                let allowedCourses = [];
                if (schoolData.courses_offered) {
                    try { 
                        allowedCourses = typeof schoolData.courses_offered === 'string' ? JSON.parse(schoolData.courses_offered) : schoolData.courses_offered; 
                    } catch (e) { }
                }
                if (!Array.isArray(allowedCourses)) allowedCourses = [];

                let allowedStreams = [];
                if (schoolData.streams_offered) {
                    try { 
                        allowedStreams = typeof schoolData.streams_offered === 'string' ? JSON.parse(schoolData.streams_offered) : schoolData.streams_offered; 
                    } catch (e) { }
                }
                if (!Array.isArray(allowedStreams)) allowedStreams = [];

                if (allowedCourses.length === 0) {
                    setError(t('no_courses_authorized', 'Your institution has not been assigned any courses yet.'));
                    setIsLoading(false);
                    return;
                }

                const res = await fetch(`http://localhost:5000/api/syllabus/all`);
                const allData = await res.json();
                
                if (res.ok) {
                    // ====================================================
                    // STRICT NORMALIZATION ENGINE
                    // ====================================================
                    let filtered = allData.filter(s => {
                        const syllabusStream = getStreamName(s).trim();
                        const syllabusCourse = (s.course_name || "").trim();

                        const cleanSysStream = syllabusStream.toLowerCase().replace(/[\s\-&]/g, '');
                        const cleanSysCourse = syllabusCourse.toLowerCase().replace(/[\s\-&]/g, '');
                        
                        // Combine them exactly as they would appear in the DB array (e.g. artcraftbeginneri)
                        const cleanCombo = `${cleanSysStream}${cleanSysCourse}`;

                        // 1. STRICT MATCH COURSE (Wildcard removed!)
                        const hasCourse = allowedCourses.some(ac => {
                            const cleanAc = ac.toLowerCase().replace(/[\s\-&]/g, '');
                            // Only match if it's the EXACT Full Combination OR matches a legacy "Course Only" DB entry
                            return cleanAc === cleanCombo || cleanAc === cleanSysCourse;
                        });

                        // 2. MATCH STREAM
                        let hasStream = true;
                        if (allowedStreams.length > 0) {
                            hasStream = allowedStreams.some(as => {
                                const cleanAs = as.toLowerCase().replace(/[\s\-&]/g, '');
                                return cleanAs === cleanSysStream || cleanSysStream === 'general';
                            });
                        }

                        return hasCourse && hasStream;
                    });
                    
                    if (filtered.length > 0) {
                        setAuthorizedSyllabuses(filtered);
                        
                        // Populate Streams correctly for the Tabs
                        const uniqueStreams = [...new Set(filtered.map(s => getStreamName(s)))];
                        setSelectedStream(uniqueStreams[0]);
                        
                        const firstCourseInStream = filtered.find(s => getStreamName(s) === uniqueStreams[0]);
                        handleCourseSelect(firstCourseInStream || filtered[0]); 
                    } else {
                        setError(t('curriculum_updating', 'Authorized curriculum is currently being updated by the administration.'));
                    }
                } else {
                    setError(allData.error || t('fetch_error', "Failed to connect to the curriculum server."));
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
        
        // Standard Theme
        let themeIndex = courseList.indexOf(syllabusObj.course_name);
        if (themeIndex === -1) themeIndex = 0; 
        setTheme(appThemes[themeIndex % appThemes.length]);

        // PA Theme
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
        <div {...secureProps} className="pb-10 max-w-3xl mx-auto">
            
            {/* ================= STREAM SELECTOR ================= */}
            <div className="mb-4 -mx-4 px-4 md:mx-0 md:px-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 px-1">{t('authorized_streams', 'Authorized Streams')}</p>
                <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2 pt-1 px-1 snap-x">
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
                                className={`snap-start shrink-0 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 border shadow-sm ${isSelected ? 'bg-slate-800 text-white border-slate-800 scale-105 shadow-md' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                            >
                                {streamName}
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* ================= FILTERED COURSE SELECTOR ================= */}
            <div className="mb-6 -mx-4 px-4 md:mx-0 md:px-0">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 px-1">{t('authorized_courses', 'Authorized Courses')}</p>
                <div className="flex gap-2 overflow-x-auto custom-scrollbar pb-2 pt-1 px-1 snap-x">
                    {authorizedSyllabuses.filter(s => getStreamName(s) === selectedStream).map((course, idx) => {
                        const isSelected = activeSyllabus?.id === course.id;
                        return (
                            <button 
                                key={idx}
                                onClick={() => handleCourseSelect(course)}
                                className={`snap-start shrink-0 px-5 py-2.5 rounded-xl font-bold text-sm transition-all duration-300 border shadow-sm ${isSelected ? `${currentIsArtAndCraft ? theme.pill : paTheme.topPill} border-transparent scale-105 shadow-md` : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                            >
                                {course.course_name}
                            </button>
                        )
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
                    {currentIsArtAndCraft ? (
                        // ================= ART & CRAFT NATIVE HERO CARD =================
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