import React from 'react';
import {
    Award, BookOpen, MapPin, Mail, Phone, ShieldCheck, Quote, GraduationCap,
    Smartphone, MessageCircle, ArrowRight, ArrowUpRight, ClipboardCheck, Users, Clock
} from 'lucide-react';
import { SiteNavbar, SiteFooter } from './SiteChrome';
import { resolveMediaUrl } from './lib';
import {
    SITE_LINKS, buildCourseTracks, buildWhatsappHref, currentSessionLabel,
    resolveHeroFallbackImage, sanitizeAssociation
} from './courseHelpers';
import {
    AdmissionProvider, AdmissionButton, LiveDot, Reveal, ExhibitionGallery,
    AchievementShowcase, MobileBottomDock
} from './SiteMotion';
import CourseTracksShowcase from './CourseTracksShowcase';
import FacilitiesShowcase from './FacilitiesShowcase';

function SectionHeading({ eyebrow, title, intro, className = '' }) {
    return (
        <div className={`mb-10 max-w-2xl ${className}`}>
            <p className="site-primary-text text-xs font-bold uppercase tracking-[0.2em]">{eyebrow}</p>
            <h2 className="mt-2 text-balance font-site-display text-3xl font-bold leading-[1.15] text-slate-900 sm:text-4xl">{title}</h2>
            {intro && <p className="mt-3 text-pretty text-base leading-relaxed text-slate-600">{intro}</p>}
        </div>
    );
}

function Paragraphs({ text, className = '' }) {
    return String(text || '')
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p, i) => <p key={i} className={className}>{p}</p>);
}

const COMMITMENTS = [
    { title: 'Official CFAC Associated Curriculum', copy: 'Programs follow the CFAC progression chart from foundation to diploma.', icon: BookOpen },
    { title: 'Structured Practical & Theory Training', copy: 'Guided studio practice balanced with theory in every level.', icon: ClipboardCheck },
    { title: 'Annual CFAC Exams & Certification', copy: 'Recognised assessments and certificates issued through CFAC.', icon: Award },
    { title: 'My CFAC Parent & Student Digital Access', copy: 'Lesson plans, results and notices available on app and web.', icon: Smartphone }
];

