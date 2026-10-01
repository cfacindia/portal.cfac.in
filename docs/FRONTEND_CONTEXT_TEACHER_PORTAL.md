=== TEACHER-PORTAL FRONTEND LOGIC SKELETON ===


==================================================
🎨 FRONTEND DESIGN & UI MANIFESTO
==================================================
> **Note to AI:** This project is a frontend-only portal. 
> Heavy JSX/UI code has been truncated from the files below to save context space.
> When generating new components, match the existing design language.
==================================================


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/downloads/page.jsx
--------------------------------------------------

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
            const res = await fetch('https://cfac.in/api/downloads');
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

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/events/page.jsx
--------------------------------------------------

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
            const res = await fetch(`https://cfac.in/api/events/school/${schoolCode}`);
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

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/gallery/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function StudentHallOfFame() {
    const [student, setStudent] = useState(null);
    const [schoolName, setSchoolName] = useState('');
    const [artworks, setArtworks] = useState([]);
    const [customConfig, setCustomConfig] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInitialData = async () => {
            const stored = localStorage.getItem('cfac_student');
            if (!stored) { setLoading(false); return; }
            const parsed = JSON.parse(stored);
            setStudent(parsed);
            
            try {
                const schRes = await fetch(`https://cfac.in/api/schools/code/${parsed.school_code}`);
                const schData = await schRes.json();
                setSchoolName(schData.name || parsed.school_code);
                
                let features = {};
                try { features = typeof schData.features_config === 'string' ? JSON.parse(schData.features_config) : (schData.features_config || {}); } catch(e){}
                setCustomConfig(features.gallery_custom || null);
                
                const galRes = await fetch(`https://cfac.in/api/gallery/${parsed.school_code}`);
                if (galRes.ok) setArtworks(await galRes.json());
            } catch (e) {} finally { setLoading(false); }
        };
        fetchInitialData();
    }, []);

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/layout.js
--------------------------------------------------

"use client";
import React, { useEffect, useState } from 'react';

