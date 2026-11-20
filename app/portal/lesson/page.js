"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

// =========================================================================
// IMPORTANT FOR VS CODE: Uncomment these 2 lines and delete the 3 mock lines below!
// import { useRouter, usePathname } from 'next/navigation';
// import Link from 'next/link';
// =========================================================================

// --- DELETE THESE 3 MOCKS IN VS CODE ---
const useRouter = () => ({ push: (path) => console.log('Navigating to:', path) });
const usePathname = () => '/portal/syllabus';
const Link = ({ children, href, onClick, className }) => (
  <a href={href} onClick={(e) => { e.preventDefault(); if(onClick) onClick(); }} className={className}>{children}</a>
);
// ---------------------------------------

export default function SyllabusPage() {
  const { t, i18n } = useTranslation(); // Add i18n here
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [student, setStudent] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [currentRealWeek, setCurrentRealWeek] = useState(1);
  const [activeWeek, setActiveWeek] = useState(1);
  const sliderRef = useRef(null);

  // Translation States
  const [translatedActiveLesson, setTranslatedActiveLesson] = useState(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [currentLang, setCurrentLang] = useState('en');

  // Premium Pop-up viewer states
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [slideDirection, setSlideDirection] = useState('next');
  const touchStartX = useRef(0);

  const totalWeeks = 52; 
  const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent background scrolling when lightbox is open
  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      setDragOffset(0); // Reset drag state when closed
    }
    return () => { document.body.style.overflow = ''; };
  }, [lightboxIndex]);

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

    const stored = localStorage.getItem('cfac_student');
    if (stored) {
        const parsed = JSON.parse(stored);
        setStudent(parsed);
        fetchLessons(parsed.class_grade);
    } else {
        setLoading(false);
    }
  }, []);

  const fetchLessons = async (courseName) => {
      // 1. SPEED OPTIMIZATION: Check if we already have this student's lessons cached in memory
      const cacheKey = `cfac_lessons_${courseName.replace(/\s+/g, '')}`;
      const cachedData = sessionStorage.getItem(cacheKey);

      if (cachedData) {
          setLessons(JSON.parse(cachedData));
          setLoading(false); // Instantly remove the loading screen!
      }

      try {
          // 2. Silently fetch fresh data in the background
          const res = await fetch('http://localhost:5000/api/lesson-plans');
          if (res.ok) {
              const data = await res.json();
              const myLessons = data.filter(l => 
                  l.course_name && courseName && 
                  l.course_name.trim().toLowerCase() === courseName.trim().toLowerCase()
              );
              
              // Only update state if we didn't have cache, or if we want to ensure it's perfectly synced
              setLessons(myLessons); 
              
              // Save these specific lessons to the phone's memory for next time
              sessionStorage.setItem(cacheKey, JSON.stringify(myLessons));
          }
      } catch(e) {
          console.error("Failed to fetch lessons.");
      } finally {
          // Only flip loading to false here if we didn't already do it via cache
          if (!cachedData) setLoading(false);
      }
  };

  useEffect(() => {
      if (!loading && sliderRef.current) {
          const activeEl = document.getElementById(`week-${activeWeek}`);
          if (activeEl) {
              setTimeout(() => {
                  activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
              }, 100);
          }
      }
  }, [loading, activeWeek]);

  // Derived properties for current week
  const isActiveWeekLocked = activeWeek > currentRealWeek + 4;
  const activeLessonData = lessons.find(l => parseInt(l.week_number) === activeWeek || parseInt(l.week) === activeWeek);
  const activeLessonId = activeLessonData?.id || activeLessonData?.lesson_id; // Standardized primary key grab

  // -------------------------------------------------------------------------
  // AI Translation Engine Integrator
  // -------------------------------------------------------------------------
  useEffect(() => {
      const fetchTranslation = async () => {
          if (!activeLessonId) {
              setTranslatedActiveLesson(null);
              return;
          }

          // Use i18n.language as the primary source of truth, fallback to localStorage
          const activeLang = i18n.language || localStorage.getItem('cfac_language') || 'en';
          setCurrentLang(activeLang);

          if (activeLang === 'en') {
              setTranslatedActiveLesson(null);
              return;
          }

          // Dynamic language naming for the AI prompt
          let langName = 'Local Language';
          if (activeLang === 'bn') langName = 'Bengali';
          else if (activeLang === 'hi') langName = 'Hindi';
          // You can add more languages here if needed

          setIsTranslating(true);
          setTranslatedActiveLesson(null); // Clear previous translation view

          try {
              const res = await fetch('http://localhost:5000/api/lesson-plans/translate', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                      lesson_id: activeLessonId,
                      lang_code: activeLang,
                      lang_name: langName
                  }),
              });

              if (res.ok) {
                  const json = await res.json();
                  console.log("🎯 AI TRANSLATION RESPONSE:", json); // <-- X-Ray Log 1
                  
                  if (json.success && json.translated && json.data) {
                      setTranslatedActiveLesson(json.data);
                  } else {
                      console.warn("⚠️ TRANSLATION EMPTY OR SKIPPED:", json); // <-- X-Ray Log 2
                      setTranslatedActiveLesson(null);
                  }
              } else {
                  const errorText = await res.text();
                  console.error("🔴 BACKEND HTTP ERROR:", res.status, errorText); // <-- X-Ray Log 3
                  setTranslatedActiveLesson(null);
              }
          } catch (error) {
              console.error("🛑 NETWORK/FRONTEND ERROR:", error);
              setTranslatedActiveLesson(null);
          } finally {
              setIsTranslating(false);
          }
      };

      fetchTranslation();
  }, [activeLessonId, activeWeek, i18n.language]); // Added i18n.language as a trigger
  // -------------------------------------------------------------------------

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
  let prevKnowledge = '';
  let evaluation = '';
  let homework = '';
  let learningOutcomes = '';
  let comprehensiveQuestion = '';
  
  // Dynamic Sections Field
  let dynamicSections = [];

  if (activeLessonData) {
      // Media links are kept strictly to original activeLessonData (not translated)
      ytVideoId = getYouTubeId(activeLessonData.video_link || activeLessonData.video_url || '');

      const rawImgString = activeLessonData.file_path || activeLessonData.image_url || activeLessonData.photo_url || '';
      if (rawImgString) {
          try {
              let parsedPaths = rawImgString.startsWith('[') ? JSON.parse(rawImgString) : rawImgString.split(','); 
              images = parsedPaths.map(link => {
                  let path = link.trim().replace(/^["']|["']$/g, ''); 
                  if (!path) return null; 
                  if (path.startsWith('http')) return path;
                  
                  let cleanPath = path.replace(/^\/+/, ''); 
                  if (cleanPath.startsWith('uploads/')) {
                      return `http://localhost:5000/api/${cleanPath}`; 
                  }
                  return `https://cfac.in/${cleanPath}`;
              }).filter(Boolean); 
          } catch(e) {
              console.error("Image parsing error", e);
          }
      }

      // Priority variable extraction (Translated -> Original Data -> Fallback)
      title = (translatedActiveLesson?.topic || translatedActiveLesson?.topic_title || translatedActiveLesson?.title) || 
              (activeLessonData.topic || activeLessonData.topic_title || activeLessonData.title) || 
              t('untitled_lesson');
      
      // Parse dynamic sections safely preferring translated data
      if (translatedActiveLesson?.dynamic_sections) {
          try {
              dynamicSections = typeof translatedActiveLesson.dynamic_sections === 'string' 
                ? JSON.parse(translatedActiveLesson.dynamic_sections) 
                : translatedActiveLesson.dynamic_sections;
          } catch(e) {
              console.error("Failed to parse translated dynamic_sections", e);
          }
      } else if (activeLessonData.dynamic_sections) {
          try {
              dynamicSections = typeof activeLessonData.dynamic_sections === 'string' 
                ? JSON.parse(activeLessonData.dynamic_sections) 
                : activeLessonData.dynamic_sections;
          } catch(e) {
              console.error("Failed to parse dynamic_sections", e);
          }
      }

      // Legacy fallback parsing overrides
      objective = decodeAndCleanHtml((translatedActiveLesson?.general_objectives || translatedActiveLesson?.learning_objective) || (activeLessonData.general_objectives || activeLessonData.learning_objective));
      procedure = decodeAndCleanHtml((translatedActiveLesson?.procedure || translatedActiveLesson?.classwork_procedure || translatedActiveLesson?.description) || (activeLessonData.procedure || activeLessonData.classwork_procedure || activeLessonData.description));
      prevKnowledge = decodeAndCleanHtml(translatedActiveLesson?.previous_knowledge || activeLessonData.previous_knowledge);
      evaluation = decodeAndCleanHtml((translatedActiveLesson?.evaluation || translatedActiveLesson?.assessment) || (activeLessonData.evaluation || activeLessonData.assessment));
      homework = decodeAndCleanHtml((translatedActiveLesson?.home_work || translatedActiveLesson?.homework || translatedActiveLesson?.assignment) || (activeLessonData.home_work || activeLessonData.homework || activeLessonData.assignment));
      learningOutcomes = decodeAndCleanHtml((translatedActiveLesson?.learning_outcomes || translatedActiveLesson?.outcomes) || (activeLessonData.learning_outcomes || activeLessonData.outcomes));
      materials = decodeAndCleanHtml((translatedActiveLesson?.material_required || translatedActiveLesson?.materials_required) || (activeLessonData.material_required || activeLessonData.materials_required));
      comprehensiveQuestion = decodeAndCleanHtml(translatedActiveLesson?.comprehensive_question || activeLessonData.comprehensive_question);
  }

  // APP-LIKE SWIPE LOGIC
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
      if (!title) return { IconComponent: FcBookmark, color: 'bg-gray-500' };
      const t = title.toLowerCase();
      
      if (t.includes('objective') || t.includes('aim') || t.includes('goal') || t.includes('help')) return { IconComponent: FcApproval, color: 'bg-blue-500' };
      if (t.includes('material') || t.includes('require') || t.includes('tool')) return { IconComponent: FcPackage, color: 'bg-rose-500' };
      if (t.includes('procedure') || t.includes('method') || t.includes('step') || t.includes('classwork')) return { IconComponent: FcReading, color: 'bg-indigo-600' };
      if (t.includes('knowledge') || t.includes('previous') || t.includes('background')) return { IconComponent: FcIdea, color: 'bg-purple-500' };
      if (t.includes('question') || t.includes('comprehensive') || t.includes('quiz')) return { IconComponent: FcQuestions, color: 'bg-amber-500' };
      if (t.includes('outcome') || t.includes('learn') || t.includes('result')) return { IconComponent: FcGraduationCap, color: 'bg-green-500' };
      if (t.includes('homework') || t.includes('home') || t.includes('assignment')) return { IconComponent: FcHome, color: 'bg-cyan-500' };
      if (t.includes('evaluate') || t.includes('assess') || t.includes('test') || t.includes('remark')) return { IconComponent: FcSurvey, color: 'bg-teal-500' };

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
                        alt={t('expanded_view_alt')} 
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
                        <span className="text-white/50 text-[10px] uppercase tracking-widest md:hidden">{t('swipe_to_browse')}</span>
                    </div>
                )}
            </div>
        </div>
    );
  };

  if (loading) return <div className="flex justify-center items-center h-64 text-blue-600 font-bold animate-pulse">{t('loading_syllabus_engine')}</div>;
  if (!student) return <div className="p-8 text-center text-red-500 font-bold">{t('please_log_in_lessons')}</div>;

  return (
    <>
      <style jsx global>{`
        .rich-text-content { word-wrap: break-word !important; overflow-wrap: break-word !important; white-space: normal !important; max-width: 100%; }
        .rich-text-content ul { list-style-type: disc !important; padding-left: 1.5rem !important; margin-top: 0.5rem; margin-bottom: 0.5rem; }
        .rich-text-content ol { list-style-type: decimal !important; padding-left: 1.5rem !important; margin-top: 0.5rem; margin-bottom: 0.5rem; }
        .rich-text-content li { margin-bottom: 0.5rem; line-height: 1.7; }
        .rich-text-content p { margin-bottom: 0.5rem; line-height: 1.7; }
        .rich-text-content strong, .rich-text-content b { font-weight: 800 !important; color: #111827; }

        /* NEW FLOATING ANIMATION */
        @keyframes float {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-20px) rotate(8deg); }
        }
        .animate-float {
            animation: float 6s ease-in-out infinite;
        }
		
		@keyframes fadeInBg {
            0% { opacity: 0; }
            100% { opacity: 1; }
        }
        .animate-fade-in-bg {
            animation: fadeInBg 0.3s ease-out forwards;
        }

        @keyframes slideInRight {
            0% { transform: translateX(40px) scale(0.98); opacity: 0; }
            100% { transform: translateX(0) scale(1); opacity: 1; }
        }
        @keyframes slideInLeft {
            0% { transform: translateX(-40px) scale(0.98); opacity: 0; }
            100% { transform: translateX(0) scale(1); opacity: 1; }
        }
        .animate-slide-in-right {
            animation: slideInRight 0.35s cubic-bezier(0.25, 1, 0.5, 1) forwards;
        }
        .animate-slide-in-left {
            animation: slideInLeft 0.35s cubic-bezier(0.25, 1, 0.5, 1) forwards;
        }
      `}</style>

      {mounted && createPortal(renderLightbox(), document.body)}

      <div className="space-y-6 animate-fade-in pb-2 font-sans max-w-7xl mx-auto relative">
      
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">{t('cfac_lesson_plan')}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('course_curriculum_for')} <span className="font-bold text-blue-600">{student.class_grade}</span></p>
        </div>
        <div className="bg-blue-50 border border-blue-100 px-5 py-3 rounded-xl text-center shadow-inner shrink-0 w-full md:w-auto">
            <p className="text-[10px] uppercase font-bold text-blue-500 tracking-widest mb-1">{t('current_academic_week')}</p>
            <p className="text-2xl font-black text-blue-800 leading-none">{t('week_text')} {currentRealWeek}</p>
            <p className="text-[10px] font-bold text-blue-600 mt-1.5 bg-blue-100/50 py-1 px-3 rounded-md inline-block">{getWeekDates(currentRealWeek)}</p>
        </div>
      </div>

      <div className="relative">
          <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[#f8fafc] to-transparent z-10 pointer-events-none"></div>
          <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#f8fafc] to-transparent z-10 pointer-events-none"></div>

          <div 
            ref={sliderRef}
            className="flex overflow-x-auto gap-3 py-4 px-2 snap-x snap-mandatory scroll-smooth hide-scrollbar"
            style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}
          >
              {weeksArray.map((week) => {
                  const isCurrent = week === currentRealWeek;
                  const isLocked = week > currentRealWeek + 4;
                  const isSelected = week === activeWeek;
                  const hasData = lessons.some(l => parseInt(l.week_number) === week || parseInt(l.week) === week);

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
                          {isCurrent && <span className={`absolute -top-3 px-2 py-0.5 text-[9px] font-black rounded-full uppercase tracking-wider shadow-sm ${isSelected ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'}`}>{t('live_status')}</span>}
                          
                          {isLocked ? <span className="text-xl mb-1 opacity-70">🔒</span> : <span className={`text-sm font-bold uppercase tracking-widest mb-1 ${isSelected ? 'text-blue-200' : 'text-gray-400'}`}>{t('wk_abbr')}</span>}
                          <span className={`text-2xl font-black ${isLocked ? 'text-gray-300' : 'mb-1'}`}>{week}</span>
                          
                          {!isLocked && <span className={`text-[9px] font-bold uppercase tracking-wider ${isSelected ? 'text-blue-200' : 'text-gray-400'}`}>{getWeekDates(week)}</span>}
                      </button>
                  );
              })}
          </div>
      </div>

      <div className="mt-4">
          
          {isActiveWeekLocked ? (
              <div className="bg-white rounded-3xl p-10 shadow-sm border border-gray-100 text-center relative overflow-hidden">
                  <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-gray-100 shadow-inner">
                      <span className="text-4xl filter drop-shadow-sm">🔒</span>
                  </div>
                  <h3 className="text-2xl font-black text-gray-800 mb-2">{t('lesson_locked_title')}</h3>
                  <p className="text-gray-500 max-w-md mx-auto leading-relaxed">{t('lesson_locked_desc_start')} {activeWeek} {t('lesson_locked_desc_end')}</p>
                  <button onClick={() => setActiveWeek(currentRealWeek)} className="mt-8 bg-blue-50 text-blue-700 font-bold py-3 px-8 rounded-xl hover:bg-blue-100 transition-colors shadow-sm">{t('return_to_current_week')}</button>
              </div>

          ) : activeLessonData ? (
              isTranslating ? (
                  <div className="bg-white rounded-3xl p-6 md:p-16 shadow-sm border border-gray-100 flex flex-col items-center justify-center min-h-[400px] relative overflow-hidden">
                      
                      {/* Floating Multilingual Alphabets Background */}
                      <div className="absolute inset-0 pointer-events-none opacity-[0.06] overflow-hidden select-none">
                          <span className="absolute animate-float text-6xl font-black text-blue-600" style={{ top: '10%', left: '10%', animationDelay: '0s' }}>A</span>
                          <span className="absolute animate-float text-7xl font-black text-indigo-600" style={{ top: '20%', right: '15%', animationDelay: '1s' }}>অ</span>
                          <span className="absolute animate-float text-5xl font-black text-purple-600" style={{ bottom: '15%', left: '20%', animationDelay: '2s' }}>अ</span>
                          <span className="absolute animate-float text-6xl font-black text-rose-600" style={{ bottom: '20%', right: '10%', animationDelay: '0.5s' }}>あ</span>
                          <span className="absolute animate-float text-7xl font-black text-amber-600" style={{ top: '40%', left: '5%', animationDelay: '1.5s' }}>A</span>
                          <span className="absolute animate-float text-5xl font-black text-teal-600" style={{ top: '50%', right: '5%', animationDelay: '2.5s' }}>ع</span>
                      </div>
                      
                      {/* Interactive Loader Content */}
                      <div className="relative z-10 flex flex-col items-center text-center">
                          <div className="relative w-20 h-20 mb-8">
                              <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
                              <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                              <div className="absolute inset-0 flex items-center justify-center text-2xl drop-shadow-sm">✨</div>
                          </div>
                          <h3 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight mb-3">AI Translation in Progress</h3>
                          <p className="text-slate-500 font-medium text-sm md:text-base max-w-xs">
                              Seamlessly structuring your curriculum into <span className="text-indigo-600 font-black uppercase tracking-widest">{currentLang === 'bn' ? 'Bengali' : currentLang === 'hi' ? 'Hindi' : 'your language'}</span>...
                          </p>
                      </div>
                  </div>
              ) : (
                  <>
                  <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-100 flex flex-col">
                      
                      {(ytVideoId || images.length > 0) && (
                          <div className="w-full border-b border-gray-100 flex flex-col bg-white">
                              
                              {ytVideoId && (
                                  <div className="w-full bg-black aspect-video relative">
                                      <iframe src={`https://www.youtube.com/embed/${ytVideoId}?rel=0`} title={t('lesson_video_title')} className="absolute inset-0 w-full h-full border-0" allowFullScreen></iframe>
                                  </div>
                              )}

                              {images.length > 0 && (
                                  <div className={`w-full ${ytVideoId ? 'p-5 bg-gray-50/50 border-t border-gray-200' : 'p-0 bg-gray-50/30'}`}>
                                      
                                      {ytVideoId && (
                                          <h4 className="text-[11px] font-black text-gray-500 mb-3 uppercase tracking-widest flex items-center gap-2">
                                              <span>📸</span> {t('attached_reference_photos')}
                                          </h4>
                                      )}

                                      <div className={`flex overflow-x-auto snap-x snap-mandatory hide-scrollbar ${ytVideoId ? 'gap-3 pb-2' : 'gap-0'}`} style={{ msOverflowStyle: 'none', scrollbarWidth: 'none' }}>
                                          {images.map((img, idx) => (
                                              <div 
                                                  key={idx} 
                                                  onClick={() => setLightboxIndex(idx)}
                                                  className={`relative flex-shrink-0 snap-center cursor-pointer group overflow-hidden ${ytVideoId ? 'w-32 h-24 rounded-xl shadow-sm border border-gray-200' : 'w-full aspect-[16/9] max-h-[600px] bg-black/5 flex items-center justify-center'}`}
                                              >
                                                  <img 
    src={encodeURI(img)} 
    alt={`${t('slide_alt')} ${idx+1}`} 
    loading="lazy" 
    decoding="async" 
    className={`w-full h-full ${ytVideoId ? 'object-cover transition-transform duration-500 group-hover:scale-110' : 'object-contain'}`} 
/>
                                                  
                                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                                                      <span className={`bg-white/90 text-gray-900 font-bold rounded-full opacity-0 group-hover:opacity-100 backdrop-blur-sm shadow-sm transition-all transform translate-y-2 group-hover:translate-y-0 ${ytVideoId ? 'text-[10px] px-2 py-1' : 'text-sm px-4 py-2'}`}>
                                                          {t('tap_to_expand')}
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
                                                  <span>❮</span> {t('swipe_to_see_more_photos')} <span>❯</span>
                                              </span>
                                          </div>
                                      )}
                                  </div>
                              )}
                          </div>
                      )}

                      <div className="p-6 md:p-10 bg-white border-b border-gray-100">
                          <span className="bg-blue-50 text-blue-700 text-xs font-black px-4 py-1.5 rounded-lg w-max uppercase tracking-widest mb-4 inline-flex items-center gap-2">
                              {t('week_text')} {activeWeek} <span className="w-1 h-1 rounded-full bg-blue-300"></span> {getWeekDates(activeWeek)}
                          </span>
                          <h3 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tight leading-tight">
                              {title}
                          </h3>
                      </div>

                      <div className="p-6 md:p-10 bg-gray-50/30">
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                              
                              {/* DYNAMIC RENDERING LOGIC */}
                              {dynamicSections && dynamicSections.length > 0 ? (
                                  (() => {
                                      // 1. Find the indexes of sections meant for teachers from the ORIGINAL English data
                                      let originalDynamic = [];
                                      try {
                                          originalDynamic = typeof activeLessonData.dynamic_sections === 'string' 
                                            ? JSON.parse(activeLessonData.dynamic_sections) 
                                            : (activeLessonData.dynamic_sections || []);
                                      } catch(e) {}

                                      const hiddenIndexes = originalDynamic.map((sec, idx) => {
                                          const sectionTitle = (sec.title || sec.heading || '').toLowerCase();
                                          return sectionTitle.includes('teaching') ? idx : -1;
                                      }).filter(idx => idx !== -1);

                                      // 2. Filter out those exact indexes from the TRANSLATED data
                                      const visibleSections = dynamicSections.filter((_, idx) => !hiddenIndexes.includes(idx));

                                      return (
                                          <>
                                              <div className="lg:col-span-8 flex flex-col space-y-8">
                                                  {visibleSections.filter((_, i) => i % 2 === 0).map((sec, idx) => {
                                                      const { IconComponent, color } = getSmartSectionStyles(sec.title || sec.heading);
                                                      return (
                                                          <SectionBox 
                                                              key={sec.id || idx} 
                                                              title={sec.title || sec.heading || t('section_info_fallback')} 
                                                              IconComponent={IconComponent} 
                                                              content={decodeAndCleanHtml(sec.content)} 
                                                              accentColor={color} 
                                                          />
                                                      );
                                                  })}
                                              </div>
                                              <div className="lg:col-span-4 flex flex-col space-y-8">
                                                  {visibleSections.filter((_, i) => i % 2 !== 0).map((sec, idx) => {
                                                      const { IconComponent, color } = getSmartSectionStyles(sec.title || sec.heading);
                                                      return (
                                                          <SectionBox 
                                                              key={sec.id || idx} 
                                                              title={sec.title || sec.heading || t('additional_info_fallback')} 
                                                              IconComponent={IconComponent} 
                                                              content={decodeAndCleanHtml(sec.content)} 
                                                              accentColor={color} 
                                                          />
                                                      );
                                                  })}
                                              </div>
                                          </>
                                      );
                                  })()
                              ) : (
                                  <>
                                      {/* LEGACY RENDERING (Fallback for old lessons) */}
                                      <div className="lg:col-span-8 flex flex-col space-y-8">
                                          <SectionBox title={t('general_objectives')} IconComponent={FcApproval} content={objective} accentColor="bg-blue-500" />
                                          <SectionBox title={t('previous_knowledge')} IconComponent={FcIdea} content={prevKnowledge} accentColor="bg-purple-500" />
                                          <SectionBox title={t('classwork_procedure')} IconComponent={FcReading} content={procedure} accentColor="bg-indigo-600" />
                                          <SectionBox title={t('comprehensive_question')} IconComponent={FcQuestions} content={comprehensiveQuestion} accentColor="bg-amber-500" />
                                      </div>
                                      <div className="lg:col-span-4 flex flex-col space-y-8">
                                          <SectionBox title={t('learning_outcomes')} IconComponent={FcGraduationCap} content={learningOutcomes} accentColor="bg-green-500" />
                                          <SectionBox title={t('materials_required')} IconComponent={FcPackage} content={materials} accentColor="bg-rose-500" />
                                          <SectionBox title={t('evaluation_assessment')} IconComponent={FcSurvey} content={evaluation} accentColor="bg-teal-500" />
                                          <SectionBox title={t('home_work')} IconComponent={FcHome} content={homework} accentColor="bg-cyan-500" />
                                      </div>
                                  </>
                              )}

                          </div>
                      </div>

                  </div>
                  
                  <div className="mt-4 max-w-4xl mx-auto w-full px-1">
                      <div className="bg-red-50/80 border border-red-100 rounded-2xl p-4 shadow-sm">
                          <p className="text-red-800 text-[12px] md:text-[13px] leading-relaxed text-left font-medium">
                              <span className="font-bold uppercase tracking-wider text-red-600 mr-1 text-[11px]">Note:</span>
                              This lesson plan is an indicative prepared by CFAC; however teachers may adapt topics, activities, homework, etc as per convenience. Students are advised to confirm the lesson topic with the authorities before attending the class.
                          </p>
                      </div>
                  </div>
                  
                  </>
              )

          ) : (
              <div className="bg-white rounded-3xl p-12 shadow-sm border border-gray-100 text-center border-dashed border-2">
                  <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">🗓️</div>
                  <h3 className="text-xl font-bold text-gray-800 mb-2">{t('no_lesson_scheduled')}</h3>
                  <p className="text-gray-500">{t('no_assigned_topics_start')} {activeWeek} {t('no_assigned_topics_end')}</p>
              </div>
          )}

      </div>
      </div>
    </>
  );
}