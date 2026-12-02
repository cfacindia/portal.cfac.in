"use client";
import React, { useState, useEffect, useMemo } from 'react';
import ExamSessionSelector from '../components/ExamSessionSelector';
import ExaminerCertificateStudio from '../components/ExaminerCertificateStudio';
import { useRouter } from 'next/navigation';
import { FaWhatsapp } from 'react-icons/fa';
import {
  MdSearch,
  MdAdd,
  MdClose,
  MdEdit,
  MdOutlineSupervisorAccount,
  MdPhone,
  MdEmail,
  MdWorkspacePremium,
  MdUploadFile,
  MdOutlineBadge,
  MdDeleteOutline,
  MdOutlineAccessTime,
  MdRefresh,
  MdCheckCircle,
  MdWarningAmber,
  MdPauseCircleOutline,
  MdPlayCircleOutline,
  MdChatBubbleOutline,
  MdApartment,
  MdOutlineAttachFile
} from 'react-icons/md';

// Helper to reliably get local datetime string for input
const getLocalISOString = () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
};

const getPhotoUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `https://cfac.in/api/${url.replace(/^\/+/, '')}`;
};

const cleanIndianMobile = (raw) => {
  if (!raw) return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
};

export default function ExaminerRoster() {
  const router = useRouter();
  const [examiners, setExaminers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [session, setSession] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'inactive' | 'dues'

  // Modals & States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [adminName, setAdminName] = useState("Admin");
  const [toast, setToast] = useState(null);

  // Confirmation Modals (Replaces window.confirm)
  const [statusModal, setStatusModal] = useState({ open: false, examiner: null, nextStatus: '' });
  const [deleteModal, setDeleteModal] = useState({ open: false, examiner: null });

  // Timeline State
  const [examinerTimelineModal, setExaminerTimelineModal] = useState(null);
  const [checkingTrackId, setCheckingTrackId] = useState(null);
  const [deliveryStatusMap, setDeliveryStatusMap] = useState({});
  const [certificateStudioOpen, setCertificateStudioOpen] = useState(false);
  const [selectedCertificateExaminer, setSelectedCertificateExaminer] = useState(null);
  
  // Invitation Dispatch State (WhatsApp / Email)
  const [dispatchModal, setDispatchModal] = useState({
    open: false,
    examiner: null,
    duties: [],
    selectedDutyId: null,
    channel: 'whatsapp', // 'whatsapp' | 'email' | 'both'
    recipientPhone: '',
    recipientEmail: '',
    loadingDuties: false,
    sending: false,
    attachmentMode: 'auto',
    customPdfUrl: null,
    customPdfBlob: null,
    customPdfLocalUrl: null,
    customPdfName: '',
    customPdfSize: '',
    uploadingPdf: false
  });
  const [newNote, setNewNote] = useState({ text: '', date: '' });

  // Form State
  const [formData, setFormData] = useState({
    id: null,
    full_name: '',
    father_name: '',
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    other_details: '',
    remarks: '',
    photo_url: '',
    id_document_url: ''
  });

  // Dynamic Qualifications State
  const [qualifications, setQualifications] = useState([
    { id: Date.now(), type: 'Education', detail: '' }
  ]);

  const [files, setFiles] = useState({ photo: null, id_doc: null });

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3800);
  };

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    setAdminName(currentUser.name || currentUser.full_name || 'Admin');
    fetchExaminers(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (dispatchModal.open) setDispatchModal(prev => ({ ...prev, open: false }));
        else 
        if (deleteModal.open) setDeleteModal({ open: false, examiner: null });
        else if (statusModal.open) setStatusModal({ open: false, examiner: null, nextStatus: '' });
        else if (examinerTimelineModal) setExaminerTimelineModal(null);
        else if (isFormOpen) setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dispatchModal.open, deleteModal.open, statusModal.open, examinerTimelineModal, isFormOpen]);

    const openDispatchModal = async (examiner, defaultChannel = 'whatsapp', initialDutyId = null) => {
    const rawPhone = examiner.whatsapp || examiner.phone || '';
    const cleanPhone = cleanIndianMobile(rawPhone);
    const defaultName = examiner.full_name || '';

    setDispatchModal({
      open: true,
      examiner,
      duties: [],
      selectedDutyId: initialDutyId || null,
      channel: defaultChannel,
      recipientPhone: cleanPhone,
      recipientEmail: examiner.email || '',
      loadingDuties: true,
      sending: false,
      attachmentMode: 'auto',
      customPdfUrl: null,
      customPdfBlob: null,
      customPdfLocalUrl: null,
      customPdfName: '',
      customPdfSize: '',
      uploadingPdf: false,
      var1_name: defaultName,
      var2_centre: 'CFAC Designated Centre',
      var3_date: '29 Nov 2026',
      var4_time: '10:00 AM'
    });

    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/examiners/${examiner.id}?session=${session}`);
      if (res.ok) {
        const data = await res.json();
        const dutiesList = data.duties || [];
        const chosenDuty = initialDutyId ? dutiesList.find(d => d.id === initialDutyId) : (dutiesList[0] || null);
        let centreText = 'CFAC Designated Centre';
        let dateText = '29 Nov 2026';
        let timeText = '10:00 AM';

        if (chosenDuty) {
          const cName = chosenDuty.center_name || chosenDuty.school_name || 'Designated Centre';
          centreText = `${cName}${chosenDuty.city ? `, ${chosenDuty.city}` : ''}`;
          if (chosenDuty.exam_date) {
            dateText = new Date(chosenDuty.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          }
          if (chosenDuty.start_time) {
            timeText = String(chosenDuty.start_time).substring(0, 5);
          }
        }

        setDispatchModal(prev => ({
          ...prev,
          duties: dutiesList,
          selectedDutyId: chosenDuty?.id || (dutiesList[0]?.id || null),
          var1_name: defaultName,
          var2_centre: centreText,
          var3_date: dateText,
          var4_time: timeText,
          loadingDuties: false
        }));
      } else {
        setDispatchModal(prev => ({ ...prev, loadingDuties: false }));
      }
    } catch (e) {
      console.error("Failed to load duties for invitation dispatch", e);
      setDispatchModal(prev => ({ ...prev, loadingDuties: false }));
    }
  };



  const handleSelectDuty = (dutyId) => {
    const chosenDuty = (dispatchModal.duties || []).find(d => d.id === Number(dutyId));
    let centreText = dispatchModal.var2_centre;
    let dateText = dispatchModal.var3_date;
    let timeText = dispatchModal.var4_time;

    if (chosenDuty) {
      const cName = chosenDuty.center_name || chosenDuty.school_name || 'Designated Centre';
      centreText = `${cName}${chosenDuty.city ? `, ${chosenDuty.city}` : ''}`;
      if (chosenDuty.exam_date) {
        dateText = new Date(chosenDuty.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      }
      if (chosenDuty.start_time) {
        timeText = String(chosenDuty.start_time).substring(0, 5);
      }
    }

    setDispatchModal(prev => ({
      ...prev,
      selectedDutyId: Number(dutyId),
      var2_centre: centreText,
      var3_date: dateText,
      var4_time: timeText
    }));
  };

  // Helper: Reliable upload for custom letter PDF strictly to live public server so Fast2SMS can download it
  const uploadCustomPdfFile = async (file) => {
    if (!file) return null;

    const fetchWithTimeout = async (url, options = {}, timeoutMs = 12000) => {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, { ...options, signal: controller.signal });
        return response;
      } finally {
        clearTimeout(id);
      }
    };

    // Quick verify helper to confirm public internet downloadability before handing to Fast2SMS
    const verifyPublicUrl = async (url) => {
      try {
        const res = await fetchWithTimeout(url, { method: 'HEAD' }, 4000);
        return res.ok;
      } catch (e) {
        return false;
      }
    };

    // 1. Primary: Dedicated examiner letter upload endpoint on live cfac.in
    try {
      const formData = new FormData();
      formData.append('letter_file', file);
      const res = await fetchWithTimeout('https://cfac.in/api/exam-ops/examiners/upload-letter', {
        method: 'POST',
        body: formData
      }, 12000);
      if (res.ok) {
        const data = await res.json();
        if (data.file_url) {
          // Confirm file is accessible online
          const isReachable = await verifyPublicUrl(data.file_url);
          if (isReachable) return data.file_url;
        }
      }
    } catch (err) {
      console.warn('Live upload-letter on cfac.in failed or timed out:', err);
    }

    // 2. Secondary: Direct PHP bridge on live portal.cfac.in
    // Note: files uploaded via portal.cfac.in/upload.php are publicly served from https://cfac.in/api/uploads/students/...
    try {
      const uploadData = new FormData();
      uploadData.append('file', file);
      const res = await fetchWithTimeout('https://portal.cfac.in/upload.php', {
        method: 'POST',
        body: uploadData
      }, 12000);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.url) {
          const publicUrl = `https://cfac.in/api${data.url}`;
          const isReachable = await verifyPublicUrl(publicUrl);
          if (isReachable) return publicUrl;
          return publicUrl;
        }
      }
    } catch (err) {
      console.warn('PHP upload fallback failed or timed out:', err);
    }

    return null;
  };

  const handleLetterFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please select a valid PDF file (.pdf).', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      showToast('Selected file is too large. Max limit is 25MB.', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    // Immediate optimistic local attachment so UI updates instantly (0 latency)
    let localUrl = null;
    try {
      localUrl = URL.createObjectURL(file);
    } catch (err) {
      console.warn('Failed to create local preview object URL', err);
    }
    const sizeStr = (file.size / 1024).toFixed(1) + ' KB';

    setDispatchModal(prev => ({
      ...prev,
      attachmentMode: 'custom',
      customPdfBlob: file,
      customPdfLocalUrl: localUrl,
      customPdfName: file.name,
      customPdfSize: sizeStr,
      uploadingPdf: true
    }));

    try {
      const remoteUrl = await uploadCustomPdfFile(file);
      if (remoteUrl) {
        setDispatchModal(prev => ({
          ...prev,
          customPdfUrl: remoteUrl,
          uploadingPdf: false
        }));
        showToast('Custom PDF attached & synchronized!');
      } else {
        // Kept in local blob state, will attempt upload again upon clicking Send
        setDispatchModal(prev => ({ ...prev, uploadingPdf: false }));
        showToast('PDF attached locally. Ready to send.', 'info');
      }
    } catch (err) {
      console.error('File upload error', err);
      showToast('PDF attached locally. Ready to send.', 'info');
    } finally {
      // Guaranteed cleanup so button NEVER stays stuck on Attaching...
      setDispatchModal(prev => ({ ...prev, uploadingPdf: false }));
      if (e.target) e.target.value = '';
    }
  };

  const handleSendInvitation = async () => {
    if (!dispatchModal.examiner) return;
    
    if ((dispatchModal.channel === 'whatsapp' || dispatchModal.channel === 'both') && !dispatchModal.recipientPhone) {
      showToast('Please enter a valid WhatsApp mobile number', 'error');
      return;
    }
    if ((dispatchModal.channel === 'email' || dispatchModal.channel === 'both') && !dispatchModal.recipientEmail) {
      showToast('Please enter an email address', 'error');
      return;
    }

    if (dispatchModal.attachmentMode === 'custom') {
      if (!dispatchModal.customPdfUrl && !dispatchModal.customPdfBlob) {
        showToast('Please choose a PDF file to attach, or switch to Auto-Generate Official Letter.', 'error');
        return;
      }
    }

    setDispatchModal(prev => ({ ...prev, sending: true }));

    try {
      let finalCustomPdfUrl = dispatchModal.customPdfUrl;

      // If attached as local blob but remote upload hasn't finalized yet, upload now
      if (dispatchModal.attachmentMode === 'custom' && !finalCustomPdfUrl && dispatchModal.customPdfBlob) {
        showToast('Syncing PDF attachment to server...', 'info');
        finalCustomPdfUrl = await uploadCustomPdfFile(dispatchModal.customPdfBlob);
        if (!finalCustomPdfUrl) {
          showToast('Failed to upload custom PDF. Please check connection and try again.', 'error');
          setDispatchModal(prev => ({ ...prev, sending: false }));
          return;
        }
        setDispatchModal(prev => ({ ...prev, customPdfUrl: finalCustomPdfUrl }));
      }

      const res = await fetch(`https://cfac.in/api/exam-ops/examiners/${dispatchModal.examiner.id}/send-invitation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: dispatchModal.channel,
          duty_id: dispatchModal.selectedDutyId,
          custom_phone: dispatchModal.recipientPhone,
          custom_email: dispatchModal.recipientEmail,
          adminName: adminName || 'Admin',
          custom_pdf_url: dispatchModal.attachmentMode === 'custom' ? finalCustomPdfUrl : null,
          custom_pdf_name: dispatchModal.attachmentMode === 'custom' ? dispatchModal.customPdfName : null,
          custom_variables: {
            var1: dispatchModal.var1_name,
            var2: dispatchModal.var2_centre,
            var3: dispatchModal.var3_date,
            var4: dispatchModal.var4_time
          }
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(
          dispatchModal.channel === 'both' 
            ? 'Invitation sent via WhatsApp & Email!' 
            : `Invitation sent via ${dispatchModal.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}!`
        );
        setDispatchModal(prev => ({ ...prev, open: false, sending: false }));
        fetchExaminers(true);
      } else {
        const errDetail = (data.results && data.results.errors && data.results.errors.join(', ')) || data.message || data.error || 'Failed to dispatch invitation';
        showToast(errDetail, 'error');
        setDispatchModal(prev => ({ ...prev, sending: false }));
      }
    } catch (err) {
      console.error("Send invitation error:", err);
      showToast('Network error while dispatching invitation', 'error');
      setDispatchModal(prev => ({ ...prev, sending: false }));
    }
  };

  const fetchExaminers = async (isBackgroundSync = false) => {
    if (isBackgroundSync) setSyncing(true);
    else setLoading(true);

    try {
      const apiBase = (process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api').replace(/\/+$/, '');
      const res = await fetch(`${apiBase}/exam-ops/examiners?session=${encodeURIComponent(session)}`, {
        cache: 'no-store'
      });
      if (res.ok) {
        setExaminers(await res.json());
        if (isBackgroundSync) showToast('Examiner roster synced.');
      } else {
        throw new Error("API not ready");
      }
    } catch (err) {
      console.error("Failed to load examiners", err);
      setExaminers([
        {
          id: 1,
          full_name: 'Rajesh Sharma',
          phone: '9876543210',
          email: 'rajesh@example.com',
          qualifications:
            '[{"type":"Education","detail":"M.F.A in Fine Arts"}, {"type":"Experience","detail":"5 Years as Lead Art Teacher"}]',
          pending_dues: 2500,
          unpaid_count: 1,
          duty_count: 3,
          status: 'Active',
          operations_data: { conversations: [] }
        },
        {
          id: 2,
          full_name: 'Anita Desai',
          phone: '9123456780',
          email: 'anita.d@example.com',
          qualifications: '[{"type":"Education","detail":"B.F.A"}]',
          pending_dues: 0,
          unpaid_count: 0,
          duty_count: 1,
          status: 'Active',
          operations_data: { conversations: [] }
        },
        {
          id: 3,
          full_name: 'Vikram Singh',
          phone: '9988776655',
          email: 'vikram@example.com',
          qualifications: '[{"type":"Certification","detail":"Diploma in Craft"}]',
          pending_dues: 0,
          unpaid_count: 0,
          duty_count: 0,
          status: 'Active',
          operations_data: { conversations: [] }
        }
      ]);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  // --- OPEN CREATE / EDIT DRAWER ---
  const openForm = (examiner = null) => {
    if (examiner) {
      setFormData({
        id: examiner.id || null,
        full_name: examiner.full_name || '',
        father_name: examiner.father_name || '',
        phone: examiner.phone || '',
        whatsapp: examiner.whatsapp || '',
        email: examiner.email || '',
        address: examiner.address || '',
        other_details: examiner.other_details || '',
        remarks: examiner.remarks || '',
        photo_url: examiner.photo_url || '',
        id_document_url: examiner.id_document_url || ''
      });
      try {
        const parsed = JSON.parse(examiner.qualifications);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setQualifications(parsed.map((q, idx) => ({ id: q.id || Date.now() + idx, ...q })));
        } else {
          setQualifications([{ id: Date.now(), type: 'Education', detail: examiner.qualifications || '' }]);
        }
      } catch (e) {
        setQualifications([{ id: Date.now(), type: 'Education', detail: examiner.qualifications || '' }]);
      }
    } else {
      setFormData({
        id: null,
        full_name: '',
        father_name: '',
        phone: '',
        whatsapp: '',
        email: '',
        address: '',
        other_details: '',
        remarks: '',
        photo_url: '',
        id_document_url: ''
      });
      setQualifications([{ id: Date.now(), type: 'Education', detail: '' }]);
    }
    setFiles({ photo: null, id_doc: null });
    setIsFormOpen(true);
  };

  const addQualification = () =>
    setQualifications([...qualifications, { id: Date.now() + Math.random(), type: 'Education', detail: '' }]);
  const updateQualification = (id, field, value) =>
    setQualifications(qualifications.map((q) => (q.id === id ? { ...q, [field]: value } : q)));
  const removeQualification = (id) => setQualifications(qualifications.filter((q) => q.id !== id));

  // --- SMART IMAGE COMPRESSION ---
  const compressImage = (file) => {
    return new Promise((resolve) => {
      if (!file || !file.type || !file.type.startsWith('image/')) return resolve(file);
      const timeout = setTimeout(() => resolve(file), 5000);
      try {
        const reader = new FileReader();
        reader.onerror = () => {
          clearTimeout(timeout);
          resolve(file);
        };
        reader.onload = (event) => {
          const img = new Image();
          img.onerror = () => {
            clearTimeout(timeout);
            resolve(file);
          };
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              const MAX_WIDTH = 800;
              let scaleSize = MAX_WIDTH / img.width;
              if (scaleSize > 1) scaleSize = 1;
              canvas.width = img.width * scaleSize;
              canvas.height = img.height * scaleSize;
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error("Canvas context failed");
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              canvas.toBlob(
                (blob) => {
                  clearTimeout(timeout);
                  if (blob) {
                    const safeName = (file.name || 'photo.jpg').replace(/\.[^/.]+$/, ".jpg");
                    resolve(new File([blob], safeName, { type: 'image/jpeg', lastModified: Date.now() }));
                  } else {
                    resolve(file);
                  }
                },
                'image/jpeg',
                0.8
              );
            } catch (err) {
              clearTimeout(timeout);
              resolve(file);
            }
          };
          img.src = event.target.result;
        };
        reader.readAsDataURL(file);
      } catch (err) {
        clearTimeout(timeout);
        resolve(file);
      }
    });
  };

  // --- DIRECT PHP FILE UPLOADER ---
  const uploadFileViaPHP = async (file) => {
    if (!file) return null;
    const uploadData = new FormData();
    uploadData.append('file', file);
    try {
      const res = await fetch('https://portal.cfac.in/upload.php', {
        method: 'POST',
        body: uploadData
      });
      const data = await res.json();
      if (data.success) return data.url;
      console.error("PHP Upload Error:", data.error);
      return null;
    } catch (err) {
      console.error("Network error during PHP upload:", err);
      return null;
    }
  };

  // --- SAVE EXAMINER ---
  const handleSaveExaminer = async (e) => {
    e.preventDefault();
    setSaving(true);

    try {
      let uploadedPhotoUrl = null;
      let uploadedIdDocUrl = null;

      if (files.photo) {
        const compressedPhoto = await compressImage(files.photo);
        uploadedPhotoUrl = await uploadFileViaPHP(compressedPhoto);
      }
      if (files.id_doc) {
        const compressedDoc = await compressImage(files.id_doc);
        uploadedIdDocUrl = await uploadFileViaPHP(compressedDoc);
      }

      const formDataToSend = new FormData();
      formDataToSend.append('id', formData.id || '');
      formDataToSend.append('full_name', formData.full_name);
      formDataToSend.append('father_name', formData.father_name);
      formDataToSend.append('phone', formData.phone);
      formDataToSend.append('whatsapp', formData.whatsapp);
      formDataToSend.append('email', formData.email);
      formDataToSend.append('address', formData.address);
      formDataToSend.append('other_details', formData.other_details);
      formDataToSend.append('remarks', formData.remarks);
      formDataToSend.append('qualifications', JSON.stringify(qualifications));

      if (uploadedPhotoUrl) formDataToSend.append('photo_url', uploadedPhotoUrl);
      if (uploadedIdDocUrl) formDataToSend.append('id_document_url', uploadedIdDocUrl);

      const res = await fetch(`https://cfac.in/api/exam-ops/examiners`, {
        method: 'POST',
        body: formDataToSend
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Failed to save examiner profile.');
      }

      showToast(`Examiner ${formData.id ? 'updated' : 'registered'} successfully.`);
      setIsFormOpen(false);
      fetchExaminers(true);
    } catch (err) {
      console.error("Save Error:", err);
      showToast(err.message || 'Could not process files or connect to server.', 'error');
    } finally {
      setSaving(false);
    }
  };

  // --- STATUS TOGGLE ---
  const executeToggleStatus = async () => {
    const { examiner, nextStatus } = statusModal;
    if (!examiner) return;
    setSaving(true);

    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/examiners/${examiner.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) {
        setExaminers((prev) => prev.map((ex) => (ex.id === examiner.id ? { ...ex, status: nextStatus } : ex)));
        showToast(`${examiner.full_name} marked as ${nextStatus}.`);
        setStatusModal({ open: false, examiner: null, nextStatus: '' });
      } else {
        showToast("Failed to update status on the server.", "error");
      }
    } catch (err) {
      showToast("Network error while updating status.", "error");
    } finally {
      setSaving(false);
    }
  };

  // --- DELETE EXAMINER ---
  const executeDeleteExaminer = async () => {
    const examiner = deleteModal.examiner;
    if (!examiner) return;
    setSaving(true);

    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/examiners/${examiner.id}`, { method: 'DELETE' });
      if (res.ok) {
        showToast(`${examiner.full_name} permanently deleted.`);
        setDeleteModal({ open: false, examiner: null });
        fetchExaminers(true);
      } else {
        showToast("Failed to delete examiner.", "error");
      }
    } catch (err) {
      showToast("Network error while deleting.", "error");
    } finally {
      setSaving(false);
    }
  };

  // --- ADD TIMELINE NOTE ---
  const addExaminerNote = async () => {
    if (!newNote.text.trim() || !examinerTimelineModal) return;
    const textToSave = newNote.text.trim();
    const dateToSave = new Date(newNote.date).toISOString();

    try {
      const response = await fetch(`https://cfac.in/api/exam-ops/examiners/${examinerTimelineModal}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToSave, date: dateToSave, adminName })
      });

      if (response.ok) {
        const data = await response.json();
        setExaminers((prev) =>
          prev.map((ex) => {
            if (ex.id === examinerTimelineModal) {
              return {
                ...ex,
                operations_data: {
                  ...ex.operations_data,
                  conversations: data.conversations
                }
              };
            }
            return ex;
          })
        );
        setNewNote({ text: '', date: getLocalISOString() });
        showToast("Conversation note saved.");
      } else {
        showToast("Failed to save note to server.", "error");
      }
    } catch (error) {
      showToast("Network error saving note.", "error");
    }
  };

  const checkWhatsAppDelivery = async (trackId) => {
    if (!trackId) return;
    setCheckingTrackId(trackId);
    try {
      const res = await fetch(`https://cfac.in/api/exam-ops/examiners/whatsapp-status/${trackId}`);
      if (res.ok) {
        const data = await res.json();
        const item = data.data?.[0];
        if (item) {
          const desc = item.status_description || item.status;
          const time = item.delivery_time || item.sent_time;
          setDeliveryStatusMap(prev => ({
            ...prev,
            [trackId]: { status: item.status, desc, time }
          }));
          showToast(`WhatsApp Status: ${desc} ${time ? `(${time})` : ''}`);
        } else {
          showToast(data.message || 'No delivery update found yet.', 'info');
        }
      } else {
        showToast('Could not fetch delivery status', 'error');
      }
    } catch (e) {
      showToast('Network error checking delivery status', 'error');
    } finally {
      setCheckingTrackId(null);
    }
  };

  const handleGenerateCertificate = (examiner) => {
    setSelectedCertificateExaminer(examiner || null);
    setCertificateStudioOpen(true);
  };

  const displayQualificationsFlat = (qualString) => {
    try {
      const parsed = JSON.parse(qualString);
      if (Array.isArray(parsed)) {
        return parsed
          .map((q) => q.detail)
          .filter(Boolean)
          .join(' • ');
      }
    } catch (e) {}
    return qualString || 'No qualifications listed';
  };

  // Stats & Filtering
  const stats = useMemo(() => {
    const activeCount = examiners.filter((e) => e.status !== 'Inactive').length;
    const inactiveCount = examiners.length - activeCount;
    const totalDuties = examiners.reduce((acc, curr) => acc + (curr.duty_count || 0), 0);
    const totalPendingDues = examiners.reduce((acc, curr) => acc + parseFloat(curr.pending_dues || 0), 0);
    const totalPaid = examiners.reduce((acc, curr) => acc + parseFloat(curr.paid_amount || 0), 0);
    const withDuesCount = examiners.filter((e) => parseFloat(e.pending_dues || 0) > 0 || e.unpaid_count > 0).length;

    return {
      total: examiners.length,
      activeCount,
      inactiveCount,
      totalDuties,
      totalPendingDues,
      totalPaid,
      withDuesCount
    };
  }, [examiners]);

  const filteredExaminers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return examiners.filter((e) => {
      const matchesSearch =
        !q ||
        e.full_name?.toLowerCase().includes(q) ||
        e.phone?.includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        displayQualificationsFlat(e.qualifications).toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (statusFilter === 'active') return e.status !== 'Inactive';
      if (statusFilter === 'inactive') return e.status === 'Inactive';
      if (statusFilter === 'dues') return parseFloat(e.pending_dues || 0) > 0 || e.unpaid_count > 0;
      return true;
    });
  }, [examiners, searchQuery, statusFilter]);

  return (
    <div className="flex flex-col h-full font-sans bg-[#f8fafc] text-slate-800 absolute inset-0 overflow-hidden">
      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-[300] max-w-md px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold animate-in slide-in-from-top-3 fade-in duration-200 ${
            toast.type === 'error'
              ? 'bg-red-600 text-white border-red-500'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === 'error' ? (
              <MdWarningAmber className="text-base shrink-0" />
            ) : (
              <MdCheckCircle className="text-base shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 text-white/70 hover:text-white">
              <MdClose className="text-base" />
            </button>
          </div>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0">
            <MdOutlineSupervisorAccount className="text-xl" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 tracking-tight leading-tight truncate">
              Examiner Roster
            </h1>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Manage invigilator profiles, centre duty allocations, and honorariums.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => fetchExaminers(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync Latest Roster"
          >
            <MdRefresh className={`text-sm ${syncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Sync</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateCertificate(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 hover:border-amber-300 text-xs font-semibold transition-colors shadow-xs"
            title="Open Certificate Studio & Layout Designer"
          >
            <MdWorkspacePremium className="text-base text-amber-600" />
            <span>Certificate Studio</span>
          </button>

          <button
            type="button"
            onClick={() => openForm(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <MdAdd className="text-base" />
            <span>Register Examiner</span>
          </button>
        </div>
      </div>

      {/* UNIFIED KPI & FILTER TOOLBAR */}
      <div className="px-5 py-2.5 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
        {/* Inline KPIs */}
        <div className="flex items-center gap-4 text-xs flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Examiners:</span>
            <span className="font-bold text-slate-900">{stats.total}</span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Active Duties:</span>
            <span className="font-bold text-blue-600">{stats.totalDuties}</span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Honorarium Due:</span>
            <span className={`font-bold ${stats.totalPendingDues > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              ₹{stats.totalPendingDues.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="h-3.5 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-medium">Honorarium Paid:</span>
            <span className="font-bold text-emerald-600">
              ₹{stats.totalPaid.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Search & Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-64">
            <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
            <input
              type="text"
              placeholder="Search name, phone, email, qualification..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <MdClose className="text-sm" />
              </button>
            )}
          </div>

          <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                statusFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                statusFilter === 'active' ? 'bg-emerald-100 text-emerald-800' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Active ({stats.activeCount})
            </button>
            {stats.inactiveCount > 0 && (
              <button
                type="button"
                onClick={() => setStatusFilter('inactive')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === 'inactive' ? 'bg-red-100 text-red-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Suspended ({stats.inactiveCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setStatusFilter('dues')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                statusFilter === 'dues' ? 'bg-amber-100 text-amber-800' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Dues ({stats.withDuesCount})
            </button>
          </div>
        </div>
      </div>

      {/* SLEEK HORIZONTAL ROSTER LIST */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-16 bg-white border border-slate-200 rounded-xl px-4 flex items-center justify-between gap-4 animate-pulse"
              >
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-9 h-9 rounded-full bg-slate-200" />
                  <div className="space-y-2 flex-1 max-w-xs">
                    <div className="h-3.5 bg-slate-200 rounded w-2/3" />
                    <div className="h-2.5 bg-slate-100 rounded w-1/2" />
                  </div>
                </div>
                <div className="hidden md:flex items-center gap-6">
                  <div className="h-4 w-24 bg-slate-100 rounded" />
                  <div className="h-5 w-20 bg-slate-100 rounded-md" />
                  <div className="h-7 w-28 bg-slate-100 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredExaminers.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center max-w-lg mx-auto my-8">
            <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center text-2xl mx-auto mb-3">
              <MdOutlineSupervisorAccount />
            </div>
            <h3 className="text-sm font-bold text-slate-800">
              {searchQuery || statusFilter !== 'all' ? 'No Matching Examiners Found' : 'No Examiners Registered Yet'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              {searchQuery || statusFilter !== 'all'
                ? 'Try clearing your search query or status filter.'
                : 'Register your first invigilator to start assigning centre duties.'}
            </p>
            {!searchQuery && statusFilter === 'all' && (
              <button
                type="button"
                onClick={() => openForm(null)}
                className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                <MdAdd className="text-base" /> Register Examiner
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {/* Desktop Column Header */}
            <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-4 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <div className="col-span-3">Examiner Profile</div>
              <div className="col-span-2">Contact Info</div>
              <div className="col-span-2">Allocations</div>
              <div className="col-span-2">Honorarium</div>
              <div className="col-span-3 text-right">Actions</div>
            </div>

            {filteredExaminers.map((examiner) => {
              const isInactive = examiner.status === 'Inactive';
              const photo = getPhotoUrl(examiner.photo_url);
              const qualSummary = displayQualificationsFlat(examiner.qualifications);
              const convCount = (examiner.operations_data?.conversations || []).length;

              return (
                <div
                  key={examiner.id}
                  onClick={() => router.push(`/dashboard/annual-exams/examiners/${examiner.id}`)}
                  className={`rounded-xl border px-4 py-3 grid grid-cols-1 lg:grid-cols-12 items-center gap-3 cursor-pointer transition-all duration-150 ${
                    isInactive
                      ? 'bg-red-50/40 border-red-200/80 hover:bg-red-50/70'
                      : 'bg-white border-slate-200 hover:border-blue-300 hover:bg-slate-50/60 shadow-2xs'
                  }`}
                >
                  {/* COL 1: Avatar + Name + Qualifications */}
                  <div className="lg:col-span-3 flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 overflow-hidden border ${
                        isInactive
                          ? 'bg-red-100 border-red-200 text-red-600'
                          : 'bg-blue-50 border-blue-200 text-blue-700'
                      }`}
                    >
                      {photo ? (
                        <img
                          src={photo}
                          alt={examiner.full_name}
                          className={`w-full h-full object-cover ${isInactive ? 'grayscale' : ''}`}
                        />
                      ) : (
                        <span className="text-xs font-bold">
                          {examiner.full_name?.charAt(0)?.toUpperCase() || 'E'}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isInactive ? 'bg-red-400' : 'bg-emerald-500'
                          }`}
                          title={isInactive ? 'Suspended' : 'Active'}
                        />
                        <h3 className="text-sm font-bold text-slate-900 truncate" title={examiner.full_name}>
                          {examiner.full_name}
                        </h3>
                        {isInactive && (
                          <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-200 text-[9px] font-bold uppercase tracking-wide shrink-0">
                            Suspended
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5" title={qualSummary}>
                        {qualSummary}
                      </p>
                    </div>
                  </div>

                  {/* COL 2: Contact Info */}
                  <div className="lg:col-span-2 min-w-0">
                    <p className="text-xs font-semibold text-slate-800 flex items-center gap-1.5 truncate">
                      <MdPhone className="text-slate-400 text-xs shrink-0" />
                      <span className="font-mono">{examiner.phone}</span>
                    </p>
                    <p className="text-[11px] text-slate-400 flex items-center gap-1.5 truncate mt-0.5">
                      <MdEmail className="text-slate-300 text-xs shrink-0" />
                      <span className="truncate">{examiner.email || 'No email'}</span>
                    </p>
                  </div>

                  {/* COL 3: Allocations */}
                  <div className="lg:col-span-2 flex items-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border whitespace-nowrap ${
                        examiner.duty_count > 0
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      <MdApartment className="text-xs" />
                      {examiner.duty_count || 0} {examiner.duty_count === 1 ? 'Centre' : 'Centres'}
                    </span>
                  </div>

                  {/* COL 4: Honorarium (Due / Paid) */}
                  <div className="lg:col-span-2 flex flex-wrap items-center gap-1.5">
                    {!examiner.duty_count || examiner.duty_count === 0 ? (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium text-slate-400 bg-slate-50 border border-slate-200">
                        No Duties
                      </span>
                    ) : examiner.unpaid_count > 0 ? (
                      <>
                        {examiner.pending_dues > 0 ? (
                          <span className="px-2.5 py-0.5 rounded-md text-xs font-bold text-red-700 bg-red-50 border border-red-200 whitespace-nowrap">
                            ₹{parseFloat(examiner.pending_dues).toLocaleString('en-IN')} Due
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 whitespace-nowrap">
                            Pending Setup
                          </span>
                        )}
                        {parseFloat(examiner.paid_amount || 0) > 0 && (
                          <span className="px-2 py-0.5 rounded-md text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 whitespace-nowrap">
                            ₹{parseFloat(examiner.paid_amount).toLocaleString('en-IN')} Paid
                          </span>
                        )}
                      </>
                    ) : parseFloat(examiner.paid_amount || 0) > 0 ? (
                      <span className="px-2.5 py-0.5 rounded-md text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 whitespace-nowrap">
                        ₹{parseFloat(examiner.paid_amount).toLocaleString('en-IN')} Paid
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 whitespace-nowrap">
                        Cleared
                      </span>
                    )}
                  </div>

                  {/* COL 5: Actions */}
                  <div
                    className="lg:col-span-3 flex items-center justify-end gap-1.5 flex-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Send WhatsApp Invitation */}
                    <button
                      type="button"
                      onClick={() => openDispatchModal(examiner, 'whatsapp')}
                      className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                      title="Send WhatsApp Invitation"
                    >
                      <FaWhatsapp className="text-base" />
                    </button>

                    {/* Send Email Invitation */}
                    <button
                      type="button"
                      onClick={() => openDispatchModal(examiner, 'email')}
                      className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 hover:text-sky-700 transition-colors"
                      title="Send Email Invitation"
                    >
                      <MdEmail className="text-base" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleGenerateCertificate(examiner)}
                      className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 hover:text-amber-700 transition-colors"
                      title="Certificate of Honour"
                    >
                      <MdWorkspacePremium className="text-base" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNewNote({ text: '', date: getLocalISOString() });
                        setExaminerTimelineModal(examiner.id);
                      }}
                      className={`p-1.5 rounded-lg transition-colors relative ${
                        convCount > 0
                          ? 'text-blue-600 bg-blue-50/70 hover:bg-blue-100'
                          : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'
                      }`}
                      title={`Conversations Log${convCount > 0 ? ` (${convCount})` : ''}`}
                    >
                      <MdChatBubbleOutline className="text-base" />
                      {convCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-blue-600 text-white text-[9px] font-bold flex items-center justify-center">
                          {convCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setStatusModal({
                          open: true,
                          examiner,
                          nextStatus: isInactive ? 'Active' : 'Inactive'
                        })
                      }
                      className={`p-1.5 rounded-lg transition-colors ${
                        isInactive
                          ? 'text-emerald-600 hover:bg-emerald-50'
                          : 'text-amber-600 hover:bg-amber-50'
                      }`}
                      title={isInactive ? 'Reactivate Examiner' : 'Suspend Examiner'}
                    >
                      {isInactive ? (
                        <MdPlayCircleOutline className="text-base" />
                      ) : (
                        <MdPauseCircleOutline className="text-base" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openForm(examiner)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                      title="Edit Profile"
                    >
                      <MdEdit className="text-base" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteModal({ open: true, examiner })}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete Permanently"
                    >
                      <MdDeleteOutline className="text-base" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 1. CONVERSATIONS LOG MODAL */}
      {/* ========================================================================= */}
      {examinerTimelineModal && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-[250] flex items-center justify-center p-4"
          onClick={() => setExaminerTimelineModal(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col border border-slate-200 h-[82vh] md:h-[580px] animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MdOutlineAccessTime className="text-blue-600 text-base shrink-0" />
                  <span>Conversations Log</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {examiners.find((e) => e.id === examinerTimelineModal)?.full_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExaminerTimelineModal(null)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-slate-50/50">
              {(() => {
                const ex = examiners.find((e) => e.id === examinerTimelineModal);
                const convs = ex?.operations_data?.conversations || [];

                if (convs.length === 0) {
                  return (
                    <div className="text-center py-12 flex flex-col items-center justify-center text-slate-400">
                      <MdChatBubbleOutline className="text-3xl text-slate-300 mb-2" />
                      <p className="text-xs font-semibold text-slate-500">No conversations recorded yet.</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Add your first note below.</p>
                    </div>
                  );
                }

                return convs.map((conv, idx) => {
                  const trackMatch = conv.text?.match(/\[Fast2SMS Request ID:\s*([A-Za-z0-9]+)\]/);
                  const trackId = conv.track_id || (trackMatch ? trackMatch[1] : null);

                  return (
                    <div key={idx} className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                      <div className="flex justify-between items-center mb-1.5 gap-2">
                        <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                          <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                          {conv.addedBy}
                        </span>
                        <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-100 shrink-0">
                          {new Date(conv.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.text}</p>
                      {trackId && (
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => checkWhatsAppDelivery(trackId)}
                            disabled={checkingTrackId === trackId}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                          >
                            <FaWhatsapp className="text-emerald-600 text-xs" />
                            <span>
                              {checkingTrackId === trackId ? 'Checking...' : (deliveryStatusMap[trackId] ? `Status: ${deliveryStatusMap[trackId].desc}` : 'Check WhatsApp Delivery Status')}
                            </span>
                          </button>
                          {deliveryStatusMap[trackId]?.time && (
                            <span className="text-[10px] text-slate-500 font-medium">
                              {deliveryStatusMap[trackId].time}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>

            <div className="p-4 border-t border-slate-200 bg-white shrink-0 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold text-slate-500">Add Note</label>
                <input
                  type="datetime-local"
                  value={newNote.date}
                  onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                  className="text-[11px] font-semibold border border-slate-200 rounded-lg px-2.5 py-1 bg-slate-50 focus:border-blue-500 focus:bg-white outline-none"
                />
              </div>
              <div className="flex gap-2">
                <textarea
                  placeholder="Type conversation note or call summary..."
                  value={newNote.text}
                  onChange={(e) => setNewNote({ ...newNote, text: e.target.value })}
                  className="flex-1 text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:border-blue-500 focus:bg-white outline-none resize-none min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={addExaminerNote}
                  disabled={!newNote.text.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition-colors disabled:opacity-50 shrink-0"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. EXAMINER REGISTRATION / EDIT DRAWER */}
      {/* ========================================================================= */}
      {isFormOpen && (
        <div className="fixed inset-0 z-[200] flex justify-end">
          <div
            className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setIsFormOpen(false)}
          />

          <div className="w-full max-w-xl bg-white h-full shadow-2xl relative z-10 flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {formData.id ? 'Edit Examiner Profile' : 'Register New Examiner'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formData.id ? 'Update official invigilator details' : 'Create an official invigilator profile'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
              >
                <MdClose className="text-lg" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto">
              <form id="examiner-form" onSubmit={handleSaveExaminer} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.full_name}
                      onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Father&apos;s Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.father_name}
                      onChange={(e) => setFormData({ ...formData, father_name: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Phone No. <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      WhatsApp No. <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Full Address <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows="2"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  {/* Dynamic Qualifications */}
                  <div className="sm:col-span-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                    <div className="flex justify-between items-center mb-3">
                      <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Background & Experience <span className="text-red-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={addQualification}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-semibold transition-colors"
                      >
                        <MdAdd className="text-sm" /> Add Row
                      </button>
                    </div>

                    <div className="space-y-2">
                      {qualifications.map((qual) => (
                        <div key={qual.id} className="flex items-center gap-2">
                          <select
                            value={qual.type}
                            onChange={(e) => updateQualification(qual.id, 'type', e.target.value)}
                            className="w-32 px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none focus:border-blue-500 shrink-0"
                          >
                            <option value="Education">Education</option>
                            <option value="Experience">Experience</option>
                            <option value="Certification">Certification</option>
                          </select>

                          <input
                            type="text"
                            required
                            placeholder={
                              qual.type === 'Experience'
                                ? 'e.g., 5 Years as Lead Art Teacher'
                                : 'e.g., M.F.A in Fine Arts'
                            }
                            value={qual.detail}
                            onChange={(e) => updateQualification(qual.id, 'detail', e.target.value)}
                            className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                          />

                          {qualifications.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeQualification(qual.id)}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 bg-white border border-slate-200 rounded-lg transition-colors shrink-0"
                              title="Remove row"
                            >
                              <MdDeleteOutline className="text-base" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Other Details</label>
                    <textarea
                      rows="2"
                      value={formData.other_details}
                      onChange={(e) => setFormData({ ...formData, other_details: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">Remarks</label>
                    <textarea
                      rows="2"
                      value={formData.remarks}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  {/* Document Uploads */}
                  <div className="sm:col-span-2 p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-blue-800 flex items-center gap-1 mb-1.5">
                        <MdUploadFile className="text-sm" /> Passport Photo
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => setFiles({ ...files, photo: e.target.files[0] })}
                        className="w-full text-[11px] bg-white border border-blue-200 rounded-lg p-1.5 font-medium file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-blue-50 file:text-blue-700"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-blue-800 flex items-center gap-1 mb-1.5">
                        <MdOutlineBadge className="text-sm" /> Govt. ID Document
                      </label>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={(e) => setFiles({ ...files, id_doc: e.target.files[0] })}
                        className="w-full text-[11px] bg-white border border-blue-200 rounded-lg p-1.5 font-medium file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[11px] file:font-semibold file:bg-blue-50 file:text-blue-700"
                      />
                    </div>
                  </div>
                </div>
              </form>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-lg font-semibold text-xs text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="examiner-form"
                disabled={saving}
                className="px-5 py-2 rounded-lg font-semibold text-xs text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : formData.id ? 'Update Profile' : 'Save Profile'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 3. STATUS CHANGE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {statusModal.open && statusModal.examiner && (
        <div className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3 border ${
                  statusModal.nextStatus === 'Inactive'
                    ? 'bg-amber-50 border-amber-200 text-amber-600'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-600'
                }`}
              >
                {statusModal.nextStatus === 'Inactive' ? <MdPauseCircleOutline /> : <MdPlayCircleOutline />}
              </div>
              <h3 className="text-sm font-bold text-slate-900">
                {statusModal.nextStatus === 'Inactive' ? 'Suspend Examiner?' : 'Reactivate Examiner?'}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to change{' '}
                <strong className="text-slate-800">{statusModal.examiner.full_name}</strong>&apos;s status to{' '}
                <strong className="text-slate-800">{statusModal.nextStatus}</strong>?
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setStatusModal({ open: false, examiner: null, nextStatus: '' })}
                disabled={saving}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeToggleStatus}
                disabled={saving}
                className={`px-4 py-1.5 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                  statusModal.nextStatus === 'Inactive'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {saving ? 'Updating...' : statusModal.nextStatus === 'Inactive' ? 'Suspend' : 'Reactivate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. DELETE CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteModal.open && deleteModal.examiner && (
        <div className="fixed inset-0 z-[270] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl mb-3">
                <MdDeleteOutline />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Delete Examiner Permanently?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                This will permanently remove{' '}
                <strong className="text-slate-800">{deleteModal.examiner.full_name}</strong> and clear all their duty
                allocations. This action cannot be undone.
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteModal({ open: false, examiner: null })}
                disabled={saving}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeDeleteExaminer}
                disabled={saving}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {saving ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXAMINER CERTIFICATE STUDIO MODAL */}
      <ExaminerCertificateStudio
        isOpen={certificateStudioOpen}
        onClose={() => {
          setCertificateStudioOpen(false);
          setSelectedCertificateExaminer(null);
        }}
        examiner={selectedCertificateExaminer}
        allExaminers={examiners}
        session={session}
        onToast={showToast}
      />
                {/* ========================================================================= */}
      {/* INVITATION DISPATCH MODAL (WHATSAPP & EMAIL WITH LIVE PREVIEW & EDITABLE VARIABLES) */}
      {/* ========================================================================= */}
      {dispatchModal.open && dispatchModal.examiner && (() => {
        const selectedDuty = (dispatchModal.duties || []).find(d => d.id === dispatchModal.selectedDutyId) || dispatchModal.duties?.[0] || null;
        const examDateFormatted = dispatchModal.var3_date || '29 Nov 2026';
        const reportingTimeFormatted = dispatchModal.var4_time || '10:00 AM';

        return (
          <div className="fixed inset-0 z-[280] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-auto">
              {/* Header */}
              <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-xl text-emerald-400 border border-white/10">
                    <FaWhatsapp />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-white">Send Examiner Appointment Invitation</h3>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                        Template 46808 (Utility)
                      </span>
                    </div>
                    <p className="text-xs text-slate-300">
                      Examiner: <strong className="text-white">{dispatchModal.examiner.full_name}</strong> • Session 2026
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDispatchModal(prev => ({ ...prev, open: false }))}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <MdClose className="text-xl" />
                </button>
              </div>

              {/* Body: Two Column Grid */}
              <div className="p-5 sm:p-6 overflow-y-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50/50">
                {/* Left Column: Controls (Col 7) */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Channel Toggle */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2">
                      Select Dispatch Channel
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setDispatchModal(prev => ({ ...prev, channel: 'whatsapp' }))}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                          dispatchModal.channel === 'whatsapp'
                            ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <FaWhatsapp className="text-base" /> WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => setDispatchModal(prev => ({ ...prev, channel: 'email' }))}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                          dispatchModal.channel === 'email'
                            ? 'bg-sky-600 text-white shadow-sm ring-2 ring-sky-500/30'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <MdEmail className="text-base" /> Email
                      </button>
                      <button
                        type="button"
                        onClick={() => setDispatchModal(prev => ({ ...prev, channel: 'both' }))}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                          dispatchModal.channel === 'both'
                            ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-500/30'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="text-sm">⚡</span> Both
                      </button>
                    </div>
                  </div>

                  {/* Multi-Centre Duty Selector */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Assigned Exam Centre Duty
                      </label>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {dispatchModal.duties.length} Centre(s) Assigned
                      </span>
                    </div>

                    {dispatchModal.duties.length === 0 ? (
                      <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-800 text-xs">
                        ⚠️ No exam centre duties currently allocated to this examiner. You can still customize variables below to send the invitation.
                      </div>
                    ) : (
                      <>
                        <select
                          value={dispatchModal.selectedDutyId || ''}
                          onChange={(e) => handleSelectDuty(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        >
                          {dispatchModal.duties.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.center_name || d.school_name || 'Exam Centre'} — {d.exam_date ? new Date(d.exam_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : 'TBD'} ({d.start_time ? String(d.start_time).substring(0, 5) : '10:00 AM'})
                            </option>
                          ))}
                        </select>

                        {selectedDuty && (
                          <div className="mt-2.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 text-xs space-y-1">
                            <div className="flex items-center justify-between text-slate-800 font-semibold">
                              <span>📍 {selectedDuty.center_name || selectedDuty.school_name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                                Code: {selectedDuty.center_code || selectedDuty.school_code || 'N/A'}
                              </span>
                            </div>
                            <div className="text-slate-500 text-[11px]">
                              Venue: {selectedDuty.venue_name || selectedDuty.center_address || selectedDuty.city || 'Designated Premises'}
                            </div>
                            <div className="flex items-center gap-3 text-slate-600 text-[11px] pt-1 border-t border-slate-200">
                              <span>📅 {examDateFormatted}</span>
                              <span>⏰ Reporting: {reportingTimeFormatted}</span>
                              {selectedDuty.total_examees > 0 && (
                                <span>👥 {selectedDuty.total_examees} Candidates</span>
                              )}
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* EDITABLE TEMPLATE VARIABLES SECTION */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <MdEdit className="text-blue-600 text-sm" />
                        <span>Template Message Variables (Editable)</span>
                      </label>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-semibold">
                        Live Preview Sync
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          Variable {'{{1}}'}: Examiner Name
                        </label>
                        <input
                          type="text"
                          value={dispatchModal.var1_name || ''}
                          onChange={(e) => setDispatchModal(prev => ({ ...prev, var1_name: e.target.value }))}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                          placeholder="Examiner Full Name"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          Variable {'{{2}}'}: Exam Centre & Venue
                        </label>
                        <input
                          type="text"
                          value={dispatchModal.var2_centre || ''}
                          onChange={(e) => setDispatchModal(prev => ({ ...prev, var2_centre: e.target.value }))}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                          placeholder="Centre Name, City"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          Variable {'{{3}}'}: Exam Date
                        </label>
                        <input
                          type="text"
                          value={dispatchModal.var3_date || ''}
                          onChange={(e) => setDispatchModal(prev => ({ ...prev, var3_date: e.target.value }))}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                          placeholder="e.g. 29 Nov 2026"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">
                          Variable {'{{4}}'}: Reporting Time
                        </label>
                        <input
                          type="text"
                          value={dispatchModal.var4_time || ''}
                          onChange={(e) => setDispatchModal(prev => ({ ...prev, var4_time: e.target.value }))}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
                          placeholder="e.g. 10:00 AM"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Recipient Contact Details */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-3">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Recipient Contact Details
                    </label>

                    {(dispatchModal.channel === 'whatsapp' || dispatchModal.channel === 'both') && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          WhatsApp Mobile Number
                        </label>
                        <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500">
                          <span className="px-2.5 py-2 bg-slate-100 text-slate-500 text-xs font-bold border-r border-slate-300">
                            +91
                          </span>
                          <input
                            type="text"
                            maxLength={10}
                            placeholder="10-digit mobile number"
                            value={dispatchModal.recipientPhone}
                            onChange={(e) => setDispatchModal(prev => ({ ...prev, recipientPhone: e.target.value.replace(/\D/g, '') }))}
                            className="flex-1 px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {(dispatchModal.channel === 'email' || dispatchModal.channel === 'both') && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Email Address
                        </label>
                        <div className="flex items-center rounded-lg border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-sky-500">
                          <span className="px-2.5 py-2 bg-slate-100 text-slate-500 text-base border-r border-slate-300">
                            <MdEmail />
                          </span>
                          <input
                            type="email"
                            placeholder="examiner@example.com"
                            value={dispatchModal.recipientEmail}
                            onChange={(e) => setDispatchModal(prev => ({ ...prev, recipientEmail: e.target.value }))}
                            className="flex-1 px-3 py-2 text-xs font-semibold text-slate-800 outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Document Attachment (PDF) Configuration */}
                  <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                        <MdOutlineAttachFile className="text-blue-600 text-sm" />
                        <span>Document Attachment (PDF)</span>
                      </label>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                        WhatsApp Header Document
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setDispatchModal(prev => ({ ...prev, attachmentMode: 'auto' }))}
                        className={`p-2.5 rounded-lg border text-left transition-all ${
                          dispatchModal.attachmentMode === 'auto'
                            ? 'bg-blue-50 border-blue-400 text-blue-900 font-bold ring-2 ring-blue-500/20'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-[11.5px] font-bold">⚡ Auto-Generate Official Letter</div>
                        <div className="text-[10px] font-normal text-slate-500 mt-0.5">With CFAC seal, venue & date</div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDispatchModal(prev => ({ ...prev, attachmentMode: 'custom' }))}
                        className={`p-2.5 rounded-lg border text-left transition-all ${
                          dispatchModal.attachmentMode === 'custom'
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-bold ring-2 ring-indigo-500/20'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        <div className="text-[11.5px] font-bold">📤 Upload Custom PDF</div>
                        <div className="text-[10px] font-normal text-slate-500 mt-0.5">Attach signed / scanned PDF</div>
                      </button>
                    </div>

                    {dispatchModal.attachmentMode === 'auto' ? (
                      <div className="flex items-center justify-between p-2.5 bg-blue-50/70 border border-blue-200 rounded-lg text-xs">
                        <div className="flex items-center gap-2 text-blue-900 font-medium truncate">
                          <MdOutlineAttachFile className="text-base text-blue-600 shrink-0" />
                          <span className="truncate">CFAC_Appointment_Letter.pdf (Official System Draft)</span>
                        </div>
                        <a
                          href={`https://cfac.in/api/exam-ops/examiners/${dispatchModal.examiner.id}/appointment-letter?duty_id=${dispatchModal.selectedDutyId || ''}&var1=${encodeURIComponent(dispatchModal.var1_name || '')}&var2=${encodeURIComponent(dispatchModal.var2_centre || '')}&var3=${encodeURIComponent(dispatchModal.var3_date || '')}&var4=${encodeURIComponent(dispatchModal.var4_time || '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 bg-white hover:bg-blue-100 text-blue-700 font-bold rounded-md border border-blue-300 text-[11px] whitespace-nowrap transition-colors"
                        >
                          👁 Preview PDF
                        </a>
                      </div>
                    ) : (
                      <div className="p-2.5 bg-indigo-50/70 border border-indigo-200 rounded-lg text-xs space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-indigo-100 text-indigo-700 font-bold rounded-md border border-indigo-300 text-[11px] cursor-pointer shadow-xs transition-colors">
                            <MdUploadFile className="text-sm" />
                            <span>
                              {dispatchModal.uploadingPdf 
                                ? 'Syncing PDF...' 
                                : (dispatchModal.customPdfName ? 'Change PDF File' : 'Choose PDF File')}
                            </span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={handleLetterFileUpload}
                              className="hidden"
                            />
                          </label>

                          {(dispatchModal.customPdfLocalUrl || dispatchModal.customPdfUrl) && (
                            <div className="flex items-center gap-2">
                              <a
                                href={dispatchModal.customPdfLocalUrl || dispatchModal.customPdfUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-700 font-bold rounded-md border border-indigo-300 text-[11px] transition-colors flex items-center gap-1"
                              >
                                👁 View Attached PDF
                              </a>
                              <button
                                type="button"
                                onClick={() => {
                                  if (dispatchModal.customPdfLocalUrl) {
                                    try { URL.revokeObjectURL(dispatchModal.customPdfLocalUrl); } catch (e) {}
                                  }
                                  setDispatchModal(prev => ({
                                    ...prev,
                                    customPdfUrl: null,
                                    customPdfBlob: null,
                                    customPdfLocalUrl: null,
                                    customPdfName: '',
                                    customPdfSize: '',
                                    uploadingPdf: false
                                  }));
                                }}
                                className="text-slate-400 hover:text-red-500 font-bold text-xs p-1"
                                title="Remove attached PDF"
                              >
                                ✕
                              </button>
                            </div>
                          )}
                        </div>

                        {dispatchModal.customPdfName ? (
                          <div className="text-[11px] text-emerald-700 font-semibold flex items-center justify-between gap-1 bg-emerald-50/80 px-2.5 py-1.5 rounded border border-emerald-200">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="text-emerald-600 font-bold">✔</span>
                              <span className="truncate">Attached: <strong>{dispatchModal.customPdfName}</strong></span>
                              {dispatchModal.customPdfSize && (
                                <span className="text-[10px] text-emerald-600 font-normal">({dispatchModal.customPdfSize})</span>
                              )}
                            </div>
                            {dispatchModal.uploadingPdf && (
                              <span className="text-[10px] text-amber-600 font-normal shrink-0 animate-pulse">Syncing...</span>
                            )}
                          </div>
                        ) : (
                          <div className="text-[10px] text-indigo-600">
                            Select a signed appointment letter or circular PDF from your computer to attach.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Live Interactive Preview (Col 5) */}
                <div className="lg:col-span-5 flex flex-col">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span>Live Message Preview</span>
                    <span className="text-[10px] text-slate-400 font-normal">What examiner receives</span>
                  </div>

                  {dispatchModal.channel === 'whatsapp' || dispatchModal.channel === 'both' ? (
                    /* WhatsApp Simulation Bubble */
                    <div className="bg-[#efeae2] border border-slate-300 rounded-2xl p-3 flex-1 flex flex-col shadow-inner justify-between min-h-[460px] overflow-hidden">
                      {/* WA Header */}
                      <div className="bg-[#075e54] text-white px-3 py-2 rounded-xl flex items-center gap-2 text-xs mb-2.5 shadow-sm shrink-0">
                        <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center font-bold text-[10px]">
                          C
                        </div>
                        <div className="flex-1 leading-tight">
                          <div className="font-bold flex items-center gap-1">
                            Contemporary Foundation
                            <span className="text-[10px] text-emerald-300">✔</span>
                          </div>
                          <div className="text-[9px] text-emerald-100">+1 555-849-5486 • Verified Business</div>
                        </div>
                      </div>

                      {/* Chat Bubble with Smooth Scroll */}
                      <div className="overflow-y-auto max-h-[420px] pr-1 space-y-2">
                        <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-200 text-xs text-slate-800 space-y-2.5 max-w-full">
                          {/* PDF Attachment Header Card */}
                          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-lg bg-red-100 text-red-600 flex items-center justify-center font-bold text-xs shrink-0">
                              PDF
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-slate-800 truncate text-[11px]">
                                {dispatchModal.attachmentMode === 'custom' && dispatchModal.customPdfName 
                                  ? dispatchModal.customPdfName 
                                  : `CFAC_Appointment_Letter_${(dispatchModal.var1_name || 'Examiner').replace(/\s+/g, '_')}.pdf`}
                              </div>
                              <div className="text-[10px] text-slate-500">Official Letter Document • 1 Page</div>
                            </div>
                          </div>

                          {/* Full Body Message with populated variables */}
                          <div className="space-y-2 text-[11.5px] leading-relaxed text-slate-800">
                            <div>
                              Dear <strong className="text-slate-900 bg-amber-100/70 px-1 rounded">{dispatchModal.var1_name || 'Examiner'}</strong>,
                            </div>
                            <p className="text-slate-700 text-[11px] leading-relaxed">
                              You have been invited and appointed as an External Examiner for the upcoming CFAC Annual Art & Craft Examination 2026.
                            </p>
                            <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 space-y-1 font-medium text-[11px]">
                              <div>
                                📋 Exam Centre: <strong className="text-slate-900 bg-amber-100/70 px-1 rounded">{dispatchModal.var2_centre || 'Exam Centre'}</strong>
                              </div>
                              <div>
                                📅 Date: <strong className="text-slate-900 bg-amber-100/70 px-1 rounded">{dispatchModal.var3_date || 'Date TBD'}</strong>
                              </div>
                              <div>
                                ⏰ Reporting Time: <strong className="text-slate-900 bg-amber-100/70 px-1 rounded">{dispatchModal.var4_time || '10:00 AM'}</strong>
                              </div>
                            </div>
                            <p className="text-slate-600 text-[11px]">
                              Please find your official appointment letter attached above.
                            </p>
                            <p className="text-slate-600 text-[11px]">
                              Thank you for your valuable contribution.
                            </p>
                            <div className="text-[10px] text-slate-400 font-semibold pt-0.5">
                              CFAC Examination Cell
                            </div>
                          </div>

                          {/* Quick Reply Interactive Buttons (Template 46808) */}
                          <div className="space-y-1.5 pt-2 border-t border-slate-100">
                            <div className="w-full py-1.5 px-3 bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold rounded-lg text-center text-[11px] flex items-center justify-center gap-1.5">
                              <span>↩</span> Confirm Availability
                            </div>
                            <div className="w-full py-1.5 px-3 bg-slate-100 border border-slate-200 text-slate-600 font-semibold rounded-lg text-center text-[11px] flex items-center justify-center gap-1.5">
                              <span>↩</span> Unable to Attend
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-500 text-center mt-2 shrink-0">
                        Fast2SMS WhatsApp API • Template ID: 46808
                      </div>
                    </div>
                  ) : (
                    /* Email Simulation Card */
                    <div className="bg-white border border-slate-300 rounded-2xl p-4 flex-1 flex flex-col shadow-inner justify-between min-h-[460px]">
                      <div>
                        <div className="border-b border-slate-200 pb-2.5 mb-2.5 text-xs space-y-1">
                          <div className="text-slate-500">
                            <strong className="text-slate-700">Subject:</strong> Official Appointment as External Examiner - CFAC Annual Examination 2026 [{dispatchModal.var2_centre}]
                          </div>
                          <div className="text-slate-500">
                            <strong className="text-slate-700">To:</strong> {dispatchModal.recipientEmail || 'examiner@example.com'}
                          </div>
                          <div className="text-blue-700 font-medium flex items-center gap-1 pt-1 text-[11px]">
                            <MdOutlineAttachFile /> {dispatchModal.attachmentMode === 'custom' && dispatchModal.customPdfName ? dispatchModal.customPdfName : `CFAC_Appointment_Letter_${(dispatchModal.var1_name || 'Examiner').replace(/\s+/g, '_')}.pdf`}
                          </div>
                        </div>

                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                          <div className="font-bold text-slate-900">
                            Dear {dispatchModal.var1_name || 'Examiner'},
                          </div>
                          <p className="text-slate-600 leading-relaxed text-[11px]">
                            Greetings from CFAC Central Examination Board. You have been appointed as External Examiner for the Annual Art & Craft Examination 2026 at <strong>{dispatchModal.var2_centre}</strong> on <strong>{dispatchModal.var3_date}</strong>.
                          </p>
                          <div className="p-2 bg-white rounded border border-slate-200 text-[10.5px] space-y-0.5">
                            <div>• <strong>Centre:</strong> {dispatchModal.var2_centre}</div>
                            <div>• <strong>Reporting:</strong> {dispatchModal.var4_time}</div>
                          </div>
                        </div>
                      </div>

                      <div className="text-[10px] text-slate-400 text-center mt-2">
                        Official CFAC Email • Direct SMTP Dispatch
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 sm:px-6 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
                <button
                  type="button"
                  onClick={() => setDispatchModal(prev => ({ ...prev, open: false }))}
                  disabled={dispatchModal.sending}
                  className="px-4 py-2 bg-white hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-bold transition-colors"
                >
                  Cancel
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSendInvitation}
                    disabled={dispatchModal.sending || dispatchModal.loadingDuties || dispatchModal.uploadingPdf}
                    className={`px-5 py-2 rounded-lg text-xs font-bold text-white transition-all shadow flex items-center gap-2 disabled:opacity-50 ${
                      dispatchModal.channel === 'whatsapp'
                        ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/30'
                        : dispatchModal.channel === 'email'
                        ? 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/30'
                        : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/30'
                    }`}
                  >
                    {dispatchModal.sending ? (
                      <>
                        <MdRefresh className="animate-spin text-sm" /> Dispatching...
                      </>
                    ) : (
                      <>
                        {dispatchModal.channel === 'whatsapp' && <FaWhatsapp className="text-sm" />}
                        {dispatchModal.channel === 'email' && <MdEmail className="text-sm" />}
                        {dispatchModal.channel === 'both' && <span>⚡</span>}
                        {dispatchModal.channel === 'whatsapp'
                          ? 'Send via WhatsApp'
                          : dispatchModal.channel === 'email'
                          ? 'Send via Email'
                          : 'Send Both (WhatsApp & Email)'}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}