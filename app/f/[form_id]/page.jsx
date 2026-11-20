"use client";
import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { FaCheckCircle, FaSpinner, FaTimes } from 'react-icons/fa';

export default function DynamicFormViewer() {
    const params = useParams();
    const formId = params.form_id;

    const [schema, setSchema] = useState(null);
    const [step, setStep] = useState(1);
    const [totalSteps, setTotalSteps] = useState(1);
    const [formData, setFormData] = useState({});
    const [files, setFiles] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // NEW STATES FOR TERMS & CONDITIONS
    const [formFields, setFormFields] = useState([]);
    const [termsText, setTermsText] = useState(null);
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);

    // Fetch the Form Schema created in the Admin Dashboard
    useEffect(() => {
        fetch(`http://localhost:5000/api/forms/schemas/${formId}`)
            .then(res => res.json())
            .then(data => {
                setSchema(data);
                
                // Safely parse the JSON
                const parsed = typeof data.schema_data === 'string' ? JSON.parse(data.schema_data) : data.schema_data;
                
                // BACKWARD COMPATIBILITY: Check if it's an old form (array) or a new form (object with termsText)
                const extractedFields = Array.isArray(parsed) ? parsed : (parsed.fields || []);
                const extractedTerms = Array.isArray(parsed) ? null : parsed.termsText;

                setFormFields(extractedFields);
                setTermsText(extractedTerms);

                // Calculate how many 3D slides we need based on the field 'step' properties
                const maxStep = Math.max(...extractedFields.map(f => f.step || 1), 1);
                setTotalSteps(maxStep);
            })
            .catch(() => alert("Form not found."));
    }, [formId]);

    const handleInput = (key, value) => setFormData(prev => ({ ...prev, [key]: value }));
    const handleFile = (key, fileList) => setFiles(prev => ({ ...prev, [key]: Array.from(fileList) }));

    const loadRazorpay = () => new Promise(res => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => res(true);
        document.body.appendChild(script);
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // 1. Upload any files automatically
            let uploadedUrls = {};
            for (const [key, fileArray] of Object.entries(files)) {
                if (fileArray.length > 0) {
                    const fd = new FormData(); fd.append('photo', fileArray[0]);
                    const upRes = await fetch('http://localhost:5000/api/upload', { method: 'POST', body: fd });
                    if (upRes.ok) uploadedUrls[key] = (await upRes.json()).photo_url;
                }
            }

            const finalPayload = {
                form_type: schema.title,
                applicant_email: formData.email || 'user@cfac.in', // Fallback
                form_data: { ...formData, uploads: uploadedUrls },
                requires_payment: schema.requires_payment === 1,
                amount: schema.fee_amount
            };

            // 2. Submit to the universal backend we built earlier
            const response = await fetch('http://localhost:5000/api/applications/submit', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(finalPayload)
            });
            const result = await response.json();
            if (!result.success) throw new Error("Submission Failed");

            // 3. Trigger Razorpay if the Builder requested it
            if (schema.requires_payment === 1 && result.order_id) {
                await loadRazorpay();
                const options = {
                    key: result.key_id, amount: result.amount, currency: result.currency, name: "CFAC Foundation", description: schema.title, order_id: result.order_id,
                    handler: async (resp) => {
                        await fetch('http://localhost:5000/api/applications/verify-payment', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ razorpay_payment_id: resp.razorpay_payment_id, razorpay_order_id: resp.razorpay_order_id, razorpay_signature: resp.razorpay_signature, application_id: result.applicationId, form_type: schema.title })
                        });
                        window.location.href = "/success";
                    },
                    theme: { color: "#4f46e5" }
                };
                new window.Razorpay(options).open();
            } else {
                window.location.href = "/success";
            }
        } catch (err) { alert(err.message); } finally { setIsSubmitting(false); }
    };

    if (!schema) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><FaSpinner className="animate-spin text-4xl text-indigo-500" /></div>;

    const currentFields = formFields.filter(f => f.step === step);
    const isFinalStep = step === totalSteps;

    const inputClass = "w-full bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200/60 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]";
    const labelClass = "block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5 ml-1";

    return (
        <div className="min-h-screen bg-slate-50 relative overflow-x-hidden font-sans selection:bg-indigo-200 selection:text-indigo-900">
            {/* Premium Aurora Background */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-400/20 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '8s' }}></div>
                <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[50%] bg-rose-400/10 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '10s' }}></div>
            </div>
            
            <div className="max-w-2xl mx-auto relative z-10 py-10 px-4 sm:px-6 pb-32">
                
                {/* Dynamic Header */}
                <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-center mb-8">
                    <img src="/logo 2.png" alt="CFAC" className="w-24 md:w-32 h-auto mx-auto mb-4 drop-shadow-md" />
                    <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2 text-slate-900">{schema.title}</h1>
                    <p className="text-slate-500 text-sm max-w-lg mx-auto font-medium">{schema.description}</p>
                </motion.div>

                {/* Glassmorphism Card */}
                <div className="bg-white/80 backdrop-blur-2xl border border-white/80 rounded-[2rem] shadow-xl overflow-hidden relative">
                    
                    {/* Dynamic Progress Bar */}
                    <div className="bg-white/40 border-b border-slate-100 p-5 flex justify-between items-center relative z-20">
                        <div className="absolute top-1/2 left-8 right-8 h-1 bg-slate-200 -translate-y-1/2 rounded-full"></div>
                        <div className="absolute top-1/2 left-8 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 -translate-y-1/2 rounded-full transition-all duration-700" style={{ width: `calc(${(step - 1) / (totalSteps - 1 || 1)} * calc(100% - 4rem))` }}></div>
                        
                        {Array.from({length: totalSteps}, (_, i) => i + 1).map(num => (
                            <div key={num} className={`relative z-10 w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition-all duration-500 ${step >= num ? 'bg-indigo-600 text-white shadow-md scale-110' : 'bg-white border-2 border-slate-200 text-slate-400'}`}>
                                {step > num ? <FaCheckCircle /> : num}
                            </div>
                        ))}
                    </div>

                    <div className="p-6 md:p-8 min-h-[350px]">
                        <AnimatePresence mode="wait">
                            <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{type: "spring", stiffness: 250, damping: 25}} className="space-y-5">
                                
                                {/* Dynamic Field Renderer */}
                                {currentFields.map(field => (
                                    <div key={field.uid}>
                                        <label className={labelClass}>{field.label} {field.required && <span className="text-rose-500">*</span>}</label>
                                        
                                        {field.type === 'textarea' ? (
                                            <textarea rows="3" onChange={e => handleInput(field.label, e.target.value)} className={inputClass} required={field.required}></textarea>
                                        ) : field.type === 'select' ? (
                                            <select onChange={e => handleInput(field.label, e.target.value)} className={inputClass} required={field.required}>
                                                <option value="">Select an option...</option>
                                                {field.options.split(',').map(opt => <option key={opt}>{opt.trim()}</option>)}
                                            </select>
                                        ) : field.type === 'file' ? (
                                            <input type="file" onChange={e => handleFile(field.label, e.target.files)} className={`${inputClass} !p-2 bg-white`} required={field.required} />
                                        ) : (
                                            <input type={field.type} onChange={e => handleInput(field.label, e.target.value)} className={inputClass} required={field.required} />
                                        )}
                                    </div>
                                ))}

                                {/* Payment Warning on Final Step */}
                                {isFinalStep && schema.requires_payment === 1 && (
                                    <div className="mt-8 bg-amber-50 border border-amber-200 p-4 rounded-xl">
                                        <p className="text-amber-900 font-bold text-sm">A verification fee of ₹{schema.fee_amount} is required to process this submission securely via Razorpay.</p>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* NEW: T&C Checkbox on Final Step */}
                    {isFinalStep && termsText && termsText.trim() !== '' && (
                        <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl mx-6 mb-4 flex items-start gap-3">
                            <input 
                                type="checkbox" 
                                id="termsCheckbox" 
                                checked={acceptedTerms} 
                                onChange={(e) => setAcceptedTerms(e.target.checked)} 
                                className="mt-1 w-5 h-5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                            />
                            <label htmlFor="termsCheckbox" className="text-sm text-slate-600 font-medium cursor-pointer">
                                I have read and agree to the <button type="button" onClick={(e) => { e.preventDefault(); setShowTermsModal(true); }} className="text-indigo-600 font-bold underline">Terms & Conditions</button>.
                            </label>
                        </div>
                    )}

                    {/* Navigation Footer */}
                    <div className="bg-white/90 border-t border-slate-100 p-4 md:p-5 flex justify-between items-center">
                        <button type="button" onClick={() => setStep(step - 1)} className={`px-5 py-2.5 rounded-xl font-bold text-xs ${step === 1 ? 'opacity-0 pointer-events-none' : 'text-slate-600 bg-slate-100 hover:bg-slate-200'}`}>Back</button>

                        {!isFinalStep ? (
                            <button type="button" onClick={() => setStep(step + 1)} className="bg-slate-900 hover:bg-black text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-md">Continue →</button>
                        ) : (
                            <button 
                                onClick={handleSubmit} 
                                disabled={isSubmitting || (termsText && termsText.trim() !== '' && !acceptedTerms)} 
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-lg shadow-indigo-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isSubmitting ? 'Processing...' : schema.requires_payment === 1 ? `Pay ₹${schema.fee_amount} & Submit` : 'Submit Application'}
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Terms & Conditions Modal */}
            <AnimatePresence>
                {showTermsModal && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm">
                        <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="bg-white w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
                            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                                <h3 className="text-xl font-black text-slate-900">Terms & Conditions</h3>
                                <button onClick={() => setShowTermsModal(false)} className="text-slate-400 hover:text-rose-500 transition-colors">
                                    <FaTimes className="text-2xl" />
                                </button>
                            </div>
                            <div className="p-6 overflow-y-auto text-sm text-slate-600 space-y-4 whitespace-pre-wrap leading-relaxed custom-scrollbar">
                                {termsText}
                            </div>
                            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                                <button onClick={() => setShowTermsModal(false)} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm">
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}