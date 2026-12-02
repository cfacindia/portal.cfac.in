import React from 'react';
import Link from 'next/link';
import { Phone, Mail, Clock, ShieldCheck } from 'lucide-react';
import { resolveMediaUrl } from './lib';
import { MobileNavController } from './SiteMotion';

export function SiteNotFound({ slug }) {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6 select-text">
            <div className="max-w-md w-full bg-white rounded-3xl shadow-sm border border-slate-200 p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center p-2">
                    <img src="/logo.png" alt="CFAC" className="w-full h-full object-contain" />
                </div>
                <p className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-2">CFAC Institutional Network</p>
                <h1 className="font-site-display text-2xl font-bold text-slate-900 mb-3">Institution Website Not Found</h1>
                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    No active school landing page is currently published for <span className="font-mono font-bold text-slate-800">{slug}.cfac.in</span>. Please verify the web address or contact the institution directly.
                </p>
                <a
                    href="https://cfac.in"
                    className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors"
                >
                    Visit CFAC Official Website
                </a>
            </div>
        </div>
    );
}

export function SiteNavbar({ school, website, basePath, navItems }) {
    const logoSrc = resolveMediaUrl(school.logo_url);
    const homeHref = basePath || '/';
    const toggles = website.section_toggles || {};
    const showApply = toggles.show_apply !== false;
    const primaryColor = website.primary_color || '#1e3a8a';
    const applyHref = `https://portal.cfac.in/apply/${encodeURIComponent(school.code)}`;

    const defaultNav = navItems || [
        { label: 'About', href: `${homeHref}#about` },
        ...(toggles.show_principal !== false ? [{ label: 'Principal', href: `${homeHref}#principal` }] : []),
        ...(toggles.show_courses !== false ? [{ label: 'Courses', href: `${homeHref}#courses` }] : []),
        ...(toggles.show_fee_policy !== false ? [{ label: 'Fee Policy', href: `${homeHref}#fees` }] : []),
        { label: 'Contact', href: `${homeHref}#contact` }
    ];

    return (
        <>
            {/* INSTITUTIONAL TOP INFO STRIP */}
            <div className="hidden md:block bg-slate-950 text-slate-300 text-xs border-b border-slate-800/80">
                <div className="max-w-7xl mx-auto px-6 py-2 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-5">
                        {school.contact_phone && (
                            <a href={`tel:${school.contact_phone}`} className="inline-flex items-center gap-1.5 hover:text-white transition-colors">
                                <Phone className="w-3.5 h-3.5 text-cyan-400" />
                                <span>{school.contact_phone}</span>
                            </a>
                        )}
                        {school.contact_email && (
                            <a href={`mailto:${school.contact_email}`} className="inline-flex items-center gap-1.5 hover:text-white transition-colors">
                                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                                <span>{school.contact_email}</span>
                            </a>
                        )}
                        {website.timings && (
                            <span className="inline-flex items-center gap-1.5 text-slate-400">
                                <Clock className="w-3.5 h-3.5 text-amber-400" />
                                <span>{website.timings}</span>
                            </span>
                        )}
                    </div>
                    <div className="inline-flex items-center gap-1.5 font-semibold text-slate-200">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>CFAC Associated Institution • {school.code}</span>
                    </div>
                </div>
            </div>

            {/* MAIN STICKY NAVBAR */}
            <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_2px_18px_-6px_rgba(15,23,42,0.08)]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
                    <Link href={homeHref} className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 p-1 shadow-inner">
                            {logoSrc ? (
                                <img src={logoSrc} alt={`${school.name} Logo`} className="w-full h-full object-contain" />
                            ) : (
                                <span
                                    className="w-full h-full rounded-xl flex items-center justify-center text-white font-site-display font-bold text-lg"
                                    style={{ backgroundColor: primaryColor }}
                                >
                                    {(school.name || 'S').charAt(0).toUpperCase()}
                                </span>
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="font-site-display font-bold text-slate-900 text-base sm:text-lg leading-tight truncate">
                                {school.name}
                            </p>
                            <p className="text-[11px] font-bold text-slate-500 tracking-wide truncate">
                                {school.institution_type || 'Associated Institution'} • {school.code}
                            </p>
                        </div>
                    </Link>

                    <nav className="hidden md:flex items-center gap-6 text-sm font-bold text-slate-600">
                        {defaultNav.map(item => (
                            <a key={item.href} href={item.href} className="hover:text-slate-950 transition-colors whitespace-nowrap">
                                {item.label}
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2.5 shrink-0">
                        {showApply && (
                            <a
                                href={applyHref}
                                target="_blank"
                                rel="noreferrer"
                                className="hidden sm:inline-flex px-5 py-2.5 rounded-xl text-white text-xs sm:text-sm font-extrabold shadow-sm transition-transform hover:-translate-y-0.5"
                                style={{ backgroundColor: primaryColor }}
                            >
                                Apply Online
                            </a>
                        )}
                        <MobileNavController
                            schoolName={school.name}
                            homeHref={homeHref}
                            navLinks={defaultNav}
                            applyHref={showApply ? applyHref : ''}
                            primaryColor={primaryColor}
                            phone={school.contact_phone}
                        />
                    </div>
                </div>
            </header>
        </>
    );
}

export function SiteFooter({ school, basePath }) {
    const homeHref = basePath || '/';
    const termsHref = `${basePath}/terms`;
    const privacyHref = `${basePath}/privacy`;
    const refundsHref = `${basePath}/refunds`;
    const year = new Date().getFullYear();

    return (
        <footer className="bg-slate-950 text-slate-300 border-t border-slate-800 select-text pb-24 sm:pb-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-slate-800">
                    <div>
                        <h3 className="font-site-display text-white font-bold text-2xl mb-2">{school.name}</h3>
                        <p className="text-xs font-bold uppercase tracking-widest text-cyan-400 mb-3">
                            CFAC Associated Institution • {school.code}
                        </p>
                        <p className="text-sm text-slate-400 leading-relaxed">
                            {school.postal_address || [school.city, school.state].filter(Boolean).join(', ')}
                        </p>
                    </div>

                    <div>
                        <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Official Contact</h4>
                        <ul className="space-y-2.5 text-sm text-slate-400">
                            {school.principal_name && (
                                <li><span className="text-slate-500">Head / Principal:</span> {school.principal_name}</li>
                            )}
                            {school.contact_phone && (
                                <li>
                                    <span className="text-slate-500">Phone:</span>{' '}
                                    <a href={`tel:${school.contact_phone}`} className="text-slate-200 hover:underline">{school.contact_phone}</a>
                                </li>
                            )}
                            {school.contact_email && (
                                <li>
                                    <span className="text-slate-500">Email:</span>{' '}
                                    <a href={`mailto:${school.contact_email}`} className="text-slate-200 hover:underline break-all">{school.contact_email}</a>
                                </li>
                            )}
                        </ul>
                    </div>

                    <div>
                        <h4 className="text-white font-bold text-xs uppercase tracking-widest mb-4">Policies & Compliance</h4>
                        <ul className="space-y-2.5 text-sm">
                            <li><Link href={homeHref} className="text-slate-300 hover:text-white transition-colors">Institution Home</Link></li>
                            <li><Link href={termsHref} className="text-slate-300 hover:text-white transition-colors">Terms & Conditions</Link></li>
                            <li><Link href={privacyHref} className="text-slate-300 hover:text-white transition-colors">Privacy Policy</Link></li>
                            <li><Link href={refundsHref} className="text-slate-300 hover:text-white transition-colors">Cancellation & Refund Policy</Link></li>
                            <li><a href={`${homeHref}#contact`} className="text-slate-300 hover:text-white transition-colors">Contact & Grievance Desk</a></li>
                        </ul>
                    </div>
                </div>

                <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 text-center sm:text-left">
                    <p>&copy; {year} {school.name}. All rights reserved.</p>
                    <p>
                        Affiliated with{' '}
                        <a href="https://cfac.in" target="_blank" rel="noreferrer" className="text-slate-300 hover:underline font-semibold">
                            Contemporary Foundation for Art and Craft (CFAC)
                        </a>{' '}
                        • Digital Campus by My CFAC
                    </p>
                </div>
            </div>
        </footer>
    );
}

export function PolicyPageShell({ school, website, basePath, title, children }) {
    const homeHref = basePath || '/';
    return (
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 select-text">
            <SiteNavbar school={school} website={website} basePath={basePath} />
            <main className="flex-1 py-10 px-4 sm:px-6">
                <div className="max-w-3xl mx-auto bg-white rounded-3xl shadow-sm border border-slate-200 p-6 sm:p-10">
                    <Link
                        href={homeHref}
                        className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900 mb-6"
                    >
                        <span>&larr;</span> Back to {school.name}
                    </Link>
                    <h1 className="font-site-display text-3xl sm:text-4xl font-bold text-slate-900 mb-2">{title}</h1>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-8">
                        {school.name} • CFAC Affiliation ID: {school.code}
                    </p>
                    <div className="space-y-5 text-sm leading-relaxed text-slate-700">{children}</div>
                </div>
            </main>
            <SiteFooter school={school} basePath={basePath} />
        </div>
    );
}
