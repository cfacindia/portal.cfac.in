=== SHARED FRONTEND LOGIC SKELETON ===


==================================================
🎨 FRONTEND DESIGN & UI MANIFESTO
==================================================
> **Note to AI:** This project is a frontend-only portal. 
> Heavy JSX/UI code has been truncated from the files below to save context space.
> When generating new components, match the existing design language.
==================================================


--------------------------------------------------
🖥️ FILE: /app/apply/[school_code]/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

export default function PublicRegistrationForm() {
  const params = useParams();
  const schoolCode = params.school_code;

  const [school, setSchool] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null); 
  const [errorMsg, setErrorMsg] = useState('');

  const [streams, setStreams] = useState([]);
  const [allCourses, setAllCourses] = useState([]);

  const [formData, setFormData] = useState({
      name: '', email: '', stream: '', class_grade: '', contact_phone: '',
      father_name: '', mother_name: '', gender: '', dob: '',
      father_occupation: '', mother_occupation: '', address: '',
      age_proof_type: 'Aadhar Card', password: Math.random().toString(36).slice(-6)
  });

  const [files, setFiles] = useState({ photo: null, age_proof: null });

  useEffect(() => {
      fetch(`https://cfac.in/api/schools/code/${schoolCode}`)
          .then(res => {
              if(!res.ok) throw new Error("School not found");
              return res.json();
          })
          .then(data => {
              setSchool(data);
              let parsedCourses = [];
              try { parsedCourses = JSON.parse(data.courses_offered); } catch(e){}
              
              const availableStreams = [...new Set(parsedCourses.map(c => c.includes(" - ") ? c.split(" - ")[0] : "General"))];
              setStreams(availableStreams);
              setAllCourses(parsedCourses);
              setLoading(false);
          })
          .catch(err => {
              setErrorMsg("Invalid School Link. Please contact your school administration.");
              setLoading(false);
          });
  }, [schoolCode]);

  const getFilteredCourses = () => {
      if (!formData.stream) return [];
      return allCourses.filter(c => c.startsWith(formData.stream + " - ")).map(c => c.split(" - ")[1]);
  };

  const handleTextChange = (e) => setFormData({...formData, [e.target.name]: e.target.value});
  const handleFileChange = (e) => setFiles({...files, [e.target.name]: e.target.files[0]});

  const handleSubmit = async (e) => {
      e.preventDefault();
      setErrorMsg('');

      if (!formData.stream || !formData.class_grade || !formData.name || !formData.email || !formData.contact_phone) {
          setErrorMsg("Please fill out all required fields including Email.");
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
      }

      setSubmitting(true);

      const submitData = new FormData();
      Object.keys(formData).forEach(key => submitData.append(key, formData[key]));
      
      submitData.append('school_code', schoolCode);
      submitData.append('enrollment_status', 'Pending'); 
      
      if(files.photo) submitData.append('photo', files.photo);
      if(files.age_proof) submitData.append('age_proof', files.age_proof);

      try {
          const res = await fetch('https://cfac.in/api/students', { method: 'POST', body: submitData });
          
          if (res.ok) {
              const data = await res.json();
              // FIX: Capture the new reference_no instead of registration_no
              setSuccessData(data.reference_no); 
              window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
              setErrorMsg("Failed to submit application. Please check your network.");
              window.scrollTo({ top: 0, behavior: 'smooth' });
          }
      } catch (err) {
          setErrorMsg("Network error. Could not connect to CFAC server.");
          window.scrollTo({ top: 0, behavior: 'smooth' });
      } finally {
          setSubmitting(false);
      }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/data-deletion/page.js
--------------------------------------------------

"use client";
import React from 'react';

export default function DataDeletion() {
  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/f/[form_id]/page.jsx
--------------------------------------------------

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
        fetch(`https://cfac.in/api/forms/schemas/${formId}`)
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
                    const upRes = await fetch('https://cfac.in/api/upload', { method: 'POST', body: fd });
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
            const response = await fetch('https://cfac.in/api/applications/submit', {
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
                        await fetch('https://cfac.in/api/applications/verify-payment', {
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

    if (!schema) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/I18nProvider.js
--------------------------------------------------

"use client";
import React from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n'; // Points to your i18n.js file in the root

export default function I18nProvider({ children }) {
  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/layout.js
--------------------------------------------------

import I18nProvider from './I18nProvider'; // Import the bridge!

export const metadata = {
  title: "My CFAC Portal",
  description: "Contemporary Foundation For Art and Craft Digital Portal",
};

export default function RootLayout({ children }) {
  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
      setMounted(true);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('https://cfac.in/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('cfac_token', data.token);
        localStorage.setItem('cfac_user', JSON.stringify(data.user));
        window.location.href = '/dashboard';
      } else {
        setError(data.error || 'Invalid credentials. Access denied.');
      }
    } catch (err) {
      setError('Cannot connect to the CFAC secure server.');
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) return null;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/privacy/page.js
--------------------------------------------------

"use client";
import React from 'react';

export default function Privacy() {
  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/refunds/page.js
--------------------------------------------------

"use client";
import React from 'react';

export default function Refunds() {
  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/register-school/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState } from 'react';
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
    
    const [formData, setFormData] = useState({
        institutionType: 'Art School', institutionName: '', officialEmail: '', contactNo: '', designation: '',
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
            
            if (allFiles.length > 0) {
                for (let file of allFiles) {
                    const fileData = new FormData(); fileData.append('photo', file); 
                    const uploadRes = await fetch('https://cfac.in/api/upload', { method: 'POST', body: fileData });
                    if (uploadRes.ok) { const data = await uploadRes.json(); uploadedFileUrls.push(data.photo_url); }
                }
            }

            const response = await fetch('https://cfac.in/api/applications/submit', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ form_type: 'Institution Registration', applicant_email: formData.officialEmail, applicant_phone: formData.contactNo, form_data: { ...formData, subjects: selectedSubjects, uploaded_documents: uploadedFileUrls }, requires_payment: true, amount: 1000 })
            });

            const result = await response.json();
            if (!result.success) throw new Error(result.error);

            const res = await loadRazorpayScript();
            if (!res) throw new Error("Razorpay SDK failed to load.");

            const options = {
                key: result.key_id, amount: result.amount, currency: result.currency, name: "CFAC Foundation", description: "Institutional Registration Fee", image: "https://cfac.in/logo%202.png", order_id: result.order_id,
                handler: async function (response) {
                    const verifyRes = await fetch('https://cfac.in/api/applications/verify-payment', {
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

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/register-school/page.jsx
--------------------------------------------------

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
            
            if (allFiles.length > 0) {
                for (let file of allFiles) {
                    const fileData = new FormData(); fileData.append('photo', file); 
                    const uploadRes = await fetch('https://cfac.in/api/upload', { method: 'POST', body: fileData });
                    if (uploadRes.ok) { const data = await uploadRes.json(); uploadedFileUrls.push(data.photo_url); }
                }
            }

            const response = await fetch('https://cfac.in/api/applications/submit', {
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
                    const verifyRes = await fetch('https://cfac.in/api/applications/verify-payment', {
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

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/registration-success/page.jsx
--------------------------------------------------

"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { FaCheckCircle, FaHome } from 'react-icons/fa';

export default function RegistrationSuccess() {
    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/terms/page.js
--------------------------------------------------

"use client";
import React from 'react';

export default function Terms() {
  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}

