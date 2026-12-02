import React from 'react';
import { fetchSchoolSiteOrRedirect, getSiteBasePath } from './lib';
import { SiteNotFound } from './SiteChrome';
import SiteLanding from './SiteLanding';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug);
    if (!data) {
        return { title: 'Institution Website Not Found | CFAC Network' };
    }
    return {
        title: `${data.school.name} | Official Website`,
        description: data.website.tagline || `${data.school.name} (${data.school.code}) — Associated Institution of Contemporary Foundation for Art and Craft.`
    };
}

export default async function SchoolWebsitePage({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug);

    if (!data) {
        return <SiteNotFound slug={slug} />;
    }

    const { basePath } = await getSiteBasePath(data.website.slug);
    return <SiteLanding data={data} basePath={basePath} />;
}
