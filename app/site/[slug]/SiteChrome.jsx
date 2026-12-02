import React from 'react';
import Link from 'next/link';
import { Phone, Mail, ArrowUpRight, MapPin } from 'lucide-react';
import { resolveMediaUrl } from './courseHelpers';
import { MobileNavController } from './SiteMotion';

export function SiteNotFound({ slug }) {
    return (
        <div className="min-h-screen bg-[#FAF8F4] text-stone-900 flex items-center justify-center p-6 select-text">
            <div className="max-w-md w-full bg-white rounded-2xl border border-stone-200 p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-5 rounded-xl bg-white border border-stone-200 flex items-center justify-center p-2">
                    <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                </div>
                <p className="text-xs font-medium text-stone-500 mb-2">CFAC Institutional Network</p>
                <h1 className="font-site-display text-2xl font-semibold text-stone-900 mb-3">
                    Institution Website Not Found
                </h1>
                <p className="text-sm text-stone-600 leading-relaxed mb-6">
                    No active school website is currently published for{' '}
                    <span className="font-site-mono font-medium text-stone-900">{slug}.cfac.in</span>. Please verify the address or contact the institution directly.
                </p>
                <a
                    href="https://cfac.in"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors"
                >
                    Visit CFAC Official Portal <ArrowUpRight className="w-4 h-4" />
                </a>
            </div>
        </div>
    );
}

