export function parseCourseDisplay(rawCourse) {
    const raw = String(rawCourse || '').trim();
    if (!raw) return { stream: 'General', title: 'Foundation Program', level: '', raw: '' };

    if (raw.includes(' - ')) {
        const parts = raw.split(' - ');
        const level = parts.slice(1).join(' - ').trim();
        return {
            stream: parts[0].trim(),
            title: `${parts[0].trim()} — ${level}`,
            level,
            raw
        };
    }

    const parenMatch = raw.match(/^(.+?)\s*\((.+)\)$/);
    if (parenMatch) {
        return {
            stream: parenMatch[1].trim(),
            title: `${parenMatch[1].trim()} — ${parenMatch[2].trim()}`,
            level: parenMatch[2].trim(),
            raw
        };
    }

    return { stream: 'General', title: raw, level: raw, raw };
}

export function resolveCourseConceptImage(rawCourse) {
    const s = String(rawCourse || '').toLowerCase();

    // 1. Visual Arts & Craft tracks
    if (/art|craft|paint|sketch|draw|fine|fad|accdc|dadp|ddp/.test(s)) {
        if (/accdc|dadp|ddp|design/.test(s)) return '/course-images/art-design-craft.jpg';
        if (/fad|year/.test(s)) return '/course-images/art-fine-painting.jpg';
        return '/course-images/art-foundation.jpg';
    }

    // 2. Dance disciplines
    if (/kathak/.test(s)) return '/course-images/kathak.jpg';
    if (/bharatnatyam|bharatanatyam/.test(s)) return '/course-images/bharatnatyam.jpg';
    if (/odissi|kuchipudi/.test(s)) return '/course-images/odissi-kuchipudi.jpg';
    if (/rabindra\s*nritya|semi-classical|semi\s*classical/.test(s)) return '/course-images/rabindra-nritya.jpg';
    if (/contemporary|floorwork/.test(s)) return '/course-images/contemporary-dance.svg';
    if (/hip[-\s]*hop|urban/.test(s)) return '/course-images/urban-hiphop.svg';
    if (/bollywood|freestyle/.test(s)) return '/course-images/bollywood-freestyle.svg';
    if (/dance/.test(s)) return '/course-images/rabindra-nritya.jpg';

    // 3. Instruments
    if (/guitar/.test(s)) return '/course-images/guitar.jpg';
    if (/keyboard|piano/.test(s)) return '/course-images/keyboard-piano.jpg';
    if (/harmonium/.test(s)) return '/course-images/harmonium.jpg';
    if (/tabla|dholak/.test(s)) return '/course-images/tabla-dholak.svg';
    if (/drum/.test(s)) return '/course-images/drums.svg';
    if (/instrumental/.test(s)) return '/course-images/guitar.jpg';

    // 4. Vocal Music & Voice
    if (/rabindra\s*sangeet|nazrul\s*geeti/.test(s)) return '/course-images/harmonium.jpg';
    if (/hindustani|carnatic/.test(s)) return '/course-images/classical-vocal.jpg';
    if (/sugam|folk|lok\s*sangeet|voice|speech|vocal|sing/.test(s)) return '/course-images/sugam-folk-vocal.jpg';

    // 5. Theatre, Direction, Wellness & Elocution
    if (/stagecraft|production|scriptwriting|direction/.test(s)) return '/course-images/stagecraft-direction.svg';
    if (/drama|theatre|acting/.test(s)) return '/course-images/drama-acting.svg';
    if (/yogic|yoga|wellness/.test(s)) return '/course-images/yoga-wellness.svg';
    if (/elocution|spoken|recitation/.test(s)) return '/course-images/elocution-recitation.svg';

    return '/course-images/art-foundation.jpg';
}

