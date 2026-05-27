"use client";
import React, { useState, useEffect } from 'react';

export default function ManageSchools() {
  const [schools, setSchools] = useState([]);
  
  // NEW: Store raw data and unique streams separately for dynamic filtering
  const [rawStreamsData, setRawStreamsData] = useState([]); 
  const [availableStreams, setAvailableStreams] = useState([]); 
  
  const [availableCourses, setAvailableCourses] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copiedId, setCopiedId] = useState(null); 
  const [copiedAddressId, setCopiedAddressId] = useState(null); // NEW: State for copying address
  
  // Form State
  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  
  // State to hold the original payment details for comparison
  const [originalPaymentData, setOriginalPaymentData] = useState(null);

  const [formData, setFormData] = useState({
    id: null, name: '', code: '', city: '', state: '', 
    principal_name: '', contact_email: '', contact_phone: '',
    postal_address: '', // The frontend state for the address
    features_config: {}, // The "Magic Backpack" to store it safely
    streams_offered: [], // NEW: Array to hold selected streams
    courses_offered: [], 
    payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
    logo_url: '', signature_url: ''
  });

  // OTP Verification State
  const [otpModal, setOtpModal] = useState({ show: false, otpInput: '', isVerifying: false });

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
              setRawStreamsData(data); // Store the raw objects to filter later
              
              // Extract unique streams (categories like "Dance", "Art & Craft")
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

  // NEW: Handler for selecting/deselecting Streams
  const handleStreamToggle = (stream) => {
      const currentStreams = [...(formData.streams_offered || [])];
      let newStreams;
      
      if (currentStreams.includes(stream)) {
          newStreams = currentStreams.filter(s => s !== stream);
      } else {
          newStreams = [...currentStreams, stream];
      }

      // Smart UX: Automatically unselect courses if their parent stream is deselected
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
        streams_offered: [], // NEW: Reset streams array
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
      streams_offered: parsedStreams, // NEW: Load existing streams
      courses_offered: parsedCourses || [],
      payment_mode: school.payment_mode || 'UPI', upi_id: school.upi_id || '', bank_account_no: school.bank_account_no || '', 
      bank_ifsc: school.bank_ifsc || '', razorpay_key: school.razorpay_key || '',
      logo_url: school.logo_url || '', signature_url: school.signature_url || ''
    });
    setIsEditing(true);
    setShowForm(true);
  };

  // =====================================================================
  // THE ACTUAL DATABASE SAVE FUNCTION
  // =====================================================================
  const performDatabaseSave = async () => {
      setMessage("Saving school profile...");
      const url = isEditing ? `https://cfac.in/api/schools/${formData.id}` : 'https://cfac.in/api/schools';
      const method = isEditing ? 'PUT' : 'POST';

      // SECURELY UPDATE JSON WITHOUT DESTROYING OLD DATA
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

  // =====================================================================
  // SMART INTERCEPTOR: DECIDES IF OTP IS NEEDED OR BYPASSED
  // =====================================================================
  const handleInitialSubmit = async (e) => {
      e.preventDefault();
      
      // NEW VALIDATION: Ensure at least one stream is selected
      if (!formData.streams_offered || formData.streams_offered.length === 0) {
          alert("Please select at least one Stream before saving!");
          return;
      }

      let requiresOtp = false;

      // 1. Check if the user actually typed any payment routing details
      const hasActivePaymentDetails = Boolean(
          formData.upi_id.trim() !== '' || 
          formData.bank_account_no.trim() !== '' || 
          formData.bank_ifsc.trim() !== '' || 
          formData.razorpay_key.trim() !== ''
      );

      if (!isEditing) {
          // NEW SCHOOL: Only require OTP if they actually entered payment info
          requiresOtp = hasActivePaymentDetails;
      } 
      else if (originalPaymentData) {
          // EDITING SCHOOL: Require OTP if the text fields changed
          const paymentFieldsChanged = (
              formData.upi_id !== originalPaymentData.upi_id ||
              formData.bank_account_no !== originalPaymentData.bank_account_no ||
              formData.bank_ifsc !== originalPaymentData.bank_ifsc ||
              formData.razorpay_key !== originalPaymentData.razorpay_key ||
              // Also trigger if they changed the dropdown mode AND have active details
              (formData.payment_mode !== originalPaymentData.payment_mode && hasActivePaymentDetails)
          );

          if (paymentFieldsChanged) {
              requiresOtp = true;
          }
      }

      // If no OTP is needed, save directly to the database!
      if (!requiresOtp) {
          setLoading(true);
          await performDatabaseSave();
          return;
      }

      // If OTP IS needed, ensure we have an email to send it to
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

  // =====================================================================
  // OTP VERIFIER
  // =====================================================================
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

  // =====================================================================
  // NEW: COPY POSTAL ADDRESS LOGIC
  // =====================================================================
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

  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `https://cfac.in/api${url}`) : null;

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12 font-sans relative">
      
      {/* --- SECURE OTP OVERLAY MODAL --- */}
      {otpModal.show && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in border border-slate-200">
                  <div className="bg-slate-900 p-6 text-center border-b-4 border-amber-500">
                      <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                          <span className="text-3xl">🛡️</span>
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
                              className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-black py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 disabled:opacity-50 disabled:transform-none text-lg flex justify-center items-center gap-2"
                          >
                              {otpModal.isVerifying ? (
                                  <> <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Verifying... </>
                              ) : 'Verify & Save'}
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      )}

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 border-l-4 border-l-blue-600 flex justify-between items-center">
        <div>
            <h2 className="text-2xl font-extrabold text-gray-900">Associated Institution configuration</h2>
            <p className="text-gray-500 text-sm mt-1">Manage CFAC institutes, payment gateways, and institutional branding.</p>
        </div>
        {!showForm && (
            <button onClick={openNewForm} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-colors">
                + Onboard new institution
            </button>
        )}
      </div>

      {message && (
          <div className="bg-slate-800 text-white p-4 rounded-xl font-bold text-center shadow-lg border border-slate-700 animate-fade-in">
              {message}
          </div>
      )}

      {showForm ? (
          <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-gray-200 relative">
              <div className="bg-gray-50 px-8 py-5 border-b border-gray-200 flex justify-between items-center">
                  <h3 className="text-xl font-black text-gray-800">{isEditing ? 'Edit School Details' : 'Register New School'}</h3>
                  <button type="button" onClick={() => setShowForm(false)} className="text-gray-400 hover:text-red-500 font-bold">✕ Close</button>
              </div>

              <form onSubmit={handleInitialSubmit} className="p-8 space-y-10">
                  
                  {/* --- BASIC DETAILS --- */}
                  <div>
                      <h4 className="text-sm font-extrabold text-blue-600 uppercase tracking-widest mb-6 flex items-center gap-2">
                          <span className="bg-blue-100 p-2 rounded-lg">🏫</span> Basic Information
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                          <div className="lg:col-span-2">
                              <label className="text-xs font-bold text-gray-500 uppercase">School Name</label>
                              <input required type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase">School Code</label>
                              <input required type="text" name="code" value={formData.code} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-black text-blue-700 uppercase" placeholder="e.g. CFAC-DEL-01" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase">City</label>
                              <input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase">State</label>
                              <input type="text" name="state" value={formData.state} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase">Principal/Head Name</label>
                              <input type="text" name="principal_name" value={formData.principal_name} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase">Contact Email <span className="text-red-500">*</span></label>
                              <input required type="email" name="contact_email" value={formData.contact_email} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Required for Payment OTP" />
                          </div>
                          <div>
                              <label className="text-xs font-bold text-gray-500 uppercase">Contact Phone</label>
                              <input type="text" name="contact_phone" value={formData.contact_phone} onChange={handleInputChange} className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none" />
                          </div>
                          
                          {/* NEW FIELD: POSTAL ADDRESS */}
                          <div className="lg:col-span-4">
                              <label className="text-xs font-bold text-gray-500 uppercase">Full Postal Address</label>
                              <textarea name="postal_address" value={formData.postal_address} onChange={handleInputChange} rows="2" className="w-full mt-2 p-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none" placeholder="Enter complete postal address with PIN code..."></textarea>
                          </div>
                      </div>
                  </div>

                  {/* --- BRANDING & SIGNATURES --- */}
                  <div className="bg-amber-50/50 p-6 md:p-8 rounded-2xl border border-amber-100">
                      <h4 className="text-sm font-extrabold text-amber-800 uppercase tracking-widest mb-6 flex items-center gap-2">
                          <span className="bg-amber-100 p-2 rounded-lg">🎨</span> Branding & Signatures (For ID Cards)
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          
                          {/* School Logo */}
                          <div className="bg-white p-5 rounded-xl border border-amber-200 shadow-sm flex flex-col gap-3">
                              <label className="text-xs font-bold text-gray-500 uppercase">School Logo</label>
                              {formData.logo_url && (
                                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 w-max mb-2">
                                      <img src={getImageUrl(formData.logo_url)} className="h-16 object-contain" alt="Logo" />
                                  </div>
                              )}
                              <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'logo_url')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer" />
                              <input type="text" name="logo_url" value={formData.logo_url} onChange={handleInputChange} placeholder="Or paste logo URL manually..." className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-xs font-mono text-gray-500" />
                          </div>

                          {/* Principal Signature */}
                          <div className="bg-white p-5 rounded-xl border border-amber-200 shadow-sm flex flex-col gap-3">
                              <label className="text-xs font-bold text-gray-500 uppercase">Principal's Signature</label>
                              {formData.signature_url && (
                                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-200 w-max mb-2">
                                      <img src={getImageUrl(formData.signature_url)} className="h-12 object-contain mix-blend-multiply" alt="Signature" />
                                  </div>
                              )}
                              <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'signature_url')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-amber-50 file:text-amber-700 hover:file:bg-amber-100 cursor-pointer" />
                              <input type="text" name="signature_url" value={formData.signature_url} onChange={handleInputChange} placeholder="Or paste signature URL manually..." className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-amber-500 outline-none text-xs font-mono text-gray-500" />
                          </div>

                      </div>
                  </div>

                  {/* --- PAYMENT GATEWAY CONFIGURATION --- */}
                  <div className="bg-slate-900 p-6 md:p-8 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-4 opacity-10 text-6xl">🔒</div>
                      <h4 className="text-sm font-extrabold text-amber-400 uppercase tracking-widest mb-6 flex items-center gap-2 relative z-10">
                          <span className="bg-amber-500/20 text-amber-300 p-2 rounded-lg">💳</span> Secure Fee Collection Gateway
                      </h4>
                      
                      <div className="mb-6 relative z-10">
                          <label className="text-xs font-bold text-slate-400 uppercase">Primary Collection Mode</label>
                          <select name="payment_mode" value={formData.payment_mode} onChange={handleInputChange} className="w-full md:w-1/3 mt-2 p-3 bg-slate-800 border border-slate-600 rounded-xl font-black text-white focus:ring-2 focus:ring-amber-500 outline-none shadow-sm">
                              <option value="UPI">UPI / QR Code</option>
                              <option value="Bank Transfer">Direct Bank Transfer</option>
                              <option value="Razorpay">Razorpay Gateway</option>
                          </select>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-slate-800/50 p-6 rounded-2xl border border-slate-700 relative z-10">
                          {formData.payment_mode === 'UPI' && (
                              <div className="col-span-full md:col-span-1">
                                  <label className="text-xs font-bold text-slate-400 uppercase">School UPI ID</label>
                                  <input type="text" name="upi_id" value={formData.upi_id} onChange={handleInputChange} placeholder="e.g. schoolname@sbi" className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-bold text-white transition-colors" />
                              </div>
                          )}

                          {formData.payment_mode === 'Bank Transfer' && (
                              <>
                                  <div>
                                      <label className="text-xs font-bold text-slate-400 uppercase">Account Number</label>
                                      <input type="text" name="bank_account_no" value={formData.bank_account_no} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-mono font-bold tracking-widest text-white transition-colors" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-bold text-slate-400 uppercase">IFSC Code</label>
                                      <input type="text" name="bank_ifsc" value={formData.bank_ifsc} onChange={handleInputChange} className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-mono uppercase text-white transition-colors" />
                                  </div>
                              </>
                          )}

                          {formData.payment_mode === 'Razorpay' && (
                              <div className="col-span-full lg:col-span-2">
                                  <label className="text-xs font-bold text-slate-400 uppercase">Razorpay Key ID</label>
                                  <input type="text" name="razorpay_key" value={formData.razorpay_key} onChange={handleInputChange} placeholder="rzp_live_xxxxxxxxxxxxxx" className="w-full mt-2 p-3 bg-slate-900 border border-slate-600 rounded-xl focus:border-amber-500 outline-none font-mono text-white transition-colors" />
                              </div>
                          )}
                      </div>
                      
                      <div className="mt-4 text-xs font-bold text-amber-500 flex items-center gap-2">
                          <span>⚠️</span> Changing sensitive payment details requires email OTP verification for security. Basic details save instantly.
                      </div>
                  </div>

                  {/* ========================================================= */}
                  {/* NEW DYNAMIC STREAMS & COURSES SECTION */}
                  {/* ========================================================= */}
                  <div className="bg-indigo-50/30 p-6 md:p-8 rounded-2xl border border-indigo-100">
                      
                      {/* --- STREAMS SELECTION --- */}
                      <div className="mb-8">
                          <h4 className="text-sm font-extrabold text-indigo-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                              <span className="bg-indigo-100 p-2 rounded-lg">🏫</span> 1. Select Authorized Streams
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
                                          className={`px-5 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${formData.streams_offered?.includes(stream) ? 'bg-indigo-600 border-indigo-600 text-white shadow-md transform scale-105' : 'bg-white border-indigo-100 text-indigo-700 hover:border-indigo-300'}`}
                                      >
                                          {formData.streams_offered?.includes(stream) ? '✓ ' : '+ '}{stream}
                                      </button>
                                  ))}
                              </div>
                          )}
                      </div>

                      {/* --- COURSES SELECTION (FILTERS BASED ON STREAM) --- */}
                      <div>
                          <h4 className="text-sm font-extrabold text-green-600 uppercase tracking-widest mb-4 flex items-center gap-2">
                              <span className="bg-green-100 p-2 rounded-lg">📚</span> 2. Select Authorized Courses
                          </h4>
                          
                          {!(formData.streams_offered?.length > 0) ? (
                              <div className="p-4 bg-white border border-yellow-200 rounded-xl text-yellow-700 text-sm font-bold shadow-sm">
                                  ⚠️ Please select at least one Stream above to view available courses!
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
                                                  className={`px-4 py-2 rounded-lg text-xs font-bold border-2 transition-all ${formData.courses_offered.includes(courseName) ? 'bg-green-500 border-green-500 text-white shadow-md' : 'bg-white border-green-100 text-green-700 hover:border-green-300'}`}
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
                  {/* ========================================================= */}

                  <div className="pt-6 border-t border-gray-100 flex gap-4">
                      <button type="button" onClick={() => setShowForm(false)} className="px-8 py-4 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors">
                          Cancel
                      </button>
                      <button type="submit" disabled={loading} className="flex-1 bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-transform transform hover:-translate-y-1 text-lg disabled:opacity-50 flex items-center justify-center gap-2">
                          {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : '💾 Save Profile'}
                      </button>
                  </div>
              </form>
          </div>
      ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {loading && schools.length === 0 ? (
                  <div className="col-span-full text-center py-12 text-gray-400 font-bold animate-pulse">Loading CFAC Network...</div>
              ) : schools.map(school => {
                  
                  // Helper to safely parse streams for the UI badge
                  let displayStreams = [];
                  try {
                      displayStreams = typeof school.streams_offered === 'string' ? JSON.parse(school.streams_offered) : (school.streams_offered || []);
                  } catch(e){}

                  return (
                  <div key={school.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm hover:shadow-lg transition-all overflow-hidden flex flex-col">
                      <div className="p-6 border-b border-gray-50 flex-1 relative">
                          {/* Mini Logo Preview */}
                          {school.logo_url && (
                              <img src={getImageUrl(school.logo_url)} className="absolute top-6 right-6 w-10 h-10 object-contain opacity-50" />
                          )}
                          <div className="flex justify-between items-start mb-4">
                              <span className="bg-blue-50 text-blue-700 text-[10px] font-black px-3 py-1 rounded-md uppercase tracking-wider">{school.code}</span>
                              <span className={`text-[10px] font-black px-2 py-1 rounded-md uppercase flex items-center gap-1 ${school.payment_mode === 'UPI' ? 'bg-purple-50 text-purple-700' : school.payment_mode === 'Razorpay' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'}`}>
                                  💳 {school.payment_mode}
                              </span>
                          </div>
                          <h3 className="text-xl font-black text-gray-900 leading-tight mb-1 pr-12">{school.name}</h3>
                          <p className="text-sm text-gray-500 font-medium flex items-center gap-1 mb-3">📍 {school.city}, {school.state}</p>
                          
                          {/* SHOW STREAMS ON THE CARD DASHBOARD */}
                          {displayStreams.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                  {displayStreams.map(st => (
                                      <span key={st} className="bg-indigo-50 text-indigo-700 text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest">{st}</span>
                                  ))}
                              </div>
                          )}
                      </div>
                      
                      <div className="bg-gray-50 p-4 flex flex-col gap-2">
                          <div className="flex gap-2">
                              <button onClick={() => openEditForm(school)} className="flex-1 bg-white border border-gray-200 text-gray-700 font-bold py-2 rounded-xl hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition-colors text-sm">
                                  Edit Setup
                              </button>
                              <button onClick={() => deleteSchool(school.id)} className="px-4 bg-white border border-gray-200 text-red-500 font-bold rounded-xl hover:bg-red-50 transition-colors">
                                  🗑️
                              </button>
                          </div>
                          
                          <button 
                              onClick={() => handleCopyLink(school.code)} 
                              className={`w-full font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 border ${copiedId === school.code ? 'bg-green-50 text-green-700 border-green-200' : 'bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-100'}`}
                          >
                              {copiedId === school.code ? '✅ Link Copied Successfully!' : '🔗 Copy Registration Link'}
                          </button>

                          {/* NEW BUTTON: COPY POSTAL ADDRESS */}
                          <button 
                              onClick={() => handleCopyAddress(school.id, school.features_config)} 
                              className={`w-full font-bold py-2.5 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 border ${copiedAddressId === school.id ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-100'}`}
                          >
                              {copiedAddressId === school.id ? '✅ Address Copied!' : '📍 Copy Postal Address'}
                          </button>
                      </div>
                  </div>
              )})}
          </div>
      )}
    </div>
  );
}