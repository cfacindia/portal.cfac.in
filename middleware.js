import { NextResponse } from 'next/server';

const RESERVED_HOSTS = new Set([
    'portal.cfac.in',
    'www.portal.cfac.in',
    'cfac.in',
    'www.cfac.in',
    'novamsg.cfac.in',
    'novamsg-api.cfac.in',
    'api.cfac.in',
    'competition.cfac.in',
    'test-store.cfac.in',
    'admin.test-store.cfac.in',
    'localhost',
    '127.0.0.1',
    '0.0.0.0'
]);

const RESERVED_SUBDOMAINS = new Set([
    'www', 'api', 'portal', 'novamsg', 'novamsg-api', 'competition',
    'test-store', 'admin', 'mail', 'webmail', 'cpanel', 'whm', 'ftp',
    'autodiscover', 'autoconfig', 'cpcalendars', 'cpcontacts', 'ns1', 'ns2'
]);

const PASSTHROUGH_PREFIXES = [
    '/_next',
    '/api',
    '/apply',
    '/portal',
    '/site'
];

function extractSchoolSubdomain(hostHeader) {
    if (!hostHeader) return null;
    const hostname = hostHeader.split(':')[0].toLowerCase().trim();
    if (!hostname || RESERVED_HOSTS.has(hostname)) return null;

    // Production wildcard: <slug>.cfac.in
    if (hostname.endsWith('.cfac.in')) {
        const sub = hostname.slice(0, -'.cfac.in'.length);
        if (!sub || sub.includes('.') || RESERVED_SUBDOMAINS.has(sub)) return null;
        return sub;
    }

    // Local development wildcard: <slug>.localhost
    if (hostname.endsWith('.localhost')) {
        const sub = hostname.slice(0, -'.localhost'.length);
        if (!sub || sub.includes('.') || RESERVED_SUBDOMAINS.has(sub)) return null;
        return sub;
    }

    return null;
}

export function middleware(request) {
    const { pathname } = request.nextUrl;

    // Skip static assets (files with extensions) and framework paths
    if (
        PASSTHROUGH_PREFIXES.some(prefix => pathname.startsWith(prefix)) ||
        /\.[a-zA-Z0-9]{1,8}$/.test(pathname)
    ) {
        return NextResponse.next();
    }

    const hostHeader = request.headers.get('x-forwarded-host') || request.headers.get('host') || '';
    const slug = extractSchoolSubdomain(hostHeader);

    if (!slug) {
        return NextResponse.next();
    }

    const url = request.nextUrl.clone();

    if (pathname === '/' || pathname === '/about' || pathname === '/courses' || pathname === '/gallery' || pathname === '/contact') {
        url.pathname = `/site/${slug}`;
        return NextResponse.rewrite(url);
    }

    if (pathname === '/terms' || pathname === '/terms-and-conditions') {
        url.pathname = `/site/${slug}/terms`;
        return NextResponse.rewrite(url);
    }

    if (pathname === '/privacy' || pathname === '/privacy-policy') {
        url.pathname = `/site/${slug}/privacy`;
        return NextResponse.rewrite(url);
    }

    if (pathname === '/refunds' || pathname === '/refund-policy' || pathname === '/cancellation-refund-policy') {
        url.pathname = `/site/${slug}/refunds`;
        return NextResponse.rewrite(url);
    }

    // Any other path on a school subdomain safely lands on the school website rather than leaking ERP routes
    url.pathname = `/site/${slug}`;
    return NextResponse.rewrite(url);
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
};
