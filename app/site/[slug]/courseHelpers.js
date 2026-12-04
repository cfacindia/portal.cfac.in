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

    const rawDesc = String(custom.summary || custom.description || syl.description || matched.description).trim();
    const shortDesc = rawDesc.length > 220 ? `${rawDesc.slice(0, 217).trim()}...` : rawDesc;

    const targetAge = syl.target_age ? String(syl.target_age).trim() : '';
    const duration = String(custom.duration || syl.duration || matched.duration).trim();
    const customImage = String(custom.custom_image || custom.image_url || '').trim();

    return {
        raw: rawCourse,
        stream: parsed.stream,
        level: parsed.level,
        title: custom.title?.trim() || parsed.title,
        badge: custom.badge?.trim() || (parsed.stream !== 'General' ? parsed.stream : matched.badge),
        duration: targetAge ? `${targetAge} • ${duration}` : duration,
        durationOnly: duration,
        targetAge,
        fullDescription: rawDesc,
        description: shortDesc,
        topics: Array.isArray(syl.topics) ? syl.topics.filter(Boolean).slice(0, 4) : [],
        customImage,
        image_url: customImage || resolveCourseConceptImage(rawCourse),
        gradient: matched.gradient,
        icon: matched.icon
    };
}

/* ------------------------------------------------------------------ */
/*  Institutional copy + link helpers                                  */
/* ------------------------------------------------------------------ */

export const SITE_LINKS = {
    portal: 'https://portal.cfac.in/portal',
    playStore: 'https://play.google.com/store/apps/details?id=in.cfac.portal',
    cfac: 'https://cfac.in',
    playBadge: '/facility-images/google-play-badge.svg',
    cfacCrest: '/logo.png',
    cfacLockup: '/logo2.png'
};

function matchCase(source, replacement) {
    if (source === source.toUpperCase() && source.length > 1) return replacement.toUpperCase();
    if (source[0] === source[0].toUpperCase()) return replacement.charAt(0).toUpperCase() + replacement.slice(1);
    return replacement;
}

/**
 * Institutions are "Associated" with CFAC, never "Affiliated". Backend copy may still
 * contain the old wording, so every free-text field is normalised at render time.
 */
export function sanitizeAssociation(text) {
    if (typeof text !== 'string' || !text) return text || '';
    return text
        .replace(/\baffiliated\s+with\b/gi, (m) => matchCase(m, 'associated with'))
        .replace(/\baffiliation\b/gi, (m) => matchCase(m, 'association'))
        .replace(/\baffiliated\b/gi, (m) => matchCase(m, 'associated'))
        .replace(/\baffiliates\b/gi, (m) => matchCase(m, 'associates'))
        .replace(/\baffiliate\b/gi, (m) => matchCase(m, 'associate'))
        .replace(/\baffiliat(?:ing|es)\b/gi, (m) => matchCase(m, 'associating'))
        .replace(/\b(associated\s+(?:institution|school|centre|center|academy))\s+associated\s+with\b/gi, '$1 in association with');
}

