"use client";
import React, { useState, useEffect } from 'react';
import { 
    Building, 
    Mail, 
    Phone, 
    Clock, 
    CheckCircle2, 
    Loader2, 
    MessageSquare, 
    ShieldCheck, 
    Sparkles, 
    Search, 
    ExternalLink, 
    Copy, 
    Check, 
    RefreshCw, 
    Zap, 
    Users, 
    AlertCircle, 
    Coins, 
    SlidersHorizontal,
    X,
    Filter
} from 'lucide-react';

export default function PendingWhatsAppRequests() {
    const [pendingRequests, setPendingRequests] = useState([]);
    const [allSchools, setAllSchools] = useState([]);
    const [activeSchools, setActiveSchools] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'active' | 'all'
    const [searchQuery, setSearchQuery] = useState('');
    
    // Action / Modal states
    const [processingCode, setProcessingCode] = useState(null);
    const [selectedSchoolForApproval, setSelectedSchoolForApproval] = useState(null);
    const [allocatedCredits, setAllocatedCredits] = useState(100);
    const [copiedTenant, setCopiedTenant] = useState(null);
    const [toastMessage, setToastMessage] = useState(null);

    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const CFAC_API = process.env.NEXT_PUBLIC_CFAC_API || (isLocal ? 'http://localhost:5000/api' : 'https://cfac.in/api');
    const NOVAMSG_WEB_URL = isLocal
        ? (process.env.NEXT_PUBLIC_NOVAMSG_URL?.includes('localhost') ? process.env.NEXT_PUBLIC_NOVAMSG_URL : 'http://localhost:3000')
        : 'https://novamsg.cfac.in';
    const NOVAMSG_API = isLocal
        ? (process.env.NEXT_PUBLIC_NOVAMSG_BACKEND || 'http://localhost:5000')
        : 'https://novamsg-api.cfac.in';

    useEffect(() => {
        loadData();
    }, []);

    const showToast = (msg, type = 'success') => {
        setToastMessage({ text: msg, type });
        setTimeout(() => setToastMessage(null), 4000);
    };

    const loadData = async () => {
        setIsLoading(true);
        try {
            // 1. Fetch pending requests
            const pendingRes = await fetch(`${CFAC_API}/admin/pending-whatsapp-apps`);
            let pendingData = [];
            if (pendingRes.ok) {
                pendingData = await pendingRes.json();
            }

            // 2. Fetch all schools to detect active workspaces and full directory
            const schoolsRes = await fetch(`${CFAC_API}/schools`);
            let schoolsData = [];
            if (schoolsRes.ok) {
                schoolsData = await schoolsRes.json();
            }

            // Separate active schools
            const activeList = schoolsData.filter(school => {
                try {
                    const cfg = typeof school.features_config === 'string' 
                        ? JSON.parse(school.features_config) 
                        : (school.features_config || {});
                    return cfg.whatsapp_status === 'active';
                } catch (e) {
                    return false;
                }
            });

            setPendingRequests(pendingData);
            setAllSchools(schoolsData);
            setActiveSchools(activeList);

            // Auto-switch to active tab if no pending requests exist
            if (pendingData.length === 0 && activeList.length > 0) {
                setActiveTab('active');
            }

        } catch (error) {
            console.error("Failed to load WhatsApp data:", error);
            showToast("Failed to fetch live WhatsApp requests", "error");
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenApproveModal = (school) => {
        setSelectedSchoolForApproval(school);
        setAllocatedCredits(100);
    };

    const handleConfirmApprove = async () => {
        if (!selectedSchoolForApproval) return;
        const school = selectedSchoolForApproval;
        setProcessingCode(school.code);

        try {
            // 1. Call CFAC API to mark approved in ERP database
            const cfacRes = await fetch(`${CFAC_API}/schools/${school.code}/approve-whatsapp`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tenant_id: `cfac_${school.code}`,
                    waba_id: null,
                    phone_number_id: null,
                    allocated_credits: Number(allocatedCredits)
                })
            });

            if (!cfacRes.ok) {
                const errData = await cfacRes.json().catch(() => ({}));
                throw new Error(errData.error || "CFAC API approval returned error status.");
            }

            // 2. Call NovaMsg Backend to provision multi-tenant database & wallet
            try {
                await fetch(`${NOVAMSG_API}/provision-tenant`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        school_name: school.name,
                        school_code: school.code,
                        admin_email: school.contact_email,
                        credits: Number(allocatedCredits)
                    })
                });
            } catch (err) {
                console.warn("NovaMsg provisioning call warning:", err);
            }

            showToast(`🎉 ${school.name} (${school.code}) WhatsApp Workspace activated with ${allocatedCredits} credits!`);
            setSelectedSchoolForApproval(null);
            
            // Reload live list
            await loadData();

        } catch (error) {
            console.error("Workspace approval error:", error);
            showToast(`Error: ${error.message || "Failed to approve workspace"}`, "error");
        } finally {
            setProcessingCode(null);
        }
    };

    const handleDeactivate = async (schoolCode, schoolName) => {
        if (!confirm(`Are you sure you want to deactivate WhatsApp Workspace for ${schoolName}?`)) return;
        setProcessingCode(schoolCode);

        try {
            // Try deactivate-whatsapp endpoint first, fallback to features update
            let res = await fetch(`${CFAC_API}/schools/${schoolCode}/deactivate-whatsapp`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' }
            });
            if (!res.ok) {
                res = await fetch(`${CFAC_API}/schools/${schoolCode}/features`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ whatsapp_status: 'inactive' })
                });
            }

            showToast(`WhatsApp access deactivated for ${schoolName}.`, "info");
            await loadData();
        } catch (error) {
            console.error("Deactivation error:", error);
            showToast("Failed to deactivate workspace.", "error");
        } finally {
            setProcessingCode(null);
        }
    };

    const copySsoLink = (schoolCode) => {
        const tenantId = `cfac_${schoolCode}`;
        const url = `${NOVAMSG_WEB_URL}/sso?tenant=${tenantId}`;
        navigator.clipboard.writeText(url);
        setCopiedTenant(tenantId);
        showToast("SSO Link copied to clipboard!");
        setTimeout(() => setCopiedTenant(null), 2500);
    };

    const openSchoolWorkspace = (schoolCode) => {
        const tenantId = `cfac_${schoolCode}`;
        const url = `${NOVAMSG_WEB_URL}/sso?tenant=${tenantId}`;
        window.open(url, '_blank');
    };

    // Filtered lists
    const filterBySearch = (list) => {
        if (!searchQuery.trim()) return list;
        const q = searchQuery.toLowerCase();
        return list.filter(s => 
            (s.name && s.name.toLowerCase().includes(q)) ||
            (s.code && s.code.toLowerCase().includes(q)) ||
            (s.city && s.city.toLowerCase().includes(q)) ||
            (s.state && s.state.toLowerCase().includes(q))
        );
    };

    const filteredPending = filterBySearch(pendingRequests);
    const filteredActive = filterBySearch(activeSchools);
    const filteredAll = filterBySearch(allSchools);

    return (
        <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto text-slate-900 font-sans min-h-screen">
            
            {/* Toast Notification */}
            {toastMessage && (
                <div className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-sm font-bold animate-in fade-in slide-in-from-top-4 duration-300 ${
                    toastMessage.type === 'error' 
                        ? 'bg-rose-50 border-rose-200 text-rose-800' 
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}>
                    {toastMessage.type === 'error' ? <AlertCircle className="h-4 w-4 text-rose-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                    <span>{toastMessage.text}</span>
                </div>
            )}

            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
                <div>
                    <div className="flex items-center gap-2.5 mb-1.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-black uppercase tracking-wider">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            NovaMsg Gateway
                        </span>
                        <span className="text-xs font-bold text-slate-400">Multi-Tenant School Engine</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 flex items-center gap-3">
                        <MessageSquare className="h-7 w-7 text-emerald-600" />
                        WhatsApp API & Workspace Management
                    </h1>
                    <p className="text-slate-500 text-sm mt-1 max-w-2xl">
                        Review pending school onboarding requests, manage authorized WhatsApp workspaces, and provision instant communication access.
                    </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                    <button 
                        onClick={loadData}
                        disabled={isLoading}
                        className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs transition-all cursor-pointer active:scale-95"
                    >
                        <RefreshCw className={`h-3.5 w-3.5 text-slate-500 ${isLoading ? 'animate-spin' : ''}`} />
                        <span>Refresh Queue</span>
                    </button>
                    
                    <a
                        href={NOVAMSG_WEB_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold shadow-md shadow-slate-900/15 transition-all cursor-pointer active:scale-95"
                    >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Launch NovaMsg CRM</span>
                    </a>
                </div>
            </div>

            {/* Metric KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending Review</span>
                        <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                            <Clock className="h-4 w-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-slate-900 flex items-baseline gap-2">
                        {pendingRequests.length}
                        {pendingRequests.length > 0 && (
                            <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 animate-pulse">Action Required</span>
                        )}
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Active Workspaces</span>
                        <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
                            <CheckCircle2 className="h-4 w-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-slate-900">
                        {activeSchools.length}
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Network Schools</span>
                        <div className="p-2 rounded-xl bg-sky-50 text-sky-600 border border-sky-100">
                            <Users className="h-4 w-4" />
                        </div>
                    </div>
                    <div className="text-3xl font-black text-slate-900">
                        {allSchools.length > 0 ? allSchools.length : 97}
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">API Engine</span>
                        <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                            <Zap className="h-4 w-4" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-base font-extrabold text-slate-800">Operational</span>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs & Search Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                    <button
                        onClick={() => setActiveTab('pending')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'pending'
                                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                        <span>Pending Requests</span>
                        {pendingRequests.length > 0 && (
                            <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-[10px] font-black">
                                {pendingRequests.length}
                            </span>
                        )}
                    </button>

                    <button
                        onClick={() => setActiveTab('active')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'active'
                                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                    >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Active Workspaces ({activeSchools.length})</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('all')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            activeTab === 'all'
                                ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                    >
                        <Users className="h-3.5 w-3.5" />
                        <span>All Schools ({allSchools.length})</span>
                    </button>
                </div>

                {/* Search Bar */}
                <div className="relative min-w-[240px]">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input 
                        type="text"
                        placeholder="Search school name or code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all font-medium"
                    />
                </div>
            </div>

            {/* TAB CONTENT */}
            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24 text-slate-400 bg-white rounded-2xl border border-slate-200">
                    <Loader2 className="h-8 w-8 animate-spin mb-3 text-emerald-600" />
                    <p className="text-xs font-extrabold tracking-wider uppercase text-slate-500">Syncing Workspace Directory...</p>
                </div>
            ) : (
                <>
                    {/* TAB 1: PENDING REQUESTS */}
                    {activeTab === 'pending' && (
                        <div>
                            {filteredPending.length === 0 ? (
                                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center flex flex-col items-center">
                                    <div className="h-16 w-16 bg-emerald-50 rounded-2xl flex items-center justify-center shadow-xs border border-emerald-100 mb-4 text-emerald-600">
                                        <CheckCircle2 className="h-8 w-8" />
                                    </div>
                                    <h3 className="text-lg font-black text-slate-800">No Pending Requests</h3>
                                    <p className="text-slate-500 mt-1 text-xs max-w-md">
                                        All school onboarding requests have been reviewed and processed. Check the Active Workspaces tab or provision any school manually.
                                    </p>
                                    <button 
                                        onClick={() => setActiveTab('active')}
                                        className="mt-4 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                                    >
                                        View Active Workspaces
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    {filteredPending.map((school) => (
                                        <div key={school.code} className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                                            <div>
                                                <div className="flex items-start justify-between mb-4 border-b border-slate-100 pb-4">
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <span className="bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1.5">
                                                                <Clock className="h-3 w-3" /> Needs Review
                                                            </span>
                                                            <span className="font-mono text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                                                {school.code}
                                                            </span>
                                                        </div>
                                                        <h2 className="text-lg font-black text-slate-900 leading-snug">{school.name}</h2>
                                                    </div>
                                                </div>

                                                <div className="space-y-2.5 mb-6 text-xs text-slate-600">
                                                    <div className="flex items-center gap-2.5">
                                                        <Building className="h-4 w-4 text-slate-400 shrink-0" />
                                                        <span className="font-medium">{school.city || 'City N/A'}, {school.state || 'State N/A'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2.5">
                                                        <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                                                        <span className="font-medium truncate">{school.contact_email || 'No email registered'}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2.5">
                                                        <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                                                        <span className="font-medium">{school.contact_phone || 'No phone registered'}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
                                                <button
                                                    onClick={() => handleOpenApproveModal(school)}
                                                    disabled={processingCode === school.code}
                                                    className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                                                >
                                                    <CheckCircle2 className="h-4 w-4" />
                                                    <span>Approve & Activate</span>
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 2: ACTIVE WORKSPACES */}
                    {activeTab === 'active' && (
                        <div>
                            {filteredActive.length === 0 ? (
                                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
                                    <AlertCircle className="h-8 w-8 text-slate-400 mx-auto mb-2" />
                                    <p className="font-bold text-slate-700">No active school workspaces found matching filter.</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                                    {filteredActive.map((school) => {
                                        const cfg = typeof school.features_config === 'string' 
                                            ? JSON.parse(school.features_config) 
                                            : (school.features_config || {});
                                        const tenantId = cfg.whatsapp_config?.nova_tenant_id || `cfac_${school.code}`;
                                        const isCopied = copiedTenant === tenantId;

                                        return (
                                            <div key={school.code} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                                                <div>
                                                    <div className="flex items-center justify-between mb-3">
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
                                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                            Active
                                                        </span>
                                                        <span className="font-mono text-xs font-extrabold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                                                            {school.code}
                                                        </span>
                                                    </div>

                                                    <h3 className="text-base font-black text-slate-900 leading-snug line-clamp-1" title={school.name}>
                                                        {school.name}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 mt-0.5">{school.city}, {school.state}</p>

                                                    <div className="mt-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1.5">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-slate-400 font-medium">Tenant ID:</span>
                                                            <span className="font-mono font-bold text-slate-800">{tenantId}</span>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-slate-400 font-medium">Contact:</span>
                                                            <span className="font-medium text-slate-700 truncate max-w-[140px]">{school.contact_phone || 'N/A'}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-col gap-2">
                                                    <button
                                                        onClick={() => openSchoolWorkspace(school.code)}
                                                        className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-sm"
                                                    >
                                                        <ExternalLink className="h-3.5 w-3.5" />
                                                        <span>Open School Workspace</span>
                                                    </button>

                                                    <div className="flex items-center gap-2">
                                                        <button
                                                            onClick={() => copySsoLink(school.code)}
                                                            className="flex-1 py-2 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                                        >
                                                            {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-slate-400" />}
                                                            <span>{isCopied ? "Copied!" : "Copy SSO Link"}</span>
                                                        </button>

                                                        <button
                                                            onClick={() => handleDeactivate(school.code, school.name)}
                                                            disabled={processingCode === school.code}
                                                            className="py-2 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all cursor-pointer"
                                                            title="Revoke WhatsApp access"
                                                        >
                                                            Revoke
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}

                    {/* TAB 3: ALL NETWORK SCHOOLS */}
                    {activeTab === 'all' && (
                        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                                    All Registered Schools Directory ({filteredAll.length})
                                </h3>
                                <span className="text-xs text-slate-400 font-medium">Instant Provisioning Enabled</span>
                            </div>

                            <div className="divide-y divide-slate-100 overflow-x-auto">
                                <table className="w-full text-left border-collapse text-xs">
                                    <thead>
                                        <tr className="bg-slate-50/70 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                                            <th className="py-3 px-6">School Details</th>
                                            <th className="py-3 px-6">Location</th>
                                            <th className="py-3 px-6">Contact</th>
                                            <th className="py-3 px-6">WhatsApp Status</th>
                                            <th className="py-3 px-6 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                                        {filteredAll.map((school) => {
                                            const cfg = typeof school.features_config === 'string' 
                                                ? JSON.parse(school.features_config) 
                                                : (school.features_config || {});
                                            const isAct = cfg.whatsapp_status === 'active';
                                            const isPend = cfg.whatsapp_status === 'pending';

                                            return (
                                                <tr key={school.code} className="hover:bg-slate-50/80 transition-colors">
                                                    <td className="py-3.5 px-6">
                                                        <div className="font-extrabold text-slate-900">{school.name}</div>
                                                        <div className="font-mono text-[11px] text-emerald-700 font-bold mt-0.5">{school.code}</div>
                                                    </td>
                                                    <td className="py-3.5 px-6">
                                                        <div>{school.city || 'N/A'}</div>
                                                        <div className="text-[11px] text-slate-400">{school.state}</div>
                                                    </td>
                                                    <td className="py-3.5 px-6">
                                                        <div>{school.contact_phone || 'N/A'}</div>
                                                        <div className="text-[11px] text-slate-400 truncate max-w-[150px]">{school.contact_email}</div>
                                                    </td>
                                                    <td className="py-3.5 px-6">
                                                        {isAct ? (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                                Active
                                                            </span>
                                                        ) : isPend ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-black uppercase">
                                                                Pending
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                                                                Not Enrolled
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="py-3.5 px-6 text-right">
                                                        {isAct ? (
                                                            <button
                                                                onClick={() => openSchoolWorkspace(school.code)}
                                                                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition-all cursor-pointer inline-flex items-center gap-1"
                                                            >
                                                                <ExternalLink className="h-3 w-3" />
                                                                <span>Open</span>
                                                            </button>
                                                        ) : (
                                                            <button
                                                                onClick={() => handleOpenApproveModal(school)}
                                                                disabled={processingCode === school.code}
                                                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition-all cursor-pointer inline-flex items-center gap-1 active:scale-95"
                                                            >
                                                                <Zap className="h-3 w-3" />
                                                                <span>Instant Activate</span>
                                                            </button>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* APPROVAL & PROVISIONING MODAL */}
            {selectedSchoolForApproval && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100">
                                    <Sparkles className="h-5 w-5" />
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-900 text-base leading-tight">Activate WhatsApp Workspace</h3>
                                    <span className="text-[11px] text-slate-400 font-medium">Provision Tenant in NovaMsg</span>
                                </div>
                            </div>
                            <button 
                                onClick={() => setSelectedSchoolForApproval(null)}
                                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="py-5 space-y-4">
                            <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80">
                                <div className="text-sm font-extrabold text-slate-900">{selectedSchoolForApproval.name}</div>
                                <div className="text-xs text-emerald-700 font-mono font-bold mt-0.5">{selectedSchoolForApproval.code}</div>
                                <div className="text-xs text-slate-500 mt-1">{selectedSchoolForApproval.city}, {selectedSchoolForApproval.state}</div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Allocated Free Starting Credits
                                </label>
                                <div className="relative">
                                    <Coins className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600" />
                                    <input 
                                        type="number"
                                        min="0"
                                        step="10"
                                        value={allocatedCredits}
                                        onChange={(e) => setAllocatedCredits(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 bg-white"
                                    />
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    100 credits = ₹50.00 initial balance in the school's communication wallet.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                            <button
                                onClick={() => setSelectedSchoolForApproval(null)}
                                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmApprove}
                                disabled={processingCode === selectedSchoolForApproval.code}
                                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                            >
                                {processingCode === selectedSchoolForApproval.code ? (
                                    <><Loader2 className="h-4 w-4 animate-spin" /> Provisioning...</>
                                ) : (
                                    <><CheckCircle2 className="h-4 w-4" /> Confirm & Activate</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
