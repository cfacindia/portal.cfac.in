import { Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';

const playfair = Playfair_Display({
    subsets: ['latin'],
    weight: ['600', '700', '800'],
    variable: '--font-site-display',
    display: 'swap'
});

const jakarta = Plus_Jakarta_Sans({
    subsets: ['latin'],
    weight: ['400', '500', '600', '700', '800'],
    variable: '--font-site-sans',
    display: 'swap'
});

export default function SchoolSiteLayout({ children }) {
    return (
        <div className={`${playfair.variable} ${jakarta.variable} font-site-sans min-h-screen bg-white text-slate-900 overflow-x-hidden`}>
            <style dangerouslySetInnerHTML={{ __html: `
                html { scroll-behavior: smooth; }
                .font-site-sans { font-family: var(--font-site-sans), ui-sans-serif, system-ui, sans-serif; }
                .font-site-display { font-family: var(--font-site-display), ui-serif, Georgia, serif; }

                @keyframes siteFloatSlow {
                    0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
                    50% { transform: translate3d(18px, -18px, 0) scale(1.06); }
                }
                @keyframes siteFloatReverse {
                    0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
                    50% { transform: translate3d(-20px, 14px, 0) scale(0.96); }
                }
                @keyframes siteFadeSlideUp {
                    0% { opacity: 0; transform: translateY(16px); }
                    100% { opacity: 1; transform: translateY(0); }
                }
                .site-orb-1 { animation: siteFloatSlow 12s ease-in-out infinite; }
                .site-orb-2 { animation: siteFloatReverse 16s ease-in-out infinite; }
                .site-hero-enter { animation: siteFadeSlideUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; }
                .site-hero-enter-delay { animation: siteFadeSlideUp 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.12s both; }
            ` }} />
            {children}
        </div>
    );
}
