const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api';
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export function resolveMediaUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    if (trimmed.startsWith('/website-assets/') || trimmed.startsWith('/logo')) return trimmed;
    if (trimmed.startsWith('/api/')) return `${API_ORIGIN}${trimmed}`;
    if (trimmed.startsWith('/uploads/')) return `${API_BASE}${trimmed}`;
    if (trimmed.startsWith('uploads/')) return `${API_BASE}/${trimmed}`;
    return trimmed;
}

export const CURATED_STUDIO_IMAGES = {
    hero: '/website-assets/atelier_hero_studio.jpg',
    visualArts: '/website-assets/course_visual_arts.jpg',
    dance: '/website-assets/course_classical_dance.jpg',
    music: '/website-assets/course_classical_music.jpg',
    exhibition: '/website-assets/campus_exhibition_hall.jpg'
};

export const CURATED_IMAGE_LIBRARY = [
    {
        id: 'atelier-hero',
        label: 'Fine Arts Atelier Studio',
        category: 'Campus Hero',
        url: CURATED_STUDIO_IMAGES.hero
    },
    {
        id: 'visual-arts',
        label: 'Watercolor & Pigment Desk',
        category: 'Visual Arts',
        url: CURATED_STUDIO_IMAGES.visualArts
    },
    {
        id: 'classical-dance',
        label: 'Classical Dance Hall',
        category: 'Performing Dance',
        url: CURATED_STUDIO_IMAGES.dance
    },
    {
        id: 'classical-music',
        label: 'Sitar, Tabla & Harmonium',
        category: 'Classical Music',
        url: CURATED_STUDIO_IMAGES.music
    },
    {
        id: 'exhibition-hall',
        label: 'Annual Exhibition Gallery',
        category: 'Exhibition & Showcase',
        url: CURATED_STUDIO_IMAGES.exhibition
    }
];

export function parseCourseDisplay(rawCourse) {
    const raw = String(rawCourse || '').trim();
    if (!raw) return { stream: 'General', title: 'Foundation Program', raw: '' };

    if (raw.includes(' - ')) {
        const parts = raw.split(' - ');
        return {
            stream: parts[0].trim(),
            title: parts.slice(1).join(' - ').trim(),
            raw
        };
    }

    const parenMatch = raw.match(/^(.+?)\s*\((.+)\)$/);
    if (parenMatch) {
        return {
            stream: parenMatch[1].trim(),
            title: `${parenMatch[1].trim()} — ${parenMatch[2].trim()}`,
            raw
        };
    }

    return { stream: 'General', title: raw, raw };
}

const DISCIPLINE_THEMES = [
    {
        match: /art|paint|sketch|draw|craft|fine|diploma|fad/i,
        badge: 'Visual Arts & Craft',
        gradient: 'from-stone-800 via-stone-700 to-amber-900',
        defaultImage: CURATED_STUDIO_IMAGES.visualArts,
        description: 'Hands-on studio instruction in drawing, color harmony, composition, brushwork, and traditional craft aligned with certified CFAC syllabus standards.',
        duration: 'Annual & Modular Batches',
        icon: 'palette'
    },
    {
        match: /dance|kathak|bharatanatyam|odissi|folk|choreo/i,
        badge: 'Performing Dance',
        gradient: 'from-stone-900 via-amber-950 to-stone-800',
        defaultImage: CURATED_STUDIO_IMAGES.dance,
        description: 'Structured rhythm, classical footwork, expressive abhinaya, mudra discipline, and stage presentation across progressive CFAC certification levels.',
        duration: 'Structured Level Batches',
        icon: 'dance'
    },
    {
        match: /vocal|sing|classical|rabindra|hindustani|carnatic/i,
        badge: 'Vocal Music',
        gradient: 'from-slate-900 via-slate-800 to-stone-800',
        defaultImage: CURATED_STUDIO_IMAGES.music,
        description: 'Voice culture, swara-tal precision, raga foundations, and classical rendition guided step-by-step for stage recitals and annual examinations.',
        duration: 'Weekly Guided Sessions',
        icon: 'vocal'
    },
    {
        match: /instrument|guitar|tabla|sitar|violin|piano|keyboard|flute|harmonium|drum/i,
        badge: 'Instrumental Music',
        gradient: 'from-stone-900 via-neutral-800 to-amber-950',
        defaultImage: CURATED_STUDIO_IMAGES.music,
        description: 'Instrumental technique, notation literacy, rhythmic accompaniment, and solo repertoire built through practical mentorship and performance milestones.',
        duration: 'Practical & Theory',
        icon: 'instrument'
    },
    {
        match: /drama|theatre|acting|stage/i,
        badge: 'Drama & Theatre',
        gradient: 'from-neutral-900 via-stone-800 to-neutral-700',
        defaultImage: CURATED_STUDIO_IMAGES.exhibition,
        description: 'Voice modulation, improvisation, character architecture, and ensemble stagecraft cultivating poise, clarity, and expressive storytelling.',
        duration: 'Workshop & Term Batches',
        icon: 'drama'
    }
];

export function getCoursePresentation(rawCourse, customDetailsMap = {}) {
    const parsed = parseCourseDisplay(rawCourse);
    const custom = (customDetailsMap && typeof customDetailsMap === 'object' ? customDetailsMap[rawCourse] : null) || {};

    const matched = DISCIPLINE_THEMES.find(t => t.match.test(rawCourse)) || {
        badge: parsed.stream || 'Academic Program',
        gradient: 'from-slate-900 via-slate-800 to-stone-900',
        defaultImage: CURATED_STUDIO_IMAGES.exhibition,
        description: 'Comprehensive guided coursework aligned with CFAC curriculum milestones, structured practical assessments, and recognized annual certification.',
        duration: 'Certified Program',
        icon: 'palette'
    };

    return {
        raw: rawCourse,
        stream: parsed.stream,
        title: custom.title?.trim() || parsed.title,
        badge: custom.badge?.trim() || matched.badge,
        duration: custom.duration?.trim() || matched.duration,
        description: custom.description?.trim() || matched.description,
        image_url: custom.image_url?.trim() || '',
        fallback_image_url: matched.defaultImage,
        gradient: matched.gradient,
        icon: matched.icon
    };
}