export function SiteNavbar({
    school,
    website,
    basePath,
    navItems,
    forceMobile = false,
    isPreview = false,
    onNavigateSection
}) {
    const logoSrc = resolveMediaUrl(school.logo_url);
    const homeHref = basePath || '/';
    const toggles = website.section_toggles || {};
    const showApply = toggles.show_apply !== false;
    const primaryColor = website.primary_color || '#1e3a8a';
    const applyHref = `https://portal.cfac.in/apply/${encodeURIComponent(school.code)}`;

    const defaultNav = (navItems || [
        { label: 'About', href: `${homeHref}#about`, sectionId: 'about' },
        ...(toggles.show_principal !== false ? [{ label: 'Principal', href: `${homeHref}#principal`, sectionId: 'principal' }] : []),
        ...(toggles.show_courses !== false ? [{ label: 'Programs', href: `${homeHref}#courses`, sectionId: 'courses' }] : []),
        ...(toggles.show_gallery !== false ? [{ label: 'Gallery', href: `${homeHref}#gallery`, sectionId: 'gallery' }] : []),
        { label: 'Contact', href: `${homeHref}#contact`, sectionId: 'contact' }
    ]).slice(0, 5);

    const handleNavClick = (e, item) => {
        if (onNavigateSection) {
            e.preventDefault();
            onNavigateSection(item.sectionId || item.href);
        }
    };

    const BrandWrapper = isPreview ? 'button' : Link;
    const brandProps = isPreview
        ? { type: 'button', onClick: () => onNavigateSection?.('top') }
        : { href: homeHref };

    return (
        <header className={`${isPreview ? 'sticky' : 'sticky'} top-0 z-40 bg-[#FAF8F4]/95 backdrop-blur-md border-b border-stone-200/90`}>
            <div className={`max-w-7xl mx-auto px-4 sm:px-6 ${forceMobile ? 'h-[60px]' : 'h-[60px] lg:h-[76px]'} flex items-center justify-between gap-6 lg:gap-8 relative`}>
                {/* Zone 1: Co-Branded School + CFAC Emblem Lockup (clean single line, no clutter) */}
                <BrandWrapper
                    {...brandProps}
                    className="flex items-center gap-3 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 rounded-lg"
                >
                    <div className="flex items-center gap-2 shrink-0">
                        <div className={`${forceMobile ? 'w-9 h-9' : 'w-9 h-9 lg:w-10 lg:h-10'} rounded-lg bg-white border border-stone-200 flex items-center justify-center overflow-hidden p-1`}>
                            {logoSrc ? (
                                <img
                                    src={logoSrc}
                                    alt={`${school.name} emblem`}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-contain"
                                />
                            ) : (
                                <span
                                    className="w-full h-full rounded flex items-center justify-center text-white font-site-display font-bold text-sm"
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    {(school.name || 'S').charAt(0).toUpperCase()}
                                </span>
                            )}
                        </div>
                        <span className="h-5 w-px bg-stone-300" aria-hidden="true" />
                        <div
                            title="Associated with Contemporary Foundation for Art and Craft (CFAC)"
                            className={`${forceMobile ? 'w-8 h-8' : 'w-8 h-8 lg:w-9 lg:h-9'} rounded-lg bg-white border border-stone-200 flex items-center justify-center overflow-hidden p-0.5`}
                        >
                            <img
                                src="/logo.png"
                                alt="CFAC Official Emblem"
                                className="w-full h-full object-contain"
                            />
                        </div>
                    </div>
                    <span className={`font-site-display font-semibold text-stone-900 ${forceMobile ? 'text-sm max-w-[140px]' : isPreview ? 'text-sm lg:text-base max-w-[160px] xl:max-w-[210px]' : 'text-base lg:text-lg max-w-[180px] sm:max-w-[260px]'} tracking-tight truncate whitespace-nowrap`}>
                        {school.name}
                    </span>
                </BrandWrapper>

                {/* Zone 2: Clean Single-Line Editorial Navigation Links (4-5 items) */}
                {!forceMobile && (
                    <nav aria-label="Primary Navigation" className={`hidden lg:flex items-center ${isPreview ? 'gap-4 xl:gap-6 text-xs xl:text-sm' : 'gap-7 text-sm'} font-medium text-stone-600`}>
                        {defaultNav.map(item => (
                            <a
                                key={item.href}
                                href={item.href}
                                onClick={(e) => handleNavClick(e, item)}
                                className="relative py-1 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[1.5px] after:w-0 hover:after:w-full after:bg-stone-900 after:transition-all after:duration-200"
                            >
                                {item.label}
                            </a>
                        ))}
                    </nav>
                )}

                {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
                <div className="flex items-center gap-2.5 shrink-0">
                    {showApply && !forceMobile && (
                        <a
                            href={applyHref}
                            target="_blank"
                            rel="noreferrer"
                            className={`hidden lg:inline-flex items-center gap-1.5 ${isPreview ? 'px-3.5 py-2' : 'px-5 py-2.5'} rounded-lg text-white text-xs font-semibold tracking-wide transition-all duration-150 hover:opacity-92 active:scale-[0.98] whitespace-nowrap shrink-0`}
                            style={{ backgroundColor: primaryColor }}
                        >
                            <span>Apply Online</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                    )}
                    <MobileNavController
                        schoolName={school.name}
                        schoolCode={school.code}
                        navLinks={defaultNav}
                        applyHref={showApply ? applyHref : ''}
                        primaryColor={primaryColor}
                        phone={school.contact_phone}
                        forceMobile={forceMobile}
                        isPreview={isPreview}
                        onNavigateSection={onNavigateSection}
                    />
                </div>
            </div>
        </header>
    );
}

export function SiteFooter({
    school,
    website = {},
    basePath = '',
    forceMobile = false,
    isPreview = false,
    onNavigateSection
}) {
    const homeHref = basePath || '/';
    const termsHref = `${basePath}/terms`;
    const privacyHref = `${basePath}/privacy`;
    const refundsHref = `${basePath}/refunds`;
    const applyHref = `https://portal.cfac.in/apply/${encodeURIComponent(school.code)}`;
    const logoSrc = resolveMediaUrl(school.logo_url);
    const primaryColor = website.primary_color || '#1e3a8a';
    const year = new Date().getFullYear();

    const handleSectionJump = (e, sectionId) => {
        if (onNavigateSection) {
            e.preventDefault();
            onNavigateSection(sectionId);
        }
    };

    return (
        <footer className={`bg-[#0E1014] text-stone-300 border-t border-stone-800/90 select-text ${forceMobile ? 'pb-16' : 'pb-20 sm:pb-0'}`}>
            <div className={`max-w-7xl mx-auto px-4 sm:px-6 ${forceMobile ? 'pt-10 pb-8' : 'pt-16 pb-10'}`}>
                {/* TOP CO-BRANDING BAND: SCHOOL × CFAC OFFICIAL AFFILIATION */}
                <div className={`grid grid-cols-1 ${forceMobile ? 'gap-6 pb-8' : 'lg:grid-cols-12 gap-8 pb-12'} border-b border-white/10 items-center`}>
                    <div className={`${forceMobile ? '' : 'lg:col-span-6'} space-y-4`}>
                        <div className="flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
                                {logoSrc ? (
                                    <img
                                        src={logoSrc}
                                        alt={school.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-contain"
                                    />
                                ) : (
                                    <span
                                        className="w-full h-full rounded-lg flex items-center justify-center text-white font-site-display font-bold text-lg"
                                        style={{ backgroundColor: primaryColor }}
                                    >
                                        {(school.name || 'S').charAt(0).toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <div className="min-w-0">
                                <h3 className="font-site-display text-white font-semibold text-xl sm:text-2xl leading-tight tracking-wide truncate">
                                    {school.name}
                                </h3>
                                <p className="text-xs text-stone-400 font-site-mono mt-0.5">
                                    {school.institution_type || 'Associated Institution'} · Code {school.code}
                                </p>
                            </div>
                        </div>
                        <p className="text-sm text-stone-400 leading-relaxed max-w-md flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-stone-500 shrink-0 mt-0.5" />
                            <span>{school.postal_address || [school.city, school.state].filter(Boolean).join(', ') || 'Registered Institutional Campus'}</span>
                        </p>
                    </div>

                    {/* CFAC OFFICIAL BRANDING PLAQUE (Dignified Free-Platform Institutional Co-Branding) */}
                    <div className={`${forceMobile ? '' : 'lg:col-span-6 lg:justify-end'} flex`}>
                        <a
                            href="https://cfac.in"
                            target="_blank"
                            rel="noreferrer"
                            className="group w-full max-w-lg rounded-2xl border border-white/12 bg-white/[0.04] hover:bg-white/[0.07] transition-colors p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                        >
                            <div className="bg-white rounded-xl px-3.5 py-2.5 flex items-center justify-center shrink-0 self-start sm:self-center">
                                <img
                                    src="/logo 2.png"
                                    alt="Contemporary Foundation for Art and Craft (CFAC)"
                                    className="h-9 sm:h-10 w-auto object-contain"
                                />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-white tracking-wide">
                                    Officially Associated with CFAC
                                </p>
                                <p className="text-xs text-stone-400 leading-relaxed mt-1">
                                    Curriculum, annual examinations, and verified digital certification powered by Contemporary Foundation for Art and Craft.
                                </p>
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 mt-2 group-hover:underline">
                                    Verify at cfac.in <ArrowUpRight className="w-3.5 h-3.5" />
                                </span>
                            </div>
                        </a>
                    </div>
                </div>

                {/* MIDDLE DIRECTORY COLUMNS */}
                <div className={`grid grid-cols-1 ${forceMobile ? 'gap-7 py-8' : 'sm:grid-cols-3 gap-10 py-10'} border-b border-white/10`}>
                    <div>
                        <h4 className="text-stone-100 font-semibold text-sm tracking-wide mb-4">
                            Explore Campus
                        </h4>
                        <ul className="space-y-2.5 text-sm text-stone-400">
                            <li>
                                <a href={`${homeHref}#about`} onClick={(e) => handleSectionJump(e, 'about')} className="hover:text-white transition-colors">
                                    About Institution
                                </a>
                            </li>
                            <li>
                                <a href={`${homeHref}#principal`} onClick={(e) => handleSectionJump(e, 'principal')} className="hover:text-white transition-colors">
                                    Principal&apos;s Desk
                                </a>
                            </li>
                            <li>
                                <a href={`${homeHref}#courses`} onClick={(e) => handleSectionJump(e, 'courses')} className="hover:text-white transition-colors">
                                    Academic Programs
                                </a>
                            </li>
                            <li>
                                <a href={`${homeHref}#fees`} onClick={(e) => handleSectionJump(e, 'fees')} className="hover:text-white transition-colors">
                                    Fee Policy & Structure
                                </a>
                            </li>
                            <li>
                                <a href={`${homeHref}#gallery`} onClick={(e) => handleSectionJump(e, 'gallery')} className="hover:text-white transition-colors">
                                    Exhibition Gallery
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-stone-100 font-semibold text-sm tracking-wide mb-4">
                            Admissions & Desk
                        </h4>
                        <ul className="space-y-2.5 text-sm text-stone-400">
                            {school.principal_name && (
                                <li>
                                    <span className="text-stone-500">Principal: </span>
                                    <span className="text-stone-200">{school.principal_name}</span>
                                </li>
                            )}
                            {school.contact_phone && (
                                <li>
                                    <a
                                        href={isPreview ? undefined : `tel:${school.contact_phone}`}
                                        onClick={isPreview ? (e) => e.preventDefault() : undefined}
                                        className="inline-flex items-center gap-2 text-stone-200 hover:text-white transition-colors"
                                    >
                                        <Phone className="w-3.5 h-3.5 text-stone-500" />
                                        <span className="tabular-nums">{school.contact_phone}</span>
                                    </a>
                                </li>
                            )}
                            {school.contact_email && (
                                <li>
                                    <a
                                        href={isPreview ? undefined : `mailto:${school.contact_email}`}
                                        onClick={isPreview ? (e) => e.preventDefault() : undefined}
                                        className="inline-flex items-center gap-2 text-stone-200 hover:text-white transition-colors break-all"
                                    >
                                        <Mail className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                                        <span>{school.contact_email}</span>
                                    </a>
                                </li>
                            )}
                            <li className="pt-1">
                                <a href={applyHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-stone-200 hover:text-white font-medium">
                                    Online Admission Form <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                            </li>
                            <li>
                                <a href="https://portal.cfac.in/portal/login" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-stone-200 hover:text-white font-medium">
                                    Student & Fee Portal <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-stone-100 font-semibold text-sm tracking-wide mb-4">
                            Policies & Governance
                        </h4>
                        <ul className="space-y-2.5 text-sm text-stone-400">
                            <li>
                                <Link href={isPreview ? '#' : termsHref} onClick={isPreview ? (e) => e.preventDefault() : undefined} className="hover:text-white transition-colors">
                                    Terms & Conditions
                                </Link>
                            </li>
                            <li>
                                <Link href={isPreview ? '#' : privacyHref} onClick={isPreview ? (e) => e.preventDefault() : undefined} className="hover:text-white transition-colors">
                                    Privacy Policy
                                </Link>
                            </li>
                            <li>
                                <Link href={isPreview ? '#' : refundsHref} onClick={isPreview ? (e) => e.preventDefault() : undefined} className="hover:text-white transition-colors">
                                    Cancellation & Refund Policy
                                </Link>
                            </li>
                            <li>
                                <a href={`${homeHref}#contact`} onClick={(e) => handleSectionJump(e, 'contact')} className="hover:text-white transition-colors">
                                    Contact & Grievance Desk
                                </a>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* QUIET BOTTOM COPYRIGHT & MY CFAC PLATFORM ATTRIBUTION */}
                <div className={`pt-6 flex ${forceMobile ? 'flex-col items-start gap-3' : 'flex-col sm:flex-row items-center justify-between gap-4'} text-xs text-stone-500`}>
                    <p>&copy; {year} {school.name}. All rights reserved.</p>
                    <div className="flex items-center gap-2.5 text-stone-400">
                        <span className="w-5 h-5 rounded bg-white p-0.5 flex items-center justify-center shrink-0">
                            <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                        </span>
                        <span>
                            Digital Campus provided free by{' '}
                            <a href="https://cfac.in" target="_blank" rel="noreferrer" className="text-stone-200 hover:text-white font-medium underline underline-offset-4">
                                My CFAC
                            </a>
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    );
}

export function PolicyPageShell({ school, website, basePath, title, children }) {
    const homeHref = basePath || '/';
    return (
        <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-stone-900 select-text">
            <SiteNavbar school={school} website={website} basePath={basePath} />
            <main className="flex-1 py-12 px-4 sm:px-6">
                <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-stone-200 p-6 sm:p-10">
                    <Link
                        href={homeHref}
                        className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 mb-6"
                    >
                        <span>&larr;</span> Back to {school.name}
                    </Link>
                    <h1 className="font-site-display text-3xl sm:text-4xl font-semibold text-stone-900 mb-2">{title}</h1>
                    <p className="text-xs font-site-mono text-stone-500 mb-8 pb-6 border-b border-stone-200">
                        {school.name} · CFAC Affiliation ID: {school.code}
                    </p>
                    <div className="space-y-5 text-sm leading-relaxed text-stone-700">{children}</div>
                </div>
            </main>
            <SiteFooter school={school} website={website} basePath={basePath} />
        </div>
    );
}
