"use client";
import React, { useState, useEffect } from 'react';
import { Building, Mail, Phone, Clock, CheckCircle, Loader2, MessageSquare } from 'lucide-react';

export default function PendingWhatsAppRequests() {
    const [requests, setRequests] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [processingCode, setProcessingCode] = useState(null);

    // Fetch pending requests on mount
    useEffect(() => {
        fetchPendingRequests();
    }, []);

    const fetchPendingRequests = async () => {
        setIsLoading(true);
        try {
            // FIX 1: Point to the correct pending apps endpoint using the env variable
            const res = await fetch(`${process.env.NEXT_PUBLIC_CFAC_API}/admin/pending-whatsapp-apps`);
            if (res.ok) {
                const data = await res.json();
                setRequests(data);
            }
        } catch (error) {
            console.error("Failed to fetch pending requests:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async (schoolCode, schoolName) => {
        if (!confirm(`Are you sure you want to activate the WhatsApp Workspace for ${schoolName}?`)) return;
        
        setProcessingCode(schoolCode);
        
        try {
            // FIX 2: Use the environment variable for the approval PUT request
            const res = await fetch(`${process.env.NEXT_PUBLIC_CFAC_API}/schools/${schoolCode}/approve-whatsapp`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    waba_id: null, // Will be populated later by the school via Meta Embedded Signup
                    phone_number_id: null,
                    allocated_credits: 100 // Starting free credits
                })
            });

            if (!res.ok) throw new Error("Approval failed");

            // Remove the approved school from the local state list immediately
            setRequests(prev => prev.filter(req => req.code !== schoolCode));
            alert(`${schoolName} has been successfully activated!`);

        } catch (error) {
            alert("An error occurred while approving the workspace.");
            console.error(error);
        } finally {
            setProcessingCode(null);
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-6xl mx-auto text-slate-900 font-sans">
            <div className="mb-8">
                <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-3">
                    <MessageSquare className="h-6 w-6 text-emerald-600" />
                    NovaMsg Activation Requests
                </h1>
                <p className="text-slate-500 text-sm mt-1">
                    Review and approve schools requesting access to the WhatsApp API integration.
                </p>
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                    <Loader2 className="h-8 w-8 animate-spin mb-4 text-emerald-500" />
                    <p className="text-sm font-semibold tracking-wide uppercase">Fetching Queue...</p>
                </div>
            ) : requests.length === 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center">
                    <div className="h-16 w-16 bg-white rounded-full flex items-center justify-center shadow-sm border border-slate-100 mb-4">
                        <CheckCircle className="h-8 w-8 text-emerald-500" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">All caught up!</h3>
                    <p className="text-slate-500 mt-1 text-sm">There are no pending WhatsApp activation requests at the moment.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {requests.map((school) => (
                        <div key={school.code} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
                            
                            <div className="flex items-start justify-between mb-4 border-b border-slate-100 pb-4">
                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider flex items-center gap-1.5">
                                            <Clock className="h-3 w-3" /> Pending Review
                                        </span>
                                    </div>
                                    <h2 className="text-xl font-bold text-slate-800 leading-tight">{school.name}</h2>
                                    <p className="text-xs text-slate-500 font-mono mt-1">ID: {school.code}</p>
                                </div>
                            </div>

                            <div className="space-y-3 mb-6">
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Building className="h-4 w-4 text-slate-400 shrink-0" />
                                    <span className="truncate">{school.city}, {school.state}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                                    <span className="truncate">{school.contact_email || 'No email provided'}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-slate-600">
                                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                                    <span className="truncate">{school.contact_phone || 'No phone provided'}</span>
                                </div>
                            </div>

                            <button 
                                onClick={() => handleApprove(school.code, school.name)}
                                disabled={processingCode === school.code}
                                className={`w-full py-3 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                                    processingCode === school.code 
                                    ? 'bg-emerald-100 text-emerald-500 cursor-not-allowed' 
                                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20 active:scale-[0.98]'
                                }`}
                            >
                                {processingCode === school.code ? (
                                    <><Loader2 className="h-4 w-4 animate-spin" /> Activating Workspace...</>
                                ) : (
                                    <><CheckCircle className="h-4 w-4" /> Approve & Activate</>
                                )}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}