"use client";
import React from 'react';

export default function Privacy() {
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
            
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">Privacy Policy</h1>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-8">Last Updated: March 2026</p>
            
            <div className="space-y-6 text-sm leading-relaxed text-slate-700">
                <p>At the Contemporary Foundation for Art and Craft (CFAC), we respect your privacy and are committed to protecting your personal data. Because we operate as a non-profit educational trust, we prioritize the security of student information over commercial interests.</p>
                
                <h3 className="font-bold text-lg text-slate-900">1. Information We Collect</h3>
                <p>To provide seamless academic services, the application collects essential educational data provided by your associated institution during enrollment. This includes your name, registration number, date of birth, contact details, academic progress, and uploaded artworks (for digital showcasing).</p>
                
                <h3 className="font-bold text-lg text-slate-900">2. How We Use Information</h3>
                <p>Your data is used exclusively for educational and administrative purposes, such as generating digital ID cards, tracking lesson plans, issuing important academic notices, and managing your institutional fee ledger. CFAC strictly does not sell, rent, or trade student data to third-party marketing or advertising agencies.</p>
                
                <h3 className="font-bold text-lg text-slate-900">3. Financial Data Security</h3>
                <p>CFAC does not collect, process, or store sensitive financial data such as Credit/Debit Card numbers, UPI PINs, or Bank Account passwords. All financial transactions initiated through the app are securely encrypted and handled directly by RBI-compliant, third-party payment gateways (e.g., Razorpay), direct UPI mechanisms, and the banking infrastructure of your associated institution.</p>
                
                <h3 className="font-bold text-lg text-slate-900">4. Permissions</h3>
                <p>The app may request permissions for Push Notifications to deliver urgent campus updates, fee reminders, and academic notices. You may opt out of these notifications through your device settings at any time.</p>

                <h3 className="font-bold text-lg text-slate-900">5. Use by Minors</h3>
                <p>As this is an educational portal, students under the age of 18 are expected to use the application and initiate any fee payments under the guidance, supervision, and consent of a parent or legal guardian. We strictly rely on your associated institution to secure the necessary parental consent before enrolling a minor in the digital portal, creating their profile, or uploading their artwork.</p>

                <div className="mt-8 pt-6 border-t border-slate-100">
                    <h3 className="font-bold text-lg text-slate-900 mb-2">Grievance Officer</h3>
                    <p>In accordance with the Information Technology Act, 2000 and rules made there under, the contact details of the Grievance Officer are provided below:</p>
                    <p className="mt-2"><strong>Name:</strong> CFAC Admin Desk<br/><strong>Email:</strong> support@cfac.in<br/><strong>Phone:</strong> +91 93628 92147</p>
                    <p className="text-xs text-slate-500 mt-2 italic">*Note: Grievances regarding school-specific fee refunds must be directed to the respective school administration.*</p>
                </div>
            </div>
        </div>
    </div>
  );
}