export default function TeacherPortalLayout({ children }) {
    const [teacher, setTeacher] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentPath, setCurrentPath] = useState('');
    const [mounted, setMounted] = useState(false);

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [pageAnimation, setPageAnimation] = useState('app-page-enter');

    useEffect(() => {
        setMounted(true);
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        setCurrentPath(path);

        if (path === '/teacher-portal/login') {
            setLoading(false);
            return;
        }

        const stored = localStorage.getItem('cfac_teacher');
        if (!stored) {
            window.location.href = '/teacher-portal/login';
            return;
        }

        const parsedTeacher = JSON.parse(stored);
        setTeacher(parsedTeacher);
        
        // =========================================================
        // FIXED: LIVE SYNC WITH SCHOOL FEATURES CONFIG
        // =========================================================
        fetch(`https://cfac.in/api/schools/code/${parsedTeacher.school_code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedTeacher.features_config || {};
                }
                setFeatures(liveFeatures);
                // Update local storage invisibly so the session stays perfectly synced!
                localStorage.setItem('cfac_teacher', JSON.stringify({ ...parsedTeacher, features_config: liveFeatures }));
                setLoading(false);
            })
            .catch(err => {
                setFeatures(parsedTeacher.features_config || {});
                setLoading(false);
            });
    }, []);

    useEffect(() => {
        setPageAnimation('app-page-reset');
        const timer = setTimeout(() => { setPageAnimation('app-page-enter'); }, 10);
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/lessons/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';

export default function TeacherSyllabusModule() {
    const [teacher, setTeacher] = useState(null);
    const [authorizedCourses, setAuthorizedCourses] = useState([]);
    const [syllabusData, setSyllabusData] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [selectedCourse, setSelectedCourse] = useState('');
    
    // Timeline States
    const [currentRealWeek, setCurrentRealWeek] = useState(1);
    const [activeWeek, setActiveWeek] = useState(1);
    const sliderRef = useRef(null);

    const totalWeeks = 48; 
    const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

    const normalize = (str) => (str || '').toLowerCase().replace(/\s+/g, ' ').trim();

    useEffect(() => {
        const calculateAcademicWeek = () => {
            const now = new Date();
            const year = now.getFullYear();
            const janFirst = new Date(year, 0, 1);
            const diffTime = Math.abs(now - janFirst);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            let calcWeek = Math.floor(diffDays / 7) + 1;
            
            if (calcWeek > totalWeeks) calcWeek = totalWeeks;
            if (calcWeek < 1) calcWeek = 1;
            
            setCurrentRealWeek(calcWeek);
            setActiveWeek(calcWeek);
        };

        calculateAcademicWeek();

        const stored = localStorage.getItem('cfac_teacher');
        if (!stored) {
            window.location.href = '/teacher-portal/login';
            return;
        }
        const parsedTeacher = JSON.parse(stored);
        setTeacher(parsedTeacher);
        
        // Extract Assigned Courses Robustly
        let myCourses = [];
        try {
            let raw = parsedTeacher.assigned_courses;
            while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
            if (Array.isArray(raw)) myCourses = raw;
        } catch(e) {}

        const cleanCourses = myCourses.map(c => c.includes(" - ") ? c.split(" - ")[1] : c);
        setAuthorizedCourses([...new Set(cleanCourses)]);
        if (cleanCourses.length > 0) setSelectedCourse(cleanCourses[0]);

        loadSyllabusData(cleanCourses);
    }, []);

    const loadSyllabusData = async (myCourses) => {
        try {
            const lpRes = await fetch('https://cfac.in/api/lesson-plans');
            if (lpRes.ok) {
                const allSyllabus = await lpRes.json();
                // ONLY ALLOW THEIR ASSIGNED COURSES
                const filteredSyllabus = allSyllabus.filter(item => {
                    const apiCourse = normalize(item.course_name || item.class_grade || item.course);
                    return myCourses.some(mc => {
                        const tCourse = normalize(mc);
                        return tCourse === apiCourse || tCourse.includes(apiCourse) || apiCourse.includes(tCourse);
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

    useEffect(() => {
        if (!loading && sliderRef.current && authorizedCourses.length > 0) {
            const scrollToActive = () => {
                const activeEl = document.getElementById(`week-${activeWeek}`);
                if (activeEl) {
                    activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            };
            setTimeout(scrollToActive, 100);
            setTimeout(scrollToActive, 400);
        }
    }, [loading, activeWeek, selectedCourse, authorizedCourses]);

    const handleCourseChange = (course) => {
        setSelectedCourse(course);
        setActiveWeek(currentRealWeek); 
    };

    const activeCourseSyllabus = syllabusData.filter(item => {
        const apiCourse = normalize(item.course_name || item.class_grade || item.course);
        const sel = normalize(selectedCourse);
        return sel === apiCourse || sel.includes(apiCourse) || apiCourse.includes(sel);
    });

    const activeLessonData = activeCourseSyllabus.find(l => parseInt(l.week_number || l.week) === activeWeek);

    // =======================================================================
    // THE 12-WEEK ADMIN LOCK ENGINE (Teachers also restricted!)
    // =======================================================================
    const isActiveWeekLocked = activeWeek > currentRealWeek + 12;

    const getYouTubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/lessons/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

export default function TeacherSyllabusModule() {
    const [teacher, setTeacher] = useState(null);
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

    const totalWeeks = 48; 
    const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

    const normalize = (str) => (str || '').toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();

    // Prevent background scrolling when lightbox is open
    useEffect(() => {
        if (lightboxIndex !== null) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
            setDragOffset(0);
        }
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/login/page.jsx
--------------------------------------------------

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
            const res = await fetch('https://cfac.in/api/teacher/login', {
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

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/notices/page.jsx
--------------------------------------------------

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
            const res = await fetch(`https://cfac.in/api/notices/school/${schoolCode}?audience=Teachers`);
            if (res.ok) {
                setNotices(await res.json());
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/page.jsx
--------------------------------------------------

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

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/teacher-portal/syllabus/page.jsx
--------------------------------------------------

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
                    fetch(`https://cfac.in/api/teachers/${localTeacherData.school_code}`),
                    fetch(`https://cfac.in/api/syllabus/all`)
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

    if (isLoading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}

