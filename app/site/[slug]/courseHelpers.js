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
        gradient: 'from-rose-600 via-pink-600 to-amber-500',
        description: 'Hands-on training in sketching, color theory, composition, brushwork, and creative craft guided by certified CFAC syllabus standards.',
        duration: 'Annual & Modular Batches',
        icon: 'palette'
    },
    {
        match: /dance|kathak|bharatanatyam|odissi|folk|choreo/i,
        badge: 'Performing Dance',
        gradient: 'from-emerald-600 via-teal-600 to-cyan-500',
        description: 'Structured rhythm, footwork, classical mudras, expression, and stage presentation designed for progressive certification levels.',
        duration: 'Structured Level Batches',
        icon: 'dance'
    },
    {
        match: /vocal|sing|classical|rabindra|hindustani|carnatic/i,
        badge: 'Vocal Music',
        gradient: 'from-blue-700 via-indigo-600 to-violet-600',
        description: 'Voice culture, swara-tal mastery, raga foundation, and expressive rendition taught step-by-step for stage and exam readiness.',
        duration: 'Weekly Guided Sessions',
        icon: 'vocal'
    },
    {
        match: /instrument|guitar|tabla|sitar|violin|piano|keyboard|flute|harmonium|drum/i,
        badge: 'Instrumental Music',
        gradient: 'from-amber-600 via-orange-600 to-rose-600',
        description: 'Technique building, notation reading, rhythm accompaniment, and solo repertoire with practical performance milestones.',
        duration: 'Practical & Theory',
        icon: 'instrument'
    },
    {
        match: /drama|theatre|acting|stage/i,
        badge: 'Drama & Theatre',
        gradient: 'from-purple-700 via-fuchsia-600 to-pink-600',
        description: 'Voice modulation, improvisation, character study, and collaborative stagecraft cultivating confidence and storytelling.',
        duration: 'Workshop & Term Batches',
        icon: 'drama'
    }
];

export function getCoursePresentation(rawCourse, customDetailsMap = {}) {
    const parsed = parseCourseDisplay(rawCourse);
    const custom = (customDetailsMap && typeof customDetailsMap === 'object' ? customDetailsMap[rawCourse] : null) || {};

    const matched = DISCIPLINE_THEMES.find(t => t.match.test(rawCourse)) || {
        badge: parsed.stream || 'Academic Program',
        gradient: 'from-slate-800 via-blue-900 to-indigo-800',
        description: 'Comprehensive guided coursework aligned with CFAC curriculum milestones, regular assessments, and annual certification.',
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
        gradient: matched.gradient,
        icon: matched.icon
    };
}
