"use client";
import React from 'react';

export default function DataDeletion() {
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
            
            <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Data Deletion Policy</h1>
            </div>
            
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-8">Last Updated: March 2026</p>
            
            <div className="space-y-6 text-sm leading-relaxed text-slate-700">
                <p>In compliance with global data protection standards and Google Play Store policies, CFAC respects your right to control your digital footprint.</p>
                
                <h3 className="font-bold text-lg text-slate-900">1. Right to Deletion</h3>
                <p>If a student graduates, leaves their associated institution, or simply wishes to revoke their digital access, they have the right to request the permanent deletion of their portal account and associated personal data from the CFAC servers.</p>
                
                <h3 className="font-bold text-lg text-slate-900">2. How to Request Deletion</h3>
                <p>To ensure the request is authorized, it must be submitted in writing. Please send an email to our official support desk:</p>
                
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 font-mono text-xs sm:text-sm text-slate-800 shadow-inner">
                    <p><strong>To:</strong> support@cfac.in</p>
                    <p><strong>Subject:</strong> Account Data Deletion Request</p>
                    <br/>
                    <p className="font-bold text-blue-800">Required Details:</p>
                    <p>Please include your Full Name, Registered Contact Number, CFAC Registration Number, and a statement confirming your request to delete your portal data.</p>
                </div>

                <h3 className="font-bold text-lg text-slate-900 pt-2">3. What Happens Next?</h3>
                <p>Upon verification of your identity with your associated institution, our administration team will process the deletion of your digital portal data within 14 business days. Your login credentials and app access will be permanently revoked.</p>
                
                <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 text-amber-900">
                    <p><strong>Exception:</strong> Please note that legally required academic records (such as past exam results) and historical fee transaction ledgers may be retained in secure, offline archives by your associated institution for mandatory auditing and compliance purposes.</p>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100">
                    <h3 className="font-bold text-lg text-slate-900 mb-3">Official Contact & Office Locations</h3>
                    <p className="mb-4">For any support regarding the application, policies, or technical assistance, please reach out to us:</p>
                    
                    <p className="font-bold text-slate-800">Helpline / Support:</p>
                    <p className="mb-3">Phone: 011 6926 9860 | +91 93628 92147<br/>Email: support@cfac.in</p>
                    
                    <p className="font-bold text-slate-800">Head Office:</p>
                    <p className="mb-3">RZI-9/211, West Sagarpur, New Delhi 110046</p>
                    
                    <p className="font-bold text-slate-800">Zonal Offices:</p>
                    <p>North East: Dharmanagar, North Tripura - 799250<br/>Western: Undri, Pune, Maharashtra - 411060</p>
                </div>
            </div>
        </div>
    </div>
  );
}