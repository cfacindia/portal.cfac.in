import React from 'react';
import Link from 'next/link';
import {
    Award, BookOpen, CheckCircle2, Clock, MapPin, Mail, Phone,
    ShieldCheck, Sparkles, Quote, GraduationCap, ArrowUpRight, Wallet
} from 'lucide-react';
import { SiteNavbar, SiteFooter } from './SiteChrome';
import { resolveMediaUrl } from './lib';
import { getCoursePresentation } from './courseHelpers';
import {
    AnimatedCard,
    CoursesShowcase,
    InteractiveGalleryGrid,
    AchievementShowcase,
    MobileStickyBar
} from './SiteMotion';

const TEMPLATE_PRESETS = {
    classic: {
        pageBg: 'bg-slate-50',
        heroBg: 'from-slate-950/92 via-slate-900/84 to-slate-900/72',
        accentSurface: 'bg-slate-900 text-white',
        cardBorder: 'border-slate-200/90',
        sectionTitle: 'text-slate-900',
        badgePill: 'bg-white/15 border-white/25 text-white'
    },
    studio: {
        pageBg: 'bg-[#fcfaf7]',
        heroBg: 'from-stone-950/92 via-stone-900/82 to-amber-950/75',
        accentSurface: 'bg-stone-900 text-white',
        cardBorder: 'border-stone-200/90',
        sectionTitle: 'text-stone-900',
        badgePill: 'bg-amber-400/15 border-amber-300/35 text-amber-100'
    },
    modern: {
        pageBg: 'bg-white',
        heroBg: 'from-slate-950/95 via-indigo-950/85 to-slate-900/78',
        accentSurface: 'bg-indigo-950 text-white',
        cardBorder: 'border-slate-200',
        sectionTitle: 'text-slate-950',
        badgePill: 'bg-cyan-400/15 border-cyan-300/30 text-cyan-100'
    }
};

