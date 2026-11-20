"use client";
import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

export default function StudentHallOfFame() {
    const { t } = useTranslation();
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
                const schRes = await fetch(`http://localhost:5000/api/schools/code/${parsed.school_code}`);
                const schData = await schRes.json();
                setSchoolName(schData.name || parsed.school_code);
                
                let features = {};
                try { features = typeof schData.features_config === 'string' ? JSON.parse(schData.features_config) : (schData.features_config || {}); } catch(e){}
                setCustomConfig(features.gallery_custom || null);
                
                const galRes = await fetch(`http://localhost:5000/api/gallery/${parsed.school_code}`);
                if (galRes.ok) setArtworks(await galRes.json());
            } catch (e) {} finally { setLoading(false); }
        };
        fetchInitialData();
    }, []);

    if (loading) return <div className="py-20 text-center animate-pulse font-black text-slate-400 tracking-widest uppercase">{t('opening_gallery')}</div>;
    if (!student) return <div className="p-8 text-center text-red-500 font-bold">{t('please_log_in')}</div>;

    // Sorting Logic
    const month = artworks.filter(a => a.category === 'Artwork of the Month');
    const week = artworks.filter(a => a.category === 'Artwork of the Week');
    const honorable = artworks.filter(a => a.category === 'Honorable Mention');
    const featured = artworks.filter(a => a.category === 'Featured Artwork');
    const custom = customConfig ? artworks.filter(a => a.category === customConfig.name) : [];

    // Arrange the final feed array
    let sortedFeed = [];
    if (customConfig?.position === 'Top') sortedFeed = [...custom, ...month, ...week, ...honorable, ...featured];
    else sortedFeed = [...month, ...week, ...honorable, ...featured, ...custom];

    return (
        <div className="h-[calc(100vh-4rem)] md:h-[calc(100vh-5rem)] flex flex-col bg-[#f0f2f5] font-sans relative -m-4 md:-m-8">
            
            {/* LOCKED HEADER - Perfectly Centered & Pinned for App WebViews */}
            <div className="shrink-0 bg-white border-b border-slate-200 py-3 sm:py-4 px-4 shadow-sm z-50 sticky top-0 flex flex-col items-center justify-center">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-slate-900 uppercase tracking-tight leading-tight text-center w-full truncate px-2">
                    {schoolName}
                </h1>
                <div className="flex items-center justify-center gap-3 mt-1.5 w-full">
                    <div className="h-[2px] w-8 sm:w-12 bg-amber-500"></div>
                    <h2 className="text-xs sm:text-sm md:text-base font-black text-amber-600 uppercase tracking-widest">{t('hall_of_fame_title')}</h2>
                    <div className="h-[2px] w-8 sm:w-12 bg-amber-500"></div>
                </div>
            </div>

            {/* APP-SAFE SCROLLABLE AREA */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-3 md:p-8">
                {sortedFeed.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <span className="text-5xl mb-3 opacity-50">🖼️</span><p className="font-bold">{t('exhibition_empty')}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 md:gap-8 max-w-[1600px] mx-auto pb-24 md:pb-10">
                        {sortedFeed.map(art => <SmartArtworkCard key={art.id} art={art} />)}
                    </div>
                )}
            </div>
            
        </div>
    );
}

