"use client";
import React, { useState, useEffect } from 'react';

export default function GatewayManagement() {
    const [schools, setSchools] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState(null);

    useEffect(() => {
        fetchSchools();
    }, []);

    const fetchSchools = async () => {
        setLoading(true);
        try {
            const res = await fetch('http://localhost:5000/api/schools');
            const data = await res.json();
            
            // Process the raw features_config string into objects for easier filtering
            const processedData = data.map(sch => {
                let features = {};
                try { features = typeof sch.features_config === 'string' ? JSON.parse(sch.features_config) : (sch.features_config || {}); } catch(e){}
                return { ...sch, parsedFeatures: features };
            });
            
            setSchools(processedData);
        } catch (err) {
            console.error("Failed to load gateway data.");
        } finally {
            setLoading(false);
        }
    };

    const updateCustomGatewayStatus = async (school, newStatus) => {
        setProcessingId(school.id);
        const updatedFeatures = {
            ...school.parsedFeatures,
            custom_gateway_request: {
                ...school.parsedFeatures.custom_gateway_request,
                status: newStatus
            }
        };

        try {
            await fetch(`http://localhost:5000/api/schools/${school.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...school, features_config: JSON.stringify(updatedFeatures) })
            });
            fetchSchools();
        } catch (err) {
            alert("Failed to update status.");
        } finally {
            setProcessingId(null);
        }
    };

    const revokeRazorpayAccess = async (school) => {
        if (!window.confirm(`Are you sure you want to disconnect Razorpay for ${school.name}? This will instantly stop automated payments.`)) return;
        
        setProcessingId(school.id);
        try {
            await fetch(`http://localhost:5000/api/schools/${school.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...school, razorpay_key: null }) // Clears the key
            });
            fetchSchools();
        } catch (err) {
            alert("Failed to revoke access.");
        } finally {
            setProcessingId(null);
        }
    };

    if (loading) return <div className="flex h-64 items-center justify-center text-slate-400 font-black tracking-widest uppercase animate-pulse text-sm">Syncing Gateway Data...</div>;

    // Filter Data into Categories
    const customRequests = schools.filter(s => s.parsedFeatures.custom_gateway_request && s.parsedFeatures.custom_gateway_request.status === 'Pending Review');
    const activeGateways = schools.filter(s => s.razorpay_key);
    const agreementsSigned = schools.filter(s => s.parsedFeatures.gateway_terms_agreed === true && !s.razorpay_key && !s.parsedFeatures.custom_gateway_request?.provider);

    return (
        <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-12 font-sans">
            
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 p-8 md:p-10 rounded-3xl shadow-lg text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full transform translate-x-1/3 -translate-y-1/3"></div>
                <div className="relative z-10">
                    <p className="text-emerald-400 font-black uppercase tracking-widest text-xs mb-2">CFAC HQ Control</p>
                    <h2 className="text-3xl font-black tracking-tight">Gateway Management</h2>
                    <p className="text-slate-300 mt-2 font-medium">Monitor legal agreements, approve custom API integrations, and manage active Razorpay connections across all branches.</p>
                </div>
            </div>

            {/* 1. PENDING CUSTOM REQUESTS */}
            <div>
                <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-3">
                    <span className="bg-amber-100 text-amber-600 p-1.5 rounded-lg text-xl shadow-sm">⏳</span> Custom Integration Requests
                </h3>
                {customRequests.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 font-bold">No pending custom gateway requests.</div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {customRequests.map(school => (
                            <div key={school.id} className="bg-white border-2 border-amber-300 rounded-3xl p-6 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 right-0 bg-amber-500 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-bl-xl shadow-sm">Action Required</div>
                                
                                <div className="mb-5">
                                    <h4 className="text-lg font-black text-slate-900 truncate">{school.name}</h4>
                                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{school.code}</p>
                                </div>
                                
                                <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl mb-5">
                                    <p className="text-[10px] text-amber-600 font-black uppercase tracking-widest mb-1">Requested Provider</p>
                                    <p className="font-black text-slate-800 text-lg">{school.parsedFeatures.custom_gateway_request.provider}</p>
                                    {school.parsedFeatures.custom_gateway_request.notes && (
                                        <p className="text-sm text-slate-600 mt-2 italic border-t border-amber-200 pt-2">"{school.parsedFeatures.custom_gateway_request.notes}"</p>
                                    )}
                                </div>

                                <div className="flex gap-3">
                                    <button 
                                        onClick={() => updateCustomGatewayStatus(school, 'Approved & Active')}
                                        disabled={processingId === school.id}
                                        className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black py-3 rounded-xl transition-all shadow-sm disabled:opacity-50"
                                    >
                                        Approve Access
                                    </button>
                                    <button 
                                        onClick={() => updateCustomGatewayStatus(school, 'Rejected')}
                                        disabled={processingId === school.id}
                                        className="flex-1 bg-slate-100 hover:bg-red-50 text-slate-600 hover:text-red-600 font-black py-3 rounded-xl transition-all shadow-sm border border-slate-200 disabled:opacity-50"
                                    >
                                        Reject
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* 2. ACTIVE GATEWAYS */}
            <div>
                <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-3">
                    <span className="bg-emerald-100 text-emerald-600 p-1.5 rounded-lg text-xl shadow-sm">⚡</span> Active Automated Gateways
                </h3>
                {activeGateways.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 font-bold">No schools are currently connected to Razorpay.</div>
                ) : (
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse whitespace-nowrap">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200">
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Institution</th>
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Signed By</th>
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Connection</th>
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {activeGateways.map(school => (
                                        <tr key={school.id} className="border-b border-slate-100 hover:bg-slate-50">
                                            <td className="p-4">
                                                <p className="font-bold text-slate-900">{school.name}</p>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{school.code}</p>
                                            </td>
                                            <td className="p-4">
                                                <p className="font-bold text-slate-700">{school.principal_name}</p>
                                                <p className="text-xs text-slate-400">{new Date(school.parsedFeatures.gateway_terms_timestamp).toLocaleDateString('en-IN')}</p>
                                            </td>
                                            <td className="p-4">
                                                <span className="bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-wider shadow-sm flex items-center w-max gap-1">
                                                    ✓ Securely Linked
                                                </span>
                                            </td>
                                            <td className="p-4 text-right">
                                                <button 
                                                    onClick={() => revokeRazorpayAccess(school)}
                                                    disabled={processingId === school.id}
                                                    className="bg-white border border-red-200 text-red-600 font-bold text-xs px-4 py-2 rounded-lg hover:bg-red-50 transition-colors shadow-sm disabled:opacity-50"
                                                >
                                                    Revoke Access
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* 3. SIGNED AGREEMENTS (NOT CONNECTED YET) */}
            <div>
                <h3 className="text-lg font-black text-slate-800 uppercase tracking-widest mb-4 flex items-center gap-3">
                    <span className="bg-blue-100 text-blue-600 p-1.5 rounded-lg text-xl shadow-sm">✍️</span> Agreements Signed (Pending Connection)
                </h3>
                {agreementsSigned.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-3xl p-8 text-center text-slate-400 font-bold">All signed schools are connected.</div>
                ) : (
                    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse whitespace-nowrap">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200">
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Institution</th>
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Signed By</th>
                                        <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-widest">Agreement Time</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {agreementsSigned.map(school => (
                                        <tr key={school.id} className="border-b border-slate-100">
                                            <td className="p-4">
                                                <p className="font-bold text-slate-900">{school.name}</p>
                                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{school.code}</p>
                                            </td>
                                            <td className="p-4 font-bold text-slate-700">{school.principal_name}</td>
                                            <td className="p-4 text-sm text-slate-500">{new Date(school.parsedFeatures.gateway_terms_timestamp).toLocaleString('en-IN')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

        </div>
    );
}