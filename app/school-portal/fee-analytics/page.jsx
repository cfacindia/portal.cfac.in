"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    FaClipboardList, FaEdit, FaEye, FaLock, FaTrashAlt, FaPaperclip, FaSave, 
    FaExclamationCircle, FaStar, FaMoneyBillWave, FaInfoCircle,
    FaChartBar, FaSearch, FaFileExcel, FaFilePdf, FaGraduationCap, FaFileInvoice, FaEnvelope,
    FaWhatsapp, FaTimes, FaHourglassHalf, FaExclamationTriangle,
    FaBell, FaRobot, FaCalendarAlt, FaClock, FaCheck, FaCheckSquare, FaSquare, FaPaperPlane, FaPlay, FaPause, FaSyncAlt, FaShieldAlt,
    FaCheckCircle
} from 'react-icons/fa';
import { 
    getSchoolWhatsAppStatus, 
    sendOfficialWhatsAppFeeReminder, 
    sendOfficialWhatsAppNotice 
} from '../whatsapp/novamsgClient';

export default function SchoolFeeAnalytics() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState('2026');

  // Analytics State
  const [reportViewMode, setReportViewMode] = useState('Transactions');
  const [reportTimeFilter, setReportTimeFilter] = useState('All');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [reportCourseFilter, setReportCourseFilter] = useState('All');
  const [reportModeFilter, setReportModeFilter] = useState('All'); 
  const [reportStudentStatus, setReportStudentStatus] = useState('Active');
  const [reportSort, setReportSort] = useState('Recent');
  const [selectedStudentStatement, setSelectedStudentStatement] = useState(null);
  
  const [activeModalTab, setActiveModalTab] = useState('Ledger');
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [newTimeline, setNewTimeline] = useState({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
  const [isSubmittingTimeline, setIsSubmittingTimeline] = useState(false);
  const [editTimelineId, setEditTimelineId] = useState(null);
  
  // --- NEW: EMAIL REMINDER STATE ---
  const [sendingReminder, setSendingReminder] = useState(null);

  const handleSendReminder = async (reg_no) => {
      if (!window.confirm("Send an automated payment reminder email to this student?")) return;
      setSendingReminder(reg_no);
      try {
          const res = await fetch(`https://cfac.in/api/students/send-fee-reminder`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ registration_no: reg_no })
          });
          const data = await res.json();
          if (res.ok) alert("Reminder email sent successfully!");
          else alert(data.error || "Failed to send reminder.");
      } catch (e) {
          alert("Network error.");
      } finally {
          setSendingReminder(null);
      }
  };

  // --- WHATSAPP REMINDER STATE & HANDLERS ---
  const [waModal, setWaModal] = useState({
      isOpen: false,
      student: null,
      phone: '',
      messageType: 'fee',
      customMessage: '',
      loadingInvoices: false,
      feeBreakdown: { totalAmount: 0, baseAmount: 0, accruedLateFine: 0, potentialLateFine: 0, hasOverdue: false, nearestDueDate: '', overdueMonths: [], pendingCount: 0, pendingInvoices: [] },
      copied: false,
      isSending: false,
      sendSuccess: null,
      sendError: null,
      gatewayStatus: { isConnected: false, phone: '', balance: 0, loaded: false }
  });

  const [bulkPreviewModal, setBulkPreviewModal] = useState({
      isOpen: false,
      channel: 'whatsapp',
      sampleStudent: null,
      gatewayStatus: { isConnected: false, phone: '', balance: 0, loaded: false }
  });

  // Auto-healer: deduplicate identical month invoices for the same student within the same session
  // Prioritizes Paid/Processing over Pending duplicates
  const deduplicateInvoices = (invList) => {
      if (!Array.isArray(invList)) return [];
      const dedupMap = {};
      invList.forEach(inv => {
          const sKey = inv.session_name || '2026';
          const mKey = inv.due_date ? String(inv.due_date).substring(0, 7) : 'all';
          const k = `${inv.student_id || inv.registration_no}_${sKey}_${inv.fee_category}_${mKey}`;
          if (!dedupMap[k] || inv.status !== 'Pending') {
              dedupMap[k] = inv;
          }
      });
      return Object.values(dedupMap);
  };

  const calculateFeeDetails = (studentInvoices) => {
      const cleanList = deduplicateInvoices(studentInvoices || []);
      const pending = cleanList.filter(i => i.status === 'Pending');
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      let totalAmount = 0;
      let baseAmount = 0;
      let accruedLateFine = 0;
      let potentialLateFine = 0;
      let hasOverdue = false;
      let nearestDueDate = '';
      const overdueMonths = [];

      pending.forEach(inv => {
          const currentTotal = parseFloat(inv.amount) || 0;
          const originalAmt = inv.original_amount ? parseFloat(inv.original_amount) : null;
          totalAmount += currentTotal;

          const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true || inv.is_late_fee_applied === '1';
          const penaltyUnit = parseFloat(inv.late_fee_amount) || 0;
          const penaltyCycles = parseInt(inv.penalty_count) || 1;
          
          let invPenalty = 0;
          if (isLateFeeApplied) {
              if (originalAmt !== null && currentTotal > originalAmt) {
                  invPenalty = currentTotal - originalAmt;
              } else {
                  invPenalty = penaltyUnit * penaltyCycles;
              }
              accruedLateFine += invPenalty;
              baseAmount += (originalAmt !== null ? originalAmt : (currentTotal - invPenalty));
          } else {
              baseAmount += (originalAmt !== null ? originalAmt : currentTotal);
              if (penaltyUnit > 0) {
                  potentialLateFine += penaltyUnit;
              }
          }

          if (inv.due_date) {
              const dueDate = new Date(inv.due_date);
              dueDate.setHours(0, 0, 0, 0);
              if (today > dueDate) {
                  hasOverdue = true;
                  overdueMonths.push(inv.fee_category);
              }
              if (!nearestDueDate || dueDate < new Date(nearestDueDate)) {
                  nearestDueDate = inv.due_date;
              }
          }
      });

      return {
          totalAmount,
          baseAmount: Math.max(0, totalAmount - accruedLateFine),
          accruedLateFine,
          potentialLateFine,
          hasOverdue,
          nearestDueDate,
          overdueMonths,
          pendingCount: pending.length,
          pendingInvoices: pending
      };
  };

  const buildSmartMessage = (type, student, feeData) => {
      const schoolName = school?.name || 'Our Institute';
      const studentName = student?.name || 'Student';
      const regNo = student?.reg_no || student?.registration_no || '';
      const course = student?.course || student?.class_grade || 'General';

      if (type === 'fee') {
          if (!feeData || feeData.pendingCount === 0) {
              return `Dear Parent,\n\nGreetings from ${schoolName}.\n\nThis is to inform you that all fee records for ${studentName}${regNo ? ` (${regNo})` : ''} - Course: ${course} are up-to-date with zero pending dues.\n\nThank you for your timely payments!\n\nWarm regards,\n${schoolName}`;
          }

          const pendingMonths = feeData.pendingInvoices.map(i => i.fee_category).join(', ');
          let fineText = '';

          if (feeData.accruedLateFine > 0 && feeData.potentialLateFine > 0) {
              fineText = `\n⚠️ Late Fine Incurred: ₹${feeData.accruedLateFine.toLocaleString('en-IN')} (Already included in total amount).\n⏳ Additional Notice: Overdue dues will attract further late fine of ₹${feeData.potentialLateFine.toLocaleString('en-IN')} if not cleared immediately.`;
          } else if (feeData.accruedLateFine > 0) {
              fineText = `\n⚠️ Late Fine Incurred: ₹${feeData.accruedLateFine.toLocaleString('en-IN')} (Already included in total payable amount).`;
          } else if (feeData.hasOverdue && feeData.potentialLateFine > 0) {
              fineText = `\n⏳ Overdue Alert: Payment is overdue! A late fine of ₹${feeData.potentialLateFine.toLocaleString('en-IN')} will apply if not cleared immediately.`;
          } else if (feeData.nearestDueDate) {
              const formattedDate = new Date(feeData.nearestDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
              fineText = `\n📅 Due Date: Please clear on or before ${formattedDate} to avoid late fines.`;
          }

          return `Dear Parent,\n\nGreetings from ${schoolName}.\n\nThis is an official fee payment reminder for ${studentName}${regNo ? ` (${regNo})` : ''} - Course: ${course}.\n\n📌 Pending Months (${feeData.pendingCount}): ${pendingMonths}\n💵 Total Payable Amount: ₹${feeData.totalAmount.toLocaleString('en-IN')}${fineText}\n\nKindly clear the pending tuition fees at your earliest convenience to maintain an uninterrupted student record.\n\nThank you,\n${schoolName}`;
      } else if (type === 'notice') {
          return `Dear Parent,\n\nGreetings from ${schoolName}.\n\nImportant announcement regarding ${studentName}${regNo ? ` (${regNo})` : ''} - Course: ${course}:\n\nClasses and practical workshops are proceeding as scheduled. Please ensure regular attendance and practice.\n\nFor any queries, feel free to reply to this message.\n\nWarm regards,\n${schoolName}`;
      } else if (type === 'schedule') {
          return `Dear Parent,\n\nGreetings from ${schoolName}.\n\nNotice regarding the upcoming academic assessment/exam for ${studentName}${regNo ? ` (${regNo})` : ''} - Course: ${course}.\n\nPlease ensure your ward reviews the lesson plan and arrives on time with the required art materials.\n\nBest wishes,\n${schoolName}`;
      }
      return '';
  };

  const handleOpenWhatsAppModal = async (student) => {
      const regNo = student.reg_no || student.registration_no;
      let phone = (
          student.contact_phone || 
          student.phone || 
          student.guardian_phone || 
          student.mobile || 
          student.contact_number || 
          student.whatsapp_number || 
          ''
      ).replace(/\D/g, '');

      // Check if invoices for student are in memory
      let stuInvoices = invoices.filter(i => (i.registration_no === regNo));

      // If phone is missing from student object, search invoices for phone
      if (!phone && stuInvoices.length > 0) {
          const invWithPhone = stuInvoices.find(i => i.contact_phone || i.phone || i.guardian_phone || i.mobile);
          if (invWithPhone) {
              phone = (invWithPhone.contact_phone || invWithPhone.phone || invWithPhone.guardian_phone || invWithPhone.mobile || '').replace(/\D/g, '');
          }
      }

      const feeData = calculateFeeDetails(stuInvoices);
      const msg = buildSmartMessage('fee', student, feeData);

      setWaModal({
          isOpen: true,
          student,
          phone,
          messageType: 'fee',
          customMessage: msg,
          loadingInvoices: stuInvoices.length === 0,
          feeBreakdown: feeData,
          copied: false,
          isSending: false,
          sendSuccess: null,
          sendError: null,
          gatewayStatus: { isConnected: false, phone: '', balance: 0, loaded: false }
      });

      // Concurrently fetch school's live WhatsApp gateway status & wallet balance
      if (school?.code) {
          getSchoolWhatsAppStatus(school.code).then(gw => {
              setWaModal(prev => ({
                  ...prev,
                  gatewayStatus: {
                      isConnected: gw.isConnected,
                      phone: gw.phone,
                      balance: gw.balance,
                      loaded: true
                  }
              }));
          }).catch(() => {});
      }

      // If no invoices were cached for this student, do a quick live fetch
      if (stuInvoices.length === 0 && regNo) {
          try {
              const res = await fetch(`https://cfac.in/api/invoices/${regNo}`);
              if (res.ok) {
                  const fetchedInvs = await res.json();
                  const freshFeeData = calculateFeeDetails(fetchedInvs);
                  const freshMsg = buildSmartMessage('fee', student, freshFeeData);
                  setWaModal(prev => ({
                      ...prev,
                      loadingInvoices: false,
                      feeBreakdown: freshFeeData,
                      customMessage: freshMsg
                  }));
              }
          } catch(e) {
              setWaModal(prev => ({ ...prev, loadingInvoices: false }));
          }
      }
  };

  const handleWaTypeChange = (type) => {
      if (!waModal.student) return;
      const msg = buildSmartMessage(type, waModal.student, waModal.feeBreakdown);
      setWaModal(prev => ({
          ...prev,
          messageType: type,
          customMessage: msg
      }));
  };

  const handleSendWaDirect = () => {
      if (!waModal.phone) {
          alert("No phone number registered for this student/parent.");
          return;
      }
      let clean = waModal.phone;
      if (clean.length === 10) clean = '91' + clean;
      const encoded = encodeURIComponent(waModal.customMessage);
      window.open(`https://wa.me/${clean}?text=${encoded}`, '_blank');
  };

  const handleCopyWaText = () => {
      navigator.clipboard.writeText(waModal.customMessage);
      setWaModal(prev => ({ ...prev, copied: true }));
      setTimeout(() => setWaModal(prev => ({ ...prev, copied: false })), 2500);
  };

  const handleSendOfficialWa = async () => {
      if (!waModal.student) return;
      setWaModal(prev => ({ ...prev, isSending: true, sendError: null, sendSuccess: null }));

      try {
          let res;
          if (waModal.messageType === 'fee') {
              res = await sendOfficialWhatsAppFeeReminder({
                  schoolCode: school?.code,
                  schoolName: school?.name,
                  phone: waModal.phone,
                  student: {
                      ...waModal.student,
                      overridePhone: waModal.phone,
                      phone: waModal.phone
                  },
                  feeBreakdown: waModal.feeBreakdown
              });
          } else {
              res = await sendOfficialWhatsAppNotice({
                  schoolCode: school?.code,
                  phone: waModal.phone,
                  student: {
                      ...waModal.student,
                      overridePhone: waModal.phone,
                      phone: waModal.phone
                  },
                  type: waModal.messageType,
                  customMessage: waModal.customMessage
              });
          }

          if (res.success) {
              setWaModal(prev => ({
                  ...prev,
                  isSending: false,
                  sendSuccess: `Official notice delivered to ${res.recipient || ('+91' + waModal.phone)} (Ref: ${res.wamId || 'Delivered'})`,
                  sendError: null
              }));
              if (typeof res.data?.newBalance === 'number') {
                  setWaModal(prev => ({
                      ...prev,
                      gatewayStatus: { ...(prev.gatewayStatus || {}), balance: res.data.newBalance }
                  }));
              }
          } else {
              setWaModal(prev => ({
                  ...prev,
                  isSending: false,
                  sendError: res.error || 'Failed to deliver message via WhatsApp Gateway.'
              }));
          }
      } catch (err) {
          setWaModal(prev => ({
              ...prev,
              isSending: false,
              sendError: err.message || 'Network error occurred while sending.'
          }));
      }
  };

  const handleOpenBulkWhatsAppPreview = () => {
      const selectedStudents = dueStudentsData.filter(s => bulkSelectedIds.has(s.reg_no));
      if (selectedStudents.length === 0) {
          alert("Please select at least one student recipient.");
          return;
      }
      const sample = selectedStudents.find(s => s.hasValidPhone) || selectedStudents[0];
      setBulkPreviewModal({
          isOpen: true,
          channel: 'whatsapp',
          sampleStudent: sample,
          gatewayStatus: waModal.gatewayStatus || { isConnected: false, phone: '', balance: 0, loaded: false }
      });
      if (school?.code) {
          getSchoolWhatsAppStatus(school.code).then(gw => {
              setBulkPreviewModal(prev => ({
                  ...prev,
                  gatewayStatus: {
                      isConnected: gw.isConnected,
                      phone: gw.phone,
                      balance: gw.balance,
                      loaded: true
                  }
              }));
          }).catch(() => {});
      }
  };

  // --- BULK REMINDERS & AUTOMATION STATE ---
  const [bulkMode, setBulkMode] = useState('campaign'); // 'campaign' | 'automation'
  const [bulkSelectedIds, setBulkSelectedIds] = useState(new Set());
  const [bulkCourseFilter, setBulkCourseFilter] = useState('All');
  const [bulkOverdueOnly, setBulkOverdueOnly] = useState(false);
  const [bulkSearchQuery, setBulkSearchQuery] = useState('');
  const [bulkCustomNote, setBulkCustomNote] = useState('');
  const [bulkPage, setBulkPage] = useState(1);
  const [bulkPageSize, setBulkPageSize] = useState(50); // 25, 50, 100, 250, 'all'
  const isDispatchPausedRef = useRef(false);
  const initializedSelection = useRef(false);

  // Automation Config State
  const [automationConfig, setAutomationConfig] = useState({
      enabled: false,
      scheduleDay: 5,
      scheduleTime: '10:00',
      targetAudience: 'all_dues', // 'all_dues' | 'overdue_only'
      includeLateFineWarning: true,
      customNote: '',
      lastRunDate: null
  });
  const [savingAutomation, setSavingAutomation] = useState(false);
  const [automationSavedToast, setAutomationSavedToast] = useState(false);

  // Bulk Dispatch Modal & Progress State
  const [dispatchModal, setDispatchModal] = useState({
      isOpen: false,
      channel: 'whatsapp', // 'whatsapp' | 'email'
      total: 0,
      current: 0,
      successCount: 0,
      skipCount: 0,
      failCount: 0,
      logs: [],
      isRunning: false,
      isCompleted: false
  });
  
  // Global Search State
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');

  // Infinite Scroll State
  const [visibleCount, setVisibleCount] = useState(30);
  const observerTarget = useRef(null);

  const getImageUrl = (url) => {
      if (!url) return null;
      if (url.startsWith('http')) return url;
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      return `https://cfac.in/api${cleanPath}`;
  };

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    if (parsedSchool.features_config?.fee_approvals?.show_reports === false) {
        window.location.href = '/school-portal';
        return;
    }
    
    setSchool(parsedSchool);
    const savedSession = localStorage.getItem('cfac_selected_session') || '2026';
    setSelectedSession(savedSession);

    fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
        .then(r => r.json())
        .then(liveSchool => {
            if (liveSchool) {
                let feat = liveSchool.features_config;
                if (typeof feat === 'string') {
                    try { feat = JSON.parse(feat); } catch(e){}
                }
                setSchool(prev => ({ ...(prev || parsedSchool), ...liveSchool, features_config: feat }));
            }
        })
        .catch(() => {});

    fetchInvoices(parsedSchool, savedSession);

    // Dynamic Academic Session Change Listener
    const handleSessionChange = (e) => {
        if (e.detail && e.detail.session) {
            setSelectedSession(e.detail.session);
            fetchInvoices(parsedSchool, e.detail.session);
        }
    };
    window.addEventListener('cfac_session_changed', handleSessionChange);
    return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
  }, []);

  const isWhatsAppEnabled = Boolean(
      school?.whatsapp_status === 'active' ||
      school?.features_config?.whatsapp_status === 'active' ||
      school?.features_config?.whatsapp_crm?.enabled === true
  );

  const fetchInvoices = async (currentSchool, targetSession) => {
    const sessionToFetch = targetSession || selectedSession || localStorage.getItem('cfac_selected_session') || '2026';
    const cacheKey = `cfac_inv_cache_${currentSchool.code}_${sessionToFetch}`;
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            const deduped = deduplicateInvoices(parsed);
            setInvoices(deduped.map(inv => ({...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'})));
            setLoading(false); 
        } catch(e) {}
    } else {
        setLoading(true);
    }

    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}?session=${encodeURIComponent(sessionToFetch)}&t=${Date.now()}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const deduped = deduplicateInvoices(rawInvoices);
          const cleanInvoices = deduped.map(inv => ({
              ...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
          
          try {
              sessionStorage.setItem(cacheKey, JSON.stringify(deduped));
          } catch (cacheErr) {
              console.warn("Storage quota exceeded. Bypassing cache for this session.");
          }
      }
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
      const observer = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
              setVisibleCount(prev => prev + 20); 
          }
      }, { rootMargin: '150px' });

      if (observerTarget.current) observer.observe(observerTarget.current);
      return () => observer.disconnect();
  }, [reportViewMode]);

  useEffect(() => {
      setVisibleCount(30);
  }, [reportViewMode, reportTimeFilter, customStartDate, customEndDate, reportCourseFilter, reportModeFilter, reportSort, reportStudentStatus, globalSearchQuery]);

  useEffect(() => {
      if (selectedStudentStatement) {
          document.body.style.overflow = 'hidden';
          fetchTimeline(selectedStudentStatement.reg_no); 
      } else {
          document.body.style.overflow = '';
          setActiveModalTab('Ledger');
          setTimeline([]);
          setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
          setEditTimelineId(null);
      }
      return () => { document.body.style.overflow = ''; };
  }, [selectedStudentStatement]);
  
  // --- ADD TIMELINE API FUNCTIONS ---
  const fetchTimeline = async (registration_no) => {
      setTimelineLoading(true);
      try {
          const res = await fetch(`https://cfac.in/api/timeline/${registration_no}`);
          if (res.ok) setTimeline(await res.json());
      } catch (e) { console.error(e); } finally { setTimelineLoading(false); }
  };

  const submitTimelineEntry = async (e) => {
      e.preventDefault();
      setIsSubmittingTimeline(true);
      
      const formData = new FormData();
      formData.append('registration_no', selectedStudentStatement.reg_no);
      formData.append('school_code', school.code);
      formData.append('category', newTimeline.category);
      formData.append('title', newTimeline.title);
      formData.append('message', newTimeline.message);
      formData.append('is_visible_to_student', newTimeline.is_visible_to_student);
      formData.append('created_by', 'School Administration');
      if (newTimeline.attachment) formData.append('attachment', newTimeline.attachment);

      try {
          const url = editTimelineId ? `https://cfac.in/api/timeline/${editTimelineId}` : 'https://cfac.in/api/timeline';
          const method = editTimelineId ? 'PUT' : 'POST';

          const res = await fetch(url, { method, body: formData });
          if (res.ok) {
              setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
              setEditTimelineId(null);
              fetchTimeline(selectedStudentStatement.reg_no);
          } else { alert("Failed to save entry."); }
      } catch (err) { alert("Network Error"); } finally { setIsSubmittingTimeline(false); }
  };

  const handleEditTimelineClick = (entry) => {
      setNewTimeline({
          title: entry.title,
          category: entry.category,
          message: entry.message,
          is_visible_to_student: entry.is_visible_to_student,
          attachment: null
      });
      setEditTimelineId(entry.id);
  };

  const toggleTimelineVisibility = async (id, currentStatus) => {
      try {
          const res = await fetch(`https://cfac.in/api/timeline/${id}/visibility`, { 
              method: 'PUT', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ is_visible_to_student: !currentStatus })
          });
          if (res.ok) fetchTimeline(selectedStudentStatement.reg_no);
      } catch (e) { alert("Failed to update visibility"); }
  };

  const deleteTimelineEntry = async (id) => {
      if (!window.confirm("Delete this timeline entry completely?")) return;
      try {
          const res = await fetch(`https://cfac.in/api/timeline/${id}`, { method: 'DELETE' });
          if (res.ok) {
              if (editTimelineId === id) {
                  setEditTimelineId(null);
                  setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
              }
              fetchTimeline(selectedStudentStatement.reg_no);
          }
      } catch (e) { alert("Failed to delete"); }
  };

  const getTimelineIcon = (category) => {
      switch(category) {
          case 'Warning': return <div className="text-red-500 bg-red-100 p-2 rounded-full"><FaExclamationCircle className="text-lg" /></div>;
          case 'Appreciation': return <div className="text-emerald-500 bg-emerald-100 p-2 rounded-full"><FaStar className="text-lg" /></div>;
          case 'Fee Reminder': return <div className="text-orange-500 bg-orange-100 p-2 rounded-full"><FaMoneyBillWave className="text-lg" /></div>;
          default: return <div className="text-blue-500 bg-blue-100 p-2 rounded-full"><FaInfoCircle className="text-lg" /></div>;
      }
  };
  
  const allCourses = useMemo(() => [...new Set(invoices.map(i => i.course_name).filter(Boolean))], [invoices]);

  const isCashPayment = (inv) => {
      if (!inv) return false;
      const transactionText = (inv.transaction_id || '').toLowerCase();
      const methodText = (inv.payment_method || '').toLowerCase();

      if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_')) return false;
      if (methodText === 'upi' || transactionText.includes('premium qr')) return false;
      if (transactionText === 'waived-academic' || methodText === 'waived-academic') return false;
      return true;
  };

  const getDisplayMethod = (inv) => {
      if (inv.status !== 'Paid') return '-';
      const transactionText = (inv.transaction_id || '').toLowerCase();
      const methodText = (inv.payment_method || '').toLowerCase();

      if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_')) return 'Online Gateway';
      if (methodText === 'upi' || transactionText.includes('premium qr')) return 'UPI';
      if (transactionText === 'waived-academic') return 'Waived';
      return 'Cash';
  };

  // --- NEW: DYNAMIC BREAKDOWN RENDERER ---
  const renderAmount = (inv) => {
      const currentTotal = parseFloat(inv.amount);
      const baseFee = parseFloat(inv.original_amount || inv.amount);
      const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
      
      if (isLateFeeApplied) {
          const penalty = currentTotal - baseFee;
          return (
              <div className="flex flex-col items-end">
                  <span className="text-[10px] text-red-500 bg-red-50 border border-red-100 px-1.5 py-0.5 rounded font-bold mb-1 shadow-sm">+ Fine: ₹{penalty.toLocaleString('en-IN')}</span>
                  <span className="font-black text-slate-900 text-base leading-none">₹{currentTotal.toLocaleString('en-IN')}</span>
                  {inv.concession_remarks && <span className="text-[8px] text-red-600 uppercase tracking-widest mt-1 text-right max-w-[150px] truncate" title={inv.concession_remarks}>{inv.concession_remarks}</span>}
              </div>
          );
      } else if (baseFee !== currentTotal) {
          return (
              <div className="flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 font-bold line-through mb-0.5">₹{baseFee.toLocaleString('en-IN')}</span>
                  <span className="font-black text-slate-900 text-base leading-none">₹{currentTotal.toLocaleString('en-IN')}</span>
                  {inv.concession_remarks && <span className="text-[8px] text-amber-600 uppercase tracking-widest mt-1 bg-amber-50 px-1.5 py-0.5 rounded text-right max-w-[150px] truncate" title={inv.concession_remarks}>{inv.concession_remarks}</span>}
              </div>
          );
      }
      return <span className="font-black text-slate-900 text-base">₹{currentTotal.toLocaleString('en-IN')}</span>;
  };

  const reportData = useMemo(() => {
      let data = [...invoices];

      if (globalSearchQuery.trim() !== '') {
          const query = globalSearchQuery.toLowerCase();
          data = data.filter(inv => 
              (inv.student_name && inv.student_name.toLowerCase().includes(query)) ||
              (inv.registration_no && inv.registration_no.toLowerCase().includes(query)) ||
              (inv.father_name && inv.father_name.toLowerCase().includes(query)) ||
              (inv.transaction_id && inv.transaction_id.toLowerCase().includes(query))
          );
      }

      if (reportStudentStatus === 'Active') {
          data = data.filter(inv => inv.enrollment_status !== 'Disabled' && inv.enrollment_status !== 'Dropped');
      } else if (reportStudentStatus === 'Disabled') {
          data = data.filter(inv => inv.enrollment_status === 'Disabled' || inv.enrollment_status === 'Dropped');
      }

      // LOCAL TIMEZONE DATE FIX
      if (reportTimeFilter !== 'All') {
          let start = new Date();
          let end = new Date();

          if (reportTimeFilter === 'Today') {
              start.setHours(0,0,0,0); end.setHours(23,59,59,999);
          } else if (reportTimeFilter === 'Week') {
              const day = start.getDay() || 7;
              start.setHours(0,0,0,0); start.setDate(start.getDate() - day + 1); end.setHours(23,59,59,999);
          } else if (reportTimeFilter === 'Month') {
              start.setDate(start.getDate() - 30);
          } else if (reportTimeFilter === 'Quarter') {
              start.setDate(start.getDate() - 90);
          } else if (reportTimeFilter === 'HalfYear') {
              start.setDate(start.getDate() - 180);
          } else if (reportTimeFilter === 'Year') {
              start.setDate(start.getDate() - 365);
          } else if (reportTimeFilter === 'Custom') {
              if (customStartDate) {
                  const [y, m, d] = customStartDate.split('-');
                  start = new Date(y, m - 1, d, 0, 0, 0, 0); 
              } else {
                  start = new Date('2000-01-01');
              }
              
              if (customEndDate) {
                  const [y, m, d] = customEndDate.split('-');
                  end = new Date(y, m - 1, d, 23, 59, 59, 999);
              } else {
                  end = new Date('2100-01-01');
                  end.setHours(23, 59, 59, 999);
              }
          }
          
          data = data.filter(inv => {
              const dateStr = inv.status === 'Paid' ? (inv.paid_on || inv.created_at) : (inv.due_date || inv.created_at);
              if (!dateStr) return true;
              const invDate = new Date(dateStr); 
              return invDate >= start && invDate <= end;
          });
      }

      if (reportCourseFilter !== 'All') data = data.filter(inv => inv.course_name === reportCourseFilter);

      if (reportModeFilter === 'Online') data = data.filter(inv => inv.status === 'Paid' && !isCashPayment(inv));
      else if (reportModeFilter === 'Cash') data = data.filter(inv => inv.status === 'Paid' && isCashPayment(inv));
      else if (reportModeFilter === 'Pending') data = data.filter(inv => inv.status === 'Pending' || inv.status === 'Processing');

      if (reportSort === 'Highest') data.sort((a, b) => parseFloat(b.amount) - parseFloat(a.amount));
      if (reportSort === 'Lowest') data.sort((a, b) => parseFloat(a.amount) - parseFloat(b.amount));
      if (reportSort === 'Recent') data.sort((a, b) => new Date(b.paid_on || b.due_date || 0) - new Date(a.paid_on || a.due_date || 0));

      return data;
  }, [invoices, reportTimeFilter, customStartDate, customEndDate, reportCourseFilter, reportModeFilter, reportSort, reportStudentStatus, globalSearchQuery]);

  const countUniqueTransactions = (invoicesArray) => {
      const uniqueIds = new Set();
      let standaloneCount = 0;
      
      invoicesArray.forEach(inv => {
          const txId = inv.transaction_id ? inv.transaction_id.trim() : '';
          if (txId !== '' && txId !== '-' && txId !== 'Verification Required') {
              uniqueIds.add(txId);
          } else {
              standaloneCount++;
          }
      });
      return uniqueIds.size + standaloneCount;
  };

  const stats = useMemo(() => {
      const paidData = reportData.filter(i => i.status === 'Paid');
      const unpaidData = reportData.filter(i => i.status !== 'Paid');
      const cashData = paidData.filter(i => isCashPayment(i));
      const onlineData = paidData.filter(i => !isCashPayment(i));

      return { 
          totalPaid: paidData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalUnpaid: unpaidData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalOnline: onlineData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalCash: cashData.reduce((sum, i) => sum + parseFloat(i.amount), 0), 
          totalPaidCount: countUniqueTransactions(paidData), 
          totalUnpaidCount: unpaidData.length, 
          totalCashCount: countUniqueTransactions(cashData), 
          totalOnlineCount: countUniqueTransactions(onlineData) 
      };
  }, [reportData]);

  const studentSummaries = useMemo(() => {
      const map = {};
      reportData.forEach(inv => {
          const invPhone = inv.contact_phone || inv.phone || inv.guardian_phone || inv.mobile || '';
          const sKey = inv.student_id ? `STU_${inv.student_id}` : (inv.registration_no || 'UNKNOWN');
          if (!map[sKey]) {
              map[sKey] = {
                  id: inv.student_id,
                  student_id: inv.student_id,
                  reg_no: inv.registration_no, 
                  name: inv.student_name, 
                  father: inv.father_name, 
                  course: inv.course_name,
                  phone: invPhone, 
                  contact_phone: invPhone,
                  email: inv.email,         
                  totalPaid: 0, onlinePaid: 0, cashPaid: 0, totalPending: 0,
                  paidInvs: [], onlineInvs: [], cashInvs: [], pendingCount: 0
              };
          } else if (!map[sKey].phone && invPhone) {
              map[sKey].phone = invPhone;
              map[sKey].contact_phone = invPhone;
          }

          const amt = parseFloat(inv.amount);
          if (inv.status === 'Paid') {
              map[sKey].totalPaid += amt;
              map[sKey].paidInvs.push(inv);
              
              if (isCashPayment(inv)) {
                  map[sKey].cashPaid += amt;
                  map[sKey].cashInvs.push(inv);
              } else {
                  map[sKey].onlinePaid += amt;
                  map[sKey].onlineInvs.push(inv);
              }
          } else {
              map[sKey].totalPending += amt;
              map[sKey].pendingCount += 1;
          }
      });
      
      const arr = Object.values(map).map(st => ({
          ...st,
          paidCount: st.paidInvs.length,
          onlineCount: st.onlineInvs.length,
          cashCount: st.cashInvs.length
      }));

      if (reportSort === 'Highest') arr.sort((a,b) => (b.totalPaid + b.totalPending) - (a.totalPaid + a.totalPending));
      if (reportSort === 'Lowest') arr.sort((a,b) => (a.totalPaid + a.totalPending) - (b.totalPaid + b.totalPending));
      return arr;
  }, [reportData, reportSort]);

  // --- AUTOMATION PERSISTENCE SYNC ---
  useEffect(() => {
    if (school) {
        let feat = school.features_config;
        if (typeof feat === 'string') {
            try { feat = JSON.parse(feat); } catch(e){}
        }
        if (feat?.whatsapp_automation) {
            setAutomationConfig(prev => ({ ...prev, ...feat.whatsapp_automation }));
        } else if (school.code) {
            const localSaved = localStorage.getItem(`cfac_wa_auto_${school.code}`);
            if (localSaved) {
                try { setAutomationConfig(prev => ({ ...prev, ...JSON.parse(localSaved) })); } catch(e){}
            }
        }
    }
  }, [school]);

  const handleSaveAutomation = async () => {
      setSavingAutomation(true);
      try {
          let feat = school.features_config;
          if (typeof feat === 'string') {
              try { feat = JSON.parse(feat); } catch(e){ feat = {}; }
          } else {
              feat = feat ? { ...feat } : {};
          }
          const updatedFeatures = {
              ...feat,
              whatsapp_automation: automationConfig
          };

          if (school?.code) {
              localStorage.setItem(`cfac_wa_auto_${school.code}`, JSON.stringify(automationConfig));
          }
          const updatedSchool = { ...school, features_config: updatedFeatures };
          setSchool(updatedSchool);
          localStorage.setItem('cfac_school_admin', JSON.stringify(updatedSchool));

          if (school?.id) {
              await fetch(`https://cfac.in/api/schools/${school.id}`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ ...school, features_config: JSON.stringify(updatedFeatures) })
              });
          }
          setAutomationSavedToast(true);
          setTimeout(() => setAutomationSavedToast(false), 3000);
      } catch (err) {
          console.error("Failed to save automation settings:", err);
          setAutomationSavedToast(true);
          setTimeout(() => setAutomationSavedToast(false), 3000);
      } finally {
          setSavingAutomation(false);
      }
  };

  // --- BULK DUE STUDENTS COMPUTATION (EXACT LEDGER PARITY) ---
  const dueStudentsData = useMemo(() => {
      const map = {};
      invoices.forEach(inv => {
          if (!map[inv.registration_no]) {
              const invPhone = (inv.contact_phone || inv.phone || inv.guardian_phone || inv.mobile || '').replace(/\D/g, '');
              map[inv.registration_no] = {
                  reg_no: inv.registration_no,
                  name: inv.student_name,
                  father: inv.father_name,
                  course: inv.course_name,
                  phone: invPhone,
                  email: inv.email,
                  allInvoices: []
              };
          } else if (!map[inv.registration_no].phone) {
              const invPhone = (inv.contact_phone || inv.phone || inv.guardian_phone || inv.mobile || '').replace(/\D/g, '');
              if (invPhone) map[inv.registration_no].phone = invPhone;
          }
          map[inv.registration_no].allInvoices.push(inv);
      });

      const dueList = [];
      Object.values(map).forEach(st => {
          const feeDetails = calculateFeeDetails(st.allInvoices);
          if (feeDetails.pendingCount > 0 && feeDetails.totalAmount > 0) {
              let cleanPhone = st.phone || '';
              const hasValidPhone = cleanPhone.length >= 10;
              let formattedPhone = cleanPhone;
              if (hasValidPhone && formattedPhone.length === 10) formattedPhone = '91' + formattedPhone;

              dueList.push({
                  ...st,
                  phone: cleanPhone,
                  formattedPhone,
                  hasValidPhone,
                  feeDetails
              });
          }
      });

      dueList.sort((a, b) => b.feeDetails.totalAmount - a.feeDetails.totalAmount);
      return dueList;
  }, [invoices]);

  // Pre-select all students when list first populates
  useEffect(() => {
      if (dueStudentsData.length > 0 && !initializedSelection.current) {
          setBulkSelectedIds(new Set(dueStudentsData.map(s => s.reg_no)));
          initializedSelection.current = true;
      }
  }, [dueStudentsData]);

  const filteredDueStudents = useMemo(() => {
      return dueStudentsData.filter(st => {
          if (bulkCourseFilter !== 'All' && st.course !== bulkCourseFilter) return false;
          if (bulkOverdueOnly && !st.feeDetails.hasOverdue) return false;
          if (bulkSearchQuery.trim()) {
              const q = bulkSearchQuery.toLowerCase();
              const nameMatch = (st.name || '').toLowerCase().includes(q);
              const regMatch = (st.reg_no || '').toLowerCase().includes(q);
              const phoneMatch = (st.phone || '').includes(q);
              if (!nameMatch && !regMatch && !phoneMatch) return false;
          }
          return true;
      });
  }, [dueStudentsData, bulkCourseFilter, bulkOverdueOnly, bulkSearchQuery]);

  // Reset bulk page when search or filters change
  useEffect(() => {
      setBulkPage(1);
  }, [bulkCourseFilter, bulkOverdueOnly, bulkSearchQuery, bulkPageSize]);

  const paginatedDueStudents = useMemo(() => {
      if (bulkPageSize === 'all') return filteredDueStudents;
      const size = parseInt(bulkPageSize) || 50;
      const start = (bulkPage - 1) * size;
      return filteredDueStudents.slice(start, start + size);
  }, [filteredDueStudents, bulkPage, bulkPageSize]);

  const totalBulkPages = useMemo(() => {
      if (bulkPageSize === 'all') return 1;
      const size = parseInt(bulkPageSize) || 50;
      return Math.max(1, Math.ceil(filteredDueStudents.length / size));
  }, [filteredDueStudents, bulkPageSize]);

  const bulkStats = useMemo(() => {
      const totalDue = dueStudentsData.length;
      const totalPendingAmount = dueStudentsData.reduce((acc, s) => acc + s.feeDetails.totalAmount, 0);
      const totalLateFines = dueStudentsData.reduce((acc, s) => acc + s.feeDetails.accruedLateFine, 0);
      const totalPhonesReady = dueStudentsData.filter(s => s.hasValidPhone).length;
      
      const selectedStudents = dueStudentsData.filter(s => bulkSelectedIds.has(s.reg_no));
      const selectedAmount = selectedStudents.reduce((acc, s) => acc + s.feeDetails.totalAmount, 0);
      const selectedPhonesReady = selectedStudents.filter(s => s.hasValidPhone).length;

      return {
          totalDue,
          totalPendingAmount,
          totalLateFines,
          totalPhonesReady,
          selectedCount: selectedStudents.length,
          selectedAmount,
          selectedPhonesReady
      };
  }, [dueStudentsData, bulkSelectedIds]);

  const handleToggleSelect = (reg_no) => {
      setBulkSelectedIds(prev => {
          const next = new Set(prev);
          if (next.has(reg_no)) next.delete(reg_no);
          else next.add(reg_no);
          return next;
      });
  };

  const handleSelectAllFiltered = () => {
      setBulkSelectedIds(prev => {
          const next = new Set(prev);
          filteredDueStudents.forEach(s => next.add(s.reg_no));
          return next;
      });
  };

  const handleDeselectAllFiltered = () => {
      setBulkSelectedIds(prev => {
          const next = new Set(prev);
          filteredDueStudents.forEach(s => next.delete(s.reg_no));
          return next;
      });
  };

  const handleSelectCurrentPage = () => {
      setBulkSelectedIds(prev => {
          const next = new Set(prev);
          paginatedDueStudents.forEach(s => next.add(s.reg_no));
          return next;
      });
  };

  const handleDeselectCurrentPage = () => {
      setBulkSelectedIds(prev => {
          const next = new Set(prev);
          paginatedDueStudents.forEach(s => next.delete(s.reg_no));
          return next;
      });
  };

  const handleToggleDispatchPause = () => {
      isDispatchPausedRef.current = !isDispatchPausedRef.current;
      setDispatchModal(prev => ({ ...prev, isPaused: isDispatchPausedRef.current }));
  };

  const handleStartBulkDispatch = async (channel) => {
      const selectedStudents = dueStudentsData.filter(s => bulkSelectedIds.has(s.reg_no));
      if (selectedStudents.length === 0) {
          alert("Please select at least one student recipient.");
          return;
      }

      isDispatchPausedRef.current = false;

      setDispatchModal({
          isOpen: true,
          channel,
          total: selectedStudents.length,
          current: 0,
          successCount: 0,
          skipCount: 0,
          failCount: 0,
          logs: [],
          isRunning: true,
          isPaused: false,
          isCompleted: false,
          mode: 'live'
      });

      let success = 0;
      let skip = 0;
      let fail = 0;
      const logs = [];

      for (let i = 0; i < selectedStudents.length; i++) {
          // Check if paused
          while (isDispatchPausedRef.current) {
              await new Promise(r => setTimeout(r, 200));
          }

          const st = selectedStudents[i];
          const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

          if (channel === 'whatsapp') {
              if (!st.hasValidPhone) {
                  skip++;
                  logs.unshift({
                      id: `${st.reg_no}-${Date.now()}-${i}`,
                      type: 'skip',
                      time: timeStr,
                      studentName: st.name,
                      regNo: st.reg_no,
                      phone: '',
                      text: `⚠️ Skipped ${st.name} (${st.reg_no}): No valid 10-digit mobile number found.`
                  });
              } else {
                  try {
                      const res = await sendOfficialWhatsAppFeeReminder({
                          schoolCode: school?.code,
                          schoolName: school?.name,
                          student: st,
                          feeBreakdown: st.feeDetails
                      });

                      if (res.success) {
                          success++;
                          logs.unshift({
                              id: `${st.reg_no}-${Date.now()}-${i}`,
                              type: 'success',
                              time: timeStr,
                              studentName: st.name,
                              regNo: st.reg_no,
                              phone: st.formattedPhone,
                              amount: st.feeDetails.totalAmount,
                              text: `✅ Delivered Meta WhatsApp notice to ${st.name} (${st.reg_no}) -> +${st.formattedPhone} [₹${st.feeDetails.totalAmount.toLocaleString('en-IN')}] (Ref: ${res.wamId || 'Delivered'})`
                          });
                      } else {
                          fail++;
                          const isWalletErr = res.error && res.error.toLowerCase().includes('insufficient wallet balance');
                          logs.unshift({
                              id: `${st.reg_no}-${Date.now()}-${i}`,
                              type: 'fail',
                              time: timeStr,
                              studentName: st.name,
                              regNo: st.reg_no,
                              phone: st.formattedPhone,
                              amount: st.feeDetails.totalAmount,
                              text: `❌ Delivery failed for ${st.name} (${st.reg_no}): ${res.error || 'Gateway rejected message'}`
                          });

                          if (isWalletErr) {
                              logs.unshift({
                                  id: `abort-${Date.now()}`,
                                  type: 'fail',
                                  time: timeStr,
                                  studentName: 'SYSTEM',
                                  regNo: 'WALLET',
                                  text: `🛑 Bulk WhatsApp dispatch halted: Insufficient NovaMsg wallet balance. Please recharge credits.`
                              });
                              setDispatchModal(prev => ({
                                  ...prev,
                                  current: i + 1,
                                  successCount: success,
                                  skipCount: skip,
                                  failCount: fail,
                                  logs: [...logs],
                                  isRunning: false,
                                  isCompleted: true
                              }));
                              break;
                          }
                      }
                  } catch (err) {
                      fail++;
                      logs.unshift({
                          id: `${st.reg_no}-${Date.now()}-${i}`,
                          type: 'fail',
                          time: timeStr,
                          studentName: st.name,
                          regNo: st.reg_no,
                          phone: st.formattedPhone,
                          amount: st.feeDetails.totalAmount,
                          text: `❌ Error dispatching to ${st.name}: ${err.message}`
                      });
                  }

                  // Moderate pacing between Meta API dispatches (300ms)
                  await new Promise(r => setTimeout(r, 300));
              }
          } else if (channel === 'email') {
              try {
                  const res = await fetch(`https://cfac.in/api/students/send-fee-reminder`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ registration_no: st.reg_no })
                  });
                  if (res.ok) {
                      success++;
                      logs.unshift({
                          id: `${st.reg_no}-${Date.now()}-${i}`,
                          type: 'success',
                          time: timeStr,
                          studentName: st.name,
                          regNo: st.reg_no,
                          text: `✅ Automated reminder email sent to ${st.name} (${st.reg_no})`
                      });
                  } else {
                      fail++;
                      logs.unshift({
                          id: `${st.reg_no}-${Date.now()}-${i}`,
                          type: 'fail',
                          time: timeStr,
                          studentName: st.name,
                          regNo: st.reg_no,
                          text: `❌ Email delivery failed for ${st.name} (${st.reg_no})`
                      });
                  }
              } catch(e) {
                  fail++;
                  logs.unshift({
                      id: `${st.reg_no}-${Date.now()}-${i}`,
                      type: 'fail',
                      time: timeStr,
                      studentName: st.name,
                      regNo: st.reg_no,
                      text: `❌ Network error dispatching email to ${st.name}`
                  });
              }
          }

          setDispatchModal(prev => ({
              ...prev,
              current: i + 1,
              successCount: success,
              skipCount: skip,
              failCount: fail,
              logs: [...logs]
          }));

          await new Promise(r => setTimeout(r, 100));
      }

      setDispatchModal(prev => ({
          ...prev,
          isRunning: false,
          isCompleted: true
      }));
  };

  const downloadDispatchLogs = () => {
      const csv = ['Timestamp,Status,Log Message', ...dispatchModal.logs.map(l => `"${l.time}","${l.type}","${l.text.replace(/"/g, '""')}"`)].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url;
      link.download = `Bulk_Reminder_Report_${school?.code || 'school'}_${new Date().toISOString().slice(0,10)}.csv`;
      link.click();
  };

  const getTrueStudentLedger = (reg_no, studentId = null) => {
      const filtered = invoices.filter(i => {
          if (studentId && i.student_id) {
              return String(i.student_id) === String(studentId);
          }
          return i.registration_no === reg_no;
      });
      const rawInvs = deduplicateInvoices(filtered);
      const paidInvs = [];
      const onlineInvs = [];
      const cashInvs = [];
      let totalPaid = 0, onlinePaid = 0, cashPaid = 0, totalPending = 0;
      let pendingCount = 0;
      
      rawInvs.forEach(inv => {
          const amt = parseFloat(inv.amount);
          if (inv.status === 'Paid') {
              totalPaid += amt;
              paidInvs.push(inv);
              if (isCashPayment(inv)) { cashPaid += amt; cashInvs.push(inv); }
              else { onlinePaid += amt; onlineInvs.push(inv); }
          } else {
              totalPending += amt;
              pendingCount++;
          }
      });
      return { 
          rawInvs, totalPaid, onlinePaid, cashPaid, totalPending, 
          paidCount: paidInvs.length, 
          onlineCount: onlineInvs.length, 
          cashCount: cashInvs.length, 
          pendingCount 
      };
  };

  const generateHTMLHeader = (title) => {
      let customFieldsHtml = '';
      try {
          const cfg = typeof school?.features_config === 'string' ? JSON.parse(school.features_config) : (school?.features_config || {});
          if (cfg.custom_fields && cfg.custom_fields.length > 0) {
              customFieldsHtml = `<div style="margin-top: 10px; font-size: 10px; color: #475569;">` + 
                  cfg.custom_fields.map(f => `<strong>${f.key}:</strong> ${f.value}`).join(' | ') + 
              `</div>`;
          }
      } catch(e) {}
      
      return `
          <div style="text-align: center; border-bottom: 4px solid #059669; padding-bottom: 25px; margin-bottom: 30px;">
              ${school?.logo_url ? `<img src="${getImageUrl(school.logo_url)}" style="max-height: 100px; margin-bottom: 15px; object-fit: contain;" alt="School Logo" />` : ''}
              <h1 style="font-size: 28px; font-weight: 900; color: #064e3b; margin: 0; text-transform: uppercase;">${school?.name || 'School Name'}</h1>
              <h2 style="font-size: 14px; color: #64748b; margin: 10px 0 0 0; letter-spacing: 2px; text-transform: uppercase;">${title}</h2>
              ${customFieldsHtml}
          </div>
      `;
  };
  
  const generateHTMLFooter = () => `
      <div style="margin-top: 50px; text-align: center; font-size: 11px; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 25px;">
          <p style="margin:0 0 20px 0;">Report Generated on: ${new Date().toLocaleString('en-IN')}</p>
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;">
              <p style="margin:0; font-weight: bold; text-transform: uppercase; letter-spacing: 2px; font-size: 10px;">Powered By</p>
              <img src="/logo 2.png" style="max-height: 45px; object-fit: contain; margin: 5px 0;" alt="CFAC Logo" />
              <p style="margin:0; font-weight: bold; color: #0f172a; font-size: 12px;">My CFAC Portal</p>
          </div>
      </div>
  `;

  const exportBulkCSV = () => {
      const headers = ['Registration No', 'Student Name', 'Father Name', 'Course', 'Fee Description', 'Amount (INR)', 'Status', 'Payment Mode', 'Transaction ID', 'Date'];
      const rows = reportData.map(inv => {
          const currentTotal = parseFloat(inv.amount);
          const baseFee = parseFloat(inv.original_amount || inv.amount);
          const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
          
          let amountText = currentTotal;
          if (isLateFeeApplied) amountText = `${currentTotal} (Base: ${baseFee} + Fine: ${currentTotal - baseFee})`;
          else if (baseFee !== currentTotal) amountText = `${currentTotal} (Base: ${baseFee} - Discount: ${baseFee - currentTotal})`;

          return [
              inv.registration_no, `"${inv.student_name}"`, `"${inv.father_name}"`, `"${inv.course_name}"`, `"${inv.fee_category}"`,
              `"${amountText}"`, inv.status, inv.status === 'Paid' ? getDisplayMethod(inv) : '-', inv.transaction_id || '-',
              inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')
          ];
      });
      const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url;
      link.download = `Financial_Report_${school.code}_${new Date().toLocaleDateString('en-IN').replace(/\//g, '-')}.csv`;
      link.click();
  };

  const exportBulkPDF = () => {
      const printWindow = window.open('', '_blank');
      const html = `
          <html>
          <head>
              <title>Financial Report - ${school.name}</title>
              <style>
                  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1e293b; }
                  .meta { font-size: 12px; color: #64748b; margin-top: 5px; text-align: center; }
                  .summary-grid { display: flex; justify-content: space-between; gap: 15px; margin-bottom: 30px; }
                  .stat-box { flex: 1; background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; text-align: center; }
                  .stat-box p { margin: 0; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; font-weight: bold; }
                  .stat-box h3 { margin: 10px 0 0 0; font-size: 20px; color: #0f172a; }
                  .count { font-size: 11px; color: #64748b; display: block; margin-top: 4px; }
                  table { width: 100%; border-collapse: collapse; font-size: 10px; }
                  th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                  th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; letter-spacing: 1px; }
                  .amount { text-align: right; font-weight: bold; }
              </style>
          </head>
          <body>
              ${generateHTMLHeader("Bulk Financial Analytics Report")}
              <p class="meta">Filters: Mode (${reportModeFilter}) | Time (${reportTimeFilter}) | Course (${reportCourseFilter}) | Status (${reportStudentStatus})</p>
              <div class="summary-grid">
                  <div class="stat-box" style="border-bottom: 3px solid #10b981;"><p>Total Revenue</p><h3>Rs. ${stats.totalPaid.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalPaidCount} Transactions)</span></div>
                  <div class="stat-box" style="border-bottom: 3px solid #3b82f6;"><p>Online</p><h3>Rs. ${stats.totalOnline.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalOnlineCount} Transactions)</span></div>
                  <div class="stat-box" style="border-bottom: 3px solid #f59e0b;"><p>Cash</p><h3>Rs. ${stats.totalCash.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalCashCount} Transactions)</span></div>
                  <div class="stat-box" style="border-bottom: 3px solid #ef4444;"><p>Pending</p><h3>Rs. ${stats.totalUnpaid.toLocaleString('en-IN')}</h3><span class="count">(${stats.totalUnpaidCount} Invoices)</span></div>
              </div>
              <table>
                  <thead><tr><th>Student Details</th><th>Course</th><th>Description</th><th>Status / Mode</th><th>Date</th><th class="amount">Amount</th></tr></thead>
                  <tbody>
                      ${reportData.map(inv => {
                          const currentTotal = parseFloat(inv.amount);
                          const baseFee = parseFloat(inv.original_amount || inv.amount);
                          const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
                          let amountHtml = `Rs. ${currentTotal.toLocaleString('en-IN')}`;
                          
                          if (isLateFeeApplied) {
                              amountHtml = `<div style="font-size: 8px; color: #ef4444; font-weight: bold;">+ Fine: Rs. ${(currentTotal - baseFee).toLocaleString('en-IN')}</div><div>Rs. ${currentTotal.toLocaleString('en-IN')}</div>`;
                          } else if (baseFee !== currentTotal) {
                              amountHtml = `<div style="font-size: 8px; color: #64748b; text-decoration: line-through;">Rs. ${baseFee.toLocaleString('en-IN')}</div><div>Rs. ${currentTotal.toLocaleString('en-IN')}</div>`;
                          }

                          return `
                          <tr>
                              <td><strong>${inv.student_name}</strong><br/><span style="color:#64748b; font-size:9px;">${inv.registration_no}</span></td>
                              <td>${inv.course_name}</td><td>${inv.fee_category}</td>
                              <td>${inv.status}<br/><span style="color:#64748b; font-size:9px;">${inv.status === 'Paid' ? getDisplayMethod(inv) : '-'}</span></td>
                              <td>${inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')}</td>
                              <td class="amount">${amountHtml}</td>
                          </tr>`
                      }).join('')}
                  </tbody>
              </table>
              ${generateHTMLFooter()}
          </body>
          </html>
      `;
      printWindow.document.write(html); printWindow.document.close();
      setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);
  };

  const exportStudentStatementPDF = (student) => {
      const printWindow = window.open('', '_blank');
      const trueLedger = getTrueStudentLedger(student.reg_no, student.id || student.student_id);
      const paidInvoices = trueLedger.rawInvs.filter(i => i.status === 'Paid');
      const pendingInvoices = trueLedger.rawInvs.filter(i => i.status !== 'Paid');
      
      const buildTableRows = (invs) => invs.map(inv => {
          const currentTotal = parseFloat(inv.amount);
          const baseFee = parseFloat(inv.original_amount || inv.amount);
          const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
          let amountHtml = `Rs. ${currentTotal.toLocaleString('en-IN')}`;
          
          if (isLateFeeApplied) {
              amountHtml = `<div style="font-size: 8px; color: #ef4444; font-weight: bold;">+ Fine: Rs. ${(currentTotal - baseFee).toLocaleString('en-IN')}</div><div>Rs. ${currentTotal.toLocaleString('en-IN')}</div>`;
          } else if (baseFee !== currentTotal) {
              amountHtml = `<div style="font-size: 8px; color: #64748b; text-decoration: line-through;">Rs. ${baseFee.toLocaleString('en-IN')}</div><div>Rs. ${currentTotal.toLocaleString('en-IN')}</div>`;
          }

          return `
              <tr>
                  <td>${inv.fee_category}</td>
                  <td>${inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')}</td>
                  <td>${inv.status === 'Paid' ? getDisplayMethod(inv) : 'N/A'}</td>
                  <td style="font-family: monospace; font-size: 9px; color: #64748b;">${inv.transaction_id || '-'}</td>
                  <td class="amount">${amountHtml}</td>
              </tr>
          `;
      }).join('');

      const html = `
          <html>
          <head>
              <title>Fee Statement - ${student.name}</title>
              <style>
                  body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 40px; color: #1e293b; }
                  .student-card { background: #f8fafc; border: 1px solid #cbd5e1; padding: 20px; border-radius: 10px; margin-bottom: 30px; display: flex; justify-content: space-between; }
                  .student-card h3 { margin: 0 0 5px 0; font-size: 20px; color: #0f172a; }
                  .summary-grid { display: flex; gap: 15px; text-align: right; }
                  .summary-box { background: #ffffff; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; min-width: 100px; }
                  .summary-box h4 { margin: 0; font-size: 9px; text-transform: uppercase; color: #64748b; }
                  .summary-box h2 { margin: 5px 0 0 0; font-size: 20px; }
                  .count { font-size: 9px; color: #94a3b8; font-weight: bold; margin-top:3px; display: block; }
                  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
                  th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                  th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; }
                  .amount { text-align: right; font-weight: bold; }
              </style>
          </head>
          <body>
              ${generateHTMLHeader("Official Student Fee Ledger")}
              <div class="student-card">
                  <div>
                      <h3>${student.name}</h3>
                      <p style="margin: 0; font-size: 12px; color: #475569;"><strong>Reg No:</strong> ${student.reg_no}<br/><strong>Course:</strong> ${student.course}</p>
                  </div>
                  <div class="summary-grid">
                      <div class="summary-box" style="border-bottom: 3px solid #3b82f6;"><h4>Online Cleared</h4><h2 style="color: #3b82f6;">Rs. ${trueLedger.onlinePaid.toLocaleString('en-IN')}</h2><span class="count">${trueLedger.onlineCount} Payments</span></div>
                      <div class="summary-box" style="border-bottom: 3px solid #f59e0b;"><h4>Cash Cleared</h4><h2 style="color: #f59e0b;">Rs. ${trueLedger.cashPaid.toLocaleString('en-IN')}</h2><span class="count">${trueLedger.cashCount} Payments</span></div>
                      <div class="summary-box" style="border-bottom: 3px solid #ef4444;"><h4>Pending Dues</h4><h2 style="color: #ef4444;">Rs. ${trueLedger.totalPending.toLocaleString('en-IN')}</h2><span class="count">${trueLedger.pendingCount} Invoices</span></div>
                  </div>
              </div>
              ${pendingInvoices.length > 0 ? `
                  <h4 style="font-size: 14px; text-transform: uppercase; color: #334155;">Pending Dues</h4>
                  <table><thead><tr><th>Fee Description</th><th>Due Date</th><th>Mode</th><th>Trx ID</th><th class="amount">Amount</th></tr></thead><tbody>${buildTableRows(pendingInvoices)}</tbody></table>
              ` : '<p style="color: #10b981; font-weight: bold; text-align: center; padding: 20px; background: #ecfdf5; border-radius: 8px;">🎉 Fully cleared all pending dues!</p>'}
              ${paidInvoices.length > 0 ? `
                  <h4 style="font-size: 14px; text-transform: uppercase; color: #334155;">Payment History</h4>
                  <table><thead><tr><th>Fee Description</th><th>Date Paid</th><th>Mode</th><th>Trx ID</th><th class="amount">Amount</th></tr></thead><tbody>${buildTableRows(paidInvoices)}</tbody></table>
              ` : ''}
              ${generateHTMLFooter()}
          </body>
          </html>
      `;
      printWindow.document.write(html); printWindow.document.close();
      setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);
  };

  if (loading || !school) {
    return (
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center p-20 animate-fade-in">
            <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
            <p className="text-indigo-700 font-bold animate-pulse uppercase tracking-widest text-sm">Compiling Analytics...</p>
        </div>
    );
  }

  return (
      <div className="max-w-7xl mx-auto space-y-4 animate-fade-in font-sans pb-8 relative">
        
        {/* 1. REFINED HEADER - Reduced Padding & Professional Icon */}
        <div className="bg-white p-4 md:p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden z-10">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-indigo-600"></div>
          <div className="flex items-center gap-3">
            <div className="bg-indigo-50 p-2.5 rounded-lg border border-indigo-100 text-indigo-600">
               <FaChartBar className="text-xl md:text-2xl" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2 flex-wrap">
                  Fee Analytics
                  <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                      Academic Session {selectedSession}
                  </span>
              </h2>
              <p className="text-slate-500 text-sm font-medium mt-0.5">Comprehensive financial reporting and statements.</p>
            </div>
          </div>
          
          <div className="shrink-0 mt-2 sm:mt-0">
              <a 
                  href="/school-portal/revenue-analytics" 
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl transition-colors shadow-sm flex items-center gap-2 text-sm"
              >
                  <FaChartBar /> Revenue Intelligence
              </a>
          </div>
        </div>
  
        <div className="space-y-4 animate-fade-in z-10 relative">
            
            {/* 2. REFINED ACTION BAR & FILTERS */}
            <div className="bg-white p-4 md:p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col gap-4 relative z-20">
                
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                    <div className="flex flex-wrap bg-slate-100 p-1 rounded-lg w-full lg:w-max border border-slate-200 shadow-inner shrink-0 gap-1">
                        <button onClick={() => setReportViewMode('Transactions')} className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-xs sm:text-sm transition-all ${reportViewMode === 'Transactions' ? 'bg-white text-indigo-700 font-bold shadow-sm' : 'text-slate-500 font-medium hover:text-slate-700'}`}>Bulk Ledger</button>
                        <button onClick={() => setReportViewMode('StudentWise')} className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-xs sm:text-sm transition-all ${reportViewMode === 'StudentWise' ? 'bg-white text-indigo-700 font-bold shadow-sm' : 'text-slate-500 font-medium hover:text-slate-700'}`}>Student Statements</button>
                        {isWhatsAppEnabled && (
                            <button 
                                onClick={() => setReportViewMode('BulkReminders')} 
                                className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-xs sm:text-sm transition-all flex items-center justify-center gap-1.5 ${reportViewMode === 'BulkReminders' ? 'bg-emerald-600 text-white font-bold shadow-sm' : 'text-emerald-700 hover:bg-emerald-50 font-semibold'}`}
                            >
                                <FaWhatsapp className="text-base" />
                                <span>Bulk Reminders</span>
                                {dueStudentsData.length > 0 && (
                                    <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${reportViewMode === 'BulkReminders' ? 'bg-white text-emerald-800' : 'bg-red-500 text-white'}`}>
                                        {dueStudentsData.length}
                                    </span>
                                )}
                            </button>
                        )}
                    </div>
                    
                    {reportViewMode !== 'BulkReminders' ? (
                        <>
                            <div className="w-full lg:flex-1 max-w-md relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                                    <FaSearch />
                                </div>
                                <input 
                                    type="text" 
                                    value={globalSearchQuery}
                                    onChange={(e) => setGlobalSearchQuery(e.target.value)}
                                    placeholder="Search student, Reg No, or Trx ID..." 
                                    className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 text-slate-900 rounded-lg font-medium focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400 text-sm shadow-sm"
                                />
                                {globalSearchQuery && (
                                    <button onClick={() => setGlobalSearchQuery('')} className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 font-bold">
                                        ✕
                                    </button>
                                )}
                            </div>

                            <div className="flex gap-2 w-full lg:w-auto shrink-0">
                                <button onClick={exportBulkCSV} className="flex-1 lg:flex-none bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-4 py-2 rounded-lg border border-emerald-200 transition-colors flex items-center justify-center gap-2 text-sm shadow-sm">
                                    <FaFileExcel /> Export Excel
                                </button>
                                <button onClick={exportBulkPDF} className="flex-1 lg:flex-none bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 text-sm">
                                    <FaFilePdf /> Print PDF
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex items-center gap-2 w-full lg:w-auto justify-end">
                            <span className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                WhatsApp API Active
                            </span>
                        </div>
                    )}
                </div>
  
                {reportViewMode !== 'BulkReminders' && (
                    <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
                        <div className="flex-1 min-w-[140px]">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Payment Mode</label>
                            <select value={reportModeFilter} onChange={e => setReportModeFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-indigo-700 font-semibold py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer">
                                <option value="All">All Fees & Dues</option>
                                <option value="Online">Online Paid Only</option>
                                <option value="Cash">Cash Paid Only</option>
                                <option value="Pending">Unpaid Dues Only</option>
                            </select>
                        </div>
      
                        <div className="flex-1 min-w-[140px]">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Student Status</label>
                            <select value={reportStudentStatus} onChange={e => setReportStudentStatus(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-medium py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer">
                                <option value="Active">Active Students</option>
                                <option value="Disabled">Suspended / Disabled</option>
                                <option value="All">All Students</option>
                            </select>
                        </div>
                        
                        <div className="flex-1 min-w-[140px]">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Time Period</label>
                            <select value={reportTimeFilter} onChange={e => setReportTimeFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-medium py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer">
                                <option value="All">All Time</option>
                                <option value="Today">Today</option>
                                <option value="Week">This Week</option>
                                <option value="Month">Last 30 Days</option>
                                <option value="Quarter">Quarterly</option>
                                <option value="Custom">Custom Range</option>
                            </select>
                        </div>
      
                        {reportTimeFilter === 'Custom' && (
                            <>
                                <div className="flex-1 min-w-[130px]">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Start Date</label>
                                    <input type="date" value={customStartDate} onChange={e=>setCustomStartDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-medium py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" />
                                </div>
                                <div className="flex-1 min-w-[130px]">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">End Date</label>
                                    <input type="date" value={customEndDate} onChange={e=>setCustomEndDate(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-medium py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm" />
                                </div>
                            </>
                        )}
      
                        <div className="flex-1 min-w-[140px]">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Course / Batch</label>
                            <select value={reportCourseFilter} onChange={e => setReportCourseFilter(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-medium py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer">
                                <option value="All">All Courses</option>
                                {allCourses.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                        
                        <div className="flex-1 min-w-[140px]">
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1.5">Sort Amounts</label>
                            <select value={reportSort} onChange={e => setReportSort(e.target.value)} className="w-full bg-slate-50 border border-slate-200 text-slate-700 font-medium py-2 px-3 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm cursor-pointer">
                                <option value="Highest">Highest Amount</option>
                                <option value="Lowest">Lowest Amount</option>
                                <option value="Recent">Most Recent</option>
                            </select>
                        </div>
                    </div>
                )}
            </div>
  
            {reportViewMode !== 'BulkReminders' ? (
                <>
                    {/* 3. REFINED SUMMARY CARDS */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white p-5 rounded-xl border border-slate-200 border-b-4 border-b-emerald-500 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Revenue</p>
                                <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded border border-emerald-100">{stats.totalPaidCount} Trx</span>
                            </div>
                            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">₹{stats.totalPaid.toLocaleString('en-IN')}</h3>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-slate-200 border-b-4 border-b-blue-500 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Online / UPI</p>
                                <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-100">{stats.totalOnlineCount} Trx</span>
                            </div>
                            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">₹{stats.totalOnline.toLocaleString('en-IN')}</h3>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-slate-200 border-b-4 border-b-amber-500 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Offline Cash</p>
                                <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-100">{stats.totalCashCount} Trx</span>
                            </div>
                            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">₹{stats.totalCash.toLocaleString('en-IN')}</h3>
                        </div>
                        <div className="bg-white p-5 rounded-xl border border-slate-200 border-b-4 border-b-red-500 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending Dues</p>
                                <span className="bg-red-50 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded border border-red-100">{stats.totalUnpaidCount} Invs</span>
                            </div>
                            <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">₹{stats.totalUnpaid.toLocaleString('en-IN')}</h3>
                        </div>
                    </div>
          
                    {/* 4. TABLES WITH TRUE BREAKDOWN */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative z-10 w-full">
                        <div className="overflow-x-auto w-full custom-scrollbar">
                            
                            {reportViewMode === 'Transactions' ? (
                                <table className="w-full text-left border-collapse min-w-[800px]">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Student Info</th>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Fee Description</th>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Status & Mode</th>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right whitespace-nowrap">Amount (₹)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {reportData.length === 0 ? (
                                            <tr><td colSpan="4" className="p-8 text-center text-slate-400 font-medium">No records found for these filters or search query.</td></tr>
                                        ) : (
                                            reportData.slice(0, visibleCount).map((inv, idx) => (
                                                <tr key={`bulk-${inv.id}-${idx}`} className="hover:bg-indigo-50/30 transition-colors">
                                                    <td className="p-3 align-top max-w-[200px] whitespace-normal">
                                                        <p className="font-bold text-slate-900 leading-tight">
                                                            {inv.student_name}
                                                            {inv.enrollment_status === 'Disabled' && <span className="ml-2 text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">Suspended</span>}
                                                        </p>
                                                        <div className="flex flex-wrap gap-1.5 items-center mt-1.5">
                                                            <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded whitespace-nowrap font-medium">{inv.registration_no}</span>
                                                            <span className="text-[10px] text-indigo-600 font-semibold flex items-center gap-1 uppercase whitespace-nowrap tracking-wider">
                                                                <FaGraduationCap /> {inv.course_name}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="p-3 align-top max-w-[200px] whitespace-normal">
                                                        <p className="font-semibold text-slate-800 text-sm leading-tight">{inv.fee_category}</p>
                                                        <p className="text-xs text-slate-500 mt-1 font-medium">Date: {inv.status === 'Paid' ? new Date(inv.paid_on).toLocaleDateString('en-IN') : (inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : '-')}</p>
                                                    </td>
                                                    <td className="p-3 align-top whitespace-nowrap">
                                                        <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-widest mb-1 ${inv.status === 'Paid' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : inv.status === 'Pending' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-amber-50 text-amber-700 border border-amber-100'}`}>
                                                            {inv.status}
                                                        </span>
                                                        {inv.status === 'Paid' && <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-0.5">{getDisplayMethod(inv)}</p>}
                                                    </td>
                                                    <td className="p-3 text-right align-top whitespace-nowrap">
                                                        {renderAmount(inv)}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                        <tr ref={observerTarget} className="h-1"></tr>
                                    </tbody>
                                </table>
                            ) : (
                                <table className="w-full text-left border-collapse min-w-[800px]">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Student</th>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap">Course</th>
                                            <th className="p-3 text-[11px] font-bold text-blue-600 uppercase tracking-wider text-right whitespace-nowrap">Online</th>
                                            <th className="p-3 text-[11px] font-bold text-amber-600 uppercase tracking-wider text-right whitespace-nowrap">Cash</th>
                                            <th className="p-3 text-[11px] font-bold text-red-500 uppercase tracking-wider text-right whitespace-nowrap">Pending</th>
                                            <th className="p-3 text-[11px] font-bold text-slate-500 uppercase tracking-wider text-right whitespace-nowrap">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {studentSummaries.length === 0 ? (
                                            <tr><td colSpan="6" className="p-8 text-center text-slate-400 font-medium">No records found.</td></tr>
                                        ) : (
                                            studentSummaries.slice(0, visibleCount).map((student, idx) => (
                                                <tr key={`stu-${student.reg_no}-${idx}`} className="hover:bg-slate-50 transition-colors">
                                                    <td className="p-3 align-top max-w-[180px] whitespace-normal">
                                                        <p className="font-bold text-slate-900 leading-tight">{student.name}</p>
                                                        <p className="text-[10px] bg-slate-100 text-slate-600 font-mono px-2 py-0.5 rounded w-max mt-1 whitespace-nowrap font-medium">{student.reg_no}</p>
                                                    </td>
                                                    <td className="p-3 align-top max-w-[150px] whitespace-normal">
                                                        <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded inline-flex items-center gap-1.5 leading-tight tracking-wider uppercase">
                                                            <FaGraduationCap /> {student.course}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right align-top whitespace-nowrap">
                                                        <p className="font-bold text-blue-600 text-sm">₹{student.onlinePaid.toLocaleString('en-IN')}</p>
                                                        {student.onlineCount > 0 && <p className="text-[10px] font-medium text-slate-400 mt-0.5">{student.onlineCount} Payments</p>}
                                                    </td>
                                                    <td className="p-3 text-right align-top whitespace-nowrap">
                                                        <p className="font-bold text-amber-600 text-sm">₹{student.cashPaid.toLocaleString('en-IN')}</p>
                                                        {student.cashCount > 0 && <p className="text-[10px] font-medium text-slate-400 mt-0.5">{student.cashCount} Payments</p>}
                                                    </td>
                                                    <td className="p-3 text-right align-top whitespace-nowrap">
                                                        <p className="font-bold text-red-500 text-sm">₹{student.totalPending.toLocaleString('en-IN')}</p>
                                                        {student.pendingCount > 0 && <p className="text-[10px] font-medium text-slate-400 mt-0.5">{student.pendingCount} Dues</p>}
                                                    </td>
                                                    <td className="p-3 text-right align-top whitespace-nowrap">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button onClick={() => setSelectedStudentStatement(student)} className="bg-slate-900 hover:bg-black text-white px-3 py-2 rounded-lg text-xs font-black transition-all shadow-sm flex items-center justify-center gap-2 whitespace-nowrap">
                                                                <FaFileInvoice /> View Ledger
                                                            </button>
                                                            
                                                            {student.totalPending > 0 && (
                                                                <>
                                                                    <button 
                                                                        onClick={() => handleSendReminder(student.reg_no)} 
                                                                        disabled={sendingReminder === student.reg_no}
                                                                        title="Send Payment Reminder Email" 
                                                                        className="bg-amber-50 hover:bg-amber-100 text-amber-600 p-2 rounded-lg transition-colors border border-amber-200 shadow-sm disabled:opacity-50"
                                                                    >
                                                                        <FaEnvelope className="text-[15px]" />
                                                                    </button>
        
                                                                    {isWhatsAppEnabled && (
                                                                        <button 
                                                                            onClick={() => handleOpenWhatsAppModal(student)} 
                                                                            title="Send WhatsApp Fee Reminder" 
                                                                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-600 p-2 rounded-lg transition-colors border border-emerald-200 shadow-sm"
                                                                        >
                                                                            <FaWhatsapp className="text-[15px]" />
                                                                        </button>
                                                                    )}
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                        <tr ref={observerTarget} className="h-1"></tr>
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </>
            ) : (
                /* --- DEDICATED BULK FEE REMINDERS WORKSPACE --- */
                <div className="space-y-4">
                    {/* Bulk View Sub-Navigation */}
                    <div className="bg-white p-3 md:p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex bg-slate-100 p-1 rounded-xl w-full sm:w-auto border border-slate-200 gap-1">
                            <button 
                                onClick={() => setBulkMode('campaign')}
                                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${bulkMode === 'campaign' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                            >
                                <FaPaperPlane className="text-xs" />
                                <span>On-Demand Campaign</span>
                            </button>
                            <button 
                                onClick={() => setBulkMode('automation')}
                                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${bulkMode === 'automation' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                            >
                                <FaRobot className="text-sm" />
                                <span>Auto-Pilot Automation</span>
                                {automationConfig.enabled && (
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                )}
                            </button>
                        </div>

                        <div className="text-xs text-slate-500 flex items-center gap-2 self-end sm:self-auto">
                            {bulkMode === 'campaign' ? (
                                <span className="bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg font-medium">
                                    Showing <strong>{filteredDueStudents.length}</strong> of <strong>{dueStudentsData.length}</strong> accounts with dues
                                </span>
                            ) : (
                                <span className={`px-3 py-1.5 rounded-lg font-bold border ${automationConfig.enabled ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                    {automationConfig.enabled ? '● Automation Active' : '○ Automation Paused'}
                                </span>
                            )}
                        </div>
                    </div>

                    {bulkMode === 'campaign' ? (
                        <>
                            {/* 1. Executive Metric Cards */}
                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
                                <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 border-b-4 border-b-red-500 shadow-sm">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className="text-[10px] md:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Due Students</p>
                                        <span className="bg-red-50 text-red-700 text-[10px] font-black px-2 py-0.5 rounded border border-red-100">
                                            {bulkStats.selectedCount} Selected
                                        </span>
                                    </div>
                                    <h3 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">{bulkStats.totalDue}</h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">Across all academic batches</p>
                                </div>

                                <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 border-b-4 border-b-amber-500 shadow-sm">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className="text-[10px] md:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Receivables</p>
                                        <span className="bg-amber-50 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded border border-amber-100">
                                            ₹{bulkStats.selectedAmount.toLocaleString('en-IN')}
                                        </span>
                                    </div>
                                    <h3 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">₹{bulkStats.totalPendingAmount.toLocaleString('en-IN')}</h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">Pending tuition & exam fees</p>
                                </div>

                                <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 border-b-4 border-b-rose-600 shadow-sm">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className="text-[10px] md:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Late Fines Accrued</p>
                                        <span className="bg-rose-50 text-rose-700 text-[10px] font-bold px-2 py-0.5 rounded border border-rose-100">
                                            Smart Policy
                                        </span>
                                    </div>
                                    <h3 className="text-xl md:text-2xl font-black text-rose-600 tracking-tight">₹{bulkStats.totalLateFines.toLocaleString('en-IN')}</h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">Included in total dues</p>
                                </div>

                                <div className="bg-white p-4 md:p-5 rounded-xl border border-slate-200 border-b-4 border-b-emerald-500 shadow-sm">
                                    <div className="flex justify-between items-start mb-1">
                                        <p className="text-[10px] md:text-[11px] font-bold text-slate-500 uppercase tracking-wider">WhatsApp Ready</p>
                                        <span className="bg-emerald-50 text-emerald-700 text-[10px] font-black px-2 py-0.5 rounded border border-emerald-100">
                                            {Math.round((bulkStats.totalPhonesReady / (bulkStats.totalDue || 1)) * 100)}%
                                        </span>
                                    </div>
                                    <h3 className="text-xl md:text-2xl font-black text-emerald-600 tracking-tight">{bulkStats.totalPhonesReady} <span className="text-sm font-semibold text-slate-400">/ {bulkStats.totalDue}</span></h3>
                                    <p className="text-[11px] text-slate-400 mt-0.5 truncate">Valid mobile numbers</p>
                                </div>
                            </div>

                            {/* 2. Control Toolbar & Filters */}
                            <div className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/90 shadow-sm space-y-3.5">
                                <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                                    <div className="relative flex-1">
                                        <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                                        <input 
                                            type="text"
                                            value={bulkSearchQuery}
                                            onChange={e => setBulkSearchQuery(e.target.value)}
                                            placeholder="Search by student name, reg no, or mobile number..."
                                            className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all shadow-inner"
                                        />
                                        {bulkSearchQuery && (
                                            <button onClick={() => setBulkSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold">
                                                ✕
                                            </button>
                                        )}
                                    </div>

                                    <div className="w-full md:w-56">
                                        <select 
                                            value={bulkCourseFilter} 
                                            onChange={e => setBulkCourseFilter(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 focus:outline-none focus:border-emerald-500 cursor-pointer shadow-xs"
                                        >
                                            <option value="All">All Courses ({allCourses.length})</option>
                                            {allCourses.map(c => <option key={c} value={c}>{c}</option>)}
                                        </select>
                                    </div>

                                    <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3.5 py-2.5 rounded-xl cursor-pointer select-none hover:bg-slate-100 transition-colors shrink-0 shadow-xs">
                                        <input 
                                            type="checkbox"
                                            checked={bulkOverdueOnly}
                                            onChange={e => setBulkOverdueOnly(e.target.checked)}
                                            className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500 cursor-pointer"
                                        />
                                        <span className="text-xs font-bold text-slate-700 whitespace-nowrap">Overdue Only 🚨</span>
                                    </label>
                                </div>

                                {/* Selection & Rows-Per-Page Controls */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button 
                                            onClick={handleSelectAllFiltered}
                                            className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold transition-colors cursor-pointer"
                                        >
                                            Select All ({filteredDueStudents.length})
                                        </button>
                                        <button 
                                            onClick={handleSelectCurrentPage}
                                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold transition-colors cursor-pointer"
                                        >
                                            Select Page ({paginatedDueStudents.length})
                                        </button>
                                        <button 
                                            onClick={handleDeselectAllFiltered}
                                            className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold transition-colors cursor-pointer"
                                        >
                                            Deselect All
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-3 self-end sm:self-auto">
                                        <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                                            <span>Show:</span>
                                            <select
                                                value={bulkPageSize}
                                                onChange={e => setBulkPageSize(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}
                                                className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500 cursor-pointer"
                                            >
                                                <option value={25}>25 / page</option>
                                                <option value={50}>50 / page</option>
                                                <option value={100}>100 / page</option>
                                                <option value={250}>250 / page</option>
                                                <option value="all">All ({filteredDueStudents.length})</option>
                                            </select>
                                        </div>

                                        <div className="font-semibold text-slate-600 flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1 rounded-lg">
                                            <span>Selected: <strong className="text-emerald-700 font-black">{bulkStats.selectedCount}</strong> / {bulkStats.totalDue}</span>
                                            <span>•</span>
                                            <span><strong className="text-slate-900 font-black">₹{bulkStats.selectedAmount.toLocaleString('en-IN')}</strong></span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* 3. Optional Custom Note / Announcement for Reminders */}
                            <div className="bg-gradient-to-r from-emerald-50/70 via-teal-50/50 to-emerald-50/70 p-4 rounded-2xl border border-emerald-200/90 shadow-xs space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                                    <span className="text-xs font-black text-emerald-950 uppercase tracking-wider flex items-center gap-1.5">
                                        <FaBell className="text-emerald-600" />
                                        Custom Note In WhatsApp Message (Optional)
                                    </span>
                                    <span className="text-[11px] text-emerald-700 font-medium">Appends to the bottom of each fee statement</span>
                                </div>
                                <input 
                                    type="text"
                                    value={bulkCustomNote}
                                    onChange={e => setBulkCustomNote(e.target.value)}
                                    placeholder="e.g. Note: School cash desk will remain open this Sunday 10am-2pm for fee deposit."
                                    className="w-full px-3.5 py-2.5 bg-white border border-emerald-200/90 rounded-xl text-xs sm:text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 shadow-xs"
                                />
                            </div>

                            {/* 4. Desktop Table View (hidden on mobile) */}
                            <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="overflow-x-auto w-full custom-scrollbar">
                                    <table className="w-full text-left border-collapse min-w-[900px]">
                                        <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider sticky top-0 z-10 backdrop-blur-sm">
                                            <tr>
                                                <th className="p-3.5 w-12 text-center">
                                                    <input 
                                                        type="checkbox"
                                                        checked={paginatedDueStudents.length > 0 && paginatedDueStudents.every(s => bulkSelectedIds.has(s.reg_no))}
                                                        onChange={(e) => {
                                                            if (e.target.checked) handleSelectCurrentPage();
                                                            else handleDeselectCurrentPage();
                                                        }}
                                                        className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                                                        title="Select/Deselect visible students on this page"
                                                    />
                                                </th>
                                                <th className="p-3.5 whitespace-nowrap">Student Information</th>
                                                <th className="p-3.5 whitespace-nowrap">Course</th>
                                                <th className="p-3.5 whitespace-nowrap">WhatsApp Contact</th>
                                                <th className="p-3.5 whitespace-nowrap">Pending Breakdown</th>
                                                <th className="p-3.5 text-right whitespace-nowrap">Total Due (₹)</th>
                                                <th className="p-3.5 text-center whitespace-nowrap">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 text-xs">
                                            {paginatedDueStudents.length === 0 ? (
                                                <tr>
                                                    <td colSpan="7" className="p-12 text-center text-slate-400 font-medium">
                                                        No students found matching your filters.
                                                    </td>
                                                </tr>
                                            ) : (
                                                paginatedDueStudents.map((st, idx) => {
                                                    const isSelected = bulkSelectedIds.has(st.reg_no);
                                                    const initials = (st.name || 'ST').split(' ').map(n=>n[0]).slice(0, 2).join('').toUpperCase();
                                                    return (
                                                        <tr key={`due-${st.reg_no}`} className={`hover:bg-slate-50/90 transition-colors ${isSelected ? 'bg-emerald-50/25' : idx % 2 === 1 ? 'bg-slate-50/30' : ''}`}>
                                                            <td className="p-3.5 text-center align-middle">
                                                                <input 
                                                                    type="checkbox"
                                                                    checked={isSelected}
                                                                    onChange={() => handleToggleSelect(st.reg_no)}
                                                                    className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer"
                                                                />
                                                            </td>
                                                            <td className="p-3.5 align-middle">
                                                                <div className="flex items-center gap-2.5">
                                                                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0 border border-indigo-200">
                                                                        {initials}
                                                                    </div>
                                                                    <div>
                                                                        <p className="font-bold text-slate-900 text-sm leading-tight">{st.name}</p>
                                                                        <div className="flex items-center gap-1.5 mt-0.5">
                                                                            <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-1.5 py-0.5 rounded font-medium">{st.reg_no}</span>
                                                                            {st.father && <span className="text-[10px] text-slate-400 font-medium">c/o {st.father}</span>}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="p-3.5 align-middle">
                                                                <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-lg inline-block">
                                                                    {st.course}
                                                                </span>
                                                            </td>
                                                            <td className="p-3.5 align-middle">
                                                                {st.hasValidPhone ? (
                                                                    <div className="flex items-center gap-1.5">
                                                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                                                        <span className="text-slate-800 font-bold tracking-tight">+{st.formattedPhone}</span>
                                                                        <a
                                                                            href={`https://wa.me/${st.formattedPhone}?text=${encodeURIComponent(buildSmartMessage('fee', st, st.feeDetails) + (bulkCustomNote ? `\n\n📢 Note: ${bulkCustomNote}` : ''))}`}
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                            title="Chat directly in WhatsApp"
                                                                            className="text-emerald-600 hover:text-emerald-700 p-1 hover:bg-emerald-50 rounded transition-colors"
                                                                        >
                                                                            <FaWhatsapp className="text-sm" />
                                                                        </a>
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-rose-600 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 w-max">
                                                                        ⚠️ No Phone
                                                                    </span>
                                                                )}
                                                            </td>
                                                            <td className="p-3.5 align-middle">
                                                                <div className="flex flex-col gap-1 max-w-[280px]">
                                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                                        <span className="font-bold text-slate-700">{st.feeDetails.pendingCount} Invoices</span>
                                                                        {st.feeDetails.accruedLateFine > 0 && (
                                                                            <span className="bg-rose-100 text-rose-700 text-[10px] font-bold px-1.5 py-0.2 rounded border border-rose-200">
                                                                                +₹{st.feeDetails.accruedLateFine.toLocaleString('en-IN')} Fine
                                                                            </span>
                                                                        )}
                                                                        {!(st.feeDetails.accruedLateFine > 0) && st.feeDetails.hasOverdue && st.feeDetails.potentialLateFine > 0 && (
                                                                            <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-1.5 py-0.2 rounded border border-amber-200">
                                                                                Overdue
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex flex-wrap gap-1">
                                                                        {st.feeDetails.pendingInvoices.slice(0, 3).map((inv, iIdx) => (
                                                                            <span key={iIdx} className="text-[9px] bg-slate-100 text-slate-600 px-1 py-0.5 rounded font-medium truncate max-w-[120px]">
                                                                                {inv.fee_category}
                                                                            </span>
                                                                        ))}
                                                                        {st.feeDetails.pendingInvoices.length > 3 && (
                                                                            <span className="text-[9px] bg-slate-100 text-slate-500 px-1 py-0.5 rounded font-medium">
                                                                                +{st.feeDetails.pendingInvoices.length - 3} more
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="p-3.5 text-right align-middle font-black text-slate-900 text-base">
                                                                ₹{st.feeDetails.totalAmount.toLocaleString('en-IN')}
                                                            </td>
                                                            <td className="p-3.5 text-center align-middle">
                                                                <div className="flex items-center justify-center gap-1.5">
                                                                    <button 
                                                                        onClick={() => handleOpenWhatsAppModal(st)}
                                                                        title="Preview Formatted Message & Statement"
                                                                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer"
                                                                    >
                                                                        <FaEye className="text-xs" />
                                                                    </button>
                                                                    <button 
                                                                        onClick={() => handleOpenWhatsAppModal(st)}
                                                                        title="Send Single WhatsApp Notice"
                                                                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors cursor-pointer shadow-xs"
                                                                    >
                                                                        <FaWhatsapp className="text-sm" />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Desktop Pagination Footer */}
                                {bulkPageSize !== 'all' && totalBulkPages > 1 && (
                                    <div className="p-4 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-slate-600">
                                        <div>
                                            Showing <strong className="text-slate-900">{(bulkPage - 1) * (parseInt(bulkPageSize) || 50) + 1}</strong> to <strong className="text-slate-900">{Math.min(bulkPage * (parseInt(bulkPageSize) || 50), filteredDueStudents.length)}</strong> of <strong className="text-slate-900">{filteredDueStudents.length}</strong> students
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <button
                                                onClick={() => setBulkPage(1)}
                                                disabled={bulkPage === 1}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                « First
                                            </button>
                                            <button
                                                onClick={() => setBulkPage(p => Math.max(1, p - 1))}
                                                disabled={bulkPage === 1}
                                                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                ‹ Prev
                                            </button>

                                            <span className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg font-bold">
                                                Page {bulkPage} of {totalBulkPages}
                                            </span>

                                            <button
                                                onClick={() => setBulkPage(p => Math.min(totalBulkPages, p + 1))}
                                                disabled={bulkPage >= totalBulkPages}
                                                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                Next ›
                                            </button>
                                            <button
                                                onClick={() => setBulkPage(totalBulkPages)}
                                                disabled={bulkPage >= totalBulkPages}
                                                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                                            >
                                                Last »
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* 5. Mobile Card View (shown on mobile, hidden on md+) */}
                            <div className="block md:hidden space-y-3">
                                {paginatedDueStudents.length === 0 ? (
                                    <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 font-medium text-xs">
                                        No students found matching your filters.
                                    </div>
                                ) : (
                                    paginatedDueStudents.map((st) => {
                                        const isSelected = bulkSelectedIds.has(st.reg_no);
                                        const initials = (st.name || 'ST').split(' ').map(n=>n[0]).slice(0, 2).join('').toUpperCase();
                                        return (
                                            <div 
                                                key={`mob-due-${st.reg_no}`}
                                                className={`bg-white rounded-2xl border p-4 shadow-xs transition-all space-y-3 ${isSelected ? 'border-emerald-400 ring-2 ring-emerald-500/20 bg-emerald-50/15' : 'border-slate-200'}`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-center gap-3">
                                                        <input 
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => handleToggleSelect(st.reg_no)}
                                                            className="w-5 h-5 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer shrink-0"
                                                        />
                                                        <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0 border border-indigo-200">
                                                            {initials}
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-slate-900 text-sm leading-tight">{st.name}</h4>
                                                            <div className="flex items-center gap-1.5 mt-1">
                                                                <span className="text-[10px] bg-slate-100 text-slate-600 font-mono px-1.5 py-0.5 rounded font-medium">{st.reg_no}</span>
                                                                <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">{st.course}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="text-right shrink-0">
                                                        <p className="text-base font-black text-slate-900">₹{st.feeDetails.totalAmount.toLocaleString('en-IN')}</p>
                                                        <span className="text-[10px] text-slate-400 font-bold">{st.feeDetails.pendingCount} Dues</span>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                                                    {st.hasValidPhone ? (
                                                        <a 
                                                            href={`https://wa.me/${st.formattedPhone}?text=${encodeURIComponent(buildSmartMessage('fee', st, st.feeDetails) + (bulkCustomNote ? `\n\n📢 Note: ${bulkCustomNote}` : ''))}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg flex items-center gap-1"
                                                        >
                                                            <FaWhatsapp className="text-xs" /> +{st.formattedPhone}
                                                        </a>
                                                    ) : (
                                                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                                                            ⚠️ No Phone
                                                        </span>
                                                    )}

                                                    {st.feeDetails.accruedLateFine > 0 && (
                                                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
                                                            +₹{st.feeDetails.accruedLateFine.toLocaleString('en-IN')} Fine
                                                        </span>
                                                    )}

                                                    <button 
                                                        onClick={() => handleOpenWhatsAppModal(st)}
                                                        className="ml-auto text-[11px] font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                                                    >
                                                        <FaWhatsapp className="text-emerald-600" /> Preview
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}

                                {/* Mobile Pagination Controls */}
                                {bulkPageSize !== 'all' && totalBulkPages > 1 && (
                                    <div className="p-3.5 bg-white rounded-2xl border border-slate-200 flex items-center justify-between gap-2 text-xs font-semibold text-slate-600">
                                        <button
                                            onClick={() => setBulkPage(p => Math.max(1, p - 1))}
                                            disabled={bulkPage === 1}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 disabled:opacity-40 cursor-pointer"
                                        >
                                            ‹ Prev
                                        </button>
                                        <span>Page {bulkPage} of {totalBulkPages} ({filteredDueStudents.length})</span>
                                        <button
                                            onClick={() => setBulkPage(p => Math.min(totalBulkPages, p + 1))}
                                            disabled={bulkPage >= totalBulkPages}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 disabled:opacity-40 cursor-pointer"
                                        >
                                            Next ›
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* 6. Sticky Floating Dispatch Action Bar */}
                            <div className="sticky bottom-4 z-40 bg-white/95 backdrop-blur-xl p-3.5 sm:p-4 rounded-2xl border border-slate-300 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-slide-up">
                                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                                    <div className="flex items-center gap-2.5">
                                        <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 animate-pulse shrink-0"></span>
                                        <div>
                                            <p className="text-xs sm:text-sm font-black text-slate-900 leading-tight">
                                                {bulkStats.selectedCount} Students Selected
                                            </p>
                                            <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                                                Total Due: <strong className="text-slate-800">₹{bulkStats.selectedAmount.toLocaleString('en-IN')}</strong> • {bulkStats.selectedPhonesReady} Contacts Ready
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 w-full sm:w-auto">
                                    <button 
                                        onClick={() => handleStartBulkDispatch('email')}
                                        disabled={bulkStats.selectedCount === 0}
                                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs active:scale-95"
                                    >
                                        <FaEnvelope className="text-sm text-indigo-600" />
                                        <span>Send Email ({bulkStats.selectedCount})</span>
                                    </button>

                                    <button 
                                        onClick={handleOpenBulkWhatsAppPreview}
                                        disabled={bulkStats.selectedCount === 0}
                                        className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer active:scale-95"
                                    >
                                        <FaWhatsapp className="text-base" />
                                        <span>Send WhatsApp ({bulkStats.selectedCount})</span>
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        /* Auto-Pilot Automation Workspace */
                        <div className="space-y-4">
                            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
                                <div className="flex items-start gap-4">
                                    <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 text-2xl">
                                        <FaRobot />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-black text-slate-900">Auto-Pilot Recurring WhatsApp Fee Reminders</h3>
                                        <p className="text-xs sm:text-sm text-slate-500 mt-1">
                                            Eliminate manual work. NovaMsg will automatically calculate pending dues, include late fine calculations, and broadcast official reminders to parents every month on your specified schedule.
                                        </p>
                                    </div>
                                </div>

                                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-50 to-indigo-50/30 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div>
                                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Automation Master Status</span>
                                        <h4 className="text-base font-extrabold text-slate-900 mt-0.5">
                                            {automationConfig.enabled ? '🟢 Auto-Pilot is Active' : '⚪ Auto-Pilot is Paused'}
                                        </h4>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {automationConfig.enabled 
                                                ? `Scheduled to broadcast on the ${automationConfig.scheduleDay}th of every month at ${automationConfig.scheduleTime}` 
                                                : 'Enable this switch to start automatic recurring monthly dispatches.'}
                                        </p>
                                    </div>

                                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input 
                                            type="checkbox" 
                                            checked={automationConfig.enabled}
                                            onChange={e => setAutomationConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                                            className="sr-only peer"
                                        />
                                        <div className="w-14 h-7 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                                            <FaCalendarAlt className="text-indigo-600" />
                                            Trigger Day of the Month
                                        </label>
                                        <select 
                                            value={automationConfig.scheduleDay}
                                            onChange={e => setAutomationConfig(prev => ({ ...prev, scheduleDay: parseInt(e.target.value) }))}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer"
                                        >
                                            <option value={1}>1st of every month (Month Opening)</option>
                                            <option value={5}>5th of every month (Early Cycle)</option>
                                            <option value={10}>10th of every month (Standard Due Date)</option>
                                            <option value={15}>15th of every month (Mid-Month)</option>
                                            <option value={20}>20th of every month (Late Notice)</option>
                                            <option value={25}>25th of every month (Final Cycle)</option>
                                        </select>
                                        <p className="text-[11px] text-slate-400">The date on which automated fee notices will trigger automatically.</p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                                            <FaClock className="text-indigo-600" />
                                            Preferred Dispatch Time
                                        </label>
                                        <select 
                                            value={automationConfig.scheduleTime}
                                            onChange={e => setAutomationConfig(prev => ({ ...prev, scheduleTime: e.target.value }))}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white cursor-pointer"
                                        >
                                            <option value="09:00">09:00 AM (Morning Peak)</option>
                                            <option value="10:00">10:00 AM (Recommended)</option>
                                            <option value="12:00">12:00 PM (Noon)</option>
                                            <option value="17:00">05:00 PM (Evening)</option>
                                        </select>
                                        <p className="text-[11px] text-slate-400">Notices are sent during business hours to ensure high parent engagement.</p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                                            Target Student Audience
                                        </label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setAutomationConfig(prev => ({ ...prev, targetAudience: 'all_dues' }))}
                                                className={`p-3 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${automationConfig.targetAudience === 'all_dues' ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                                            >
                                                <span className="block font-black text-sm">All Pending Dues</span>
                                                <span className="text-[10px] text-slate-500 font-normal">Any student with uncollected balance</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setAutomationConfig(prev => ({ ...prev, targetAudience: 'overdue_only' }))}
                                                className={`p-3 rounded-xl border text-xs font-bold text-left transition-all cursor-pointer ${automationConfig.targetAudience === 'overdue_only' ? 'border-rose-600 bg-rose-50/50 text-rose-900' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                                            >
                                                <span className="block font-black text-sm">Overdue Only 🚨</span>
                                                <span className="text-[10px] text-slate-500 font-normal">Only students past due date</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-1.5 flex flex-col justify-center">
                                        <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                                            Smart Policy Enforcement
                                        </label>
                                        <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100 transition-colors">
                                            <input 
                                                type="checkbox"
                                                checked={automationConfig.includeLateFineWarning}
                                                onChange={e => setAutomationConfig(prev => ({ ...prev, includeLateFineWarning: e.target.checked }))}
                                                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 mt-0.5 shrink-0"
                                            />
                                            <div>
                                                <span className="text-xs font-bold text-slate-800 block">Smart Late Fine Calculation</span>
                                                <span className="text-[11px] text-slate-500 block">Automatically recalculate accrued penalty and warn of upcoming late fees in accordance with school rules.</span>
                                            </div>
                                        </label>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-black text-slate-700 uppercase tracking-wider block">
                                        Recurring Note to Parents (Optional)
                                    </label>
                                    <textarea 
                                        rows={3}
                                        value={automationConfig.customNote}
                                        onChange={e => setAutomationConfig(prev => ({ ...prev, customNote: e.target.value }))}
                                        placeholder="e.g. Fees can also be cleared via UPI in the student portal, or cash at the administration counter between 10am to 3pm."
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white resize-none"
                                    />
                                </div>

                                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
                                    {automationSavedToast ? (
                                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                                            <FaCheck /> Automation Settings Saved Successfully!
                                        </span>
                                    ) : (
                                        <span className="text-xs text-slate-400">
                                            Last run: {automationConfig.lastRunDate ? new Date(automationConfig.lastRunDate).toLocaleDateString('en-IN') : 'No previous automated run recorded'}
                                        </span>
                                    )}

                                    <button 
                                        type="button"
                                        onClick={handleSaveAutomation}
                                        disabled={savingAutomation}
                                        className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                    >
                                        <FaSave />
                                        <span>{savingAutomation ? 'Saving...' : 'Save Automation Settings'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>

      {selectedStudentStatement && (() => {
          const trueLedger = getTrueStudentLedger(selectedStudentStatement.reg_no, selectedStudentStatement.id || selectedStudentStatement.student_id);
          const paidInvoices = trueLedger.rawInvs.filter(i => i.status === 'Paid');
          const pendingInvoices = trueLedger.rawInvs.filter(i => i.status !== 'Paid');

          const modalContent = (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex justify-center items-center p-4 sm:p-6 animate-fade-in">
                <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
                    <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50 shrink-0">
                        <div>
                            <h3 className="text-xl font-black text-slate-900">Student Dossier</h3>
                            <p className="text-sm text-slate-500 font-medium">Financial & Administrative Records for {selectedStudentStatement.name}</p>
                        </div>
                        <div className="flex gap-3">
                            {activeModalTab === 'Ledger' && (
                                <button onClick={() => exportStudentStatementPDF(selectedStudentStatement)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-xl text-sm transition-colors shadow-sm flex items-center gap-2">
                                    <span>📄</span> Download PDF
                                </button>
                            )}
                            <button onClick={() => setSelectedStudentStatement(null)} className="text-slate-400 hover:text-red-500 text-2xl font-black w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors">✕</button>
                        </div>
                    </div>

                    {/* MODAL TABS */}
                    <div className="flex border-b border-slate-200 bg-white px-6 shrink-0">
                        <button onClick={() => setActiveModalTab('Ledger')} className={`py-4 px-6 font-black text-sm transition-all duration-300 ${activeModalTab === 'Ledger' ? 'border-b-4 border-indigo-600 text-indigo-700' : 'text-slate-400 hover:text-slate-700'}`}>
                            Fee Ledger
                        </button>
                        <button onClick={() => setActiveModalTab('Timeline')} className={`py-4 px-6 font-black text-sm transition-all duration-300 ${activeModalTab === 'Timeline' ? 'border-b-4 border-indigo-600 text-indigo-700' : 'text-slate-400 hover:text-slate-700'}`}>
                            Timeline & Remarks
                        </button>
                    </div>

                    <div className="p-6 md:p-8 overflow-y-auto bg-slate-50 custom-scrollbar flex-1">
                        {activeModalTab === 'Ledger' ? (
                            <>
                                <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 flex flex-col lg:flex-row justify-between gap-6 shadow-sm">
                                    <div>
                                        <h2 className="text-2xl font-black text-slate-900 mb-1">{selectedStudentStatement.name}</h2>
                                        <p className="text-sm text-slate-600 mb-1"><strong>Father's Name:</strong> {selectedStudentStatement.father}</p>
                                        <p className="text-xs text-slate-500 font-medium mb-1">
                                        <strong>📞 Phone:</strong> {selectedStudentStatement.phone || 'N/A'} &nbsp;|&nbsp; <strong>✉️ Email:</strong> {selectedStudentStatement.email || 'N/A'}
                                        </p>
                                        
                                        <div className="flex flex-wrap gap-2 mt-3">
                                            <span className="bg-slate-100 border border-slate-200 text-slate-600 text-xs font-mono font-bold px-3 py-1 rounded-lg">{selectedStudentStatement.reg_no}</span>
                                            <span className="bg-indigo-50 text-indigo-700 text-xs font-black px-3 py-1 rounded-lg uppercase tracking-widest">🎯 {selectedStudentStatement.course}</span>
                                        </div>
                                    </div>
                                    
                                    <div className="flex flex-wrap gap-4">
                                        <div className="bg-white border-b-4 border-blue-500 rounded-xl p-4 min-w-[100px] text-center shadow-sm flex-1">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Online Cleared</p>
                                            <h3 className="text-xl font-black text-blue-600">₹{trueLedger.onlinePaid.toLocaleString('en-IN')}</h3>
                                            <p className="text-[10px] font-bold text-slate-400 mt-1">{trueLedger.onlineCount} Payments</p>
                                        </div>
                                        <div className="bg-white border-b-4 border-amber-500 rounded-xl p-4 min-w-[100px] text-center shadow-sm flex-1">
                                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Cash Cleared</p>
                                            <h3 className="text-xl font-black text-amber-600">₹{trueLedger.cashPaid.toLocaleString('en-IN')}</h3>
                                            <p className="text-[10px] font-bold text-slate-400 mt-1">{trueLedger.cashCount} Payments</p>
                                        </div>
                                        <div className="bg-red-50 border-b-4 border-red-500 rounded-xl p-4 min-w-[100px] text-center shadow-sm flex-1">
                                            <p className="text-[9px] font-black text-red-400 uppercase tracking-widest mb-1">Pending Dues</p>
                                            <h3 className="text-xl font-black text-red-600">₹{trueLedger.totalPending.toLocaleString('en-IN')}</h3>
                                            <p className="text-[10px] font-bold text-slate-400 mt-1">{trueLedger.pendingCount} Invoices</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-between items-center border-b-2 border-slate-200 pb-2 mb-4">
                                    <h4 className="font-black text-slate-800 text-sm uppercase tracking-widest">Pending & Unpaid Dues</h4>
                                    {trueLedger.totalPending > 0 && (
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={() => handleSendReminder(selectedStudentStatement.reg_no)}
                                                disabled={sendingReminder === selectedStudentStatement.reg_no}
                                                className="bg-amber-50 hover:bg-amber-100 text-amber-700 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-1.5 border border-amber-200 shadow-sm disabled:opacity-50"
                                            >
                                                <FaEnvelope /> {sendingReminder === selectedStudentStatement.reg_no ? 'Sending...' : 'Email'}
                                            </button>

                                            {isWhatsAppEnabled && (
                                                <button 
                                                    onClick={() => handleOpenWhatsAppModal({ ...selectedStudentStatement, totalPending: trueLedger.totalPending })}
                                                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-1.5 border border-emerald-200 shadow-sm cursor-pointer"
                                                >
                                                    <FaWhatsapp className="text-emerald-600 text-sm" /> WhatsApp Reminder
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                                <table className="w-full text-left mb-8 border-collapse bg-white rounded-xl shadow-sm overflow-hidden">
                                    <thead className="bg-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                        <tr><th className="p-4">Description</th><th className="p-4">Due Date</th><th className="p-4 text-right">Amount</th></tr>
                                    </thead>
                                    <tbody>
                                        {pendingInvoices.length === 0 ? (
                                            <tr><td colSpan="3" className="p-6 text-center text-emerald-600 font-bold bg-emerald-50">🎉 This student has fully cleared all pending dues!</td></tr>
                                        ) : (
                                            pendingInvoices.map((inv, idx) => (
                                                <tr key={`stmt-pend-${inv.id}-${idx}`} className="border-t border-slate-100 hover:bg-slate-50">
                                                    <td className="p-4 font-bold text-slate-700 text-sm">{inv.fee_category}</td>
                                                    <td className="p-4 text-xs text-red-500 font-bold">{inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN') : 'N/A'}</td>
                                                    <td className="p-4 text-right align-top whitespace-nowrap">{renderAmount(inv)}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>

                                <h4 className="font-black text-slate-800 text-sm uppercase tracking-widest border-b-2 border-slate-200 pb-2 mb-4">Verified Payment History</h4>
                                <table className="w-full text-left border-collapse bg-white rounded-xl shadow-sm overflow-hidden">
                                    <thead className="bg-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                        <tr><th className="p-4">Description</th><th className="p-4">Date Paid</th><th className="p-4">Mode & Trace</th><th className="p-4 text-right">Amount</th></tr>
                                    </thead>
                                    <tbody>
                                        {paidInvoices.length === 0 ? (
                                            <tr><td colSpan="4" className="p-6 text-center text-slate-400 font-bold">No payment history found.</td></tr>
                                        ) : (
                                            paidInvoices.map((inv, idx) => (
                                                <tr key={`stmt-paid-${inv.id}-${idx}`} className="border-t border-slate-100 hover:bg-slate-50">
                                                    <td className="p-4 font-bold text-slate-700 text-sm">{inv.fee_category}</td>
                                                    <td className="p-4 text-xs text-slate-500 font-bold">{new Date(inv.paid_on).toLocaleDateString('en-IN')}</td>
                                                    <td className="p-4"><span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-1 rounded font-bold uppercase">{getDisplayMethod(inv)}</span> <span className="text-[10px] font-mono text-slate-400 block mt-1 truncate max-w-[150px]">{inv.transaction_id || '-'}</span></td>
                                                    <td className="p-4 text-right align-top whitespace-nowrap">{renderAmount(inv)}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </>
                        ) : (
                            <div className="flex flex-col lg:flex-row gap-6">
                                {/* TIMELINE FORM */}
                                <div className="lg:w-[40%] shrink-0">
                                    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition-all duration-300 ${editTimelineId ? 'border-amber-400 shadow-amber-100' : 'border-indigo-100'}`}>
                                        <div className={`p-4 border-b flex justify-between items-center ${editTimelineId ? 'bg-amber-50 border-amber-200' : 'bg-indigo-50/50 border-indigo-100'}`}>
                                            <h4 className={`text-sm font-black uppercase tracking-widest flex items-center gap-2 ${editTimelineId ? 'text-amber-700' : 'text-indigo-900'}`}>
                                                {editTimelineId ? <><FaEdit /> Edit Entry</> : <><FaClipboardList /> Add Entry</>}
                                            </h4>
                                            {editTimelineId && (
                                                <button onClick={() => { setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="text-xs font-bold text-amber-800 hover:underline">
                                                    Cancel Edit
                                                </button>
                                            )}
                                        </div>
                                        <form onSubmit={submitTimelineEntry} className="p-5 space-y-4">
                                            <input type="text" placeholder="Title (e.g., Warning Letter)" value={newTimeline.title} onChange={e => setNewTimeline({...newTimeline, title: e.target.value})} required className="w-full text-sm p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 font-bold" />
                                            
                                            <select value={newTimeline.category} onChange={e => setNewTimeline({...newTimeline, category: e.target.value})} className="w-full text-sm p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 font-bold text-slate-700 cursor-pointer">
                                                <option value="Info">📘 Info</option>
                                                <option value="Warning">🔴 Warning</option>
                                                <option value="Appreciation">⭐ Appreciation</option>
                                                <option value="Fee Reminder">💰 Fee Reminder</option>
                                            </select>
                                            
                                            <textarea placeholder="Write remarks here..." value={newTimeline.message} onChange={e => setNewTimeline({...newTimeline, message: e.target.value})} required className="w-full text-sm p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-indigo-500 font-medium" rows="3"></textarea>
                                            
                                            <div className="space-y-3">
                                                <label className="flex items-center gap-2 cursor-pointer group bg-slate-50 border border-slate-200 px-4 py-3 rounded-lg shadow-sm">
                                                    <input type="checkbox" checked={newTimeline.is_visible_to_student} onChange={e => setNewTimeline({...newTimeline, is_visible_to_student: e.target.checked})} className="w-4 h-4 accent-indigo-600" />
                                                    <span className={`text-xs font-black uppercase tracking-wider flex items-center gap-2 ${newTimeline.is_visible_to_student ? 'text-indigo-600' : 'text-slate-500'}`}>
                                                        {newTimeline.is_visible_to_student ? <><FaEye className="text-indigo-600"/> Visible to Student</> : <><FaLock className="text-slate-400"/> Hidden (Admin Only)</>}
                                                    </span>
                                                </label>
                                                
                                                <div className="flex items-center gap-3 w-full overflow-hidden">
                                                    <label className="shrink-0 bg-white border border-slate-200 px-4 py-2 rounded-lg text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-100 flex items-center gap-2 shadow-sm">
                                                        <FaPaperclip /> {editTimelineId ? 'Replace File' : 'Attach File'}
                                                        <input type="file" className="hidden" onChange={e => setNewTimeline({...newTimeline, attachment: e.target.files[0]})} />
                                                    </label>
                                                    {newTimeline.attachment && <span className="text-[10px] text-emerald-600 font-bold truncate">{newTimeline.attachment.name}</span>}
                                                </div>
                                                
                                                <button type="submit" disabled={isSubmittingTimeline} className={`w-full text-white font-bold text-sm px-5 py-3 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 ${editTimelineId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-black'}`}>
                                                    <FaSave /> {isSubmittingTimeline ? 'Saving...' : (editTimelineId ? 'Update Entry' : 'Post Entry')}
                                                </button>
                                            </div>
                                        </form>
                                    </div>
                                </div>

                                {/* TIMELINE HISTORY */}
                                <div className="lg:w-[60%] bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col min-h-[400px]">
                                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3 mb-5">Historical Records</h4>
                                    
                                    {timelineLoading ? (
                                        <div className="flex-1 flex items-center justify-center text-slate-400 font-bold animate-pulse text-sm">Loading records...</div>
                                    ) : timeline.length === 0 ? (
                                        <div className="flex-1 flex items-center justify-center text-slate-400 font-medium text-sm">No timeline entries found for this student.</div>
                                    ) : (
                                        <div className="space-y-5 overflow-y-auto pr-2 custom-scrollbar">
                                            {timeline.map(entry => (
                                                <div key={entry.id} className="relative pl-10 pb-2 group">
                                                    <div className="absolute left-0 top-0 h-full w-px bg-slate-200 ml-4 group-last:bg-transparent"></div>
                                                    <div className="absolute left-0 top-0 border-[3px] border-white shadow-sm rounded-full bg-white z-10">
                                                        {getTimelineIcon(entry.category)}
                                                    </div>
                                                    <div className={`bg-slate-50 border ${entry.id === editTimelineId ? 'border-amber-300 ring-2 ring-amber-100' : 'border-slate-200'} p-4 rounded-2xl shadow-sm hover:shadow-md transition-shadow`}>
                                                        <div className="flex flex-col sm:flex-row justify-between items-start gap-2 mb-3">
                                                            <div>
                                                                <h5 className="font-bold text-slate-900 text-sm leading-tight">{entry.title}</h5>
                                                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">{new Date(entry.created_at).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}</p>
                                                            </div>
                                                            <div className="flex items-center gap-2 shrink-0">
                                                                <button onClick={() => toggleTimelineVisibility(entry.id, entry.is_visible_to_student)} title="Toggle Student Visibility" className={`flex items-center gap-1.5 px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider border transition-colors ${entry.is_visible_to_student ? 'bg-indigo-50 text-indigo-600 border-indigo-200' : 'bg-slate-200 text-slate-500 border-slate-300'}`}>
                                                                    {entry.is_visible_to_student ? <><FaEye /> Visible</> : <><FaLock /> Hidden</>}
                                                                </button>
                                                                <button onClick={() => handleEditTimelineClick(entry)} className="text-indigo-500 hover:text-indigo-700 bg-white border border-slate-200 rounded p-1.5 shadow-sm"><FaEdit /></button>
                                                                <button onClick={() => deleteTimelineEntry(entry.id)} className="text-red-400 hover:text-red-600 bg-white border border-slate-200 rounded p-1.5 shadow-sm"><FaTrashAlt /></button>
                                                            </div>
                                                        </div>
                                                        <p className="text-slate-700 text-sm font-medium leading-relaxed bg-white p-3 rounded-xl border border-slate-100 whitespace-pre-wrap">{entry.message}</p>
                                                        {entry.attachment_url && (
                                                            <div className="mt-4">
                                                                <a href={`https://cfac.in/api${entry.attachment_url}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors">
                                                                    <FaPaperclip /> View Attachment
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
          );

          if (typeof document !== 'undefined') {
              return createPortal(modalContent, document.body);
          }
          return null;
      })()}

      {/* WHATSAPP FEE REMINDER MODAL */}
      {waModal.isOpen && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300 font-sans">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200 flex flex-col max-h-[92vh]">
                  
                  {/* Header */}
                  <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 flex justify-between items-center text-white shrink-0 shadow-sm">
                      <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-2xl shadow-inner">
                              <FaWhatsapp className="text-white" />
                          </div>
                          <div>
                              <h3 className="font-black text-lg leading-tight">Send WhatsApp Fee Reminder</h3>
                              <p className="text-[11px] text-emerald-100 font-medium mt-0.5">Direct Parent Fee Communication</p>
                          </div>
                      </div>
                      <button 
                          onClick={() => setWaModal(prev => ({ ...prev, isOpen: false }))} 
                          className="w-8 h-8 bg-black/10 hover:bg-black/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center text-white"
                      >
                          <FaTimes />
                      </button>
                  </div>

                  <div className="p-6 overflow-y-auto custom-scrollbar space-y-4">
                      
                      {/* Student Info Card */}
                      {waModal.student && (
                          <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl flex items-center justify-between">
                              <div>
                                  <h4 className="font-extrabold text-slate-900 text-sm">{waModal.student.name}</h4>
                                  <div className="flex items-center gap-2 mt-1">
                                      <span className="bg-white border border-slate-200 text-slate-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                                          {waModal.student.reg_no || waModal.student.registration_no || 'N/A'}
                                      </span>
                                      <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded uppercase">
                                          {waModal.student.course || 'General'}
                                      </span>
                                  </div>
                              </div>
                              {waModal.phone && (
                                  <div className="text-right">
                                      <span className="text-[10px] font-bold text-slate-400 uppercase block">Phone</span>
                                      <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                          +91 {waModal.phone}
                                      </span>
                                  </div>
                              )}
                          </div>
                      )}

                      {/* Template Type Selector */}
                      <div>
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1.5">Select Message Template</label>
                          <div className="grid grid-cols-3 gap-2">
                              <button
                                  type="button"
                                  onClick={() => handleWaTypeChange('fee')}
                                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center ${
                                      waModal.messageType === 'fee'
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                              >
                                  💰 Fee Due
                              </button>
                              <button
                                  type="button"
                                  onClick={() => handleWaTypeChange('notice')}
                                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center ${
                                      waModal.messageType === 'notice'
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                              >
                                  📢 Notice
                              </button>
                              <button
                                  type="button"
                                  onClick={() => handleWaTypeChange('schedule')}
                                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center ${
                                      waModal.messageType === 'schedule'
                                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                  }`}
                              >
                                  📅 Exam / Class
                              </button>
                          </div>
                      </div>

                      {/* Dynamic Fee & Late Fine Breakdown Card */}
                      {waModal.messageType === 'fee' && (
                          waModal.loadingInvoices ? (
                              <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 flex items-center gap-3 animate-pulse">
                                  <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 font-bold shrink-0">
                                      <FaHourglassHalf className="animate-spin text-base" />
                                  </div>
                                  <div>
                                      <p className="text-xs font-bold text-amber-900">Calculating fees & checking overdue status...</p>
                                      <p className="text-[10px] text-amber-700">Verifying penalty records with central database</p>
                                  </div>
                              </div>
                          ) : (
                              <div className="bg-gradient-to-br from-slate-50 to-slate-100/70 border border-slate-200 rounded-2xl p-4 space-y-3">
                                  <div className="flex items-center justify-between">
                                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">Live Fee & Fine Calculation</span>
                                      {waModal.feeBreakdown?.pendingCount > 0 ? (
                                          <span className="bg-red-50 text-red-600 border border-red-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                              {waModal.feeBreakdown.pendingCount} Month(s) Pending
                                          </span>
                                      ) : (
                                          <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                              All Dues Cleared
                                          </span>
                                      )}
                                  </div>

                                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
                                          <p className="text-[10px] font-bold text-slate-400 uppercase">Total Payable</p>
                                          <p className="text-base sm:text-lg font-black text-slate-900">₹{(waModal.feeBreakdown?.totalAmount || 0).toLocaleString('en-IN')}</p>
                                      </div>
                                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
                                          <p className="text-[10px] font-bold text-slate-400 uppercase">Base Tuition</p>
                                          <p className="text-base sm:text-lg font-black text-slate-700">₹{(waModal.feeBreakdown?.baseAmount || 0).toLocaleString('en-IN')}</p>
                                      </div>
                                      <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
                                          <p className="text-[10px] font-bold text-slate-400 uppercase">Late Fine</p>
                                          <p className={`text-base sm:text-lg font-black ${(waModal.feeBreakdown?.accruedLateFine || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                              {(waModal.feeBreakdown?.accruedLateFine || 0) > 0 ? `+ ₹${waModal.feeBreakdown.accruedLateFine.toLocaleString('en-IN')}` : '₹0.00'}
                                          </p>
                                      </div>
                                  </div>

                                  {/* Smart Fine & Overdue Notice Alerts */}
                                  {(waModal.feeBreakdown?.accruedLateFine || 0) > 0 && (
                                      <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
                                          <FaExclamationTriangle className="text-red-500 shrink-0 mt-0.5" />
                                          <span>Late fine of ₹{waModal.feeBreakdown.accruedLateFine.toLocaleString('en-IN')} has already been applied and is included in the total payable amount.</span>
                                      </div>
                                  )}
                                  {!(waModal.feeBreakdown?.accruedLateFine > 0) && waModal.feeBreakdown?.hasOverdue && (waModal.feeBreakdown?.potentialLateFine || 0) > 0 && (
                                      <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-start gap-2">
                                          <FaExclamationCircle className="text-amber-600 shrink-0 mt-0.5" />
                                          <span>Overdue Notice: Payment is past due. A late fine of ₹{waModal.feeBreakdown.potentialLateFine.toLocaleString('en-IN')} will apply if not cleared immediately.</span>
                                      </div>
                                  )}
                                  {!(waModal.feeBreakdown?.accruedLateFine > 0) && !waModal.feeBreakdown?.hasOverdue && waModal.feeBreakdown?.nearestDueDate && (
                                      <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold flex items-start gap-2">
                                          <FaInfoCircle className="text-blue-500 shrink-0 mt-0.5" />
                                          <span>Due Date: Clear on or before <strong>{new Date(waModal.feeBreakdown.nearestDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong> to avoid late fine charges.</span>
                                      </div>
                                  )}

                                  {/* Pending Invoices Badges */}
                                  {waModal.feeBreakdown?.pendingInvoices && waModal.feeBreakdown.pendingInvoices.length > 0 && (
                                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                          <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Pending:</span>
                                          {waModal.feeBreakdown.pendingInvoices.map((inv, i) => (
                                              <span key={i} className="text-[10px] font-bold bg-white text-slate-700 px-2 py-0.5 rounded-md border border-slate-200 shadow-xs">
                                                  {inv.fee_category} (₹{parseFloat(inv.amount).toLocaleString('en-IN')})
                                              </span>
                                          ))}
                                      </div>
                                  )}
                              </div>
                          )
                      )}

                      {/* Gateway Connection / Sender Info Bar */}
                      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                              <span className={`w-2.5 h-2.5 rounded-full ${waModal.gatewayStatus?.isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
                              <span className="font-bold text-slate-700">Official Sender:</span>
                              <span className="font-mono text-emerald-700 font-bold">
                                  {waModal.gatewayStatus?.phone ? `+${waModal.gatewayStatus.phone}` : (waModal.gatewayStatus?.loaded ? 'Not Connected' : 'Checking line...')}
                              </span>
                          </div>
                          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-black text-slate-700 shadow-2xs">
                              <span className="text-slate-400">Wallet:</span>
                              <span className="text-emerald-600">₹{waModal.gatewayStatus?.balance !== undefined ? Number(waModal.gatewayStatus.balance).toFixed(2) : '0.00'}</span>
                          </div>
                      </div>

                      {/* Success / Delivery Confirmation Card */}
                      {waModal.sendSuccess && (
                          <div className="p-3.5 bg-emerald-50 border-2 border-emerald-400 rounded-2xl text-emerald-900 text-xs font-bold space-y-1 animate-fade-in shadow-xs">
                              <div className="flex items-center gap-2 text-sm text-emerald-700 font-black">
                                  <FaCheckCircle className="text-emerald-600 text-base shrink-0" />
                                  <span>WhatsApp Notice Delivered Successfully!</span>
                              </div>
                              <p className="text-[11px] text-emerald-800 font-medium pl-6">
                                  {waModal.sendSuccess}
                              </p>
                              <div className="flex items-center justify-between pl-6 pt-1 text-[10px] text-emerald-700 font-mono">
                                  <span>Cost: ₹0.40 deducted</span>
                                  <span>Current Balance: ₹{waModal.gatewayStatus?.balance !== undefined ? Number(waModal.gatewayStatus.balance).toFixed(2) : '0.00'}</span>
                              </div>
                          </div>
                      )}
                      {waModal.sendError && (
                          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center gap-2 animate-fade-in">
                              <FaExclamationCircle className="text-red-600 shrink-0 text-sm" />
                              <span>{waModal.sendError}</span>
                          </div>
                      )}

                      {/* Official Meta Template Live Preview Bubble */}
                      <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">WhatsApp Message Preview (Pre-Approved Template)</span>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">Meta Template: fee_payment_direct_link</span>
                          </div>

                          <div className="bg-[#efeae2] p-3.5 rounded-2xl border border-slate-200 relative overflow-hidden shadow-inner">
                              <div className="bg-white rounded-2xl rounded-tl-xs p-3.5 shadow-sm max-w-[95%] border border-slate-100 space-y-2 text-xs">
                                  <div className="flex items-center gap-1.5 text-emerald-700 font-black text-[11px] border-b border-slate-100 pb-1.5">
                                      <FaWhatsapp className="text-emerald-500 text-sm" />
                                      <span>{school?.name || 'School Name'}</span>
                                      <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold ml-auto">Official Notice</span>
                                  </div>
                                  <p className="font-bold text-slate-800 text-[11px]">
                                      Dear Parent <span className="text-slate-900 font-black">{waModal.student?.father || waModal.student?.guardian_name || 'Parent'}</span>,
                                  </p>
                                  <p className="text-slate-600 text-[11px] leading-relaxed">
                                      This is an official communication regarding the pending tuition fee for student:
                                  </p>
                                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-[11px]">
                                      <div className="flex justify-between">
                                          <span className="text-slate-500">Student:</span>
                                          <span className="font-bold text-slate-800">{waModal.student?.name || waModal.student?.student_name || 'Student'}</span>
                                      </div>
                                      <div className="flex justify-between">
                                          <span className="text-slate-500">Pending Amount:</span>
                                          <span className="font-black text-red-600">₹{(waModal.feeBreakdown?.totalAmount || 0).toLocaleString('en-IN')}</span>
                                      </div>
                                      <div className="flex justify-between">
                                          <span className="text-slate-500">Due Date:</span>
                                          <span className="font-bold text-slate-700">
                                              {waModal.feeBreakdown?.nearestDueDate 
                                                  ? new Date(waModal.feeBreakdown.nearestDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) 
                                                  : '15th of this month'}
                                          </span>
                                      </div>
                                  </div>
                                  <p className="text-[10px] text-slate-500 italic">
                                      * Please pay on or before the due date to avoid late fine charges.
                                  </p>
                                  <div className="text-[9px] text-slate-400 text-right flex items-center justify-end gap-1 font-mono pt-1">
                                      <span>{new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                                      <span className="text-emerald-500">✓✓</span>
                                  </div>
                              </div>
                          </div>
                      </div>

                      {/* Phone Number Field */}
                      <div>
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Parent / Student WhatsApp Number</label>
                          <div className="relative">
                              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">+91</span>
                              <input 
                                  type="text"
                                  value={waModal.phone}
                                  onChange={(e) => setWaModal(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '') }))}
                                  placeholder="10-digit mobile number"
                                  className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                              />
                          </div>
                      </div>

                      {/* Message Body */}
                      <div>
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Message Preview (Editable for Web Fallback)</label>
                          <textarea
                              rows={4}
                              value={waModal.customMessage}
                              onChange={(e) => setWaModal(prev => ({ ...prev, customMessage: e.target.value }))}
                              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white leading-relaxed resize-none custom-scrollbar"
                          />
                      </div>

                  </div>

                  {/* Footer Actions */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-2 shrink-0 pb-safe">
                      {waModal.sendSuccess ? (
                          <button
                              type="button"
                              onClick={() => setWaModal(prev => ({ ...prev, isOpen: false, sendSuccess: null }))}
                              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                          >
                              <FaCheckCircle className="text-base" />
                              <span>Delivery Confirmed — Close</span>
                          </button>
                      ) : (
                          <>
                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                  <button
                                      type="button"
                                      onClick={handleCopyWaText}
                                      className="flex-1 sm:flex-initial py-2 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
                                  >
                                      {waModal.copied ? "✅ Copied" : "📋 Copy"}
                                  </button>
                                  <button
                                      type="button"
                                      onClick={handleSendWaDirect}
                                      title="Open directly in personal WhatsApp Web"
                                      className="flex-1 sm:flex-initial py-2 px-3 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                  >
                                      <FaWhatsapp className="text-sm" />
                                      <span>Web Fallback</span>
                                  </button>
                              </div>

                              <button
                                  type="button"
                                  disabled={waModal.isSending || !waModal.phone}
                                  onClick={handleSendOfficialWa}
                                  className={`flex-1 w-full py-2.5 px-4 rounded-xl text-white text-xs font-black shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                                      waModal.isSending || !waModal.phone
                                          ? 'bg-slate-400 cursor-not-allowed shadow-none'
                                          : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 shadow-emerald-600/25'
                                  }`}
                              >
                                  {waModal.isSending ? (
                                      <>
                                          <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                          <span>Dispatching via Meta API...</span>
                                      </>
                                  ) : (
                                      <>
                                          <FaWhatsapp className="text-base" />
                                          <span>Send Official Meta WhatsApp (₹0.40)</span>
                                      </>
                                  )}
                              </button>
                          </>
                      )}
                  </div>

              </div>
          </div>
      , document.body)}

      {/* BULK WHATSAPP PREVIEW & CONFIRMATION MODAL */}
      {bulkPreviewModal.isOpen && createPortal(
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[99999] flex justify-center items-center p-4 sm:p-6 animate-fade-in">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-100">
                  {/* Modal Header */}
                  <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-emerald-50 via-teal-50 to-slate-50 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-2xl bg-emerald-600 text-white text-xl shadow-md shadow-emerald-600/20">
                              <FaWhatsapp />
                          </div>
                          <div>
                              <h3 className="font-black text-sm sm:text-base text-slate-800">
                                  Review Bulk WhatsApp Dispatch
                              </h3>
                              <p className="text-[11px] text-slate-500 font-medium">
                                  Verify recipients, live template preview, and wallet cost before starting.
                              </p>
                          </div>
                      </div>
                      <button 
                          onClick={() => setBulkPreviewModal(prev => ({ ...prev, isOpen: false }))}
                          className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer border border-slate-200"
                      >
                          <FaTimes className="text-xs" />
                      </button>
                  </div>

                  {/* Modal Body */}
                  <div className="p-4 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">
                      {/* Metric Summary Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Recipients</p>
                              <p className="text-base font-black text-slate-800">{bulkStats.selectedCount}</p>
                              <span className="text-[9px] text-emerald-600 font-bold">{bulkStats.selectedPhonesReady} ready</span>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Total Dues</p>
                              <p className="text-base font-black text-slate-800">₹{bulkStats.selectedAmount.toLocaleString('en-IN')}</p>
                              <span className="text-[9px] text-slate-400">across queue</span>
                          </div>
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Rate</p>
                              <p className="text-base font-black text-emerald-700">₹0.40</p>
                              <span className="text-[9px] text-slate-400">per notice</span>
                          </div>
                          <div className={`p-2.5 rounded-xl border ${
                              (bulkPreviewModal.gatewayStatus?.balance || 0) >= (bulkStats.selectedCount * 0.40)
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : 'bg-red-50 border-red-200'
                          }`}>
                              <p className="text-[10px] font-bold text-slate-400 uppercase">Est. Cost</p>
                              <p className="text-base font-black text-slate-900">₹{(bulkStats.selectedCount * 0.40).toFixed(2)}</p>
                              <span className={`text-[9px] font-bold ${
                                  (bulkPreviewModal.gatewayStatus?.balance || 0) >= (bulkStats.selectedCount * 0.40)
                                      ? 'text-emerald-700'
                                      : 'text-red-600'
                              }`}>
                                  Bal: ₹{Number(bulkPreviewModal.gatewayStatus?.balance || 0).toFixed(2)}
                              </span>
                          </div>
                      </div>

                      {/* Official Sender Banner */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                              <span className="font-bold text-slate-700">Official Sender Line:</span>
                              <span className="font-mono font-black text-emerald-700">
                                  {bulkPreviewModal.gatewayStatus?.phone ? `+${bulkPreviewModal.gatewayStatus.phone}` : 'Checking line...'}
                              </span>
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                              Meta Verified
                          </span>
                      </div>

                      {/* Live WhatsApp Chat Bubble Preview */}
                      <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                  Live WhatsApp Template Preview (Sample)
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                                  Template: fee_payment_direct_link
                              </span>
                          </div>

                          <div className="bg-[#efeae2] p-4 rounded-2xl border border-slate-200 shadow-inner">
                              <div className="bg-white rounded-2xl rounded-tl-xs p-3.5 shadow-sm max-w-[92%] border border-slate-100 space-y-2 text-xs">
                                  <div className="flex items-center gap-1.5 text-emerald-700 font-black text-[11px] border-b border-slate-100 pb-1.5">
                                      <FaWhatsapp className="text-emerald-500 text-sm" />
                                      <span>{school?.name || 'School Name'}</span>
                                      <span className="text-[9px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-bold ml-auto">Official Notice</span>
                                  </div>
                                  <p className="font-bold text-slate-800 text-[11px]">
                                      Dear Parent <span className="font-black text-slate-900">{bulkPreviewModal.sampleStudent?.father || bulkPreviewModal.sampleStudent?.guardian_name || 'Parent'}</span>,
                                  </p>
                                  <p className="text-slate-600 text-[11px] leading-relaxed">
                                      This is an official communication regarding the pending tuition fee for student:
                                  </p>
                                  <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-[11px]">
                                      <div className="flex justify-between">
                                          <span className="text-slate-500">Student:</span>
                                          <span className="font-bold text-slate-800">{bulkPreviewModal.sampleStudent?.name || 'Student Name'}</span>
                                      </div>
                                      <div className="flex justify-between">
                                          <span className="text-slate-500">Pending Fee:</span>
                                          <span className="font-black text-red-600">
                                              ₹{(bulkPreviewModal.sampleStudent?.feeDetails?.totalAmount || 2500).toLocaleString('en-IN')}
                                          </span>
                                      </div>
                                      <div className="flex justify-between">
                                          <span className="text-slate-500">Due Date:</span>
                                          <span className="font-bold text-slate-700">
                                              {bulkPreviewModal.sampleStudent?.feeDetails?.nearestDueDate 
                                                  ? new Date(bulkPreviewModal.sampleStudent.feeDetails.nearestDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                                                  : '15th of this month'}
                                          </span>
                                      </div>
                                  </div>
                                  <p className="text-[10px] text-slate-500 italic">
                                      * Please pay on or before the due date to avoid late fine charges.
                                  </p>
                                  <div className="text-[9px] text-slate-400 text-right flex items-center justify-end gap-1 font-mono pt-1">
                                      <span>{new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                                      <span className="text-emerald-500">✓✓</span>
                                  </div>
                              </div>
                          </div>
                      </div>

                      {/* Low Balance Warning if Applicable */}
                      {(bulkPreviewModal.gatewayStatus?.balance || 0) < (bulkStats.selectedCount * 0.40) && (
                          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-semibold flex items-start gap-2">
                              <FaExclamationTriangle className="text-red-500 shrink-0 mt-0.5" />
                              <span>
                                  <strong>Insufficient Credits Warning:</strong> Wallet balance (₹{Number(bulkPreviewModal.gatewayStatus?.balance || 0).toFixed(2)}) is less than the required dispatch cost (₹{(bulkStats.selectedCount * 0.40).toFixed(2)}). Please recharge credits in NovaMsg to complete the full batch.
                              </span>
                          </div>
                      )}
                  </div>

                  {/* Modal Footer */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
                      <button
                          type="button"
                          onClick={() => setBulkPreviewModal(prev => ({ ...prev, isOpen: false }))}
                          className="py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                      >
                          Cancel
                      </button>

                      <button
                          type="button"
                          onClick={() => {
                              setBulkPreviewModal(prev => ({ ...prev, isOpen: false }));
                              handleStartBulkDispatch('whatsapp');
                          }}
                          className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 text-white text-xs font-black shadow-lg shadow-emerald-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                          <FaWhatsapp className="text-base" />
                          <span>Confirm & Dispatch ({bulkStats.selectedCount} Messages)</span>
                      </button>
                  </div>
              </div>
          </div>
      , document.body)}

      {/* BULK DISPATCH PROGRESS MODAL */}
      {dispatchModal.isOpen && createPortal(
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-[99999] flex justify-center items-center p-4 sm:p-6 animate-fade-in">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
                  {/* Modal Header */}
                  <div className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
                      <div className="flex items-center gap-3">
                          <div className={`p-3 rounded-2xl ${dispatchModal.channel === 'whatsapp' ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'} text-xl`}>
                              {dispatchModal.channel === 'whatsapp' ? <FaWhatsapp /> : <FaEnvelope />}
                          </div>
                          <div>
                              <div className="flex items-center gap-2">
                                  <h3 className="text-lg font-black text-slate-900">
                                      {dispatchModal.channel === 'whatsapp' ? 'Bulk WhatsApp Fee Reminder Dispatch' : 'Bulk Email Fee Reminder Dispatch'}
                                  </h3>
                                  <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
                                      ● Live Engine
                                  </span>
                              </div>
                              <p className="text-xs text-slate-500 font-medium">
                                  {dispatchModal.isRunning 
                                      ? (dispatchModal.isPaused ? '⏸️ Queue paused by user' : 'Executing message queue in sequence...') 
                                      : 'Batch dispatch completed.'}
                              </p>
                          </div>
                      </div>
                      {!dispatchModal.isRunning && (
                          <button 
                              onClick={() => setDispatchModal(prev => ({ ...prev, isOpen: false }))}
                              className="w-8 h-8 rounded-full bg-slate-200/60 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm transition-colors cursor-pointer"
                          >
                              ✕
                          </button>
                      )}
                  </div>

                  {/* Modal Body */}
                  <div className="p-5 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar flex-1">
                      {/* Progress Bar & Counter */}
                      <div className="space-y-2">
                          <div className="flex justify-between text-xs font-bold text-slate-700">
                              <span>Progress: {dispatchModal.current} of {dispatchModal.total} processed</span>
                              <span>{Math.round((dispatchModal.current / (dispatchModal.total || 1)) * 100)}%</span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden border border-slate-200">
                              <div 
                                  className={`h-full transition-all duration-200 ${dispatchModal.channel === 'whatsapp' ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : 'bg-gradient-to-r from-indigo-500 to-blue-500'}`}
                                  style={{ width: `${Math.round((dispatchModal.current / (dispatchModal.total || 1)) * 100)}%` }}
                              ></div>
                          </div>
                      </div>

                      {/* Stat summary pills */}
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                          <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl">
                              <span className="text-[10px] font-bold text-emerald-600 uppercase block">Sent / Ready</span>
                              <span className="text-base font-black text-emerald-700">{dispatchModal.successCount}</span>
                          </div>
                          <div className="bg-amber-50 border border-amber-200 p-2.5 rounded-xl">
                              <span className="text-[10px] font-bold text-amber-600 uppercase block">Skipped (No Phone)</span>
                              <span className="text-base font-black text-amber-700">{dispatchModal.skipCount}</span>
                          </div>
                          <div className="bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                              <span className="text-[10px] font-bold text-rose-600 uppercase block">Failed</span>
                              <span className="text-base font-black text-rose-700">{dispatchModal.failCount}</span>
                          </div>
                      </div>

                      {/* Live Execution Stream */}
                      <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Live Event Log</span>
                              <span className="text-[10px] text-slate-400">Click &apos;Chat&apos; to view in WhatsApp</span>
                          </div>
                          <div className="bg-slate-900 rounded-2xl p-3.5 h-60 overflow-y-auto custom-scrollbar font-mono text-[11px] space-y-2 text-slate-200">
                              {dispatchModal.logs.length === 0 ? (
                                  <p className="text-slate-500 italic">Starting queue sequence...</p>
                              ) : (
                                  dispatchModal.logs.map((log) => (
                                      <div key={log.id} className="flex items-center justify-between gap-2 leading-relaxed bg-slate-800/40 p-1.5 rounded-lg border border-slate-800/60">
                                          <div className="flex items-start gap-2 overflow-hidden">
                                              <span className="text-slate-500 select-none shrink-0 text-[10px]">[{log.time}]</span>
                                              <span className={`break-words ${log.type === 'success' ? 'text-emerald-400' : log.type === 'skip' ? 'text-amber-400' : 'text-rose-400'}`}>
                                                  {log.text}
                                              </span>
                                          </div>
                                          {log.directWaLink && (
                                              <a
                                                  href={log.directWaLink}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="shrink-0 text-[10px] bg-emerald-700 hover:bg-emerald-600 text-white font-sans font-bold px-2 py-0.5 rounded flex items-center gap-1 transition-colors"
                                                  title="Open this chat in WhatsApp"
                                              >
                                                  <FaWhatsapp className="text-xs" /> Chat
                                              </a>
                                          )}
                                      </div>
                                  ))
                              )}
                          </div>
                      </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
                      <div className="flex items-center gap-2">
                          <button 
                              onClick={downloadDispatchLogs}
                              disabled={dispatchModal.logs.length === 0}
                              className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-xs"
                          >
                              📥 Download CSV
                          </button>

                          {dispatchModal.isRunning && (
                              <button 
                                  onClick={handleToggleDispatchPause}
                                  className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all cursor-pointer shadow-xs"
                              >
                                  {dispatchModal.isPaused ? '▶️ Resume Queue' : '⏸️ Pause'}
                              </button>
                          )}
                      </div>

                      <button 
                          onClick={() => setDispatchModal(prev => ({ ...prev, isOpen: false }))}
                          disabled={dispatchModal.isRunning}
                          className="px-6 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer shadow-sm"
                      >
                          {dispatchModal.isRunning ? 'Processing...' : 'Done'}
                      </button>
                  </div>
              </div>
          </div>
      , document.body)}
    </div>
  );
}