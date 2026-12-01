"use client";
import React, { useState, useEffect } from 'react';
import { Loader2, ArrowRight, CheckCircle } from 'lucide-react';
import NovaMsgCfacPage from './NovaMsgCfacPage'; 

export default function WhatsAppPortalGateway() {
    const [school, setSchool] = useState(null);
    const [status, setStatus] = useState('loading'); 
    const [ssoUrl, setSsoUrl] = useState('');

    useEffect(() => {
        const fetchLiveStatus = async () => {
            const stored = localStorage.getItem('cfac_school_admin');
            if (!stored) {
                setStatus('none');
                return;
            }

            const parsed = JSON.parse(stored);
            setSchool(parsed);

            try {
                // Fetch using environment variable
                const res = await fetch(`${process.env.NEXT_PUBLIC_CFAC_API}/schools/code/${parsed.code}`);
                if (!res.ok) throw new Error("Failed to fetch");
                
                const schoolData = await res.json();
                
                let liveFeatures = {};
                try {
                    liveFeatures = typeof schoolData.features_config === 'string' 
                        ? JSON.parse(schoolData.features_config) 
                        : (schoolData.features_config || {});
                } catch(e) {}

                const currentStatus = liveFeatures.whatsapp_status;
                
                if (currentStatus === 'active') {
                    // DYNAMIC URL HANDLING: Local PC vs Live cPanel
                    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
                    const novaBaseUrl = isLocal
                        ? (process.env.NEXT_PUBLIC_NOVAMSG_URL?.includes('localhost') ? process.env.NEXT_PUBLIC_NOVAMSG_URL : 'http://localhost:3000')
                        : 'https://novamsg.cfac.in';
                    const tenantId = liveFeatures.whatsapp_config?.nova_tenant_id;
                    const finalSsoUrl = `${novaBaseUrl}/sso?tenant=${tenantId}`;
                    
                    setSsoUrl(finalSsoUrl);
                    setStatus('active');
                    
                    // Automatically redirect them so they don't even have to click
                    setTimeout(() => {
                        window.location.href = finalSsoUrl;
                    }, 1500);

                } else if (currentStatus === 'pending') {
                    setStatus('pending');
                } else {
                    setStatus('none');
                }
            } catch (error) {
                console.error("Failed to fetch live school status", error);
                setStatus('none');
            }
        };

        fetchLiveStatus();
    }, []);

    const handleApply = async () => {
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_CFAC_API}/schools/apply-whatsapp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ schoolCode: school.code, email: school.contact_email })
            });

            if (!response.ok) throw new Error("API Failed");
            setStatus('pending');
            
        } catch (error) {
            alert("Unable to process request.");
        }
    };

    if (status === 'loading') {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center">
                <Loader2 className="mb-4 h-8 w-8 animate-spin text-emerald-600" />
                <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Checking Workspace Status...</p>
            </div>
        );
    }

    // BYPASS LANDING PAGE: If active, show a clean redirect screen instead of the promo page
    if (status === 'active') {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center text-center px-4">
                <div className="mb-6 h-20 w-20 rounded-full bg-emerald-100 flex items-center justify-center shadow-inner">
                    <CheckCircle className="h-10 w-10 text-emerald-600" />
                </div>
                <h2 className="mb-2 text-3xl font-extrabold tracking-tight text-slate-800">Workspace Active</h2>
                <p className="mb-8 max-w-md text-slate-500">
                    Your NovaMsg environment is ready. We are securely transferring you to your communication dashboard...
                </p>
                <a 
                    href={ssoUrl}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 py-4 text-sm font-bold text-white shadow-xl hover:-translate-y-0.5 hover:bg-black transition-all"
                >
                    Enter Workspace Manually <ArrowRight className="h-4 w-4" />
                </a>
            </div>
        );
    }

    // IF PENDING OR NONE: Show the normal promotional landing page
    return (
        <NovaMsgCfacPage 
            onApply={handleApply}
            applicationPending={status === 'pending'}
            applicationActive={false} // Will never be true here anymore due to the early return above
            schoolName={school?.name} 
            schoolLogo={school?.logo_url ? `${process.env.NEXT_PUBLIC_CFAC_API}${school.logo_url}` : undefined}
            workspaceUrl={ssoUrl}
        />
    );
}