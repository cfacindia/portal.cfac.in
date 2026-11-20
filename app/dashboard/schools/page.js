"use client";
import React, { useState, useEffect } from 'react';
import { 
  MdSearch, MdAddBox, MdClose, MdEdit, MdDeleteOutline, 
  MdContentCopy, MdLocationOn, MdHistory, MdSchool, 
  MdOutlinePayment, MdSecurity, MdWarningAmber, MdCheckCircle, MdInfoOutline,
  MdPalette, MdAccountBalance, MdPerson, MdGroup, MdMessage, MdSend,
  MdVisibility, MdFilterList, MdPhone, MdEmail, MdPushPin, MdBlock, MdRestore,
  MdOutlineAssignment // <-- ADDED FOR THE TASKS TAB
} from 'react-icons/md';
import { FaWhatsapp } from 'react-icons/fa';

export default function ManageSchools() {
  const [schools, setSchools] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  
  const [rawStreamsData, setRawStreamsData] = useState([]); 
  const [availableStreams, setAvailableStreams] = useState([]); 
  const [availableCourses, setAvailableCourses] = useState([]); 
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [copiedId, setCopiedId] = useState(null); 
  const [copiedAddressId, setCopiedAddressId] = useState(null); 
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRM, setFilterRM] = useState('');
  const [activeTab, setActiveTab] = useState('Active'); 

  const [isEditing, setIsEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [viewDetailsSchool, setViewDetailsSchool] = useState(null);
  const [originalPaymentData, setOriginalPaymentData] = useState(null);

  const [formData, setFormData] = useState({
    id: null, name: '', code: '', city: '', state: '', 
    principal_name: '', contact_email: '', contact_phone: '',
    postal_address: '', 
    features_config: { primary_rm: '', followers: [], custom_fields: [] }, 
    streams_offered: [], 
    courses_offered: [], 
    payment_mode: 'UPI', upi_id: '', bank_account_no: '', bank_ifsc: '', razorpay_key: '',
    logo_url: '', signature_url: ''
  });

  const [otpModal, setOtpModal] = useState({ show: false, otpInput: '', isVerifying: false });

  // --- MASTER TIMELINE STATES ---
  const [isTimelineOpen, setIsTimelineOpen] = useState(false);
  const [activeTimelineSchool, setActiveTimelineSchool] = useState(null);
  const [schoolTimeline, setSchoolTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [timelineFilter, setTimelineFilter] = useState('All'); 

  // --- NEW CRM TASKS TAB STATES ---
  const [crmTab, setCrmTab] = useState('Timeline'); 
  const [globalTasks, setGlobalTasks] = useState([]);
  const [schoolSchedule, setSchoolSchedule] = useState(null);

  const [remarkForm, setRemarkForm] = useState({ category: 'Conversation', text: '', conversedWith: '', otherCategory: '' });
  const [isSubmittingRemark, setIsSubmittingRemark] = useState(false);

  useEffect(() => {
    const userStr = localStorage.getItem('cfac_user'); 
    if (userStr) {
        try { setCurrentUser(JSON.parse(userStr)); } catch(e){}
    }

    fetchSchools();
    fetchDynamicCourses();
    fetchAdmins();
  }, []);

  const isChiefAdmin = Number(currentUser?.id) === 1;
  const currentAdminName = currentUser?.name || currentUser?.full_name || 
        admins.find(a => String(a.id) === String(currentUser?.id))?.full_name || 'Admin';

  const fetchSchools = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/schools');
      const data = await res.json();
      setSchools(data);
    } catch (err) {
      console.error(err);
      setMessage("Failed to load schools.");
    } finally {
      setLoading(false);
    }
  };

  const fetchAdmins = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/admins');
          if (res.ok) {
              const data = await res.json();
              setAdmins(data);
          }
      } catch (err) { console.error("Failed to fetch admins", err); }
  };

  const fetchDynamicCourses = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/streams');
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

  const handleAddCustomField = () => {
      setFormData(prev => ({
          ...prev,
          features_config: {
              ...prev.features_config,
              custom_fields: [...(prev.features_config.custom_fields || []), { key: '', value: '' }]
          }
      }));
  };

  const handleCustomFieldChange = (index, field, value) => {
      setFormData(prev => {
          const newFields = [...(prev.features_config.custom_fields || [])];
          newFields[index][field] = value;
          return {
              ...prev,
              features_config: { ...prev.features_config, custom_fields: newFields }
          };
      });
  };

  const handleRemoveCustomField = (index) => {
      setFormData(prev => {
          const newFields = [...(prev.features_config.custom_fields || [])];
          newFields.splice(index, 1);
          return {
              ...prev,
              features_config: { ...prev.features_config, custom_fields: newFields }
          };
      });
  };

  const handleStreamToggle = (stream) => {
      const currentStreams = [...(formData.streams_offered || [])];
      let newStreams;
      let newCourses = [...(formData.courses_offered || [])];
      
      if (currentStreams.includes(stream)) {
          newStreams = currentStreams.filter(s => s !== stream);
          newCourses = newCourses.filter(course => !(course.startsWith(`${stream} - `) || course === stream));
      } else {
          newStreams = [...currentStreams, stream];
          const associatedCourses = rawStreamsData
                .filter(s => s.category === stream)
                .map(s => s.category ? `${s.category} - ${s.name}` : s.name);
          
          associatedCourses.forEach(course => {
              if (!newCourses.includes(course)) newCourses.push(course);
          });
      }

      setFormData({ ...formData, streams_offered: newStreams, courses_offered: newCourses });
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
          const res = await fetch('http://localhost:5000/api/upload/school', {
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
              setMessage("Upload failed. Check backend configuration.");
          }
      } catch (err) {
          setMessage("Network error during upload.");
      }
  };

  const handlePrimaryRmChange = (e) => {
      setFormData(prev => ({
          ...prev,
          features_config: { ...prev.features_config, primary_rm: e.target.value }
      }));
  };

  const handleFollowerToggle = (adminId) => {
      setFormData(prev => {
          const currentFollowers = prev.features_config.followers || [];
          const newFollowers = currentFollowers.includes(adminId)
              ? currentFollowers.filter(id => id !== adminId)
              : [...currentFollowers, adminId];
          return {
              ...prev,
              features_config: { ...prev.features_config, followers: newFollowers }
          };
      });
  };

  const openNewForm = () => {
    setFormData({ 
        id: null, name: '', code: '', city: '', state: '', principal_name: '', contact_email: '', contact_phone: '', 
        postal_address: '', features_config: { primary_rm: '', followers: [], custom_fields: [] }, 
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
      features_config: {
          ...parsedFeatures,
          primary_rm: parsedFeatures.primary_rm || '',
          followers: parsedFeatures.followers || [],
          custom_fields: parsedFeatures.custom_fields || []
      },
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
      const url = isEditing ? `http://localhost:5000/api/schools/${formData.id}` : 'http://localhost:5000/api/schools';
      const method = isEditing ? 'PUT' : 'POST';

      const payloadToSave = { ...formData };
      const currentFeatures = payloadToSave.features_config || {};
      
      payloadToSave.features_config = {
          ...currentFeatures,
          postal_address: formData.postal_address ? formData.postal_address : (currentFeatures.postal_address || '')
      };

      delete payloadToSave.postal_address;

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
          const res = await fetch('http://localhost:5000/api/schools/send-otp', {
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
          const verifyRes = await fetch('http://localhost:5000/api/schools/verify-otp', {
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
    if (!isChiefAdmin) return alert("Security Block: Only the Chief Admin can delete institutions.");
    if (!confirm("Are you sure you want to permanently delete this school?")) return;
    try {
        await fetch(`http://localhost:5000/api/schools/${id}`, { method: 'DELETE' });
        fetchSchools();
    } catch(e) { console.error(e); }
  };

  const toggleSchoolStatus = async (id, currentStatus) => {
      if (!isChiefAdmin) return alert("Security Block: Only the Chief Admin can change institution status.");
      
      const endpoint = currentStatus === 'Active' ? 'disable' : 'enable';
      const actionText = currentStatus === 'Active' ? 'suspend/disable' : 'reactivate';
      
      if (!confirm(`Are you sure you want to ${actionText} this institution? Student and school logins will be ${currentStatus === 'Active' ? 'blocked' : 'restored'}.`)) return;
      
      setLoading(true);
      try {
          const res = await fetch(`http://localhost:5000/api/schools/${id}/${endpoint}`, { method: 'PUT' });
          if (res.ok) {
              setMessage(`Institution ${currentStatus === 'Active' ? 'Suspended' : 'Reactivated'} successfully.`);
              fetchSchools();
              setTimeout(() => setMessage(''), 3000);
          } else {
              const err = await res.json();
              alert(err.error);
          }
      } catch (err) {
          console.error(err);
          alert("Network error toggling status.");
      } finally {
          setLoading(false);
      }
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
      } catch (e) {}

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

  // --- MASTER TIMELINE & CRM ENGINE ---
  const openMasterTimeline = async (school) => {
      setActiveTimelineSchool(school);
      setIsTimelineOpen(true);
      setTimelineLoading(true);
      setTimelineFilter('All'); 
      setCrmTab('Timeline'); // Reset the CRM tab view
      setRemarkForm({ category: 'Conversation', text: '', conversedWith: '', otherCategory: '' });
      
      try {
          const res = await fetch(`http://localhost:5000/api/schools/${school.code}/master-timeline`);
          if (res.ok) setSchoolTimeline(await res.json());
          else setSchoolTimeline([]);

          // FETCH TRACKER TASKS FOR CHECKLIST
          const [tasksRes, schedulesRes] = await Promise.all([
              fetch('http://localhost:5000/api/exam-ops/tracker/tasks'),
              fetch('http://localhost:5000/api/exam-ops/tracker/schedules?session=2026')
          ]);
          
          if (tasksRes.ok) setGlobalTasks(await tasksRes.json());
          
          if (schedulesRes.ok) {
              const schedules = await schedulesRes.json();
              const sch = schedules.find(s => s.school_code === school.code);
              setSchoolSchedule(sch || null);
          }
      } catch (err) {
          console.error("Network error fetching timeline:", err);
          setSchoolTimeline([]);
      } finally {
          setTimelineLoading(false);
      }
  };

  // --- NEW: TOGGLE TASKS DIRECTLY FROM CRM ---
  const toggleTaskFromCrm = async (scheduleId, taskName, isCurrentlyCompleted) => {
      const isCompleted = !isCurrentlyCompleted;
      const completionDate = new Date().toISOString();
      
      try {
          const response = await fetch(`http://localhost:5000/api/exam-ops/tracker/schedules/${scheduleId}/tasks`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ taskName, isCompleted, adminName: currentAdminName, completionDate, remark: '' })
          });

          if (response.ok) {
              // Optically update the modal checklist
              setSchoolSchedule(prev => {
                  let newOps = JSON.parse(JSON.stringify(prev.operations_data || {})); 
                  if (!newOps.tasks_status) newOps.tasks_status = {};
                  
                  if (!isCompleted) {
                      delete newOps.tasks_status[taskName];
                  } else {
                      newOps.tasks_status[taskName] = {
                          completed: true,
                          completedBy: currentAdminName,
                          completedAt: completionDate,
                          remark: ''
                      };
                  }
                  return { ...prev, operations_data: newOps };
              });

              // Fetch fresh timeline so the "Timeline Feed" immediately shows the update
              const freshRes = await fetch(`http://localhost:5000/api/schools/${activeTimelineSchool.code}/master-timeline`);
              if (freshRes.ok) setSchoolTimeline(await freshRes.json());
          } else {
              alert("Failed to update task.");
          }
      } catch (error) {
          alert("Network error.");
      }
  };

  const togglePinRemark = async (logId, isCurrentlyPinned) => {
      try {
          const res = await fetch(`http://localhost:5000/api/schools/timeline/${logId}/pin`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ school_code: activeTimelineSchool.code, is_pinned: !isCurrentlyPinned })
          });
          
          if (res.ok) {
              setSchoolTimeline(prev => prev.map(note => 
                  note.id === logId ? { ...note, is_pinned: !isCurrentlyPinned } : note
              ));
          } else {
              const err = await res.json();
              alert(err.error);
          }
      } catch (err) {
          console.error("Failed to pin remark", err);
      }
  };

  const submitTimelineRemark = async (e) => {
      e.preventDefault();
      if (!remarkForm.text.trim()) return;
      setIsSubmittingRemark(true);

      const finalCategory = remarkForm.category === 'Others' ? remarkForm.otherCategory : remarkForm.category;

      const payload = {
          category: finalCategory,
          conversed_with: remarkForm.category === 'Conversation' ? remarkForm.conversedWith : '',
          text: remarkForm.text,
          added_by: currentAdminName 
      };

      try {
          const res = await fetch(`http://localhost:5000/api/schools/${activeTimelineSchool.code}/timeline`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
          });
          
          if (res.ok) {
              const freshRes = await fetch(`http://localhost:5000/api/schools/${activeTimelineSchool.code}/master-timeline`);
              if (freshRes.ok) setSchoolTimeline(await freshRes.json());
              
              setRemarkForm({ category: 'Conversation', text: '', conversedWith: '', otherCategory: '' });
          } else {
              alert("Failed to save remark. Check backend configuration.");
          }
      } catch (err) {
          console.error(err);
      } finally {
          setIsSubmittingRemark(false);
      }
  };

  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `http://localhost:5000/api${url}`) : null;

  const filteredSchools = schools.filter(school => {
      let config = {};
      try { config = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch(e){}
      
      const currentStatus = school.status || 'Active';
      if (currentStatus !== activeTab) return false;

      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        (school.name || '').toLowerCase().includes(searchLower) ||
        (school.principal_name || '').toLowerCase().includes(searchLower) ||
        (school.contact_phone || '').includes(searchLower) ||
        (school.code || '').toLowerCase().includes(searchLower) ||
        (school.city || '').toLowerCase().includes(searchLower) ||
        (config.postal_address || '').toLowerCase().includes(searchLower);
        
      const matchesRM = filterRM === '' || String(config.primary_rm) === filterRM;
      
      return matchesSearch && matchesRM;
  });

  return (
    <div className="flex flex-col h-full bg-[#f8fafc] absolute inset-0 text-slate-800" style={{ fontFamily: "'Inter', sans-serif" }}>
      
      <style dangerouslySetInnerHTML={{__html: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');`}} />

      {/* --- SECURE OTP OVERLAY MODAL --- */}
      {otpModal.show && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in border border-slate-200">
                  <div className="bg-slate-900 p-6 text-center border-b-4 border-amber-500 relative">
                      <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-3 shadow-lg">
                          <MdSecurity className="text-3xl text-amber-500"/>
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

      {/* --- VIEW DETAILS MODAL --- */}
      {viewDetailsSchool && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                  <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                      <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                              <MdSchool className="text-xl"/>
                          </div>
                          <div>
                              <h2 className="text-lg font-black text-slate-900">{viewDetailsSchool.name}</h2>
                              <p className="text-xs font-bold text-slate-500 tracking-wider uppercase">{viewDetailsSchool.code}</p>
                          </div>
                      </div>
                      <button onClick={() => setViewDetailsSchool(null)} className="p-2 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors">
                          <MdClose className="text-xl"/>
                      </button>
                  </div>
                  
                  <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-8">
                      <div>
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">Institutional Details</h4>
                          <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm">
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Principal / Head</span>
                                  <span className="font-semibold text-slate-800">{viewDetailsSchool.principal_name || 'Not Provided'}</span>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Location</span>
                                  <span className="font-semibold text-slate-800">{viewDetailsSchool.city}{viewDetailsSchool.city && viewDetailsSchool.state ? ', ' : ''}{viewDetailsSchool.state}</span>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Contact Phone</span>
                                  <span className="font-semibold text-slate-800">{viewDetailsSchool.contact_phone || 'N/A'}</span>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Contact Email</span>
                                  <span className="font-semibold text-slate-800">{viewDetailsSchool.contact_email || 'N/A'}</span>
                              </div>
                              <div className="col-span-2">
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Full Postal Address</span>
                                  <span className="font-semibold text-slate-800 whitespace-pre-wrap">
                                      {(() => {
                                          try {
                                              const cfg = typeof viewDetailsSchool.features_config === 'string' ? JSON.parse(viewDetailsSchool.features_config) : (viewDetailsSchool.features_config || {});
                                              return cfg.postal_address || 'No registered postal address.';
                                          } catch(e){ return 'No registered postal address.'; }
                                      })()}
                                  </span>
                              </div>
                          </div>
                      </div>

                      {(() => {
                          let customFields = [];
                          try {
                              const cfg = typeof viewDetailsSchool.features_config === 'string' ? JSON.parse(viewDetailsSchool.features_config) : (viewDetailsSchool.features_config || {});
                              customFields = cfg.custom_fields || [];
                          } catch(e) {}
                          
                          if (customFields.length > 0) {
                              return (
                                  <div>
                                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">Custom Information</h4>
                                      <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                                          {customFields.map((field, idx) => (
                                              <div key={idx} className={field.value.length > 50 ? "col-span-2" : ""}>
                                                  <span className="block text-[10px] uppercase font-bold text-blue-600 mb-1">{field.key}</span>
                                                  <span className="font-semibold text-slate-800 whitespace-pre-wrap">{field.value}</span>
                                              </div>
                                          ))}
                                      </div>
                                  </div>
                              );
                          }
                          return null;
                      })()}

                      <div>
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">Payment Configuration</h4>
                          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-4 text-sm">
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Collection Mode</span>
                                  <span className="font-black text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded text-xs tracking-wide">{viewDetailsSchool.payment_mode}</span>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">UPI ID</span>
                                  <span className="font-mono text-slate-800">{viewDetailsSchool.upi_id || 'N/A'}</span>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Bank Account</span>
                                  <span className="font-mono text-slate-800">{viewDetailsSchool.bank_account_no || 'N/A'}</span>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">IFSC Code</span>
                                  <span className="font-mono text-slate-800">{viewDetailsSchool.bank_ifsc || 'N/A'}</span>
                              </div>
                              {viewDetailsSchool.razorpay_key && (
                                  <div className="col-span-2">
                                      <span className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Razorpay Key (Masked)</span>
                                      <span className="font-mono text-slate-800">
                                          {viewDetailsSchool.razorpay_key.substring(0, 8)}...{viewDetailsSchool.razorpay_key.substring(viewDetailsSchool.razorpay_key.length - 4)}
                                      </span>
                                  </div>
                              )}
                          </div>
                      </div>

                      <div>
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2 mb-4">Academic Offerings</h4>
                          <div className="space-y-4">
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-2">Authorized Streams</span>
                                  <div className="flex flex-wrap gap-2">
                                      {(() => {
                                          try {
                                              const streams = typeof viewDetailsSchool.streams_offered === 'string' ? JSON.parse(viewDetailsSchool.streams_offered) : (viewDetailsSchool.streams_offered || []);
                                              if (streams.length === 0) return <span className="text-sm text-slate-500">None</span>;
                                              return streams.map(s => <span key={s} className="bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded text-xs font-bold">{s}</span>);
                                          } catch(e){ return <span className="text-sm text-slate-500">Error parsing streams</span>; }
                                      })()}
                                  </div>
                              </div>
                              <div>
                                  <span className="block text-[10px] uppercase font-bold text-slate-400 mb-2">Authorized Courses</span>
                                  <div className="flex flex-wrap gap-2">
                                      {(() => {
                                          try {
                                              const courses = typeof viewDetailsSchool.courses_offered === 'string' ? JSON.parse(viewDetailsSchool.courses_offered) : (viewDetailsSchool.courses_offered || []);
                                              if (courses.length === 0) return <span className="text-sm text-slate-500">None</span>;
                                              return courses.map(c => <span key={c} className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded text-xs font-bold">{c}</span>);
                                          } catch(e){ return <span className="text-sm text-slate-500">Error parsing courses</span>; }
                                      })()}
                                  </div>
                              </div>
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* HEADER */}
      <div className="px-8 py-6 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white shrink-0 shadow-sm z-10">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Institutional CRM & Settings</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">Manage CFAC network schools, relationship tracking, and payment gateways.</p>
        </div>

        {!showForm && (
            <button 
                onClick={openNewForm}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-bold text-sm transition-colors shadow-md"
            >
                <MdAddBox className="text-lg"/> Onboard Institution
            </button>
        )}
      </div>

      {message && (
          <div className="mx-8 mt-6 px-6 py-3 rounded-full shadow-md font-bold text-sm animate-in slide-in-from-top-2 fade-in bg-slate-800 text-white flex justify-center border border-slate-700 z-20 relative">
              {message}
          </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-[1400px] mx-auto space-y-6">
              
              {!showForm && (
                  <>
                      <div className="flex gap-6 mb-2 border-b border-slate-200 px-2">
                          <button 
                              onClick={() => setActiveTab('Active')}
                              className={`pb-3 font-bold text-sm transition-colors border-b-2 ${activeTab === 'Active' ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                          >
                              Active Institutions
                          </button>
                          <button 
                              onClick={() => setActiveTab('Inactive')}
                              className={`pb-3 font-bold text-sm transition-colors border-b-2 ${activeTab === 'Inactive' ? 'border-red-600 text-red-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                          >
                              Suspended / Inactive
                          </button>
                      </div>

                      <div className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm animate-in fade-in slide-in-from-top-2">
                          <div className="flex-1 relative">
                              <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xl"/>
                              <input 
                                  type="text" 
                                  placeholder="Search by institution name, code, phone, principal, or address..."
                                  value={searchTerm}
                                  onChange={(e) => setSearchTerm(e.target.value)}
                                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium text-slate-700"
                              />
                          </div>
                          <div className="relative">
                              <MdFilterList className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg"/>
                              <select 
                                  value={filterRM}
                                  onChange={(e) => setFilterRM(e.target.value)}
                                  className="w-full md:w-64 pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-bold text-slate-700 cursor-pointer"
                              >
                                  <option value="">All Relationship Managers</option>
                                  {admins.map(admin => (
                                      <option key={admin.id} value={String(admin.id)}>{admin.full_name}</option>
                                  ))}
                              </select>
                          </div>
                      </div>
                  </>
              )}

              {showForm ? (
                  <div className="bg-white rounded-2xl shadow-sm border border-slate-200 relative animate-in fade-in slide-in-from-bottom-2">
                      <div className="px-6 py-5 border-b border-slate-200 flex justify-between items-center bg-white rounded-t-2xl">
                          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                              <MdSchool className="text-blue-600"/> 
                              {isEditing ? 'Edit Institution Profile' : 'Register New Institution'}
                          </h3>
                          <button type="button" onClick={() => setShowForm(false)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
                              <MdClose className="text-xl"/>
                          </button>
                      </div>

                      {!isChiefAdmin && (
                          <div className="bg-amber-50 border-b border-amber-100 px-6 py-3 text-amber-800 text-xs font-semibold flex items-center gap-2">
                              <MdSecurity className="text-base"/> Some administrative fields (Name, Code, Principal, Gateway) are locked. Only the Chief Admin can edit these fields.
                          </div>
                      )}

                      <form onSubmit={handleInitialSubmit} className="p-6 md:p-8 space-y-12">
                          <div className="space-y-6">
                              <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 flex items-center gap-2">
                                  <MdInfoOutline className="text-blue-600 text-lg"/> Basic Information
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                  <div className="lg:col-span-2">
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">School Name</label>
                                      <input required disabled={!isChiefAdmin} type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all disabled:bg-slate-50 disabled:opacity-70" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">School Code</label>
                                      <input required disabled={!isChiefAdmin} type="text" name="code" value={formData.code} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-bold text-blue-700 uppercase transition-all disabled:bg-slate-50 disabled:opacity-70" placeholder="e.g. CFAC-DEL-01" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Principal/Head Name</label>
                                      <input disabled={!isChiefAdmin} type="text" name="principal_name" value={formData.principal_name} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all disabled:bg-slate-50 disabled:opacity-70" />
                                  </div>
                                  
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">City</label>
                                      <input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">State</label>
                                      <input type="text" name="state" value={formData.state} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Contact Email <span className="text-red-500">*</span></label>
                                      <input required type="email" name="contact_email" value={formData.contact_email} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" placeholder="Required for Payment OTP" />
                                  </div>
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Contact Phone</label>
                                      <input type="text" name="contact_phone" value={formData.contact_phone} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" />
                                  </div>
                                  
                                  <div className="lg:col-span-4">
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Full Postal Address</label>
                                      <textarea name="postal_address" value={formData.postal_address} onChange={handleInputChange} rows="2" className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all resize-y" placeholder="Enter complete postal address with PIN code..."></textarea>
                                  </div>
                              </div>
                          </div>

                          <div className="space-y-4">
                              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                  <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                                      <MdOutlinePayment className="text-blue-600 text-lg hidden" /> Custom Information Fields
                                  </h4>
                              </div>
                              <div className="space-y-3">
                                  {(formData.features_config.custom_fields || []).map((field, idx) => (
                                      <div key={idx} className="flex gap-3 items-start animate-in fade-in">
                                          <div className="w-1/3">
                                              <input 
                                                  type="text" 
                                                  placeholder="Field Name (e.g. Founder Name)" 
                                                  value={field.key} 
                                                  onChange={(e) => handleCustomFieldChange(idx, 'key', e.target.value)} 
                                                  className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800" 
                                              />
                                          </div>
                                          <div className="flex-1 flex gap-2">
                                              <input 
                                                  type="text" 
                                                  placeholder="Value (e.g. John Doe)" 
                                                  value={field.value} 
                                                  onChange={(e) => handleCustomFieldChange(idx, 'value', e.target.value)} 
                                                  className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800" 
                                              />
                                              <button 
                                                  type="button" 
                                                  onClick={() => handleRemoveCustomField(idx)} 
                                                  className="p-2.5 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                                                  title="Remove Field"
                                              >
                                                  <MdDeleteOutline className="text-lg" />
                                              </button>
                                          </div>
                                      </div>
                                  ))}
                                  <button 
                                      type="button" 
                                      onClick={handleAddCustomField} 
                                      className="text-sm font-bold text-blue-600 hover:text-blue-800 bg-blue-50 px-4 py-2 rounded-lg transition-colors border border-blue-100 border-dashed"
                                  >
                                      + Add Custom Field
                                  </button>
                              </div>
                          </div>

                          <div className="space-y-6">
                              <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 flex items-center gap-2">
                                  <MdGroup className="text-blue-600 text-lg"/> Relationship Management (CRM)
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5"><MdPerson/> Primary Relationship Manager (RM)</label>
                                      <select 
                                          value={formData.features_config.primary_rm || ''} 
                                          onChange={handlePrimaryRmChange}
                                          className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 cursor-pointer transition-all"
                                      >
                                          <option value="">-- Unassigned --</option>
                                          {admins.map(admin => (
                                              <option key={admin.id} value={admin.id}>{admin.full_name}</option>
                                          ))}
                                      </select>
                                  </div>
                                  <div>
                                      <label className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5"><MdGroup/> Optional Followers</label>
                                      <div className="bg-white border border-slate-300 rounded-lg max-h-32 overflow-y-auto p-2 custom-scrollbar">
                                          {admins.map(admin => (
                                              <label key={`foll-${admin.id}`} className="flex items-center gap-3 p-2 hover:bg-slate-50 rounded-md cursor-pointer transition-colors">
                                                  <input 
                                                      type="checkbox" 
                                                      checked={(formData.features_config.followers || []).includes(String(admin.id))}
                                                      onChange={() => handleFollowerToggle(String(admin.id))}
                                                      className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                                                  />
                                                  <span className="text-sm text-slate-700">{admin.full_name}</span>
                                              </label>
                                          ))}
                                          {admins.length === 0 && <p className="text-xs text-slate-400 p-2 text-center">No users found.</p>}
                                      </div>
                                  </div>
                              </div>
                          </div>

                          <div className="space-y-6">
                              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                                <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide flex items-center gap-2">
                                    <MdOutlinePayment className="text-blue-600 text-lg"/> Secure Fee Collection Gateway
                                </h4>
                                <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200 flex items-center gap-1">
                                    <MdWarningAmber /> Secure Zone
                                </span>
                              </div>
                              
                              <div className="mb-6">
                                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Primary Collection Mode</label>
                                  <select disabled={!isChiefAdmin} name="payment_mode" value={formData.payment_mode} onChange={handleInputChange} className="w-full md:w-1/3 p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm text-slate-800 font-semibold focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none cursor-pointer disabled:opacity-70 transition-all">
                                      <option value="UPI">UPI / QR Code</option>
                                      <option value="Bank Transfer">Direct Bank Transfer</option>
                                      <option value="Razorpay">Razorpay Gateway</option>
                                  </select>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 bg-slate-50/50 p-6 rounded-xl border border-slate-200">
                                  {formData.payment_mode === 'UPI' && (
                                      <div className="col-span-full md:col-span-1">
                                          <label className="text-xs font-semibold text-slate-600 mb-1.5 block">School UPI ID</label>
                                          <input disabled={!isChiefAdmin} type="text" name="upi_id" value={formData.upi_id} onChange={handleInputChange} placeholder="e.g. schoolname@sbi" className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all disabled:bg-slate-50 disabled:opacity-70" />
                                      </div>
                                  )}

                                  {formData.payment_mode === 'Bank Transfer' && (
                                      <>
                                          <div>
                                              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Account Number</label>
                                              <input disabled={!isChiefAdmin} type="text" name="bank_account_no" value={formData.bank_account_no} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-mono tracking-wider text-slate-800 transition-all disabled:bg-slate-50 disabled:opacity-70" />
                                          </div>
                                          <div>
                                              <label className="text-xs font-semibold text-slate-600 mb-1.5 block">IFSC Code</label>
                                              <input disabled={!isChiefAdmin} type="text" name="bank_ifsc" value={formData.bank_ifsc} onChange={handleInputChange} className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-mono uppercase text-slate-800 transition-all disabled:bg-slate-50 disabled:opacity-70" />
                                          </div>
                                      </>
                                  )}

                                  {formData.payment_mode === 'Razorpay' && (
                                      <div className="col-span-full lg:col-span-2">
                                          <label className="text-xs font-semibold text-slate-600 mb-1.5 block">Razorpay Key ID</label>
                                          <input disabled={!isChiefAdmin} type="text" name="razorpay_key" value={formData.razorpay_key} onChange={handleInputChange} placeholder="rzp_live_xxxxxxxxxxxxxx" className="w-full p-2.5 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm font-mono text-slate-800 transition-all disabled:bg-slate-50 disabled:opacity-70" />
                                      </div>
                                  )}
                              </div>
                              <p className="text-xs text-slate-500 mt-2">Note: Changing sensitive payment details requires email OTP verification for security.</p>
                          </div>

                          <div className="space-y-8">
                              <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 flex items-center gap-2">
                                  <MdSchool className="text-blue-600 text-lg"/> Academic Offerings
                              </h4>
                              
                              <div>
                                  <div className="flex items-center justify-between mb-3">
                                      <label className="text-xs font-semibold text-slate-600">1. Select Authorized Streams</label>
                                      <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-2 py-1 rounded">
                                          {formData.streams_offered?.length || 0} Selected
                                      </span>
                                  </div>
                                  
                                  {availableStreams.length === 0 ? (
                                      <p className="text-sm text-slate-400 p-4 border border-dashed rounded-lg">Loading available streams...</p>
                                  ) : (
                                      <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200 max-h-72 overflow-y-auto custom-scrollbar">
                                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                              {availableStreams.map(stream => {
                                                  const isSelected = formData.streams_offered?.includes(stream);
                                                  return (
                                                      <label 
                                                          key={stream} 
                                                          className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer border transition-all ${isSelected ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-slate-200 hover:border-blue-300'}`}
                                                      >
                                                          <input 
                                                              type="checkbox" 
                                                              checked={isSelected}
                                                              onChange={() => handleStreamToggle(stream)}
                                                              className="mt-0.5 w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                                                          />
                                                          <span className={`text-sm leading-tight ${isSelected ? 'font-bold text-blue-800' : 'font-medium text-slate-700'}`}>
                                                              {stream}
                                                          </span>
                                                      </label>
                                                  );
                                              })}
                                          </div>
                                      </div>
                                  )}
                              </div>

                              <div>
                                  <label className="text-xs font-semibold text-slate-600 mb-3 block">2. Select Authorized Courses</label>
                                  
                                  {!(formData.streams_offered?.length > 0) ? (
                                      <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 text-sm text-center flex flex-col items-center gap-2">
                                          <MdInfoOutline className="text-2xl text-slate-400" />
                                          Please select at least one Stream above to configure courses.
                                      </div>
                                  ) : (
                                      <div className="space-y-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                                          {formData.streams_offered.map(selectedStream => {
                                              const streamCourses = rawStreamsData.filter(s => s.category === selectedStream);
                                              
                                              if (streamCourses.length === 0) return null;

                                              return (
                                                  <div key={`courses-${selectedStream}`} className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm">
                                                      <h5 className="font-bold text-sm text-slate-800 border-b border-slate-100 pb-2 mb-3 text-blue-900">
                                                          {selectedStream}
                                                      </h5>
                                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                                                          {streamCourses.map(s => {
                                                              const fullCourseName = s.category ? `${s.category} - ${s.name}` : s.name;
                                                              const isSelected = formData.courses_offered.includes(fullCourseName);
                                                              
                                                              return (
                                                                  <label 
                                                                      key={fullCourseName} 
                                                                      className="flex items-center gap-2.5 p-2 rounded hover:bg-slate-50 cursor-pointer border border-transparent hover:border-slate-200 transition-colors"
                                                                  >
                                                                      <input 
                                                                          type="checkbox" 
                                                                          checked={isSelected} 
                                                                          onChange={() => handleCourseToggle(fullCourseName)} 
                                                                          className="w-3.5 h-3.5 text-slate-800 rounded border-slate-300 focus:ring-slate-800 cursor-pointer"
                                                                      />
                                                                      <span className={`text-xs ${isSelected ? 'font-bold text-slate-900' : 'font-medium text-slate-600'}`}>
                                                                          {s.name}
                                                                      </span>
                                                                  </label>
                                                              );
                                                          })}
                                                      </div>
                                                  </div>
                                              );
                                          })}
                                      </div>
                                  )}
                              </div>
                          </div>

                          <div className="space-y-6">
                              <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wide border-b border-slate-200 pb-2 flex items-center gap-2">
                                  <MdPalette className="text-blue-600 text-lg"/> Branding & Signatures (For ID Cards)
                              </h4>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                  
                                  <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-3">
                                      <label className="text-xs font-semibold text-slate-600 block">School Logo</label>
                                      {formData.logo_url && (
                                          <div className="bg-white p-2 rounded border border-slate-200 w-max mb-1 shadow-sm">
                                              <img src={getImageUrl(formData.logo_url)} className="h-12 object-contain" alt="Logo" />
                                          </div>
                                      )}
                                      <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'logo_url')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
                                      <input type="text" name="logo_url" value={formData.logo_url} onChange={handleInputChange} placeholder="Or paste logo URL manually..." className="w-full p-2 bg-white border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none text-xs font-mono text-slate-600" />
                                  </div>

                                  <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-3">
                                      <label className="text-xs font-semibold text-slate-600 block">Principal's Signature</label>
                                      {formData.signature_url && (
                                          <div className="bg-white p-2 rounded border border-slate-200 w-max mb-1 shadow-sm">
                                              <img src={getImageUrl(formData.signature_url)} className="h-10 object-contain mix-blend-multiply" alt="Signature" />
                                          </div>
                                      )}
                                      <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'signature_url')} className="text-xs w-full file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
                                      <input type="text" name="signature_url" value={formData.signature_url} onChange={handleInputChange} placeholder="Or paste signature URL manually..." className="w-full p-2 bg-white border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none text-xs font-mono text-slate-600" />
                                  </div>

                              </div>
                          </div>

                          <div className="pt-6 border-t border-slate-200 flex gap-4">
                              <button type="button" onClick={() => setShowForm(false)} className="px-6 py-3 bg-white border border-slate-300 text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors">
                                  Cancel
                              </button>
                              <button type="submit" disabled={loading} className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-lg shadow-md transition-colors text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                                  {loading ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Save Profile'}
                              </button>
                          </div>
                      </form>
                  </div>
              ) : (
                  <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4">
                      {loading && schools.length === 0 ? (
                          <div className="col-span-full text-center py-12 text-slate-400 font-bold animate-pulse">Loading CFAC Network...</div>
                      ) : filteredSchools.map(school => {
                          let config = {};
                          try { config = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch(e){}
                          
                          const rmId = config.primary_rm;
                          const rmName = admins.find(a => String(a.id) === String(rmId))?.full_name || 'Unassigned';
                          const contactPhone = school.contact_phone || '';
                          const cleanPhone = contactPhone.replace(/\D/g, '');
                          const waLink = cleanPhone ? `https://wa.me/91${cleanPhone}` : null;
                          const currentStatus = school.status || 'Active';

                          return (
                          <div key={school.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row overflow-hidden relative group">
                              <div className={`p-4 md:w-5/12 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col relative ${currentStatus === 'Inactive' ? 'bg-red-50/40' : 'bg-slate-50/40'}`}>
                                  {school.logo_url && (
                                      <img src={getImageUrl(school.logo_url)} className="absolute top-4 right-4 w-10 h-10 object-contain opacity-20 mix-blend-multiply group-hover:opacity-60 transition-opacity" alt="Logo" />
                                  )}
                                  <div className="flex justify-start items-center gap-2 mb-3">
                                      <span className="bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-widest">{school.code}</span>
                                      <span className={`text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-widest flex items-center gap-1 ${school.payment_mode === 'UPI' ? 'bg-purple-50 text-purple-700 border-purple-200' : school.payment_mode === 'Razorpay' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                          <MdAccountBalance className="text-xs"/> {school.payment_mode}
                                      </span>
                                  </div>
                                  <h3 className="text-lg font-black text-slate-900 leading-tight mb-1 pr-8 truncate" title={school.name}>{school.name}</h3>
                                  <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1 mt-auto">
                                      <MdLocationOn className="text-slate-400 text-sm"/> 
                                      {school.city}{school.city && school.state ? ', ' : ''}{school.state}
                                  </p>
                              </div>
                              
                              <div className="p-4 md:w-4/12 border-b md:border-b-0 md:border-r border-slate-100 flex flex-col justify-center gap-3">
                                  <div>
                                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Principal / Head</p>
                                      <p className="text-sm font-black text-slate-800 truncate" title={school.principal_name}>{school.principal_name || 'Not Provided'}</p>
                                  </div>
                                  
                                  <div className="flex items-center gap-2">
                                      <p className="text-xs font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded border border-slate-200 truncate">
                                          {contactPhone || 'No Number'}
                                      </p>
                                      {waLink && currentStatus === 'Active' && (
                                          <a href={waLink} target="_blank" rel="noopener noreferrer" title="Chat on WhatsApp" className="w-7 h-7 bg-[#25D366]/10 text-[#25D366] border border-[#25D366]/30 rounded-lg flex items-center justify-center hover:bg-[#25D366]/20 transition-colors shrink-0">
                                              <FaWhatsapp className="text-sm"/>
                                          </a>
                                      )}
                                  </div>
                                  
                                  <div className="flex items-center gap-2">
                                      <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1"><MdPerson className="text-sm"/> RM:</span>
                                      <span className="text-[10px] font-black text-blue-700 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded tracking-wide truncate" title={rmName}>{rmName}</span>
                                  </div>
                              </div>

                              <div className="p-4 md:w-3/12 bg-white flex flex-row md:flex-col justify-center items-center gap-2">
                                  <div className="flex gap-2 w-full">
                                      <button 
                                          onClick={() => setViewDetailsSchool(school)}
                                          className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-bold py-1.5 rounded text-[10px] uppercase tracking-wider shadow-sm flex items-center justify-center gap-1 transition-colors"
                                      >
                                          <MdVisibility className="text-sm"/> Details
                                      </button>
                                      <button 
                                          onClick={() => openMasterTimeline(school)}
                                          className="flex-1 bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 font-bold py-1.5 rounded text-[10px] uppercase tracking-wider shadow-sm flex items-center justify-center gap-1 transition-colors"
                                      >
                                          <MdHistory className="text-sm"/> CRM
                                      </button>
                                  </div>
                                  
                                  <div className="flex gap-2 w-full">
                                      <button 
                                          onClick={() => openEditForm(school)} 
                                          className="flex-1 bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold py-1.5 rounded flex items-center justify-center shadow-sm transition-colors"
                                          title="Edit Institution"
                                      >
                                          <MdEdit className="text-sm"/>
                                      </button>
                                      <button 
                                          onClick={() => handleCopyLink(school.code)} 
                                          className={`flex-1 bg-white border border-slate-200 hover:bg-slate-50 font-bold py-1.5 rounded flex items-center justify-center shadow-sm transition-colors ${copiedId === school.code ? 'text-emerald-600' : 'text-slate-600'}`}
                                          title="Copy Registration Link"
                                      >
                                          {copiedId === school.code ? <MdCheckCircle className="text-sm"/> : <MdContentCopy className="text-sm"/>}
                                      </button>
                                      
                                      <button 
                                          onClick={() => handleCopyAddress(school.id, school.features_config)} 
                                          className={`flex-1 bg-white border border-slate-200 hover:bg-slate-50 font-bold py-1.5 rounded flex items-center justify-center shadow-sm transition-colors ${copiedAddressId === school.id ? 'text-amber-600' : 'text-slate-600'}`}
                                          title="Copy Postal Address"
                                      >
                                          {copiedAddressId === school.id ? <MdCheckCircle className="text-sm"/> : <MdLocationOn className="text-sm"/>}
                                      </button>
                                      
                                      <button 
                                          disabled={!isChiefAdmin}
                                          onClick={() => toggleSchoolStatus(school.id, currentStatus)} 
                                          className={`flex-1 font-bold py-1.5 rounded flex items-center justify-center shadow-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${currentStatus === 'Active' ? 'bg-white border border-slate-200 text-slate-500 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200' : 'bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-100'}`}
                                          title={currentStatus === 'Active' ? "Suspend Institution (Chief Admin Only)" : "Reactivate Institution"}
                                      >
                                          {currentStatus === 'Active' ? <MdBlock className="text-sm"/> : <MdRestore className="text-sm"/>}
                                      </button>

                                      <button 
                                          disabled={!isChiefAdmin}
                                          onClick={() => deleteSchool(school.id)} 
                                          className="flex-1 bg-white border border-slate-200 text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200 font-bold py-1.5 rounded flex items-center justify-center shadow-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                          title="Delete Institution (Chief Admin Only)"
                                      >
                                          <MdDeleteOutline className="text-sm"/>
                                      </button>
                                  </div>
                              </div>
                          </div>
                          )
                      })}
                      
                      {!loading && filteredSchools.length === 0 && (
                          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-slate-200 border-dashed">
                              <MdSchool className="text-4xl text-slate-300 mx-auto mb-2"/>
                              <p className="text-sm font-semibold text-slate-500">No institutions match your search criteria in the {activeTab} tab.</p>
                          </div>
                      )}
                  </div>
              )}
          </div>
      </div>

      {isTimelineOpen && activeTimelineSchool && (
          <div className="fixed inset-0 z-[200] flex justify-end">
              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsTimelineOpen(false)}></div>
              
              <div className="w-full max-w-lg bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300" style={{ fontFamily: "'Inter', sans-serif" }}>
                  
                  <div className="p-6 border-b border-slate-200 bg-slate-50 flex flex-col shrink-0 relative z-30 shadow-sm">
                      <div className="flex justify-between items-start">
                          <div>
                              <h3 className="text-lg font-black text-slate-900 mb-1 leading-snug flex items-center gap-2">
                                  <MdHistory className="text-blue-600"/> CRM Master Timeline
                              </h3>
                              <p className="text-sm font-bold text-slate-700 truncate max-w-[250px]">{activeTimelineSchool.name}</p>
                          </div>
                          <button onClick={() => setIsTimelineOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 transition-colors shrink-0">
                              <MdClose className="text-xl"/>
                          </button>
                      </div>

                      {(() => {
                          let customFields = [];
                          try {
                              const cfg = typeof activeTimelineSchool.features_config === 'string' 
                                  ? JSON.parse(activeTimelineSchool.features_config) 
                                  : (activeTimelineSchool.features_config || {});
                              customFields = cfg.custom_fields || [];
                          } catch(e) {}

                          if (customFields.length > 0) {
                              return (
                                  <div className="mt-4 pt-3 border-t border-slate-200/60 flex flex-wrap gap-2">
                                      {customFields.map((field, idx) => (
                                          <div key={idx} className="bg-blue-50/70 border border-blue-100 rounded px-2.5 py-1 flex items-center gap-1.5">
                                              <span className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{field.key}:</span>
                                              <span className="text-[11px] font-semibold text-slate-800">{field.value}</span>
                                          </div>
                                      ))}
                                  </div>
                              );
                          }
                          return null;
                      })()}
                  </div>

                  <div className="flex bg-slate-100 p-1.5 rounded-xl border border-slate-200 shadow-sm mx-5 mt-4 shrink-0">
                      <button
                          onClick={() => setCrmTab('Timeline')}
                          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${crmTab === 'Timeline' ? 'bg-white shadow-sm text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                          <MdHistory className="text-sm" /> Timeline Feed
                      </button>
                      <button
                          onClick={() => setCrmTab('Tasks')}
                          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 ${crmTab === 'Tasks' ? 'bg-white shadow-sm text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
                      >
                          <MdOutlineAssignment className="text-sm" /> Operational Tasks
                      </button>
                  </div>

                  {crmTab === 'Timeline' ? (
                      <>
                          <div className="bg-white p-5 border-b border-slate-200 shrink-0 shadow-sm relative z-20 mt-4">
                              <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                                  <MdMessage/> Add CRM Remark
                              </h4>
                              <form onSubmit={submitTimelineRemark} className="space-y-3">
                                  <div className="flex gap-2">
                                      <select 
                                          value={remarkForm.category}
                                          onChange={e => setRemarkForm({...remarkForm, category: e.target.value})}
                                          className="w-1/2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 outline-none focus:border-blue-400"
                                      >
                                          <option value="Conversation">Conversation</option>
                                          <option value="Pending Work">Pending Work</option>
                                          <option value="Others">Others (Specify)</option>
                                      </select>

                                      {remarkForm.category === 'Conversation' && (
                                          <input 
                                              type="text" 
                                              placeholder="Conversed With..." 
                                              value={remarkForm.conversedWith}
                                              onChange={e => setRemarkForm({...remarkForm, conversedWith: e.target.value})}
                                              className="w-1/2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-400"
                                          />
                                      )}
                                      
                                      {remarkForm.category === 'Others' && (
                                          <input 
                                              type="text" 
                                              placeholder="Specify Category..." 
                                              value={remarkForm.otherCategory}
                                              onChange={e => setRemarkForm({...remarkForm, otherCategory: e.target.value})}
                                              className="w-1/2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-400"
                                          />
                                      )}
                                  </div>
                                  
                                  <div className="relative">
                                      <textarea 
                                          required
                                          rows="2"
                                          placeholder="Write your remark here..."
                                          value={remarkForm.text}
                                          onChange={e => setRemarkForm({...remarkForm, text: e.target.value})}
                                          className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none focus:border-blue-400 resize-none custom-scrollbar pb-10"
                                      ></textarea>
                                      <div className="absolute bottom-2 right-2 flex items-center gap-2">
                                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">By {currentAdminName}</span>
                                          <button 
                                              type="submit" 
                                              disabled={isSubmittingRemark || !remarkForm.text.trim()}
                                              className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center"
                                          >
                                              {isSubmittingRemark ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <MdSend className="text-sm"/>}
                                          </button>
                                      </div>
                                  </div>
                              </form>
                          </div>

                          <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/30">
                              <div className="flex gap-2 p-4 border-b border-slate-200 overflow-x-auto custom-scrollbar shrink-0 bg-white">
                                  {['All', 'CRM Remark', 'Work Register', 'Exam Ops'].map(filterOption => (
                                      <button 
                                          key={filterOption}
                                          onClick={() => setTimelineFilter(filterOption)}
                                          className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-colors border ${timelineFilter === filterOption ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'}`}
                                      >
                                          {filterOption}
                                      </button>
                                  ))}
                              </div>

                              <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                                  {timelineLoading ? (
                                      <div className="text-center py-10">
                                          <div className="w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
                                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Aggregating Records...</p>
                                      </div>
                                  ) : (() => {
                                      const filteredNotes = schoolTimeline.filter(note => timelineFilter === 'All' || note.source === timelineFilter);
                                      const pinnedNotes = filteredNotes.filter(n => n.is_pinned);
                                      const unpinnedNotes = filteredNotes.filter(n => !n.is_pinned);

                                      if (filteredNotes.length === 0) {
                                          return (
                                              <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 border-dashed">
                                                  <MdHistory className="text-4xl text-slate-200 mx-auto mb-2"/>
                                                  <p className="text-sm font-semibold text-slate-400">No {timelineFilter !== 'All' ? timelineFilter : 'timeline'} events recorded.</p>
                                              </div>
                                          );
                                      }

                                      return (
                                          <>
                                              {pinnedNotes.map((note, idx) => (
                                                  <div key={`pin-${idx}`} className="bg-amber-50 p-4 rounded-xl border border-amber-300 shadow-sm relative overflow-hidden">
                                                      <div className="absolute top-0 right-0 w-8 h-8 bg-amber-400 rotate-45 translate-x-4 -translate-y-4"></div>
                                                      <div className="flex justify-between items-start mb-3 gap-2">
                                                          <div className="flex items-center gap-2">
                                                              <MdPushPin className="text-amber-600 text-base" />
                                                              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{note.addedBy}</span>
                                                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest bg-amber-100 text-amber-700 border-amber-200">
                                                                  Pinned Remark
                                                              </span>
                                                          </div>
                                                          <div className="flex items-center gap-2 relative z-10">
                                                              <span className="text-[10px] font-bold text-slate-400 shrink-0">
                                                                  {new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                                              </span>
                                                              <button 
                                                                  onClick={() => togglePinRemark(note.id, note.is_pinned)}
                                                                  className="text-slate-400 hover:text-slate-700 transition-colors p-1"
                                                                  title="Unpin Remark"
                                                              >
                                                                  <MdClose className="text-sm"/>
                                                              </button>
                                                          </div>
                                                      </div>
                                                      <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap leading-relaxed">{note.text}</p>
                                                  </div>
                                              ))}

                                              {unpinnedNotes.map((note, idx) => (
                                                  <div key={`unpin-${idx}`} className={`bg-white p-4 rounded-xl border shadow-sm ${note.source === 'CRM Remark' ? 'border-blue-200 border-l-4 border-l-blue-500' : 'border-slate-200'}`}>
                                                      <div className="flex justify-between items-start mb-3 gap-2">
                                                          <div className="flex items-center gap-2">
                                                              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">{note.addedBy}</span>
                                                              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded border uppercase tracking-widest ${note.source === 'Work Register' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : note.source === 'Exam Ops' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : note.source === 'CRM Remark' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                                                                  {note.source || 'System'}
                                                              </span>
                                                          </div>
                                                          <div className="flex items-center gap-2">
                                                              <span className="text-[10px] font-bold text-slate-400 shrink-0">
                                                                  {new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                                              </span>
                                                              {note.source === 'CRM Remark' && note.id && (
                                                                  <button 
                                                                      onClick={() => togglePinRemark(note.id, note.is_pinned)}
                                                                      className="text-slate-300 hover:text-amber-500 transition-colors p-1"
                                                                      title="Pin to Top"
                                                                  >
                                                                      <MdPushPin className="text-sm"/>
                                                                  </button>
                                                              )}
                                                          </div>
                                                      </div>
                                                      <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap leading-relaxed border-l-2 border-slate-100 pl-3 py-0.5">{note.text}</p>
                                                  </div>
                                              ))}
                                          </>
                                      );
                                  })()}
                              </div>
                          </div>
                      </>
                  ) : (
                      <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/30 custom-scrollbar mt-4 border-t border-slate-200">
                          {!schoolSchedule ? (
                              <div className="text-center py-10">
                                  <MdWarningAmber className="text-4xl text-amber-300 mx-auto mb-2" />
                                  <p className="text-sm font-semibold text-slate-500">No exam center schedule found for this institution. Tasks cannot be tracked yet.</p>
                              </div>
                          ) : (
                              globalTasks.filter(task => task.is_global === 1 || task.is_global === true || task.target_school_code === 'ALL' || task.target_school_code === activeTimelineSchool.code).map(task => {
                                  const statusData = schoolSchedule.operations_data?.tasks_status?.[task.task_name];
                                  const isCompleted = !!statusData;

                                  return (
                                      <div key={task.id} 
                                          className={`flex items-start gap-3 p-4 rounded-xl border transition-all duration-200 ${isCompleted ? 'bg-emerald-50/50 border-emerald-200 shadow-sm' : 'bg-white border-slate-200 shadow-sm opacity-60'}`}
                                      >
                                          <div className={`w-6 h-6 mt-0.5 rounded flex items-center justify-center border shrink-0 transition-colors duration-200 ${isCompleted ? 'bg-emerald-500 border-emerald-600 text-white' : 'bg-slate-100 border-slate-300 text-transparent'}`}>
                                              {isCompleted && <MdCheckCircle className="text-sm" />}
                                          </div>
                                          <div className="flex flex-col min-w-0">
                                              <span className={`text-sm font-bold leading-tight select-none truncate transition-colors ${isCompleted ? 'text-slate-400 line-through' : 'text-slate-800'}`} title={task.task_name}>
                                                  {task.task_name}
                                              </span>
                                              {isCompleted && statusData && (
                                                  <span className="text-[10px] font-bold text-emerald-600 mt-1 uppercase truncate flex items-center gap-1">
                                                      <MdCheckCircle className="text-[10px]"/> Completed By {statusData.completedBy} on {new Date(statusData.completedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                                                  </span>
                                              )}
                                          </div>
                                      </div>
                                  )
                              })
                          )}
                      </div>
                  )}
              </div>
          </div>
      )}

    </div>
  );
}