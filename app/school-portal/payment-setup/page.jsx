"use client";
import React, { useState, useEffect } from 'react';

export default function PaymentSetupPage() {
    const [school, setSchool] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    
    // Modal States
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [showDetailedTerms, setShowDetailedTerms] = useState(false);
    const [showCustomGatewayModal, setShowCustomGatewayModal] = useState(false);
    
    // Form States
    const [hasAgreed, setHasAgreed] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [connectionIntent, setConnectionIntent] = useState(''); // 'new', 'existing', or 'custom'
    const [customProvider, setCustomProvider] = useState('');
    const [customNotes, setCustomNotes] = useState('');
    const [copiedKycKey, setCopiedKycKey] = useState('');

    // ==========================================
    // RAZORPAY CONFIGURATION
    // ==========================================
    const RAZORPAY_CLIENT_ID = "SV3JKtCRizc3gs"; 
    const REDIRECT_URI = "https://cfac.in/api/razorpay/callback"; 
    const REFERRAL_LINK = "https://razorpay.com/partners/referral-link"; 

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (stored) {
            const parsed = JSON.parse(stored);
            fetchSchoolData(parsed.code);
        }
    }, []);

    const fetchSchoolData = async (code) => {
        try {
            const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
            const data = await res.json();
            setSchool(data);
            let parsedFeatures = {};
            try { parsedFeatures = typeof data.features_config === 'string' ? JSON.parse(data.features_config) : data.features_config; } catch(e){}
            setFeatures(parsedFeatures || {});
        } catch (error) {
            console.error("Failed to fetch school data");
        } finally {
            setLoading(false);
        }
    };

    const handleAgreement = async () => {
        setProcessing(true);
        
        try {
            // 1. Send the agreement API call
            await fetch(`https://cfac.in/api/schools/${school.id}/gateway-agreement`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    school_code: school.code, 
                    school_name: school.name, 
                    email: school.contact_email, 
                    principal_name: school.principal_name,
                    connection_intent: connectionIntent
                })
            });

            // 2. Route ALL users through OAuth (Guarantees Commission & API Tokens)
            const authUrl = `https://auth.razorpay.com/authorize?client_id=${RAZORPAY_CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=read_write&state=${school.code}`;
            
            // Redirects both new and existing users to Razorpay
            window.location.href = authUrl;

        } catch (error) {
            alert("Failed to process agreement. Please check your connection.");
            setProcessing(false);
        }
    };

    const submitCustomGatewayRequest = async (e) => {
        e.preventDefault();
        setProcessing(true);
        try {
            await fetch(`https://cfac.in/api/schools/${school.id}/custom-gateway-request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ provider_name: customProvider, custom_notes: customNotes })
            });
            setShowCustomGatewayModal(false);
            fetchSchoolData(school.code);
        } catch (err) {
            alert("Failed to submit request.");
        } finally {
            setProcessing(false);
        }
    };

    if (loading) return <div className="flex h-64 items-center justify-center text-slate-400 font-black tracking-widest uppercase animate-pulse text-sm">Initializing Settings...</div>;

    const isConnected = !!school?.razorpay_key;
    const hasCustomRequest = !!features?.custom_gateway_request;

    return (
        <div className="space-y-8 animate-fade-in pb-10 max-w-7xl mx-auto">
            
            {/* PAGE HEADER */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 md:p-12 shadow-xl text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500 opacity-10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3"></div>
                <div className="relative z-10">
                    <p className="text-blue-400 font-black uppercase tracking-widest text-xs mb-2">Institutional Configuration</p>
                    <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-4">Fee Collection Gateway</h2>
                    <p className="text-slate-300 font-medium max-w-3xl leading-relaxed md:text-lg">
                        Empower your parents with seamless digital payments while drastically reducing your administrative workload. Choose the collection infrastructure that best fits your institution.
                    </p>
                </div>
            </div>

            {/* STATUS BANNER */}
            {isConnected && (
                <div className="bg-emerald-50 border border-emerald-200 p-6 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-2xl shadow-inner shrink-0">✓</div>
                        <div>
                            <h4 className="font-black text-emerald-900 text-lg">Gateway Connected & Active</h4>
                            <p className="text-emerald-700 text-sm font-medium">Your institution is successfully processing automated payments via the CFAC framework.</p>
                        </div>
                    </div>
                    <div className="md:text-right bg-white px-4 py-2 rounded-xl border border-emerald-100 w-full md:w-auto">
                        <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-1">Status</p>
                        <p className="font-mono text-emerald-900 font-bold">Securely Linked</p>
                    </div>
                </div>
            )}

            {hasCustomRequest && !isConnected && (
                 <div className="bg-blue-50 border border-blue-200 p-6 rounded-2xl flex items-center gap-4">
                     <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-2xl shadow-inner shrink-0">⏳</div>
                     <div>
                         <h4 className="font-black text-blue-900 text-lg">Custom Gateway Request Pending</h4>
                         <p className="text-blue-700 text-sm font-medium">Your request to link <strong>{features.custom_gateway_request.provider}</strong> is currently being reviewed by CFAC Administration.</p>
                     </div>
                 </div>
            )}

            {/* WEBSITE & COMPLIANCE URLS FOR GATEWAY KYC */}
            {school?.website_slug && (
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-cyan-200 shadow-sm space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-black uppercase tracking-widest text-cyan-600 mb-1">Gateway Brand Verification Ready</p>
                            <h3 className="text-xl font-black text-slate-900">Your Official Website & Policy Links</h3>
                            <p className="text-sm text-slate-600 mt-1">
                                Submit these verified links during Razorpay or payment gateway onboarding to verify your school&apos;s digital presence under your brand name.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2.5 shrink-0">
                            <a
                                href={`https://${school.website_slug}.cfac.in`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors"
                            >
                                Visit Live Site &nearr;
                            </a>
                            <a
                                href="/school-portal/website"
                                className="px-4 py-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-black transition-colors"
                            >
                                Customize Website
                            </a>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                        {[
                            { key: 'home', label: 'Website URL', url: `https://${school.website_slug}.cfac.in` },
                            { key: 'terms', label: 'Terms & Conditions URL', url: `https://${school.website_slug}.cfac.in/terms` },
                            { key: 'privacy', label: 'Privacy Policy URL', url: `https://${school.website_slug}.cfac.in/privacy` },
                            { key: 'refunds', label: 'Cancellation & Refund URL', url: `https://${school.website_slug}.cfac.in/refunds` }
                        ].map(item => (
                            <div key={item.key} className="flex items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5">
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.label}</p>
                                    <p className="text-xs font-mono font-bold text-slate-800 truncate">{item.url}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        navigator.clipboard?.writeText(item.url);
                                        setCopiedKycKey(item.key);
                                        setTimeout(() => setCopiedKycKey(''), 2000);
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700 shrink-0"
                                >
                                    {copiedKycKey === item.key ? 'Copied!' : 'Copy'}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* OPTIONS GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                
                {/* OPTION 1: SMART QR */}
                <div className={`bg-white rounded-[2rem] p-8 border-2 transition-all flex flex-col ${!isConnected && !hasCustomRequest ? 'border-slate-300 shadow-xl relative overflow-hidden' : 'border-slate-100 shadow-sm opacity-80 hover:opacity-100'}`}>
                    {!isConnected && !hasCustomRequest && <div className="absolute top-0 right-0 bg-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-bl-xl">Currently Active</div>}
                    
                    <div className="flex-1">
                        <div className="w-14 h-14 bg-slate-50 text-slate-600 rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-inner border border-slate-200">📱</div>
                        <h3 className="text-2xl font-black text-slate-900">Standard Manual QR</h3>
                        <p className="text-slate-500 mt-2 mb-6 font-medium text-sm leading-relaxed">
                            The default system suitable for institutions with low transaction volumes. It displays a dynamic UPI code to parents but requires your staff to manually cross-check bank statements.
                        </p>
                        
                        <div className="space-y-4 mb-8">
                            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">What you get:</h4>
                            <ul className="space-y-2.5">
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500 mt-0.5">✓</span> 0% Platform Integration Fees</li>
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500 mt-0.5">✓</span> Dynamic Amount Embedding to prevent parent typing errors</li>
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-700"><span className="text-emerald-500 mt-0.5">✓</span> Direct-to-Bank UPI Settlement</li>
                            </ul>
                            
                            <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest mt-6">Limitations:</h4>
                            <ul className="space-y-2.5">
                                <li className="flex items-start gap-3 text-sm font-bold text-amber-700"><span className="text-amber-500 mt-0.5">⚠</span> <span className="leading-tight">Requires your admin staff to manually approve every single digital receipt.</span></li>
                                <li className="flex items-start gap-3 text-sm font-bold text-amber-700"><span className="text-amber-500 mt-0.5">⚠</span> <span className="leading-tight">Parents can only pay via UPI applications.</span></li>
                            </ul>
                        </div>
                    </div>
                    
                    {!isConnected && !hasCustomRequest ? (
                        <div className="w-full py-4 text-center bg-slate-50 text-slate-500 font-black rounded-xl border border-slate-200 mt-auto">Active Default System</div>
                    ) : (
                        <button disabled className="w-full py-4 bg-slate-50 text-slate-400 font-black rounded-xl cursor-not-allowed mt-auto">Revert to Manual (Disabled)</button>
                    )}
                </div>

                {/* OPTION 2: CFAC AUTOMATED GATEWAY */}
                <div className={`bg-white rounded-[2rem] p-8 border-2 transition-all flex flex-col ${isConnected ? 'border-emerald-500 shadow-xl shadow-emerald-900/5 relative overflow-hidden' : 'border-blue-500 shadow-2xl shadow-blue-900/10 relative overflow-hidden'}`}>
                    {!isConnected && <div className="absolute top-0 right-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-bl-xl shadow-sm">Highly Recommended</div>}
                    
                    <div className="flex-1">
                        <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-3xl mb-6 shadow-inner border border-blue-100">⚡</div>
                        <h3 className="text-2xl font-black text-slate-900">CFAC Smart Automation</h3>
                        <p className="text-slate-500 mt-2 mb-6 font-medium text-sm leading-relaxed">
                            Transform your institution into a fully digital campus. This enterprise-grade integration completely automates your accounting by instantly verifying payments and generating official receipts without human intervention.
                        </p>
                        
                        <div className="space-y-4 mb-8">
                            <h4 className="text-[11px] font-black text-blue-500 uppercase tracking-widest">Premium Features Unlocked:</h4>
                            <ul className="space-y-2.5">
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-800"><span className="text-blue-500 mt-0.5">✦</span> <span className="leading-tight">100% Automated Digital Receipt generation the second a parent pays.</span></li>
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-800"><span className="text-blue-500 mt-0.5">✦</span> <span className="leading-tight">Parents can pay via Credit/Debit Cards, Netbanking, Digital Wallets, and UPI.</span></li>
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-800"><span className="text-blue-500 mt-0.5">✦</span> <span className="leading-tight">Eliminates the "Risky Payment" blocks often seen in Google Pay/PhonePe.</span></li>
                                <li className="flex items-start gap-3 text-sm font-bold text-slate-800"><span className="text-blue-500 mt-0.5">✦</span> <span className="leading-tight">Frees your administrative staff from manual ledger verification.</span></li>
                            </ul>
                        </div>
                    </div>

                    {!isConnected && (
                        <div className="flex flex-col gap-3 mt-auto">
                            <button 
                                onClick={() => { setConnectionIntent('new'); setShowTermsModal(true); }}
                                className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black rounded-xl shadow-lg shadow-blue-900/20 transition-all active:scale-95"
                            >
                                Activate Automated Gateway
                            </button>
                            <button 
                                onClick={() => { setConnectionIntent('existing'); setShowTermsModal(true); }}
                                className="w-full py-3.5 bg-white border border-slate-300 hover:border-slate-800 text-slate-700 font-bold rounded-xl transition-all active:scale-95 text-sm"
                            >
                                I already have a CFAC-supported Merchant Account
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* OPTION 3: EXTERNAL GATEWAY INTEGRATION */}
            {!isConnected && (
                <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
                    <div>
                        <h4 className="text-lg font-black text-slate-900">Using a different Provider?</h4>
                        <p className="text-sm text-slate-500 font-medium mt-1 max-w-2xl">
                            If your institution already utilizes an established payment gateway (e.g., BillDesk, PayU, CCAvenue) that you wish to integrate into the CFAC ecosystem, you can submit a custom API integration request to our engineering team.
                        </p>
                    </div>
                    <button 
                        onClick={() => setShowCustomGatewayModal(true)}
                        className="w-full md:w-auto px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors shrink-0 text-sm whitespace-nowrap"
                    >
                        Request External Integration
                    </button>
                </div>
            )}


            {/* ========================================================================= */}
            {/* EXTERNAL GATEWAY REQUEST MODAL (FIXED SCROLL)                             */}
            {/* ========================================================================= */}
            {showCustomGatewayModal && (
                <div className="fixed inset-0 z-[100] bg-slate-900/80 overflow-y-auto backdrop-blur-sm">
                    <div className="flex min-h-full items-center justify-center p-4">
                        <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-fade-in flex flex-col">
                            <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                                <h3 className="text-lg font-black text-slate-900">External Integration</h3>
                                <button onClick={() => setShowCustomGatewayModal(false)} className="text-slate-400 hover:text-slate-800 text-2xl font-black">&times;</button>
                            </div>
                            <form onSubmit={submitCustomGatewayRequest} className="p-5 space-y-4 bg-white">
                                <p className="text-sm text-slate-600 mb-2">Please note that custom API integrations require manual review by the CFAC administration.</p>
                                
                                <div>
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1">Gateway Provider Name</label>
                                    <input type="text" required value={customProvider} onChange={(e)=>setCustomProvider(e.target.value)} placeholder="e.g., PayU, CCAvenue, BillDesk" className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50" />
                                </div>
                                <div>
                                    <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-1">Integration Notes (Optional)</label>
                                    <textarea rows="2" value={customNotes} onChange={(e)=>setCustomNotes(e.target.value)} placeholder="Specific details..." className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50"></textarea>
                                </div>
                                <button type="submit" disabled={processing} className="w-full py-3 bg-slate-900 hover:bg-black text-white font-black rounded-xl mt-2 transition-transform active:scale-95 disabled:opacity-50">
                                    {processing ? 'Submitting...' : 'Submit Request'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}


            {/* ========================================================================= */}
            {/* COMPREHENSIVE TERMS MODAL (PERFECT SCROLL & SYNCED PDF TEXT)              */}
            {/* ========================================================================= */}
            {showTermsModal && (
                <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-900/80 backdrop-blur-sm">
                    {/* This flex container forces centering but allows the content to scroll smoothly if tall */}
                    <div className="flex min-h-full items-center justify-center p-4 py-8">
                        <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-fade-in flex flex-col relative">
                            
                            <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-start shrink-0">
                                <div>
                                    <h3 className="text-xl font-black text-slate-900 tracking-tight">Institutional Agreement</h3>
                                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Digital Fee Collection Setup</p>
                                </div>
                                <button onClick={() => setShowTermsModal(false)} className="text-slate-400 hover:text-slate-800 text-2xl font-black leading-none">&times;</button>
                            </div>

                            <div className="p-6 bg-white flex-1 text-slate-700 text-sm leading-relaxed">
                                <p className="font-bold text-slate-800 mb-5 text-sm">To ensure financial security and transparency, {school?.name} must agree to these guidelines.</p>
                                
                                {/* Upfront Top 3 Summarized Points */}
                                <div className="space-y-4">
                                    <div className="flex gap-3 items-start">
                                        <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-black shrink-0 text-xs mt-0.5">1</div>
                                        <div>
                                            <h4 className="font-black text-slate-900 text-sm">Merchant of Record</h4>
                                            <p className="text-xs text-slate-600 mt-1 leading-snug">Your institution is the sole merchant. CFAC operates strictly as an administrative facilitator.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-3 items-start">
                                        <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-black shrink-0 text-xs mt-0.5">2</div>
                                        <div>
                                            <h4 className="font-black text-slate-900 text-sm">Financial Independence</h4>
                                            <p className="text-xs text-slate-600 mt-1 leading-snug">100% of collected tuition is settled directly by the payment processor to your designated bank account.</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-3 items-start">
                                        <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center font-black shrink-0 text-xs mt-0.5">3</div>
                                        <div>
                                            <h4 className="font-black text-slate-900 text-sm">Liability & Refunds</h4>
                                            <p className="text-xs text-slate-600 mt-1 leading-snug">Your institution bears complete responsibility for parent refund requests, disputes, and tax compliances.</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Synced Detailed Terms Expander */}
                                <div className="mt-8 border border-slate-200 rounded-xl overflow-hidden">
                                    <button 
                                        onClick={() => setShowDetailedTerms(!showDetailedTerms)} 
                                        className="w-full flex justify-between items-center p-3 bg-slate-50 hover:bg-slate-100 transition-colors font-bold text-xs text-slate-700"
                                    >
                                        <span>Read Full Comprehensive Terms</span>
                                        <span>{showDetailedTerms ? '▲' : '▼'}</span>
                                    </button>
                                    
                                    {showDetailedTerms && (
                                        <div className="p-5 text-xs text-slate-600 leading-relaxed bg-white border-t border-slate-200 space-y-3">
                                            <p><strong>1. Merchant of Record:</strong> The Institution acts as the sole "Merchant of Record" for all financial transactions. CFAC provides this infrastructure strictly as an administrative facilitator and does not act as a commercial payment aggregator.</p>
                                            
                                            <p><strong>2. Financial Independence:</strong> CFAC does not collect or hold fees. 100% of collected funds are settled directly by the gateway provider into the Institution's registered bank account.</p>
                                            
                                            <p><strong>3. Liability & Refunds:</strong> The Institution retains full and sole liability for managing parent refund requests, chargebacks, dispute resolutions, and all applicable tax compliances.</p>
                                            
                                            <p><strong>4. Setup & Processing Fees:</strong> CFAC charges a one-time integration and administrative setup fee of <strong>₹2,000/-</strong> for enabling this automated gateway. CFAC charges 0% platform transaction fees thereafter. However, standard transaction processing fees (typically around 2%) levied by the third-party payment gateway provider apply directly to the Institution's account.</p>
                                            
                                            <p><strong>5. Data Privacy:</strong> CFAC routes parent financial data securely via encrypted tokenization and does not store raw credit card numbers or banking credentials.</p>
                                            
                                            <p><strong>6. Official Record:</strong> By proceeding, an official PDF copy of these full terms will be permanently dispatched to your registered administration email address.</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-5 bg-slate-50 border-t border-slate-200 shrink-0">
                                <label className="flex items-start gap-3 cursor-pointer mb-5 group">
                                    <div className="mt-0.5 shrink-0">
                                        <input 
                                            type="checkbox" 
                                            checked={hasAgreed} 
                                            onChange={(e) => setHasAgreed(e.target.checked)}
                                            className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                        />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-800 group-hover:text-blue-700 transition-colors leading-tight">I, the authorized representative of {school?.name}, have read and explicitly agree to the CFAC Gateway terms.</p>
                                        <p className="text-[11px] text-slate-500 mt-1">An official PDF copy will be emailed upon acceptance.</p>
                                    </div>
                                </label>

                                <button 
                                    onClick={handleAgreement}
                                    disabled={!hasAgreed || processing}
                                    className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 text-white font-black rounded-xl shadow-md transition-all active:scale-95 text-base flex items-center justify-center gap-2"
                                >
                                    {processing ? (
                                        <><span>⏳</span> Recording Agreement...</>
                                    ) : (
                                        <><span>✍️</span> Agree & Proceed to Gateway</>
                                    )}
                                </button>
                            </div>

                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}