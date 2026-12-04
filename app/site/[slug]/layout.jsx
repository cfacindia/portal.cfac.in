import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';

const playfair = Playfair_Display({
    subsets: ['latin'],
    weight: ['500', '600', '700', '800'],
    style: ['normal', 'italic'],
    variable: '--font-site-display',
    display: 'swap'
});

const jakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700', '800'],
    variable: '--font-site-sans',
    display: 'swap'
});

const SITE_CSS = `
    html { scroll-behavior: smooth; }

    .site-root {
        --site-primary: #015889;
        --site-accent: #F59E0B;
        --cfac-blue: #015889;
        --cfac-amber: #F59E0B;
        --site-ivory: #FAF8F5;
        --site-mist: #F3F7FC;
        --site-ink: #0F172A;
        --site-body: #334155;
        --site-muted: #64748B;
        --site-line: rgba(15, 23, 42, 0.08);
        color: var(--site-ink);
        background: #ffffff;
    }
    .site-root [id] { scroll-margin-top: 92px; }

    .font-site-sans { font-family: var(--font-site-sans), ui-sans-serif, system-ui, sans-serif; }
    .font-site-display { font-family: var(--font-site-display), ui-serif, Georgia, serif; }

    /* Surfaces */
    .site-paper { background-color: var(--site-ivory); }
    .site-mist { background-color: var(--site-mist); }
    .site-hairline { border-color: var(--site-line); }
    .site-ink { color: var(--site-ink); }
    .site-body { color: var(--site-body); }
    .site-muted { color: var(--site-muted); }

    /* School-driven accent utilities */
    .site-primary-bg { background-color: var(--site-primary); color: #ffffff; }
    .site-primary-bg:hover { background-color: color-mix(in srgb, var(--site-primary) 88%, black); }
    .site-primary-text { color: var(--site-primary); }
    .site-primary-soft { background-color: color-mix(in srgb, var(--site-primary) 9%, white); }
    .site-primary-tint { background-color: color-mix(in srgb, var(--site-primary) 16%, white); }
    .site-primary-border { border-color: color-mix(in srgb, var(--site-primary) 32%, white); }
    .site-primary-outline {
        color: var(--site-primary);
        border: 1.5px solid color-mix(in srgb, var(--site-primary) 40%, white);
        background: #ffffff;
    }
    .site-primary-outline:hover { background-color: color-mix(in srgb, var(--site-primary) 7%, white); }
    .site-accent-bg { background-color: var(--site-accent); color: #0F172A; }
    .site-cfac-text { color: var(--cfac-blue); }
    .site-cfac-soft { background-color: color-mix(in srgb, var(--cfac-blue) 8%, white); }

    /* Sunlit hero wash: watercolor accents, never dark */
    .site-hero-wash {
        background:
            radial-gradient(60% 70% at 8% 0%, color-mix(in srgb, var(--site-primary) 14%, transparent) 0%, transparent 70%),
            radial-gradient(50% 60% at 100% 10%, color-mix(in srgb, var(--cfac-amber) 16%, transparent) 0%, transparent 70%),
            radial-gradient(45% 55% at 85% 100%, color-mix(in srgb, var(--cfac-blue) 10%, transparent) 0%, transparent 70%),
            linear-gradient(180deg, #ffffff 0%, #FAF8F5 100%);
    }

    /* Museum mat + arch frame */
    .site-arch { border-radius: 999px 999px 28px 28px; }
    .site-matte {
        background: #ffffff;
        border: 1px solid var(--site-line);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 18px 40px -22px rgba(15, 23, 42, 0.28);
    }
    .site-card {
        background: #ffffff;
        border: 1px solid var(--site-line);
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
        transition: box-shadow .25s ease, transform .25s ease, border-color .25s ease;
    }
    .site-card:hover { box-shadow: 0 16px 34px -20px rgba(15, 23, 42, 0.22); transform: translateY(-2px); }

    /* Focus ring that works on light surfaces */
    .site-root :focus-visible { outline: 2px solid var(--site-primary); outline-offset: 2px; }

    /* Motion */
    @keyframes siteRise {
        0% { opacity: 0; transform: translateY(14px); }
        100% { opacity: 1; transform: translateY(0); }
    }
    @keyframes siteLive {
        0% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0.55); }
        70% { box-shadow: 0 0 0 7px rgba(22, 163, 74, 0); }
        100% { box-shadow: 0 0 0 0 rgba(22, 163, 74, 0); }
    }
    .site-rise { animation: siteRise .7s cubic-bezier(0.16, 1, 0.3, 1) both; }
    .site-rise-2 { animation: siteRise .8s cubic-bezier(0.16, 1, 0.3, 1) .12s both; }
    .site-rise-3 { animation: siteRise .9s cubic-bezier(0.16, 1, 0.3, 1) .24s both; }
    .site-live-dot { animation: siteLive 2s ease-out infinite; }

    @media (prefers-reduced-motion: reduce) {
        html { scroll-behavior: auto; }
        .site-rise, .site-rise-2, .site-rise-3, .site-live-dot { animation: none; }
        .site-card, .site-card:hover { transition: none; transform: none; }
    }

    /* Admission receipt printing */
    @media print {
        body * { visibility: hidden !important; }
        .site-print-area, .site-print-area * { visibility: visible !important; }
        .site-print-area { position: absolute; left: 0; top: 0; width: 100%; box-shadow: none !important; border: none !important; }
        .site-no-print { display: none !important; }
    }
`;

export default function SchoolSiteLayout({ children }) {
    return (
        <div className={`${playfair.variable} ${jakarta.variable} site-root font-site-sans min-h-screen overflow-x-hidden`}>
            <style dangerouslySetInnerHTML={{ __html: SITE_CSS }} />
            {children}
        </div>
    );
}