const DISCIPLINE_THEMES = [
    {
        match: /art|paint|sketch|draw|craft|fine|diploma|fad|accdc|dadp/i,
        badge: 'Visual Arts & Craft',
        gradient: 'from-rose-600 via-pink-600 to-amber-500',
        description: 'Hands-on training in sketching, color theory, composition, brushwork, and creative craft guided by certified CFAC syllabus standards.',
        duration: '12 Months',
        icon: 'palette'
    },
    {
        match: /dance|kathak|bharatnatyam|odissi|kuchipudi|nritya|hip-hop|contemporary|bollywood|freestyle/i,
        badge: 'Dance & Movement',
        gradient: 'from-emerald-600 via-teal-600 to-cyan-500',
        description: 'Structured rhythm, footwork, classical posture, expression, and choreography designed for progressive certification levels.',
        duration: '12 Months',
        icon: 'dance'
    },
    {
        match: /vocal|sing|sangeet|geeti|carnatic|hindustani|voice/i,
        badge: 'Vocal Music',
        gradient: 'from-blue-700 via-indigo-600 to-violet-600',
        description: 'Voice culture, swara-tala discipline, raga foundation, and expressive rendition taught step-by-step for stage and exam readiness.',
        duration: '12 Months',
        icon: 'vocal'
    },
    {
        match: /instrument|guitar|tabla|dholak|harmonium|piano|keyboard|drum/i,
        badge: 'Instrumental Music',
        gradient: 'from-amber-600 via-orange-600 to-rose-600',
        description: 'Instrument technique, notation reading, rhythmic mastery, and solo repertoire with practical performance milestones.',
        duration: '12 Months',
        icon: 'instrument'
    },
    {
        match: /drama|theatre|acting|stagecraft|scriptwriting|direction/i,
        badge: 'Theatre & Stagecraft',
        gradient: 'from-purple-700 via-fuchsia-600 to-pink-600',
        description: 'Character exploration, voice modulation, stagecraft, and collaborative production cultivating dramatic confidence.',
        duration: '12 Months',
        icon: 'drama'
    },
    {
        match: /yoga|yogic|wellness/i,
        badge: 'Yogic Sciences',
        gradient: 'from-teal-700 via-emerald-600 to-cyan-600',
        description: 'Mindful asana practice, pranayama breath awareness, relaxation, and holistic wellness aligned with progressive age levels.',
        duration: '12 Months',
        icon: 'drama'
    },
    {
        match: /elocution|spoken|recitation/i,
        badge: 'Spoken Word & Elocution',
        gradient: 'from-rose-700 via-indigo-700 to-slate-800',
        description: 'Phonetics, voice projection, recitation repertoire, and confident public speaking and stage presentation.',
        duration: '12 Months',
        icon: 'vocal'
    }
];

export function getCoursePresentation(rawCourse, customDetailsMap = {}, syllabusCatalog = {}) {
    const parsed = parseCourseDisplay(rawCourse);
    const custom = (customDetailsMap && typeof customDetailsMap === 'object' ? customDetailsMap[rawCourse] : null) || {};
    const syl = (syllabusCatalog && typeof syllabusCatalog === 'object' ? syllabusCatalog[rawCourse] : null) || {};

    const matched = DISCIPLINE_THEMES.find(t => t.match.test(rawCourse)) || {
        badge: parsed.stream || 'Academic Program',
        gradient: 'from-slate-800 via-blue-900 to-indigo-800',
        description: 'Comprehensive guided coursework aligned with CFAC curriculum milestones, regular assessments, and annual certification.',
        duration: '12 Months',
        icon: 'palette'
    };

    const rawDesc = custom.description?.trim() || syl.description?.trim() || matched.description;
    const shortDesc = rawDesc.length > 220 ? `${rawDesc.slice(0, 217).trim()}...` : rawDesc;

    const targetAge = syl.target_age ? String(syl.target_age).trim() : '';
    const duration = custom.duration?.trim() || syl.duration?.trim() || matched.duration;

    return {
        raw: rawCourse,
        stream: parsed.stream,
        title: custom.title?.trim() || parsed.title,
        badge: custom.badge?.trim() || (parsed.stream !== 'General' ? parsed.stream : matched.badge),
        duration: targetAge ? `${targetAge} • ${duration}` : duration,
        description: shortDesc,
        topics: Array.isArray(syl.topics) ? syl.topics.slice(0, 3) : [],
        image_url: custom.image_url?.trim() || resolveCourseConceptImage(rawCourse),
        gradient: matched.gradient,
        icon: matched.icon
    };
}
