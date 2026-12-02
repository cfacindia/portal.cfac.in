import React from 'react';
import { fetchSchoolSiteOrRedirect, getSiteBasePath, buildPolicyContact } from '../lib';
import { SiteNotFound, PolicyPageShell } from '../SiteChrome';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug, 'terms');
    return {
        title: data ? `Terms & Conditions | ${data.school.name}` : 'Terms & Conditions'
    };
}

export default async function SchoolTermsPage({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug, 'terms');
    if (!data) return <SiteNotFound slug={slug} />;

    const { school, website } = data;
    const { basePath } = await getSiteBasePath(website.slug);
    const contact = buildPolicyContact(school);

    return (
        <PolicyPageShell school={school} website={website} basePath={basePath} title="Terms & Conditions">
            {website.custom_terms ? (
                <p className="whitespace-pre-line">{website.custom_terms}</p>
            ) : (
                <>
                    <p>
                        Welcome to the official digital website and academic portal of <strong>{school.name}</strong> (CFAC Associated Institution Code: <strong>{school.code}</strong>), located at {contact.address}. By accessing this website, submitting an admission application, or initiating fee payments, you agree to these Terms & Conditions.
                    </p>

                    <h2 className="font-bold text-lg text-slate-900">1. Educational Services & Admissions</h2>
                    <p>
                        {school.name} offers structured educational training and courses in affiliation with the Contemporary Foundation for Art and Craft (CFAC). Admission approval, batch allocation, schedules, and course progression are governed by the institution&apos;s academic rules.
                    </p>

                    <h2 className="font-bold text-lg text-slate-900">2. Fee Structure & Digital Payment Processing</h2>
                    <p>
                        All admission, tuition, material, and examination fees displayed on the student fee ledger are determined by {school.name}. Online transactions are processed securely via RBI-compliant payment gateways and UPI infrastructure. Upon successful transaction confirmation, service delivery is digital and instantaneous—your official digital receipt and fee ledger status update automatically.
                    </p>
                    <p>
                        CFAC provides the underlying academic ERP and portal software as a technology facilitator for {school.name}.
                    </p>

                    <h2 className="font-bold text-lg text-slate-900">3. Student & Guardian Responsibilities</h2>
                    <p>
                        Students and parents/guardians are responsible for providing accurate enrollment information and keeping their portal login credentials confidential.
                    </p>

                    <h2 className="font-bold text-lg text-slate-900">4. Governing Law & Contact</h2>
                    <p>
                        These Terms & Conditions are governed by the laws of India. For any clarifications regarding terms, admissions, or payments, please contact:
                    </p>
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm">
                        <p><strong>Institution:</strong> {school.name}</p>
                        <p><strong>Principal / Head:</strong> {contact.principal}</p>
                        <p><strong>Address:</strong> {contact.address}</p>
                        <p><strong>Email:</strong> {contact.email}</p>
                        <p><strong>Phone:</strong> {contact.phone}</p>
                    </div>
                </>
            )}
        </PolicyPageShell>
    );
}
