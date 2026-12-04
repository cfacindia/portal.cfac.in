import React from 'react';
import { fetchSchoolSiteOrRedirect, getSiteBasePath } from './lib';
import { SiteNotFound } from './SiteChrome';
import SiteLanding from './SiteLanding';
import { sanitizeAssociation } from './courseHelpers';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug);
    if (!data) {
        return { title: 'Institution Website Not Found | CFAC Network' };
    }
    const name = sanitizeAssociation(data.school.name);
    return {
        title: `${name} | Official Website`,
        description: sanitizeAssociation(
            data.website.tagline ||
            `${name} (${data.school.code}) \u2014 Associated Institution of Contemporary Foundation for Art and Craft.`
        )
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
