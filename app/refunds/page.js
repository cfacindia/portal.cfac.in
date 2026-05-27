"use client";
import React from 'react';

export default function Refunds() {
  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 md:p-12 font-sans text-slate-800 relative overflow-hidden">
        
        {/* OFFICIAL CFAC WATERMARK */}
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center opacity-10">
            <img src="/logo.png" alt="CFAC Watermark" className="w-[80vw] md:w-[40vw] object-contain grayscale" />
        </div>

        <div className="relative z-10 max-w-3xl mx-auto bg-white/95 backdrop-blur-sm p-6 sm:p-8 md:p-12 rounded-3xl shadow-sm border border-slate-200">
            <a href="/portal/login" className="text-blue-600 font-bold text-sm mb-6 inline-flex items-center gap-2 hover:text-blue-800 transition-colors">
                <span>←</span> Back to Login
            </a>
            
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">Cancellation & Refund Policy</h1>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-8">Last Updated: April 2026</p>
            
            <div className="space-y-6 text-sm leading-relaxed text-slate-700">
                <h3 className="font-bold text-lg text-slate-900">1. General Payment Guidelines</h3>
                <p>The "My CFAC" application provides a technology bridge allowing students to pay their academic fees digitally via integrated payment gateways or direct UPI transfers. With the exception of direct registrations for national CFAC events (such as the CFAC National Art Olympiad), CFAC does not collect or hold any tuition or academic fee payments. All standard academic transactions made via the application are credited directly to the bank account of the specific associated institution where the student is enrolled.</p>
                
                <h3 className="font-bold text-lg text-slate-900">2. Refund & Cancellation Requests</h3>
                <p>Because CFAC acts solely as a software provider and non-profit facilitator:</p>
                <ul className="list-disc pl-5 space-y-2 text-slate-700">
                    <li>CFAC cannot initiate, authorize, or process cancellations or refunds for any fees paid through the application.</li>
                    <li>Any disputes, cancellation requests, or refund inquiries regarding tuition, examination fees, or registration charges must be directed strictly to the administration of the student's associated institution.</li>
                    <li>The associated institution's specific refund policies will govern all such requests.</li>
                </ul>
                
                <h3 className="font-bold text-lg text-slate-900">3. Technical Failures & Double Deductions</h3>
                <p>In the rare event of a technical network failure where a student's bank account is debited twice for a single invoice (double deduction), the excess amount is typically auto-refunded by the banking gateway to the original payment source within 5 to 7 business days. If the refund is not received, the student must contact their associated institution with the transaction reference ID for reconciliation.</p>
            </div>
        </div>
    </div>
  );
}