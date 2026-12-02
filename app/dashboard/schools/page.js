"use client";
import React, { useState, useEffect } from 'react';
import {
  MdSearch, MdAddBox, MdClose, MdEdit, MdDeleteOutline,
  MdContentCopy, MdLocationOn, MdHistory, MdSchool,
  MdOutlinePayment, MdSecurity, MdWarningAmber, MdCheckCircle, MdInfoOutline,
  MdPalette, MdAccountBalance, MdPerson, MdGroup, MdMessage, MdSend,
  MdVisibility, MdFilterList, MdPhone, MdEmail, MdPushPin, MdBlock, MdRestore,
  MdOutlineAssignment, MdPublic, MdKeyboardArrowDown, MdOpenInNew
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
    logo_url: '', signature_url: '',
    website_slug: '', website_published: true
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
      try { setCurrentUser(JSON.parse(userStr)); } catch (e) {}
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

  const fetchAdmins = async () => {
    try {
      const res = await fetch('https://cfac.in/api/admins');
      if (res.ok) {
        const data = await res.json();
        setAdmins(data);
      }
    } catch (err) { console.error("Failed to fetch admins", err); }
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
      logo_url: '', signature_url: '',
      website_slug: '', website_published: true
    });
    setOriginalPaymentData(null);
    setIsEditing(false);
    setShowForm(true);
  };

  const openEditForm = (school) => {
    let parsedCourses = [];
    let parsedStreams = [];
    let parsedFeatures = {};

    try { parsedCourses = typeof school.courses_offered === 'string' ? JSON.parse(school.courses_offered) : school.courses_offered; } catch (e) {}
    try { parsedStreams = typeof school.streams_offered === 'string' ? JSON.parse(school.streams_offered) : (school.streams_offered || []); } catch (e) {}
    try { parsedFeatures = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch (e) {}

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
      logo_url: school.logo_url || '', signature_url: school.signature_url || '',
      website_slug: school.website_slug || '', website_published: school.website_published !== 0
    });
    setIsEditing(true);
    setShowForm(true);
  };

  const performDatabaseSave = async () => {
    setMessage("Saving school profile...");
    const url = isEditing ? `https://cfac.in/api/schools/${formData.id}` : 'https://cfac.in/api/schools';
    const method = isEditing ? 'PUT' : 'POST';

    const payloadToSave = { ...formData };
    const currentFeatures = payloadToSave.features_config || {};

    payloadToSave.features_config = {
      ...currentFeatures,
      postal_address: formData.postal_address ? formData.postal_address : (currentFeatures.postal_address || '')
    };

    delete payloadToSave.postal_address;
    delete payloadToSave.website_published;
    if (isEditing) delete payloadToSave.website_slug;

    try {
      const saveRes = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadToSave)
      });

      if (saveRes.ok) {
        if (isEditing && formData.code) {
          const webRes = await fetch(`https://cfac.in/api/schools/${encodeURIComponent(formData.code)}/website`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slug: formData.website_slug || undefined,
              is_published: formData.website_published
            })
          });
          if (!webRes.ok) {
            const webErr = await webRes.json().catch(() => ({}));
            setMessage(`School saved, but Website Subdomain error: ${webErr.error || 'Invalid subdomain'}`);
            setOtpModal({ show: false, otpInput: '', isVerifying: false });
            fetchSchools();
            return;
          }
        }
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
    } else if (originalPaymentData) {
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
    if (!isChiefAdmin) return alert("Security Block: Only the Chief Admin can delete institutions.");
    if (!confirm("Are you sure you want to permanently delete this school?")) return;
    try {
      await fetch(`https://cfac.in/api/schools/${id}`, { method: 'DELETE' });
      fetchSchools();
    } catch (e) { console.error(e); }
  };

  const toggleSchoolStatus = async (id, currentStatus) => {
    if (!isChiefAdmin) return alert("Security Block: Only the Chief Admin can change institution status.");

    const endpoint = currentStatus === 'Active' ? 'disable' : 'enable';
    const actionText = currentStatus === 'Active' ? 'suspend/disable' : 'reactivate';

    if (!confirm(`Are you sure you want to ${actionText} this institution? Student and school logins will be ${currentStatus === 'Active' ? 'blocked' : 'restored'}.`)) return;

    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/schools/${id}/${endpoint}`, { method: 'PUT' });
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
    setCrmTab('Timeline');
    setRemarkForm({ category: 'Conversation', text: '', conversedWith: '', otherCategory: '' });

    try {
      const res = await fetch(`https://cfac.in/api/schools/${school.code}/master-timeline`);
      if (res.ok) setSchoolTimeline(await res.json());
      else setSchoolTimeline([]);

      const [tasksRes, schedulesRes] = await Promise.all([
        fetch('https://cfac.in/api/exam-ops/tracker/tasks'),
        fetch('https://cfac.in/api/exam-ops/tracker/schedules?session=2026')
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

  const toggleTaskFromCrm = async (scheduleId, taskName, isCurrentlyCompleted) => {
    const isCompleted = !isCurrentlyCompleted;
    const completionDate = new Date().toISOString();

    try {
      const response = await fetch(`https://cfac.in/api/exam-ops/tracker/schedules/${scheduleId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskName, isCompleted, adminName: currentAdminName, completionDate, remark: '' })
      });

      if (response.ok) {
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

        const freshRes = await fetch(`https://cfac.in/api/schools/${activeTimelineSchool.code}/master-timeline`);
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
      const res = await fetch(`https://cfac.in/api/schools/timeline/${logId}/pin`, {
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
      const res = await fetch(`https://cfac.in/api/schools/${activeTimelineSchool.code}/timeline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        const freshRes = await fetch(`https://cfac.in/api/schools/${activeTimelineSchool.code}/master-timeline`);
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

  const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `https://cfac.in/api${url}`) : null;

  const activeCount = schools.filter(s => (s.status || 'Active') === 'Active').length;
  const inactiveCount = schools.filter(s => (s.status || 'Active') === 'Inactive').length;

  const filteredSchools = schools.filter(school => {
    let config = {};
    try { config = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch (e) {}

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
    <div className="min-h-full w-full flex flex-col bg-[#f8fafc] text-slate-800 overflow-x-hidden" style={{ fontFamily: "'Inter', sans-serif" }}>

      <style dangerouslySetInnerHTML={{ __html: `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');` }} />

      {/* --- FLOATING TOAST MESSAGE --- */}
      {message && (
        <div className="fixed bottom-5 right-5 z-[300] max-w-md animate-in slide-in-from-bottom-3 fade-in duration-200">
          <div className="bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700/80 flex items-center gap-3">
            <MdInfoOutline className="text-blue-400 text-lg shrink-0" />
            <span className="text-xs font-semibold leading-snug">{message}</span>
            <button
              onClick={() => setMessage('')}
              className="p-1 rounded-md hover:bg-slate-800 text-slate-400 hover:text-white transition-colors shrink-0"
              aria-label="Dismiss notification"
            >
              <MdClose className="text-sm" />
            </button>
          </div>
        </div>
      )}

      {/* --- SECURE OTP OVERLAY MODAL --- */}
      {otpModal.show && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="bg-slate-900 px-6 py-6 text-center border-b-4 border-amber-500">
              <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
                <MdSecurity className="text-3xl text-amber-500" />
              </div>
              <h3 className="text-lg font-extrabold text-white tracking-tight">Security Verification</h3>
              <p className="text-slate-300 text-xs mt-1">Authorize Payment Gateway Changes</p>
            </div>

            <div className="p-6">
              <div className="bg-amber-50 border border-amber-200/80 p-3.5 rounded-xl mb-5 text-center">
                <p className="text-xs font-semibold text-amber-900">
                  A 6-digit OTP has been sent to:
                  <span className="text-blue-700 font-bold block mt-1 text-sm break-all">{formData.contact_email}</span>
                </p>
              </div>

              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 block text-center">
                Enter Verification Code
              </label>
              <input
                type="text"
                maxLength="6"
                value={otpModal.otpInput}
                onChange={(e) => setOtpModal({ ...otpModal, otpInput: e.target.value.replace(/[^0-9]/g, '') })}
                className="w-full py-3.5 px-4 bg-slate-50 border border-slate-300 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 outline-none text-center font-mono text-2xl font-black tracking-[0.65em] text-slate-900"
                placeholder="------"
              />

              <div className="mt-6 flex gap-3">
                <button
                  type="button"
                  onClick={() => setOtpModal({ show: false, otpInput: '', isVerifying: false })}
                  className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleVerifyOtpAndSave}
                  disabled={otpModal.isVerifying || otpModal.otpInput.length !== 6}
                  className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 rounded-xl shadow-sm transition-colors disabled:opacity-50 text-sm flex justify-center items-center gap-2"
                >
                  {otpModal.isVerifying ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Verifying...
                    </>
                  ) : 'Verify & Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- VIEW DETAILS MODAL --- */}
      {viewDetailsSchool && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center text-blue-600 shrink-0 overflow-hidden">
                  {viewDetailsSchool.logo_url ? (
                    <img src={getImageUrl(viewDetailsSchool.logo_url)} className="w-full h-full object-contain p-1" alt="Logo" />
                  ) : (
                    <MdSchool className="text-xl" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-extrabold text-slate-900 truncate">{viewDetailsSchool.name}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">{viewDetailsSchool.code}</span>
                    {viewDetailsSchool.website_slug && (
                      <a
                        href={`https://${viewDetailsSchool.website_slug}.cfac.in`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-blue-600 hover:underline flex items-center gap-0.5"
                      >
                        {viewDetailsSchool.website_slug}.cfac.in <MdOpenInNew className="text-xs" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setViewDetailsSchool(null)}
                className="p-2 rounded-lg hover:bg-slate-200/70 text-slate-500 transition-colors shrink-0"
              >
                <MdClose className="text-xl" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-6">
              <div>
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Institutional Details</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-slate-50/60 p-4 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Principal / Head</span>
                    <span className="font-semibold text-slate-800">{viewDetailsSchool.principal_name || 'Not Provided'}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Location</span>
                    <span className="font-semibold text-slate-800">
                      {viewDetailsSchool.city}{viewDetailsSchool.city && viewDetailsSchool.state ? ', ' : ''}{viewDetailsSchool.state || 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Contact Phone</span>
                    <span className="font-semibold text-slate-800">{viewDetailsSchool.contact_phone || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Contact Email</span>
                    <span className="font-semibold text-slate-800 break-all">{viewDetailsSchool.contact_email || 'N/A'}</span>
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t border-slate-200/70">
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Full Postal Address</span>
                    <span className="font-medium text-slate-700 whitespace-pre-wrap">
                      {(() => {
                        try {
                          const cfg = typeof viewDetailsSchool.features_config === 'string' ? JSON.parse(viewDetailsSchool.features_config) : (viewDetailsSchool.features_config || {});
                          return cfg.postal_address || 'No registered postal address.';
                        } catch (e) { return 'No registered postal address.'; }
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
                } catch (e) {}

                if (customFields.length > 0) {
                  return (
                    <div>
                      <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Custom Information</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-blue-50/50 p-4 rounded-xl border border-blue-100">
                        {customFields.map((field, idx) => (
                          <div key={idx} className={field.value.length > 50 ? "sm:col-span-2" : ""}>
                            <span className="block text-[11px] font-semibold text-blue-600 mb-0.5">{field.key}</span>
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
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Payment Configuration</h4>
                <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-1">Collection Mode</span>
                    <span className="inline-flex items-center gap-1 font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-md text-xs">
                      <MdAccountBalance className="text-xs" /> {viewDetailsSchool.payment_mode}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">UPI ID</span>
                    <span className="font-mono text-xs font-semibold text-slate-800">{viewDetailsSchool.upi_id || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Bank Account</span>
                    <span className="font-mono text-xs font-semibold text-slate-800">{viewDetailsSchool.bank_account_no || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">IFSC Code</span>
                    <span className="font-mono text-xs font-semibold text-slate-800">{viewDetailsSchool.bank_ifsc || 'N/A'}</span>
                  </div>
                  {viewDetailsSchool.razorpay_key && (
                    <div className="sm:col-span-2">
                      <span className="block text-[11px] font-semibold text-slate-400 mb-0.5">Razorpay Key (Masked)</span>
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {viewDetailsSchool.razorpay_key.substring(0, 8)}...{viewDetailsSchool.razorpay_key.substring(viewDetailsSchool.razorpay_key.length - 4)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Academic Offerings</h4>
                <div className="space-y-4">
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500 mb-2">Authorized Streams</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(() => {
                        try {
                          const streams = typeof viewDetailsSchool.streams_offered === 'string' ? JSON.parse(viewDetailsSchool.streams_offered) : (viewDetailsSchool.streams_offered || []);
                          if (streams.length === 0) return <span className="text-xs text-slate-400">None assigned</span>;
                          return streams.map(s => (
                            <span key={s} className="bg-blue-50 text-blue-700 border border-blue-200/80 px-2.5 py-1 rounded-md text-xs font-semibold">{s}</span>
                          ));
                        } catch (e) { return <span className="text-xs text-slate-400">Error parsing streams</span>; }
                      })()}
                    </div>
                  </div>
                  <div>
                    <span className="block text-[11px] font-semibold text-slate-500 mb-2">Authorized Courses</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(() => {
                        try {
                          const courses = typeof viewDetailsSchool.courses_offered === 'string' ? JSON.parse(viewDetailsSchool.courses_offered) : (viewDetailsSchool.courses_offered || []);
                          if (courses.length === 0) return <span className="text-xs text-slate-400">None assigned</span>;
                          return courses.map(c => (
                            <span key={c} className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-2.5 py-1 rounded-md text-xs font-semibold">{c}</span>
                          ));
                        } catch (e) { return <span className="text-xs text-slate-400">Error parsing courses</span>; }
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- PAGE HEADER --- */}
      <div className="bg-white border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 py-5 shrink-0">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Institutional CRM & Settings
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Manage CFAC network schools, relationship tracking, subdomains, and payment gateways.
            </p>
          </div>

          {!showForm ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={async () => {
                  if (!confirm("Automatically create live subdomain websites for all active schools that don't have one yet?")) return;
                  setMessage("Generating missing school websites...");
                  try {
                    const res = await fetch('https://cfac.in/api/admin/backfill-websites', { method: 'POST' });
                    const data = await res.json();
                    if (data.success) {
                      setMessage(`Done! Provisioned ${data.provisioned_count} new school website(s).`);
                      fetchSchools();
                    } else {
                      setMessage(data.error || "Backfill failed.");
                    }
                  } catch (e) {
                    setMessage("Network error while generating websites.");
                  }
                }}
                className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 px-3.5 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors shadow-xs"
              >
                <MdPublic className="text-base text-cyan-600" />
                <span>Generate Missing Websites</span>
              </button>
              <button
                onClick={openNewForm}
                className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl font-semibold text-xs sm:text-sm transition-colors shadow-sm"
              >
                <MdAddBox className="text-base" />
                <span>Onboard Institution</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs sm:text-sm transition-colors self-start sm:self-auto"
            >
              <MdClose className="text-base" /> Back to Directory
            </button>
          )}
        </div>
      </div>

      {/* --- MAIN WORKSPACE --- */}
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-[1440px] mx-auto space-y-5">

          {/* UNIFIED TABS & FILTER TOOLBAR */}
          {!showForm && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 sm:px-5 pt-2">
                <div className="flex items-center gap-1 sm:gap-2">
                  <button
                    onClick={() => setActiveTab('Active')}
                    className={`relative pb-3 pt-2 px-3 text-xs sm:text-sm font-bold transition-colors flex items-center gap-2 border-b-2 ${
                      activeTab === 'Active'
                        ? 'border-blue-600 text-blue-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>Active Institutions</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      activeTab === 'Active' ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {activeCount}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveTab('Inactive')}
                    className={`relative pb-3 pt-2 px-3 text-xs sm:text-sm font-bold transition-colors flex items-center gap-2 border-b-2 ${
                      activeTab === 'Inactive'
                        ? 'border-red-600 text-red-700'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span>Suspended / Inactive</span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      activeTab === 'Inactive' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {inactiveCount}
                    </span>
                  </button>
                </div>

                <span className="hidden md:inline-block text-xs font-medium text-slate-400 pb-1">
                  Showing <strong className="text-slate-700">{filteredSchools.length}</strong> of {activeTab === 'Active' ? activeCount : inactiveCount}
                </span>
              </div>

              <div className="p-3.5 sm:p-4 bg-slate-50/50 flex flex-col md:flex-row gap-3">
                <div className="flex-1 relative">
                  <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search by institution name, code, phone, principal, or address..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full h-10 pl-10 pr-9 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-medium text-slate-700 placeholder:text-slate-400 transition-all"
                  />
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label="Clear search"
                    >
                      <MdClose className="text-base" />
                    </button>
                  )}
                </div>

                <div className="relative md:w-64 shrink-0">
                  <MdFilterList className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none" />
                  <select
                    value={filterRM}
                    onChange={(e) => setFilterRM(e.target.value)}
                    className="w-full h-10 pl-10 pr-9 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 font-semibold text-slate-700 cursor-pointer appearance-none transition-all"
                  >
                    <option value="">All Relationship Managers</option>
                    {admins.map(admin => (
                      <option key={admin.id} value={String(admin.id)}>{admin.full_name}</option>
                    ))}
                  </select>
                  <MdKeyboardArrowDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none" />
                </div>
              </div>
            </div>
          )}

          {/* --- ONBOARD / EDIT INSTITUTION FORM --- */}
          {showForm ? (
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200/90 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
                <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                    <MdSchool className="text-lg" />
                  </span>
                  {isEditing ? 'Edit Institution Profile' : 'Register New Institution'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-500 transition-colors"
                >
                  <MdClose className="text-xl" />
                </button>
              </div>

              {!isChiefAdmin && (
                <div className="bg-amber-50 border-b border-amber-200/70 px-6 py-3 text-amber-800 text-xs font-semibold flex items-center gap-2">
                  <MdSecurity className="text-base shrink-0" />
                  <span>Some administrative fields (Name, Code, Principal, Gateway) are locked. Only the Chief Admin can edit these fields.</span>
                </div>
              )}

              <form onSubmit={handleInitialSubmit} className="p-5 sm:p-8 space-y-8">
                {/* SECTION 1: BASIC INFORMATION */}
                <section className="space-y-5">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2.5 flex items-center gap-2">
                    <MdInfoOutline className="text-blue-600 text-base" /> Basic Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="lg:col-span-2">
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">School Name</label>
                      <input required disabled={!isChiefAdmin} type="text" name="name" value={formData.name} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all disabled:bg-slate-50 disabled:text-slate-500" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">School Code</label>
                      <input required disabled={!isChiefAdmin} type="text" name="code" value={formData.code} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-bold text-blue-700 uppercase transition-all disabled:bg-slate-50 disabled:text-slate-500" placeholder="e.g. CFAC-DEL-01" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Principal / Head Name</label>
                      <input disabled={!isChiefAdmin} type="text" name="principal_name" value={formData.principal_name} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all disabled:bg-slate-50 disabled:text-slate-500" />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">City</label>
                      <input type="text" name="city" value={formData.city} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">State</label>
                      <input type="text" name="state" value={formData.state} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Contact Email <span className="text-red-500">*</span></label>
                      <input required type="email" name="contact_email" value={formData.contact_email} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" placeholder="Required for Payment OTP" />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Contact Phone</label>
                      <input type="text" name="contact_phone" value={formData.contact_phone} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all" />
                    </div>

                    <div className="lg:col-span-4">
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Full Postal Address</label>
                      <textarea name="postal_address" value={formData.postal_address} onChange={handleInputChange} rows="2" className="w-full p-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 transition-all resize-y" placeholder="Enter complete postal address with PIN code..."></textarea>
                    </div>

                    <div className="lg:col-span-3">
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Official Website Subdomain (*.cfac.in)</label>
                      <div className="flex items-center h-10 bg-white border border-slate-300 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500">
                        <span className="px-3 h-full flex items-center text-xs font-semibold text-slate-400 bg-slate-50 border-r border-slate-200">https://</span>
                        <input
                          type="text"
                          value={formData.website_slug}
                          onChange={(e) => setFormData(prev => ({ ...prev, website_slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/--+/g, '-') }))}
                          placeholder="auto-generated-if-empty"
                          className="flex-1 px-3 h-full text-sm font-mono font-semibold text-slate-800 outline-none min-w-0"
                        />
                        <span className="px-3 h-full flex items-center text-xs font-semibold text-slate-500 bg-slate-50 border-l border-slate-200">.cfac.in</span>
                      </div>
                    </div>
                    <div className="flex items-end">
                      <label className="w-full h-10 flex items-center gap-2.5 px-3.5 bg-slate-50 border border-slate-300 rounded-xl cursor-pointer text-xs font-bold text-slate-700 hover:bg-slate-100/70 transition-colors">
                        <input
                          type="checkbox"
                          checked={formData.website_published !== false}
                          onChange={(e) => setFormData(prev => ({ ...prev, website_published: e.target.checked }))}
                          className="w-4 h-4 accent-blue-600 rounded"
                        />
                        <span>Website Published</span>
                      </label>
                    </div>
                  </div>
                </section>

                {/* SECTION 2: CUSTOM FIELDS */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Custom Information Fields</h4>
                  </div>
                  <div className="space-y-2.5">
                    {(formData.features_config.custom_fields || []).map((field, idx) => (
                      <div key={idx} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                        <input
                          type="text"
                          placeholder="Field Name (e.g. Founder Name)"
                          value={field.key}
                          onChange={(e) => handleCustomFieldChange(idx, 'key', e.target.value)}
                          className="sm:w-1/3 h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800"
                        />
                        <div className="flex-1 flex gap-2">
                          <input
                            type="text"
                            placeholder="Value (e.g. John Doe)"
                            value={field.value}
                            onChange={(e) => handleCustomFieldChange(idx, 'value', e.target.value)}
                            className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveCustomField(idx)}
                            className="h-10 w-10 shrink-0 flex items-center justify-center bg-red-50 text-red-600 border border-red-200 rounded-xl hover:bg-red-100 transition-colors"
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
                      className="text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50/70 hover:bg-blue-50 px-4 py-2 rounded-xl transition-colors border border-blue-200 border-dashed"
                    >
                      + Add Custom Field
                    </button>
                  </div>
                </section>

                {/* SECTION 3: CRM */}
                <section className="space-y-5">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2.5 flex items-center gap-2">
                    <MdGroup className="text-blue-600 text-base" /> Relationship Management (CRM)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <MdPerson className="text-slate-400" /> Primary Relationship Manager (RM)
                      </label>
                      <select
                        value={formData.features_config.primary_rm || ''}
                        onChange={handlePrimaryRmChange}
                        className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 cursor-pointer"
                      >
                        <option value="">-- Unassigned --</option>
                        {admins.map(admin => (
                          <option key={admin.id} value={admin.id}>{admin.full_name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                        <MdGroup className="text-slate-400" /> Optional Followers
                      </label>
                      <div className="bg-slate-50/50 border border-slate-300 rounded-xl max-h-36 overflow-y-auto p-2 custom-scrollbar">
                        {admins.map(admin => (
                          <label key={`foll-${admin.id}`} className="flex items-center gap-2.5 px-2.5 py-1.5 hover:bg-white rounded-lg cursor-pointer transition-colors">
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
                </section>

                {/* SECTION 4: FEE COLLECTION GATEWAY */}
                <section className="space-y-5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                      <MdOutlinePayment className="text-blue-600 text-base" /> Secure Fee Collection Gateway
                    </h4>
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                      <MdWarningAmber /> OTP Protected
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/70 p-5 rounded-xl border border-slate-200/90">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Primary Collection Mode</label>
                      <select disabled={!isChiefAdmin} name="payment_mode" value={formData.payment_mode} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl text-sm text-slate-800 font-semibold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none cursor-pointer disabled:opacity-70">
                        <option value="UPI">UPI / QR Code</option>
                        <option value="Bank Transfer">Direct Bank Transfer</option>
                        <option value="Razorpay">Razorpay Gateway</option>
                      </select>
                    </div>

                    {formData.payment_mode === 'UPI' && (
                      <div className="md:col-span-2">
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">School UPI ID</label>
                        <input disabled={!isChiefAdmin} type="text" name="upi_id" value={formData.upi_id} onChange={handleInputChange} placeholder="e.g. schoolname@sbi" className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm text-slate-800 disabled:bg-slate-100 disabled:text-slate-500" />
                      </div>
                    )}

                    {formData.payment_mode === 'Bank Transfer' && (
                      <>
                        <div>
                          <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Account Number</label>
                          <input disabled={!isChiefAdmin} type="text" name="bank_account_no" value={formData.bank_account_no} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-mono text-slate-800 disabled:bg-slate-100 disabled:text-slate-500" />
                        </div>
                        <div>
                          <label className="text-xs font-semibold text-slate-700 mb-1.5 block">IFSC Code</label>
                          <input disabled={!isChiefAdmin} type="text" name="bank_ifsc" value={formData.bank_ifsc} onChange={handleInputChange} className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-mono uppercase text-slate-800 disabled:bg-slate-100 disabled:text-slate-500" />
                        </div>
                      </>
                    )}

                    {formData.payment_mode === 'Razorpay' && (
                      <div className="md:col-span-2">
                        <label className="text-xs font-semibold text-slate-700 mb-1.5 block">Razorpay Key ID</label>
                        <input disabled={!isChiefAdmin} type="text" name="razorpay_key" value={formData.razorpay_key} onChange={handleInputChange} placeholder="rzp_live_xxxxxxxxxxxxxx" className="w-full h-10 px-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm font-mono text-slate-800 disabled:bg-slate-100 disabled:text-slate-500" />
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">Note: Changing sensitive payment details requires email OTP verification for security.</p>
                </section>

                {/* SECTION 5: ACADEMIC OFFERINGS */}
                <section className="space-y-6">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2.5 flex items-center gap-2">
                    <MdSchool className="text-blue-600 text-base" /> Academic Offerings
                  </h4>

                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <label className="text-xs font-semibold text-slate-700">1. Select Authorized Streams</label>
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full">
                        {formData.streams_offered?.length || 0} Selected
                      </span>
                    </div>

                    {availableStreams.length === 0 ? (
                      <p className="text-sm text-slate-400 p-4 border border-dashed rounded-xl">Loading available streams...</p>
                    ) : (
                      <div className="bg-slate-50/60 p-4 rounded-xl border border-slate-200 max-h-72 overflow-y-auto custom-scrollbar">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          {availableStreams.map(stream => {
                            const isSelected = formData.streams_offered?.includes(stream);
                            return (
                              <label
                                key={stream}
                                className={`flex items-start gap-2.5 p-3 rounded-xl cursor-pointer border transition-all ${
                                  isSelected
                                    ? 'bg-blue-50/80 border-blue-300 shadow-xs'
                                    : 'bg-white border-slate-200 hover:border-blue-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => handleStreamToggle(stream)}
                                  className="mt-0.5 w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                                />
                                <span className={`text-sm leading-tight ${isSelected ? 'font-bold text-blue-900' : 'font-medium text-slate-700'}`}>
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
                    <label className="text-xs font-semibold text-slate-700 mb-2.5 block">2. Select Authorized Courses</label>

                    {!(formData.streams_offered?.length > 0) ? (
                      <div className="p-6 bg-slate-50 border border-slate-200 border-dashed rounded-xl text-slate-500 text-xs sm:text-sm text-center flex flex-col items-center gap-1.5">
                        <MdInfoOutline className="text-2xl text-slate-400" />
                        <span>Select at least one Stream above to configure courses.</span>
                      </div>
                    ) : (
                      <div className="space-y-3 p-4 bg-slate-50/70 rounded-xl border border-slate-200">
                        {formData.streams_offered.map(selectedStream => {
                          const streamCourses = rawStreamsData.filter(s => s.category === selectedStream);
                          if (streamCourses.length === 0) return null;

                          return (
                            <div key={`courses-${selectedStream}`} className="bg-white p-4 rounded-xl border border-slate-200/90">
                              <h5 className="font-bold text-xs uppercase tracking-wider text-blue-800 border-b border-slate-100 pb-2 mb-3">
                                {selectedStream}
                              </h5>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                                {streamCourses.map(s => {
                                  const fullCourseName = s.category ? `${s.category} - ${s.name}` : s.name;
                                  const isSelected = formData.courses_offered.includes(fullCourseName);

                                  return (
                                    <label
                                      key={fullCourseName}
                                      className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer border transition-colors ${
                                        isSelected ? 'bg-slate-50 border-slate-300' : 'border-transparent hover:bg-slate-50'
                                      }`}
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
                </section>

                {/* SECTION 6: BRANDING */}
                <section className="space-y-5">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2.5 flex items-center gap-2">
                    <MdPalette className="text-blue-600 text-base" /> Branding & Signatures (For ID Cards)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-3">
                      <label className="text-xs font-semibold text-slate-700">School Logo</label>
                      {formData.logo_url && (
                        <div className="bg-white p-2 rounded-lg border border-slate-200 w-max shadow-xs">
                          <img src={getImageUrl(formData.logo_url)} className="h-12 object-contain" alt="Logo" />
                        </div>
                      )}
                      <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'logo_url')} className="text-xs w-full file:mr-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
                      <input type="text" name="logo_url" value={formData.logo_url} onChange={handleInputChange} placeholder="Or paste logo URL manually..." className="w-full h-9 px-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-xs font-mono text-slate-600" />
                    </div>

                    <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-3">
                      <label className="text-xs font-semibold text-slate-700">Principal&apos;s Signature</label>
                      {formData.signature_url && (
                        <div className="bg-white p-2 rounded-lg border border-slate-200 w-max shadow-xs">
                          <img src={getImageUrl(formData.signature_url)} className="h-10 object-contain mix-blend-multiply" alt="Signature" />
                        </div>
                      )}
                      <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'signature_url')} className="text-xs w-full file:mr-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
                      <input type="text" name="signature_url" value={formData.signature_url} onChange={handleInputChange} placeholder="Or paste signature URL manually..." className="w-full h-9 px-3 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-xs font-mono text-slate-600" />
                    </div>
                  </div>
                </section>

                <div className="pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-5 py-2.5 bg-white border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-7 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl shadow-sm transition-colors text-sm disabled:opacity-50 flex items-center justify-center gap-2 min-w-[140px]"
                  >
                    {loading ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Save Profile'}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            /* --- SCHOOL DIRECTORY LIST --- */
            <div className="grid grid-cols-1 2xl:grid-cols-2 gap-4">
              {loading && schools.length === 0 ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-5 animate-pulse flex flex-col sm:flex-row gap-4">
                    <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
                    <div className="flex-1 space-y-2.5">
                      <div className="h-4 bg-slate-100 rounded w-1/3" />
                      <div className="h-5 bg-slate-100 rounded w-2/3" />
                      <div className="h-3.5 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                ))
              ) : filteredSchools.map(school => {
                let config = {};
                try { config = typeof school.features_config === 'string' ? JSON.parse(school.features_config) : (school.features_config || {}); } catch (e) {}

                const rmId = config.primary_rm;
                const rmName = admins.find(a => String(a.id) === String(rmId))?.full_name || 'Unassigned';
                const isRmAssigned = rmName !== 'Unassigned';
                const contactPhone = school.contact_phone || '';
                const cleanPhone = contactPhone.replace(/\D/g, '');
                const waLink = cleanPhone ? `https://wa.me/91${cleanPhone}` : null;
                const currentStatus = school.status || 'Active';

                return (
                  <div
                    key={school.id}
                    className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col lg:flex-row overflow-hidden group ${
                      currentStatus === 'Inactive'
                        ? 'border-red-200/80 bg-red-50/10'
                        : 'border-slate-200/90 hover:border-slate-300 hover:shadow-md shadow-xs'
                    }`}
                  >
                    {/* ZONE 1: IDENTITY */}
                    <div className="p-4 sm:p-5 lg:w-[44%] flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-100">
                      <div className="flex items-start gap-3.5">
                        <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${
                          currentStatus === 'Inactive' ? 'bg-red-50 border-red-200 text-red-500' : 'bg-slate-50 border-slate-200/80 text-slate-500'
                        }`}>
                          {school.logo_url ? (
                            <img src={getImageUrl(school.logo_url)} className="w-full h-full object-contain p-1" alt={school.name} />
                          ) : (
                            <MdSchool className="text-xl" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                            <span className="bg-slate-100 text-slate-700 border border-slate-200/80 text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider">
                              {school.code}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wider inline-flex items-center gap-1 ${
                              school.payment_mode === 'UPI'
                                ? 'bg-purple-50 text-purple-700 border-purple-200/80'
                                : school.payment_mode === 'Razorpay'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            }`}>
                              <MdAccountBalance className="text-xs" /> {school.payment_mode}
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-slate-900 leading-snug line-clamp-2" title={school.name}>
                            {school.name}
                          </h3>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-slate-500 font-medium flex items-center gap-1 min-w-0">
                          <MdLocationOn className="text-slate-400 text-sm shrink-0" />
                          <span className="truncate">
                            {school.city}{school.city && school.state ? ', ' : ''}{school.state || 'Location not set'}
                          </span>
                        </p>

                        {school.website_slug && (
                          <a
                            href={`https://${school.website_slug}.cfac.in`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-700 bg-cyan-50 border border-cyan-200/80 px-2 py-0.5 rounded-md hover:bg-cyan-100 transition-colors max-w-full"
                            title={`Open https://${school.website_slug}.cfac.in`}
                          >
                            <MdPublic className="text-xs shrink-0" />
                            <span className="truncate">{school.website_slug}.cfac.in</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* ZONE 2: CONTACT & RM */}
                    <div className="p-4 sm:p-5 lg:w-[32%] flex flex-col justify-center gap-3 border-b lg:border-b-0 lg:border-r border-slate-100 bg-slate-50/30">
                      <div>
                        <span className="block text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">
                          Principal / Head
                        </span>
                        <p className="text-sm font-bold text-slate-800 truncate" title={school.principal_name}>
                          {school.principal_name || 'Not Provided'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/90 min-w-0">
                          <MdPhone className="text-slate-400 text-sm shrink-0" />
                          <span className="truncate">{contactPhone || 'No Number'}</span>
                        </div>
                        {waLink && currentStatus === 'Active' && (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Chat on WhatsApp"
                            className="w-8 h-8 bg-[#25D366]/10 text-[#1ea952] border border-[#25D366]/30 rounded-lg flex items-center justify-center hover:bg-[#25D366]/20 transition-colors shrink-0"
                          >
                            <FaWhatsapp className="text-base" />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1 shrink-0">
                          <MdPerson className="text-sm" /> RM:
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md border truncate ${
                            isRmAssigned
                              ? 'text-blue-700 bg-blue-50 border-blue-200/80'
                              : 'text-slate-500 bg-slate-100 border-slate-200'
                          }`}
                          title={rmName}
                        >
                          {rmName}
                        </span>
                      </div>
                    </div>

                    {/* ZONE 3: ACTIONS */}
                    <div className="p-4 sm:p-5 lg:w-[24%] bg-white flex flex-col justify-center gap-2.5">
                      <div className="grid grid-cols-2 gap-2 w-full">
                        <button
                          onClick={() => setViewDetailsSchool(school)}
                          className="h-9 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[11px] uppercase tracking-wider shadow-xs flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MdVisibility className="text-sm" /> Details
                        </button>
                        <button
                          onClick={() => openMasterTimeline(school)}
                          className="h-9 bg-blue-50 border border-blue-200/90 text-blue-700 hover:bg-blue-100 font-bold rounded-xl text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MdHistory className="text-sm" /> CRM
                        </button>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5 w-full">
                        <button
                          onClick={() => openEditForm(school)}
                          className="h-8 bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-slate-600 hover:text-slate-900 rounded-lg flex items-center justify-center transition-colors"
                          title="Edit Institution"
                        >
                          <MdEdit className="text-sm" />
                        </button>
                        <button
                          onClick={() => handleCopyLink(school.code)}
                          className={`h-8 border rounded-lg flex items-center justify-center transition-colors ${
                            copiedId === school.code
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-600'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200/90 text-slate-600 hover:text-slate-900'
                          }`}
                          title="Copy Registration Link"
                        >
                          {copiedId === school.code ? <MdCheckCircle className="text-sm" /> : <MdContentCopy className="text-sm" />}
                        </button>
                        <button
                          onClick={() => handleCopyAddress(school.id, school.features_config)}
                          className={`h-8 border rounded-lg flex items-center justify-center transition-colors ${
                            copiedAddressId === school.id
                              ? 'bg-amber-50 border-amber-300 text-amber-600'
                              : 'bg-slate-50 hover:bg-slate-100 border-slate-200/90 text-slate-600 hover:text-slate-900'
                          }`}
                          title="Copy Postal Address"
                        >
                          {copiedAddressId === school.id ? <MdCheckCircle className="text-sm" /> : <MdLocationOn className="text-sm" />}
                        </button>
                        <button
                          disabled={!isChiefAdmin}
                          onClick={() => toggleSchoolStatus(school.id, currentStatus)}
                          className={`h-8 border rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${
                            currentStatus === 'Active'
                              ? 'bg-slate-50 border-slate-200/90 text-slate-500 hover:bg-amber-50 hover:text-amber-600 hover:border-amber-200'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100'
                          }`}
                          title={currentStatus === 'Active' ? "Suspend Institution (Chief Admin Only)" : "Reactivate Institution"}
                        >
                          {currentStatus === 'Active' ? <MdBlock className="text-sm" /> : <MdRestore className="text-sm" />}
                        </button>
                        <button
                          disabled={!isChiefAdmin}
                          onClick={() => deleteSchool(school.id)}
                          className="h-8 bg-slate-50 border border-slate-200/90 text-slate-400 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded-lg flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
                          title="Delete Institution (Chief Admin Only)"
                        >
                          <MdDeleteOutline className="text-sm" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {!loading && filteredSchools.length === 0 && (
                <div className="col-span-full text-center py-14 px-6 bg-white rounded-2xl border border-slate-200 border-dashed">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                    <MdSchool className="text-2xl" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800">No institutions found</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    No institutions match your current search or filter in the {activeTab} tab.
                  </p>
                  {(searchTerm || filterRM) && (
                    <button
                      onClick={() => { setSearchTerm(''); setFilterRM(''); }}
                      className="mt-4 px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* --- CRM MASTER TIMELINE SLIDE-OVER DRAWER --- */}
      {isTimelineOpen && activeTimelineSchool && (
        <div className="fixed inset-0 z-[200] flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs" onClick={() => setIsTimelineOpen(false)}></div>

          <div className="w-full max-w-lg bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300" style={{ fontFamily: "'Inter', sans-serif" }}>

            <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/80 flex flex-col shrink-0">
              <div className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <MdHistory className="text-blue-600 text-lg shrink-0" /> CRM Master Timeline
                  </h3>
                  <p className="text-xs font-semibold text-slate-600 truncate mt-0.5">{activeTimelineSchool.name}</p>
                </div>
                <button
                  onClick={() => setIsTimelineOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-200/80 text-slate-500 transition-colors shrink-0"
                >
                  <MdClose className="text-xl" />
                </button>
              </div>

              {(() => {
                let customFields = [];
                try {
                  const cfg = typeof activeTimelineSchool.features_config === 'string'
                    ? JSON.parse(activeTimelineSchool.features_config)
                    : (activeTimelineSchool.features_config || {});
                  customFields = cfg.custom_fields || [];
                } catch (e) {}

                if (customFields.length > 0) {
                  return (
                    <div className="mt-3.5 pt-3 border-t border-slate-200/70 flex flex-wrap gap-1.5">
                      {customFields.map((field, idx) => (
                        <div key={idx} className="bg-blue-50/80 border border-blue-200/70 rounded-md px-2 py-0.5 flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-blue-700 uppercase">{field.key}:</span>
                          <span className="text-[11px] font-semibold text-slate-800">{field.value}</span>
                        </div>
                      ))}
                    </div>
                  );
                }
                return null;
              })()}
            </div>

            <div className="px-5 pt-4 shrink-0">
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                <button
                  onClick={() => setCrmTab('Timeline')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    crmTab === 'Timeline' ? 'bg-white shadow-xs text-blue-700' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <MdHistory className="text-sm" /> Timeline Feed
                </button>
                <button
                  onClick={() => setCrmTab('Tasks')}
                  className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                    crmTab === 'Tasks' ? 'bg-white shadow-xs text-emerald-700' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <MdOutlineAssignment className="text-sm" /> Operational Tasks
                </button>
              </div>
            </div>

            {crmTab === 'Timeline' ? (
              <>
                <div className="bg-white px-5 py-4 border-b border-slate-200 shrink-0">
                  <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                    <MdMessage /> Add CRM Remark
                  </h4>
                  <form onSubmit={submitTimelineRemark} className="space-y-2.5">
                    <div className="flex gap-2">
                      <select
                        value={remarkForm.category}
                        onChange={e => setRemarkForm({ ...remarkForm, category: e.target.value })}
                        className="w-1/2 h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:border-blue-500"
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
                          onChange={e => setRemarkForm({ ...remarkForm, conversedWith: e.target.value })}
                          className="w-1/2 h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
                        />
                      )}

                      {remarkForm.category === 'Others' && (
                        <input
                          type="text"
                          placeholder="Specify Category..."
                          value={remarkForm.otherCategory}
                          onChange={e => setRemarkForm({ ...remarkForm, otherCategory: e.target.value })}
                          className="w-1/2 h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
                        />
                      )}
                    </div>

                    <div className="relative">
                      <textarea
                        required
                        rows="2"
                        placeholder="Write your remark here..."
                        value={remarkForm.text}
                        onChange={e => setRemarkForm({ ...remarkForm, text: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white resize-none custom-scrollbar pb-10 transition-colors"
                      ></textarea>
                      <div className="absolute bottom-2 right-2 flex items-center gap-2">
                        <span className="text-[10px] font-semibold text-slate-400">By {currentAdminName}</span>
                        <button
                          type="submit"
                          disabled={isSubmittingRemark || !remarkForm.text.trim()}
                          className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center"
                        >
                          {isSubmittingRemark ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <MdSend className="text-sm" />}
                        </button>
                      </div>
                    </div>
                  </form>
                </div>

                <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/40">
                  <div className="flex gap-1.5 px-5 py-3 border-b border-slate-200 overflow-x-auto custom-scrollbar shrink-0 bg-white">
                    {['All', 'CRM Remark', 'Work Register', 'Exam Ops'].map(filterOption => (
                      <button
                        key={filterOption}
                        onClick={() => setTimelineFilter(filterOption)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors border ${
                          timelineFilter === filterOption
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {filterOption}
                      </button>
                    ))}
                  </div>

                  <div className="flex-1 overflow-y-auto p-5 space-y-3 custom-scrollbar">
                    {timelineLoading ? (
                      <div className="text-center py-10">
                        <div className="w-7 h-7 border-3 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2.5"></div>
                        <p className="text-xs font-semibold text-slate-400">Aggregating records...</p>
                      </div>
                    ) : (() => {
                      const filteredNotes = schoolTimeline.filter(note => timelineFilter === 'All' || note.source === timelineFilter);
                      const pinnedNotes = filteredNotes.filter(n => n.is_pinned);
                      const unpinnedNotes = filteredNotes.filter(n => !n.is_pinned);

                      if (filteredNotes.length === 0) {
                        return (
                          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 border-dashed">
                            <MdHistory className="text-3xl text-slate-300 mx-auto mb-2" />
                            <p className="text-xs font-semibold text-slate-400">
                              No {timelineFilter !== 'All' ? timelineFilter : 'timeline'} events recorded.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <>
                          {pinnedNotes.map((note, idx) => (
                            <div key={`pin-${idx}`} className="bg-amber-50/90 p-4 rounded-xl border border-amber-300 shadow-xs relative overflow-hidden">
                              <div className="flex justify-between items-start mb-2.5 gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <MdPushPin className="text-amber-600 text-sm" />
                                  <span className="text-[11px] font-bold text-slate-700">{note.addedBy}</span>
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase bg-amber-100 text-amber-800 border-amber-200">
                                    Pinned
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] font-medium text-slate-500">
                                    {new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                  </span>
                                  <button
                                    onClick={() => togglePinRemark(note.id, note.is_pinned)}
                                    className="text-slate-400 hover:text-slate-700 transition-colors p-0.5"
                                    title="Unpin Remark"
                                  >
                                    <MdClose className="text-sm" />
                                  </button>
                                </div>
                              </div>
                              <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap leading-relaxed">{note.text}</p>
                            </div>
                          ))}

                          {unpinnedNotes.map((note, idx) => (
                            <div key={`unpin-${idx}`} className={`bg-white p-4 rounded-xl border shadow-xs ${note.source === 'CRM Remark' ? 'border-blue-200/90 border-l-4 border-l-blue-500' : 'border-slate-200/90'}`}>
                              <div className="flex justify-between items-start mb-2.5 gap-2">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-bold text-slate-700">{note.addedBy}</span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase ${
                                    note.source === 'Work Register'
                                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                      : note.source === 'Exam Ops'
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : note.source === 'CRM Remark'
                                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                                          : 'bg-slate-100 text-slate-600 border-slate-200'
                                  }`}>
                                    {note.source || 'System'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <span className="text-[10px] font-medium text-slate-400">
                                    {new Date(note.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                                  </span>
                                  {note.source === 'CRM Remark' && note.id && (
                                    <button
                                      onClick={() => togglePinRemark(note.id, note.is_pinned)}
                                      className="text-slate-300 hover:text-amber-500 transition-colors p-0.5"
                                      title="Pin to Top"
                                    >
                                      <MdPushPin className="text-sm" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed border-l-2 border-slate-100 pl-3">{note.text}</p>
                            </div>
                          ))}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto p-5 space-y-2.5 bg-slate-50/40 custom-scrollbar mt-4 border-t border-slate-200">
                {!schoolSchedule ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 border-dashed px-4">
                    <MdWarningAmber className="text-3xl text-amber-400 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-500">
                      No exam center schedule found for this institution. Tasks cannot be tracked yet.
                    </p>
                  </div>
                ) : (
                  globalTasks
                    .filter(task => task.is_global === 1 || task.is_global === true || task.target_school_code === 'ALL' || task.target_school_code === activeTimelineSchool.code)
                    .map(task => {
                      const statusData = schoolSchedule.operations_data?.tasks_status?.[task.task_name];
                      const isCompleted = !!statusData;

                      return (
                        <div
                          key={task.id}
                          className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                            isCompleted
                              ? 'bg-emerald-50/60 border-emerald-200'
                              : 'bg-white border-slate-200/90 opacity-75'
                          }`}
                        >
                          <div className={`w-5 h-5 mt-0.5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                            isCompleted ? 'bg-emerald-500 border-emerald-600 text-white' : 'bg-slate-100 border-slate-300 text-transparent'
                          }`}>
                            {isCompleted && <MdCheckCircle className="text-sm" />}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span
                              className={`text-sm font-semibold leading-snug select-none truncate ${
                                isCompleted ? 'text-slate-400 line-through' : 'text-slate-800'
                              }`}
                              title={task.task_name}
                            >
                              {task.task_name}
                            </span>
                            {isCompleted && statusData && (
                              <span className="text-[11px] font-semibold text-emerald-700 mt-1 truncate flex items-center gap-1">
                                <MdCheckCircle className="text-xs shrink-0" />
                                Completed by {statusData.completedBy} on {new Date(statusData.completedAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                              </span>
                            )}
                          </div>
                        </div>
                      );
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