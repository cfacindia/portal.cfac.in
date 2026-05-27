"use client";
import React from 'react';

export default function Terms() {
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
            
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">Terms & Conditions</h1>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-8">Last Updated: April 2026</p>
            
            <div className="space-y-6 text-sm leading-relaxed text-slate-700">
                <p><strong>Introduction:</strong> Welcome to the "My CFAC" application. This platform is developed, maintained, and operated by the Contemporary Foundation for Art and Craft (CFAC), a non-profit organization dedicated to art and craft education. By downloading, accessing, or using this application, you agree to be bound by these Terms & Conditions.</p>
                
                <h3 className="font-bold text-lg text-slate-900">1. Platform Purpose & Usage</h3>
                <p>This application is provided completely free of charge to students enrolled in our associated institutions. The portal serves as a digital academic management tool, allowing students to view their profiles, access lesson plans, check examination results, and track fee ledgers. CFAC does not display advertisements or monetize user engagement on this platform.</p>
                
                <h3 className="font-bold text-lg text-slate-900">2. Role of CFAC in Digital Payments</h3>
                <p>To facilitate administrative ease for our associated institutions, the application integrates secure online payment gateway links and direct UPI transfer mechanisms. CFAC in this case is strictly a technology facilitator. With the exception of specific national events directly organized by the foundation (like the CFAC National Art Olympiad), we do not collect, hold, or process tuition or academic fees on our own behalf.</p>
                <p>When a student initiates a standard academic fee payment through this application, the funds are routed directly and securely to the bank account of the student's respective associated institution. CFAC assumes no financial liability for these institution-directed transactions made through the application.</p>
                
                <h3 className="font-bold text-lg text-slate-900">3. User Responsibilities</h3>
                <p>Students and parents are responsible for maintaining the confidentiality of their login credentials (Registration Number and Password). CFAC is not liable for any unauthorized access or data exposure resulting from the user's failure to secure their device or credentials.</p>

                <h3 className="font-bold text-lg text-slate-900">4. Acceptable Use & User-Generated Content (UGC)</h3>
                <p>The "Hall of Fame" digital gallery is a curated space where associated institutions can showcase their students' artwork. While school administrators are solely responsible for reviewing and uploading all gallery content, the display of any material that is offensive, discriminatory, violent, sexually explicit, or infringes on the intellectual property rights of others is strictly prohibited. CFAC reserves the right to independently review, reject, or permanently remove any uploaded content that violates these guidelines or Google Play policies without prior notice.</p>

                <h3 className="font-bold text-lg text-slate-900">5. Pricing & Service Delivery</h3>
                <p>As a technology facilitator, CFAC does not determine the pricing of tuition, exams, or registration fees; all fee structures are determined exclusively by the student's associated institution. Upon successful payment of fees through the integrated gateway, the "delivery" of our service is digital and instantaneous. Students will immediately receive a digital payment confirmation within the portal, and their institutional fee ledger will be updated in real-time.</p>

                <h3 className="font-bold text-lg text-slate-900">6. Governing Law & Dispute Resolution</h3>
                <p>These Terms and Conditions shall be governed by and construed in accordance with the laws of India. Any disputes arising out of or in connection with the use of this portal shall be subject to the exclusive jurisdiction of the courts in New Delhi / Tripura.</p>
                
                <div className="mt-8 pt-6 border-t border-slate-100 bg-slate-50 p-6 rounded-2xl">
                    <h3 className="font-black text-slate-900 mb-3">Organizational Recognition</h3>
                    <p className="mb-2">The Contemporary Foundation For Art and Craft (CFAC) is legally recognized and registered under:</p>
                    <ul className="list-disc pl-5 space-y-1 font-medium text-slate-600">
                        <li>Societies Registration Act, Govt. of India (Reg. No. S/RS/DW(SW)/1618/2019)</li>
                        <li>NITI Aayog Registered</li>
                        <li>e-anudaan (Ministry of Social Justice & Empowerment)</li>
                        <li>CSR Registered (Ministry of Corporate Affairs)</li>
                    </ul>
                </div>
            </div>
        </div>
    </div>
  );
}