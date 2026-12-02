import React from 'react';
import { fetchSchoolSiteOrRedirect, getSiteBasePath, buildPolicyContact } from '../lib';
import { SiteNotFound, PolicyPageShell } from '../SiteChrome';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug, 'refunds');
    return {
        title: data ? `Cancellation & Refund Policy | ${data.school.name}` : 'Cancellation & Refund Policy'
    };
}

export default async function SchoolRefundsPage({ params }) {
    const { slug } = await params;
    const data = await fetchSchoolSiteOrRedirect(slug, 'refunds');
    if (!data) return <SiteNotFound slug={slug} />;

    const { school, website } = data;
    const { basePath } = await getSiteBasePath(website.slug);
    const contact = buildPolicyContact(school);

    return (
        <PolicyPageShell school={school} website={website} basePath={basePath} title="Cancellation & Refund Policy">
            {website.custom_refund_policy ? (
                <p className="whitespace-pre-line">{website.custom_refund_policy}</p>
            ) : (
                <>
                    <p>
                        This Cancellation & Refund Policy applies to all admission, tuition, examination, and activity fee payments made to <strong>{school.name}</strong> (CFAC Code: <strong>{school.code}</strong>).
                    </p>

                    <h2 className="font-bold text-lg text-slate-900">1. Fee Payments & Cancellations</h2>
                    <p>
                        All fee payments are collected directly by {school.name} for academic enrollment and instructional services. Admission or registration fees are generally non-refundable once enrollment is confirmed and academic materials or portal access have been provisioned, unless explicitly approved in writing by the institution administration.
                    </p>

                    <h2 className="font-bold text-lg text-slate-900">2. Failed Transactions & Duplicate Debits</h2>
                    <p>
                        In case of a technical error where an amount is debited from a parent/student bank account without generating a confirmed receipt, or in the event of an accidental duplicate payment for the same invoice:
                    </p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>Failed gateway transactions are automatically reversed by the issuing bank/payment gateway within <strong>5 to 7 business days</strong>.</li>
                        <li>For verified duplicate invoice payments or approved refund requests, refunds are processed back to the original payment method within <strong>5 to 7 business days</strong> upon verification by {school.name}.</li>
                    </ul>

                    <h2 className="font-bold text-lg text-slate-900">3. How to Request a Refund or Reconciliation</h2>
                    <p>
                        Please share your Student Registration Number, Transaction ID, Payment Date, and Receipt/Screenshot directly with the school desk:
                    </p>
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm">
                        <p><strong>Institution:</strong> {school.name}</p>
                        <p><strong>Contact Person:</strong> {contact.principal}</p>
                        <p><strong>Address:</strong> {contact.address}</p>
                        <p><strong>Email:</strong> {contact.email}</p>
                        <p><strong>Phone:</strong> {contact.phone}</p>
                    </div>
                </>
            )}
        </PolicyPageShell>
    );
}