export default function SiteLanding({ data, basePath }) {
    const { school, website, syllabus_catalog = {}, hall_of_fame = [], recent_events = [] } = data;
    const toggles = website.section_toggles || {};
    const social = website.social_links || {};
    const homeHref = basePath || '/';

    const schoolName = sanitizeAssociation(school.name);
    const primaryColor = website.primary_color || '#015889';
    const accentColor = website.accent_color || '#F59E0B';
    const logoSrc = resolveMediaUrl(school.logo_url);
    const locationShort = [school.city, school.state].filter(Boolean).join(', ');
    const fullAddress = school.postal_address || locationShort;
    const institutionType = sanitizeAssociation(school.institution_type || 'Associated Institution');
    const streams = Array.isArray(school.streams) ? school.streams.filter(Boolean) : [];
    const courses = Array.isArray(school.courses) ? school.courses : [];

    const showPrincipal = toggles.show_principal !== false;
    const showCourses = toggles.show_courses !== false && courses.length > 0;
    const showFacilities = toggles.show_facilities !== false;
    const showStudentLogin = toggles.show_student_portal !== false;

    /* Hero image: uploaded banner, else a stream-matched course artwork */
    const uploadedBanner = resolveMediaUrl(website.hero_banner_url || website.banner_url);
    const heroImage = uploadedBanner || resolveHeroFallbackImage(school);

    /* Course progression tracks (assigned courses only) */
    const tracks = buildCourseTracks(courses, website.course_details || {}, syllabus_catalog).map((t) => ({
        ...t,
        imageUrl: resolveMediaUrl(t.imageUrl),
        levels: t.levels.map((l) => ({ ...l, customImage: resolveMediaUrl(l.customImage) }))
    }));
    const trackCount = tracks.length;

    /* Achievements */
    const achievements = (Array.isArray(website.achievements) ? website.achievements : [])
        .filter((a) => a && (a.title || a.description))
        .map((a, i) => ({
            id: a.id || `ach-${i}`,
            title: sanitizeAssociation(a.title || ''),
            year: a.year || '',
            description: sanitizeAssociation(a.description || ''),
            image_url: resolveMediaUrl(a.image_url)
        }));
    const showAchievements = toggles.show_achievements !== false && achievements.length > 0;

    /* Hall of Fame + campus gallery */
    const hofItems = toggles.show_hall_of_fame !== false
        ? (Array.isArray(hall_of_fame) ? hall_of_fame : [])
            .map((art) => ({
                id: `hof-${art.id}`,
                kind: 'hof',
                image_url: resolveMediaUrl(art.image_url),
                title: art.title || 'Featured Student Artwork',
                category: art.category || 'Hall of Fame',
                student_name: (art.student_name || '').trim(),
                class_grade: (art.class_grade || '').trim()
            }))
            .filter((i) => i.image_url)
        : [];
    const campusItems = toggles.show_gallery !== false
        ? (Array.isArray(website.gallery_images) ? website.gallery_images : [])
            .map((g, i) => {
                const url = typeof g === 'string' ? g : g && g.url;
                const caption = typeof g === 'string' ? '' : (g && g.caption) || '';
                return {
                    id: `campus-${i}`,
                    kind: 'campus',
                    image_url: resolveMediaUrl(url),
                    title: caption || `${schoolName} Campus`,
                    category: 'Campus Gallery',
                    student_name: '',
                    class_grade: ''
                };
            })
            .filter((i) => i.image_url)
        : [];
    const galleryItems = [...hofItems, ...campusItems];
    const showGallery = galleryItems.length > 0;

    /* Navigation */
    const navItems = [
        { label: 'About', href: `${homeHref}#about` },
        ...(showCourses ? [{ label: 'Courses', href: `${homeHref}#courses` }] : []),
        ...(showFacilities ? [{ label: 'Facilities', href: `${homeHref}#facilities` }] : []),
        ...(showGallery ? [{ label: 'Gallery', href: `${homeHref}#gallery` }] : []),
        { label: 'Contact', href: `${homeHref}#contact` }
    ];

    const whatsappHref = buildWhatsappHref(school, website);
    const mapsHref = social.map_url
        || (fullAddress ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${schoolName}, ${fullAddress}`)}` : '');

    /* Copy is normalised at render time so backend wording always reads "Associated" */
    const heroTitle = sanitizeAssociation(website.hero_title || school.name);
    const tagline = sanitizeAssociation(
        website.tagline ||
        `A CFAC Associated institution in ${locationShort || 'India'} offering structured, certified training in ${streams.join(', ') || 'the creative arts'}.`
    );
    const aboutText = sanitizeAssociation(
        website.about_text ||
        `${school.name} is an officially recognised institution associated with the Contemporary Foundation for Art and Craft (CFAC), dedicated to structured curriculum training, skill development and holistic student growth.`
    );
    const principalQuote = sanitizeAssociation(
        website.principal_quote?.trim() ||
        `Education in art and culture builds confidence, discipline and a creative character that lasts a lifetime. At ${school.name}, we mentor every learner with structured guidance and joy.`
    );
    const principalBio = sanitizeAssociation(
        website.principal_bio?.trim() ||
        `Leading academic excellence at ${school.name}, guiding students through certified foundation, intermediate and diploma milestones within the Contemporary Foundation for Art and Craft (CFAC) framework.`
    );
    const principalPhoto = resolveMediaUrl(website.principal_photo_url);

    const communityValue = school.active_students >= 10 ? `${school.active_students}+ Learners` : 'Mentored Batches';
    const sessionLabel = currentSessionLabel();
    const nextEvent = Array.isArray(recent_events) && recent_events.length > 0 ? recent_events[0] : null;

    const themeVars = { '--site-primary': primaryColor, '--site-accent': accentColor };
    const trust = [
        { label: 'Associate Code', value: school.code },
        { label: 'Structured Tracks', value: trackCount > 0 ? `${trackCount} Programs` : `${courses.length} Levels` },
        { label: 'Student Community', value: communityValue },
        { label: 'Student App', value: 'My CFAC Ready' }
    ];

    return (
        <div style={themeVars} className="flex min-h-screen select-text flex-col bg-white text-slate-900">
            <AdmissionProvider
                school={{ name: school.name, code: school.code }}
                courses={courses}
                logoSrc={logoSrc}
            >
                <SiteNavbar school={school} website={website} basePath={basePath} navItems={navItems} />

                {/* 1. HERO */}
                <section id="top" className="site-hero-wash relative">
                    <div className="mx-auto grid max-w-[1328px] grid-cols-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-10">
                        <div className="site-rise lg:col-span-7">
                            <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white/80 py-1.5 pl-2 pr-4 text-[11px] font-bold leading-tight text-slate-700 shadow-sm backdrop-blur sm:text-xs">
                                <img src={SITE_LINKS.cfacCrest} alt="" className="h-6 w-6 shrink-0 object-contain" />
                                <span className="min-w-0">
                                    {institutionType} &bull; CFAC Associated ({school.code})
                                    {locationShort && <> &bull; {locationShort}</>}
                                </span>
                            </p>

                            <h1 className="mt-5 text-balance font-site-display text-3xl font-bold leading-[1.12] text-slate-900 sm:text-4xl lg:text-[3.1rem]">
                                {heroTitle}
                            </h1>
                            <p className="mt-3 max-w-xl text-pretty text-sm leading-relaxed text-slate-600 sm:mt-4 sm:text-lg">{tagline}</p>

                            <div className="site-matte mt-5 overflow-hidden rounded-2xl p-1.5 lg:hidden">
                                <div className="relative overflow-hidden rounded-xl">
                                    <img src={heroImage} alt={`${schoolName} atelier and learning spaces`} className="h-40 w-full object-cover sm:h-64" />
                                    <div className="absolute bottom-2 left-2 flex items-center gap-2 rounded-full bg-white/95 px-3 py-2 text-xs font-bold text-slate-800 shadow-sm">
                                        <LiveDot /> Admissions Open {sessionLabel}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap items-stretch gap-2.5 sm:mt-6 sm:items-center sm:gap-3">
                                <AdmissionButton
                                    fallbackHref="#admissions"
                                    className="site-primary-bg inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5 sm:w-auto sm:rounded-full sm:px-6"
                                >
                                    <LiveDot className="bg-green-300" />
                                    Admission Open &mdash; Apply Online
                                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </AdmissionButton>
                                {showCourses && (
                                    <a href="#courses" className="site-primary-outline inline-flex min-h-[48px] flex-1 items-center justify-center rounded-xl px-3 text-center text-sm font-bold sm:min-h-[52px] sm:flex-none sm:rounded-full sm:px-6">
                                        Explore Courses
                                    </a>
                                )}
                                {whatsappHref && (
                                    <a
                                        href={whatsappHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-2 text-center text-sm font-bold text-emerald-800 hover:bg-emerald-100 sm:min-h-[52px] sm:flex-none sm:rounded-full sm:px-5"
                                    >
                                        <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp Inquiry
                                    </a>
                                )}
                            </div>

                            <dl className="site-rise-2 mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                                {trust.map((t) => (
                                    <div key={t.label} className="rounded-2xl border border-slate-200 bg-white px-3.5 py-3 shadow-sm">
                                        <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{t.label}</dt>
                                        <dd className="mt-1 break-words font-site-display text-sm font-bold leading-snug text-slate-900 sm:text-base">{t.value}</dd>
                                    </div>
                                ))}
                            </dl>
                        </div>

                        <div className="site-rise-2 hidden lg:col-span-5 lg:block">
                            <div className="relative mx-auto w-full max-w-md lg:max-w-none">
                                <div className="site-matte site-arch p-3">
                                    <div className="site-arch relative h-[340px] overflow-hidden bg-[#FAF8F5] sm:h-[420px] lg:h-[calc(100svh-250px)] lg:max-h-[500px] lg:min-h-[380px]">
                                        <img src={heroImage} alt={`${schoolName} atelier and learning spaces`} className="h-full w-full object-cover" />
                                    </div>
                                </div>
                                <div className="absolute -bottom-4 left-1/2 flex w-[calc(100%-2rem)] max-w-xs -translate-x-1/2 items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-lg">
                                    <img src={SITE_LINKS.cfacCrest} alt="" className="h-10 w-10 shrink-0 object-contain" />
                                    <div className="min-w-0">
                                        <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                            <LiveDot /> Admissions Open {sessionLabel}
                                        </p>
                                        <p className="truncate text-[11px] font-semibold text-slate-500">CFAC Associated &bull; {school.code}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2A. ABOUT */}
                <section id="about" className="bg-white px-4 py-12 sm:px-6 sm:py-16 md:py-24">
                    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
                        <Reveal className="lg:col-span-6">
                            <p className="site-primary-text text-xs font-bold uppercase tracking-[0.2em]">About The Institution</p>
                            <h2 className="mt-2 text-balance font-site-display text-3xl font-bold leading-[1.15] text-slate-900 sm:text-4xl">
                                Cultivating talent, discipline and creative character
                            </h2>
                            <div className="mt-5 space-y-4 text-base leading-relaxed text-slate-600">
                                <Paragraphs text={aboutText} />
                            </div>
                            {streams.length > 0 && (
                                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Streams offered">
                                    {streams.map((s) => (
                                        <li key={s} className="site-primary-soft site-primary-border site-primary-text rounded-full border px-4 py-1.5 text-sm font-bold">
                                            {s}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </Reveal>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6">
                            {COMMITMENTS.map((c, i) => {
                                const Icon = c.icon;
                                return (
                                    <Reveal key={c.title} delay={i * 0.06}>
                                        <div className="site-card h-full rounded-2xl p-5">
                                            <span className="site-primary-soft site-primary-text mb-4 flex h-10 w-10 items-center justify-center rounded-xl">
                                                <Icon className="h-5 w-5" aria-hidden="true" />
                                            </span>
                                            <h3 className="font-site-display text-base font-bold leading-snug text-slate-900">{c.title}</h3>
                                            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{c.copy}</p>
                                        </div>
                                    </Reveal>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* 2B. PRINCIPAL'S DESK */}
                {showPrincipal && (
                    <section id="principal" className="site-paper border-y site-hairline px-4 py-12 sm:px-6 sm:py-16 md:py-24">
                        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
                            <div className="flex flex-col items-center lg:col-span-4">
                                <div className="site-matte site-arch w-48 max-w-full p-2 sm:w-72 sm:p-2.5">
                                    <div className="site-arch relative aspect-[4/5] overflow-hidden bg-white">
                                        {principalPhoto ? (
                                            <img src={principalPhoto} alt={school.principal_name || 'Principal'} className="h-full w-full object-cover" />
                                        ) : (
                                            <div className="site-primary-soft flex h-full w-full flex-col items-center justify-center text-center">
                                                <span className="site-primary-text font-site-display text-7xl font-bold">
                                                    {(school.principal_name || school.name || 'P').trim().charAt(0).toUpperCase()}
                                                </span>
                                                <GraduationCap className="site-primary-text mt-3 h-6 w-6 opacity-60" aria-hidden="true" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="mt-6 text-center">
                                    <h3 className="font-site-display text-xl font-bold text-slate-900">{school.principal_name || 'Head of Institution'}</h3>
                                    <p className="site-primary-text mt-1 text-xs font-bold uppercase tracking-[0.14em]">Principal &bull; {schoolName}</p>
                                </div>
                            </div>

                            <div className="lg:col-span-8">
                                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                                    <Quote className="site-primary-text h-4 w-4" aria-hidden="true" /> From The Principal&apos;s Desk
                                </p>
                                <blockquote className="mt-4 text-pretty font-site-display text-2xl font-medium italic leading-snug text-slate-900 sm:text-3xl">
                                    &ldquo;{principalQuote}&rdquo;
                                </blockquote>
                                <div className="mt-6 border-t site-hairline pt-5">
                                    <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">About the Principal</p>
                                    <div className="mt-2 space-y-3 text-base leading-relaxed text-slate-600">
                                        <Paragraphs text={principalBio} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* 2C. ACHIEVEMENTS */}
                {showAchievements && (
                    <section id="achievements" className="bg-white px-4 py-12 sm:px-6 sm:py-16 md:py-24">
                        <div className="mx-auto max-w-7xl">
                            <SectionHeading
                                eyebrow="Honours & Recognition"
                                title="Institutional Achievements"
                                intro="Milestones, exhibitions, awards and student accomplishments across the academic journey."
                            />
                            <AchievementShowcase items={achievements} />
                        </div>
                    </section>
                )}

                {/* 3. COURSES */}
                {showCourses && (
                    <section id="courses" className="site-paper border-y site-hairline px-4 py-12 sm:px-6 sm:py-16 md:py-24">
                        <div className="mx-auto max-w-7xl">
                            <SectionHeading
                                eyebrow="Academic Programs"
                                title="Courses by CFAC progression track"
                                intro={`Every level offered at ${schoolName}, grouped into the CFAC progression chart. Select a level to preview its syllabus.`}
                            />
                            <CourseTracksShowcase tracks={tracks} />
                        </div>
                    </section>
                )}

                {/* 4. FACILITIES */}
                {showFacilities && (
                    <FacilitiesShowcase school={{ name: schoolName, code: school.code }} event={nextEvent} />
                )}

                {/* 5. HALL OF FAME & GALLERY */}
                {showGallery && (
                    <section id="gallery" className="site-paper px-4 py-12 sm:px-6 sm:py-16 md:py-24">
                        <div className="mx-auto max-w-7xl">
                            <SectionHeading
                                eyebrow="Student Showcase"
                                title="Hall of Fame & Gallery"
                                intro="Outstanding student artworks and campus moments, synced from the CFAC Hall of Fame."
                            />
                            <ExhibitionGallery items={galleryItems} />
                        </div>
                    </section>
                )}

                {/* 6. ADMISSIONS BANNER */}
                <section id="admissions" className="bg-white px-4 py-16 sm:px-6 md:py-20">
                    <div className="mx-auto max-w-7xl rounded-3xl border border-slate-200 bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFFBEB] p-7 sm:p-12">
                        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                            <div className="lg:col-span-8">
                                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-slate-600">
                                    <LiveDot /> Admissions Open &bull; Current Academic Session
                                </p>
                                <h2 className="mt-3 text-balance font-site-display text-3xl font-bold leading-[1.15] text-slate-900 sm:text-4xl">
                                    Apply Online for Admission at {schoolName}
                                </h2>
                                <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-slate-700">
                                    {[
                                        { icon: BookOpen, text: 'Assigned CFAC Courses' },
                                        { icon: Users, text: 'Personal Faculty Guidance' },
                                        { icon: Smartphone, text: 'Instant My CFAC App Access' }
                                    ].map(({ icon: Icon, text }) => (
                                        <li key={text} className="inline-flex items-center gap-2">
                                            <Icon className="site-primary-text h-4 w-4" aria-hidden="true" /> {text}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="lg:col-span-4 lg:text-right">
                                <AdmissionButton
                                    fallbackHref="#admissions"
                                    className="site-primary-bg inline-flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-full px-7 text-base font-bold shadow-md transition-transform hover:-translate-y-0.5 sm:w-auto"
                                >
                                    Admission Open &mdash; Start Application
                                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                                </AdmissionButton>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 7. CONTACT */}
                <section id="contact" className="site-paper border-t site-hairline px-4 py-12 sm:px-6 sm:py-16 md:py-24">
                    <div className="mx-auto max-w-7xl">
                        <SectionHeading
                            eyebrow="Admissions & Verification Desk"
                            title={`Visit or contact ${schoolName}`}
                            intro="Reach the campus directly for admission enquiries, batch timings and academic verification."
                        />
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
                                <div className="site-card rounded-2xl p-5 sm:col-span-2">
                                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        <MapPin className="site-primary-text h-4 w-4" aria-hidden="true" /> Campus Address
                                    </p>
                                    <p className="mt-2 text-base font-semibold leading-relaxed text-slate-900">{fullAddress || 'Registered campus address on file with CFAC'}</p>
                                    {mapsHref && (
                                        <a href={mapsHref} target="_blank" rel="noreferrer" className="site-primary-text mt-3 inline-flex min-h-[44px] items-center gap-1 text-sm font-bold hover:underline">
                                            Open in Google Maps <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                                        </a>
                                    )}
                                </div>

                                <div className="site-card rounded-2xl p-5">
                                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        <Phone className="site-primary-text h-4 w-4" aria-hidden="true" /> Phone
                                    </p>
                                    <p className="mt-2 text-base font-bold text-slate-900">
                                        {school.contact_phone ? <a href={`tel:${school.contact_phone}`} className="hover:underline">{school.contact_phone}</a> : 'Not listed'}
                                    </p>
                                </div>
                                <div className="site-card rounded-2xl p-5">
                                    <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        <Mail className="site-primary-text h-4 w-4" aria-hidden="true" /> Email
                                    </p>
                                    <p className="mt-2 break-all text-base font-bold text-slate-900">
                                        {school.contact_email ? <a href={`mailto:${school.contact_email}`} className="hover:underline">{school.contact_email}</a> : 'Not listed'}
                                    </p>
                                </div>

                                {whatsappHref && (
                                    <a
                                        href={whatsappHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="flex min-h-[56px] items-center justify-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 text-base font-bold text-emerald-800 hover:bg-emerald-100 sm:col-span-2"
                                    >
                                        <MessageCircle className="h-5 w-5" aria-hidden="true" /> Chat instantly on WhatsApp
                                    </a>
                                )}
                            </div>

                            <div className="site-matte rounded-3xl p-6 sm:p-8 lg:col-span-5">
                                <p className="site-primary-text text-xs font-bold uppercase tracking-[0.2em]">Visit or Enquire</p>
                                <h3 className="mt-2 font-site-display text-2xl font-bold text-slate-900">{schoolName}</h3>
                                <dl className="mt-5 space-y-4 text-sm">
                                    <div className="flex items-start gap-3">
                                        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                                        <div>
                                            <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">CFAC Associate Code</dt>
                                            <dd className="font-bold text-slate-900">{school.code}</dd>
                                        </div>
                                    </div>
                                    {school.principal_name && (
                                        <div className="flex items-start gap-3">
                                            <GraduationCap className="site-primary-text mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                                            <div>
                                                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Principal</dt>
                                                <dd className="font-bold text-slate-900">{school.principal_name}</dd>
                                            </div>
                                        </div>
                                    )}
                                    {website.timings && (
                                        <div className="flex items-start gap-3">
                                            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
                                            <div>
                                                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Class Timings</dt>
                                                <dd className="font-bold text-slate-900">{website.timings}</dd>
                                            </div>
                                        </div>
                                    )}
                                </dl>

                                {(social.instagram || social.facebook || social.youtube) && (
                                    <div className="mt-5 flex flex-wrap gap-2 border-t site-hairline pt-5">
                                        {[
                                            { href: social.instagram, label: 'Instagram' },
                                            { href: social.facebook, label: 'Facebook' },
                                            { href: social.youtube, label: 'YouTube' }
                                        ].filter((s) => s.href).map((s) => (
                                            <a key={s.label} href={s.href} target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:border-slate-300">
                                                {s.label}
                                            </a>
                                        ))}
                                    </div>
                                )}

                                <AdmissionButton
                                    fallbackHref="#admissions"
                                    className="site-primary-outline mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold"
                                >
                                    Open Admission Form <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                </AdmissionButton>
                            </div>
                        </div>
                    </div>
                </section>

                <SiteFooter school={school} website={website} basePath={basePath} />
                <MobileBottomDock
                    phone={school.contact_phone}
                    whatsappHref={whatsappHref}
                    showStudentLogin={showStudentLogin}
                    homeHref={homeHref}
                />
            </AdmissionProvider>
        </div>
    );
}
