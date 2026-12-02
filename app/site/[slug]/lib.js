import { headers } from 'next/headers';
import { permanentRedirect } from 'next/navigation';

const API_BASE = process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api';
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export function resolveMediaUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
    if (trimmed.startsWith('/api/')) return `${API_ORIGIN}${trimmed}`;
    if (trimmed.startsWith('/uploads/')) return `${API_BASE}${trimmed}`;
    if (trimmed.startsWith('uploads/')) return `${API_BASE}/${trimmed}`;
    return trimmed;
}

export async function getSiteBasePath(slug) {
    const hdrs = await headers();
    const host = (hdrs.get('x-forwarded-host') || hdrs.get('host') || '').toLowerCase();
    const hostname = host.split(':')[0];
    const isSubdomain =
        (hostname.endsWith('.cfac.in') && hostname === `${slug}.cfac.in`) ||
        (hostname.endsWith('.localhost') && hostname === `${slug}.localhost`);

    return {
        basePath: isSubdomain ? '' : `/site/${slug}`,
        isSubdomain,
        host
    };
}

export async function fetchSchoolSiteOrRedirect(slug, subPage = '') {
    const cleanSlug = String(slug || '').toLowerCase().trim();
    if (!cleanSlug) return null;

    const hdrs = await headers();
    const host = hdrs.get('x-forwarded-host') || hdrs.get('host') || '';
    const hostname = host.split(':')[0].toLowerCase();
    const isLocal = hostname.endsWith('.localhost') || hostname === 'localhost' || hostname === '127.0.0.1';

    try {
        const res = await fetch(`${API_BASE}/public/site/${encodeURIComponent(cleanSlug)}`, {
            cache: 'no-store'
        });

        if (!res.ok) {
            return null;
        }

        const data = await res.json();

        if (data && data.redirect_to) {
            const targetSlug = data.redirect_to;
            const suffix = subPage ? `/${subPage}` : '';
            if (hostname.endsWith('.cfac.in') && hostname !== 'portal.cfac.in') {
                permanentRedirect(`https://${targetSlug}.cfac.in${suffix}`);
            } else if (hostname.endsWith('.localhost')) {
                const port = host.includes(':') ? `:${host.split(':')[1]}` : ':3001';
                permanentRedirect(`http://${targetSlug}.localhost${port}${suffix}`);
            } else {
                permanentRedirect(`/site/${targetSlug}${suffix}`);
            }
        }

        if (!data || !data.school || !data.website) return null;
        return data;
    } catch (err) {
        console.error('[SchoolSite] Failed to fetch site:', err?.message || err);
        return null;
    }
}

export function buildPolicyContact(school) {
    const address = school.postal_address || [school.city, school.state].filter(Boolean).join(', ') || 'Registered Campus Address on File with CFAC';
    return {
        address,
        email: school.contact_email || 'support@cfac.in',
        phone: school.contact_phone || 'Not Provided',
        principal: school.principal_name || 'Institution Administration'
    };
}