// ==============================================================================
// THE COMPACT & SMART ARTWORK CARD
// ==============================================================================
function SmartArtworkCard({ art }) {
    const { t } = useTranslation();
    const [aspectClass, setAspectClass] = useState('aspect-[1/1]'); 
    const [imageLoaded, setImageLoaded] = useState(false);
    
    useEffect(() => {
        const img = new Image();
        img.src = `http://localhost:5000/api${art.image_url}`;
        
        img.onload = () => {
            const nativeRatio = img.naturalWidth / img.naturalHeight;
            if (nativeRatio >= 1.25) setAspectClass('aspect-[4/3]'); // Landscape
            else if (nativeRatio <= 0.85) setAspectClass('aspect-[4/5]'); // Portrait
            else setAspectClass('aspect-[1/1]'); // Square
            
            setImageLoaded(true);
        };
        img.onerror = () => setImageLoaded(true);
    }, [art.image_url]);

    if (!imageLoaded) return <div className="py-20 text-center animate-pulse text-slate-400 font-bold text-sm">{t('processing_masterpiece')}</div>;

    // Theme logic
    let theme = { border: 'border-blue-300', bg: 'bg-blue-50', badge: 'bg-blue-500 text-white border-blue-600', icon: '⭐' };
    
    if (art.category === 'Artwork of the Month') theme = { border: 'border-amber-400', bg: 'bg-amber-50', badge: 'bg-amber-500 text-white border-amber-600', icon: '🏆' };
    else if (art.category === 'Artwork of the Week') theme = { border: 'border-slate-400', bg: 'bg-slate-50', badge: 'bg-slate-600 text-white border-slate-700', icon: '📅' };
    else if (art.category === 'Honorable Mention') theme = { border: 'border-rose-300', bg: 'bg-rose-50', badge: 'bg-rose-500 text-white border-rose-600', icon: '🎗️' };
    else if (theme.icon === '⭐') {
        const storedSch = JSON.parse(localStorage.getItem('cfac_school_admin') || '{}');
        const galCustom = storedSch.features_config?.gallery_custom;
        if (galCustom && art.category === galCustom.name) {
             theme = { border: 'border-purple-400', bg: 'bg-purple-50', badge: 'bg-purple-500 text-white border-purple-600', icon: '✨' }; 
        }
    }

    return (
        <div className="w-full flex justify-center items-start">
            
            {/* FIXED: Reduced max-width to make the entire card more compact */}
            <div className={`w-[95%] sm:w-full max-w-[340px] md:max-w-[360px] flex flex-col bg-white rounded-[1.5rem] sm:rounded-[2rem] shadow-lg overflow-hidden border-[3px] ${theme.border} transition-all duration-300 hover:shadow-2xl`}>
                
                {/* Category Badge Header */}
                <div className={`${theme.bg} py-2 px-3 text-center border-b ${theme.border}`}>
                    <span className={`inline-flex items-center gap-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded shadow-sm border ${theme.badge}`}>
                        <span className="text-sm">{theme.icon}</span> {art.category}
                    </span>
                </div>

                {/* DYNAMIC IMAGE CONTAINER WITH MAX-HEIGHT TO ENSURE DETAILS ARE VISIBLE */}
                {/* FIXED: Added max-h-[40vh] to shrink very tall portraits gracefully */}
                <div className={`relative w-full ${aspectClass} max-h-[40vh] md:max-h-[300px] bg-slate-100 flex items-center justify-center p-2 overflow-hidden shadow-inner`}>
                    
                    <div className="absolute inset-0 opacity-40 blur-xl scale-110 pointer-events-none">
                        <img src={`http://localhost:5000/api${art.image_url}`} className="w-full h-full object-cover" />
                    </div>
                    
                    <img 
                        src={`http://localhost:5000/api${art.image_url}`} 
                        alt={art.title} 
                        className="relative z-10 w-full h-full object-contain drop-shadow-md rounded-lg" 
                        loading="lazy" 
                        onError={(e) => { e.target.src = 'https://via.placeholder.com/600x400/f1f5f9/64748b?text=Image+Processing'; }}
                    />
                </div>

                {/* DETAILS FOOTER (Compacted paddings to save space) */}
                <div className="p-3 sm:p-4 text-center bg-white border-t border-slate-100 flex-1 flex flex-col justify-center">
                    <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight mb-2.5 truncate">{art.title}</h3>
                    
                    <div className="inline-flex items-center justify-center gap-2.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 mx-auto w-max shadow-sm">
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden bg-white border border-slate-300 shadow-sm shrink-0">
                            {art.student_photo ? <img src={`http://localhost:5000/api${art.student_photo}`} className="w-full h-full object-cover" /> : <span className="flex items-center justify-center h-full text-[10px] font-bold text-slate-500">{art.student_name?.charAt(0)}</span>}
                        </div>
                        <div className="text-left flex flex-col justify-center">
                            <p className="font-black text-[10px] sm:text-xs text-slate-800 leading-none">{art.student_name}</p>
                            <p className="font-black text-[8px] sm:text-[9px] uppercase tracking-widest text-blue-600 mt-1">{t('grade_label')}: {art.class_grade}</p>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}