export default function SiteLanding({ data, basePath }) {
    const { school, website, syllabus_catalog = {}, hall_of_fame = [], fee_highlights = [] } = data;
    const preset = TEMPLATE_PRESETS[website.template_style] || TEMPLATE_PRESETS.classic;
    const primaryColor = website.primary_color || '#1e3a8a';
    const toggles = website.section_toggles || {};
    const social = website.social_links || {};

    const bannerSrc = resolveMediaUrl(website.banner_url);
    const logoSrc = resolveMediaUrl(school.logo_url);
    const principalPhotoSrc = resolveMediaUrl(website.principal_photo_url);
    const fullAddress = school.postal_address || [school.city, school.state].filter(Boolean).join(', ');
    const locationShort = [school.city, school.state].filter(Boolean).join(', ');

    // Independent section toggles (Courses & Fee Policy separated!)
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
    const courseCards = (school.courses || []).map((courseStr) => {
        const pres = getCoursePresentation(courseStr, customCourseDetails, syllabus_catalog);
        return {
            ...pres,
            image_url: resolveMediaUrl(pres.image_url)
        };
    });

    const galleryUrls = [
        ...(toggles.show_gallery !== false && Array.isArray(website.gallery_images)
            ? website.gallery_images.map((u, idx) => ({
                  id: `custom-${idx}`,
                  image_url: resolveMediaUrl(u),
                  title: `${school.name} Campus`,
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

    const showGallery = galleryUrls.length > 0;

    const navItems = [
        { label: 'About', href: `${basePath || '/'}#about` },
        ...(showPrincipal ? [{ label: 'Principal', href: `${basePath || '/'}#principal` }] : []),
        ...(showCourses ? [{ label: 'Courses', href: `${basePath || '/'}#courses` }] : []),
        ...(showAchievements ? [{ label: 'Achievements', href: `${basePath || '/'}#achievements` }] : []),
        ...(showFeePolicy ? [{ label: 'Fee Policy', href: `${basePath || '/'}#fees` }] : []),
        ...(showGallery ? [{ label: 'Gallery', href: `${basePath || '/'}#gallery` }] : []),
        { label: 'Contact', href: `${basePath || '/'}#contact` }
    ];

    const whatsappDigits = (social.whatsapp || school.contact_phone || '').replace(/\D/g, '');
    const whatsappHref = whatsappDigits
        ? `https://wa.me/${whatsappDigits.length === 10 ? `91${whatsappDigits}` : whatsappDigits}?text=${encodeURIComponent(`Hello ${school.name}, I would like to inquire about admissions.`)}`
        : '';

    const applyHref = `https://portal.cfac.in/apply/${encodeURIComponent(school.code)}`;
    const refundsHref = `${basePath}/refunds`;

    const principalQuote = website.principal_quote?.trim() ||
        `Education in art and culture builds confidence, discipline, and creative character that lasts a lifetime. At ${school.name}, we mentor every learner to grow with structured guidance and joy.`;
    const principalBio = website.principal_bio?.trim() ||
        `Leading academic excellence at ${school.name}, guiding students through certified foundation, intermediate, and diploma milestones under the Contemporary Foundation for Art and Craft (CFAC) framework.`;

    return (
        <div className={`min-h-screen flex flex-col ${preset.pageBg} text-slate-900 select-text`}>
            <SiteNavbar school={school} website={website} basePath={basePath} navItems={navItems} />

            {/* 1. ATMOSPHERIC EDITORIAL HERO */}
            <section
                className="relative overflow-hidden text-white"
                style={{ backgroundColor: primaryColor }}
            >
                {bannerSrc && (
                    <img
                        src={bannerSrc}
                        alt={`${school.name} Campus`}
                        className="absolute inset-0 w-full h-full object-cover scale-[1.02]"
                    />
                )}
                <div className={`absolute inset-0 bg-gradient-to-br ${preset.heroBg}`} />

                {/* Subtle Animated Ambient Shapes */}
                <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/10 blur-3xl site-orb-1" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-cyan-400/15 blur-3xl site-orb-2" />

                <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 md:pt-24 md:pb-28">
                    <div className="max-w-3xl site-hero-enter">
                        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-extrabold uppercase tracking-wider mb-6 backdrop-blur-md ${preset.badgePill}`}>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>{school.institution_type || 'Associated Institution'}</span>
                            <span>•</span>
                            <span>{locationShort || 'CFAC Network'}</span>
                        </div>

                        <h1 className="font-site-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] mb-5">
                            {school.name}
                        </h1>

                        <p className="text-base sm:text-xl text-slate-200/95 leading-relaxed max-w-2xl mb-9">
                            {website.tagline || `Dedicated center for structured learning, artistic mastery, and certified skill development under CFAC affiliation (${school.code}).`}
                        </p>

                        <div className="flex flex-wrap items-center gap-3.5">
                            {showApply && (
                                <a
                                    href={applyHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-7 py-4 rounded-2xl bg-white text-slate-950 font-extrabold text-sm shadow-xl hover:bg-slate-100 transition-all hover:-translate-y-0.5 inline-flex items-center gap-2"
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
                                    className="px-6 py-4 rounded-2xl bg-white/12 backdrop-blur-md border border-white/25 text-white font-bold text-sm hover:bg-white/20 transition-all"
                                >
                                    Student & Fee Portal
                                </a>
                            )}
                            {whatsappHref && (
                                <a
                                    href={whatsappHref}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-6 py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg transition-all"
                                >
                                    WhatsApp Inquiry
                                </a>
                            )}
                        </div>
                    </div>

                    {/* FLOATING HIGHLIGHTS STRIP */}
                    <div className="mt-12 md:mt-16 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 site-hero-enter-delay">
                        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-300">CFAC Recognition</p>
                            <p className="font-site-display text-xl sm:text-2xl font-bold text-white mt-1">{school.code}</p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-300">Curriculum</p>
                            <p className="font-site-display text-xl sm:text-2xl font-bold text-white mt-1">
                                {courseCards.length > 0 ? `${courseCards.length} Programs` : 'Certified Courses'}
                            </p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-300">
                                {school.active_students > 0 ? 'Active Learners' : (school.teacher_count > 0 ? 'Faculty Mentors' : 'Campus Region')}
                            </p>
                            <p className="font-site-display text-xl sm:text-2xl font-bold text-white mt-1 truncate">
                                {school.active_students > 0
                                    ? `${school.active_students}+ Students`
                                    : (school.teacher_count > 0 ? `${school.teacher_count} Mentors` : (locationShort || 'India'))}
                            </p>
                        </div>
                        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 sm:p-5">
                            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-300">Class Schedule</p>
                            <p className="font-bold text-sm sm:text-base text-white mt-1.5 line-clamp-2">
                                {website.timings || 'Open Admissions'}
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* 2. EDITORIAL ABOUT SECTION */}
            <section id="about" className="py-16 md:py-20 px-4 sm:px-6">
                <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <AnimatedCard className={`lg:col-span-5 bg-white rounded-[2rem] border ${preset.cardBorder} p-8 shadow-sm relative overflow-hidden`}>
                        <div className="absolute -right-10 -top-10 w-36 h-36 rounded-full opacity-10" style={{ backgroundColor: primaryColor }} />
                        <div className="flex items-center gap-4 mb-6">
                            <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 p-2 flex items-center justify-center shrink-0 overflow-hidden">
                                {logoSrc ? (
                                    <img src={logoSrc} alt={school.name} className="w-full h-full object-contain" />
                                ) : (
                                    <GraduationCap className="w-8 h-8" style={{ color: primaryColor }} />
                                )}
                            </div>
                            <div>
                                <p className="text-[11px] font-black uppercase tracking-widest" style={{ color: primaryColor }}>
                                    Verified Campus
                                </p>
                                <h3 className="font-site-display text-xl font-bold text-slate-900">{school.name}</h3>
                            </div>
                        </div>

                        <div className="space-y-3.5 text-sm text-slate-700">
                            <div className="flex items-start gap-3">
                                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-bold text-slate-900">Officially Affiliated with CFAC</p>
                                    <p className="text-xs text-slate-500">Contemporary Foundation for Art and Craft • ID {school.code}</p>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                                <div>
                                    <p className="font-bold text-slate-900">Campus Location</p>
                                    <p className="text-xs text-slate-500">{fullAddress || locationShort || 'Registered Institutional Campus'}</p>
                                </div>
                            </div>
                            {website.timings && (
                                <div className="flex items-start gap-3">
                                    <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="font-bold text-slate-900">Academic Timings</p>
                                        <p className="text-xs text-slate-500">{website.timings}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </AnimatedCard>

                    <div className="lg:col-span-7 lg:pl-6 space-y-5">
                        <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: primaryColor }}>
                            About The Institution
                        </p>
                        <h2 className={`font-site-display text-3xl sm:text-4xl font-bold leading-tight ${preset.sectionTitle}`}>
                            Cultivating Talent, Discipline & Creative Excellence
                        </h2>
                        <p className="text-slate-600 leading-relaxed whitespace-pre-line text-base sm:text-lg">
                            {website.about_text || `${school.name} is an officially recognized associated institution under the Contemporary Foundation for Art and Craft (CFAC), dedicated to structured curriculum training, skill development, and holistic student growth.`}
                        </p>
                        <div className="pt-2 flex flex-wrap gap-3">
                            {['Certified Curriculum', 'Annual Assessments', 'Digital Fee Ledger & Receipts'].map(tag => (
                                <span key={tag} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700 shadow-sm">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </section>

            {/* 3. PRINCIPAL'S MESSAGE & PROFILE SECTION */}
            {showPrincipal && (
                <section id="principal" className="py-16 md:py-20 px-4 sm:px-6 bg-white border-y border-slate-200/80">
                    <div className="max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                            <div className="lg:col-span-4 flex flex-col items-center lg:items-start">
                                <div className="relative w-64 sm:w-72 aspect-[4/5] rounded-[2rem] overflow-hidden shadow-xl border-4 border-white bg-slate-100">
                                    {principalPhotoSrc ? (
                                        <img
                                            src={principalPhotoSrc}
                                            alt={school.principal_name || 'Principal'}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div
                                            className="w-full h-full flex flex-col items-center justify-center text-white p-6 text-center"
                                            style={{ background: `linear-gradient(135deg, ${primaryColor}, #0f172a)` }}
                                        >
                                            <span className="font-site-display text-6xl font-bold mb-2">
                                                {(school.principal_name || school.name || 'P').charAt(0).toUpperCase()}
                                            </span>
                                            <span className="text-xs font-bold uppercase tracking-widest text-white/80">
                                                Principal & Head
                                            </span>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-5 text-center lg:text-left">
                                    <h3 className="font-site-display text-2xl font-bold text-slate-900">
                                        {school.principal_name || 'Head of Institution'}
                                    </h3>
                                    <p className="text-xs font-black uppercase tracking-widest mt-1" style={{ color: primaryColor }}>
                                        Principal • {school.name}
                                    </p>
                                </div>
                            </div>

                            <div className="lg:col-span-8 space-y-6">
                                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-black uppercase tracking-widest">
                                    <Quote className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                                    <span>From The Principal&apos;s Desk</span>
                                </div>

                                <blockquote className="relative bg-slate-50 rounded-3xl border border-slate-200 p-7 sm:p-9">
                                    <span
                                        className="font-site-display text-6xl leading-none opacity-20 block -mb-5 select-none"
                                        style={{ color: primaryColor }}
                                    >
                                        &ldquo;
                                    </span>
                                    <p className="font-site-display italic text-xl sm:text-2xl lg:text-3xl text-slate-900 leading-relaxed">
                                        {principalQuote}
                                    </p>
                                </blockquote>

                                <div className="space-y-2">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">
                                        About the Principal
                                    </h4>
                                    <p className="text-slate-600 leading-relaxed whitespace-pre-line text-base">
                                        {principalBio}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            )}

            {/* 4. PROGRAMS & COURSES SECTION (INDEPENDENT TOGGLE, IMAGE + DESCRIPTION PER COURSE) */}
            {showCourses && (
                <section id="courses" className="py-16 md:py-20 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.2em] mb-2" style={{ color: primaryColor }}>
                                    Academic Programs
                                </p>
                                <h2 className={`font-site-display text-3xl sm:text-4xl font-bold ${preset.sectionTitle}`}>
                                    Courses & Training Disciplines
                                </h2>
                            </div>
                            <p className="text-sm text-slate-600 max-w-md">
                                Explore structured programs crafted to nurture technical skill, creativity, and recognized certification.
                            </p>
                        </div>

                        {courseCards.length > 0 ? (
                            <CoursesShowcase
                                courses={courseCards}
                                streams={school.streams || []}
                                applyHref={applyHref}
                                primaryColor={primaryColor}
                                showApply={showApply}
                            />
                        ) : (
                            <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center">
                                <BookOpen className="w-10 h-10 mx-auto text-slate-400 mb-3" />
                                <p className="text-slate-600 text-sm max-w-lg mx-auto">
                                    Structured Foundation, Junior, Senior, and Diploma programs under CFAC guidelines. Contact our admissions office for current batch schedules.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* 5. ACHIEVEMENTS & MILESTONES SECTION (OPTIONAL / TOGGLEABLE) */}
            {showAchievements && (
                <section id="achievements" className={`py-16 md:py-20 px-4 sm:px-6 ${preset.accentSurface} relative overflow-hidden`}>
                    <div className="pointer-events-none absolute top-0 right-0 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
                    <div className="max-w-7xl mx-auto relative z-10">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                            <div>
                                <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300 mb-2">
                                    Honors & Recognition
                                </p>
                                <h2 className="font-site-display text-3xl sm:text-4xl font-bold text-white">
                                    Institutional Achievements
                                </h2>
                            </div>
                            <p className="text-sm text-slate-300 max-w-md">
                                Celebrating milestones, exhibitions, awards, and student accomplishments across the academic journey.
                            </p>
                        </div>

                        <AchievementShowcase items={normalizedAchievements} primaryColor={primaryColor} />
                    </div>
                </section>
            )}

            {/* 6. INDEPENDENT FEE POLICY & STRUCTURE SECTION (SEPARATE FROM COURSES) */}
            {showFeePolicy && (
                <section id="fees" className="py-16 md:py-20 px-4 sm:px-6 bg-white border-y border-slate-200/80">
                    <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-5 space-y-5">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-black uppercase tracking-wider">
                                <Wallet className="w-3.5 h-3.5" />
                                <span>Transparent Fee Policy</span>
                            </div>
                            <h2 className={`font-site-display text-3xl sm:text-4xl font-bold ${preset.sectionTitle}`}>
                                Fee Structure & Digital Payments
                            </h2>
                            <p className="text-slate-600 leading-relaxed whitespace-pre-line text-base">
                                {website.fee_summary ||
                                    `Admission, tuition, and examination fees are billed transparently per enrolled course and academic session directly by ${school.name}. Parents and students receive instant digital receipts upon every online transaction.`}
                            </p>

                            <div className="flex flex-wrap gap-3 pt-1">
                                {showFeePortal && (
                                    <a
                                        href="https://portal.cfac.in/portal/login"
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-5 py-3 rounded-xl text-white text-xs font-black"
                                        style={{ backgroundColor: primaryColor }}
                                    >
                                        Pay Fees Online
                                    </a>
                                )}
                                <Link
                                    href={refundsHref}
                                    className="px-5 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
                                >
                                    View Cancellation & Refund Policy
                                </Link>
                            </div>
                        </div>

                        <div className="lg:col-span-7">
                            {fee_highlights.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {fee_highlights.map((f, idx) => (
                                        <div key={idx} className="bg-slate-50 rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
                                            <div>
                                                <p className="font-bold text-slate-900 text-base">{f.course_name || 'Standard Program'}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">{f.fee_category}</p>
                                            </div>
                                            <p className="font-site-display text-xl font-bold text-slate-900 shrink-0">
                                                &#8377;{Number(f.min_amount).toLocaleString('en-IN')}
                                                {Number(f.max_amount) > Number(f.min_amount)
                                                    ? ` - ₹${Number(f.max_amount).toLocaleString('en-IN')}`
                                                    : ''}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="bg-slate-50 rounded-3xl border border-slate-200 p-7 sm:p-8 space-y-4">
                                    <h3 className="font-site-display text-xl font-bold text-slate-900">
                                        Secure Institutional Fee Collection
                                    </h3>
                                    <p className="text-sm text-slate-600 leading-relaxed">
                                        All academic payments for {school.name} are tracked directly on your student ledger with real-time digital confirmation.
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                                        {[
                                            { title: 'UPI & Cards', desc: 'RBI-compliant digital checkout' },
                                            { title: 'Instant Receipts', desc: 'Downloadable ledger history' },
                                            { title: 'Direct Billing', desc: `Official ${school.code} invoices` }
                                        ].map(card => (
                                            <div key={card.title} className="bg-white rounded-2xl border border-slate-200 p-4">
                                                <p className="font-bold text-xs text-slate-900">{card.title}</p>
                                                <p className="text-[11px] text-slate-500 mt-1">{card.desc}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}

            {/* 7. INTERACTIVE GALLERY & ARTWORK LIGHTBOX */}
            {showGallery && (
                <section id="gallery" className="py-16 md:py-20 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto">
                        <div className="mb-8">
                            <p className="text-xs font-black uppercase tracking-[0.2em] mb-2" style={{ color: primaryColor }}>
                                Campus & Student Showcase
                            </p>
                            <h2 className={`font-site-display text-3xl sm:text-4xl font-bold ${preset.sectionTitle}`}>
                                Gallery & Creative Highlights
                            </h2>
                        </div>
                        <InteractiveGalleryGrid items={galleryUrls.slice(0, 12)} />
                    </div>
                </section>
            )}

            {/* 8. VERIFIED CONTACT & CAMPUS VISIT */}
            <section id="contact" className="py-16 md:py-20 px-4 sm:px-6 mt-auto">
                <div className={`max-w-7xl mx-auto bg-white rounded-[2rem] border ${preset.cardBorder} p-7 sm:p-12 shadow-sm`}>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
                        <div className="space-y-5">
                            <p className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: primaryColor }}>
                                Admissions & Verification Desk
                            </p>
                            <h2 className={`font-site-display text-3xl sm:text-4xl font-bold ${preset.sectionTitle}`}>
                                Visit or Contact {school.name}
                            </h2>
                            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                                Reach out directly for admission inquiries, batch timings, academic verification, or fee desk support.
                            </p>

                            <div className="flex flex-wrap gap-3 pt-2">
                                {showApply && (
                                    <a
                                        href={applyHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-6 py-3.5 rounded-xl text-white font-extrabold text-sm shadow-md"
                                        style={{ backgroundColor: primaryColor }}
                                    >
                                        Start Online Admission
                                    </a>
                                )}
                                {social.map_url && (
                                    <a
                                        href={social.map_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="px-5 py-3.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm hover:bg-slate-200 transition-colors"
                                    >
                                        Open Google Maps
                                    </a>
                                )}
                            </div>
                        </div>

                        <div className="bg-slate-50 rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-5 text-sm">
                            <div className="flex items-start gap-3.5">
                                <Award className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                                <div>
                                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Official Institution Name</p>
                                    <p className="font-bold text-slate-900 text-base">{school.name} ({school.code})</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3.5">
                                <MapPin className="w-5 h-5 shrink-0 mt-0.5" style={{ color: primaryColor }} />
                                <div>
                                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Campus Postal Address</p>
                                    <p className="font-semibold text-slate-800">{fullAddress || 'Registered Campus Address'}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
                                <div className="flex items-start gap-3">
                                    <Phone className="w-4 h-4 shrink-0 mt-1" style={{ color: primaryColor }} />
                                    <div>
                                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Phone</p>
                                        <p className="font-bold text-slate-900">
                                            {school.contact_phone ? (
                                                <a href={`tel:${school.contact_phone}`} className="hover:underline">{school.contact_phone}</a>
                                            ) : 'Not listed'}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-start gap-3">
                                    <Mail className="w-4 h-4 shrink-0 mt-1" style={{ color: primaryColor }} />
                                    <div className="min-w-0">
                                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Official Email</p>
                                        <p className="font-bold text-slate-900 break-all">
                                            {school.contact_email ? (
                                                <a href={`mailto:${school.contact_email}`} className="hover:underline">{school.contact_email}</a>
                                            ) : 'Not listed'}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {(social.instagram || social.facebook || social.youtube) && (
                                <div className="pt-4 border-t border-slate-200 flex flex-wrap gap-4 text-xs font-extrabold">
                                    {social.instagram && <a href={social.instagram} target="_blank" rel="noreferrer" className="text-pink-600 hover:underline">Instagram</a>}
                                    {social.facebook && <a href={social.facebook} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">Facebook</a>}
                                    {social.youtube && <a href={social.youtube} target="_blank" rel="noreferrer" className="text-red-600 hover:underline">YouTube</a>}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            <SiteFooter school={school} basePath={basePath} />
            <MobileStickyBar
                phone={school.contact_phone}
                whatsappHref={whatsappHref}
                applyHref={showApply ? applyHref : ''}
                primaryColor={primaryColor}
            />
        </div>
    );
}
