import React from 'react';
import Link from 'next/link';
import {
    BookOpen, Clock, MapPin, Mail, Phone,
    ArrowUpRight, GraduationCap, MessageCircle, ExternalLink
} from 'lucide-react';
import { SiteNavbar, SiteFooter } from './SiteChrome';
import {
    CURATED_STUDIO_IMAGES,
    getCoursePresentation,
    resolveMediaUrl
} from './courseHelpers';
import {
    ScrollReveal,
    ResilientImage,
    CoursesShowcase,
    InteractiveGalleryGrid,
    AchievementShowcase,
    MobileStickyBar
} from './SiteMotion';

const TEMPLATE_PRESETS = {
    classic: {
        name: 'Archival Classic',
        pageBg: 'bg-[#FAF8F4]',
        altSurface: 'bg-white',
        cardSurface: 'bg-white border-stone-200/90',
        divider: 'border-stone-200',
        heading: 'text-stone-900',
        body: 'text-stone-600',
        muted: 'text-stone-500',
        darkBand: 'bg-[#141311] text-stone-100'
    },
    studio: {
        name: 'Heritage Atelier',
        pageBg: 'bg-[#F5EFE6]',
        altSurface: 'bg-[#FBF8F3]',
        cardSurface: 'bg-[#FDFBF7] border-stone-300/80',
        divider: 'border-stone-300/75',
        heading: 'text-stone-950',
        body: 'text-stone-700',
        muted: 'text-stone-500',
        darkBand: 'bg-[#1C1814] text-stone-100'
    },
    modern: {
        name: 'Contemporary Gallery',
        pageBg: 'bg-white',
        altSurface: 'bg-[#F7F7F6]',
        cardSurface: 'bg-white border-neutral-200',
        divider: 'border-neutral-200',
        heading: 'text-neutral-950',
        body: 'text-neutral-600',
        muted: 'text-neutral-500',
        darkBand: 'bg-[#0C0D10] text-neutral-100'
    }
};

const DEFAULT_FALLBACK_COURSES = [
    'Fine Arts - Painting & Visual Craft',
    'Performing Arts - Classical Dance',
    'Classical Music - Vocal & Instrumental'
];

