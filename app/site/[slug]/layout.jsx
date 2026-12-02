import { Playfair_Display, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';

const playfair = Playfair_Display({
    subsets: ['latin'],
    weight: ['500', '600', '700'],
    style: ['normal', 'italic'],
    variable: '--font-site-display',
    display: 'swap'
});

const jakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700'],
    variable: '--font-site-sans',
    display: 'swap'
});

const ibmMono = IBM_Plex_Mono({
    subsets: ['latin'],
    weight: ['400', '500', '600'],
    variable: '--font-site-mono',
    display: 'swap'
});

export default function SchoolSiteLayout({ children }) {
    return (
        <div className={`${playfair.variable} ${jakarta.variable} ${ibmMono.variable} font-site-sans min-h-screen bg-[#FAF8F4] text-stone-900 overflow-x-hidden`}>
            <style dangerouslySetInnerHTML={{ __html: `
                html { scroll-behavior: smooth; }
                .font-site-sans { font-family: var(--font-site-sans), ui-sans-serif, system-ui, sans-serif; }
                .font-site-display { font-family: var(--font-site-display), ui-serif, Georgia, serif; }
                .font-site-mono { font-family: var(--font-site-mono), ui-monospace, SFMono-Regular, monospace; }

                @keyframes siteFadeUp {
                    0% { opacity: 0; transform: translate3d(0, 14px, 0); }
                    100% { opacity: 1; transform: translate3d(0, 0, 0); }
                }
                .site-hero-enter { animation: siteFadeUp 0.65s cubic-bezier(0.16, 1, 0.3, 1) both; }
                .site-hero-enter-delay { animation: siteFadeUp 0.75s cubic-bezier(0.16, 1, 0.3, 1) 0.1s both; }

                @media (prefers-reduced-motion: reduce) {
                    html { scroll-behavior: auto; }
                    .site-hero-enter, .site-hero-enter-delay { animation: none !important; }
                }
            ` }} />
            {children}
        </div>
    );
}
