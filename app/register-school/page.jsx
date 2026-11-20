"use client";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaUniversity, FaUserTie, FaMapMarkerAlt, FaCheckCircle, FaPalette, FaMusic, FaTheaterMasks, FaGuitar, FaCalendarCheck, FaIdCard, FaBuilding, FaRegFileAlt, FaTimes } from 'react-icons/fa';

const indianStates = [
    "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal"
];

export default function SchoolRegistrationForm() {
    const [step, setStep] = useState(1);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showTerms, setShowTerms] = useState(false);
    
    const [personalFiles, setPersonalFiles] = useState([]);
    const [orgFiles, setOrgFiles] = useState([]);
	const [feeAmount, setFeeAmount] = useState(1000);
    const [requiresPayment, setRequiresPayment] = useState(true);
    
    const [formData, setFormData] = useState({
        institutionType: 'Art School', institutionName: '', officialEmail: '', contactNo: '', designation: '', 
        coordinatorName: '', // <-- ADDED THIS LINE
        address: '', town: '', district: '', state: '', pincode: '',
        principalName: '', principalPhone: '', principalEmail: '',
        studentCount: '', teacherCount: '', 
        conversationDateTime: '', acceptTerms: false
    });

    const [disciplines, setDisciplines] = useState({
        art: { selected: false, details: '', icon: <FaPalette />, label: 'Art & Craft', color: 'from-rose-400 to-pink-500', text: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200' },
        dance: { selected: false, details: '', icon: <FaUserTie />, label: 'Dance', color: 'from-emerald-400 to-teal-500', text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200' }, 
        vocal: { selected: false, details: '', icon: <FaMusic />, label: 'Vocal Music', color: 'from-blue-400 to-indigo-500', text: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
        instrumental: { selected: false, details: '', icon: <FaGuitar />, label: 'Instrumental Music', color: 'from-amber-400 to-orange-500', text: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
        drama: { selected: false, details: '', icon: <FaTheaterMasks />, label: 'Drama / Theatre', color: 'from-purple-400 to-fuchsia-500', text: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' }
    });

    useEffect(() => {
    // Look for the special VIP token in the URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    
    if (token) {
        try {
            const decoded = atob(token); // Decode the token
            if (decoded.startsWith('cfac_vip_')) {
                const customAmount = parseInt(decoded.split('_')[2]);
                setFeeAmount(customAmount);
                if (customAmount === 0) setRequiresPayment(false); 
            }
        } catch (error) {
            console.error("Invalid VIP token.");
        }
    }
}, []);
	
	const getMinDateTime = () => {
        const tomorrow = new Date();
        tomorrow.setHours(tomorrow.getHours() + 24);
        return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}T${String(tomorrow.getHours()).padStart(2, '0')}:${String(tomorrow.getMinutes()).padStart(2, '0')}`;
    };

    const handleInput = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const toggleDiscipline = (key) => setDisciplines(prev => ({ ...prev, [key]: { ...prev[key], selected: !prev[key].selected } }));
    const handleDisciplineDetails = (key, value) => setDisciplines(prev => ({ ...prev, [key]: { ...prev[key], details: value } }));

    const loadRazorpayScript = () => new Promise((resolve) => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.acceptTerms) return alert("Please accept the Terms & Conditions to proceed.");
        setIsSubmitting(true);

        try {
            const selectedSubjects = Object.values(disciplines).filter(d => d.selected).map(d => `${d.label} (${d.details || 'General'})`).join(' | ');
            const allFiles = [...personalFiles, ...orgFiles];
            let uploadedFileUrls = [];
            
            // --- UPDATED PHP BRIDGE LOGIC ---
            if (allFiles.length > 0) {
                for (let file of allFiles) {
                    const fileData = new FormData(); 
                    fileData.append('file', file); // upload.php expects the key 'file', not 'photo'
                    
                    const uploadRes = await fetch('https://portal.cfac.in/upload.php', { 
                        method: 'POST', 
                        body: fileData 
                    });
                    
                    if (uploadRes.ok) { 
                        const data = await uploadRes.json(); 
                        if (data.success) {
                            uploadedFileUrls.push(data.url); 
                        } else {
                            throw new Error(data.error || "A file failed to upload via the bridge.");
                        }
                    } else {
                        throw new Error("Network error connecting to the upload bridge.");
                    }
                }
            }

            const response = await fetch('http://localhost:5000/api/applications/submit', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    form_type: 'Institution Registration', 
                    applicant_email: formData.officialEmail, 
                    applicant_phone: formData.contactNo, 
                    form_data: { ...formData, subjects: selectedSubjects, uploaded_documents: uploadedFileUrls }, 
                    requires_payment: requiresPayment, 
                    amount: feeAmount 
                })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.error);

            // 🚀 IF PAYMENT IS WAIVED, SKIP RAZORPAY ENTIRELY
            if (!result.requires_payment) {
                window.location.href = "/registration-success";
                return;
            }

            const res = await loadRazorpayScript();
            if (!res) throw new Error("Razorpay SDK failed to load.");

            const options = {
                key: result.key_id, amount: result.amount, currency: result.currency, name: "CFAC Foundation", description: "Institutional Registration Fee", image: "https://cfac.in/logo%202.png", order_id: result.order_id,
                handler: async function (response) {
                    const verifyRes = await fetch('http://localhost:5000/api/applications/verify-payment', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ razorpay_payment_id: response.razorpay_payment_id, razorpay_order_id: response.razorpay_order_id, razorpay_signature: response.razorpay_signature, application_id: result.applicationId, applicant_email: formData.officialEmail, applicant_name: formData.institutionName, form_type: 'Institution Registration' })
                    });
                    if ((await verifyRes.json()).success) window.location.href = "/registration-success"; 
                },
                prefill: { name: formData.principalName || formData.institutionName, email: formData.officialEmail, contact: formData.contactNo },
                theme: { color: "#4f46e5" } 
            };
            new window.Razorpay(options).open();

        } catch (error) { alert("Error: " + error.message); } finally { setIsSubmitting(false); }
    };

    const pageVariants = { initial: { opacity: 0, y: 15 }, in: { opacity: 1, y: 0 }, out: { opacity: 0, y: -15 } };

    // Tighter UI Classes
    const inputClass = "w-full bg-slate-50/50 hover:bg-slate-50 focus:bg-white border border-slate-200/60 text-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm font-medium placeholder-slate-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]";
    const labelClass = "block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1 ml-1";

    return (
        <div className="min-h-screen bg-slate-50 relative overflow-x-hidden font-sans selection:bg-indigo-200 selection:text-indigo-900">
            
            {/* Aurora Background */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-400/20 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '8s' }}></div>
                <div className="absolute top-[20%] right-[-10%] w-[40%] h-[60%] bg-rose-400/10 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '12s' }}></div>
                <div className="absolute bottom-[-20%] left-[20%] w-[60%] h-[50%] bg-emerald-400/10 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '10s' }}></div>
            </div>

            {/* Terms & Conditions Modal */}
            <AnimatePresence>
                {showTerms && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
                        <motion.div 
                            initial={{ opacity: 0, scale: 0.95, y: 20 }} 
                            animate={{ opacity: 1, scale: 1, y: 0 }} 
                            exit={{ opacity: 0, scale: 0.95, y: 20 }} 
                            className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
                        >
                            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-black text-slate-800 text-lg">Terms & Conditions</h3>
                                <button onClick={() => setShowTerms(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-rose-100 hover:text-rose-600 transition-colors">
                                    <FaTimes />
                                </button>
                            </div>
                            
                            <div className="p-6 overflow-y-auto text-sm text-slate-600 space-y-5 custom-scrollbar">
                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">1. Introduction and Acceptance of Terms</h4>
                                    <p>By submitting the Institutional Registration Form and the associated registration fee, the applying institution ("Institution") agrees to be bound by these Terms and Conditions. The Contemporary Foundation for Art and Craft (CFAC) is a pan-India registered national-level society and non-profit organisation dedicated to creative education. Acceptance of this form initiates a formal evaluation process for an academic association and does not constitute an immediate guarantee of association.</p>
                                </div>
                                
                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">2. Nature of Association and Services Provided</h4>
                                    <p className="mb-2">Upon successful evaluation and approval, the Institution will be formally associated with CFAC. CFAC will provide the following academic and administrative support:</p>
                                    <ul className="list-disc pl-5 space-y-1">
                                        <li>Access to a structured syllabus for Visual Arts (which is recognized by The Global Open University, approved by the Academic team of SOAD K.R Mangalam University) and Performing Arts.</li>
                                        <li>Digital infrastructure, including the "My CFAC" School Management Dashboard, to manage admissions, student data, and official processes seamlessly.</li>
                                        <li>Standardized week-wise lesson plans and a transparent evaluation system, including progress reports and certifications.</li>
                                        <li>Opportunities for students to participate in national-level events, such as the CFAC National Art Olympiad.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">3. Registration Fees, Course Admission Fees, and Refund Policy</h4>
                                    <ul className="list-disc pl-5 space-y-2">
                                        <li><strong>Registration & Evaluation Fee:</strong> The Institution must submit a verification and registration fee of ₹1000. CFAC will evaluate the submitted institutional portfolio. If the Institution does not meet CFAC's academic or operational criteria for association, this ₹1000 fee will be refunded in full. Refunds for unapproved applications will be processed within 48 to 72 business hours.</li>
                                        <li><strong>Annual Course Admission Fees:</strong> In addition to the registration fee, CFAC charges an annual, per-student course admission fee based on the academic plan selected by the Institution. This fee is strictly non-refundable.</li>
                                        <li><strong>Fee Exemptions:</strong> While fee structures may be adapted to local conditions, the Institution must ensure there is a provision for the exemption of fees for poor, needy, and meritorious students.</li>
                                        <li><strong>Payment Compliance:</strong> All course admission fees must be remitted to CFAC within the stipulated timelines. Failure to pay these annual course admission fees on time grants CFAC the absolute right to terminate the association immediately.</li>
                                        <li><strong>Operational Days:</strong> Please note that CFAC's official working days are Tuesday through Sunday. We are closed on Mondays, and administrative or banking processes will not occur on this day.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">4. Examination and Event Participation Guidelines</h4>
                                    <p className="mb-2">CFAC organizes various annual initiatives, including external examinations and the CFAC National Art Olympiad. Institutions participating in these events must strictly adhere to the following rules:</p>
                                    <ul className="list-disc pl-5 space-y-1">
                                        <li><strong>Event Fees:</strong> If the Institution chooses to participate in CFAC initiatives or activities, all related fees (such as student registration fees for the Olympiad) must be deposited directly into CFAC's official bank account within the specified deadlines.</li>
                                        <li><strong>Examination Infrastructure:</strong> The school authority shall take appropriate measures to ensure the availability of adequate space, a safe drinking water system, and other civic facilities well in advance in every examination centre.</li>
                                        <li><strong>Scheduling:</strong> For annual external examinations, the date and venue must be confirmed and informed to CFAC at least 15 days before the scheduled date. For specific events like the Olympiad, the deadline for student registration and fee submission is 20 days prior to the scheduled event date.</li>
                                        <li><strong>Admit Cards:</strong> The admit card of the students must be made valid by mentioning the place and date of the examination duly signed by the school authority before the external assessment. School authorities must ensure that no student is allowed in the examination hall without a proper and valid admit card.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">5. Validity and Renewal of Association</h4>
                                    <p>An approved institutional association with CFAC is valid for a period of exactly one (1) year from the date of official approval. To maintain access to CFAC's academic frameworks, syllabi, and digital portals, the Institution must renew its association annually by remitting the ₹1000 registration fee before the expiration of the current term.</p>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">6. "My CFAC" Digital Portal Usage and Content Moderation</h4>
                                    <ul className="list-disc pl-5 space-y-1">
                                        <li><strong>Age Rating & Safety:</strong> The "My CFAC" student application is rated 3+ on the Google Play Store. The platform must remain a strictly safe environment for children.</li>
                                        <li><strong>Content Restrictions:</strong> The Institution is solely responsible for all content uploaded via their dashboard (including notices, lesson updates, and the "Hall of Fame" gallery). Sharing misinformation, political content, violence, sexually explicit material, or any content deemed inappropriate for minors is strictly prohibited. The system must only be used to share proper, educational materials.</li>
                                        <li><strong>Enforcement:</strong> CFAC reserves the right to immediately remove any inappropriate content and suspend the Institution's portal access without prior notice.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">7. Financial Transactions, Records, and Liability</h4>
                                    <ul className="list-disc pl-5 space-y-1">
                                        <li><strong>Direct Routing:</strong> CFAC does not collect, hold, or process student tuition fees. All tuition or institutional fees paid by a student through the app are routed directly to the Institution's registered bank account.</li>
                                        <li><strong>Institution's Liability:</strong> Because funds are deposited directly to the Institution, the Institution holds sole financial and legal liability for all transactions. If a student's payment is delayed, stuck due to banking network issues, or requires a refund/cancellation, the Institution is entirely responsible for resolving the grievance. CFAC assumes zero liability for financial disputes between the student and the Institution.</li>
                                        <li><strong>Record Keeping:</strong> The In-charge of the institution takes full responsibility and liability to maintain all records and documents of every candidate along with all financial transactions and invoices, complying with all legal requirements and standards.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">8. Intellectual Property Rights (IPR)</h4>
                                    <p>CFAC retains all proprietary rights, copyrights, and ownership over its structured syllabus, digital dashboards, examination frameworks, and week-wise lesson plans. The Institution is granted a limited, non-transferable right to utilize these materials solely for educational purposes during the active term of their association. The Institution must not distribute, reproduce, or claim ownership of CFAC's intellectual property.</p>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">9. Data Privacy and Security</h4>
                                    <p>The Institution agrees to collect, manage, and utilize student data (including KYC documents, artwork, and personal details) strictly for educational purposes. The Institution must secure necessary parental consent before uploading any minor's data or artwork to the CFAC digital ecosystem and must comply with all national data protection standards.</p>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">10. Termination and Suspension of Association</h4>
                                    <ul className="list-disc pl-5 space-y-1">
                                        <li><strong>Voluntary Exit:</strong> The Institution may terminate its association with CFAC at any time by providing a 30-day written notice to the CFAC Head Office. Upon termination, portal access will be revoked, and the Institution must immediately cease using CFAC's syllabus and branding.</li>
                                        <li><strong>Termination by CFAC:</strong> CFAC reserves the right to terminate the association immediately, without a refund of any fees, if the institution fails to remit required fees, violates digital content guidelines, misrepresents CFAC, fails to reconcile student financial disputes, or engages in activities detrimental to CFAC's mission.</li>
                                    </ul>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">11. Indemnification</h4>
                                    <p>The Institution agrees to indemnify and hold harmless CFAC, its directors, academicians, and employees from any claims, damages, liabilities, or legal actions arising from the Institution's independent operations, financial disputes with students, unauthorized content uploads, or breach of these Terms and Conditions.</p>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">12. Amendments and Future Policy Changes</h4>
                                    <p>CFAC is a dynamic organization continually updating its frameworks to align with national educational policies. All terms and conditions stated above are subject to change. These Terms and Conditions may be amended from time to time to reflect changes in internal policies, technological updates, or new governmental regulations. By entering into this association, the Institution formally commits to accepting and adhering to any new or updated Terms and Conditions issued by CFAC in the future.</p>
                                </div>

                                <div>
                                    <h4 className="font-bold text-slate-800 mb-1">13. Governing Law and Dispute Resolution</h4>
                                    <p>This association shall be governed by the laws of India. Any disputes arising out of or in connection with these Terms and Conditions shall be subject to the exclusive jurisdiction of the competent courts in New Delhi or Dharmanagar, Tripura.</p>
                                </div>
                            </div>
                            
                            <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex justify-end">
                                <button onClick={() => setShowTerms(false)} className="bg-slate-900 hover:bg-black text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all active:scale-95">
                                    I Understand
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            
            <div className="max-w-3xl mx-auto relative z-10 py-10 px-4 sm:px-6 lg:px-8 pb-10">
                
                {/* Header Area */}
                <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="text-center mb-8">
                    <img src="/logo 2.png" alt="CFAC Logo" className="w-28 md:w-36 h-auto mx-auto mb-5 drop-shadow-md" />
                    
                    <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-3 text-transparent bg-clip-text bg-gradient-to-r from-slate-900 via-indigo-900 to-slate-900">
                        Institutional Registration Form
                    </h1>
                    <p className="text-slate-600 text-sm max-w-lg mx-auto font-medium leading-relaxed">
                        Step into a world of creative excellence. Associate with CFAC for pan-India recognition and syllabus architecture.
                    </p>
                </motion.div>

                {/* Main Form Card */}
                <div className="bg-white/80 backdrop-blur-2xl border border-white/80 rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] overflow-hidden relative">
                    
                    {/* Progress Bar */}
                    <div className="bg-white/40 border-b border-slate-100 p-5 flex justify-between items-center relative z-20">
                        <div className="absolute top-1/2 left-8 right-8 h-1 bg-slate-200 -translate-y-1/2 rounded-full"></div>
                        <div className="absolute top-1/2 left-8 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 -translate-y-1/2 rounded-full transition-all duration-700 shadow-[0_0_10px_rgba(99,102,241,0.5)]" style={{ width: `calc(${(step - 1) / 3} * calc(100% - 4rem))` }}></div>
                        
                        {[1, 2, 3, 4].map((num) => (
                            <div key={num} className="relative z-10 flex flex-col items-center gap-1.5">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition-all duration-500 ${step >= num ? 'bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-200 scale-110' : 'bg-white border-2 border-slate-200 text-slate-400'}`}>
                                    {step > num ? <FaCheckCircle className="text-base" /> : num}
                                </div>
                                <span className={`text-[9px] font-black uppercase tracking-widest hidden md:block ${step >= num ? 'text-indigo-800' : 'text-slate-400'}`}>
                                    {num === 1 ? 'Profile' : num === 2 ? 'Disciplines' : num === 3 ? 'Verification' : 'Finalize'}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="p-5 md:p-8 min-h-[450px] pb-32 md:pb-32">
                        <AnimatePresence mode="wait">
                            <motion.div key={step} variants={pageVariants} initial="initial" animate="in" exit="out" transition={{duration: 0.3, type: "spring", stiffness: 250, damping: 25}}>
                                
                                {/* ================= STEP 1: Core Identity ================= */}
                                {step === 1 && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-xl shadow-md shadow-indigo-200"><FaUniversity /></div>
                                            <div>
                                                <h2 className="text-xl font-black text-slate-800">Institution Profile</h2>
                                                <p className="text-slate-500 text-xs font-medium mt-0.5">Tell us about your creative organization.</p>
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div className="md:col-span-2">
                                                <label className={labelClass}>Organization Type</label>
                                                <select name="institutionType" value={formData.institutionType} onChange={handleInput} className={inputClass}>
                                                    <option>Art School</option><option>Cultural Centre</option><option>Dance Academy</option><option>Music School</option>
                                                    <option>Trust / Society</option><option>Social Welfare Foundation</option><option>Other</option>
                                                </select>
                                            </div>
                                            <div><label className={labelClass}>Institution Name *</label><input type="text" name="institutionName" value={formData.institutionName} onChange={handleInput} placeholder="e.g. Royal Academy of Arts" className={inputClass} /></div>
                                            <div><label className={labelClass}>Official Email *</label><input type="email" name="officialEmail" value={formData.officialEmail} onChange={handleInput} placeholder="hello@academy.com" className={inputClass} /></div>
                                            <div><label className={labelClass}>Contact Number *</label><input type="tel" name="contactNo" value={formData.contactNo} onChange={handleInput} placeholder="+91" className={inputClass} /></div>
                                            <div><label className={labelClass}>Your Designation</label><input type="text" name="designation" value={formData.designation} onChange={handleInput} placeholder="e.g. Director" className={inputClass} /></div>
                                        <div className="md:col-span-2">
                <label className={labelClass}>Coordinator Code / Name <span className="text-slate-400 font-medium text-[9px]">(Optional)</span></label>
                <input type="text" name="coordinatorName" value={formData.coordinatorName} onChange={handleInput} placeholder="e.g. CFAC-COORD-01" className={inputClass} />
            </div>
        </div>
                                        
                                        <div className="pt-6 mt-2 border-t border-slate-100">
                                            <div className="flex items-center gap-2 mb-4">
                                                <div className="p-1.5 bg-rose-100 text-rose-500 rounded-md"><FaMapMarkerAlt className="text-sm" /></div>
                                                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Registered Location</h3>
                                            </div>
                                            
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                                <div>
                                                    <label className={labelClass}>State / UT *</label>
                                                    <select name="state" value={formData.state} onChange={handleInput} className={inputClass}>
                                                        <option value="">Select State...</option>
                                                        {indianStates.map(state => <option key={state} value={state}>{state}</option>)}
                                                    </select>
                                                </div>
                                                <div><label className={labelClass}>District *</label><input type="text" name="district" value={formData.district} onChange={handleInput} className={inputClass} /></div>
                                                <div><label className={labelClass}>City / Town *</label><input type="text" name="town" value={formData.town} onChange={handleInput} className={inputClass} /></div>
                                                <div><label className={labelClass}>Pincode *</label><input type="text" name="pincode" value={formData.pincode} onChange={handleInput} className={inputClass} /></div>
                                            </div>
                                            <label className={labelClass}>Full Address Line</label>
                                            <input type="text" name="address" value={formData.address} onChange={handleInput} placeholder="Building, Street Name, Landmark" className={inputClass} />
                                        </div>
                                    </div>
                                )}

                                {/* ================= STEP 2: Academics & Disciplines ================= */}
                                {step === 2 && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white text-xl shadow-md shadow-teal-200"><FaUserTie /></div>
                                            <div>
                                                <h2 className="text-xl font-black text-slate-800">Academics & Artistry</h2>
                                                <p className="text-slate-500 text-xs font-medium mt-0.5">Define the creative essence of your institution.</p>
                                            </div>
                                        </div>

                                        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                                            <div className="md:col-span-2"><label className={labelClass}>Head of Institution (Name) *</label><input type="text" name="principalName" value={formData.principalName} onChange={handleInput} className={inputClass} /></div>
                                            <div><label className={labelClass}>Total Students</label><input type="number" name="studentCount" value={formData.studentCount} onChange={handleInput} className={inputClass} placeholder="0" /></div>
                                            <div><label className={labelClass}>Total Faculty</label><input type="number" name="teacherCount" value={formData.teacherCount} onChange={handleInput} className={inputClass} placeholder="0" /></div>
                                        </div>

                                        <div>
                                            <label className="block text-[10px] font-black text-slate-800 uppercase tracking-widest mb-3">Core Disciplines Offered (Select all that apply)</label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                {Object.entries(disciplines).map(([key, disc]) => (
                                                    <div key={key} className={`border-2 rounded-xl overflow-hidden transition-all duration-300 ${disc.selected ? `${disc.border} ${disc.bg} shadow-sm transform -translate-y-0.5` : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                                                        <label className="flex items-center gap-3 p-3 cursor-pointer">
                                                            <input type="checkbox" checked={disc.selected} onChange={() => toggleDiscipline(key)} className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                                                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg shadow-inner ${disc.selected ? `bg-gradient-to-br ${disc.color} text-white` : 'bg-slate-100 text-slate-400'}`}>
                                                                {disc.icon}
                                                            </div>
                                                            <span className={`font-black text-sm ${disc.selected ? disc.text : 'text-slate-700'}`}>{disc.label}</span>
                                                        </label>
                                                        
                                                        <AnimatePresence>
                                                            {disc.selected && (
                                                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="px-3 pb-3">
                                                                    <div className="pl-3 border-l-2 border-slate-300/30 ml-[2rem]">
                                                                        <input 
                                                                            type="text" 
                                                                            placeholder={`Forms (e.g. ${key === 'dance' ? 'Kathak, Ballet' : key === 'vocal' ? 'Classical, Western' : 'Watercolors'})`} 
                                                                            value={disc.details} 
                                                                            onChange={(e) => handleDisciplineDetails(key, e.target.value)} 
                                                                            className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs outline-none focus:border-indigo-400 shadow-sm"
                                                                        />
                                                                    </div>
                                                                </motion.div>
                                                            )}
                                                        </AnimatePresence>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ================= STEP 3: Verification & Docs ================= */}
                                {step === 3 && (
                                    <div className="space-y-6">
                                        <div className="flex items-center gap-3 mb-6">
                                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center text-white text-xl shadow-md shadow-fuchsia-200"><FaRegFileAlt /></div>
                                            <div>
                                                <h2 className="text-xl font-black text-slate-800">Verification Box</h2>
                                                <p className="text-slate-500 text-xs font-medium mt-0.5">Upload required documents and pick a slot.</p>
                                            </div>
                                        </div>

                                        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 p-5 rounded-2xl mb-6 relative overflow-hidden">
                                            <div className="absolute -right-4 -top-4 text-indigo-500/10 text-6xl"><FaCalendarCheck /></div>
                                            <div className="relative z-10">
                                                <h3 className="font-black text-indigo-900 text-sm mb-1.5">Schedule Onboarding Call</h3>
                                                <p className="text-[11px] text-indigo-700/80 mb-4 font-medium leading-relaxed max-w-sm">Our admin team will reach out to officially welcome you. Please pick a slot at least 24 hours from now.</p>
                                                <input 
                                                    type="datetime-local" name="conversationDateTime" value={formData.conversationDateTime} onChange={handleInput} min={getMinDateTime()}
                                                    className="w-full md:w-2/3 bg-white border border-indigo-200 text-indigo-900 font-bold rounded-lg p-3 text-sm outline-none focus:border-indigo-400 shadow-sm" 
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="border-2 border-dashed border-slate-300 hover:border-purple-400 rounded-2xl p-6 text-center bg-white transition-all relative cursor-pointer group shadow-sm hover:shadow-md">
                                                <input type="file" multiple onChange={(e) => setPersonalFiles(Array.from(e.target.files))} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                                                <div className="w-12 h-12 bg-slate-50 group-hover:bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors">
                                                    <FaIdCard className="text-xl text-slate-400 group-hover:text-purple-500" />
                                                </div>
                                                <p className="text-sm font-black text-slate-800">Applicant KYC Documents <span className="text-rose-500">*</span></p>
                                                <p className="text-[10px] text-slate-500 mt-1 font-medium">Upload Aadhaar / Voter ID and Self Photo</p>
                                                {personalFiles.length > 0 && <div className="mt-3 inline-block bg-purple-100 text-purple-700 text-[10px] font-bold px-3 py-1.5 rounded-full">✓ {personalFiles.length} File(s) Ready</div>}
                                            </div>

                                            <div className="border-2 border-dashed border-slate-300 hover:border-purple-400 rounded-2xl p-6 text-center bg-white transition-all relative cursor-pointer group shadow-sm hover:shadow-md">
                                                <input type="file" multiple onChange={(e) => setOrgFiles(Array.from(e.target.files))} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10" />
                                                <div className="w-12 h-12 bg-slate-50 group-hover:bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-3 transition-colors">
                                                    <FaBuilding className="text-xl text-slate-400 group-hover:text-purple-500" />
                                                </div>
                                                <p className="text-sm font-black text-slate-800">Institution Documents <span className="text-slate-400 font-medium text-xs">(Optional)</span></p>
                                                <p className="text-[10px] text-slate-500 mt-1 font-medium">Registration Certificate, Society or Trust Deed</p>
                                                {orgFiles.length > 0 && <div className="mt-3 inline-block bg-purple-100 text-purple-700 text-[10px] font-bold px-3 py-1.5 rounded-full">✓ {orgFiles.length} File(s) Ready</div>}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* ================= STEP 4: Consent & Payment ================= */}
                                {step === 4 && (
                                    <div className="space-y-6">
                                        <div className="text-center mb-6">
                                            <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center text-3xl text-white mx-auto mb-4 shadow-lg shadow-orange-200 rotate-3"><FaCheckCircle /></div>
                                            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Finalize Association</h2>
                                            <p className="text-slate-500 text-xs font-medium mt-1">You are one step away from joining the foundation.</p>
                                        </div>

                                        <div className="bg-white border border-slate-200 p-5 md:p-6 rounded-2xl shadow-sm text-xs text-slate-600 leading-relaxed space-y-3">
                                            <p className="font-black text-slate-800 text-sm border-b border-slate-100 pb-2">Key Terms of Association</p>
                                            
                                            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-l-4 border-amber-500 p-3 rounded-r-lg my-3">
                                                <p className="text-amber-900 font-bold">
    {requiresPayment 
        ? `A verification fee of ₹${feeAmount}/- is required. If your application is not approved, this fee is fully refunded within 48 to 72 business hours.`
        : "✨ Your institutional verification fee has been officially waived by the administration."
    }
</p>
                                            </div>
                                            
                                            <ul className="space-y-2 font-medium mb-2">
                                                <li className="flex gap-2 items-start"><span className="text-indigo-500">✦</span> <span><strong>Financial Liability:</strong> Student app payments route directly to your registered bank. The institution holds sole liability for these transactions.</span></li>
                                                <li className="flex gap-2 items-start"><span className="text-indigo-500">✦</span> <span><strong>Child Safety:</strong> The portal is strictly for educational purposes (rated 3+). Explicit or inappropriate content will result in immediate termination.</span></li>
                                                <li className="flex gap-2 items-start"><span className="text-indigo-500">✦</span> <span><strong>Annual Renewal:</strong> Association is valid for 1 year. Annual per-student course fees apply separately.</span></li>
                                            </ul>
                                            
                                            <div className="pt-2">
                                                <button type="button" onClick={() => setShowTerms(true)} className="text-indigo-600 font-black hover:text-indigo-800 transition-colors underline decoration-indigo-300 underline-offset-4">
                                                    Read Full Terms & Conditions
                                                </button>
                                            </div>
                                        </div>

                                        <label className="flex items-center gap-4 p-5 bg-slate-50 border-2 border-slate-200 hover:border-indigo-500 rounded-2xl cursor-pointer transition-all group shadow-sm">
                                            <div className="relative flex items-center justify-center shrink-0">
                                                <input type="checkbox" name="acceptTerms" checked={formData.acceptTerms} onChange={handleInput} className="peer w-6 h-6 appearance-none border-2 border-slate-300 rounded-md checked:bg-indigo-600 checked:border-indigo-600 transition-colors cursor-pointer" />
                                                <FaCheckCircle className="absolute text-white opacity-0 peer-checked:opacity-100 pointer-events-none text-xs transition-opacity" />
                                            </div>
                                            <div>
                                                <p className="font-black text-slate-800 text-sm group-hover:text-indigo-700 transition-colors">I accept all Terms & Conditions</p>
                                                <p className="text-[10px] text-slate-500 mt-0.5 font-medium">
    {requiresPayment ? `I agree to pay the ₹${feeAmount} verification fee.` : "I agree to the verification process."}
</p>
                                            </div>
                                        </label>
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Fixed Bottom Navigation */}
                    <div className="absolute bottom-0 left-0 w-full bg-white/90 backdrop-blur-xl border-t border-slate-200/60 p-4 md:p-5 flex justify-between items-center z-50 rounded-b-[2rem]">
                        
                        <button 
                            type="button" 
                            onClick={() => setStep(step - 1)} 
                            className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all ${step === 1 ? 'opacity-0 pointer-events-none' : 'text-slate-600 bg-slate-100 hover:bg-slate-200 hover:text-slate-900'}`}
                        >
                            Back
                        </button>

                        {step < 4 ? (
                            <button type="button" onClick={() => setStep(step + 1)} className="bg-slate-900 hover:bg-black text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-md transition-all active:scale-95 flex items-center gap-2">
                                Continue <span>→</span>
                            </button>
                        ) : (
                            <button 
                                onClick={handleSubmit} 
                                disabled={!formData.acceptTerms || isSubmitting}
                                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-6 py-2.5 rounded-xl font-black text-xs shadow-lg shadow-indigo-200 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2"
                            >
                                {isSubmitting ? (
                                    <> <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Processing... </>
                                ) : requiresPayment ? `Pay ₹${feeAmount} & Submit` : 'Submit Application'}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}