export default function SiteLanding({
    data,
    basePath = '',
    forceMobile = false,
    isPreview = false,
    onNavigateSection
}) {
    const { school = {}, website = {}, hall_of_fame = [], fee_highlights = [] } = data || {};
    const preset = TEMPLATE_PRESETS[website.template_style] || TEMPLATE_PRESETS.classic;
    const primaryColor = website.primary_color || '#1e3a8a';
    const toggles = website.section_toggles || {};
    const social = website.social_links || {};

    const bannerSrc = resolveMediaUrl(website.banner_url) || CURATED_STUDIO_IMAGES.hero;
    const logoSrc = resolveMediaUrl(school.logo_url);
    const principalPhotoSrc = resolveMediaUrl(website.principal_photo_url);
    const fullAddress = school.postal_address || [school.city, school.state].filter(Boolean).join(', ');
    const locationShort = [school.city, school.state].filter(Boolean).join(', ');

    const showPrincipal = toggles.show_principal !== false;
    const showCourses = toggles.show_courses !== false;
    const showFeePolicy = toggles.show_fee_policy !== false;
    const showApply = toggles.show_apply !== false;
    const showFeePortal = toggles.show_fee_portal !== false;

    const rawAchievements = Array.isArray(website.achievements) ? website.achievements : [];
    const normalizedAchievements = rawAchievements
        .filter(a => a && (a.title || a.description))
        .map((a, idx) => ({
            ...a,
            id: a.id || `ach-${idx}`,
            image_url: resolveMediaUrl(a.image_url)
        }));
    const showAchievements = toggles.show_achievements !== false && normalizedAchievements.length > 0;

    const customCourseDetails = website.course_details || {};
    const rawCourses = Array.isArray(school.courses) && school.courses.length > 0
        ? school.courses
        : DEFAULT_FALLBACK_COURSES;

    const courseCards = rawCourses.map((courseStr) => {
        const pres = getCoursePresentation(courseStr, customCourseDetails);
        return {
            ...pres,
            image_url: resolveMediaUrl(pres.image_url)
        };
    });

    const uploadedGallery = [
        ...(toggles.show_gallery !== false && Array.isArray(website.gallery_images)
            ? website.gallery_images.map((u, idx) => ({
                  id: `custom-${idx}`,
                  image_url: resolveMediaUrl(u),
                  title: `${school.name || 'Campus'} Studio`,
                  subtitle: locationShort || 'Campus Life'
              }))
            : []),
        ...(toggles.show_hall_of_fame !== false
            ? hall_of_fame.map(art => ({
                  id: `hof-${art.id}`,
                  image_url: resolveMediaUrl(art.image_url),
                  title: art.title || 'Student Artwork',
                  subtitle: art.category || 'Hall of Fame'
              }))
            : [])
    ].filter(item => Boolean(item.image_url));

    const curatedStarterGallery = [
        {
            id: 'starter-exhibition',
            image_url: CURATED_STUDIO_IMAGES.exhibition,
            title: 'Annual Student Exhibition',
            subtitle: 'Curated Gallery Showcase'
        },
        {
            id: 'starter-visual',
            image_url: CURATED_STUDIO_IMAGES.visualArts,
            title: 'Watercolor & Pigment Atelier',
            subtitle: 'Visual Arts Studio'
        },
        {
            id: 'starter-dance',
            image_url: CURATED_STUDIO_IMAGES.dance,
            title: 'Classical Rhythm & Rehearsal Hall',
            subtitle: 'Performing Arts'
        },
        {
            id: 'starter-music',
            image_url: CURATED_STUDIO_IMAGES.music,
            title: 'Conservatory Instrument Room',
            subtitle: 'Classical Music'
        }
    ];

    const galleryUrls = uploadedGallery.length > 0 ? uploadedGallery : curatedStarterGallery;
    const showGallery = toggles.show_gallery !== false || toggles.show_hall_of_fame !== false;

    const homeHref = basePath || '/';
    const navItems = [
        { label: 'About', href: `${homeHref}#about`, sectionId: 'about' },
        ...(showPrincipal ? [{ label: 'Principal', href: `${homeHref}#principal`, sectionId: 'principal' }] : []),
        ...(showCourses ? [{ label: 'Programs', href: `${homeHref}#courses`, sectionId: 'courses' }] : []),
        ...(showGallery ? [{ label: 'Gallery', href: `${homeHref}#gallery`, sectionId: 'gallery' }] : []),
        { label: 'Contact', href: `${homeHref}#contact`, sectionId: 'contact' }
    ].slice(0, 5);

    const whatsappDigits = (social.whatsapp || school.contact_phone || '').replace(/\D/g, '');
    const whatsappHref = whatsappDigits
        ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}?text=${encodeURIComponent(`Hello ${school.name}, I would like to inquire about admissions.`)}`
        : '';

    const applyHref = `https://portal.cfac.in/apply/${encodeURIComponent(school.code || '')}`;
    const refundsHref = `${basePath}/refunds`;

    const principalQuote = website.principal_quote?.trim() ||
        `Artistic education cultivates focus, discipline, and quiet confidence that stays with a student for life. At ${school.name || 'our institution'}, we guide every learner with structured craft and genuine care.`;
    const principalBio = website.principal_bio?.trim() ||
        `Leading academic mentorship at ${school.name || 'our campus'}, preparing students across foundation, intermediate, and diploma milestones under the Contemporary Foundation for Art and Craft (CFAC) curriculum framework.`;

    const containerPad = forceMobile ? 'px-4' : 'px-4 sm:px-6 lg:px-8';
    const sectionPad = forceMobile ? 'py-12' : 'py-16 lg:py-24';

    return (
        <div
            id="top"
            className={`min-h-full flex flex-col ${preset.pageBg} ${preset.heading} select-text antialiased`}
        >
            <SiteNavbar
                school={school}
                website={website}
                basePath={basePath}
                navItems={navItems}
                forceMobile={forceMobile}
                isPreview={isPreview}
                onNavigateSection={onNavigateSection}
            />

            {/* ============================================================== */}
            {/* 1. EDITORIAL ATELIER HERO (Asymmetric Split + Provenance Rail) */}
            {/* ============================================================== */}
            <section className={`relative border-b ${preset.divider}`}>
                <div className={`max-w-7xl mx-auto ${containerPad} ${forceMobile ? 'pt-8 pb-10' : 'pt-10 pb-14 lg:pt-16 lg:pb-20'}`}>
                    <div className={`grid grid-cols-1 ${forceMobile ? 'gap-7' : 'lg:grid-cols-12 gap-10 lg:gap-12 items-stretch'}`}>
                        {/* Left Editorial Column */}
                        <div className={`${forceMobile ? '' : 'lg:col-span-7'} flex flex-col justify-between site-hero-enter`}>
                            <div className="space-y-6">
                                {/* Unboxed Editorial Metadata Line (Zero Pills) */}
                                <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium ${preset.muted}`}>
                                    <span>{school.institution_type || 'Associated Institution'}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-site-mono tabular-nums">Code {school.code || 'CFAC'}</span>
                                    {locationShort && (
                                        <>
                                            <span aria-hidden="true">·</span>
                                            <span>{locationShort}</span>
                                        </>
                                    )}
                                </div>

                                <h1
                                    className={`font-site-display font-semibold tracking-tight leading-[1.08] ${preset.heading} ${
                                        forceMobile ? 'text-3xl' : 'text-4xl sm:text-5xl lg:text-[3.5rem]'
                                    }`}
                                    style={{ textWrap: 'balance' }}
                                >
                                    {school.name || 'Your Associated Institution'}
                                </h1>

                                <p className={`leading-relaxed max-w-xl ${preset.body} ${forceMobile ? 'text-sm' : 'text-base sm:text-lg'}`}>
                                    {website.tagline ||
                                        `A dedicated center for structured fine arts, classical discipline, and certified creative education affiliated with the Contemporary Foundation for Art and Craft.`}
                                </p>

                                {/* Primary Action + Quiet Secondary Links (Single Focal Anchor) */}
                                <div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
                                    {showApply && (
                                        <a
                                            href={applyHref}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-white text-sm font-semibold transition-all duration-150 hover:opacity-92 active:scale-[0.98] whitespace-nowrap shrink-0"
                                            style={{ backgroundColor: primaryColor }}
                                        >
                                            <span>Apply for Admission</span>
                                            <ArrowUpRight className="w-4 h-4" />
                                        </a>
                                    )}

                                    {showFeePortal && (
                                        <a
                                            href="https://portal.cfac.in/portal/login"
                                            target="_blank"
                                            rel="noreferrer"
                                            className={`inline-flex items-center gap-1.5 text-sm font-semibold underline underline-offset-4 decoration-stone-300 hover:decoration-stone-900 transition-colors whitespace-nowrap shrink-0 ${preset.heading}`}
                                        >
                                            <span>Student &amp; Fee Portal</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </a>
                                    )}

                                    {whatsappHref && (
                                        <a
                                            href={whatsappHref}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 hover:text-emerald-950 transition-colors whitespace-nowrap shrink-0"
                                        >
                                            <MessageCircle className="w-4 h-4" />
                                            <span>WhatsApp Desk</span>
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Official CFAC Association Credential Bar inside Hero */}
                            <div className={`mt-8 pt-6 border-t ${preset.divider} flex items-center gap-4`}>
                                <div className="w-12 h-12 rounded-xl bg-white border border-stone-200 p-1.5 flex items-center justify-center shrink-0">
                                    <img
                                        src="/logo.png"
                                        alt="Contemporary Foundation for Art and Craft (CFAC)"
                                        className="w-full h-full object-contain"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <p className={`text-xs font-semibold ${preset.heading}`}>
                                        Officially Affiliated with Contemporary Foundation for Art and Craft (CFAC)
                                    </p>
                                    <p className={`text-xs ${preset.muted} mt-0.5`}>
                                        Standardized national curriculum, annual examinations &amp; verified diplomas.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Right Framed Atelier Photograph */}
                        <div className={`${forceMobile ? '' : 'lg:col-span-5'} flex flex-col site-hero-enter-delay`}>
                            <div className={`relative w-full ${forceMobile ? 'aspect-[4/3]' : 'aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[420px]'} rounded-2xl overflow-hidden border ${preset.divider} bg-stone-200`}>
                                <ResilientImage
                                    src={bannerSrc}
                                    fallbackSrc={CURATED_STUDIO_IMAGES.hero}
                                    alt={`${school.name || 'Institution'} Studio`}
                                    fallbackTitle={school.name}
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent pointer-events-none" />
                                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3 text-white">
                                    <div className="min-w-0">
                                        <p className="font-site-mono text-[11px] text-white/80 tracking-wide">
                                            Fig. 01 · Official Campus
                                        </p>
                                        <p className="font-site-display text-base font-medium truncate">
                                            {school.name || 'Associated Campus'}
                                        </p>
                                    </div>
                                    <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                                        <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Full-Width Operational Utility Strip (4-Column Balanced Bar below Hero Split) */}
                    <div className={`mt-10 lg:mt-14 pt-6 border-t ${preset.divider} grid ${forceMobile ? 'grid-cols-2 gap-4' : 'grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8'}`}>
                        <div>
                            <p className={`font-site-mono text-[11px] ${preset.muted}`}>01 / Affiliation ID</p>
                            <p className={`font-site-display text-lg sm:text-xl font-semibold mt-1 tabular-nums ${preset.heading}`}>
                                {school.code || 'CFAC-VERIFIED'}
                            </p>
                        </div>
                        <div>
                            <p className={`font-site-mono text-[11px] ${preset.muted}`}>02 / Programs Offered</p>
                            <p className={`font-site-display text-lg sm:text-xl font-semibold mt-1 tabular-nums ${preset.heading}`}>
                                {courseCards.length} Disciplines
                            </p>
                        </div>
                        <div>
                            <p className={`font-site-mono text-[11px] ${preset.muted}`}>
                                03 / {school.active_students > 0 ? 'Active Learners' : 'Campus Region'}
                            </p>
                            <p className={`font-site-display text-lg sm:text-xl font-semibold mt-1 truncate tabular-nums ${preset.heading}`}>
                                {school.active_students > 0 ? `${school.active_students}+ Students` : (locationShort || 'India')}
                            </p>
                        </div>
                        <div>
                            <p className={`font-site-mono text-[11px] ${preset.muted}`}>04 / Class Schedule</p>
                            <p className={`text-sm font-semibold mt-1.5 leading-snug ${preset.heading}`}>
                                {website.timings || 'Admissions Open'}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* ============================================================== */}
            {/* 2. ABOUT & SCHOOL × CFAC INSTITUTIONAL RECOGNITION             */}
            {/* ============================================================== */}
            <section id="about" className={`${sectionPad} ${preset.altSurface} border-b ${preset.divider}`}>
                <div className={`max-w-7xl mx-auto ${containerPad}`}>
                    <div className={`grid grid-cols-1 ${forceMobile ? 'gap-8' : 'lg:grid-cols-12 gap-12 items-start'}`}>
                        {/* Left Dual-Brand Institutional Dossier */}
                        <ScrollReveal className={`${forceMobile ? '' : 'lg:col-span-5'}`}>
                            <div className={`rounded-2xl border p-6 sm:p-7 ${preset.cardSurface}`}>
                                {/* Co-Branded Plaque: School Crest + CFAC Horizontal Logo */}
                                <div className={`flex items-center justify-between gap-4 pb-5 mb-5 border-b ${preset.divider}`}>
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-12 h-12 rounded-xl bg-stone-50 border border-stone-200 p-1.5 flex items-center justify-center shrink-0">
                                            {logoSrc ? (
                                                <img src={logoSrc} alt={school.name} referrerPolicy="no-referrer" className="w-full h-full object-contain" />
                                            ) : (
                                                <GraduationCap className="w-6 h-6" style={{ color: primaryColor }} />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className={`text-[11px] font-site-mono ${preset.muted}`}>Recognized Center</p>
                                            <p className={`font-site-display font-semibold text-base truncate ${preset.heading}`}>
                                                {school.name}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="w-11 h-11 rounded-xl bg-white border border-stone-200 p-1 flex items-center justify-center shrink-0">
                                        <img src="/logo.png" alt="CFAC Seal" className="w-full h-full object-contain" />
                                    </div>
                                </div>

                                <dl className={`divide-y ${preset.divider} text-sm`}>
                                    <div className="py-3 flex justify-between gap-4">
                                        <dt className={preset.muted}>Affiliating Body</dt>
                                        <dd className={`font-medium text-right ${preset.heading}`}>CFAC India</dd>
                                    </div>
                                    <div className="py-3 flex justify-between gap-4">
                                        <dt className={preset.muted}>Affiliation Code</dt>
                                        <dd className={`font-site-mono font-medium text-right tabular-nums ${preset.heading}`}>
                                            {school.code || 'Verified'}
                                        </dd>
                                    </div>
                                    <div className="py-3 flex justify-between gap-4">
                                        <dt className={`shrink-0 ${preset.muted}`}>Campus</dt>
                                        <dd className={`font-medium text-right ${preset.heading}`}>
                                            {fullAddress || locationShort || 'Registered Institutional Campus'}
                                        </dd>
                                    </div>
                                    {website.timings && (
                                        <div className="py-3 flex justify-between gap-4">
                                            <dt className={`shrink-0 ${preset.muted}`}>Timings</dt>
                                            <dd className={`font-medium text-right ${preset.heading}`}>{website.timings}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>
                        </ScrollReveal>

                        {/* Right Editorial Story Column */}
                        <ScrollReveal delay={0.08} className={`${forceMobile ? '' : 'lg:col-span-7 lg:pl-4'} space-y-6`}>
                            <p className="font-site-mono text-xs tracking-wide" style={{ color: primaryColor }}>
                                01. About the Institution
                            </p>
                            <h2
                                className={`font-site-display font-semibold leading-tight ${preset.heading} ${forceMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}
                                style={{ textWrap: 'balance' }}
                            >
                                Cultivating artistic discipline, heritage craft, and creative confidence.
                            </h2>
                            <p className={`leading-[1.8] whitespace-pre-line max-w-2xl ${preset.body} ${forceMobile ? 'text-sm' : 'text-base'} first-letter:font-site-display first-letter:text-4xl first-letter:font-semibold first-letter:float-left first-letter:mr-2.5 first-letter:leading-none first-letter:mt-1`}>
                                {website.about_text ||
                                    `${school.name || 'This institution'} is an officially recognized associated center of the Contemporary Foundation for Art and Craft (CFAC). Through studio-first mentorship, structured annual examinations, and curated student exhibitions, we help young learners build lasting technical fluency and creative voice.`}
                            </p>

                            <div className={`pt-4 grid grid-cols-1 ${forceMobile ? 'gap-4' : 'sm:grid-cols-3 gap-6'} border-t ${preset.divider}`}>
                                <div>
                                    <p className={`font-semibold text-sm ${preset.heading}`}>Certified CFAC Syllabus</p>
                                    <p className={`text-xs mt-1 leading-relaxed ${preset.muted}`}>
                                        Progressive levels from Foundation to Senior Diploma.
                                    </p>
                                </div>
                                <div>
                                    <p className={`font-semibold text-sm ${preset.heading}`}>Annual Assessments</p>
                                    <p className={`text-xs mt-1 leading-relaxed ${preset.muted}`}>
                                        Practical &amp; theory evaluations with recognized certificates.
                                    </p>
                                </div>
                                <div>
                                    <p className={`font-semibold text-sm ${preset.heading}`}>Digital Student Portal</p>
                                    <p className={`text-xs mt-1 leading-relaxed ${preset.muted}`}>
                                        Transparent fee ledger, notices, admit cards &amp; results.
                                    </p>
                                </div>
                            </div>
                        </ScrollReveal>
                    </div>
                </div>
            </section>

            {/* ============================================================== */}
            {/* 3. PRINCIPAL'S DESK                                            */}
            {/* ============================================================== */}
            {showPrincipal && (
                <section id="principal" className={`${sectionPad} border-b ${preset.divider}`}>
                    <div className={`max-w-7xl mx-auto ${containerPad}`}>
                        <div className={`grid grid-cols-1 ${forceMobile ? 'gap-8' : 'lg:grid-cols-12 gap-12 items-center'}`}>
                            <ScrollReveal className={`${forceMobile ? '' : 'lg:col-span-4'} flex flex-col items-start`}>
                                <div className={`w-full ${forceMobile ? 'max-w-[240px]' : 'max-w-[300px]'} aspect-[4/5] rounded-2xl overflow-hidden border ${preset.divider} bg-stone-200`}>
                                    {principalPhotoSrc ? (
                                        <ResilientImage
                                            src={principalPhotoSrc}
                                            alt={school.principal_name || 'Principal'}
                                            fallbackTitle={school.principal_name || 'Principal'}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div
                                            className="w-full h-full flex flex-col items-center justify-center text-white p-6 text-center"
                                            style={{ backgroundColor: primaryColor }}
                                        >
                                            <span className="font-site-display text-6xl font-semibold mb-2">
                                                {(school.principal_name || school.name || 'P').charAt(0).toUpperCase()}
                                            </span>
                                            <span className="font-site-mono text-[11px] text-white/80 tracking-wide">
                                                Principal &amp; Academic Head
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-4">
                                    <h3 className={`font-site-display text-xl font-semibold ${preset.heading}`}>
                                        {school.principal_name || 'Head of Institution'}
                                    </h3>
                                    <p className={`text-xs font-medium mt-0.5 ${preset.muted}`}>
                                        Principal · {school.name || 'Associated Campus'}
                                    </p>
                                </div>
                            </ScrollReveal>

                            <ScrollReveal delay={0.08} className={`${forceMobile ? '' : 'lg:col-span-8'} space-y-6`}>
                                <p className="font-site-mono text-xs tracking-wide" style={{ color: primaryColor }}>
                                    02. From the Principal&apos;s Desk
                                </p>

                                {/* Clean Hairline-Framed Editorial Pull Quote (No border-l-4) */}
                                <blockquote className={`py-6 border-y ${preset.divider}`}>
                                    <p className={`font-site-display italic leading-relaxed ${preset.heading} ${forceMobile ? 'text-xl' : 'text-2xl sm:text-3xl'}`}>
                                        &ldquo;{principalQuote}&rdquo;
                                    </p>
                                </blockquote>

                                <div className="space-y-2 max-w-2xl">
                                    <h4 className={`text-xs font-site-mono ${preset.muted}`}>
                                        Principal&apos;s Note
                                    </h4>
                                    <p className={`leading-[1.75] whitespace-pre-line ${preset.body} ${forceMobile ? 'text-sm' : 'text-base'}`}>
                                        {principalBio}
                                    </p>
                                </div>
                            </ScrollReveal>
                        </div>
                    </div>
                </section>
            )}

            {/* ============================================================== */}
            {/* 4. ACADEMIC PROGRAMS & COURSES                                 */}
            {/* ============================================================== */}
            {showCourses && (
                <section id="courses" className={`${sectionPad} ${preset.altSurface} border-b ${preset.divider}`}>
                    <div className={`max-w-7xl mx-auto ${containerPad}`}>
                        <ScrollReveal className={`flex flex-col ${forceMobile ? 'gap-3 mb-8' : 'md:flex-row md:items-end justify-between gap-6 mb-12'}`}>
                            <div className="space-y-2">
                                <p className="font-site-mono text-xs tracking-wide" style={{ color: primaryColor }}>
                                    03. Academic Programs
                                </p>
                                <h2 className={`font-site-display font-semibold ${preset.heading} ${forceMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
                                    Courses &amp; Studio Disciplines
                                </h2>
                            </div>
                            <p className={`text-sm max-w-md leading-relaxed ${preset.body}`}>
                                Guided practical and theoretical training aligned with CFAC national assessment standards.
                            </p>
                        </ScrollReveal>

                        {courseCards.length > 0 ? (
                            <CoursesShowcase
                                courses={courseCards}
                                streams={school.streams || []}
                                applyHref={applyHref}
                                primaryColor={primaryColor}
                                showApply={showApply}
                                forceMobile={forceMobile}
                                cardSurface={preset.cardSurface}
                            />
                        ) : (
                            <div className={`rounded-2xl border p-8 text-center ${preset.cardSurface}`}>
                                <BookOpen className="w-8 h-8 mx-auto text-stone-400 mb-3" />
                                <p className={`text-sm max-w-lg mx-auto ${preset.body}`}>
                                    Structured Foundation, Junior, Senior, and Diploma programs under CFAC guidelines. Contact our admissions desk for current batch schedules.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* ============================================================== */}
            {/* 5. ACHIEVEMENTS & EXHIBITIONS (Editorial Dark Contrast Band)   */}
            {/* ============================================================== */}
            {showAchievements && (
                <section id="achievements" className={`${sectionPad} ${preset.darkBand}`}>
                    <div className={`max-w-7xl mx-auto ${containerPad}`}>
                        <ScrollReveal className={`flex flex-col ${forceMobile ? 'gap-3 mb-8' : 'md:flex-row md:items-end justify-between gap-6 mb-12'}`}>
                            <div className="space-y-2">
                                <p className="font-site-mono text-xs text-amber-300/90 tracking-wide">
                                    04. Honors &amp; Exhibitions
                                </p>
                                <h2 className={`font-site-display font-semibold text-stone-50 ${forceMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
                                    Institutional Achievements
                                </h2>
                            </div>
                            <p className="text-sm text-stone-300 max-w-md leading-relaxed">
                                State and national exhibitions, distinctions, and creative milestones earned by our students.
                            </p>
                        </ScrollReveal>

                        <AchievementShowcase
                            items={normalizedAchievements}
                            primaryColor={primaryColor}
                            forceMobile={forceMobile}
                        />
                    </div>
                </section>
            )}

            {/* ============================================================== */}
            {/* 6. FEE POLICY & DIGITAL LEDGER                                 */}
            {/* ============================================================== */}
            {showFeePolicy && (
                <section id="fees" className={`${sectionPad} border-b ${preset.divider}`}>
                    <div className={`max-w-7xl mx-auto ${containerPad}`}>
                        <div className={`grid grid-cols-1 ${forceMobile ? 'gap-8' : 'lg:grid-cols-12 gap-12 items-start'}`}>
                            <ScrollReveal className={`${forceMobile ? '' : 'lg:col-span-5'} space-y-5`}>
                                <p className="font-site-mono text-xs tracking-wide" style={{ color: primaryColor }}>
                                    05. Transparent Fee Policy
                                </p>
                                <h2 className={`font-site-display font-semibold ${preset.heading} ${forceMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
                                    Fee Structure &amp; Digital Receipts
                                </h2>
                                <p className={`leading-relaxed whitespace-pre-line ${preset.body} ${forceMobile ? 'text-sm' : 'text-base'}`}>
                                    {website.fee_summary ||
                                        `Admission, tuition, and annual examination fees are billed transparently per course and academic session directly by ${school.name || 'the institution'}. Every payment generates an instant verified digital receipt inside the My CFAC portal.`}
                                </p>

                                <div className="flex flex-wrap items-center gap-4 pt-2">
                                    {showFeePortal && (
                                        <a
                                            href="https://portal.cfac.in/portal/login"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-1.5 px-5 py-3 rounded-lg text-white text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                                            style={{ backgroundColor: primaryColor }}
                                        >
                                            Pay Fees Online <ArrowUpRight className="w-3.5 h-3.5" />
                                        </a>
                                    )}
                                    <Link
                                        href={isPreview ? '#' : refundsHref}
                                        onClick={isPreview ? (e) => e.preventDefault() : undefined}
                                        className={`text-xs font-semibold underline underline-offset-4 decoration-stone-300 hover:decoration-stone-900 ${preset.heading}`}
                                    >
                                        Cancellation &amp; Refund Policy
                                    </Link>
                                </div>
                            </ScrollReveal>

                            <ScrollReveal delay={0.08} className={`${forceMobile ? '' : 'lg:col-span-7'}`}>
                                {fee_highlights.length > 0 ? (
                                    <div className={`rounded-2xl border overflow-hidden ${preset.cardSurface}`}>
                                        <div className={`px-6 py-4 border-b ${preset.divider} flex items-center justify-between text-xs font-site-mono ${preset.muted}`}>
                                            <span>Program / Fee Category</span>
                                            <span>Applicable Fee</span>
                                        </div>
                                        <div className={`divide-y ${preset.divider}`}>
                                            {fee_highlights.map((f, idx) => (
                                                <div key={idx} className="px-6 py-4 flex items-center justify-between gap-4">
                                                    <div className="min-w-0">
                                                        <p className={`font-semibold text-sm ${preset.heading} truncate`}>
                                                            {f.course_name || 'Standard Program'}
                                                        </p>
                                                        <p className={`text-xs mt-0.5 ${preset.muted}`}>{f.fee_category}</p>
                                                    </div>
                                                    <p className={`font-site-mono text-base font-semibold tabular-nums shrink-0 ${preset.heading}`}>
                                                        &#8377;{Number(f.min_amount).toLocaleString('en-IN')}
                                                        {Number(f.max_amount) > Number(f.min_amount)
                                                            ? ` – ₹${Number(f.max_amount).toLocaleString('en-IN')}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <div className={`rounded-2xl border p-6 sm:p-8 ${preset.cardSurface}`}>
                                        <h3 className={`font-site-display text-xl font-semibold ${preset.heading} mb-2`}>
                                            Institutional Fee Assurance
                                        </h3>
                                        <p className={`text-sm leading-relaxed mb-6 ${preset.body}`}>
                                            All academic payments for {school.name || 'the campus'} are recorded directly on the student&apos;s official ledger with downloadable receipts.
                                        </p>
                                        <div className={`divide-y ${preset.divider} border-t ${preset.divider}`}>
                                            {[
                                                { num: '01', title: 'UPI, NetBanking & Cards', desc: 'Secure RBI-compliant checkout directly through the student portal.' },
                                                { num: '02', title: 'Instant Verified Receipts', desc: 'Every payment automatically updates your digital fee ledger.' },
                                                { num: '03', title: 'Official CFAC Examination Billing', desc: `Transparent session invoicing registered under code ${school.code || 'CFAC'}.` }
                                            ].map(row => (
                                                <div key={row.num} className="py-4 flex items-start gap-4">
                                                    <span className={`font-site-mono text-xs tabular-nums pt-0.5 ${preset.muted}`}>
                                                        {row.num}
                                                    </span>
                                                    <div>
                                                        <p className={`font-semibold text-sm ${preset.heading}`}>{row.title}</p>
                                                        <p className={`text-xs mt-0.5 ${preset.muted}`}>{row.desc}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </ScrollReveal>
                        </div>
                    </div>
                </section>
            )}

            {/* ============================================================== */}
            {/* 7. EXHIBITION & CAMPUS PHOTO GALLERY                           */}
            {/* ============================================================== */}
            {showGallery && (
                <section id="gallery" className={`${sectionPad} ${preset.altSurface} border-b ${preset.divider}`}>
                    <div className={`max-w-7xl mx-auto ${containerPad}`}>
                        <ScrollReveal className={`flex flex-col ${forceMobile ? 'gap-3 mb-8' : 'md:flex-row md:items-end justify-between gap-6 mb-10'}`}>
                            <div className="space-y-2">
                                <p className="font-site-mono text-xs tracking-wide" style={{ color: primaryColor }}>
                                    06. Campus &amp; Exhibition Archive
                                </p>
                                <h2 className={`font-site-display font-semibold ${preset.heading} ${forceMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
                                    Gallery &amp; Studio Highlights
                                </h2>
                            </div>
                            <p className={`text-xs font-site-mono ${preset.muted}`}>
                                Click any frame to inspect in full gallery view
                            </p>
                        </ScrollReveal>
                        <InteractiveGalleryGrid items={galleryUrls.slice(0, 12)} forceMobile={forceMobile} />
                    </div>
                </section>
            )}

            {/* ============================================================== */}
            {/* 8. CAMPUS VISIT & ADMISSIONS DESK                              */}
            {/* ============================================================== */}
            <section id="contact" className={`${sectionPad} mt-auto`}>
                <div className={`max-w-7xl mx-auto ${containerPad}`}>
                    <div className={`rounded-2xl border p-6 sm:p-10 lg:p-12 ${preset.cardSurface}`}>
                        <div className={`grid grid-cols-1 ${forceMobile ? 'gap-8' : 'lg:grid-cols-12 gap-12 items-start'}`}>
                            <div className={`${forceMobile ? '' : 'lg:col-span-5'} space-y-5`}>
                                <p className="font-site-mono text-xs tracking-wide" style={{ color: primaryColor }}>
                                    07. Admissions &amp; Verification
                                </p>
                                <h2 className={`font-site-display font-semibold leading-tight ${preset.heading} ${forceMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
                                    Visit or Contact {school.name || 'Our Campus'}
                                </h2>
                                <p className={`text-sm sm:text-base leading-relaxed ${preset.body}`}>
                                    Connect with our admissions desk for batch timings, new enrollments, CFAC certification queries, or campus visits.
                                </p>

                                <div className="flex flex-wrap items-center gap-3 pt-2">
                                    {showApply && (
                                        <a
                                            href={applyHref}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-white text-sm font-semibold transition-opacity hover:opacity-90 whitespace-nowrap"
                                            style={{ backgroundColor: primaryColor }}
                                        >
                                            <span>Start Online Admission</span>
                                            <ArrowUpRight className="w-4 h-4" />
                                        </a>
                                    )}
                                    {social.map_url && (
                                        <a
                                            href={social.map_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border ${preset.divider} text-sm font-semibold hover:bg-stone-100 transition-colors whitespace-nowrap`}
                                        >
                                            <MapPin className="w-4 h-4" />
                                            <span>Directions</span>
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Accession-Style Contact Directory */}
                            <div className={`${forceMobile ? '' : 'lg:col-span-7'}`}>
                                <dl className={`divide-y ${preset.divider} border-y ${preset.divider} text-sm`}>
                                    <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                        <dt className={`font-site-mono text-xs ${preset.muted}`}>Official Institution</dt>
                                        <dd className={`sm:col-span-2 font-semibold ${preset.heading}`}>
                                            {school.name} <span className={`font-site-mono text-xs font-normal ${preset.muted}`}>({school.code})</span>
                                        </dd>
                                    </div>
                                    <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                        <dt className={`font-site-mono text-xs ${preset.muted}`}>Campus Address</dt>
                                        <dd className={`sm:col-span-2 ${preset.body}`}>
                                            {fullAddress || 'Registered Institutional Campus'}
                                        </dd>
                                    </div>
                                    <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                        <dt className={`font-site-mono text-xs ${preset.muted}`}>Direct Phone</dt>
                                        <dd className={`sm:col-span-2 font-medium tabular-nums ${preset.heading}`}>
                                            {school.contact_phone ? (
                                                <a
                                                    href={isPreview ? undefined : `tel:${school.contact_phone}`}
                                                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                                                    className="inline-flex items-center gap-2 hover:underline"
                                                >
                                                    <Phone className="w-3.5 h-3.5 text-stone-400" />
                                                    <span>{school.contact_phone}</span>
                                                </a>
                                            ) : 'Contact via admission form'}
                                        </dd>
                                    </div>
                                    <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                        <dt className={`font-site-mono text-xs ${preset.muted}`}>Official Email</dt>
                                        <dd className={`sm:col-span-2 font-medium break-all ${preset.heading}`}>
                                            {school.contact_email ? (
                                                <a
                                                    href={isPreview ? undefined : `mailto:${school.contact_email}`}
                                                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                                                    className="inline-flex items-center gap-2 hover:underline"
                                                >
                                                    <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                                    <span>{school.contact_email}</span>
                                                </a>
                                            ) : 'support@cfac.in'}
                                        </dd>
                                    </div>
                                    {(social.instagram || social.facebook || social.youtube) && (
                                        <div className="py-4 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4">
                                            <dt className={`font-site-mono text-xs ${preset.muted}`}>Social Channels</dt>
                                            <dd className="sm:col-span-2 flex flex-wrap gap-4 text-xs font-semibold">
                                                {social.instagram && (
                                                    <a href={social.instagram} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                                                        Instagram <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                                {social.facebook && (
                                                    <a href={social.facebook} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                                                        Facebook <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                                {social.youtube && (
                                                    <a href={social.youtube} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                                                        YouTube <ExternalLink className="w-3 h-3" />
                                                    </a>
                                                )}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <SiteFooter
                school={school}
                website={website}
                basePath={basePath}
                forceMobile={forceMobile}
                isPreview={isPreview}
                onNavigateSection={onNavigateSection}
            />

            <MobileStickyBar
                phone={school.contact_phone}
                whatsappHref={whatsappHref}
                applyHref={showApply ? applyHref : ''}
                primaryColor={primaryColor}
                forceMobile={forceMobile}
                isPreview={isPreview}
            />
        </div>
    );
}
