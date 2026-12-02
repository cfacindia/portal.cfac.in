"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaWpforms, FaCheckDouble, FaPlus, FaCogs, FaTrash, FaSave, FaEye, FaCheckCircle, FaTimesCircle, FaCopy, FaExternalLinkAlt, FaTimes } from 'react-icons/fa';

export default function FormsManager() {
    const [activeTab, setActiveTab] = useState('inbox'); 
    
    const [applications, setApplications] = useState([]);
    const [activeForms, setActiveForms] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    const [viewingApp, setViewingApp] = useState(null);
    const [approveSlug, setApproveSlug] = useState('');
    const [isProcessingAction, setIsProcessingAction] = useState(false);
    
    const [walkthroughs, setWalkthroughs] = useState([]);

    // 1. ADDED: termsText to initial state
    const [formConfig, setFormConfig] = useState({
        id: '', title: '', description: '', requiresPayment: false, feeAmount: 0, fields: [], termsText: ''
    });

    async function fetchActiveForms() {
        try {
            const res = await fetch('https://cfac.in/api/forms/schemas');
            if (res.ok) setActiveForms(await res.json());
        } catch (e) {}
    }

    async function fetchApplications() {
        try {
            const res = await fetch('https://cfac.in/api/applications');
            if (res.ok) setApplications(await res.json());
        } catch (e) {}
    }

    async function fetchWalkthroughs() {
        try {
            const res = await fetch('https://cfac.in/api/walkthrough-requests');
            if (res.ok) setWalkthroughs(await res.json());
        } catch (e) { console.error("Failed to fetch walkthroughs", e); }
    }

    useEffect(() => {
        fetchActiveForms();
        fetchApplications();
        fetchWalkthroughs(); 
    }, []);

    const handleWalkthroughStatus = async (id, newStatus) => {
        if (!confirm(`Mark this lead as ${newStatus}?`)) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/walkthrough-requests/${id}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if(res.ok) fetchWalkthroughs();
        } catch (e) { console.error(e); } 
        finally { setIsProcessingAction(false); }
    };

    useEffect(() => {
        if (viewingApp && (viewingApp.type === 'Institution Registration' || viewingApp.type?.includes('Registration'))) {
            const instName = viewingApp.raw_data?.institutionName || viewingApp.raw_data?.['Institution Name'] || viewingApp.applicant || '';
            const suggested = String(instName)
                .toLowerCase()
                .trim()
                .replace(/&/g, ' and ')
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '')
                .slice(0, 60);
            setApproveSlug(suggested);
        } else {
            setApproveSlug('');
        }
    }, [viewingApp]);

    const handleApprove = async (id) => {
        if (!confirm("Approve this application? If it is a School Registration, this will automatically generate their portal credentials, live school website, and email them.")) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/applications/${id}/approve`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ website_slug: approveSlug || undefined })
            });
            const data = await res.json();
            if(data.success) {
                alert(data.message || "Approved Successfully!");
                setViewingApp(null);
                fetchApplications(); 
            } else {
                alert(data.error || "Failed to approve.");
            }
        } catch (e) { alert("Failed to process approval. Check console."); console.error(e); } 
        finally { setIsProcessingAction(false); }
    };

    const handleReject = async (id) => {
        if (!confirm("Are you sure you want to reject this application?")) return;
        setIsProcessingAction(true);
        try {
            const res = await fetch(`https://cfac.in/api/applications/${id}/reject`, { method: 'PUT' });
            if(res.ok) {
                setViewingApp(null);
                fetchApplications();
            }
        } catch (e) {} finally { setIsProcessingAction(false); }
    };

    const addField = () => setFormConfig(prev => ({ ...prev, fields: [...prev.fields, { uid: Date.now(), step: 1, label: '', type: 'text', required: false, options: '' }] }));
    const updateField = (uid, key, value) => setFormConfig(prev => ({ ...prev, fields: prev.fields.map(f => f.uid === uid ? { ...f, [key]: value } : f) }));
    const removeField = (uid) => setFormConfig(prev => ({ ...prev, fields: prev.fields.filter(f => f.uid !== uid) }));

    const saveDynamicForm = async () => {
        if (!formConfig.title || !formConfig.id) return alert("Title and Custom URL Slug are required.");
        setIsLoading(true);
        try {
            const response = await fetch('https://cfac.in/api/forms/schemas/create', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: formConfig.id.toLowerCase().replace(/\s+/g, '-'), 
                    title: formConfig.title, 
                    description: formConfig.description,
                    requires_payment: formConfig.requiresPayment, 
                    fee_amount: formConfig.feeAmount, 
                    // 2. ADDED: Wrapped schema_data to include fields AND termsText
                    schema_data: { 
                        fields: formConfig.fields, 
                        termsText: formConfig.termsText 
                    }
                })
            });
            if (response.ok) {
                alert("Form Deployed Successfully!");
                fetchActiveForms(); setActiveTab('active');
                // Reset state including termsText
                setFormConfig({ id: '', title: '', description: '', requiresPayment: false, feeAmount: 0, fields: [], termsText: '' });
            } else alert("Error saving form. URL Slug might already exist.");
        } catch (error) {} finally { setIsLoading(false); }
    };

    return (
        <div className="p-6 md:p-8 animate-fade-in font-sans relative">
            
            {/* ================= REVIEW MODAL ================= */}
            <AnimatePresence>
                {viewingApp && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
                        <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }} className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                            
                            <div className="bg-slate-50 p-6 border-b border-slate-200 flex justify-between items-center">
                                <div>
                                    <h2 className="text-xl font-black text-slate-800">{viewingApp.type}</h2>
                                    <p className="text-xs font-bold text-slate-500 mt-1 uppercase tracking-widest">{viewingApp.id} • Submitted on {viewingApp.date}</p>
                                </div>
                                <button onClick={() => setViewingApp(null)} className="p-2 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-full transition-colors"><FaTimes className="text-xl" /></button>
                            </div>

                            <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Applicant Name</p>
                                        <p className="font-bold text-slate-800">{viewingApp.applicant}</p>
                                    </div>
                                    <div className="bg-white p-4 rounded-2xl border border-slate-200">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Contact Details</p>
                                        <p className="font-bold text-slate-800">{viewingApp.email}</p>
                                    </div>
									<div className="bg-white p-4 rounded-2xl border border-slate-200">
                                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Coordinator</p>
                                        <p className="font-bold text-indigo-600">{viewingApp.raw_data?.coordinatorName || viewingApp.raw_data?.['Coordinator Name'] || 'Direct / None'}</p>
                                    </div>
                                </div>

                                <h3 className="font-black text-slate-800 mb-4 flex items-center gap-2"><span className="text-indigo-500">📋</span> Submitted Data</h3>
                                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
                                    {Object.entries(viewingApp.raw_data).map(([key, value]) => {
                                        if (key === 'uploaded_documents' || key === 'uploads' || key === 'acceptTerms') return null;
                                        return (
                                            <div key={key} className="p-4 flex flex-col md:flex-row md:items-start gap-2 hover:bg-slate-50 transition-colors">
                                                <span className="md:w-1/3 text-xs font-bold text-slate-500 uppercase tracking-wider">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                                                <span className="flex-1 font-semibold text-slate-800">{value ? value.toString() : '-'}</span>
                                            </div>
                                        );
                                    })}
                                </div>

                                {(viewingApp.raw_data.uploaded_documents || viewingApp.raw_data.uploads) && (
                                    <div className="mt-6">
                                        <h3 className="font-black text-slate-800 mb-4 flex items-center gap-2"><span className="text-indigo-500">📎</span> Attached Documents</h3>
                                        <div className="flex flex-wrap gap-3">
                                            {(viewingApp.raw_data.uploaded_documents || Object.values(viewingApp.raw_data.uploads || {})).map((docUrl, i) => {
                                            // FIX: Prepend '/api' to match the Express static file routing
                                            const formattedUrl = docUrl.startsWith('/uploads') ? `/api${docUrl}` : docUrl;
    
                                            return (
                                            <a key={i} href={`https://cfac.in${formattedUrl}`} target="_blank" rel="noreferrer" className="px-4 py-3 bg-white border border-slate-200 hover:border-indigo-400 rounded-xl text-sm font-bold text-indigo-600 flex items-center gap-2 shadow-sm transition-all hover:-translate-y-0.5">
                                                📄 View Document {i + 1}
                                            </a>
                                               );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {viewingApp.status === 'Under Verification' && (
                                <div className="bg-white p-6 border-t border-slate-200 space-y-4">
                                    {(viewingApp.type === 'Institution Registration' || viewingApp.type?.includes('Registration')) && (
                                        <div className="bg-cyan-50 border border-cyan-200 rounded-2xl p-4">
                                            <label className="block text-[10px] font-black uppercase tracking-widest text-cyan-800 mb-1.5">
                                                Auto-Generated School Website Subdomain (Editable)
                                            </label>
                                            <div className="flex items-center bg-white border border-cyan-200 rounded-xl overflow-hidden">
                                                <span className="px-3 py-2 text-xs font-bold text-slate-400 bg-slate-50 border-r border-slate-200">https://</span>
                                                <input
                                                    type="text"
                                                    value={approveSlug}
                                                    onChange={(e) => setApproveSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/--+/g, '-'))}
                                                    placeholder="auto-generated-from-name"
                                                    className="flex-1 px-3 py-2 text-sm font-mono font-bold text-slate-900 outline-none"
                                                />
                                                <span className="px-3 py-2 text-xs font-bold text-slate-500 bg-slate-50 border-l border-slate-200">.cfac.in</span>
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex justify-end gap-3">
                                        <button onClick={() => handleReject(viewingApp.real_db_id)} disabled={isProcessingAction} className="px-6 py-3 rounded-xl font-bold text-sm text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors">Reject</button>
                                        <button onClick={() => handleApprove(viewingApp.real_db_id)} disabled={isProcessingAction} className="px-8 py-3 rounded-xl font-black text-sm text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center gap-2">
                                            {isProcessingAction ? 'Processing...' : <><FaCheckCircle /> Approve & Generate Access</>}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Header & Tabs */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3"><div className="p-3 bg-indigo-100 text-indigo-600 rounded-xl"><FaWpforms /></div> Forms & Verifications</h1>
                    <p className="text-slate-500 font-medium mt-2">Design, deploy, and verify CFAC public forms.</p>
                </div>
                <div className="flex bg-slate-200/50 p-1.5 rounded-2xl">

                    <button onClick={() => setActiveTab('inbox')} className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'inbox' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Inbox</button>
                    <button onClick={() => setActiveTab('walkthroughs')} className={`px-5 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap transition-all flex items-center gap-2 ${activeTab === 'walkthroughs' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                        Demo Requests 
                        {walkthroughs.filter(w => w.status === 'Pending').length > 0 && (
                            <span className="bg-rose-500 text-white text-[10px] px-2 py-0.5 rounded-full">{walkthroughs.filter(w => w.status === 'Pending').length}</span>
                        )}
                    </button>
                    <button onClick={() => setActiveTab('builder')} className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'builder' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Builder</button>
                    <button onClick={() => setActiveTab('active')} className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'active' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Active Links</button>
                </div>
            </div>

            <AnimatePresence mode="wait">
                
                {/* ================= INBOX TAB ================= */}
                {activeTab === 'inbox' && (
                    <motion.div key="inbox" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <h2 className="font-black text-slate-800">Application Inbox</h2>
                                <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-3 py-1 rounded-full">{applications.filter(a => a.status === 'Under Verification').length} Pending</span>
                            </div>
                            
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest text-[10px]">
                                        <tr>
                                            <th className="p-5">App ID</th>
                                            <th className="p-5">Form Type</th>
                                            <th className="p-5">Applicant Details</th>
                                            <th className="p-5">Status & Fee</th>
                                            <th className="p-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {applications.length === 0 ? (
                                            <tr><td colSpan="5" className="p-10 text-center text-slate-400 font-bold">No applications found in the database.</td></tr>
                                        ) : (
                                            applications.map(app => (
                                                <tr key={app.id} className={`transition-colors group ${app.status === 'Under Verification' ? 'hover:bg-indigo-50/30' : 'opacity-60 grayscale'}`}>
                                                    <td className="p-5 font-black text-slate-800">{app.id}</td>
                                                    <td className="p-5 font-bold text-slate-700">{app.type}</td>
                                                    <td className="p-5">
                                                        <p className="font-bold text-slate-800">{app.applicant}</p>
                                                        <p className="text-xs text-slate-500 mb-1">{app.email} • {app.date}</p>
                                                        
                                                        {/* Add this logic to display the coordinator badge */}
                                                        {(app.raw_data?.coordinatorName || app.raw_data?.['Coordinator Name']) && (
                                                            <span className="inline-block mt-0.5 px-2 py-0.5 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded text-[9px] font-black uppercase tracking-widest">
                                                                COORD: {app.raw_data.coordinatorName || app.raw_data['Coordinator Name']}
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="p-5">
                                                        <div className="flex flex-col gap-1 items-start">
                                                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${app.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : app.status === 'Rejected' ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700'}`}>
                                                                {app.status}
                                                            </span>
                                                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${app.fee.includes('Paid') ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-amber-50 text-amber-600 border border-amber-200'}`}>
                                                                {app.fee}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="p-5 text-right space-x-2 whitespace-nowrap">
                                                        <button onClick={() => setViewingApp(app)} className="p-2.5 bg-slate-100 hover:bg-indigo-100 text-slate-600 hover:text-indigo-600 rounded-lg transition-colors" title="Review Data"><FaEye /></button>
                                                        {app.status === 'Under Verification' && (
                                                            <>
                                                                <button onClick={() => handleApprove(app.real_db_id)} disabled={isProcessingAction} className="p-2.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 rounded-lg transition-colors" title="Approve"><FaCheckCircle /></button>
                                                                <button onClick={() => handleReject(app.real_db_id)} disabled={isProcessingAction} className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors" title="Reject"><FaTimesCircle /></button>
                                                            </>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ================= BUILDER TAB ================= */}
                {activeTab === 'builder' && (
                    <motion.div key="builder" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        <div className="lg:col-span-2 space-y-6">
                            
                            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                                <h2 className="text-xl font-black text-slate-800 mb-6 border-b border-slate-100 pb-4">1. Form Setup</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Form Title</label>
                                        <input type="text" value={formConfig.title} onChange={(e) => setFormConfig({...formConfig, title: e.target.value})} placeholder="e.g. Art Olympiad 2026" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 outline-none focus:border-indigo-500 font-bold" />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Custom URL Slug</label>
                                        <div className="flex bg-slate-50 border border-slate-200 rounded-xl overflow-hidden focus-within:border-indigo-500">
                                            <span className="p-4 bg-slate-100 text-slate-400 text-sm font-bold border-r border-slate-200">cfac.in/f/</span>
                                            <input type="text" value={formConfig.id} onChange={(e) => setFormConfig({...formConfig, id: e.target.value})} placeholder="art-olympiad" className="w-full p-4 outline-none bg-transparent font-bold text-indigo-600" />
                                        </div>
                                    </div>
                                </div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Public Description</label>
                                <textarea value={formConfig.description} onChange={(e) => setFormConfig({...formConfig, description: e.target.value})} rows="2" className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 outline-none focus:border-indigo-500 text-sm"></textarea>
                                
                                {/* 3. ADDED: Terms & Conditions Field */}
                                <div className="mt-4">
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Terms & Conditions (Optional)</label>
                                    <textarea value={formConfig.termsText} onChange={(e) => setFormConfig({...formConfig, termsText: e.target.value})} rows="3" placeholder="Leave blank if this form does not require T&C agreement..." className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 outline-none focus:border-indigo-500 text-sm"></textarea>
                                </div>
                            </div>

                            <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
                                <div className="flex justify-between items-center mb-6 border-b border-slate-100 pb-4">
                                    <h2 className="text-xl font-black text-slate-800">2. Form Fields (3D Slides)</h2>
                                    <button onClick={addField} className="bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white px-4 py-2 rounded-lg text-xs font-black transition-colors flex items-center gap-2"><FaPlus /> Add Field</button>
                                </div>

                                {formConfig.fields.length === 0 ? (
                                    <div className="text-center py-10 bg-slate-50 rounded-2xl border-2 dashed border-slate-200">
                                        <p className="text-slate-500 font-bold text-sm">Your form is empty.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {formConfig.fields.map((field) => (
                                            <div key={field.uid} className="flex flex-wrap md:flex-nowrap gap-3 items-center bg-slate-50 p-4 rounded-2xl border border-slate-200">
                                                <div className="w-20">
                                                    <label className="block text-[9px] font-black text-slate-400 uppercase">Slide / Step</label>
                                                    <input type="number" min="1" max="10" value={field.step} onChange={(e) => updateField(field.uid, 'step', parseInt(e.target.value))} className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-center font-black text-indigo-600 outline-none" title="Groups fields onto the same 3D slide page" />
                                                </div>
                                                <div className="flex-1 min-w-[200px]">
                                                    <label className="block text-[9px] font-black text-slate-400 uppercase">Question Label</label>
                                                    <input type="text" value={field.label} onChange={(e) => updateField(field.uid, 'label', e.target.value)} placeholder="e.g. Father's Name" className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm font-bold outline-none" />
                                                </div>
                                                <div className="w-32">
                                                    <label className="block text-[9px] font-black text-slate-400 uppercase">Input Type</label>
                                                    <select value={field.type} onChange={(e) => updateField(field.uid, 'type', e.target.value)} className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-sm outline-none">
                                                        <option value="text">Short Text</option><option value="textarea">Long Text</option>
                                                        <option value="email">Email</option><option value="tel">Phone</option>
                                                        <option value="date">Date</option><option value="select">Dropdown</option>
                                                        <option value="file">File Upload</option>
                                                    </select>
                                                </div>
                                                {field.type === 'select' && (
                                                    <div className="w-48">
                                                        <label className="block text-[9px] font-black text-slate-400 uppercase">Options (Comma separated)</label>
                                                        <input type="text" value={field.options} onChange={(e) => updateField(field.uid, 'options', e.target.value)} placeholder="A, B, C" className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-xs outline-none" />
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-3 ml-2 mt-4 md:mt-0">
                                                    <label className="flex items-center gap-1.5 cursor-pointer">
                                                        <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.uid, 'required', e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                                                        <span className="text-[10px] font-black text-slate-500 uppercase">Req</span>
                                                    </label>
                                                    <button onClick={() => removeField(field.uid)} className="p-2.5 text-rose-400 hover:bg-rose-100 rounded-lg"><FaTrash /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="bg-slate-900 p-8 rounded-3xl shadow-lg border border-slate-700 text-white">
                                <h2 className="text-lg font-black mb-6 flex items-center gap-2"><span className="text-amber-400">💳</span> Gateway Integration</h2>
                                <label className="flex items-center gap-3 p-4 bg-white/10 rounded-xl cursor-pointer hover:bg-white/20 border border-white/10 mb-4">
                                    <input type="checkbox" checked={formConfig.requiresPayment} onChange={(e) => setFormConfig({...formConfig, requiresPayment: e.target.checked})} className="w-5 h-5 accent-indigo-500" />
                                    <div><p className="font-bold text-sm">Require Payment</p><p className="text-[10px] text-slate-400">Triggers Razorpay on final slide</p></div>
                                </label>
                                {formConfig.requiresPayment && (
                                    <div className="mt-2 space-y-2">
                                        <label className="block text-[10px] font-black text-slate-400 uppercase">Collection Amount (₹)</label>
                                        <input type="number" value={formConfig.feeAmount} onChange={(e) => setFormConfig({...formConfig, feeAmount: e.target.value})} className="w-full bg-black/50 border border-slate-600 rounded-xl p-3 outline-none font-bold text-lg" placeholder="500" />
                                    </div>
                                )}
                            </div>
                            <button onClick={saveDynamicForm} disabled={isLoading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-4 rounded-2xl shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-3">
                                {isLoading ? 'Deploying...' : <><FaSave /> Deploy Form</>}
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* ================= DEMO REQUESTS TAB ================= */}
                {activeTab === 'walkthroughs' && (
                    <motion.div key="walkthroughs" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <div>
                                    <h2 className="font-black text-slate-800">Walkthrough Leads</h2>
                                    <p className="text-xs text-slate-500 mt-1">Institutions requesting a demonstration of the CFAC Digital Portal.</p>
                                </div>
                                <span className="bg-rose-100 text-rose-700 text-xs font-bold px-3 py-1 rounded-full">{walkthroughs.filter(w => w.status === 'Pending').length} New Leads</span>
                            </div>
                            
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-widest text-[10px]">
                                        <tr>
                                            <th className="p-5">Institution & Contact</th>
                                            <th className="p-5">Details</th>
                                            <th className="p-5">Requested Slot</th>
                                            <th className="p-5">Status</th>
                                            <th className="p-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {walkthroughs.length === 0 ? (
                                            <tr><td colSpan="5" className="p-10 text-center text-slate-400 font-bold">No demo requests yet.</td></tr>
                                        ) : (
                                            walkthroughs.map(lead => (
                                                <tr key={lead.id} className={`transition-colors ${lead.status === 'Pending' ? 'bg-amber-50/20' : 'bg-white'}`}>
                                                    <td className="p-5">
                                                        <p className="font-black text-slate-800 text-base">{lead.institution}</p>
                                                        <p className="font-bold text-slate-600 mt-1">{lead.name}</p>
                                                        <div className="flex flex-col gap-0.5 mt-2">
                                                            <a href={`tel:${lead.phone}`} className="text-xs font-bold text-indigo-600 hover:underline">📞 {lead.phone}</a>
                                                            <a href={`mailto:${lead.email}`} className="text-xs font-bold text-indigo-600 hover:underline">✉️ {lead.email}</a>
                                                        </div>
                                                    </td>
                                                    <td className="p-5">
                                                        <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl inline-block">
                                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Scale</p>
                                                            <p className="font-bold text-slate-700">{lead.students_range} Students</p>
                                                        </div>
                                                    </td>
                                                    <td className="p-5">
                                                        <span className="font-bold text-slate-700 capitalize bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                                                            {lead.preferred_slot}
                                                        </span>
                                                        <p className="text-[10px] text-slate-400 font-bold mt-2 uppercase tracking-widest">
                                                            {new Date(lead.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                                        </p>
                                                    </td>
                                                    <td className="p-5">
                                                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                                                            lead.status === 'Pending' ? 'bg-amber-100 text-amber-700' : 
                                                            lead.status === 'Contacted' ? 'bg-blue-100 text-blue-700' : 
                                                            'bg-emerald-100 text-emerald-700'
                                                        }`}>
                                                            {lead.status}
                                                        </span>
                                                    </td>
                                                    <td className="p-5 text-right space-x-2 whitespace-nowrap">
                                                        {lead.status === 'Pending' && (
                                                            <button onClick={() => handleWalkthroughStatus(lead.id, 'Contacted')} disabled={isProcessingAction} className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 font-bold text-xs rounded-lg transition-colors border border-blue-200">Mark Contacted</button>
                                                        )}
                                                        {lead.status !== 'Completed' && (
                                                            <button onClick={() => handleWalkthroughStatus(lead.id, 'Completed')} disabled={isProcessingAction} className="px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-600 font-bold text-xs rounded-lg transition-colors border border-emerald-200">Complete</button>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* ================= ACTIVE FORMS TAB ================= */}
{activeTab === 'active' && (
    <motion.div key="active" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeForms.map(form => (
            <div key={form.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col justify-between">
                <div>
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><FaWpforms className="text-xl" /></div>
                        
                        {/* THE FIX: Inline Fee Editor */}
                        <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
                            <label className="flex items-center gap-2 cursor-pointer px-2">
                                <input 
                                    type="checkbox" 
                                    defaultChecked={form.requires_payment === 1} 
                                    id={`toggle-${form.id}`}
                                    className="w-3 h-3 accent-indigo-600"
                                />
                                <span className="text-[10px] font-black text-slate-500 uppercase">Fee:</span>
                            </label>
                            <input 
                                type="number" 
                                id={`fee-${form.id}`}
                                defaultValue={form.fee_amount} 
                                className="w-16 bg-white border border-slate-200 rounded p-1 text-xs font-bold text-center outline-none focus:border-indigo-500"
                            />
                            <button 
                                onClick={async () => {
                                    const isRequired = document.getElementById(`toggle-${form.id}`).checked;
                                    const feeAmt = document.getElementById(`fee-${form.id}`).value;
                                    try {
                                        const res = await fetch(`https://cfac.in/api/forms/schemas/${form.id}`, {
                                            method: 'PUT',
                                            headers: { 'Content-Type': 'application/json' },
                                            body: JSON.stringify({ requires_payment: isRequired, fee_amount: feeAmt })
                                        });
                                        if (res.ok) {
                                            alert(`✅ Settings Updated!\nPayment Required: ${isRequired ? 'Yes' : 'No'}\nAmount: ₹${feeAmt}`);
                                            fetchActiveForms(); // Refresh UI
                                        }
                                    } catch (e) { alert("Failed to save settings."); }
                                }}
                                className="p-1.5 bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded transition-colors"
                                title="Save Fee Settings"
                            >
                                <FaSave />
                            </button>
                        </div>
                    </div>
                    
                    <h3 className="font-black text-lg text-slate-800 mb-1">{form.title}</h3>
                    <p className="text-xs text-slate-500 mb-6">{form.description.substring(0, 60)}...</p>
                </div>
                
                <div className="space-y-4">
                    {/* Standard Public Link */}
{/* SMART ROUTING: Checks if it's your hardcoded form or a dynamic one */}
<div className="flex items-center gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
    <input 
        type="text" 
        readOnly 
        value={form.id === 'register-school' ? `https://portal.cfac.in/${form.id}` : `https://portal.cfac.in/f/${form.id}`} 
        className="w-full bg-transparent text-[11px] font-bold text-slate-600 outline-none px-2" 
    />
    <button 
        onClick={() => {
            const url = form.id === 'register-school' ? `https://portal.cfac.in/${form.id}` : `https://portal.cfac.in/f/${form.id}`;
            navigator.clipboard.writeText(url);
        }} 
        className="p-2 bg-white hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-md shadow-sm" 
        title="Copy Standard Link"
    >
        <FaCopy />
    </button>
    <a 
        href={form.id === 'register-school' ? `/${form.id}` : `/f/${form.id}`} 
        target="_blank" 
        rel="noreferrer" 
        className="p-2 bg-white hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-md shadow-sm"
    >
        <FaExternalLinkAlt />
    </a>
</div>

{/* VIP Link Generator */}
{form.requires_payment === 1 && (
    <div className="pt-4 border-t border-slate-100">
        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-2 flex items-center gap-1">✨ Generate VIP Link</p>
        <div className="flex gap-2">
            <input 
                type="number" 
                id={`vip-fee-${form.id}`} 
                placeholder="New Fee (0 = Free)" 
                className="w-full bg-indigo-50/50 border border-indigo-100 rounded-lg p-2 text-xs font-bold outline-none focus:border-indigo-400 text-indigo-800"
            />
            <button 
                onClick={() => {
                    const val = document.getElementById(`vip-fee-${form.id}`).value;
                    if(val === '') return alert('Enter a custom amount (e.g., 0).');
                    
                    const secretToken = btoa(`cfac_vip_${val}`);
                    const baseUrl = form.id === 'register-school' ? `https://portal.cfac.in/${form.id}` : `https://portal.cfac.in/f/${form.id}`;
                    const vipLink = `${baseUrl}?token=${secretToken}`;
                    
                    navigator.clipboard.writeText(vipLink);
                    alert(`✅ VIP Link Copied!\n\nLink: ${vipLink}`);
                }}
                className="px-3 py-2 bg-indigo-100 text-indigo-700 hover:bg-indigo-600 hover:text-white rounded-lg text-xs font-black transition-colors whitespace-nowrap shadow-sm"
            >
                Copy VIP
            </button>
        </div>
    </div>
)}
                </div>
            </div>
        ))}
    </motion.div>
)}
            </AnimatePresence>
        </div>
    );
}