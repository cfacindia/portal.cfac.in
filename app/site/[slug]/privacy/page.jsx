import React from 'react';
import { fetchSchoolSiteOrRedirect, getSiteBasePath, buildPolicyContact } from '../lib';
import { SiteNotFound, PolicyPageShell } from '../SiteChrome';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug, 'privacy');
    return {
        title: data ? `Privacy Policy | ${data.school.name}` : 'Privacy Policy'
    };
}

export default async function SchoolPrivacyPage({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug, 'privacy');
    if (!data) return <SiteNotFound slug={slug} />;

    const { school, website } = data;
    const { basePath } = await getSiteBasePath(website.slug);
    const contact = buildPolicyContact(school);

    return (
        <PolicyPageShell school={school} website={website} basePath={basePath} title="Privacy Policy">
            <p>
                <strong>{school.name}</strong> (CFAC Code: <strong>{school.code}</strong>) respects the privacy of students, parents, and visitors. This Privacy Policy describes how personal information collected during inquiries, admissions, and student portal usage is handled.
            </p>

            <h2 className="font-bold text-lg text-slate-900">1. Information Collected</h2>
            <p>
                When applying for admission or using student services, we collect essential academic and identity information such as student name, parent/guardian name, date of birth, contact phone number, email address, residential address, course selection, and academic progress/artworks.
            </p>

            <h2 className="font-bold text-lg text-slate-900">2. Purpose of Data Use</h2>
            <p>
                Student information is used strictly for academic administration, issuing ID cards and admit cards, tracking attendance and examination results, sending institutional notices, and maintaining fee payment receipts. Neither {school.name} nor CFAC sells, rents, or trades student data to third-party advertisers.
            </p>

            <h2 className="font-bold text-lg text-slate-900">3. Payment & Financial Security</h2>
            <p>
                {school.name} does not store sensitive card numbers, CVV codes, UPI PINs, or net-banking passwords on its servers. All online payments are encrypted and handled directly by RBI-compliant payment gateway partners and banking networks.
            </p>

            <h2 className="font-bold text-lg text-slate-900">4. Use by Minors</h2>
            <p>
                Students under 18 years of age submit applications and make fee payments under the supervision and consent of a parent or legal guardian.
            </p>

            <h2 className="font-bold text-lg text-slate-900">5. Grievance & Data Contact</h2>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm">
                <p><strong>Grievance Contact:</strong> {contact.principal}</p>
                <p><strong>Institution:</strong> {school.name}</p>
                <p><strong>Address:</strong> {contact.address}</p>
                <p><strong>Email:</strong> {contact.email}</p>
                <p><strong>Phone:</strong> {contact.phone}</p>
            </div>
        </PolicyPageShell>
    );
}
