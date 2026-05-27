"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FiChevronRight, FiMessageCircle } from 'react-icons/fi';
import { IoLanguage } from 'react-icons/io5';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css'; 

export default function AppTour({ setIsMobileMenuOpen }) {
    const { t, i18n } = useTranslation();
    const [isMobile, setIsMobile] = useState(true);
    
    const [showWelcomeGate, setShowWelcomeGate] = useState(false);
    const [showOtherLangs, setShowOtherLangs] = useState(false);
    
    // Tracks when the tour is actively running
    const [isTourActive, setIsTourActive] = useState(false);
    
    // New state to wait for translations to load
    const [pendingTour, setPendingTour] = useState(false); 

    // ========================================================
    // 🛡️ THE JAVASCRIPT CAPTURE INTERCEPTOR 
    // ========================================================
    useEffect(() => {
        if (!isTourActive) return;

        const blockClicks = (e) => {
            if (e.target.closest('.driver-popover')) return;
            e.preventDefault();
            e.stopPropagation();
        };

        window.addEventListener('click', blockClicks, true);
        window.addEventListener('touchstart', blockClicks, { capture: true, passive: false });

        return () => {
            window.removeEventListener('click', blockClicks, true);
            window.removeEventListener('touchstart', blockClicks, true);
        };
    }, [isTourActive]);

    // ========================================================
    // INITIALIZATION & REVISIT LOGIC
    // ========================================================
    useEffect(() => {
        setIsMobile(window.innerWidth < 768);
        const handleResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', handleResize);

        // Production Logic: Only show if they haven't seen it
        const hasSeenTour = localStorage.getItem('cfac_has_seen_tour');
        if (!hasSeenTour && window.innerWidth < 768) {
            const timer = setTimeout(() => setShowWelcomeGate(true), 1000);
            return () => clearTimeout(timer);
        }

        // Global Listener to Revisit the Tour Later
        const handleRestartTour = () => {
            localStorage.removeItem('cfac_has_seen_tour');
            setShowWelcomeGate(true);
        };
        window.addEventListener('restart_cfac_tour', handleRestartTour);

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('restart_cfac_tour', handleRestartTour);
        };
    }, []);

    // Safely launch the tour only after language state triggers it
    useEffect(() => {
        if (pendingTour) {
            initiateDriverTour();
            setPendingTour(false);
        }
    }, [pendingTour, t]);

    // Converted to a function to ensure fresh translations on every call
    const getTourSteps = () => [
        { element: '#tour-mobile-lang', popover: { title: t('tour_lang_title', 'Application Language'), description: t('tour_lang_desc', 'The application language can be changed here. Parents and students can seamlessly switch between English and regional languages anytime for a better understanding.'), side: 'bottom', align: 'center' } },
        { element: '#tour-mobile-profile', popover: { title: t('tour_profile_title', 'Quick Profile Setup'), description: t('tour_profile_desc', 'This is the secure hub for digital IDs, personal details, and account security. The portal password can also be updated directly from this menu.'), side: 'bottom', align: 'end' } },
        { element: '#tour-dock-home', popover: { title: t('tour_home_title', 'Main Dashboard'), description: t('tour_home_desc', 'The central academic command center. It provides an instant overview of recent notifications, upcoming tasks, and quick summaries of all essential modules.'), side: 'top', align: 'start' } },
        { element: '#tour-dock-lesson', popover: { title: t('tour_lesson_title', 'Track Lesson Plans'), description: t('tour_lesson_desc', 'The academic tracker. This section displays day-by-day lesson plans, assignments, and specific topics currently being covered by the faculty.'), side: 'top', align: 'center' } },
        { element: '#tour-dock-fees', popover: { title: t('tour_fees_title', 'Financial Desk'), description: t('tour_fees_desc', 'The financial overview. Parents can view clear tuition fee breakdowns, check past payment history, and monitor any pending invoices securely.'), side: 'top', align: 'center' } },
        { element: '#tour-dock-menu', popover: { title: t('tour_menu_title', 'The Master Menu'), description: t('tour_menu_desc', 'The Master Menu contains the full suite of CFAC academic tools, including syllabus downloads, event calendars, examination results, and more.'), side: 'top', align: 'end' } },
        
        { element: '#tour-menu-profile', popover: { title: t('tour_menu_prof_title', 'Detailed Profile'), description: t('tour_menu_prof_desc', 'A deeper dive into student records. This is where contact information, emergency details, and registered addresses are kept up to date.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-lesson', popover: { title: t('tour_menu_les_title', 'Daily Academics'), description: t('tour_menu_les_desc', 'The detailed progress of all enrolled courses, ensuring students remain completely aligned with the faculty’s teaching schedule.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-syllabus', popover: { title: t('tour_syllabus_title', 'Course Syllabus'), description: t('tour_syllabus_desc', 'The complete academic curriculum. This area outlines exactly what subjects, techniques, and specialized topics will be mastered this year.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-fees', popover: { title: t('tour_menu_fee_title', 'Manage Fees'), description: t('tour_menu_fee_desc', 'A dedicated space to manage financial obligations, download official receipts, and plan for upcoming academic installments.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-downloads', popover: { title: t('tour_menu_down_title', 'Digital Download Hub'), description: t('tour_menu_down_desc', 'The digital library. This hub holds vital study materials, important school documents, and extra resources shared directly by the faculty.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-notices', popover: { title: t('tour_menu_not_title', 'Official Notice Board'), description: t('tour_menu_not_desc', 'The official communication channel for instant updates regarding school holidays, urgent administrative announcements, and institutional circulars.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-results', popover: { title: t('tour_menu_res_title', 'Examination Results'), description: t('tour_menu_res_desc', 'The academic performance center. It holds detailed examination reports, official grades, and term-wise performance analytics.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-events', popover: { title: t('tour_menu_ev_title', 'Events & Calendar'), description: t('tour_menu_ev_desc', 'The institutional calendar for keeping track of upcoming cultural fests, academic competitions, and important school celebrations.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-gallery', popover: { title: t('tour_menu_gal_title', 'Hall of Fame'), description: t('tour_menu_gal_desc', 'The showcase of excellence. This gallery features outstanding artworks, national achievements, and creative projects from the talented student community.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-olympiad', popover: { title: t('tour_menu_oly_title', 'National Art Olympiad'), description: t('tour_menu_oly_desc', 'The gateway to the premier National Art Olympiad, containing all the information needed to participate and showcase talent on a massive stage.'), side: 'right', align: 'start' } },
        { element: '#tour-menu-support', popover: { title: t('tour_support_title', 'Help & Support'), description: t('tour_support_desc', 'The direct line for assistance. The CFAC support team can be contacted here for any technical, financial, or administrative queries.'), side: 'right', align: 'start' } }
    ];

    const startTourSequence = async (langCode) => {
        // Await the language change so JSON files load first
        await i18n.changeLanguage(langCode);
        
        localStorage.setItem('cfac_language', langCode);
        setShowWelcomeGate(false);
        
        // Trigger the useEffect to initiate the tour with fresh translations
        setPendingTour(true);
    };

    const initiateDriverTour = () => {
        // Use the function instead of the static array
        const availableSteps = getTourSteps().filter(s => document.querySelector(s.element));
        
        setIsTourActive(true);

        const driverObj = driver({
            allowClose: false, 
            showProgress: true,
            animate: true,
            overlayColor: 'rgba(15, 23, 42, 0.85)', // Deep, rich overlay (no blur) for perfect contrast
            progressText: '{{current}} / {{total}}',
            nextBtnText: t('tour_next', 'Next') + ' ❯',
            prevBtnText: '❮ ' + t('tour_back', 'Back'),
            doneBtnText: t('tour_finish', 'Finish') + ' ✔',
            
            onNextClick: (element, step) => {
                if (step.element === '#tour-dock-menu') {
                    setIsMobileMenuOpen(true);
                    setTimeout(() => driverObj.moveNext(), 450); 
                } else {
                    driverObj.moveNext();
                }
            },
            onPrevClick: (element, step) => {
                if (step.element === '#tour-menu-profile') {
                    setIsMobileMenuOpen(false);
                    setTimeout(() => driverObj.movePrevious(), 450); 
                } else {
                    driverObj.movePrevious();
                }
            },
            onDestroyed: () => {
                setIsTourActive(false);
                localStorage.setItem('cfac_has_seen_tour', 'true');
                setIsMobileMenuOpen(false);
            },
            steps: availableSteps
        });

        driverObj.drive();
    };

    const coreLanguages = [
        { code: 'en', native: 'I understand English' },
        { code: 'hi', native: 'मुझे हिंदी समझ आता है' },
        { code: 'bn', native: 'আমি বাংলা বুঝি' },
    ];
    
    const extendedLanguages = [
        { code: 'gu', native: 'હું ગુજરાતી સમજું છું' },
        { code: 'mr', native: 'मला मराठी समजते' },
        { code: 'ta', native: 'எனக்கு தமிழ் புரியும்' },
        { code: 'tl', native: 'నాకు తెలుగు అర్థమవుతుంది' },
        { code: 'kn', native: 'ನನಗೆ ಕನ್ನಡ ಅರ್ಥವಾಗುತ್ತದೆ' },
        { code: 'ml', native: 'എനിക്ക് മലയാളം മനസ്സിലാകും' },
        { code: 'pn', native: 'ਮੈਨੂੰ ਪੰਜਾਬੀ ਸਮਝ ਆਉਂਦੀ ਹੈ' },
        { code: 'od', native: 'ମୁଁ ଓଡ଼ିଆ ବୁଝିପାରେ' },
        { code: 'asm', native: 'মই অসমীয়া বুজি পাওঁ' }
    ];

    if (!isMobile) return null;

    return (
        <>
            {/* THE NUCLEAR CLICK SHIELD */}
            {isTourActive && (
                <div 
                    className="fixed inset-0 w-full h-full"
                    style={{ zIndex: 100005 }} 
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                    onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); }}
                />
            )}

            {/* ========================================================
                SLEEK, MODERN, HIGH-CONTRAST UI (NO BLUR) 
                ======================================================== */}
            <style dangerouslySetInnerHTML={{__html: `
                /* Driver Overrides for maximum crispness and smooth native movement */
                .driver-active-element { z-index: 100001 !important; pointer-events: none !important; }
                .driver-overlay { z-index: 100000 !important; touch-action: none !important; }
                
                .driver-popover { 
                    z-index: 100010 !important; 
                    border-radius: 20px !important; 
                    background: #ffffff !important;
                    border: 1px solid rgba(0, 0, 0, 0.05) !important; 
                    box-shadow: 0 20px 40px -8px rgba(15, 23, 42, 0.2), 0 0 4px rgba(15, 23, 42, 0.05) !important; 
                    padding: 0 !important; 
                    overflow: hidden !important; 
                    font-family: 'Outfit', sans-serif !important; 
                    min-width: 320px !important; 
                    /* Notice: NO animations or transforms here to guarantee 100% sharp text rendering */
                }
                
                .driver-popover-title { 
                    background: #ffffff !important; 
                    color: #0f172a !important; 
                    padding: 24px 24px 12px !important; 
                    font-size: 19px !important; 
                    font-weight: 800 !important; 
                    letter-spacing: -0.02em !important;
                    margin: 0 !important; 
                }
                
                .driver-popover-description { 
                    padding: 0 24px 24px !important; 
                    color: #475569 !important; 
                    font-size: 15px !important; 
                    font-weight: 400 !important; 
                    line-height: 1.6 !important; 
                }
                
                .driver-popover-footer { 
                    background: #f8fafc !important; 
                    padding: 16px 24px !important; 
                    border-top: 1px solid #f1f5f9 !important; 
                    display: flex !important; 
                    align-items: center !important; 
                    justify-content: space-between !important; 
                }
                
                .driver-popover-progress-text { 
                    color: #64748b !important; 
                    font-weight: 700 !important; 
                    font-size: 13px !important; 
                    letter-spacing: 0.03em !important; 
                    flex-shrink: 0 !important;
                }

                .driver-popover-navigation-btns {
                    display: flex !important;
                    align-items: center !important;
                    gap: 12px !important;
                }
                
                .driver-popover-next-btn { 
                    background: #0f172a !important; 
                    color: white !important; 
                    border: none !important; 
                    border-radius: 12px !important; 
                    padding: 12px 20px !important; 
                    font-weight: 700 !important; 
                    box-shadow: 0 4px 12px rgba(15, 23, 42, 0.2) !important; 
                    transition: background 0.2s ease !important; 
                    font-family: 'Outfit', sans-serif !important;
                }
                .driver-popover-next-btn:active { background: #1e293b !important; }
                
                .driver-popover-prev-btn { 
                    background: transparent !important; 
                    color: #64748b !important; 
                    border: none !important; 
                    font-weight: 700 !important; 
                    padding: 12px 16px !important; 
                    border-radius: 12px !important; 
                    transition: all 0.2s ease !important; 
                    font-family: 'Outfit', sans-serif !important;
                }
                .driver-popover-prev-btn:hover { 
                    background: #e2e8f0 !important; 
                    color: #0f172a !important; 
                }
            `}} />

            {/* SLEEK WELCOME GATE TO MATCH */}
            {showWelcomeGate && (
                <div className="fixed inset-0 z-[100020] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity">
                    <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-sm overflow-hidden relative animate-slide-up-fade border border-slate-100">
                        <div className="p-8 pb-6 text-center">
                            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-5 text-3xl shadow-sm border border-blue-100">
                                <FiMessageCircle />
                            </div>
                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">{t('tour_welcome_title', 'Welcome!')}</h2>
                            <p className="text-slate-500 text-sm mt-2 font-medium leading-relaxed px-2">{t('tour_welcome_desc', "Let's set up your profile. Which language are you most comfortable reading?")}</p>
                        </div>
                        <div className="p-5 pt-0 bg-white max-h-[50vh] overflow-y-auto custom-scrollbar">
                            <div className="space-y-3">
                                {coreLanguages.map((lang) => (
                                    <button key={lang.code} onClick={() => startTourSequence(lang.code)} className="w-full bg-slate-50 border border-slate-100 hover:border-slate-300 hover:bg-slate-100 text-slate-800 font-bold py-4 px-5 rounded-[16px] transition-all active:scale-[0.98] flex items-center justify-between">
                                        <span className="text-[15px]">{lang.native}</span><FiChevronRight className="text-slate-400" />
                                    </button>
                                ))}
                                {!showOtherLangs ? (
                                    <button onClick={() => setShowOtherLangs(true)} className="w-full text-blue-600 font-bold py-4 px-5 rounded-[16px] transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-[15px] mt-2 hover:bg-blue-50"><IoLanguage className="text-xl" /> Others / अन्य</button>
                                ) : (
                                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-3 animate-fade-in">
                                        {extendedLanguages.map((lang) => (
                                            <button key={lang.code} onClick={() => startTourSequence(lang.code)} className="w-full bg-slate-50 border border-slate-100 hover:border-slate-300 hover:bg-slate-100 text-slate-800 font-bold py-4 px-5 rounded-[16px] transition-all active:scale-[0.98] flex items-center justify-between">
                                                <span className="text-[15px]">{lang.native}</span><FiChevronRight className="text-slate-400" />
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}