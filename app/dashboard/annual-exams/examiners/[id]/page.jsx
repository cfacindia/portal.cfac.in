"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ExaminerCertificateStudio from '../../components/ExaminerCertificateStudio';
import { FaWhatsapp } from 'react-icons/fa';
import {
  MdArrowBack,
  MdOutlineBadge,
  MdPayment,
  MdWorkspacePremium,
  MdSchool,
  MdEventNote,
  MdCheckCircle,
  MdOutlineSupervisorAccount,
  MdPhone,
  MdEmail,
  MdLocationOn,
  MdWorkOutline,
  MdDescription,
  MdSave,
  MdSend,
  MdRefresh,
  MdClose,
  MdWarningAmber,
  MdPeople,
  MdChatBubbleOutline,
  MdApartment,
  MdDeleteOutline,
  MdEdit,
  MdOutlineAttachFile,
  MdUploadFile
} from 'react-icons/md';

const API_BASE = (process.env.NEXT_PUBLIC_CFAC_API || 'https://cfac.in/api').replace(/\/+$/, '');
const API_BASE_URL = API_BASE.replace(/\/api$/i, '');

const getPhotoUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  return `${API_BASE}/${url.replace(/^\/+/, '').replace(/^api\//, '')}`;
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

export default function ExaminerProfile() {
  const params = useParams();
  const router = useRouter();

  const [examiner, setExaminer] = useState(null);
  const [duties, setDuties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'ledger' | 'timeline'
  const [ledgerFilter, setLedgerFilter] = useState('all'); // 'all' | 'pending' | 'paid'
  const [toast, setToast] = useState(null);
  const [checkingTrackId, setCheckingTrackId] = useState(null);
  const [deliveryStatusMap, setDeliveryStatusMap] = useState({});
  const [certificateStudioOpen, setCertificateStudioOpen] = useState(false);
  const [session, setSession] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('cfac_selected_session') || '2026';
    }
    return '2026';
  });

  const [adminName, setAdminName] = useState("Admin");
  const [honorariumInputs, setHonorariumInputs] = useState({});
  const [updatingDuty, setUpdatingDuty] = useState(null);
  const [payConfirmModal, setPayConfirmModal] = useState({ open: false, duty: null, amount: 0 });
  const [removeDutyModal, setRemoveDutyModal] = useState({ open: false, duty: null, deleting: false });
  
  // WhatsApp / Email Invitation Dispatch State
  const [dispatchModal, setDispatchModal] = useState({
    open: false,
    channel: 'whatsapp',
    selectedDutyId: null,
    recipientPhone: '',
    recipientEmail: '',
    sending: false,
    attachmentMode: 'auto',
    customPdfUrl: null,
    customPdfName: '',
    uploadingPdf: false
  });
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchProfileData = async (isBackgroundSync = false, silentToast = false) => {
    if (isBackgroundSync) setSyncing(true);
    else setLoading(true);

    try {
      const res = await fetch(
        `${API_BASE}/exam-ops/examiners/${params.id}?session=${encodeURIComponent(session)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) throw new Error("Profile not found");

      const data = await res.json();
      setExaminer(data.examiner);
      setDuties(data.duties || []);

      const initialInputs = {};
      (data.duties || []).forEach((duty) => {
        const parsedAmount = parseFloat(duty.honorarium_amount);
        initialInputs[duty.id] = Number.isFinite(parsedAmount) && parsedAmount > 0 ? String(parsedAmount) : '';
      });
      setHonorariumInputs(initialInputs);

      if (isBackgroundSync && !silentToast) showToast("Profile data synced.");
    } catch (err) {
      console.error("Failed to fetch examiner:", err);
      if (!isBackgroundSync) setExaminer(null);
      else showToast("Could not sync latest data.", "error");
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    const currentUser = JSON.parse(localStorage.getItem('cfac_user') || '{}');
    setAdminName(currentUser.name || currentUser.full_name || 'Admin');
    if (params.id) fetchProfileData(false);
  }, [params.id]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && payConfirmModal.open) {
        setPayConfirmModal({ open: false, duty: null, amount: 0 });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [payConfirmModal.open]);

  const handleHonorariumChange = (dutyId, value) => {
    setHonorariumInputs((prev) => ({ ...prev, [dutyId]: value }));
  };

  // --- SPLIT SAVE VS. PAY LOGIC ---
  const handleUpdateLedger = async (dutyOrId, actionType) => {
    const dutyId = typeof dutyOrId === 'object' && dutyOrId !== null ? dutyOrId.id : dutyOrId;
    if (!dutyId) {
      showToast('Invalid duty record.', 'error');
      return;
    }

    const targetDuty =
      typeof dutyOrId === 'object' && dutyOrId !== null
        ? dutyOrId
        : duties.find((d) => d.id === dutyId);
    const allocationIds =
      Array.isArray(targetDuty?.allocation_ids) && targetDuty.allocation_ids.length > 0
        ? targetDuty.allocation_ids
        : [dutyId];

    const rawInput = honorariumInputs[dutyId];
    let amount = 0;
    if (rawInput !== undefined && rawInput !== null && String(rawInput).trim() !== '') {
      const parsed = Number(rawInput);
      if (!Number.isFinite(parsed) || parsed < 0) {
        showToast('Please enter a valid non-negative honorarium amount.', 'error');
        return;
      }
      amount = Math.round(parsed * 100) / 100;
    }

    const targetStatus = actionType === 'Pay' ? 'Paid' : 'Pending';
    setUpdatingDuty(dutyId);

    try {
      const res = await fetch(`${API_BASE}/exam-ops/duties/${dutyId}/honorarium`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          honorarium_amount: amount,
          honorarium_status: targetStatus,
          allocation_ids: allocationIds
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to update ledger");

      setPayConfirmModal({ open: false, duty: null, amount: 0 });
      await fetchProfileData(true, true);
      showToast(
        actionType === 'Pay'
          ? `Honorarium of ₹${amount.toLocaleString('en-IN')} finalized.`
          : amount > 0
          ? `Honorarium of ₹${amount.toLocaleString('en-IN')} saved to pending ledger.`
          : 'Pending honorarium cleared to ₹0.'
      );
    } catch (err) {
      showToast(`Error: ${err.message}`, "error");
    } finally {
      setUpdatingDuty(null);
    }
  };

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
      return null;
    } catch (err) {
      return null;
    }
  };

  const openDispatchModal = (ex, defaultChannel = 'whatsapp', dutyId = null) => {
    const rawPhone = ex?.whatsapp || ex?.phone || '';
    const cleanPhone = cleanIndianMobile(rawPhone);
    const chosenDuty = dutyId ? (duties || []).find(d => d.id === dutyId) : (duties?.[0] || null);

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
    
    setDispatchModal({
      open: true,
      channel: defaultChannel,
      selectedDutyId: chosenDuty?.id || (duties?.[0]?.id || null),
      recipientPhone: cleanPhone,
      recipientEmail: ex?.email || '',
      sending: false,
      attachmentMode: 'auto',
      customPdfUrl: null,
      customPdfName: '',
      uploadingPdf: false,
      var1_name: ex?.full_name || '',
      var2_centre: centreText,
      var3_date: dateText,
      var4_time: timeText
    });
  };

  const handleSelectDuty = (dutyId) => {
    const chosenDuty = (duties || []).find(d => d.id === Number(dutyId));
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

  const handleLetterFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      showToast('Please select a valid PDF file.', 'error');
      return;
    }

    setDispatchModal(prev => ({ ...prev, uploadingPdf: true }));

    try {
      // 1. Primary: dedicated examiner letter upload endpoint
      let uploadedUrl = null;
      try {
        const formData = new FormData();
        formData.append('letter_file', file);
        const res = await fetch('https://cfac.in/api/exam-ops/examiners/upload-letter', {
          method: 'POST',
          body: formData
        });
        if (res.ok) {
          const data = await res.json();
          if (data.file_url) uploadedUrl = data.file_url;
        }
      } catch (uploadErr) {
        console.warn("Dedicated letter upload failed, falling back to PHP upload:", uploadErr);
      }

      // 2. Fallback: PHP file upload
      if (!uploadedUrl) {
        uploadedUrl = await uploadFileViaPHP(file);
        if (uploadedUrl && !uploadedUrl.startsWith('http')) {
          uploadedUrl = `https://cfac.in/api${uploadedUrl}`;
        }
      }

      if (uploadedUrl) {
        setDispatchModal(prev => ({
          ...prev,
          customPdfUrl: uploadedUrl,
          customPdfName: file.name,
          attachmentMode: 'custom',
          uploadingPdf: false
        }));
        showToast('Custom invitation PDF attached successfully!');
      } else {
        showToast('Failed to upload PDF. Please check connection and try again.', 'error');
        setDispatchModal(prev => ({ ...prev, uploadingPdf: false }));
      }
    } catch (err) {
      console.error('File upload error', err);
      showToast('Error uploading PDF. Please try again.', 'error');
      setDispatchModal(prev => ({ ...prev, uploadingPdf: false }));
    }
  };

  const handleSendInvitation = async () => {
    if (!examiner) return;

    if ((dispatchModal.channel === 'whatsapp' || dispatchModal.channel === 'both') && !dispatchModal.recipientPhone) {
      showToast('Please enter a valid WhatsApp mobile number', 'error');
      return;
    }
    if ((dispatchModal.channel === 'email' || dispatchModal.channel === 'both') && !dispatchModal.recipientEmail) {
      showToast('Please enter an email address', 'error');
      return;
    }

    setDispatchModal(prev => ({ ...prev, sending: true }));

    try {
      const res = await fetch(`${API_BASE_URL}/api/exam-ops/examiners/${params.id}/send-invitation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: dispatchModal.channel,
          duty_id: dispatchModal.selectedDutyId,
          custom_phone: dispatchModal.recipientPhone,
          custom_email: dispatchModal.recipientEmail,
          adminName: adminName || 'Admin',
          custom_pdf_url: dispatchModal.attachmentMode === 'custom' ? dispatchModal.customPdfUrl : null,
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
        fetchProfileData(true);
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

    const handleRemoveDuty = async () => {
    if (!removeDutyModal.duty) return;
    setRemoveDutyModal((prev) => ({ ...prev, deleting: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/api/exam-ops/examiners/${params.id}/duties/${removeDutyModal.duty.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        showToast('Duty removed from examiner profile.');
        setRemoveDutyModal({ open: false, duty: null, deleting: false });
        await fetchProfileData(true);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || 'Failed to remove duty.', 'error');
        setRemoveDutyModal((prev) => ({ ...prev, deleting: false }));
      }
    } catch (err) {
      showToast('Network error while removing duty.', 'error');
      setRemoveDutyModal((prev) => ({ ...prev, deleting: false }));
    }
  };

  // --- ADD TIMELINE NOTE ---
  const handleAddNote = async () => {
    if (!newNote.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/exam-ops/examiners/${params.id}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: newNote.trim(),
          date: new Date().toISOString(),
          adminName
        })
      });

      if (!res.ok) throw new Error("Failed to save note");

      setNewNote('');
      await fetchProfileData(true);
      showToast("Conversation note added.");
    } catch (err) {
      showToast("Failed to save conversation.", "error");
    } finally {
      setSavingNote(false);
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

  // Derived Data
  const totalPending = useMemo(
    () =>
      duties.reduce(
        (acc, curr) => (curr.honorarium_status !== 'Paid' ? acc + Number(curr.honorarium_amount || 0) : acc),
        0
      ),
    [duties]
  );

  const totalPaid = useMemo(
    () =>
      duties.reduce(
        (acc, curr) => (curr.honorarium_status === 'Paid' ? acc + Number(curr.honorarium_amount || 0) : acc),
        0
      ),
    [duties]
  );

  const pendingDutiesCount = useMemo(
    () => duties.filter((d) => d.honorarium_status !== 'Paid').length,
    [duties]
  );

  const paidDutiesCount = useMemo(
    () => duties.filter((d) => d.honorarium_status === 'Paid').length,
    [duties]
  );

  const filteredDuties = useMemo(() => {
    if (ledgerFilter === 'pending') return duties.filter((d) => d.honorarium_status !== 'Paid');
    if (ledgerFilter === 'paid') return duties.filter((d) => d.honorarium_status === 'Paid');
    return duties;
  }, [duties, ledgerFilter]);

  const parsedQuals = useMemo(() => {
    if (!examiner?.qualifications) return [];
    try {
      const parsed = JSON.parse(examiner.qualifications);
      if (Array.isArray(parsed)) return parsed;
      return [{ type: 'General', detail: String(examiner.qualifications) }];
    } catch (e) {
      return [{ type: 'General', detail: examiner.qualifications }];
    }
  }, [examiner]);

  // LOADING SKELETON
  if (loading) {
    return (
      <div className="flex flex-col h-full font-sans bg-[#f8fafc] absolute inset-0 overflow-hidden">
        <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 animate-pulse">
            <div className="w-8 h-8 rounded-lg bg-slate-200" />
            <div className="space-y-1.5">
              <div className="h-4 w-40 bg-slate-200 rounded" />
              <div className="h-2.5 w-24 bg-slate-100 rounded" />
            </div>
          </div>
          <div className="flex items-center gap-2 animate-pulse">
            <div className="h-8 w-24 bg-slate-100 rounded-lg" />
            <div className="h-8 w-20 bg-slate-100 rounded-lg" />
          </div>
        </div>

        <div className="flex-1 p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
          <div className="lg:col-span-4 space-y-4">
            <div className="h-72 bg-white rounded-xl border border-slate-200" />
            <div className="h-44 bg-white rounded-xl border border-slate-200" />
          </div>
          <div className="lg:col-span-8 space-y-4">
            <div className="h-10 bg-white rounded-xl border border-slate-200" />
            <div className="h-56 bg-white rounded-xl border border-slate-200" />
            <div className="h-48 bg-white rounded-xl border border-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  // NOT FOUND STATE
  if (!examiner) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center h-full bg-[#f8fafc] absolute inset-0 p-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm max-w-md w-full text-center">
          <div className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-2xl mx-auto mb-3">
            <MdWarningAmber />
          </div>
          <h2 className="text-base font-bold text-slate-900">Examiner Not Found</h2>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            The requested examiner profile does not exist or may have been removed from the roster.
          </p>
          <button
            type="button"
            onClick={() => router.back()}
            className="mt-5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Return to Roster
          </button>
        </div>
      </div>
    );
  }

  const conversations = examiner.operations_data?.conversations || [];
  const isInactive = examiner.status === 'Inactive';
  const photo = getPhotoUrl(examiner.photo_url);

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
      <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.back()}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 transition-colors shrink-0"
            title="Back to Examiner Roster"
          >
            <MdArrowBack className="text-lg" />
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 tracking-tight truncate">{examiner.full_name}</h1>
              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                CFAC-EXM-{String(examiner.id).padStart(4, '0')}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border shrink-0 ${
                  isInactive
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isInactive ? 'bg-red-500' : 'bg-emerald-500'}`} />
                {examiner.status || 'Active'}
              </span>
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Official examiner dossier, duty allocations, and honorarium ledger.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {examiner.id_document_url && (
            <a
              href={getPhotoUrl(examiner.id_document_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-semibold transition-colors"
            >
              <MdOutlineBadge className="text-sm" /> View KYC
            </a>
          )}

          <button
            type="button"
            onClick={() => setCertificateStudioOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-semibold transition-colors shadow-xs"
          >
            <MdWorkspacePremium className="text-sm text-amber-600" /> Certificate
          </button>

          <button
            type="button"
            onClick={() => openDispatchModal(examiner, 'whatsapp')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors shadow-xs"
            title="Send WhatsApp Invitation to Examiner"
          >
            <FaWhatsapp className="text-sm text-emerald-600" /> Send WhatsApp
          </button>

          <button
            type="button"
            onClick={() => openDispatchModal(examiner, 'email')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-xs font-semibold transition-colors shadow-xs"
            title="Send Email Invitation to Examiner"
          >
            <MdEmail className="text-sm text-sky-600" /> Send Email
          </button>

          <button
            type="button"
            onClick={() => fetchProfileData(true)}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/40 text-xs font-semibold transition-colors disabled:opacity-50"
            title="Sync latest profile data"
          >
            <MdRefresh className={`text-sm ${syncing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Sync</span>
          </button>
        </div>
      </div>

      {/* EDGE-TO-EDGE TWO-COLUMN WORKSPACE */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT SIDEBAR: PROFILE SUMMARY & HONORARIUM METRICS */}
          <div className="lg:col-span-4 xl:col-span-3 space-y-4 lg:sticky lg:top-0">
            {/* ID Card */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
              <div className="h-16 bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 border-b border-slate-200/80" />

              <div className="px-5 pb-4 flex flex-col items-center text-center">
                <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-md flex items-center justify-center -mt-10 mb-2.5 overflow-hidden">
                  {photo ? (
                    <img
                      src={photo}
                      alt={examiner.full_name}
                      className={`w-full h-full object-cover ${isInactive ? 'grayscale' : ''}`}
                    />
                  ) : (
                    <div className="w-full h-full bg-blue-50 text-blue-600 flex items-center justify-center">
                      <MdOutlineSupervisorAccount className="text-3xl" />
                    </div>
                  )}
                </div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">{examiner.full_name}</h2>
                {examiner.father_name && (
                  <p className="text-xs text-slate-500 mt-0.5">S/o / D/o {examiner.father_name}</p>
                )}
              </div>

              <div className="border-t border-slate-100 p-4 space-y-3 bg-slate-50/50 text-xs">
                <div className="flex items-start gap-2.5">
                  <MdPhone className="text-slate-400 text-base shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone</p>
                    <p className="font-mono font-semibold text-slate-800">{examiner.phone || 'Not Provided'}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MdEmail className="text-slate-400 text-base shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email</p>
                    <p className="font-semibold text-slate-800 truncate" title={examiner.email}>
                      {examiner.email || 'Not Provided'}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MdLocationOn className="text-slate-400 text-base shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Address</p>
                    <p className="font-medium text-slate-700 leading-snug">{examiner.address || 'Not Provided'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Honorarium Overview */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <MdPayment className="text-blue-600 text-sm" /> Honorarium Summary
                </h3>
                <span className="text-[11px] font-semibold text-slate-500">
                  {duties.length} {duties.length === 1 ? 'Duty' : 'Duties'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-amber-50/70 p-3 rounded-lg border border-amber-200/80">
                  <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">Pending</p>
                  <p className="text-lg font-bold text-amber-800 mt-0.5 tabular-nums">
                    ₹{totalPending.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="bg-emerald-50/70 p-3 rounded-lg border border-emerald-200/80">
                  <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Cleared</p>
                  <p className="text-lg font-bold text-emerald-800 mt-0.5 tabular-nums">
                    ₹{totalPaid.toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT WORKSPACE: NAVIGATION TABS & CONTENT */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-4">
            {/* Segmented Tab Bar */}
            <div className="bg-white p-1.5 rounded-xl border border-slate-200 flex items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'overview'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                Profile Overview
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('ledger')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                  activeTab === 'ledger'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>Duty Ledger & Honorariums</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                    activeTab === 'ledger'
                      ? 'bg-white/20 text-white'
                      : pendingDutiesCount > 0
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {duties.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('timeline')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                  activeTab === 'timeline'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>Timeline & Notes</span>
                {conversations.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      activeTab === 'timeline' ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {conversations.length}
                  </span>
                )}
              </button>
            </div>

            {/* ================= TAB 1: PROFILE OVERVIEW ================= */}
            {activeTab === 'overview' && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Personal Identification */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
                    <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Personal Identification
                    </h3>
                  </div>
                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/70">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Father&apos;s Name</p>
                      <p className="text-xs font-bold text-slate-800 mt-1">
                        {examiner.father_name || 'Not Provided'}
                      </p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200/70">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">WhatsApp Number</p>
                      <p className="text-xs font-mono font-bold text-slate-800 mt-1">
                        {examiner.whatsapp || 'Not Provided'}
                      </p>
                    </div>
                    <div className="sm:col-span-2 bg-slate-50 rounded-lg p-3 border border-slate-200/70">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Specialized Details & Notes
                      </p>
                      <p className="text-xs font-medium text-slate-700 leading-relaxed mt-1">
                        {examiner.other_details || 'No additional specialized details provided.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Background & Qualifications */}
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                  <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2">
                    <MdWorkOutline className="text-blue-600 text-base" />
                    <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Background & Qualifications
                    </h3>
                  </div>
                  <div className="p-4">
                    {parsedQuals.length > 0 ? (
                      <div className="space-y-2">
                        {parsedQuals.map((q, i) => (
                          <div
                            key={i}
                            className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/40"
                          >
                            <span
                              className={`shrink-0 w-24 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide text-center border ${
                                q.type === 'Experience'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : q.type === 'Certification'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-blue-50 text-blue-700 border-blue-200'
                              }`}
                            >
                              {q.type || 'General'}
                            </span>
                            <p className="text-xs font-semibold text-slate-800">{q.detail}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-6 text-center border border-dashed border-slate-200 rounded-lg bg-slate-50 text-xs text-slate-400 font-medium">
                        No professional qualifications listed.
                      </div>
                    )}
                  </div>
                </div>

                {/* Internal Office Remarks */}
                {examiner.remarks && (
                  <div className="bg-amber-50/60 rounded-xl border border-amber-200 overflow-hidden shadow-2xs">
                    <div className="px-4 py-2.5 border-b border-amber-200/70 bg-amber-100/50 flex items-center gap-2">
                      <MdDescription className="text-amber-700 text-base" />
                      <h3 className="text-[11px] font-bold text-amber-900 uppercase tracking-wider">
                        Internal Office Remarks
                      </h3>
                    </div>
                    <div className="p-4">
                      <p className="text-xs font-medium text-amber-950 leading-relaxed whitespace-pre-wrap">
                        {examiner.remarks}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB 2: DUTY LEDGER & HONORARIUMS ================= */}
            {activeTab === 'ledger' && (
              <div className="space-y-3 animate-in fade-in duration-150">
                {/* Ledger Filter Bar */}
                <div className="bg-white px-4 py-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-xs font-bold text-slate-800">Allocation & Honorarium Ledger</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Set pending honorarium amounts or finalize cleared disbursements.
                    </p>
                  </div>

                  <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                    <button
                      type="button"
                      onClick={() => setLedgerFilter('all')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        ledgerFilter === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      All ({duties.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLedgerFilter('pending')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        ledgerFilter === 'pending'
                          ? 'bg-amber-100 text-amber-800'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Pending ({pendingDutiesCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLedgerFilter('paid')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                        ledgerFilter === 'paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Cleared ({paidDutiesCount})
                    </button>
                  </div>
                </div>

                {/* Duty Cards List */}
                {filteredDuties.length === 0 ? (
                  <div className="py-12 text-center bg-white border border-dashed border-slate-300 rounded-xl">
                    <MdSchool className="text-3xl text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-500">
                      {duties.length === 0
                        ? 'No exam centres assigned to this examiner yet.'
                        : 'No duties match the selected filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {filteredDuties.map((duty) => {
                      const isPaid = duty.honorarium_status === 'Paid';
                      const dateString = duty.exam_date
                        ? new Date(duty.exam_date).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })
                        : 'Date TBD';
                      const parsedInputAmount = parseFloat(honorariumInputs[duty.id]);
                      const currentInputAmount =
                        Number.isFinite(parsedInputAmount) && parsedInputAmount >= 0
                          ? Math.round(parsedInputAmount * 100) / 100
                          : 0;

                      return (
                        <div
                          key={duty.id}
                          className={`bg-white rounded-xl border p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative overflow-hidden transition-colors ${
                            isPaid ? 'border-emerald-200' : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {isPaid && <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />}

                          {/* Centre Info */}
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${
                                  isPaid
                                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                    : 'bg-blue-50 text-blue-600 border-blue-200'
                                }`}
                              >
                                <MdApartment className="text-sm" />
                              </div>
                              <h4
                                className="font-bold text-slate-900 text-sm truncate"
                                title={duty.center_name || duty.school_name}
                              >
                                {duty.center_name || duty.school_name || 'Exam Centre'}
                              </h4>
                              <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                {duty.center_code || duty.school_code}
                              </span>
                              {duty.participating_schools && duty.participating_schools.length > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                                  <MdSchool className="text-xs" /> {duty.participating_schools.length} Schools Grouped
                                </span>
                              )}
                              {duty.total_examees > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                                  <MdPeople className="text-xs" /> {duty.total_examees} Examees
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2.5 flex-wrap text-xs text-slate-500 pl-9">
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                                <MdEventNote className="text-slate-400 text-sm" /> {dateString}
                              </span>
                              {duty.venue_name && <span className="truncate">• {duty.venue_name}</span>}
                              {duty.city && <span className="text-slate-400">({duty.city})</span>}
                            </div>

                            {duty.participating_schools && duty.participating_schools.length > 0 && (
                              <div className="pl-9 pt-1">
                                <div className="max-h-[60px] overflow-y-auto flex flex-wrap gap-1">
                                  {duty.participating_schools.map((schName, i) => (
                                    <span
                                      key={i}
                                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium truncate max-w-[170px]"
                                      title={schName}
                                    >
                                      {schName}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Honorarium Action Controls */}
                          <div className="w-full md:w-auto shrink-0 flex items-center justify-end border-t md:border-t-0 border-slate-100 pt-3 md:pt-0">
                            {isPaid ? (
                              <div className="flex items-center gap-2">
                                <div className="flex items-center gap-2.5 bg-emerald-50 px-3.5 py-2 rounded-lg border border-emerald-200">
                                  <div className="text-right">
                                    <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider leading-none">
                                      Cleared
                                    </p>
                                    <p className="text-sm font-bold text-emerald-800 mt-0.5 tabular-nums">
                                      ₹{Number(duty.honorarium_amount || 0).toLocaleString('en-IN')}
                                    </p>
                                  </div>
                                  <MdCheckCircle className="text-emerald-600 text-xl shrink-0" />
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openDispatchModal(examiner, 'whatsapp', duty.id)}
                                  className="h-9 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0"
                                  title="Send WhatsApp Invitation for this Centre"
                                >
                                  <FaWhatsapp className="text-base text-emerald-600" />
                                  <span>WhatsApp</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRemoveDutyModal({ open: true, duty, deleting: false })}
                                  className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors shrink-0"
                                  title="Remove duty from this examiner"
                                >
                                  <MdDeleteOutline className="text-base" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 w-full md:w-auto">
                                <div className="relative flex-1 md:w-28">
                                  <span className="absolute inset-y-0 left-2.5 flex items-center text-slate-400 font-bold text-xs pointer-events-none">
                                    ₹
                                  </span>
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    value={honorariumInputs[duty.id] !== undefined ? honorariumInputs[duty.id] : ''}
                                    onChange={(e) => handleHonorariumChange(duty.id, e.target.value)}
                                    placeholder="0"
                                    className="w-full h-9 pl-6 pr-2.5 text-xs font-bold border border-slate-200 rounded-lg text-slate-900 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                                  />
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedger(duty.id, 'Save')}
                                  disabled={updatingDuty === duty.id}
                                  className="h-9 px-2.5 bg-white hover:bg-slate-100 text-slate-600 hover:text-blue-600 border border-slate-200 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 inline-flex items-center gap-1"
                                  title="Save pending honorarium amount"
                                >
                                  <MdSave className="text-base" />
                                  <span className="hidden sm:inline">{updatingDuty === duty.id ? 'Saving...' : 'Save'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const rawVal = honorariumInputs[duty.id];
                                    if (rawVal !== undefined && rawVal !== '' && (!Number.isFinite(Number(rawVal)) || Number(rawVal) < 0)) {
                                      showToast('Please enter a valid non-negative honorarium amount.', 'error');
                                      return;
                                    }
                                    setPayConfirmModal({
                                      open: true,
                                      duty,
                                      amount: currentInputAmount
                                    });
                                  }}
                                  disabled={updatingDuty === duty.id}
                                  className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap"
                                >
                                  {updatingDuty === duty.id ? 'Saving...' : 'Mark Paid'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setRemoveDutyModal({ open: true, duty, deleting: false })}
                                  className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-slate-200 transition-colors shrink-0"
                                  title="Remove duty from this examiner"
                                >
                                  <MdDeleteOutline className="text-base" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================= TAB 3: TIMELINE & NOTES ================= */}
            {activeTab === 'timeline' && (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col animate-in fade-in duration-150">
                <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
                  <h3 className="text-xs font-bold text-slate-800">Conversations & Remarks Log</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Internal record of phone calls, availability updates, and remarks with this examiner.
                  </p>
                </div>

                <div className="p-4 space-y-2.5 bg-slate-50/40 max-h-[420px] overflow-y-auto">
                  {conversations.length === 0 ? (
                    <div className="py-12 text-center flex flex-col items-center justify-center text-slate-400">
                      <MdChatBubbleOutline className="text-3xl text-slate-300 mb-2" />
                      <p className="text-xs font-semibold text-slate-500">No conversations recorded yet.</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Type a note below to add the first entry.</p>
                    </div>
                  ) : (
                    conversations.map((conv, idx) => {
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
                              {new Date(conv.date).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short'
                              })}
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
                    })
                  )}
                </div>

                <div className="p-3.5 border-t border-slate-200 bg-white flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Type a conversation note or call summary..."
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                    className="flex-1 text-xs font-medium border border-slate-200 rounded-lg px-3.5 py-2 bg-slate-50 focus:bg-white focus:border-blue-500 outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={handleAddNote}
                    disabled={!newNote.trim() || savingNote}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
                  >
                    <MdSend className="text-sm" />
                    <span>{savingNote ? 'Saving...' : 'Save'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* FINALIZE HONORARIUM PAYMENT CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {payConfirmModal.open && payConfirmModal.duty && (
        <div
          className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setPayConfirmModal({ open: false, duty: null, amount: 0 })}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center text-xl mb-3">
                <MdCheckCircle />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Finalize Honorarium Payout?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Confirm marking{' '}
                <strong className="text-slate-900">₹{payConfirmModal.amount.toLocaleString('en-IN')}</strong> as{' '}
                <strong className="text-emerald-700">Paid</strong> for{' '}
                <strong className="text-slate-800">
                  {payConfirmModal.duty.center_name || payConfirmModal.duty.school_name}
                </strong>
                .
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayConfirmModal({ open: false, duty: null, amount: 0 })}
                disabled={updatingDuty === payConfirmModal.duty.id}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleUpdateLedger(payConfirmModal.duty.id, 'Pay')}
                disabled={updatingDuty === payConfirmModal.duty.id}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {updatingDuty === payConfirmModal.duty.id ? 'Finalizing...' : 'Confirm & Mark Paid'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* REMOVE DUTY CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {removeDutyModal.open && removeDutyModal.duty && (
        <div
          className="fixed inset-0 z-[260] bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setRemoveDutyModal({ open: false, duty: null, deleting: false })}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-xl mb-3">
                <MdDeleteOutline />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Remove Duty Allocation?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to remove duty for{' '}
                <strong className="text-slate-800">
                  {removeDutyModal.duty.center_name || removeDutyModal.duty.school_name}
                </strong>{' '}
                from <strong className="text-slate-900">{examiner?.full_name}</strong>? This will unlink the examiner from this duty entirely.
              </p>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveDutyModal({ open: false, duty: null, deleting: false })}
                disabled={removeDutyModal.deleting}
                className="px-3.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRemoveDuty}
                disabled={removeDutyModal.deleting}
                className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {removeDutyModal.deleting ? 'Removing...' : 'Confirm Remove'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* EXAMINER CERTIFICATE STUDIO MODAL */}
            {/* ========================================================================= */}
      {/* INVITATION DISPATCH MODAL (WHATSAPP & EMAIL WITH LIVE PREVIEW & EDITABLE VARIABLES) */}
      {/* ========================================================================= */}
      {dispatchModal.open && examiner && (() => {
        const selectedDuty = (duties || []).find(d => d.id === dispatchModal.selectedDutyId) || duties?.[0] || null;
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
                      Examiner: <strong className="text-white">{examiner.full_name}</strong> • Session 2026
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
                        {duties.length} Centre(s) Assigned
                      </span>
                    </div>

                    {duties.length === 0 ? (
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
                          {duties.map(d => (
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
                          href={`https://cfac.in/api/exam-ops/examiners/${examiner.id}/appointment-letter?duty_id=${dispatchModal.selectedDutyId || ''}&var1=${encodeURIComponent(dispatchModal.var1_name || '')}&var2=${encodeURIComponent(dispatchModal.var2_centre || '')}&var3=${encodeURIComponent(dispatchModal.var3_date || '')}&var4=${encodeURIComponent(dispatchModal.var4_time || '')}`}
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
                            <span>{dispatchModal.uploadingPdf ? 'Attaching...' : 'Choose PDF File'}</span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf"
                              onChange={handleLetterFileUpload}
                              className="hidden"
                              disabled={dispatchModal.uploadingPdf}
                            />
                          </label>

                          {dispatchModal.customPdfUrl && (
                            <a
                              href={dispatchModal.customPdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 bg-white hover:bg-indigo-100 text-indigo-700 font-bold rounded-md border border-indigo-300 text-[11px] transition-colors"
                            >
                              👁 View Attached PDF
                            </a>
                          )}
                        </div>

                        {dispatchModal.customPdfUrl ? (
                          <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                            <span>✔</span> Attached: <strong className="truncate">{dispatchModal.customPdfName}</strong>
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
                          <div className="text-[9px] text-emerald-100">+1 555-327-9339 • Verified Business</div>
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

      <ExaminerCertificateStudio
        isOpen={certificateStudioOpen}
        onClose={() => setCertificateStudioOpen(false)}
        examiner={examiner}
        allExaminers={examiner ? [examiner] : []}
        session={session}
        onToast={showToast}
      />
    </div>
  );
}