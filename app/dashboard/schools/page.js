"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, MdAddBox, MdClose, MdEdit, MdDeleteOutline, 
  MdContentCopy, MdLocationOn, MdHistory, MdSchool, 
  MdOutlinePayment, MdSecurity, MdWarningAmber, MdCheckCircle, MdInfoOutline,
  MdPalette, MdAccountBalance
} from 'react-icons/md';

export default function ManageSchools() {
  const [schools, setSchools] = useState([]);
  
  // Store raw data and unique streams separately for dynamic filtering
  const [rawStreamsData, setRawStreamsData] = useState([]); 
  const [availableStreams, setAvailableStreams] = useState([]); 
  
  const [availableCourses, setAvailableCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copiedId, setCopiedId] = useState(null); 
  const [copiedAddressId, setCopiedAddressId] = useState(null); 
  
  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [originalPaymentData, setOriginalPaymentData] = useState(null);

  const [formData, setFormData] = useState({
    id: null, name: '', code: '', city: '', state: '', 
    principal_name: '', contact_email: '', contact_phone: '',
    postal_address: '', 
    features_config: {}, 
    streams_offered: [], 
    courses_offered: [], 
    payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
    logo_url: '', signature_url: ''
  });

  // OTP Verification State
  const [otpModal, setOtpModal] = useState({ show: false, otpInput: '', isVerifying: false });

  // --- MASTER TIMELINE STATES ---
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [activeTimelineSchool, setActiveTimelineSchool] = useState(null);
  const [schoolTimeline, setSchoolTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  useEffect(() => {
    fetchSchools();
    fetchDynamicCourses();
  }, []);

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const res = await fetch('https://cfac.in/api/schools');
      const data = await res.json();
      setSchools(data);
    } catch (err) {
      console.error(err);
      setMessage("Failed to load schools.");
    } finally {
      setLoading(false);
    }
  };

  const fetchDynamicCourses = async () => {
      try {
          const res = await fetch('https://cfac.in/api/streams');
          if (res.ok) {
              const data = await res.json();
              setRawStreamsData(data); 
              
              const uniqueStreams = [...new Set(data.map(s => s.category).filter(Boolean))];
              setAvailableStreams(uniqueStreams);
              
              const formatted = data.map(s => s.category ? `${s.category} - ${s.name}` : s.name);
              setAvailableCourses(formatted);
          }
      } catch (err) {
          console.error("Failed to load dynamic courses", err);
      }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleStreamToggle = (stream) => {
      const currentStreams = [...(formData.streams_offered || [])];
      let newStreams;
      
      if (currentStreams.includes(stream)) {
          newStreams = currentStreams.filter(s => s !== stream);
      } else {
          newStreams = [...currentStreams, stream];
      }

      const validCourses = formData.courses_offered.filter(course => {
          return newStreams.some(s => course.startsWith(`${s} - `) || course === s);
      });

      setFormData({ ...formData, streams_offered: newStreams, courses_offered: validCourses });
  };

  const handleCourseToggle = (course) => {
    const current = [...formData.courses_offered];
    if (current.includes(course)) {
      setFormData({ ...formData, courses_offered: current.filter(c => c !== course) });
    } else {
      setFormData({ ...formData, courses_offered: [...current, course] });
    }
  };

  const handleImageUpload = async (e, fieldName) => {
      const file = e.target.files[0];
      if (!file) return;

      const uploadData = new FormData();
      uploadData.append('school_file', file); 

      try {
          const res = await fetch('https://cfac.in/api/upload/school', {
              method: 'POST',
              body: uploadData
          });
          if (res.ok) {
              const data = await res.json();
              const uploadedUrl = data.url || data.photo_url || data.filePath;
              setFormData(prev => ({ ...prev, [fieldName]: uploadedUrl }));
              setMessage("Image uploaded successfully!");
              setTimeout(() => setMessage(''), 3000);
          } else {
              setMessage("Upload failed. Check backend API configuration.");
          }
      } catch (err) {
          console.error(err);
          setMessage("Network error during upload.");
      }
  };

  const openNewForm = () => {
    setFormData({ 
        id: null, name: '', code: '', city: '', state: '', principal_name: '', contact_email: '', contact_phone: '', 
        postal_address: '', features_config: {}, 
        streams_offered: [], 
        courses_offered: [], payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
        logo_url: '', signature_url: '' 
    });
    setOriginalPaymentData(null); 
    setIsEditing(false);
    setShowForm(true);
  };

  const openEditForm = (school) => {
    let parsedCourses = [];
    let parsedStreams = [];
    let parsedFeatures = {};
    
    try { parsedCourses = typeof school.courses_offered === 'string' ? JSON.parse(school.courses_offered) : school.courses_offered; } catch(e){}
    try { parsedStreams = typeof school.streams_offered === 'string' ? JSON.parse(school.streams_offered) : (school.streams_offered || []); } catch(e){}
    try { parsedFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch(e){}
    
    setOriginalPaymentData({
        payment_mode: school.payment_mode || 'UPI',
        upi_id: school.upi_id || '',
        bank_account_no: school.bank_account_no || '',
        bank_ifsc: school.bank_ifsc || '',
        razorpay_key: school.razorpay_key || ''
    });

    setFormData({
      id: school.id, name: school.name || '', code: school.code || '', city: school.city || '', state: school.state || '',
      principal_name: school.principal_name || '', contact_email: school.contact_email || '', contact_phone: school.contact_phone || '',
      postal_address: parsedFeatures.postal_address || '', 
      features_config: parsedFeatures,
      streams_offered: parsedStreams, 
      courses_offered: parsedCourses || [],
      payment_mode: school.payment_mode || 'UPI', upi_id: school.upi_id || '', bank_account_no: school.bank_account_no || '', 
      bank_ifsc: school.bank_ifsc || '', razorpay_key: school.razorpay_key || '',
      logo_url: school.logo_url || '', signature_url: school.signature_url || ''
    });
    setIsEditing(true);
    setShowForm(true);
  };

  const performDatabaseSave = async () => {
      setMessage("Saving school profile...");
      const url = isEditing ? `https://cfac.in/api/schools/${formData.id}` : 'https://cfac.in/api/schools';
      const method = isEditing ? 'PUT' : 'POST';

      const payloadToSave = {
          ...formData,
          features_config: {
              ...(formData.features_config || {}), 
              postal_address: formData.postal_address 
          }
      };

      try {
          const saveRes = await fetch(url, {
              method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payloadToSave)
          });
          
          if (saveRes.ok) {
              setMessage(`School ${isEditing ? 'updated' : 'added'} successfully!`);
              setOtpModal({ show: false, otpInput: '', isVerifying: false });
              setShowForm(false);
              fetchSchools();
              setTimeout(() => setMessage(''), 4000);
          } else {
              const errData = await saveRes.json();
              setMessage(`Database Error: ${errData.error}`);
              setOtpModal(prev => ({ ...prev, isVerifying: false }));
          }
      } catch (err) {
          setMessage("Network error during save.");
          setOtpModal(prev => ({ ...prev, isVerifying: false }));
      } finally {
          setLoading(false);
      }
  };

  const handleInitialSubmit = async (e) => {
      e.preventDefault();
      
      if (!formData.streams_offered || formData.streams_offered.length === 0) {
          alert("Please select at least one Stream before saving!");
          return;
      }

      let requiresOtp = false;

      const hasActivePaymentDetails = Boolean(
          formData.upi_id.trim() !== '' || 
          formData.bank_account_no.trim() !== '' || 
          formData.bank_ifsc.trim() !== '' || 
          formData.razorpay_key.trim() !== ''
      );

      if (!isEditing) {
          requiresOtp = hasActivePaymentDetails;
      } 
      else if (originalPaymentData) {
          const paymentFieldsChanged = (
              formData.upi_id !== originalPaymentData.upi_id ||
              formData.bank_account_no !== originalPaymentData.bank_account_no ||
              formData.bank_ifsc !== originalPaymentData.bank_ifsc ||
              formData.razorpay_key !== originalPaymentData.razorpay_key ||
              (formData.payment_mode !== originalPaymentData.payment_mode && hasActivePaymentDetails)
          );

          if (paymentFieldsChanged) {
              requiresOtp = true;
          }
      }

      if (!requiresOtp) {
          setLoading(true);
          await performDatabaseSave();
          return;
      }

      if (!formData.contact_email) {
          alert("Contact Email is required. We must verify payment gateway changes via email.");
          return;
      }

      setLoading(true);
      setMessage("Preparing security verification...");

      let paymentDetailString = '';
      if (formData.payment_mode === 'UPI') paymentDetailString = formData.upi_id;
      else if (formData.payment_mode === 'Bank Transfer') paymentDetailString = `A/C: ${formData.bank_account_no} | IFSC: ${formData.bank_ifsc}`;
      else if (formData.payment_mode === 'Razorpay') paymentDetailString = formData.razorpay_key;

      try {
          const res = await fetch('https://cfac.in/api/schools/send-otp', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                  email: formData.contact_email,
                  school_name: formData.name || formData.code,
                  payment_mode: formData.payment_mode,
                  payment_detail: paymentDetailString
              })
          });
          
          if (res.ok) {
              setMessage('');
              setOtpModal({ show: true, otpInput: '', isVerifying: false });
          } else {
              const err = await res.json();
              setMessage(`Verification Error: ${err.error}`);
          }
      } catch (err) {
          setMessage("Network error while requesting OTP.");
      } finally {
          setLoading(false);
      }
  };

  const handleVerifyOtpAndSave = async () => {
      if (otpModal.otpInput.length !== 6) return alert("Please enter the full 6-digit code.");

      setOtpModal(prev => ({ ...prev, isVerifying: true }));
      setMessage("Verifying code securely...");

      try {
          const verifyRes = await fetch('https://cfac.in/api/schools/verify-otp', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ email: formData.contact_email, otp: otpModal.otpInput })
          });

          if (!verifyRes.ok) {
              const err = await verifyRes.json();
              alert(`OTP Error: ${err.error}`);
              setOtpModal(prev => ({ ...prev, isVerifying: false }));
              setMessage("");
              return;
          }

          await performDatabaseSave();

      } catch (err) {
          setMessage("Network error during verification.");
          setOtpModal(prev => ({ ...prev, isVerifying: false }));
      }
  };

  const deleteSchool = async (id) => {
    if(!confirm("Are you sure you want to delete this school?")) return;
    try {
        await fetch(`https://cfac.in/api/schools/${id}`, { method: 'DELETE' });
        fetchSchools();
    } catch(e) { console.error(e); }
  };

  const handleCopyLink = (schoolCode) => {
      const registrationLink = `${window.location.origin}/apply/${schoolCode}`;
      const textArea = document.createElement("textarea");
      textArea.value = registrationLink;
      document.body.appendChild(textArea);
      textArea.select();
      try {
          document.execCommand('copy');
          setCopiedId(schoolCode);
          setTimeout(() => setCopiedId(null), 2500); 
      } catch (err) {
          console.error('Failed to copy', err);
      }
      document.body.removeChild(textArea);
  };

  const handleCopyAddress = (schoolId, featuresConfigString) => {
      let addressToCopy = '';
      
      try {
          const config = typeof featuresConfigString === 'string' ? JSON.parse(featuresConfigString) : (featuresConfigString || {});
          addressToCopy = config.postal_address || '';
      } catch (e) {
          console.error("Failed to parse config for address");
      }

      if (!addressToCopy || addressToCopy.trim() === '') {
          alert("No postal address has been saved for this institution yet.");
          return;
      }

      const textArea = document.createElement("textarea");
      textArea.value = addressToCopy;
      document.body.appendChild(textArea);
      textArea.select();
      try {
          document.execCommand('copy');
          setCopiedAddressId(schoolId);
          setTimeout(() => setCopiedAddressId(null), 2500); 
      } catch (err) {
          console.error('Failed to copy', err);
      }
      document.body.removeChild(textArea);
  };

  // --- MASTER TIMELINE HANDLER ---
  const openMasterTimeline = async (school) => {
      setActiveTimelineSchool(school);
      setIsTimelineOpen(true);
      setTimelineLoading(true);
      
      try {
          const res = await fetch(`https://cfac.in/api/schools/${school.code}/master-timeline`);
          if (res.ok) {
              setSchoolTimeline(await res.json());
          } else {
              setSchoolTimeline([]);
              console.error("Failed to fetch timeline data.");
          }
      } catch (err) {
          console.error("Network error fetching timeline:", err);
          setSchoolTimeline([]);
      } finally {
          setTimelineLoading(false);
      }
  };

  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `https://cfac.in/api${url}`) : null;

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] absolute inset-0 text-slate-800" style={{ fontFamily: "'Inter', sans-serif" }}>
      
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');`}} />

      {/* --- SECURE OTP OVERLAY MODAL --- */}
      {otpModal.show && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in border border-slate-200">
                  <div className="bg-slate-900 p-6 text-center border-b-4 border-amber-500 relative">
                      <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                          <MdSecurity className="text-3xl text-amber-500" />
                      </div>
                      <h3 className="text-xl font-black text-white uppercase tracking-widest">Security Verification</h3>
                      <p className="text-slate-300 text-sm mt-1">Authorize Payment Gateway Changes</p>
                  </div>
                  
                  <div className="p-8">
                      <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl mb-6 text-center">
                          <p className="text-sm font-bold text-amber-800">
                              A 6-digit OTP has been sent to:<br/>
                              <span className="text-blue-700 block mt-1 tracking-wider text-base">{formData.contact_email}</span>
                          </p>
                      </div>

                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2 block text-center">Enter Verification Code</label>
                      <input 
                          type="text" 
                          maxLength="6"
                          value={otpModal.otpInput} 
                          onChange={(e) => setOtpModal({...otpModal, otpInput: e.target.value.replace(/[^0-9]/g, '')})} 
                          className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none text-center font-mono text-3xl font-black tracking-[1em]" 
                          placeholder="------"
                      />

                      <div className="mt-8 flex gap-3">
                          <button 
                              type="button" 
                              onClick={() => setOtpModal({ show: false, otpInput: '', isVerifying: false })} 
                              className="px-6 py-4 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                          >
                              Cancel
                          </button>
                          <button 
                              type="button" 
                              onClick={handleVerifyOtpAndSave}
                              disabled={otpModal.isVerifying || otpModal.otpInput.length !== 6} 
                              className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-black py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 disabled:opacity-50 disabled:transform-none text-base flex justify-center items-center gap-2"
                          >
                              {otpModal.isVerifying ? (
                                  <> <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Verifying... </>
                              ) : 'Verify & Save'}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* HEADER */}
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0 shadow-sm z-10">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Institutional Configuration</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage CFAC network schools, payment gateways, and branding.</p>
        </div>

        {!showForm && (
            <button 
                onClick={openNewForm}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-md"
            >
                <MdAddBox className="text-lg" /> Onboard Institution
            </button>
        )}
      </div>

      {message && (
          <div className="mx-8 mt-6 px-6 py-3 rounded-full shadow-md font-bold text-sm animate-in slide-in-from-top-2 fade-in bg-slate-800 text-white flex justify-center border border-slate-700">
              {message}
          </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-[1400px] mx-auto space-y-6">
              
              {showForm ? (
                  <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-slate-200 relative animate-in fade-in slide-in-from-bottom-2">
                      <div className="bg-slate-50 px-8 py-5 border-b border-slate-200 flex justify-between items-center">
                          <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                              <MdSchool className="text-blue-600" /> 
                              {isEditing ? 'Edit Institution Details' : 'Register New Institution'}
                          </h3>
                          <button type="button" onClick={() => setShowForm(false)} className="p-2 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors">
                              <MdClose className="text-xl" />
                          </button>
                      </div>

                      <form onSubmit={handleInitialSubmit} className="p-8 space-y-10">
                          
                          {/* --- BASIC DETAILS --- */}
                          <div>
                              <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-100 pb-2">
                                  Basic Information
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                  <div className="lg:col-span-2">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">School Name</label>
                                      <input required type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-900" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">School Code</label>
                                      <input required type="text" name="code" value={formData.code} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-black text-blue-700 uppercase" placeholder="e.g. CFAC-DEL-01" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">City</label>
                                      <input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">State</label>
                                      <input type="text" name="state" value={formData.state} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Principal/Head Name</label>
                                      <input type="text" name="principal_name" value={formData.principal_name} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Contact Email <span className="text-red-500">*</span></label>
                                      <input required type="email" name="contact_email" value={formData.contact_email} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium" placeholder="Required for Payment OTP" />
                                  </div>
                                  <div>
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Contact Phone</label>
                                      <input type="text" name="contact_phone" value={formData.contact_phone} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-medium" />
                                  </div>
                                  
                                  <div className="lg:col-span-4">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Full Postal Address</label>
                                      <textarea name="postal_address" value={formData.postal_address} onChange={handleInputChange} rows="2" className="w-full mt-2 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none text-slate-800 font-medium" placeholder="Enter complete postal address with PIN code..."></textarea>
                                  </div>
                              </div>
                          </div>

                          {/* --- BRANDING & SIGNATURES --- */}
                          <div className="bg-amber-50/50 p-6 md:p-8 rounded-2xl border border-amber-100">
                              <h4 className="text-xs font-black text-amber-800 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-amber-200/50 pb-2">
                                  <MdPalette className="text-base" /> Branding & Signatures (For ID Cards)
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  
                                  <div className="bg-white p-5 rounded-xl border border-amber-200 shadow-sm flex flex-col gap-3">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">School Logo</label>
                                      {formData.logo_url && (
                                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 w-max mb-2">
                                              <img src={getImageUrl(formData.logo_url)} className="h-16 object-contain" alt="Logo" />
                                          </div>
                                      )}
                                      <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'logo_url')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer" />
                                      <input type="text" name="logo_url" value={formData.logo_url} onChange={handleInputChange} placeholder="Or paste logo URL manually..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-xs font-mono text-slate-500" />
                                  </div>

                                  <div className="bg-white p-5 rounded-xl border border-amber-200 shadow-sm flex flex-col gap-3">
                                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Principal's Signature</label>
                                      {formData.signature_url && (
                                          <div className="bg-slate-50 p-2 rounded-lg border border-slate-200 w-max mb-2">
                                              <img src={getImageUrl(formData.signature_url)} className="h-12 object-contain mix-blend-multiply" alt="Signature" />
                                          </div>
                                      )}
                                      <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'signature_url')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer" />
                                      <input type="text" name="signature_url" value={formData.signature_url} onChange={handleInputChange} placeholder="Or paste signature URL manually..." className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-xs font-mono text-slate-500" />
                                  </div>

                              </div>
                          </div>

                          {/* --- PAYMENT GATEWAY CONFIGURATION --- */}
                          <div className="bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
                              <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🔒</div>
                              <h4 className="text-xs font-black text-amber-400 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-slate-700 pb-2 relative z-10">
                                  <MdOutlinePayment className="text-base" /> Secure Fee Collection Gateway
                              </h4>
                              
                              <div className="mb-6 relative z-10">
                                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Primary Collection Mode</label>
                                  <select name="payment_mode" value={formData.payment_mode} onChange={handleInputChange} className="w-full md:w-1/3 mt-2 p-3 bg-slate-800 border border-slate-600 rounded-xl font-black text-white focus:ring-2 focus:ring-amber-500 outline-none shadow-sm cursor-pointer">
                                      <option value="UPI">UPI / QR Code</option>
                                      <option value="Bank Transfer">Direct Bank Transfer</option>
                                      <option value="Razorpay">Razorpay Gateway</option>
                                  </select>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-slate-800/50 p-6 rounded-2xl border border-slate-700 relative z-10">
                                  {formData.payment_mode === 'UPI' && (
                                      <div className="col-span-full md:col-span-1">
                                          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">School UPI ID</label>
                                          <input type="text" name="upi_id" value={formData.upi_id} onChange={handleInputChange} placeholder="e.g. schoolname@sbi" className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-bold text-white transition-colors" />
                                      </div>
                                  )}

                                  {formData.payment_mode === 'Bank Transfer' && (
                                      <>
                                          <div>
                                              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Account Number</label>
                                              <input type="text" name="bank_account_no" value={formData.bank_account_no} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-mono font-bold tracking-widest text-white transition-colors" />
                                          </div>
                                          <div>
                                              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">IFSC Code</label>
                                              <input type="text" name="bank_ifsc" value={formData.bank_ifsc} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-mono uppercase text-white transition-colors" />
                                          </div>
                                      </>
                                  )}

                                  {formData.payment_mode === 'Razorpay' && (
                                      <div className="col-span-full lg:col-span-2">
                                          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Razorpay Key ID</label>
                                          <input type="text" name="razorpay_key" value={formData.razorpay_key} onChange={handleInputChange} placeholder="rzp_live_xxxxxxxxxxxxxx" className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-mono text-white transition-colors" />
                                      </div>
                                  )}
                              </div>
                              
                              <div className="mt-4 text-[11px] font-bold text-amber-500 flex items-center gap-2 bg-amber-500/10 w-fit px-3 py-1.5 rounded-lg border border-amber-500/20">
                                  <MdWarningAmber className="text-base" /> Changing sensitive payment details requires email OTP verification for security.
                              </div>
                          </div>

                          {/* --- DYNAMIC STREAMS & COURSES --- */}
                          <div className="bg-indigo-50/30 p-6 md:p-8 rounded-2xl border border-indigo-100">
                              <div className="mb-8">
                                  <h4 className="text-xs font-black text-indigo-700 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-indigo-100 pb-2">
                                      1. Select Authorized Streams
                                  </h4>
                                  {availableStreams.length === 0 ? (
                                      <p className="text-sm font-bold text-indigo-400">Loading available streams from database...</p>
                                  ) : (
                                      <div className="flex flex-wrap gap-3">
                                          {availableStreams.map(stream => (
                                              <button 
                                                  type="button" 
                                                  key={stream} 
                                                  onClick={() => handleStreamToggle(stream)} 
                                                  className={`px-5 py-2.5 rounded-xl text-sm font-bold border-2 transition-all shadow-sm ${formData.streams_offered?.includes(stream) ? 'bg-indigo-600 border-indigo-600 text-white transform scale-105' : 'bg-white border-indigo-100 text-indigo-700 hover:border-indigo-300'}`}
                                              >
                                                  {formData.streams_offered?.includes(stream) ? '✓ ' : '+ '}{stream}
                                              </button>
                                          ))}
                                      </div>
                                  )}
                              </div>

                              <div>
                                  <h4 className="text-xs font-black text-emerald-700 uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-emerald-100 pb-2">
                                      2. Select Authorized Courses
                                  </h4>
                                  
                                  {!(formData.streams_offered?.length > 0) ? (
                                      <div className="p-4 bg-white border border-amber-200 rounded-xl text-amber-700 text-sm font-bold shadow-sm flex items-center gap-2">
                                          <MdWarningAmber className="text-lg" /> Please select at least one Stream above to view available courses!
                                      </div>
                                  ) : (
                                      <div className="flex flex-wrap gap-3">
                                          {rawStreamsData
                                              .filter(s => (formData.streams_offered || []).includes(s.category))
                                              .map(s => {
                                                  const courseName = s.category ? `${s.category} - ${s.name}` : s.name;
                                                  return (
                                                      <button 
                                                          type="button" 
                                                          key={courseName} 
                                                          onClick={() => handleCourseToggle(courseName)} 
                                                          className={`px-4 py-2 rounded-lg text-xs font-bold border-2 transition-all shadow-sm ${formData.courses_offered.includes(courseName) ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-emerald-100 text-emerald-700 hover:border-emerald-300'}`}
                                                      >
                                                          {formData.courses_offered.includes(courseName) ? '✓ ' : '+ '}{courseName}
                                                      </button>
                                                  );
                                              })
                                          }
                                      </div>
                                  )}
                              </div>
                          </div>

                          <div className="pt-6 border-t border-slate-200 flex gap-4">
                              <button type="button" onClick={() => setShowForm(false)} className="px-8 py-4 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors shadow-sm">
                                  Cancel
                              </button>
                              <button type="submit" disabled={loading} className="flex-1 bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 text-base disabled:opacity-50 flex items-center justify-center gap-2">
                                  {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : '💾 Save Profile'}
                              </button>
                          </div>
                      </form>
                  </div>
              ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                      {loading && schools.length === 0 ? (
                          <div className="col-span-full text-center py-12 text-slate-400 font-bold animate-pulse">Loading CFAC Network...</div>
                      ) : schools.map(school => {
                          let displayStreams = [];
                          try {
                              displayStreams = typeof school.streams_offered === 'string' ? JSON.parse(school.streams_offered) : (school.streams_offered || []);
                          } catch(e){}

                          return (
                          <div key={school.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col group">
                              <div className="p-6 border-b border-slate-50 flex-1 relative bg-gradient-to-b from-white to-slate-50/50">
                                  {school.logo_url && (
                                      <img src={getImageUrl(school.logo_url)} className="absolute top-6 right-6 w-12 h-12 object-contain opacity-40 mix-blend-multiply group-hover:opacity-100 transition-opacity" alt="Logo" />
                                  )}
                                  <div className="flex justify-start items-center gap-2 mb-4">
                                      <span className="bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-black px-2.5 py-0.5 rounded uppercase tracking-widest">{school.code}</span>
                                      <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-widest flex items-center gap-1 ${school.payment_mode === 'UPI' ? 'bg-purple-50 text-purple-700 border-purple-200' : school.payment_mode === 'Razorpay' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                          <MdAccountBalance className="text-xs" /> {school.payment_mode}
                                      </span>
                                  </div>
                                  <h3 className="text-lg font-black text-slate-900 leading-tight mb-1.5 pr-14">{school.name}</h3>
                                  <p className="text-xs text-slate-500 font-semibold flex items-center gap-1.5 mb-4"><MdLocationOn className="text-slate-400" /> {school.city}, {school.state}</p>
                                  
                                  {displayStreams.length > 0 && (
                                      <div className="flex flex-wrap gap-1.5 mt-2">
                                          {displayStreams.map(st => (
                                              <span key={st} className="bg-blue-50 text-blue-700 border border-blue-100 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">{st}</span>
                                          ))}
                                      </div>
                                  )}
                              </div>
                              
                              <div className="bg-slate-50/80 p-5 flex flex-col gap-3 border-t border-slate-100">
                                  <div className="flex items-center gap-2">
                                      <button 
                                          onClick={() => handleCopyLink(school.code)} 
                                          className={`flex-1 font-bold py-2 rounded-lg transition-colors text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 border shadow-sm ${copiedId === school.code ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200'}`}
                                      >
                                          {copiedId === school.code ? <><MdCheckCircle className="text-sm" /> Copied</> : <><MdContentCopy className="text-sm" /> Copy Link</>}
                                      </button>

                                      <button 
                                          onClick={() => handleCopyAddress(school.id, school.features_config)} 
                                          className={`flex-1 font-bold py-2 rounded-lg transition-colors text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 border shadow-sm ${copiedAddressId === school.id ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-blue-600 hover:border-blue-200'}`}
                                      >
                                          {copiedAddressId === school.id ? <><MdCheckCircle className="text-sm" /> Copied</> : <><MdLocationOn className="text-sm" /> Address</>}
                                      </button>
                                  </div>

                                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                                      <button 
                                          onClick={() => openMasterTimeline(school)}
                                          className="flex-1 bg-white border border-slate-200 text-slate-600 font-bold py-2 rounded-lg hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 transition-colors text-[11px] uppercase tracking-wider shadow-sm flex items-center justify-center gap-1.5"
                                      >
                                          <MdHistory className="text-sm" /> View Timeline
                                      </button>
                                      
                                      <div className="flex gap-2">
                                          <button 
                                              onClick={() => openEditForm(school)} 
                                              className="w-9 h-9 flex items-center justify-center bg-white border border-slate-200 text-slate-500 rounded-lg hover:bg-blue-50 hover:text-blue-600 hover:border-blue-300 transition-colors shadow-sm"
                                              title="Edit Institution"
                                          >
                                              <MdEdit className="text-base" />
                                          </button>
                                          <button 
                                              onClick={() => deleteSchool(school.id)} 
                                              className="w-9 h-9 flex items-center justify-center bg-white border border-slate-200 text-slate-400 rounded-lg hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors shadow-sm"
                                              title="Delete Institution"
                                          >
                                              <MdDeleteOutline className="text-base" />
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          </div>
                      )})}
                  </div>
              )}
          </div>
      </div>

      {/* ================================================================= */}
      {/* MODAL: STRICT VIEW-ONLY MASTER TIMELINE (SLIDE OVER) */}
      {/* ================================================================= */}
      {isTimelineOpen && activeTimelineSchool && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsTimelineOpen(false)}></div>
              
              <div className="w-full max-w-lg bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300" style={{ fontFamily: "'Inter', sans-serif" }}>
                  <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-start shrink-0">
                      <div>
                          <h3 className="text-lg font-black text-slate-900 mb-1 leading-snug flex items-center gap-2"><MdHistory className="text-blue-600" /> Master Timeline</h3>
                          <p className="text-xs font-bold text-slate-500 truncate w-64">{activeTimelineSchool.name}</p>
                      </div>
                      <button onClick={() => setIsTimelineOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors shrink-0">
                          <MdClose className="text-xl" />
                      </button>
                  </div>

                  <div className="bg-blue-50/50 p-4 border-b border-blue-100 shrink-0">
                      <p className="text-xs font-semibold text-blue-800 flex items-center gap-1.5">
                          <MdInfoOutline className="text-base" /> Strict view-only mode. Aggregating logs from Exam Ops and Work Registers.
                      </p>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30 custom-scrollbar">
                      {timelineLoading ? (
                          <div className="text-center py-10">
                              <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
                              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Aggregating Records...</p>
                          </div>
                      ) : schoolTimeline.length > 0 ? (
                          schoolTimeline.map((note, idx) => (
                              <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                  <div className="flex justify-between items-start mb-3 gap-2">
                                      <div className="flex items-center gap-2">
                                          <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{note.addedBy}</span>
                                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest ${note.source === 'Work Register' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : note.source === 'Exam Ops' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                              {note.source || 'System'}
                                          </span>
                                      </div>
                                      <span className="text-[10px] font-bold text-slate-400 shrink-0">
                                          {new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                      </span>
                                  </div>
                                  <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap leading-relaxed border-l-2 border-blue-200 pl-3 py-0.5">{note.text}</p>
                              </div>
                          ))
                      ) : (
                          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 border-dashed">
                              <MdHistory className="text-4xl text-slate-200 mx-auto mb-2" />
                              <p className="text-sm font-semibold text-slate-400">No timeline events recorded for this institution.</p>
                          </div>
                      )}
                  </div>
              </div>
          </div>
      )}

    </div>
  );
}