export function buildWhatsappHref(school, website) {
    const social = (website && website.social_links) || {};
    const digits = String(social.whatsapp || school.contact_phone || '').replace(/\D/g, '');
    if (!digits) return '';
    const full = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${full}?text=${encodeURIComponent(`Hello ${school.name}, I would like to inquire about admissions.`)}`;
}

export function currentSessionLabel(now = new Date()) {
    const year = now.getFullYear();
    const startYear = now.getMonth() >= 3 ? year : year - 1;
    return `${startYear}\u2013${String(startYear + 1).slice(-2)}`;
}

export function resolveHeroFallbackImage(school) {
    const primary = (Array.isArray(school.streams) && school.streams[0]) || '';
    const firstCourse = (Array.isArray(school.courses) && school.courses[0]) || '';
    const probe = primary || firstCourse;
    if (!probe || /art|craft|paint|draw/i.test(probe)) return '/course-images/art-fine-painting.jpg';
    return resolveCourseConceptImage(probe || firstCourse);
}

/* ------------------------------------------------------------------ */
/*  Progression-chart grouping                                         */
/* ------------------------------------------------------------------ */

const ROMAN = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8, ix: 9, x: 10 };

function levelOrder(level) {
    const s = String(level || '').toLowerCase().trim();
    let weight = 5;
    if (/^(kg|lkg|ukg|nursery)/.test(s)) weight = 0;
    else if (/^std|^class|^grade/.test(s)) weight = 1;
    else if (/beginner|foundation|basic|introductory/.test(s)) weight = 2;
    else if (/primary|junior|elementary/.test(s)) weight = 3;
    else if (/intermediate|middle/.test(s)) weight = 4;

    let n = 0;
    const digit = s.match(/(\d+)/);
    if (digit) n = parseInt(digit[1], 10);
    else {
        const tokens = s.split(/[\s-]+/).filter(Boolean);
        for (let i = tokens.length - 1; i >= 0; i -= 1) {
            if (ROMAN[tokens[i]]) { n = ROMAN[tokens[i]]; break; }
        }
    }
    return weight * 100 + n;
}

const ART_TRACKS = [
    { id: 'early-foundation', title: 'Early Foundation', stage: 'Early learning', blurb: 'A gentle introduction to creative expression.', test: /^(kg|lkg|ukg|nursery|std|class|grade)/i },
    { id: 'beginner', title: 'Beginner Art & Craft Certificate', stage: 'Prārambha · Initiation stage', blurb: 'A playful introduction to drawing, colour and creative confidence.', test: /^beginner\b/i },
    { id: 'primary', title: 'Primary Art & Craft Certificate', stage: 'Madhyama · Foundation stage', blurb: 'Build strong foundations in observation, drawing and colour.', test: /^primary\b/i },
    { id: 'junior', title: 'Junior Art & Craft Certificate', stage: 'Udbhava · Development stage', blurb: 'Develop technique, composition and a confident creative practice.', test: /^[123](?:st|nd|rd)?\s*year\b/i },
    { id: 'visharad', title: 'Kala Visharad Diploma in Art & Craft', stage: 'Kala Visharad', blurb: 'Deepen visual expression and practical art skills.', test: /^[45](?:th)?\s*year\b/i },
    { id: 'praveen', title: 'Kala Praveen Diploma in Art & Craft', stage: 'Kala Praveen', blurb: 'Refine advanced technique and develop a distinctive artistic voice.', test: /^[67](?:th)?\s*year\b/i },
    { id: 'fad', title: 'Four-Year Aptitude Diploma (FAD)', stage: 'Aptitude diploma · Senior students', blurb: 'A four-year path for senior students to develop artistic aptitude.', test: /^fad\b/i },
    { id: 'accdc', title: 'Advanced Certificate Course in Design & Craft', stage: 'Specialised advanced certificate', blurb: 'Explore design thinking, traditional craft and practical making.', test: /^accdc\b/i },
    { id: 'ddp', title: 'Diploma in Drawing & Painting', stage: 'Specialised professional diploma', blurb: 'Develop drawing and painting skills through focused studio practice.', test: /^ddp\b/i },
    { id: 'dadp', title: 'Applied Design Diploma (DADP)', stage: 'Specialised diploma', blurb: 'Explore applied design through structured creative practice.', test: /^dadp\b/i }
];

const ART_LEVEL_DETAILS = {
    beginner: [{ age: '4+', standard: 'Kindergarten' }, { age: '5+', standard: 'Kindergarten' }],
    primary: [{ age: '6+', standard: 'Class 1' }, { age: '7+', standard: 'Class 2' }, { age: '8+', standard: 'Class 3' }],
    junior: [{ age: '9+', standard: 'Class 4' }, { age: '10+', standard: 'Class 5' }, { age: '11+', standard: 'Class 6' }],
    visharad: [{ age: '12+', standard: 'Class 7' }, { age: '13+', standard: 'Class 8' }],
    praveen: [{ age: '14+', standard: 'Class 9' }, { age: '15+', standard: 'Class 10' }],
    fad: [{ age: '12+', standard: 'Class 7' }, { age: '13+', standard: 'Class 8' }, { age: '14+', standard: 'Class 9' }, { age: '15+', standard: 'Class 10' }]
};

function artLevelDetails(trackId, level) {
    const entries = ART_LEVEL_DETAILS[trackId];
    if (trackId === 'accdc' || trackId === 'ddp') return { age: '16+', qualification: 'Class 10 or equivalent', programmeDuration: '2-year programme' };
    if (!entries) return {};
    const position = levelOrder(level) % 100 - 1;
    const index = trackId === 'visharad' ? position - 3 : trackId === 'praveen' ? position - 5 : position;
    return entries[index] ? { ...entries[index], brochureDuration: '1 year' } : {};
}

function genericTrackFor(stream, level) {
    const s = String(level || '').toLowerCase();
    if (/(beginner|foundation|primary|basic|junior|kg|std|prep|introductory|elementary)/.test(s)) {
        return {
            id: `${stream}-foundation`,
            title: `${stream} Foundation Track`,
            blurb: `Foundation and primary levels that establish technique, rhythm and confidence in ${stream}.`
        };
    }
    if (/(year|diploma|senior|advanced|final|certificate|visharad|alankar|praveen|master)/.test(s)) {
        return {
            id: `${stream}-diploma`,
            title: `${stream} Diploma Years`,
            blurb: `Senior years and diploma levels with deeper repertoire, theory and performance practice in ${stream}.`
        };
    }
    return {
        id: `${stream}-programme`,
        title: `${stream} Programme Levels`,
        blurb: `Structured levels in ${stream} following the CFAC progression chart.`
    };
}

/**
 * Groups ONLY the courses assigned to the school into progression tracks.
 * Levels that are not assigned are never invented; empty tracks are never returned.
 */
export function buildCourseTracks(courses = [], customDetails = {}, syllabusCatalog = {}) {
    const buckets = new Map();

    (Array.isArray(courses) ? courses : []).forEach((raw) => {
        const pres = getCoursePresentation(raw, customDetails, syllabusCatalog);
        const stream = pres.stream && pres.stream !== 'General' ? pres.stream : 'General';
        const level = pres.level || pres.title;
        const isArt = /art|craft|paint|draw/i.test(stream) || /art|craft/i.test(raw);

        let trackDef = null;
        let order = 100;
        if (isArt) {
            const idx = ART_TRACKS.findIndex(t => t.test.test(level));
            if (idx >= 0) {
                trackDef = ART_TRACKS[idx];
                order = idx;
            }
        }
        if (!trackDef) {
            trackDef = genericTrackFor(stream, level);
            order = 50 + (trackDef.id.endsWith('foundation') ? 0 : trackDef.id.endsWith('diploma') ? 1 : 2);
        }

        const key = `${stream}::${trackDef.id}`;
        if (!buckets.has(key)) {
            buckets.set(key, { id: key, trackType: trackDef.id, stream, title: trackDef.title, stage: trackDef.stage || '', blurb: trackDef.blurb, order, levels: [] });
        }
        buckets.get(key).levels.push({
            raw,
            level,
            stream,
            sort: levelOrder(level),
            description: sanitizeAssociation(pres.fullDescription),
            ...artLevelDetails(trackDef.id, level),
            targetAge: pres.targetAge,
            duration: pres.durationOnly,
            topics: pres.topics,
            customImage: pres.customImage,
            conceptImage: pres.image_url
        });
    });

    return [...buckets.values()]
        .map((track) => {
            const levels = track.levels.sort((a, b) => a.sort - b.sort).map(({ sort, ...rest }) => rest);
            return { ...track, levels, imageUrl: levels[0] ? levels[0].conceptImage : '' };
        })
        .sort((a, b) => a.stream.localeCompare(b.stream) || a.order - b.order);
}

/** Flat list of assigned courses in progression order, for admission forms. */
export function sortCoursesByProgression(courses = []) {
    return buildCourseTracks(courses).flatMap(t => t.levels.map(l => l.raw));
}
