"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    FaWallet, FaHistory, FaTimes, FaGraduationCap, FaFileExcel, FaFilePdf, 
    FaSearch, FaEye, FaEdit, FaPause, FaPlay, FaMoneyBillWave, FaExclamationCircle, 
    FaStar, FaInfoCircle, FaPaperclip, FaLock, FaTrashAlt, FaCheckCircle, 
    FaExclamationTriangle, FaCheck, FaSave, FaHourglassHalf, FaPhoneAlt, FaEnvelope, 
    FaClipboardList, FaUserEdit, FaFileInvoiceDollar, FaCamera, FaClipboardCheck, FaLayerGroup,
    FaWhatsapp
} from 'react-icons/fa';
import { 
    getSchoolWhatsAppStatus, 
    sendOfficialWhatsAppFeeReminder, 
    sendOfficialWhatsAppNotice 
} from '../whatsapp/novamsgClient';

export default function SchoolStudentRegistry() {
    const [school, setSchool] = useState(null);
    const [permissions, setPermissions] = useState({});
    
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedSession, setSelectedSession] = useState('2026');
    const [isCurrentSessionLocked, setIsCurrentSessionLocked] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const fileInputRef = useRef(null);
    
    // --- PERFORMANCE OPTIMIZATION (INFINITE SCROLL STATE) ---
    const [visibleCount, setVisibleCount] = useState(20);
    const loaderRef = useRef(null); 

    const [activeTab, setActiveTab] = useState('Active'); 
    const [courseFilter, setCourseFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    // --- BULK SELECTION STATE ---
    const [selectedStudents, setSelectedStudents] = useState(new Set());
    const [isBulkUpdating, setIsBulkUpdating] = useState(false);

    const [viewStudent, setViewStudent] = useState(null);
    const [editStudent, setEditStudent] = useState(null);
    const [cashStudent, setCashStudent] = useState(null);
    
    const [studentInvoices, setStudentInvoices] = useState([]);
    const [invoiceLoading, setInvoiceLoading] = useState(false);

    const [walletHistory, setWalletHistory] = useState([]);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [liveWalletBalance, setLiveWalletBalance] = useState(0);

    const [isLiveEntryMode, setIsLiveEntryMode] = useState(true);
    const [manualPaidDate, setManualPaidDate] = useState('');

    const [timeline, setTimeline] = useState([]);
    const [timelineLoading, setTimelineLoading] = useState(false);
    const [newTimeline, setNewTimeline] = useState({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
    const [isSubmittingTimeline, setIsSubmittingTimeline] = useState(false);
    const [editTimelineId, setEditTimelineId] = useState(null);

    const [concessionModal, setConcessionModal] = useState({ isOpen: false, invoice: null, new_amount: '', remarks: '' });
    const [lifetimeModal, setLifetimeModal] = useState({ isOpen: false, percent: '', reason: '' });
    const [manualFeeModal, setManualFeeModal] = useState({ isOpen: false, student: null, availableFees: [], selectedFeeId: '', loading: false });
    const [isAssigningFee, setIsAssigningFee] = useState(false);
    
    // --- NEW: FEE MASTER ASSIGNMENT STATE ---
    const [masterAssignModal, setMasterAssignModal] = useState({ isOpen: false, student: null, availableMasters: [], selectedBatch: '', loading: false });
    const [isAssigningMaster, setIsAssigningMaster] = useState(false);

    // --- LIVE ARREARS STATES ---
    const [studentArrears, setStudentArrears] = useState(null);
    const [showArrearsBreakdown, setShowArrearsBreakdown] = useState(false);
    const [showArrearsPayModal, setShowArrearsPayModal] = useState(false);
    const [arrearsPayForm, setArrearsPayForm] = useState({ amount: '', payment_method: 'Cash', transaction_ref: '', notes: '' });
    const [isPayingArrears, setIsPayingArrears] = useState(false);
    
    const [bulkConcessionModal, setBulkConcessionModal] = useState({ isOpen: false, new_amount: '', remarks: '' });
    const [isBulkAdjusting, setIsBulkAdjusting] = useState(false);

    // --- WHATSAPP REMINDER STATE ---
    const [whatsappModal, setWhatsappModal] = useState({
        isOpen: false,
        student: null,
        phone: '',
        messageType: 'fee',
        customMessage: '',
        loadingInvoices: false,
        pendingInvoices: [],
        feeBreakdown: {
            totalAmount: 0,
            baseAmount: 0,
            accruedLateFine: 0,
            potentialLateFine: 0,
            hasOverdue: false,
            nearestDueDate: '',
            overdueMonths: [],
            pendingCount: 0
        },
        copied: false,
        isSending: false,
        sendSuccess: null,
        sendError: null,
        gatewayStatus: null
    });

    useEffect(() => {
        setMounted(true);
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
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
        
        const regConfig = parsedSchool.features_config?.student_registry || {};
        setPermissions({
            download_report: regConfig.download_report !== false,
            edit_profile: regConfig.edit_profile !== false,
            mark_fees_cash: regConfig.mark_fees_cash !== false,
            suspend_students: regConfig.suspend_students !== false,
            student_timeline: regConfig.student_timeline !== false,
            update_photo: regConfig.update_photo !== false,
            mark_examee: regConfig.mark_examee !== false
        });

        fetchMyStudents(parsedSchool.code, savedSession);

        const checkSchoolSessionLock = async (sess) => {
            try {
                const sRes = await fetch(`https://cfac.in/api/school-sessions/${parsedSchool.code}`);
                if (sRes.ok) {
                    const sData = await sRes.json();
                    const match = (sData.sessions || []).find(s => s.session_name === sess);
                    setIsCurrentSessionLocked(match ? (match.is_locked === true || match.is_locked === 1 || match.status === 'Archived') : false);
                }
            } catch(e) {}
        };
        checkSchoolSessionLock(savedSession);

        // Dynamic Academic Session Change Listener
        const handleSessionChange = (e) => {
            if (e.detail && e.detail.session) {
                setSelectedSession(e.detail.session);
                if (typeof e.detail.isLocked !== 'undefined') {
                    setIsCurrentSessionLocked(e.detail.isLocked || e.detail.isArchived || false);
                } else {
                    checkSchoolSessionLock(e.detail.session);
                }
                fetchMyStudents(parsedSchool.code, e.detail.session);
            }
        };
        window.addEventListener('cfac_session_changed', handleSessionChange);
        return () => window.removeEventListener('cfac_session_changed', handleSessionChange);
    }, []);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setVisibleCount((prev) => prev + 20); 
                }
            },
            { threshold: 0.1 } 
        );

        if (loaderRef.current) {
            observer.observe(loaderRef.current);
        }

        return () => {
            if (loaderRef.current) {
                observer.unobserve(loaderRef.current);
            }
        };
    }, [filteredStudents]); 

    const fetchMyStudents = async (code, targetSession) => {
        const sessionToFetch = targetSession || selectedSession || localStorage.getItem('cfac_selected_session') || '2026';
        setLoading(true);
        try {
            const res = await fetch(`https://cfac.in/api/students?school_code=${encodeURIComponent(code)}&session=${encodeURIComponent(sessionToFetch)}&t=${Date.now()}`);
            if (res.ok) {
                const myStudents = await res.json();
                setStudents(myStudents);
                setFilteredStudents(myStudents);
            }
        } catch (error) {
            console.error("Failed to fetch students", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let result = students;
        if (courseFilter) result = result.filter(s => s.class_grade === courseFilter);
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            result = result.filter(s => 
                s.name.toLowerCase().includes(q) || 
                s.registration_no.toLowerCase().includes(q) ||
                (s.contact_phone && s.contact_phone.includes(q))
            );
        }
        setFilteredStudents(result);
        setVisibleCount(20); 
    }, [courseFilter, searchQuery, students, activeTab]);

    const availableCourses = [...new Set(students.map(s => s.class_grade))].filter(Boolean);

    const activeStudents = filteredStudents.filter(s => s.enrollment_status === 'Active');
    const disabledStudents = filteredStudents.filter(s => s.enrollment_status === 'Disabled');
    const exameeStudents = filteredStudents.filter(s => s.is_examee === 1 || s.is_examee === true);
    const graduatedStudents = filteredStudents.filter(s => s.enrollment_status === 'Graduated' || s.promotion_status === 'Graduated' || s.class_grade === 'Graduated');

    let displayStudents = activeStudents;
    if (activeTab === 'Disabled') displayStudents = disabledStudents;
    if (activeTab === 'Examee') displayStudents = exameeStudents;
    if (activeTab === 'Graduated') displayStudents = graduatedStudents;

    // --- BULK SELECTION LOGIC ---
    const handleSelectAll = (e) => {
        if (e.target.checked) {
            const newSelected = new Set(selectedStudents);
            displayStudents.forEach(s => newSelected.add(s.id));
            setSelectedStudents(newSelected);
        } else {
            const newSelected = new Set(selectedStudents);
            displayStudents.forEach(s => newSelected.delete(s.id));
            setSelectedStudents(newSelected);
        }
    };

    const handleSelectStudent = (id) => {
        const newSelected = new Set(selectedStudents);
        if (newSelected.has(id)) newSelected.delete(id);
        else newSelected.add(id);
        setSelectedStudents(newSelected);
    };

    const handleBulkExameeUpdate = async (is_examee) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Bulk Examee updates are disabled.`);
            return;
        }
        const ids = Array.from(selectedStudents);
        if (ids.length === 0) return;

        setIsBulkUpdating(true);
        try {
            const res = await fetch(`https://cfac.in/api/students/bulk-examee`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ student_ids: ids, is_examee: is_examee })
            });
            if (res.ok) {
                const updateList = (list) => list.map(s => ids.includes(s.id) ? { ...s, is_examee: is_examee ? 1 : 0 } : s);
                setStudents(updateList);
                setFilteredStudents(updateList);
                setSelectedStudents(new Set()); 
            } else {
                alert("Failed to update bulk Examee status.");
            }
        } catch (e) {
            alert("Network error.");
        } finally {
            setIsBulkUpdating(false);
        }
    };

    const toggleExameeStatus = async (student) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Examee status updates are disabled.`);
            return;
        }
        const newStatus = !student.is_examee;
        try {
            const res = await fetch(`https://cfac.in/api/students/${student.id}/examee`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_examee: newStatus })
            });
            if (res.ok) {
                const updateList = (list) => list.map(s => s.id === student.id ? { ...s, is_examee: newStatus ? 1 : 0 } : s);
                setStudents(updateList);
                setFilteredStudents(updateList);
            } else {
                alert("Failed to update Examee status.");
            }
        } catch (e) {
            alert("Network error.");
        }
    };

    const handleDisable = async (id) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Suspending students is disabled.`);
            return;
        }
        if(window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
            try {
                const res = await fetch(`https://cfac.in/api/students/${id}/disable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Suspended Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to suspend student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    const handleEnable = async (id) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Re-activating students is disabled.`);
            return;
        }
        if(window.confirm("Reactivate this student account and restore portal access?")) {
            try {
                const res = await fetch(`https://cfac.in/api/students/${id}/enable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Reactivated Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to reactivate student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    const fetchTimeline = async (registration_no) => {
        setTimelineLoading(true);
        try {
            const res = await fetch(`https://cfac.in/api/timeline/${registration_no}`);
            if (res.ok) setTimeline(await res.json());
        } catch (e) { console.error(e); } finally { setTimelineLoading(false); }
    };

    const handleOpenViewProfile = (student) => {
        setViewStudent(student);
        if (permissions.student_timeline) {
            fetchTimeline(student.registration_no);
        }
    };
    
    const compressImage = (file) => {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const MAX_WIDTH = 800; 
                    const scaleSize = MAX_WIDTH / img.width;
                    
                    canvas.width = MAX_WIDTH;
                    canvas.height = img.height * scaleSize;
                    
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    
                    canvas.toBlob((blob) => {
                        const newFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), {
                            type: 'image/jpeg',
                            lastModified: Date.now(),
                        });
                        resolve(newFile);
                    }, 'image/jpeg', 0.8); 
                };
            };
        });
    };

    const handlePhotoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file || !viewStudent) return;
        
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Uploading student photo is disabled.`);
            return;
        }

        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            return;
        }

        setIsUploadingPhoto(true);
        try {
            const compressedFile = await compressImage(file);
            const formData = new FormData();
            formData.append('photo', compressedFile);

            const response = await fetch(`https://cfac.in/api/students/${viewStudent.id}/photo`, {
                method: 'PUT',
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                setViewStudent(prev => ({ ...prev, photo_url: data.photo_url }));
                setStudents(prevStudents => 
                    prevStudents.map(s => s.id === viewStudent.id ? { ...s, photo_url: data.photo_url } : s)
                );
            } else {
                alert('Failed to upload photo to server.');
            }
        } catch (error) {
            console.error("Upload error:", error);
            alert('Network error. Please try again.');
        } finally {
            setIsUploadingPhoto(false);
            if (fileInputRef.current) fileInputRef.current.value = ''; 
        }
    };

    const submitTimelineEntry = async (e) => {
        e.preventDefault();
        setIsSubmittingTimeline(true);
        
        const formData = new FormData();
        formData.append('registration_no', viewStudent.registration_no);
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
                fetchTimeline(viewStudent.registration_no);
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
    
    const handleOpenManualFee = async (student) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Fee assignments are disabled.`);
            return;
        }
        if (student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled') {
            alert(`Cannot assign fees to a ${student.enrollment_status} student.`);
            return;
        }
        setManualFeeModal({ isOpen: true, student, availableFees: [], selectedFeeId: '', loading: true });
        try {
            const res = await fetch(`https://cfac.in/api/fee-structures?session=${encodeURIComponent(selectedSession)}`);
            const allFees = await res.json();

            const invRes = await fetch(`https://cfac.in/api/invoices/${student.registration_no}?session=${encodeURIComponent(selectedSession)}`);
            const existingInvoices = await invRes.json();
            const existingCategories = existingInvoices.map(inv => inv.fee_category);

            const studentBatch = student.batch_name || null;

            const studentFees = allFees.filter(f => {
                const feeBatch = f.batch_name || null;
                return (
                    f.school_code === student.school_code && 
                    f.stream_name === student.stream && 
                    f.course_name === student.class_grade &&
                    feeBatch === studentBatch &&
                    !existingCategories.includes(f.fee_category) 
                );
            });
            
            const uniqueFeesMap = {};
            studentFees.forEach(fee => uniqueFeesMap[fee.fee_category] = fee);
            const deduplicatedStudentFees = Object.values(uniqueFeesMap);
            
            setManualFeeModal({ isOpen: true, student, availableFees: deduplicatedStudentFees, selectedFeeId: '', loading: false });
        } catch (e) {
            setManualFeeModal(prev => ({ ...prev, loading: false }));
        }
    };

    const handleAssignManualFee = async (e) => {
        e.preventDefault();
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Fee assignments are disabled.`);
            return;
        }
        setIsAssigningFee(true);
        try {
            const res = await fetch('https://cfac.in/api/invoices/manual-assign', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: manualFeeModal.student.id,
                    registration_no: manualFeeModal.student.registration_no,
                    school_code: manualFeeModal.student.school_code,
                    fee_id: manualFeeModal.selectedFeeId
                })
            });
            if (res.ok) {
                alert("Fee successfully assigned to student!");
                setManualFeeModal({ isOpen: false, student: null, availableFees: [], selectedFeeId: '', loading: false });
                fetchMyStudents(school.code); 
            } else {
                const data = await res.json();
                alert(data.error || "Failed to assign fee.");
            }
        } catch(e) {
            alert("Network error");
        } finally {
            setIsAssigningFee(false);
        }
    };
    
    // ==========================================
    // NEW: MASTER FEE / BATCH ASSIGNMENT LOGIC
    // ==========================================
    const handleOpenMasterAssign = async (student) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Fee Master assignment is disabled.`);
            return;
        }
        if (student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled') {
            alert(`Cannot assign Fee Master to a ${student.enrollment_status} student.`);
            return;
        }
        setMasterAssignModal({ isOpen: true, student, availableMasters: [], selectedBatch: student.batch_name || 'GLOBAL', loading: true });
        
        try {
            const res = await fetch(`https://cfac.in/api/fee-structures?session=${encodeURIComponent(selectedSession)}&t=${Date.now()}`);
            if (res.ok) {
                const allFees = await res.json();
                
                const studentFees = allFees.filter(f => f.school_code === student.school_code && f.course_name === student.class_grade);
                
                const uniqueBatches = new Set();
                studentFees.forEach(f => {
                    uniqueBatches.add(f.batch_name ? f.batch_name : 'GLOBAL');
                });
                
                setMasterAssignModal(prev => ({ ...prev, availableMasters: Array.from(uniqueBatches), loading: false }));
            }
        } catch(e) {
            setMasterAssignModal(prev => ({ ...prev, loading: false }));
        }
    };
    
    const handleApplyBulkConcession = async (e) => {
        e.preventDefault();
        setIsBulkAdjusting(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/invoices/student/${cashStudent.id}/bulk-concession`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    new_amount: bulkConcessionModal.new_amount, 
                    remarks: bulkConcessionModal.remarks 
                })
            });
            if (res.ok) {
                setBulkConcessionModal({ isOpen: false, new_amount: '', remarks: '' });
                openCashModal(cashStudent);
            } else {
                alert("Failed to bulk adjust fees.");
            }
        } catch(err) {
            alert("Network error.");
        } finally {
            setIsBulkAdjusting(false);
        }
    };

    const handleAssignMasterSubmit = async (e) => {
        e.preventDefault();
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Fee Master assignment is disabled.`);
            return;
        }
        setIsAssigningMaster(true);
        
        const finalBatch = masterAssignModal.selectedBatch === 'GLOBAL' ? '' : masterAssignModal.selectedBatch;

        try {
            const res = await fetch(`https://cfac.in/api/students/${masterAssignModal.student.id}/assign-batch`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    batch_name: finalBatch, 
                    school_code: masterAssignModal.student.school_code, 
                    stream: masterAssignModal.student.stream, 
                    class_grade: masterAssignModal.student.class_grade 
                })
            });
            if (res.ok) {
                alert("Student successfully transitioned to the new Fee Master!");
                setMasterAssignModal({ isOpen: false, student: null, availableMasters: [], selectedBatch: '', loading: false });
                fetchMyStudents(school.code);
            } else {
                alert("Failed to assign Fee Master.");
            }
        } catch(e) {
            alert("Network error.");
        } finally {
            setIsAssigningMaster(false);
        }
    };

    const toggleTimelineVisibility = async (id, currentStatus) => {
        try {
            const res = await fetch(`https://cfac.in/api/timeline/${id}/visibility`, { 
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_visible_to_student: !currentStatus })
            });
            if (res.ok) fetchTimeline(viewStudent.registration_no);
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
                fetchTimeline(viewStudent.registration_no);
            }
        } catch (e) { alert("Failed to delete"); }
    };

    const getTimelineIcon = (category) => {
        switch(category) {
            case 'Warning': return <div className="text-red-500 bg-red-100 p-2 rounded-full"><FaExclamationCircle className="text-base sm:text-lg" /></div>;
            case 'Appreciation': return <div className="text-emerald-500 bg-emerald-100 p-2 rounded-full"><FaStar className="text-base sm:text-lg" /></div>;
            case 'Fee Reminder': return <div className="text-orange-500 bg-orange-100 p-2 rounded-full"><FaMoneyBillWave className="text-base sm:text-lg" /></div>;
            default: return <div className="text-blue-500 bg-blue-100 p-2 rounded-full"><FaInfoCircle className="text-base sm:text-lg" /></div>;
        }
    };

    const exportToPremiumExcel = () => {
        const tableHTML = `
            <html xmlns:x="urn:schemas-microsoft-com:office:excel">
            <head>
                <meta charset="utf-8">
                <style>
                    table { border-collapse: collapse; width: 100%; font-family: 'Segoe UI', Arial, sans-serif; }
                    th { background-color: #1e3a8a; color: white; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
                    td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
                    .title-row { background-color: #ffffff; color: #0f172a; font-size: 20px; font-weight: bold; text-align: center; border: none; }
                    .subtitle-row { background-color: #ffffff; color: #475569; font-size: 14px; text-align: center; border: none; font-weight: bold; }
                    .meta-row { background-color: #ffffff; color: #64748b; font-size: 12px; text-align: center; border: none; }
                </style>
            </head>
            <body>
                <table>
                    <tr><td colspan="13" class="title-row">CONTEMPORARY FOUNDATION FOR ART AND CRAFT (CFAC)</td></tr>
                    <tr><td colspan="13" class="subtitle-row">Official Student Registry Report - ${school?.name} (${school?.code})</td></tr>
                    <tr><td colspan="13" class="meta-row">Report Generated on: ${new Date().toLocaleString()} | Category: ${activeTab} | Records: ${displayStudents.length}</td></tr>
                    <tr><td colspan="13" style="border: none;"></td></tr>
                    <tr>
                        <th>Registration No.</th>
                        <th>Student Name</th>
                        <th>Course / Grade</th>
                        <th>Examee Status</th>
                        <th>Account Status</th>
                        <th>Date of Birth</th>
                        <th>Gender</th>
                        <th>Father's Name</th>
                        <th>Mother's Name</th>
                        <th>Contact Phone</th>
                        <th>Email Address</th>
                        <th>Full Address</th>
                        <th>Portal Password</th>
                    </tr>
                    ${displayStudents.map(s => `
                        <tr>
                            <td style="mso-number-format:'\@';">${s.registration_no}</td>
                            <td><strong>${s.name}</strong></td>
                            <td>${s.class_grade}</td>
                            <td style="color: ${s.is_examee ? '#1d4ed8' : '#64748b'}; font-weight: bold;">${s.is_examee ? 'Examee' : 'Non-Examee'}</td>
                            <td style="color: ${s.enrollment_status === 'Active' ? '#166534' : '#b45309'}; font-weight: bold;">${s.enrollment_status}</td>
                            <td>${s.dob && !isNaN(new Date(s.dob).getTime()) ? new Date(s.dob).toLocaleDateString() : 'N/A'}</td>
                            <td>${s.gender || 'N/A'}</td>
                            <td>${s.father_name || 'N/A'}</td>
                            <td>${s.mother_name || 'N/A'}</td>
                            <td style="mso-number-format:'\@';">${s.contact_phone || 'N/A'}</td>
                            <td>${s.email || 'N/A'}</td>
                            <td>${s.address || 'N/A'}</td>
                            <td style="font-family: monospace; font-weight: bold; color: #2563eb;">
                                ${s.enrollment_status === 'Pending' ? '[Hidden - Pending]' : (s.password || 'N/A')}
                            </td>
                        </tr>
                    `).join('')}
                </table>
            </body>
            </html>
        `;
        
        const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `CFAC_Registry_${school?.code}_${activeTab}_${new Date().getTime()}.xls`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handlePrintPDF = () => {
        const printContent = document.getElementById('print-data-container').innerHTML;
        
        let printFrame = document.getElementById('cfac-print-frame');
        if (!printFrame) {
            printFrame = document.createElement('iframe');
            printFrame.id = 'cfac-print-frame';
            printFrame.style.position = 'absolute';
            printFrame.style.top = '-9999px';
            printFrame.style.left = '-9999px';
            document.body.appendChild(printFrame);
        }
        
        const frameDoc = printFrame.contentWindow.document;
        frameDoc.open();
        frameDoc.write(`
            <!DOCTYPE html>
            <html>
                <head>
                    <title>Student Registry - ${school?.name}</title>
                    <style>
                        @page { size: landscape; margin: 15mm; }
                        body { 
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
                            -webkit-print-color-adjust: exact !important; 
                            print-color-adjust: exact !important; 
                            color: #0f172a; 
                            background: white;
                        }
                        .print-header { text-align: center; border-bottom: 2px solid #1e293b; padding-bottom: 10px; margin-bottom: 20px; }
                        .print-header h1 { font-size: 22px; font-weight: 900; margin: 0; color: #0f172a; text-transform: uppercase; }
                        .print-header h2 { font-size: 16px; font-weight: bold; margin: 5px 0 0 0; color: #334155; }
                        .print-header p { font-size: 12px; color: #64748b; margin: 5px 0 0 0; }
                        
                        table { width: 100%; border-collapse: collapse; font-size: 10px; margin-bottom: 20px; page-break-inside: auto; }
                        tr { page-break-inside: avoid; page-break-after: auto; }
                        thead { display: table-header-group; }
                        
                        th { background-color: #1e3a8a !important; color: white !important; border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-weight: bold; }
                        td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; }
                        
                        .font-mono { font-family: monospace; }
                        .text-blue { color: #1e40af; font-weight: bold; }
                        .text-green { color: #166534; font-weight: bold; }
                        .text-orange { color: #b45309; font-weight: bold; }
                        .print-footer { margin-top: 30px; text-align: right; font-size: 10px; color: #64748b; page-break-inside: avoid; }
                        strong { font-weight: bold; }
                    </style>
                </head>
                <body>
                    ${printContent}
                </body>
            </html>
        `);
        frameDoc.close();
        
        setTimeout(() => {
            printFrame.contentWindow.focus();
            printFrame.contentWindow.print();
        }, 500);
    };

    const openCashModal = async (student) => {
        if (student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled') {
            alert(`Cannot collect fees. This student is currently ${student.enrollment_status}.`);
            return;
        }
        setCashStudent(student);
        setLiveWalletBalance(0); 
        setInvoiceLoading(true);
        
        try {
            const res = await fetch(`https://cfac.in/api/invoices/${student.registration_no}?session=${encodeURIComponent(selectedSession)}`);
            if (res.ok) setStudentInvoices(await res.json());

            // Fetch live arrears breakdown across sessions
            try {
                const arrRes = await fetch(`https://cfac.in/api/school-sessions/arrears-breakdown/${student.registration_no}?target_session=${encodeURIComponent(selectedSession)}`);
                if (arrRes.ok) {
                    const arrJson = await arrRes.json();
                    setStudentArrears(arrJson);
                } else {
                    setStudentArrears(null);
                }
            } catch(e) {
                setStudentArrears(null);
            }

            const histRes = await fetch(`https://cfac.in/api/wallet-history/${student.id}`);
            if (histRes.ok) {
                const histData = await histRes.json();
                
                const sortedHistory = [...histData].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
                let currentBalance = 0;
                
                const historyWithBalance = sortedHistory.map(log => {
                    const amt = Math.abs(parseFloat(log.amount));
                    const isCredit = log.type?.toLowerCase() === 'credit';
                    currentBalance = isCredit ? currentBalance + amt : currentBalance - amt;
                    return { ...log, runningBalance: currentBalance };
                });
                
                setWalletHistory(historyWithBalance.reverse());
                setLiveWalletBalance(currentBalance);
            }
        } catch (e) {} finally { setInvoiceLoading(false); }
    };

    // --- ARREARS LATE FEE & PAYMENT HANDLERS ---
    const handleToggleStudentArrearsLateFee = async (regNo, freeze) => {
        try {
            const res = await fetch('https://cfac.in/api/school-sessions/toggle-arrears-late-fee', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    school_code: school.code,
                    session_name: '2026',
                    freeze,
                    registration_no: regNo
                })
            });
            const d = await res.json();
            if (res.ok) {
                alert(d.message);
                openCashModal(cashStudent);
            } else {
                alert(d.error || "Failed to update late fee policy");
            }
        } catch(e) {
            alert("Network error.");
        }
    };

    const handleArrearsPaySubmit = async (e) => {
        e.preventDefault();
        if (!cashStudent || !studentArrears) return;
        const amt = parseFloat(arrearsPayForm.amount);
        if (isNaN(amt) || amt <= 0) {
            alert("Please enter a valid amount.");
            return;
        }

        setIsPayingArrears(true);
        try {
            const res = await fetch('https://cfac.in/api/school-sessions/pay-arrears', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    registration_no: cashStudent.registration_no,
                    amount_paying: amt,
                    payment_method: arrearsPayForm.payment_method || 'Cash',
                    transaction_ref: arrearsPayForm.transaction_ref || `CASH-ARR-${Date.now()}`,
                    notes: arrearsPayForm.notes || 'Counter arrears collection',
                    target_session: selectedSession || '2027'
                })
            });
            const d = await res.json();
            if (res.ok) {
                alert(d.message);
                setShowArrearsPayModal(false);
                setArrearsPayForm({ amount: '', payment_method: 'Cash', transaction_ref: '', notes: '' });
                openCashModal(cashStudent);
                fetchMyStudents(school.code);
            } else {
                alert(d.error || "Failed to record arrears payment.");
            }
        } catch(err) {
            alert("Network error processing payment.");
        } finally {
            setIsPayingArrears(false);
        }
    };

    // --- LIVE OVERDUE & LATE FEE CALCULATOR ---
    const getLateFeeStatus = (inv) => {
        if (inv.status !== 'Pending' || !inv.due_date) return null;

        const dueDate = new Date(inv.due_date);
        dueDate.setHours(0, 0, 0, 0);
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const overdueDays = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
        const hasPenaltyConfigured = parseFloat(inv.late_fee_amount) > 0;
        const isApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;

        if (isApplied) {
            return { type: 'applied', amount: inv.late_fee_amount, text: `Overdue by ${overdueDays} days` };
        }

        if (overdueDays > 0) {
            if (!hasPenaltyConfigured) {
                return { type: 'overdue_no_fine', text: `Overdue by ${overdueDays} days` };
            }
            
            const deadlineDate = new Date(dueDate);
            deadlineDate.setDate(deadlineDate.getDate() + parseInt(inv.grace_days || 0));
            const diffDays = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24));

            let modeText = "fine";
            if (inv.late_fee_type === 'Daily') {
                modeText = "daily fine";
            } else if (inv.late_fee_type === 'Recurring') {
                modeText = "recurring fine";
            }

            if (diffDays < 0) {
                return { type: 'danger', text: `Overdue by ${overdueDays} days (₹${inv.late_fee_amount} ${modeText} applies tonight)` };
            } else if (diffDays === 0) {
                return { type: 'warning', text: `Overdue by ${overdueDays} days (₹${inv.late_fee_amount} ${modeText} applies tomorrow)` };
            } else {
                return { type: 'warning', text: `Overdue by ${overdueDays} days (Buffer: ${diffDays} days left)` };
            }
        }
        
        return null;
    };

    const markAsCashPaid = async (invoiceId) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Cash payment entries are disabled for historical records.`);
            return;
        }
        const invoiceToPay = studentInvoices.find(i => i.id === invoiceId);
        
        const promptAmount = window.prompt(
            `Invoice Amount is ₹${parseFloat(invoiceToPay.amount).toLocaleString('en-IN')}.\n\nHow much cash was ACTUALLY received from the student? (Any extra will be added to their wallet, any shortage will be deducted)`, 
            invoiceToPay.amount
        );

        if (promptAmount === null) return; 
        const actualReceived = parseFloat(promptAmount);
        
        if (isNaN(actualReceived) || actualReceived < 0) {
            alert("Please enter a valid received amount.");
            return;
        }
        
        const now = new Date();
        const formatter = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Kolkata',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false
        });
        
        const parts = formatter.formatToParts(now);
        const p = {};
        parts.forEach(part => p[part.type] = part.value);
        
        let hourStr = p.hour;
        if (hourStr === '24') hourStr = '00';

        const liveIstTime = `${hourStr}:${p.minute}:${p.second}`;
        const liveIstDate = `${p.year}-${p.month}-${p.day}`;

        let finalTimestamp = "";

        if (isLiveEntryMode) {
            finalTimestamp = `${liveIstDate} ${liveIstTime}`;
        } else {
            if (!manualPaidDate) {
                alert("Please select a date for the backdated entry.");
                return;
            }
            finalTimestamp = `${manualPaidDate} ${liveIstTime}`;
        }

        try {
            const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/approve`, { 
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ exact_time: finalTimestamp, actual_received: actualReceived })
            });
            if (res.ok) {
                alert("Fee successfully verified and marked as Paid!");
                fetchMyStudents(school.code); 
                openCashModal(cashStudent); 
            } else {
                alert("Failed to approve payment.");
            }
        } catch (e) { alert("Network error."); }
    };

    const handleVoidPayment = async (invoiceId) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Voiding payments is disabled.`);
            return;
        }
        const inv = studentInvoices.find(i => i.id === invoiceId);
        const confirmVoid = window.confirm(`SECURITY WARNING: Are you sure you want to VOID this payment of ₹${inv.amount} for ${inv.fee_category}?\n\nThis will immediately revert the fee to Pending and email the parents an official correction notice.`);
        if (!confirmVoid) return;

        try {
            const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/void`, { method: 'PUT' });
            if (res.ok) {
                alert("Payment successfully VOIDED and reverted to Pending.");
                openCashModal(cashStudent); 
            } else {
                alert("Failed to void payment.");
            }
        } catch (e) { alert("Network error."); }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Profile modifications are disabled.`);
            return;
        }
        try {
            const res = await fetch(`https://cfac.in/api/students/${editStudent.id}`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editStudent)
            });
            if (res.ok) {
                alert("Profile Updated Successfully!");
                setEditStudent(null);
                fetchMyStudents(school.code);
            } else { alert("Failed to update profile."); }
        } catch (error) { alert("Network Error"); }
    };

    const handleWaivePending = async (studentId) => {
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Waiving fees is disabled.`);
            return;
        }
        const remarks = window.prompt("Enter official remarks for this waiver (e.g., '100% Academic Waiver'):", "100% Institutional Academic Waiver");
        if (remarks === null) return; 

        try {
            const res = await fetch(`https://cfac.in/api/students/${studentId}/waive-pending`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ remarks })
            });
            if (res.ok) {
                alert("All pending fees have been officially waived and cleared.");
                openCashModal(cashStudent); 
            } else {
                alert("Failed to waive fees.");
            }
        } catch(e) { alert("Network error"); }
    };

    const handleApplyConcession = async (e) => {
        e.preventDefault();
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Fee adjustments are disabled.`);
            return;
        }
        try {
            const res = await fetch(`https://cfac.in/api/invoices/${concessionModal.invoice.id}/concession`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    new_amount: concessionModal.new_amount, 
                    remarks: concessionModal.remarks,
                    clear_late_fee: concessionModal.remarks === "Late Fee Waived by Administration" 
                })
            });
            if (res.ok) {
                setConcessionModal({ isOpen: false, invoice: null, new_amount: '', remarks: '' });
                openCashModal(cashStudent); 
            }
        } catch(e) { alert("Network error"); }
    };

    const handleApplyLifetime = async (e) => {
        e.preventDefault();
        if (isCurrentSessionLocked) {
            alert(`Session ${selectedSession} is locked. Scholarship adjustments are disabled.`);
            return;
        }
        try {
            const res = await fetch(`https://cfac.in/api/students/${viewStudent.id}/concession-setup`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ concession_percent: lifetimeModal.percent, remarks: lifetimeModal.reason })
            });
            if (res.ok) {
                setLifetimeModal({ isOpen: false, percent: '', reason: '' });
                setViewStudent({...viewStudent, concession_percent: lifetimeModal.percent, concession_reason: lifetimeModal.reason});
                fetchMyStudents(school.code); 
            }
        } catch(e) { alert("Network error"); }
    };

    const handleManualReject = async (invId) => {
        if(!window.confirm("Reject this payment? It will be marked back as Pending for the student.")) return;
        try {
            const res = await fetch(`https://cfac.in/api/invoices/${invId}/reject`, { method: 'PUT' });
            if(res.ok) openCashModal(cashStudent);
        } catch(e){}
    };

    // --- WHATSAPP REMINDER CALCULATION & HANDLERS ---
    const calculateFeeDetails = (invoices) => {
        const pending = (invoices || []).filter(i => i.status === 'Pending');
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
        const regNo = student?.registration_no || student?.reg_no || '';
        const course = student?.class_grade || student?.course || student?.stream || 'General';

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

    const handleOpenWhatsAppReminder = async (student) => {
        const phone = (
            student.contact_phone || 
            student.phone || 
            student.guardian_phone || 
            student.mobile || 
            student.contact_number || 
            student.whatsapp_number || 
            ''
        ).replace(/\D/g, '');

        setWhatsappModal({
            isOpen: true,
            student,
            phone,
            messageType: 'fee',
            customMessage: 'Loading fee breakdown and calculating dues...',
            loadingInvoices: true,
            pendingInvoices: [],
            feeBreakdown: { totalAmount: 0, baseAmount: 0, accruedLateFine: 0, potentialLateFine: 0, hasOverdue: false, nearestDueDate: '', overdueMonths: [], pendingCount: 0 },
            copied: false,
            isSending: false,
            sendSuccess: null,
            sendError: null,
            gatewayStatus: null
        });

        // Concurrently check school's WhatsApp gateway status
        getSchoolWhatsAppStatus(school?.code).then(gw => {
            setWhatsappModal(prev => ({ ...prev, gatewayStatus: gw }));
        }).catch(() => {});

        try {
            let invList = [];
            const cached = sessionStorage.getItem('cfac_inv_cache');
            if (cached) {
                try {
                    const parsed = JSON.parse(cached);
                    invList = parsed.filter(i => (i.registration_no === (student.registration_no || student.reg_no)));
                } catch(e) {}
            }

            const res = await fetch(`https://cfac.in/api/invoices/${student.registration_no || student.reg_no}?session=${encodeURIComponent(selectedSession)}`);
            if (res.ok) {
                invList = await res.json();
            }

            const feeData = calculateFeeDetails(invList);
            const smartMsg = buildSmartMessage('fee', student, feeData);

            setWhatsappModal(prev => ({
                ...prev,
                loadingInvoices: false,
                pendingInvoices: feeData.pendingInvoices,
                feeBreakdown: feeData,
                customMessage: smartMsg
            }));

        } catch (err) {
            console.error("Fee calculation error:", err);
            const fallbackMsg = buildSmartMessage('fee', student, { pendingCount: 0 });
            setWhatsappModal(prev => ({
                ...prev,
                loadingInvoices: false,
                customMessage: fallbackMsg
            }));
        }
    };

    const handleWhatsAppTypeChange = (type) => {
        if (!whatsappModal.student) return;
        const msg = buildSmartMessage(type, whatsappModal.student, whatsappModal.feeBreakdown);
        setWhatsappModal(prev => ({
            ...prev,
            messageType: type,
            customMessage: msg
        }));
    };

    const handleSendDirectWhatsApp = () => {
        if (!whatsappModal.phone) {
            alert("No valid contact phone number found for this student/parent.");
            return;
        }
        let cleanNumber = whatsappModal.phone;
        if (cleanNumber.length === 10) cleanNumber = '91' + cleanNumber;
        const encodedText = encodeURIComponent(whatsappModal.customMessage);
        window.open(`https://wa.me/${cleanNumber}?text=${encodedText}`, '_blank');
    };

    const handleSendOfficialWhatsApp = async () => {
        if (!whatsappModal.student) return;
        setWhatsappModal(prev => ({ ...prev, isSending: true, sendError: null, sendSuccess: null }));

        try {
            let res;
            if (whatsappModal.messageType === 'fee') {
                res = await sendOfficialWhatsAppFeeReminder({
                    schoolCode: school?.code,
                    schoolName: school?.name,
                    phone: whatsappModal.phone,
                    student: {
                        ...whatsappModal.student,
                        overridePhone: whatsappModal.phone,
                        phone: whatsappModal.phone
                    },
                    feeBreakdown: whatsappModal.feeBreakdown
                });
            } else {
                res = await sendOfficialWhatsAppNotice({
                    schoolCode: school?.code,
                    phone: whatsappModal.phone,
                    student: {
                        ...whatsappModal.student,
                        overridePhone: whatsappModal.phone,
                        phone: whatsappModal.phone
                    },
                    type: whatsappModal.messageType,
                    customMessage: whatsappModal.customMessage
                });
            }

            if (res.success) {
                setWhatsappModal(prev => ({
                    ...prev,
                    isSending: false,
                    sendSuccess: `Official notice delivered to ${res.recipient || ('+91' + whatsappModal.phone)} (Ref: ${res.wamId || 'Delivered'})`,
                    sendError: null
                }));
                // Update local wallet balance if returned
                if (typeof res.data?.newBalance === 'number') {
                    setWhatsappModal(prev => ({
                        ...prev,
                        gatewayStatus: { ...(prev.gatewayStatus || {}), balance: res.data.newBalance }
                    }));
                }
            } else {
                setWhatsappModal(prev => ({
                    ...prev,
                    isSending: false,
                    sendError: res.error || 'Failed to deliver message via WhatsApp Gateway.'
                }));
            }
        } catch (e) {
            setWhatsappModal(prev => ({
                ...prev,
                isSending: false,
                sendError: e.message || 'Network error communicating with WhatsApp API.'
            }));
        }
    };

    const handleCopyWhatsAppText = () => {
        navigator.clipboard.writeText(whatsappModal.customMessage);
        setWhatsappModal(prev => ({ ...prev, copied: true }));
        setTimeout(() => setWhatsappModal(prev => ({ ...prev, copied: false })), 2500);
    };

    if (loading) return (
        <div className="py-24 px-4 text-center flex flex-col items-center justify-center gap-3 animate-pulse">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center text-2xl shadow-sm">
                <FaGraduationCap />
            </div>
            <p className="text-blue-600 font-bold text-sm sm:text-base">Loading Student Registry...</p>
        </div>
    );

    const isAllVisibleSelected = displayStudents.length > 0 && displayStudents.every(s => selectedStudents.has(s.id));

    const isWhatsAppEnabled = Boolean(
        school?.whatsapp_status === 'active' ||
        school?.features_config?.whatsapp_status === 'active' ||
        school?.features_config?.whatsapp_crm?.enabled === true
    );

    return (
        <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 animate-fade-in font-sans pb-16 relative transition-all duration-300">
            
            {/* HEADER CARD */}
            <div className="bg-white p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all duration-300 hover:shadow-md">
                <div className="w-full md:w-auto">
                    <div className="flex items-center justify-between md:justify-start gap-2.5 flex-wrap">
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
                            <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100">
                                <FaGraduationCap className="text-xl sm:text-2xl" />
                            </span>
                            <span>Student Registry</span>
                        </h2>
                        <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                            Session {selectedSession}
                        </span>
                    </div>
                    <p className="text-slate-500 font-medium text-xs sm:text-sm mt-1.5 leading-relaxed">
                        Manage enrollments, passwords, and fee collections for your school.
                    </p>
                </div>
                
                {permissions.download_report && (
                    <div className="grid grid-cols-2 sm:flex gap-2.5 sm:gap-3 w-full md:w-auto">
                        <button onClick={exportToPremiumExcel} className="bg-emerald-50 hover:bg-emerald-100 hover:-translate-y-0.5 text-emerald-700 font-bold px-3.5 sm:px-5 py-2.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 border border-emerald-200 shadow-sm active:scale-95 text-xs sm:text-sm">
                            <FaFileExcel className="text-emerald-600 text-base sm:text-lg shrink-0" /> 
                            <span>Export Excel</span>
                        </button>
                        <button onClick={handlePrintPDF} className="bg-red-50 hover:bg-red-100 hover:-translate-y-0.5 text-red-700 font-bold px-3.5 sm:px-5 py-2.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 border border-red-200 shadow-sm active:scale-95 text-xs sm:text-sm">
                            <FaFilePdf className="text-red-600 text-base sm:text-lg shrink-0" /> 
                            <span>Print PDF</span>
                        </button>
                    </div>
                )}
            </div>

            {/* SEARCH & FILTER BAR */}
            <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-3 sm:gap-4 transition-all duration-300">
                <div className="flex-1 relative">
                    <FaSearch className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                    <input 
                        type="text" placeholder="Search Name, Reg No, or Phone..." 
                        value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-10 sm:pl-11 pr-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-medium text-sm transition-all duration-300"
                    />
                </div>
                <div className="w-full md:w-64 shrink-0">
                    <select 
                        value={courseFilter} onChange={e => setCourseFilter(e.target.value)}
                        className="w-full px-3.5 sm:px-4 py-2.5 sm:py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold text-sm text-slate-700 transition-all duration-300 cursor-pointer"
                    >
                        <option value="">All Courses ({students.length})</option>
                        {availableCourses.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            {/* --- BULK ACTION BAR (STICKY ON MOBILE) --- */}
            {selectedStudents.size > 0 && permissions.mark_examee && !isCurrentSessionLocked && (
                <div className="sticky top-2 z-30 bg-blue-600 text-white p-3.5 sm:p-4 rounded-2xl shadow-xl border border-blue-700 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 animate-fade-in">
                    <div className="flex items-center justify-between sm:justify-start w-full sm:w-auto gap-3 font-bold text-sm">
                        <div className="flex items-center gap-2.5">
                            <span className="bg-white text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-black">{selectedStudents.size}</span>
                            <span>Students Selected</span>
                        </div>
                        <button 
                            type="button"
                            onClick={() => setSelectedStudents(new Set())}
                            className="sm:hidden text-[11px] font-bold text-blue-100 underline"
                        >
                            Clear
                        </button>
                    </div>
                    <div className="grid grid-cols-2 sm:flex gap-2 sm:gap-3 w-full sm:w-auto">
                        <button 
                            disabled={isBulkUpdating}
                            onClick={() => handleBulkExameeUpdate(true)} 
                            className="bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs px-3.5 sm:px-4 py-2.5 rounded-xl shadow-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                        >
                            <FaClipboardCheck /> Mark Examee
                        </button>
                        <button 
                            disabled={isBulkUpdating}
                            onClick={() => handleBulkExameeUpdate(false)} 
                            className="bg-white/20 hover:bg-white/30 text-white font-black text-xs px-3.5 sm:px-4 py-2.5 rounded-xl transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                        >
                            <FaTimes /> Remove Examee
                        </button>
                    </div>
                </div>
            )}

            {/* CATEGORY TABS (MOBILE SCROLLABLE PILLS / DESKTOP UNDERLINE) */}
            <div className="bg-white sm:bg-transparent p-1.5 sm:p-0 rounded-2xl sm:rounded-none border border-slate-200 sm:border-0 sm:border-b sm:border-slate-200 flex gap-1 sm:gap-0 overflow-x-auto custom-scrollbar snap-x relative">
                <button 
                    onClick={() => setActiveTab('Active')} 
                    className={`snap-start whitespace-nowrap py-2.5 sm:py-4 px-3.5 sm:px-6 md:px-8 font-black text-xs sm:text-sm rounded-xl sm:rounded-none transition-all duration-300 flex items-center gap-1.5 ${
                        activeTab === 'Active' 
                            ? 'bg-blue-600 text-white sm:bg-transparent sm:text-blue-700 sm:border-b-4 sm:border-blue-600 shadow-sm sm:shadow-none' 
                            : 'text-slate-500 sm:text-slate-400 hover:text-slate-700 hover:bg-slate-50 sm:hover:bg-transparent'
                    }`}
                >
                    <span>Active</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === 'Active' ? 'bg-white/20 text-white sm:bg-blue-100 sm:text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                        {activeStudents.length}
                    </span>
                </button>
                <button 
                    onClick={() => setActiveTab('Disabled')} 
                    className={`snap-start whitespace-nowrap py-2.5 sm:py-4 px-3.5 sm:px-6 md:px-8 font-black text-xs sm:text-sm rounded-xl sm:rounded-none transition-all duration-300 flex items-center gap-1.5 ${
                        activeTab === 'Disabled' 
                            ? 'bg-red-600 text-white sm:bg-transparent sm:text-red-600 sm:border-b-4 sm:border-red-600 shadow-sm sm:shadow-none' 
                            : 'text-slate-500 sm:text-slate-400 hover:text-slate-700 hover:bg-slate-50 sm:hover:bg-transparent'
                    }`}
                >
                    <span>Suspended</span>
                    {disabledStudents.length > 0 && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeTab === 'Disabled' ? 'bg-white/20 text-white sm:bg-red-500 sm:text-white' : 'bg-red-100 text-red-600'}`}>
                            {disabledStudents.length}
                        </span>
                    )}
                </button>
                <button 
                    onClick={() => setActiveTab('Examee')} 
                    className={`snap-start whitespace-nowrap py-2.5 sm:py-4 px-3.5 sm:px-6 md:px-8 font-black text-xs sm:text-sm rounded-xl sm:rounded-none transition-all duration-300 flex items-center gap-1.5 ${
                        activeTab === 'Examee' 
                            ? 'bg-indigo-600 text-white sm:bg-transparent sm:text-indigo-600 sm:border-b-4 sm:border-indigo-600 shadow-sm sm:shadow-none' 
                            : 'text-slate-500 sm:text-slate-400 hover:text-slate-700 hover:bg-slate-50 sm:hover:bg-transparent'
                    }`}
                >
                    <span>Examees</span>
                    {exameeStudents.length > 0 && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full transition-colors duration-300 ${activeTab === 'Examee' ? 'bg-white/20 text-white sm:bg-indigo-600 sm:text-white' : 'bg-indigo-100 text-indigo-700'}`}>
                            {exameeStudents.length}
                        </span>
                    )}
                </button>
                <button 
                    onClick={() => setActiveTab('Graduated')} 
                    className={`snap-start whitespace-nowrap py-2.5 sm:py-4 px-3.5 sm:px-6 md:px-8 font-black text-xs sm:text-sm rounded-xl sm:rounded-none transition-all duration-300 flex items-center gap-1.5 ${
                        activeTab === 'Graduated' 
                            ? 'bg-purple-600 text-white sm:bg-transparent sm:text-purple-600 sm:border-b-4 sm:border-purple-600 shadow-sm sm:shadow-none' 
                            : 'text-slate-500 sm:text-slate-400 hover:text-slate-700 hover:bg-slate-50 sm:hover:bg-transparent'
                    }`}
                >
                    <span>🎓 Alumni</span>
                    {graduatedStudents.length > 0 && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full transition-colors duration-300 ${activeTab === 'Graduated' ? 'bg-white/20 text-white sm:bg-purple-600 sm:text-white' : 'bg-purple-100 text-purple-700'}`}>
                            {graduatedStudents.length}
                        </span>
                    )}
                </button>
            </div>

            {/* STUDENT REGISTRY CONTAINER */}
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-300">
                
                {/* ================================================================= */}
                {/* MOBILE & TABLET CARD VIEW (ZERO HORIZONTAL SCROLL)                */}
                {/* ================================================================= */}
                <div className="block lg:hidden">
                    {!isCurrentSessionLocked && permissions.mark_examee && displayStudents.length > 0 && (
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                            <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                <input 
                                    type="checkbox" 
                                    onChange={handleSelectAll} 
                                    checked={isAllVisibleSelected} 
                                    className="w-4 h-4 accent-blue-600 cursor-pointer rounded"
                                />
                                <span className="text-xs font-black uppercase tracking-wider text-slate-600">
                                    Select All ({displayStudents.length})
                                </span>
                            </label>
                            <span className="text-[11px] font-bold text-slate-400">
                                Showing {Math.min(visibleCount, displayStudents.length)} of {displayStudents.length}
                            </span>
                        </div>
                    )}

                    {displayStudents.length === 0 ? (
                        <div className="p-10 text-center text-slate-400 font-bold text-sm">
                            No students found matching your criteria in this tab.
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {displayStudents.slice(0, visibleCount).map(student => {
                                const isRestricted = student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled';
                                return (
                                    <div 
                                        key={`mobile-${student.id}`} 
                                        className={`p-4 space-y-3 transition-colors ${
                                            student.enrollment_status === 'Disabled' 
                                                ? 'bg-red-50/30' 
                                                : selectedStudents.has(student.id) 
                                                    ? 'bg-blue-50/50' 
                                                    : 'bg-white'
                                        }`}
                                    >
                                        {/* Top Row: Checkbox + Avatar + Identity + Status */}
                                        <div className="flex items-start justify-between gap-2.5">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {!isCurrentSessionLocked && permissions.mark_examee && (
                                                    <input 
                                                        type="checkbox" 
                                                        checked={selectedStudents.has(student.id)} 
                                                        onChange={() => handleSelectStudent(student.id)} 
                                                        className="w-4 h-4 accent-blue-600 cursor-pointer shrink-0"
                                                    />
                                                )}
                                                <div className="w-11 h-11 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-300 shadow-xs">
                                                    {student.photo_url ? (
                                                        <img src={`https://cfac.in/api${student.photo_url}`} className="w-full h-full object-cover" alt={student.name} />
                                                    ) : (
                                                        <span className="w-full h-full flex items-center justify-center text-slate-500 font-black text-sm">{student.name.charAt(0)}</span>
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-black text-slate-900 text-sm leading-tight truncate">{student.name}</p>
                                                    <p className="text-[11px] font-bold text-blue-600 font-mono mt-0.5 truncate">{student.registration_no}</p>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                {student.enrollment_status === 'Pending' && <span className="bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-orange-200">Under Review</span>}
                                                {student.enrollment_status === 'Active' && <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-emerald-200">Active</span>}
                                                {student.enrollment_status === 'Disabled' && <span className="bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-red-200">Suspended</span>}
                                                {(student.enrollment_status === 'Graduated' || student.promotion_status === 'Graduated' || student.class_grade === 'Graduated') && <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border border-purple-200">🎓 Graduated</span>}

                                                {student.is_examee ? (
                                                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border border-blue-200 flex items-center gap-1">
                                                        <FaCheckCircle className="text-[8px]" /> Examee
                                                    </span>
                                                ) : (
                                                    <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider border border-slate-200">
                                                        Non-Examee
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Middle Info Strip: Course + Contact */}
                                        <div className="bg-slate-50/90 border border-slate-100 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                                            <span className="bg-white text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 shadow-xs">
                                                {student.class_grade}
                                            </span>
                                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600 min-w-0">
                                                <span className="flex items-center gap-1">
                                                    <FaPhoneAlt className="text-slate-400 text-[10px]" /> {student.contact_phone || 'N/A'}
                                                </span>
                                                {student.email && (
                                                    <span className="flex items-center gap-1 truncate max-w-[180px]">
                                                        <FaEnvelope className="text-slate-400 text-[10px] shrink-0" /> 
                                                        <span className="truncate">{student.email}</span>
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {student.enrollment_status === 'Disabled' && student.disabled_at && (
                                            <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider">
                                                Disabled: {new Date(student.disabled_at).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})}
                                            </p>
                                        )}

                                        {/* Primary Quick Actions */}
                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                            <button 
                                                onClick={() => handleOpenViewProfile(student)} 
                                                className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                                            >
                                                <FaEye className="text-slate-500" /> Profile
                                            </button>

                                            {permissions.mark_fees_cash && (
                                                <button 
                                                    onClick={() => openCashModal(student)} 
                                                    className={`py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all border ${
                                                        isRestricted 
                                                            ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' 
                                                            : isCurrentSessionLocked
                                                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                                                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                                    }`}
                                                >
                                                    <FaMoneyBillWave className={isRestricted ? 'text-slate-400' : isCurrentSessionLocked ? 'text-slate-600' : 'text-emerald-600'} /> 
                                                    {isCurrentSessionLocked ? 'Fee Ledger' : 'Collect Fee'}
                                                </button>
                                            )}

                                            {isWhatsAppEnabled && (
                                                <button 
                                                    onClick={() => handleOpenWhatsAppReminder(student)} 
                                                    className="col-span-2 sm:col-span-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-all"
                                                >
                                                    <FaWhatsapp className="text-sm" /> WhatsApp
                                                </button>
                                            )}
                                        </div>

                                        {/* Secondary Management Actions */}
                                        {isCurrentSessionLocked ? (
                                            <div className="flex items-center justify-between px-3 py-2 bg-amber-50/90 border border-amber-200 rounded-xl text-amber-900 text-[11px] font-bold">
                                                <span className="flex items-center gap-1.5"><FaLock className="text-amber-700 text-xs" /> Session {selectedSession} Locked</span>
                                                <span className="text-[10px] uppercase tracking-wider text-amber-800 bg-amber-200/50 px-2 py-0.5 rounded font-black">View Only</span>
                                            </div>
                                        ) : (
                                            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                                                {permissions.edit_profile && (
                                                    <button 
                                                        onClick={() => setEditStudent(student)} 
                                                        className="flex-1 min-w-[78px] py-2 px-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                                                    >
                                                        <FaUserEdit /> Edit
                                                    </button>
                                                )}

                                                {permissions.mark_examee && (
                                                    <button 
                                                        onClick={() => toggleExameeStatus(student)} 
                                                        className={`flex-1 min-w-[85px] py-2 px-2.5 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-all ${
                                                            student.is_examee 
                                                                ? 'bg-blue-600 text-white' 
                                                                : 'bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        <FaClipboardCheck /> {student.is_examee ? 'Examee' : 'Set Exam'}
                                                    </button>
                                                )}

                                                {permissions.mark_fees_cash && (
                                                    <button 
                                                        onClick={() => handleOpenMasterAssign(student)} 
                                                        className={`flex-1 min-w-[80px] py-2 px-2.5 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-all border ${
                                                            isRestricted 
                                                                ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' 
                                                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                                        }`}
                                                    >
                                                        <FaLayerGroup /> Batch
                                                    </button>
                                                )}

                                                {permissions.mark_fees_cash && (
                                                    <button 
                                                        onClick={() => handleOpenManualFee(student)} 
                                                        className={`flex-1 min-w-[85px] py-2 px-2.5 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1.5 active:scale-95 transition-all border ${
                                                            isRestricted 
                                                                ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' 
                                                                : 'bg-purple-50 text-purple-700 border-purple-200'
                                                        }`}
                                                    >
                                                        <FaFileInvoiceDollar /> Add Fee
                                                    </button>
                                                )}

                                                {permissions.suspend_students && student.enrollment_status === 'Active' && (
                                                    <button 
                                                        onClick={() => handleDisable(student.id)} 
                                                        className="py-2 px-3 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1 active:scale-95 transition-all"
                                                        title="Suspend Student"
                                                    >
                                                        <FaPause /> Suspend
                                                    </button>
                                                )}

                                                {permissions.suspend_students && student.enrollment_status === 'Disabled' && (
                                                    <button 
                                                        onClick={() => handleEnable(student.id)} 
                                                        className="py-2 px-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg font-bold text-[11px] flex items-center justify-center gap-1 active:scale-95 transition-all"
                                                        title="Re-activate Student"
                                                    >
                                                        <FaPlay /> Activate
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* ================================================================= */}
                {/* DESKTOP TABLE VIEW (UNCHANGED STRUCTURE FOR LARGE SCREENS)        */}
                {/* ================================================================= */}
                <div className="hidden lg:block overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-full whitespace-nowrap xl:whitespace-normal">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                {!isCurrentSessionLocked && permissions.mark_examee && (
                                    <th className="p-4 w-12 text-center">
                                        <input 
                                            type="checkbox" 
                                            onChange={handleSelectAll} 
                                            checked={isAllVisibleSelected} 
                                            className="w-4 h-4 accent-blue-600 cursor-pointer"
                                            title="Select/Deselect All Visible"
                                        />
                                    </th>
                                )}
                                <th className="p-4 font-black">Student Info</th>
                                <th className="p-4 font-black">Course / Grade</th>
                                <th className="p-4 font-black">Contact</th>
                                <th className="p-4 font-black text-center">Status</th>
                                <th className="p-4 font-black text-right min-w-[150px]">Operations</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {displayStudents.length === 0 ? (
                                <tr>
                                    <td colSpan={(!isCurrentSessionLocked && permissions.mark_examee) ? "6" : "5"} className="p-8 text-center text-slate-400 font-bold animate-pulse">
                                        No students found matching your criteria in this tab.
                                    </td>
                                </tr>
                            ) : (
                                displayStudents.slice(0, visibleCount).map(student => (
                                    <tr key={student.id} className={`transition-all duration-300 ease-in-out hover:shadow-md hover:-translate-y-0.5 ${student.enrollment_status === 'Disabled' ? 'bg-red-50/30' : selectedStudents.has(student.id) ? 'bg-blue-50/50' : 'hover:bg-blue-50/20'}`}>
                                        
                                        {!isCurrentSessionLocked && permissions.mark_examee && (
                                            <td className="p-4 text-center border-r border-slate-50">
                                                <input 
                                                    type="checkbox" 
                                                    checked={selectedStudents.has(student.id)} 
                                                    onChange={() => handleSelectStudent(student.id)} 
                                                    className="w-4 h-4 accent-blue-600 cursor-pointer"
                                                />
                                            </td>
                                        )}
                                        
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0 border border-slate-300 shadow-sm">
                                                    {student.photo_url ? <img src={`https://cfac.in/api${student.photo_url}`} className="w-full h-full object-cover" alt={student.name} /> : <span className="w-full h-full flex items-center justify-center text-slate-400 font-black text-xs">{student.name.charAt(0)}</span>}
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900">{student.name}</p>
                                                    <p className="text-[10px] font-bold text-blue-600 font-mono mt-0.5">{student.registration_no}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
    <span className="inline-block whitespace-nowrap bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-lg border border-slate-200 shadow-sm">
        {student.class_grade}
    </span>
</td>
                                        <td className="p-4 text-xs font-medium text-slate-600">
                                            <p className="flex items-center gap-1.5"><FaPhoneAlt className="text-slate-400" /> {student.contact_phone || 'N/A'}</p>
                                            <p className="mt-1 flex items-center gap-1.5"><FaEnvelope className="text-slate-400" /> {student.email || 'N/A'}</p>
                                        </td>
                                        <td className="p-4 text-center">
                                            <div className="flex flex-col items-center gap-1.5">
                                                {student.enrollment_status === 'Pending' && <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider animate-pulse border border-orange-200 shadow-sm">Under Review</span>}
                                                {student.enrollment_status === 'Active' && <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-200 shadow-sm">Active</span>}
                                                {student.enrollment_status === 'Disabled' && <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-red-200 shadow-sm">Suspended</span>}
                                                {(student.enrollment_status === 'Graduated' || student.promotion_status === 'Graduated' || student.class_grade === 'Graduated') && <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border border-purple-200 shadow-sm">🎓 Graduated</span>}
                                                
                                                {student.is_examee ? (
                                                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border border-blue-200 shadow-sm flex items-center justify-center gap-1">
                                                        <FaCheckCircle /> Examee
                                                    </span>
                                                ) : (
                                                    <span className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider border border-slate-200 shadow-sm flex items-center justify-center gap-1">
                                                        Non-Examee
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                {isCurrentSessionLocked ? (
                                                    <>
                                                        <button onClick={() => handleOpenViewProfile(student)} className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm" title="View Profile (Read-Only)">
                                                            <FaEye className="text-slate-500" />
                                                        </button>

                                                        {permissions.mark_fees_cash && (
                                                            <button onClick={() => openCashModal(student)} className="p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200" title="View Fee Ledger (Read-Only Audit)">
                                                                <FaMoneyBillWave className="text-slate-600 text-base" />
                                                            </button>
                                                        )}

                                                        {isWhatsAppEnabled && (
                                                            <button 
                                                                onClick={() => handleOpenWhatsAppReminder(student)} 
                                                                className="p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200" 
                                                                title="Send WhatsApp Notice"
                                                            >
                                                                <FaWhatsapp className="text-emerald-600 text-lg" />
                                                            </button>
                                                        )}

                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0">
                                                            <FaLock className="text-[9px] text-amber-700" /> Locked
                                                        </span>
                                                    </>
                                                ) : (
                                                    <>
                                                        {permissions.mark_examee && (
                                                            <button onClick={() => toggleExameeStatus(student)} className={`p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm ${student.is_examee ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title={student.is_examee ? "Remove Examee Mark" : "Mark as Examee"}>
                                                                <FaClipboardCheck />
                                                            </button>
                                                        )}

                                                        <button onClick={() => handleOpenViewProfile(student)} className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm" title="View Profile">
                                                            <FaEye className="text-slate-500" />
                                                        </button>
                                                        
                                                        {permissions.edit_profile && (
                                                            <button onClick={() => setEditStudent(student)} className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm" title="Edit Profile">
                                                                <FaUserEdit className="text-blue-500 text-lg" />
                                                            </button>
                                                        )}
                                                        
                                                        {permissions.suspend_students && student.enrollment_status === 'Active' && (
                                                            <button onClick={() => handleDisable(student.id)} title="Suspend Student" className="p-2 text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-lg text-sm border border-amber-200 shadow-sm transition-all duration-300 hover:scale-105 active:scale-95">
                                                                <FaPause />
                                                            </button>
                                                        )}
                                                        {permissions.suspend_students && student.enrollment_status === 'Disabled' && (
                                                            <button onClick={() => handleEnable(student.id)} title="Re-activate Student" className="p-2 text-emerald-600 bg-emerald-50 hover:bg-emerald-100 rounded-lg text-sm border border-emerald-200 shadow-sm transition-all duration-300 hover:scale-105 active:scale-95">
                                                                <FaPlay />
                                                            </button>
                                                        )}
                                                        {permissions.mark_fees_cash && (
                                                            <button onClick={() => handleOpenMasterAssign(student)} className={`p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm ${student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600 border border-indigo-200'}`} title="Assign Fee Master / Batch">
                                                                <FaLayerGroup className={student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'text-slate-400' : 'text-indigo-600 text-lg'} />
                                                            </button>
                                                        )}
                                                        {permissions.mark_fees_cash && (
                                                            <button onClick={() => handleOpenManualFee(student)} className={`p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm ${student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : 'bg-purple-50 hover:bg-purple-100 text-purple-600 border border-purple-200'}`} title="Assign Manual Fee">
                                                                <FaFileInvoiceDollar className={student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'text-slate-400' : 'text-purple-600 text-lg'} />
                                                            </button>
                                                        )}

                                                        {permissions.mark_fees_cash && (
                                                            <button onClick={() => openCashModal(student)} className={`p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm ${student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : 'bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'}`} title="Collect Cash">
                                                                <FaMoneyBillWave className={student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled' ? 'text-slate-400' : 'text-emerald-600 text-lg'} />
                                                            </button>
                                                        )}

                                                        {isWhatsAppEnabled && (
                                                            <button 
                                                                onClick={() => handleOpenWhatsAppReminder(student)} 
                                                                className="p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200" 
                                                                title="Send WhatsApp Notice / Fee Reminder"
                                                            >
                                                                <FaWhatsapp className="text-emerald-600 text-lg" />
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>

                                            {student.enrollment_status === 'Disabled' && student.disabled_at && (
                                               <span className="text-[9px] text-red-500 font-bold block mt-2 tracking-widest uppercase">
                                                   Disabled: {new Date(student.disabled_at).toLocaleDateString('en-IN', {day: 'numeric', month: 'short', year: 'numeric'})}
                                               </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                
                {displayStudents.length > visibleCount && (
                    <div ref={loaderRef} className="p-5 sm:p-6 text-center text-slate-400 font-bold text-xs uppercase tracking-widest animate-pulse bg-slate-50 border-t border-slate-100">
                        Loading more records...
                    </div>
                )}
            </div>

            {/* PRINT CONTAINER (HIDDEN) */}
            <div id="print-data-container" style={{ display: 'none' }}>
                <div className="print-header">
                    <h1>Contemporary Foundation For Art and Craft (CFAC)</h1>
                    <h2>Official Student Registry Report - {activeTab} Category</h2>
                    <p>Institution: <strong>{school?.name} ({school?.code})</strong> | Generated: {new Date().toLocaleString()}</p>
                </div>

                <table>
                    <thead>
                        <tr>
                            <th>Reg. No.</th>
                            <th>Student Name</th>
                            <th>Course</th>
                            <th>Examee</th>
                            <th>Status</th>
                            <th>Gender / DOB</th>
                            <th>Parents Info</th>
                            <th>Contact Details</th>
                            <th>Address</th>
                            <th>Portal Password</th>
                        </tr>
                    </thead>
                    <tbody>
                        {displayStudents.map(student => (
                            <tr key={'print-'+student.id}>
                                <td className="font-mono">{student.registration_no}</td>
                                <td><strong>{student.name}</strong></td>
                                <td>{student.class_grade}</td>
                                <td className={student.is_examee ? 'text-blue' : ''}>{student.is_examee ? 'Yes' : 'No'}</td>
                                <td className={student.enrollment_status === 'Active' ? 'text-green' : 'text-orange'}>{student.enrollment_status}</td>
                                <td>{student.gender || '-'}<br/>{student.dob ? new Date(student.dob).toLocaleDateString() : '-'}</td>
                                <td>F: {student.father_name || '-'}<br/>M: {student.mother_name || '-'}</td>
                                <td>{student.contact_phone || '-'}<br/>{student.email || '-'}</td>
                                <td>{student.address || '-'}</td>
                                <td className="font-mono text-blue">
                                    {student.enrollment_status === 'Pending' ? '[Pending]' : (student.password || '-')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div className="print-footer">
                    <p>Total Records: {displayStudents.length}</p>
                    <p>Authorized Signature: _______________________</p>
                </div>
            </div>

            {/* ======================================================================================= */}
            {/* VIEW PROFILE MODAL (DIGITAL DOSSIER - BOTTOM SHEET ON MOBILE)                           */}
            {/* ======================================================================================= */}
            {mounted && typeof document !== 'undefined' && viewStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 transition-all duration-300">
                    <div className={`bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full ${permissions.student_timeline ? 'max-w-6xl' : 'max-w-lg'} overflow-hidden transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[92vh] sm:max-h-[90vh]`}>
                        
                        <div className={`bg-gradient-to-r shrink-0 ${viewStudent.enrollment_status === 'Disabled' ? 'from-red-600 to-red-800' : 'from-blue-600 to-indigo-600'} p-4 sm:p-6 text-white flex justify-between items-center gap-3`}>
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                <div className="relative shrink-0">
                                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/20 border-2 border-white/50 overflow-hidden p-0.5 relative">
                                        {viewStudent.photo_url ? (
                                            <img 
                                                src={`https://cfac.in/api${viewStudent.photo_url}?t=${new Date().getTime()}`} 
                                                className="w-full h-full object-cover rounded-full" 
                                                alt={viewStudent.name}
                                            />
                                        ) : (
                                            <div className="w-full h-full bg-white/20 rounded-full flex items-center justify-center font-black text-xl">
                                                {viewStudent.name.charAt(0)}
                                            </div>
                                        )}
                                        
                                        {isUploadingPhoto && (
                                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center rounded-full">
                                                <span className="animate-spin text-white text-lg sm:text-2xl">⏳</span>
                                            </div>
                                        )}
                                    </div>

                                    {permissions.update_photo && !isCurrentSessionLocked && (
                                        <>
                                            <button 
                                                onClick={() => fileInputRef.current.click()}
                                                disabled={isUploadingPhoto}
                                                className="absolute -bottom-1 -right-1 bg-white hover:bg-slate-100 text-blue-600 w-7 h-7 flex items-center justify-center rounded-full shadow-lg border-2 border-slate-200 transition-transform hover:scale-110 active:scale-95 z-10 cursor-pointer disabled:opacity-50"
                                                title="Upload / Update Official Photo"
                                            >
                                                <FaCamera className="text-xs" />
                                            </button>
                                            
                                            <input 
                                                type="file" 
                                                ref={fileInputRef} 
                                                onChange={handlePhotoUpload} 
                                                className="hidden" 
                                                accept="image/*" 
                                            />
                                        </>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <h3 className="text-base sm:text-xl font-black truncate">{viewStudent.name}</h3>
                                    <p className="text-white/80 font-mono text-xs sm:text-sm truncate">{viewStudent.registration_no}</p>
                                </div>
                            </div>
                            <button onClick={() => { setViewStudent(null); setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/30 text-white font-bold text-lg transition-all duration-300 hover:scale-110 active:scale-95"><FaTimes /></button>
                        </div>

                        <div className={`flex flex-col ${permissions.student_timeline ? 'lg:flex-row' : ''} overflow-y-auto custom-scrollbar flex-1 bg-slate-50`}>
                            
                            <div className={`p-4 sm:p-6 space-y-4 ${permissions.student_timeline ? 'lg:w-[35%] lg:border-r border-slate-200 bg-white' : 'w-full bg-white'}`}>
                                {viewStudent.enrollment_status === 'Pending' && (
                                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-bold text-center flex items-center justify-center gap-2">
                                        <FaHourglassHalf className="text-amber-600 shrink-0" /> Application is pending verification from CFAC HQ.
                                    </div>
                                )}
                                {viewStudent.enrollment_status === 'Disabled' && (
                                    <div className="bg-red-50 p-3 rounded-xl border border-red-200 text-red-700 text-xs font-bold text-center flex flex-col items-center">
                                        <div className="flex items-center gap-2"><FaExclamationTriangle className="text-red-600" /> <span>ACCOUNT SUSPENDED</span></div>
                                        <span className="text-[10px] mt-0.5">They currently have no access to the Student Portal.</span>
                                    </div>
                                )}

                                <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-3.5 sm:p-4 rounded-xl border border-amber-200 shadow-sm transition-all duration-300 hover:shadow-md">
                                    <div className="flex justify-between items-center gap-2 mb-2">
                                        <h4 className="font-black text-amber-900 text-[10px] uppercase tracking-widest flex items-center gap-1.5"><FaGraduationCap className="text-amber-600 text-sm"/> Lifetime Scholarship</h4>
                                        {!isCurrentSessionLocked && (
                                            <button onClick={() => setLifetimeModal({ isOpen: true, percent: viewStudent.concession_percent || '', reason: viewStudent.concession_reason || '' })} className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-2.5 py-1.5 rounded-lg text-[10px] uppercase tracking-widest transition-all duration-300 shadow-sm active:scale-95">
                                                Update
                                            </button>
                                        )}
                                    </div>
                                    {viewStudent.concession_percent > 0 ? (
                                        <p className="text-xs font-bold text-amber-800 leading-tight mt-1">
                                            Active: <span className="bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded">{viewStudent.concession_percent}% Discount</span><br/>
                                            <span className="text-[10px] text-amber-600 font-medium block mt-1">Reason: {viewStudent.concession_reason || 'N/A'}</span>
                                        </p>
                                    ) : (
                                        <p className="text-[11px] font-medium text-amber-700 mt-1">No active lifetime concessions.</p>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-2.5 sm:gap-4 text-sm">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Stream</p>
                                        <p className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 break-words">{viewStudent.stream || '-'}</p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Course</p>
                                        <p className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 break-words">{viewStudent.class_grade || '-'}</p>
                                    </div>
                                    
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Father's Name</p>
                                        <p className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 break-words">{viewStudent.father_name || '-'}</p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Mother's Name</p>
                                        <p className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5 break-words">{viewStudent.mother_name || '-'}</p>
                                    </div>
                                    
                                    <div className="col-span-2 sm:col-span-1 bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</p>
                                            <p className="font-bold text-slate-800 text-xs sm:text-sm mt-0.5">{viewStudent.contact_phone || '-'}</p>
                                        </div>
                                        {isWhatsAppEnabled && viewStudent.contact_phone && (
                                            <button
                                                type="button"
                                                onClick={() => handleOpenWhatsAppReminder(viewStudent)}
                                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 shrink-0"
                                                title="Send WhatsApp Message"
                                            >
                                                <FaWhatsapp className="text-sm text-emerald-600" />
                                                <span>WhatsApp</span>
                                            </button>
                                        )}
                                    </div>
                                    <div className="col-span-2 sm:col-span-1 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Portal Password</p>
                                        <p className={`font-mono font-bold flex items-center gap-1.5 text-xs sm:text-sm mt-0.5 break-all ${viewStudent.enrollment_status === 'Pending' ? 'text-amber-500 text-xs' : 'text-blue-600'}`}>
                                            {viewStudent.enrollment_status === 'Pending' ? <><FaLock className="text-amber-500"/> Hidden (Pending)</> : viewStudent.password}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs sm:text-sm">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Full Address</p>
                                    <p className="font-bold text-slate-800 mt-0.5 leading-relaxed">{viewStudent.address || '-'}</p>
                                </div>
                            </div>

                            {permissions.student_timeline && (
                                <div className="flex-1 p-4 sm:p-6 flex flex-col gap-4 sm:gap-6 lg:w-[65%]">
                                    
                                    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden shrink-0 transition-all duration-300 ${editTimelineId ? 'border-amber-400 shadow-amber-100' : 'border-blue-100'}`}>
                                        <div className={`p-3 border-b px-4 flex justify-between items-center ${editTimelineId ? 'bg-amber-50 border-amber-200' : 'bg-blue-50/50 border-blue-100'}`}>
                                            <h4 className={`text-xs sm:text-sm font-black uppercase tracking-widest flex items-center gap-2 ${editTimelineId ? 'text-amber-700' : 'text-blue-900'}`}>
                                                {editTimelineId ? <><FaEdit /> Edit Timeline Entry</> : <><FaClipboardList /> Add Timeline Entry</>}
                                            </h4>
                                            {editTimelineId && (
                                                <button onClick={() => { setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="text-xs font-bold text-amber-800 hover:underline transition-all duration-300">
                                                    Cancel Edit
                                                </button>
                                            )}
                                        </div>
                                        <form onSubmit={submitTimelineEntry} className="p-3.5 sm:p-4 space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                                                <div className="sm:col-span-2">
                                                    <input type="text" placeholder="Title (e.g., Warning Letter, Top Performer)" value={newTimeline.title} onChange={e => setNewTimeline({...newTimeline, title: e.target.value})} required className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold transition-all duration-300 focus:bg-white" />
                                                </div>
                                                <div>
                                                    <select value={newTimeline.category} onChange={e => setNewTimeline({...newTimeline, category: e.target.value})} className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold text-slate-700 transition-all duration-300 focus:bg-white cursor-pointer">
                                                        <option value="Info">📘 Info</option>
                                                        <option value="Warning">🔴 Warning</option>
                                                        <option value="Appreciation">⭐ Appreciation</option>
                                                        <option value="Fee Reminder">💰 Fee Reminder</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <textarea placeholder="Write your official remarks here..." value={newTimeline.message} onChange={e => setNewTimeline({...newTimeline, message: e.target.value})} required className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-medium transition-all duration-300 focus:bg-white" rows="2"></textarea>
                                            
                                            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2.5 sm:gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                <div className="flex items-center gap-2.5 overflow-hidden">
                                                    <label className="shrink-0 bg-white border border-slate-200 px-3 py-2 rounded-lg text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-100 shadow-sm flex items-center gap-2 transition-all active:scale-95">
                                                        <FaPaperclip className="text-slate-500" /> {editTimelineId ? 'Replace File' : 'Attach File'}
                                                        <input type="file" className="hidden" onChange={e => setNewTimeline({...newTimeline, attachment: e.target.files[0]})} />
                                                    </label>
                                                    {newTimeline.attachment && <span className="text-[10px] text-emerald-600 font-bold truncate pr-2">{newTimeline.attachment.name}</span>}
                                                </div>

                                                <label className="flex items-center gap-2 cursor-pointer group bg-white border border-slate-200 px-3 py-2 rounded-lg justify-center shadow-sm transition-all">
                                                    <input type="checkbox" checked={newTimeline.is_visible_to_student} onChange={e => setNewTimeline({...newTimeline, is_visible_to_student: e.target.checked})} className="w-3.5 h-3.5 accent-blue-600" />
                                                    <span className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-300 ${newTimeline.is_visible_to_student ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
                                                        {newTimeline.is_visible_to_student ? <><FaEye className="text-blue-600"/> Visible to Student</> : <><FaLock className="text-slate-400"/> Hidden (Admin Only)</>}
                                                    </span>
                                                </label>
                                                
                                                <button type="submit" disabled={isSubmittingTimeline} className={`text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all duration-300 active:scale-95 disabled:opacity-50 shadow-sm flex items-center justify-center gap-2 ${editTimelineId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-black'}`}>
                                                    <FaSave /> {isSubmittingTimeline ? 'Saving...' : (editTimelineId ? 'Update Entry' : 'Post Entry')}
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex-1 flex flex-col min-h-[260px]">
                                        <h4 className="text-xs sm:text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Historical Records</h4>
                                        
                                        {timelineLoading ? (
                                            <div className="flex-1 flex items-center justify-center text-slate-400 font-bold animate-pulse text-sm">Loading records...</div>
                                        ) : timeline.length === 0 ? (
                                            <div className="flex-1 flex items-center justify-center text-slate-400 font-medium text-sm text-center py-6">No timeline entries found for this student.</div>
                                        ) : (
                                            <div className="space-y-4 overflow-y-auto pr-1 sm:pr-2 custom-scrollbar">
                                                {timeline.map(entry => (
                                                    <div key={entry.id} className="relative pl-7 sm:pl-8 pb-4 group">
                                                        <div className="absolute left-0 top-0 h-full w-px bg-slate-200 ml-3.5 group-last:bg-transparent transition-all duration-300"></div>
                                                        <div className="absolute left-0 top-0 border-[3px] border-white shadow-sm rounded-full bg-white z-10">
                                                            {getTimelineIcon(entry.category)}
                                                        </div>
                                                        <div className={`bg-slate-50 border ${entry.id === editTimelineId ? 'border-amber-300 ring-2 ring-amber-100' : (entry.category==='Warning'?'border-red-100':entry.category==='Appreciation'?'border-emerald-100':entry.category==='Fee Reminder'?'border-orange-100':'border-slate-200')} p-3 sm:p-3.5 rounded-2xl shadow-sm transition-all duration-300`}>
                                                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                                                                <div>
                                                                    <h5 className="font-bold text-slate-900 text-sm leading-tight">{entry.title}</h5>
                                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{new Date(entry.created_at).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}</p>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                                                                    <button onClick={() => toggleTimelineVisibility(entry.id, entry.is_visible_to_student)} title="Toggle Student Visibility" className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all active:scale-95 ${entry.is_visible_to_student ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-slate-200 text-slate-500 border-slate-300'}`}>
                                                                        {entry.is_visible_to_student ? <><FaEye /> Visible</> : <><FaLock /> Hidden</>}
                                                                    </button>
                                                                    <button onClick={() => handleEditTimelineClick(entry)} className="text-blue-500 hover:text-blue-700 bg-white border border-slate-200 rounded-lg p-1.5 shadow-sm transition-all active:scale-95" title="Edit"><FaEdit /></button>
                                                                    <button onClick={() => deleteTimelineEntry(entry.id)} className="text-red-400 hover:text-red-600 bg-white border border-slate-200 rounded-lg p-1.5 shadow-sm transition-all active:scale-95" title="Delete"><FaTrashAlt /></button>
                                                                </div>
                                                            </div>
                                                            <p className="text-slate-700 text-xs sm:text-sm font-medium leading-relaxed bg-white p-3 rounded-xl border border-slate-100 whitespace-pre-wrap">{entry.message}</p>
                                                            {entry.attachment_url && (
                                                                <div className="mt-3">
                                                                    <a href={`https://cfac.in/api${entry.attachment_url}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-all shadow-sm active:scale-95">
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
            , document.body)}

            {/* ======================================================================================= */}
            {/* CASH & LEDGER MODAL (BOTTOM SHEET ON MOBILE + UNLOCKED BULK ACTIONS)                    */}
            {/* ======================================================================================= */}
            {mounted && typeof document !== 'undefined' && cashStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[92vh] sm:max-h-[90vh]">
                        
                        {/* Wallet Strip */}
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-indigo-100 px-4 sm:px-6 py-4 sm:py-5 flex flex-wrap justify-between items-center gap-3 shrink-0">
                            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-indigo-600 text-lg sm:text-xl shrink-0">
                                    <FaWallet />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Student Wallet Balance</p>
                                    {liveWalletBalance === 0 ? (
                                        <p className="text-slate-700 font-bold text-base sm:text-lg leading-tight">₹0.00 <span className="text-xs font-medium text-slate-500">(Cleared)</span></p>
                                    ) : liveWalletBalance > 0 ? (
                                        <p className="text-emerald-600 font-black text-lg sm:text-xl leading-tight flex items-center flex-wrap gap-1.5">
                                            <span>+ ₹{liveWalletBalance.toLocaleString('en-IN')}</span>
                                            <span className="text-[9px] bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded text-emerald-700 uppercase tracking-widest">Advance</span>
                                        </p>
                                    ) : (
                                        <p className="text-red-600 font-black text-lg sm:text-xl leading-tight flex items-center flex-wrap gap-1.5">
                                            <span>- ₹{Math.abs(liveWalletBalance).toLocaleString('en-IN')}</span>
                                            <span className="text-[9px] bg-red-100 border border-red-200 px-2 py-0.5 rounded text-red-700 uppercase tracking-widest">Shortfall</span>
                                        </p>
                                    )}
                                </div>
                            </div>
                            
                            <button onClick={() => setShowHistoryModal(true)} className="flex items-center gap-1.5 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50 text-indigo-700 text-xs font-bold px-3.5 py-2 sm:py-2.5 rounded-xl transition-all duration-300 shadow-sm active:scale-95 shrink-0">
                                <FaHistory /> <span>History</span>
                            </button>
                        </div>

                        {/* Title + Bulk Actions */}
                        <div className="p-4 sm:p-6 border-b border-slate-100 bg-white space-y-3 shrink-0">
                            <div className="flex justify-between items-start gap-3">
                                <div className="min-w-0">
                                    <h3 className="text-lg sm:text-xl font-black text-slate-800 leading-tight">
                                        {isCurrentSessionLocked ? "Student Fee Ledger & Audit" : "Cash & Ledger Management"}
                                    </h3>
                                    <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5 truncate">
                                        {isCurrentSessionLocked ? "Historical fee records for " : "Managing fees for "}
                                        <span className="font-bold text-blue-600">{cashStudent.name}</span>
                                    </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    {!isCurrentSessionLocked && (
                                        <>
                                            <button 
                                                onClick={() => setBulkConcessionModal({ isOpen: true, new_amount: '', remarks: '' })}
                                                className="bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all shadow-sm hidden sm:block active:scale-95"
                                            >
                                                Bulk Adjust
                                            </button>
                                            <button 
                                                onClick={() => handleWaivePending(cashStudent.id)} 
                                                className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all shadow-sm hidden sm:block active:scale-95"
                                            >
                                                Waive All Pending
                                            </button>
                                        </>
                                    )}
                                    <button onClick={() => setCashStudent(null)} className="w-9 h-9 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center text-lg">
                                        <FaTimes />
                                    </button>
                                </div>
                            </div>

                            {/* Mobile-Visible Bulk Actions */}
                            {!isCurrentSessionLocked && (
                                <div className="grid grid-cols-2 gap-2 sm:hidden">
                                    <button 
                                        onClick={() => setBulkConcessionModal({ isOpen: true, new_amount: '', remarks: '' })}
                                        className="bg-amber-50 active:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-black uppercase tracking-wider py-2 px-3 rounded-xl transition-all active:scale-95"
                                    >
                                        Bulk Adjust
                                    </button>
                                    <button 
                                        onClick={() => handleWaivePending(cashStudent.id)} 
                                        className="bg-red-50 active:bg-red-100 text-red-700 border border-red-200 text-[11px] font-black uppercase tracking-wider py-2 px-3 rounded-xl transition-all active:scale-95"
                                    >
                                        Waive All Pending
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* PREVIOUS YEAR ARREARS BANNER (CARRIED FORWARD DUES) */}
                        {studentArrears && studentArrears.past_arrears && studentArrears.past_arrears.total_arrears > 0 && (
                            <div className="mx-4 sm:mx-6 mt-3 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 shadow-sm space-y-2.5 shrink-0">
                                <div className="flex flex-wrap items-center justify-between gap-2.5">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-white">
                                                Previous Year Arrears
                                            </span>
                                            <span className="text-xs sm:text-sm font-black text-amber-950 tabular-nums">
                                                Session 2026 Dues: ₹{Number(studentArrears.past_arrears.total_arrears).toLocaleString('en-IN')}
                                            </span>
                                            {studentArrears.is_past_session_locked && (
                                                <span className="text-[10px] font-bold bg-amber-200/70 text-amber-900 px-2 py-0.5 rounded">
                                                    🔒 Locked Session
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-amber-800 mt-0.5">
                                            {studentArrears.is_past_session_locked
                                                ? "Session 2026 is locked. Any payment collected will be recorded in Session 2027 revenue and clear historical invoices."
                                                : "Outstanding dues from Session 2026. Payment will clear historical invoices."}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {/* Student Late Fine Toggle */}
                                        <button
                                            type="button"
                                            onClick={() => handleToggleStudentArrearsLateFee(cashStudent.registration_no, !studentArrears.past_arrears.invoices.some(i => i.freeze_late_fee === 1))}
                                            className={`text-[10px] font-bold px-2.5 py-1.5 rounded-xl border transition-all active:scale-95 ${
                                                studentArrears.past_arrears.invoices.some(i => i.freeze_late_fee === 1)
                                                    ? "bg-slate-100 text-slate-700 border-slate-300"
                                                    : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                                            }`}
                                        >
                                            {studentArrears.past_arrears.invoices.some(i => i.freeze_late_fee === 1)
                                                ? "🛑 Fine Frozen"
                                                : "⏱️ Fine Active"}
                                        </button>

                                        {/* Collect / Mark Paid Button */}
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setArrearsPayForm({
                                                    amount: studentArrears.past_arrears.total_arrears,
                                                    payment_method: 'Cash',
                                                    transaction_ref: `CASH-ARR-${Date.now()}`,
                                                    notes: 'Counter collection'
                                                });
                                                setShowArrearsPayModal(true);
                                            }}
                                            className="bg-orange-600 hover:bg-orange-700 text-white font-black text-xs px-3.5 py-1.5 rounded-xl shadow-xs transition-transform active:scale-95 flex items-center gap-1.5 shrink-0"
                                        >
                                            <span>Collect Arrears</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Accordion / Itemized breakdown */}
                                <div className="pt-2 border-t border-amber-200/70">
                                    <button
                                        type="button"
                                        onClick={() => setShowArrearsBreakdown(!showArrearsBreakdown)}
                                        className="text-[11px] font-bold text-amber-900 hover:text-amber-950 flex items-center gap-1"
                                    >
                                        <span>{showArrearsBreakdown ? "▼ Hide Past Invoices" : `▶ View Itemized Invoices (${studentArrears.past_arrears.invoices.length})`}</span>
                                    </button>

                                    {showArrearsBreakdown && (
                                        <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                                            {studentArrears.past_arrears.invoices.map(inv => (
                                                <div key={inv.id} className="p-2 bg-white rounded-xl border border-amber-200 flex items-center justify-between text-xs">
                                                    <div>
                                                        <span className="font-mono text-[10px] text-slate-500 mr-2">INV-#{inv.id}</span>
                                                        <span className="font-bold text-slate-800">{inv.fee_category}</span>
                                                        <span className="text-slate-400 text-[10px] ml-2">({inv.session_name || '2026'})</span>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="font-bold text-slate-900">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* If Locked, show Locked Audit Notice instead of Live/Backdated Toggle Bar */}
                        {isCurrentSessionLocked ? (
                            <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 text-amber-900 text-xs font-bold">
                                <span className="flex items-center gap-2">
                                    <FaLock className="text-amber-700 shrink-0" />
                                    Session {selectedSession} is locked. Invoices and payment records are in read-only audit mode.
                                </span>
                                <span className="text-[10px] uppercase tracking-wider bg-amber-200/60 text-amber-900 px-2 py-0.5 rounded font-black shrink-0">Audit View</span>
                            </div>
                        ) : (
                            /* Live / Backdated Toggle Bar */
                            <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-6 py-3 sm:py-4 flex flex-col lg:flex-row gap-3 sm:gap-4 items-start lg:items-center justify-between shrink-0 flex-wrap shadow-inner">
                                <div className="flex items-center shrink-0">
                                    <label className="relative inline-flex items-center cursor-pointer group">
                                        <input type="checkbox" className="sr-only peer" checked={isLiveEntryMode} onChange={() => setIsLiveEntryMode(!isLiveEntryMode)} />
                                        <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all duration-300 peer-checked:bg-emerald-500"></div>
                                        <span className={`ml-3 text-xs sm:text-sm font-black uppercase tracking-widest transition-colors duration-300 ${isLiveEntryMode ? 'text-emerald-600' : 'text-slate-400'}`}>Live Entry</span>
                                    </label>
                                </div>

                                {!isLiveEntryMode && (
                                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2.5 sm:gap-3 w-full lg:w-auto animate-fade-in flex-wrap">
                                        <span className="shrink-0 text-[10px] font-black text-amber-600 uppercase tracking-widest bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                                            Backdated Entry
                                        </span>
                                        <input 
                                            type="date" 
                                            value={manualPaidDate}
                                            onChange={(e) => setManualPaidDate(e.target.value)}
                                            className="shrink-0 p-2 border-2 border-amber-300 rounded-xl text-sm font-bold text-amber-900 outline-none focus:ring-2 focus:ring-amber-500 w-full sm:w-auto bg-white"
                                        />
                                        <span className="text-[10px] text-slate-400 font-bold leading-tight flex-1 min-w-[180px]">
                                            *Time will be logged automatically based on when you click 'Mark as Paid'
                                        </span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Invoices List */}
                        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-50/50 flex-1 custom-scrollbar">
                            {invoiceLoading ? (
                                <p className="text-center text-slate-400 font-bold py-10 animate-pulse text-sm">Syncing Ledger Database...</p>
                            ) : (
                                <div className="space-y-3.5 sm:space-y-4">
                                    {studentInvoices.length === 0 ? (
                                        <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-slate-500">
                                            <FaCheckCircle className="text-emerald-500 text-5xl block mx-auto mb-3 opacity-80" />
                                            <p className="font-bold">No pending fees!</p>
                                        </div>
                                    ) : (
                                        [...studentInvoices].sort((a, b) => {
                                            if (a.status === 'Paid' && b.status !== 'Paid') return 1;
                                            if (b.status === 'Paid' && a.status !== 'Paid') return -1;
                                            const dateA = a.due_date ? new Date(a.due_date).getTime() : 0;
                                            const dateB = b.due_date ? new Date(b.due_date).getTime() : 0;
                                            return dateA - dateB;
                                        }).map(inv => {
                                            const lateStatus = getLateFeeStatus(inv);
                                            
                                            return (
                                                <div key={inv.id} className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-sm transition-all duration-300 ${inv.status === 'Pending' ? 'border-red-200 bg-red-50/10' : inv.status === 'Processing' ? 'border-amber-200 bg-amber-50/30' : 'border-emerald-200 opacity-90'}`}>
                                                    <div className="flex flex-col sm:flex-row justify-between items-start gap-3 mb-4">
                                                        <div className="min-w-0">
                                                            <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                                                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${inv.status === 'Pending' ? 'bg-red-50 text-red-600 border-red-200' : inv.status === 'Processing' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                                                                    {inv.status}
                                                                </span>
                                                                {inv.payment_method && <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-md">{inv.payment_method}</span>}
                                                                
                                                                {lateStatus?.type === 'applied' && (
                                                                    <span className="text-[9px] font-black text-red-600 uppercase tracking-widest bg-red-100 px-2 py-0.5 rounded-md border border-red-200 flex items-center gap-1">
                                                                        <FaExclamationCircle /> Penalty Included
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="font-bold text-slate-900 text-sm sm:text-base">{inv.fee_category}</p>
                                                            <p className="text-[10px] font-black text-slate-500 mt-1 uppercase tracking-widest">
                                                                Due: {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : 'Immediate'}
                                                            </p>
                                                            
                                                            {lateStatus?.type === 'applied' && <p className="text-[10px] font-bold text-red-600 mt-1 flex items-center gap-1"><FaExclamationTriangle className="shrink-0" /> {lateStatus.text}</p>}
                                                            {lateStatus?.type === 'danger' && <p className="text-[10px] font-bold text-red-600 mt-1 flex items-center gap-1 animate-pulse"><FaExclamationTriangle className="shrink-0" /> {lateStatus.text}</p>}
                                                            {lateStatus?.type === 'warning' && <p className="text-[10px] font-bold text-amber-600 mt-1 flex items-center gap-1"><FaHourglassHalf className="shrink-0" /> {lateStatus.text}</p>}
                                                            {lateStatus?.type === 'overdue_no_fine' && <p className="text-[10px] font-bold text-orange-500 mt-1 flex items-center gap-1"><FaExclamationCircle className="shrink-0" /> {lateStatus.text}</p>}

                                                            {inv.transaction_id && <p className="text-[10px] font-mono text-slate-500 mt-1 break-all">Ref: {inv.transaction_id}</p>}
                                                        </div>
                                                        
                                                        <div className="w-full sm:w-auto flex sm:flex-col items-center sm:items-end justify-between sm:justify-start pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                                            <span className="text-[10px] font-black text-slate-400 uppercase sm:hidden">Amount</span>
                                                            {inv.original_amount && parseFloat(inv.original_amount) !== parseFloat(inv.amount) ? (
                                                                <div className="flex flex-col items-end">
                                                                    {inv.is_late_fee_applied ? (
                                                                        <>
                                                                            <div className="flex items-center gap-1.5 text-[10px] font-bold mb-1">
                                                                                <span className="text-slate-400">Base: ₹{parseFloat(inv.original_amount).toLocaleString('en-IN')}</span>
                                                                                <span className="text-red-500 bg-red-50 px-1 rounded">+ Fine: ₹{(parseFloat(inv.amount) - parseFloat(inv.original_amount)).toLocaleString('en-IN')}</span>
                                                                            </div>
                                                                            <p className="font-black text-slate-900 text-xl tracking-tight leading-none mt-0.5">
                                                                                ₹{parseFloat(inv.amount).toLocaleString('en-IN')}
                                                                            </p>
                                                                            <p className="text-[9px] font-black text-red-600 uppercase tracking-widest mt-1 bg-red-50 border border-red-100 px-2 py-0.5 rounded text-right">
                                                                                {inv.concession_remarks}
                                                                            </p>
                                                                        </>
                                                                    ) : (
                                                                        <>
                                                                            <p className="text-[11px] font-bold text-slate-400 line-through">₹{parseFloat(inv.original_amount).toLocaleString('en-IN')}</p>
                                                                            <p className="font-black text-slate-900 text-xl tracking-tight leading-none mt-0.5">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</p>
                                                                            {inv.concession_remarks && <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mt-1 bg-amber-50 px-2 py-0.5 rounded text-right">{inv.concession_remarks}</p>}
                                                                        </>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <p className="font-black text-slate-900 text-xl tracking-tight">₹{parseFloat(inv.amount).toLocaleString('en-IN')}</p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {inv.status === 'Pending' && (
                                                        isCurrentSessionLocked ? (
                                                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                                                <span className="text-[11px] font-bold text-slate-400 italic">Unpaid Historical Invoice</span>
                                                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-500">Collection Disabled</span>
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-2 gap-2 pt-3.5 border-t border-slate-100/80">
                                                                <button onClick={() => markAsCashPaid(inv.id)} className="flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-500 text-emerald-700 hover:text-white font-bold py-2.5 px-2 rounded-xl transition-all duration-300 active:scale-95 text-xs shadow-sm border border-emerald-200/60">
                                                                    <FaCheck /> Collect Cash
                                                                </button>
                                                                <button onClick={() => setConcessionModal({ isOpen: true, invoice: inv, new_amount: inv.amount, remarks: '' })} className="flex items-center justify-center gap-1.5 bg-amber-50 hover:bg-amber-500 text-amber-700 hover:text-white font-bold py-2.5 px-2 rounded-xl transition-all duration-300 active:scale-95 text-xs shadow-sm border border-amber-200/60">
                                                                    <FaEdit /> Adjust / Fine
                                                                </button>
                                                            </div>
                                                        )
                                                    )}
                                                    {inv.status === 'Processing' && (
                                                        isCurrentSessionLocked ? (
                                                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                                                <span className="text-[11px] font-bold text-amber-600 italic">Under Verification</span>
                                                                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800">Verification Disabled</span>
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-2 gap-2 pt-3.5 border-t border-slate-100/80">
                                                                <button onClick={() => markAsCashPaid(inv.id)} className="flex items-center justify-center gap-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2.5 px-2 rounded-xl transition-all active:scale-95 text-xs shadow-md">
                                                                    <FaCheck /> Verify & Approve
                                                                </button>
                                                                <button onClick={() => handleManualReject(inv.id)} className="flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-500 text-red-600 hover:text-white font-bold py-2.5 px-2 rounded-xl transition-all active:scale-95 text-xs shadow-sm">
                                                                    <FaTimes /> Reject Fraud
                                                                </button>
                                                            </div>
                                                        )
                                                    )}
                                                    
                                                    {inv.status === 'Paid' && !isCurrentSessionLocked && (
                                                        <div className="flex justify-end pt-3.5 border-t border-slate-100/80 mt-3">
                                                            <button onClick={() => handleVoidPayment(inv.id)} className="w-full sm:w-auto justify-center bg-red-50 hover:bg-red-500 text-red-600 hover:text-white font-bold px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-lg transition-all active:scale-95 text-[11px] sm:text-[10px] uppercase tracking-widest shadow-sm flex items-center gap-2">
                                                                <FaExclamationTriangle /> Void Payment
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            , document.body)}

            {/* WALLET HISTORY MINI-MODAL */}
            {mounted && showHistoryModal && createPortal(
                <div className="fixed inset-0 z-[999999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
                        <div className="bg-indigo-600 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <div className="min-w-0">
                                <h3 className="font-black text-base sm:text-lg flex items-center gap-2"><FaHistory /> Wallet History</h3>
                                <p className="text-[10px] text-indigo-200 uppercase tracking-widest mt-0.5 truncate">{cashStudent?.name}</p>
                            </div>
                            <button onClick={() => setShowHistoryModal(false)} className="w-9 h-9 bg-white/15 hover:bg-white/25 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center shrink-0"><FaTimes /></button>
                        </div>
                        
                        <div className="p-0 overflow-y-auto custom-scrollbar bg-slate-50 flex-1">
                            {walletHistory.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 font-medium text-sm">
                                    No wallet transactions recorded yet.
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {walletHistory.map(log => (
                                        <div key={log.id} className="p-4 bg-white hover:bg-slate-50 transition-colors">
                                            <div className="flex justify-between items-start gap-2 mb-1">
                                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${log.type?.toLowerCase() === 'credit' ? 'bg-emerald-50 text-emerald-600 border-emerald-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                                    {log.type?.toLowerCase() === 'credit' ? 'Advance (+)' : 'Shortfall (-)'}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400">
                                                    {new Date(log.created_at).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}
                                                </span>
                                            </div>
                                            
                                            <div className="flex justify-between items-end mt-1">
                                                <p className={`font-black text-lg ${log.type?.toLowerCase() === 'credit' ? 'text-emerald-600' : 'text-red-600'}`}>
                                                    ₹{Math.abs(parseFloat(log.amount)).toLocaleString('en-IN')}
                                                </p>
                                                <div className="text-right">
                                                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">Balance Left</p>
                                                    <p className={`font-black text-xs ${log.runningBalance >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                                                        {log.runningBalance >= 0 ? '+' : '-'} ₹{Math.abs(log.runningBalance).toLocaleString('en-IN')}
                                                    </p>
                                                </div>
                                            </div>
                                            <p className="text-xs font-medium text-slate-600 mt-2 leading-relaxed">{log.remarks}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            , document.body)}

            {/* EDIT STUDENT MODAL */}
            {mounted && editStudent && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in flex flex-col max-h-[92vh] sm:max-h-[90vh]">
                        <div className="p-4 sm:p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                            <h3 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2"><FaUserEdit className="text-blue-600"/> Edit Student Profile</h3>
                            <button onClick={() => setEditStudent(null)} className="w-9 h-9 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full font-bold transition-all active:scale-95 flex items-center justify-center"><FaTimes /></button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-4 custom-scrollbar">
                            {editStudent.enrollment_status === 'Pending' && (
                                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-bold text-center mb-2 flex items-center justify-center gap-2">
                                    <FaHourglassHalf className="text-amber-600 shrink-0" /> Editing a Pending application. CFAC HQ will review these changes during verification.
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Student Name</label><input type="text" value={editStudent.name} onChange={e => setEditStudent({...editStudent, name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" required /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Phone Number</label><input type="text" value={editStudent.contact_phone || ''} onChange={e => setEditStudent({...editStudent, contact_phone: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Email Address</label><input type="email" value={editStudent.email || ''} onChange={e => setEditStudent({...editStudent, email: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" /></div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Portal Password</label>
                                    {editStudent.enrollment_status === 'Pending' ? (
                                        <div className="w-full p-3 bg-slate-100 border border-slate-200 rounded-xl mt-1 font-mono font-bold text-slate-400 cursor-not-allowed text-sm flex items-center justify-center gap-2"><FaLock /> Hidden until Verification</div>
                                    ) : (
                                        <input type="text" value={editStudent.password || ''} onChange={e => setEditStudent({...editStudent, password: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-mono font-bold text-sm text-blue-600 outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" required />
                                    )}
                                </div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Father's Name</label><input type="text" value={editStudent.father_name || ''} onChange={e => setEditStudent({...editStudent, father_name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Date of Birth</label><input type="date" value={editStudent.dob ? editStudent.dob.split('T')[0] : ''} onChange={e => setEditStudent({...editStudent, dob: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" /></div>
                                <div className="md:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Full Address</label><textarea value={editStudent.address || ''} onChange={e => setEditStudent({...editStudent, address: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white" rows="2"></textarea></div>
                            </div>
                            <div className="pt-4 border-t border-slate-100 flex justify-end">
                                <button 
                                    type="submit" 
                                    disabled={isCurrentSessionLocked}
                                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black px-8 py-3.5 sm:py-3 rounded-xl shadow-lg transition-all active:scale-95"
                                >
                                    <FaSave /> {isCurrentSessionLocked ? 'Locked (Read-Only)' : 'Save Profile'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            , document.body)}

            {/* SPECIFIC INVOICE ADJUSTMENT MODAL */}
            {mounted && concessionModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[92vh] sm:max-h-[90vh]">
                        
                        <div className="bg-amber-500 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <h3 className="font-black text-base sm:text-lg flex items-center gap-2"><FaEdit /> Adjust Fee (Discount / Penalty)</h3>
                            <button onClick={() => setConcessionModal({isOpen: false, invoice: null, new_amount: '', remarks: ''})} className="w-9 h-9 bg-black/10 hover:bg-black/20 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center shrink-0"><FaTimes /></button>
                        </div>
                        
                        <form onSubmit={handleApplyConcession} className="p-5 sm:p-6 md:p-8 space-y-5 overflow-y-auto custom-scrollbar">
                            
                            <div className="bg-slate-50 border border-slate-200 p-4 sm:p-5 rounded-xl">
                                <p className="text-xs font-black text-slate-500 uppercase tracking-widest text-center mb-3 sm:mb-4">{concessionModal.invoice?.fee_category}</p>
                                
                                {(() => {
                                    const inv = concessionModal.invoice || {};
                                    const baseFee = parseFloat(inv.original_amount || inv.amount);
                                    const currentTotal = parseFloat(inv.amount);
                                    const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
                                    const penaltyUnit = parseFloat(inv.late_fee_amount) || 0;
                                    const penaltyCycles = parseInt(inv.penalty_count) || 1;
                                    const totalPenalty = isLateFeeApplied ? (penaltyUnit * penaltyCycles) : 0;
                                    const baseAfterConcession = currentTotal - totalPenalty;
                                    const discountAmount = baseFee - baseAfterConcession;

                                    return (
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center text-xs sm:text-sm font-bold text-slate-600">
                                                <span>Base Fee:</span>
                                                <span>₹{baseFee.toLocaleString('en-IN')}</span>
                                            </div>

                                            {discountAmount > 0 && (
                                                <div className="flex justify-between items-center text-xs sm:text-sm font-bold text-emerald-600">
                                                    <span>Concession / Discount:</span>
                                                    <span>- ₹{discountAmount.toLocaleString('en-IN')}</span>
                                                </div>
                                            )}
                                            
                                            {isLateFeeApplied && (
                                                <div className="flex justify-between items-center text-xs sm:text-sm font-bold text-red-500">
                                                    <span>Late Fine ({inv.late_fee_type || 'Flat'} - {penaltyCycles}x):</span>
                                                    <span>+ ₹{totalPenalty.toLocaleString('en-IN')}</span>
                                                </div>
                                            )}

                                            <div className="flex justify-between items-center text-base sm:text-lg font-black text-slate-900 mt-3 pt-3 border-t border-slate-200">
                                                <span>Total Current:</span>
                                                <span>₹{currentTotal.toLocaleString('en-IN')}</span>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            {(() => {
                                const inv = concessionModal.invoice || {};
                                const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
                                
                                if (!isLateFeeApplied) return null;

                                const penaltyUnit = parseFloat(inv.late_fee_amount) || 0;
                                const penaltyCycles = parseInt(inv.penalty_count) || 1;
                                const totalPenalty = penaltyUnit * penaltyCycles;
                                const currentTotal = parseFloat(inv.amount);
                                const baseAfterConcession = currentTotal - totalPenalty; 

                                return (
                                    <div className="grid grid-cols-2 gap-2">
                                        {penaltyUnit > 0 && (
                                            <button 
                                                type="button" 
                                                onClick={() => {
                                                    const currentInput = parseFloat(concessionModal.new_amount) || currentTotal;
                                                    if (currentInput - penaltyUnit >= baseAfterConcession) {
                                                        setConcessionModal({
                                                            ...concessionModal, 
                                                            new_amount: (currentInput - penaltyUnit).toFixed(2),
                                                            remarks: "Partial Late Fee Waived"
                                                        });
                                                    } else {
                                                        setConcessionModal({
                                                            ...concessionModal, 
                                                            new_amount: baseAfterConcession.toFixed(2),
                                                            remarks: "Late Fee Waived completely"
                                                        });
                                                    }
                                                }}
                                                className="flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-[10px] uppercase tracking-wider py-2.5 px-2 rounded-xl transition-all shadow-sm active:scale-95"
                                                title="Subtract 1 cycle of penalty"
                                            >
                                                -1 Cycle (₹{penaltyUnit.toLocaleString('en-IN')})
                                            </button>
                                        )}
                                        <button 
                                            type="button" 
                                            onClick={() => setConcessionModal({
                                                ...concessionModal, 
                                                new_amount: baseAfterConcession.toFixed(2),
                                                remarks: "Late Fee Waived by Administration"
                                            })}
                                            className="flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[10px] uppercase tracking-wider py-2.5 px-2 rounded-xl transition-all shadow-sm active:scale-95"
                                        >
                                            ✨ Waive All Fines
                                        </button>
                                    </div>
                                );
                            })()}
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">New Adjusted Amount (₹)</label>
                                <input required type="number" step="0.01" value={concessionModal.new_amount} onChange={e => setConcessionModal({...concessionModal, new_amount: e.target.value})} className="w-full p-3.5 sm:p-4 bg-white border-2 border-amber-200 rounded-xl font-black text-amber-900 text-xl focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 outline-none transition-all" placeholder="Enter new amount" />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Official Remarks / Reason</label>
                                <input required type="text" value={concessionModal.remarks} onChange={e => setConcessionModal({...concessionModal, remarks: e.target.value})} className="w-full p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all focus:bg-white" placeholder="e.g. Late Fine applied OR Scholarship applied" />
                                <p className="text-[10px] text-slate-400 font-bold mt-2">These remarks will be visible to the student on their final receipt.</p>
                            </div>

                            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-black text-white font-black py-3.5 sm:py-4 rounded-xl shadow-lg transition-all active:scale-95 shrink-0">
                                <FaSave /> Save Official Adjustment
                            </button>
                        </form>
                    </div>
                </div>
            , document.body)}

            {/* LIFETIME SCHOLARSHIP SETUP MODAL */}
            {mounted && lifetimeModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
                        <div className="bg-slate-900 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <div className="min-w-0">
                                <h3 className="font-black text-base sm:text-lg flex items-center gap-2"><FaGraduationCap /> Lifetime Scholarship Setup</h3>
                                <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5 truncate">{viewStudent?.name}</p>
                            </div>
                            <button onClick={() => setLifetimeModal({isOpen: false, percent: '', reason: ''})} className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center shrink-0"><FaTimes /></button>
                        </div>
                        <form onSubmit={handleApplyLifetime} className="p-5 sm:p-6 md:p-8 space-y-5 overflow-y-auto custom-scrollbar">
                            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl">
                                <p className="text-xs font-bold text-amber-800 leading-relaxed">
                                    Setting a lifetime scholarship automatically reduces the cost of <b>ALL FUTURE FEES</b> generated for this student. It does not affect already generated invoices.
                                </p>
                            </div>
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Scholarship / Concession Percentage (%)</label>
                                <select required value={lifetimeModal.percent} onChange={e => setLifetimeModal({...lifetimeModal, percent: e.target.value})} className="w-full p-3.5 sm:p-4 bg-white border-2 border-slate-200 rounded-xl font-black text-slate-800 text-base sm:text-lg focus:border-blue-500 outline-none cursor-pointer">
                                    <option value="0">0% - No Concession (Standard Fee)</option>
                                    <option value="10">10% Scholarship</option>
                                    <option value="15">15% Scholarship</option>
                                    <option value="20">20% Scholarship</option>
                                    <option value="25">25% Scholarship</option>
                                    <option value="30">30% Scholarship</option>
                                    <option value="50">50% Scholarship (Half Free)</option>
                                    <option value="75">75% Scholarship</option>
                                    <option value="100">100% Scholarship (Fully Free)</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Authorization Reason</label>
                                <input required type="text" value={lifetimeModal.reason} onChange={e => setLifetimeModal({...lifetimeModal, reason: e.target.value})} className="w-full p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:border-blue-500 outline-none focus:bg-white" placeholder="e.g. Economically Weaker Section (EWS)" />
                            </div>

                            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-black py-3.5 sm:py-4 rounded-xl shadow-lg transition-all active:scale-95">
                                <FaSave /> Update Lifetime Profile
                            </button>
                        </form>
                    </div>
                </div>
            , document.body)}
            
            {/* MANUAL FEE ASSIGNMENT MODAL (OVERRIDES CUTOFF) */}
            {mounted && manualFeeModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[150] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
                        <div className="bg-purple-600 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <div className="min-w-0">
                                <h3 className="font-black text-base sm:text-lg flex items-center gap-2"><FaFileInvoiceDollar /> Assign Manual Fee</h3>
                                <p className="text-[10px] text-purple-200 uppercase tracking-widest mt-0.5 truncate">{manualFeeModal.student?.name}</p>
                            </div>
                            <button onClick={() => setManualFeeModal({isOpen: false, student: null, availableFees: [], selectedFeeId: '', loading: false})} className="w-9 h-9 bg-white/15 hover:bg-white/25 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center shrink-0"><FaTimes /></button>
                        </div>
                        <form onSubmit={handleAssignManualFee} className="p-5 sm:p-6 md:p-8 space-y-5 overflow-y-auto custom-scrollbar">
                            <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl">
                                <p className="text-xs font-bold text-purple-800 leading-relaxed">
                                    Assigning a fee manually <b>bypasses the 15th-of-the-month cutoff rule</b>. Use this to bill late-joining students for previous months.
                                </p>
                            </div>
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Select Fee from Master</label>
                                {manualFeeModal.loading ? (
                                    <div className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl text-center text-slate-400 font-bold animate-pulse text-sm">Loading Master Fees...</div>
                                ) : manualFeeModal.availableFees.length === 0 ? (
                                    <div className="w-full p-4 bg-red-50 border border-red-200 rounded-xl text-center text-red-600 font-bold text-sm">No fees found for this course. Please create them in the Fee Master first.</div>
                                ) : (
                                    <select required value={manualFeeModal.selectedFeeId} onChange={e => setManualFeeModal({...manualFeeModal, selectedFeeId: e.target.value})} className="w-full p-3.5 sm:p-4 bg-white border-2 border-slate-200 rounded-xl font-black text-slate-800 text-sm focus:border-purple-500 outline-none cursor-pointer">
                                        <option value="" disabled>-- Select a Fee to Assign --</option>
                                        {manualFeeModal.availableFees.map(fee => (
                                            <option key={fee.id} value={fee.id}>{fee.fee_category} (₹{fee.amount})</option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <button type="submit" disabled={isAssigningFee || !manualFeeModal.selectedFeeId} className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black py-3.5 sm:py-4 rounded-xl shadow-lg transition-all active:scale-95">
                                <FaSave /> {isAssigningFee ? 'Assigning...' : 'Assign Fee to Student'}
                            </button>
                        </form>
                    </div>
                </div>
            , document.body)}
            
            {/* ======================================================================================= */}
            {/* ASSIGN FEE MASTER MODAL (MOBILE OPTIMIZED)                                              */}
            {/* ======================================================================================= */}
            {mounted && masterAssignModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[200] flex items-end md:items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300 p-0 md:p-4">
                    <div className="bg-white rounded-t-3xl md:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform transition-transform duration-300 ease-out border border-slate-200 flex flex-col max-h-[90vh]">
                        
                        <div className="bg-indigo-600 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <div className="min-w-0">
                                <h3 className="font-black text-base sm:text-lg flex items-center gap-2"><FaLayerGroup /> Assign Fee Master</h3>
                                <p className="text-[10px] text-indigo-200 uppercase tracking-widest mt-0.5 truncate">{masterAssignModal.student?.name} • {masterAssignModal.student?.class_grade}</p>
                            </div>
                            <button onClick={() => setMasterAssignModal({isOpen: false, student: null, availableMasters: [], selectedBatch: '', loading: false})} className="w-9 h-9 bg-white/15 hover:bg-white/25 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center shrink-0"><FaTimes /></button>
                        </div>

                        <form onSubmit={handleAssignMasterSubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-slate-50 custom-scrollbar">
                            
                            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl shadow-sm flex items-start gap-3">
                                <FaExclamationTriangle className="text-amber-500 text-lg shrink-0 mt-0.5" />
                                <p className="text-[11px] font-bold text-amber-800 leading-relaxed">
                                   Assigning a new Master will instantly <b>wipe all current unpaid academic fees</b> and generate a fresh billing cycle for this student based on the new rates. Custom fines, manual charges, and paid fees are permanently protected.
                                </p>
                            </div>
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3">Available Fee Masters for {masterAssignModal.student?.class_grade}</label>
                                
                                {masterAssignModal.loading ? (
                                    <div className="w-full p-6 bg-white border border-slate-200 rounded-xl text-center text-slate-400 font-bold animate-pulse text-sm">Scanning Master Configurations...</div>
                                ) : masterAssignModal.availableMasters.length === 0 ? (
                                    <div className="w-full p-6 bg-red-50 border border-red-200 rounded-xl text-center text-red-600 font-bold text-sm shadow-inner">
                                        No fee structures have been built for this course yet.<br/>
                                        <span className="text-[10px] text-red-400 font-medium block mt-2">Go to "Fee Master Builder" to create one.</span>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {masterAssignModal.availableMasters.map((masterTag, idx) => {
                                            const isSelected = masterAssignModal.selectedBatch === masterTag;
                                            const isGlobal = masterTag === 'GLOBAL';
                                            
                                            return (
                                                <label key={idx} className={`flex items-center gap-3 p-4 rounded-xl border cursor-pointer transition-all duration-300 shadow-sm ${isSelected ? 'bg-indigo-50 border-indigo-500 ring-1 ring-indigo-500/50' : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50'}`}>
                                                    <div className="shrink-0">
                                                        <input 
                                                            type="radio" 
                                                            name="fee_master_selection"
                                                            checked={isSelected}
                                                            onChange={() => setMasterAssignModal(prev => ({...prev, selectedBatch: masterTag}))}
                                                            className="w-5 h-5 accent-indigo-600 cursor-pointer" 
                                                        />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className={`font-black text-sm truncate ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                                                            {isGlobal ? '🌐 Global Course Fee' : `🏷️ Batch: ${masterTag}`}
                                                        </p>
                                                        <p className="text-[10px] font-bold text-slate-400 mt-0.5 uppercase tracking-widest">
                                                            {isGlobal ? 'Standard Rates' : 'Custom Cohort Rates'}
                                                        </p>
                                                    </div>
                                                    {masterAssignModal.student?.batch_name === (isGlobal ? null : masterTag) && (
                                                        <span className="shrink-0 bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded">Current</span>
                                                    )}
                                                </label>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </form>

                        <div className="p-4 bg-white border-t border-slate-200 shrink-0 pb-safe">
                            <button 
                                type="button"
                                onClick={handleAssignMasterSubmit}
                                disabled={isAssigningMaster || masterAssignModal.availableMasters.length === 0} 
                                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black py-3.5 sm:py-4 rounded-xl shadow-lg transition-all active:scale-95"
                            >
                                {isAssigningMaster ? (
                                    <><span className="animate-spin text-lg">⏳</span> Processing Restructure...</>
                                ) : (
                                    <><FaSave className="text-lg" /> Apply New Fee Master</>
                                )}
                            </button>
                        </div>

                    </div>
                </div>
            , document.body)}
            
            {/* COLLECT / MARK ARREARS PAID MODAL */}
            {mounted && showArrearsPayModal && cashStudent && studentArrears && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[999999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
                        <div className="bg-gradient-to-r from-orange-600 to-amber-600 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <div>
                                <h3 className="font-black text-base sm:text-lg leading-tight">Collect Arrears Payment</h3>
                                <p className="text-xs text-orange-100 mt-0.5">{cashStudent.name} • {cashStudent.registration_no}</p>
                            </div>
                            <button onClick={() => setShowArrearsPayModal(false)} className="w-8 h-8 bg-black/15 hover:bg-black/25 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center text-white shrink-0">
                                <FaTimes />
                            </button>
                        </div>

                        <form onSubmit={handleArrearsPaySubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto custom-scrollbar">
                            <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-900 text-xs leading-relaxed">
                                ℹ️ <b>Accounting Rule:</b> Because Session 2026 is locked, this collection entry will be officially booked under <b>Session {selectedSession || '2027'}</b> fee revenue, and the student&apos;s past 2026 balance will be settled.
                            </div>

                            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 text-xs tabular-nums">
                                <div className="flex justify-between">
                                    <span className="text-slate-500">Total Arrears Balance:</span>
                                    <strong className="font-black text-slate-800">₹{Number(studentArrears.past_arrears.total_arrears).toLocaleString('en-IN')}</strong>
                                </div>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                                    Amount Paying Now (₹) — Full or Partial
                                </label>
                                <input
                                    required
                                    type="number"
                                    step="0.01"
                                    min="1"
                                    max={studentArrears.past_arrears.total_arrears}
                                    value={arrearsPayForm.amount}
                                    onChange={(e) => setArrearsPayForm({ ...arrearsPayForm, amount: e.target.value })}
                                    className="w-full p-3 bg-white border-2 border-orange-200 rounded-xl font-black text-orange-950 text-xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/20 outline-none"
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                                    Payment Method
                                </label>
                                <select
                                    value={arrearsPayForm.payment_method}
                                    onChange={(e) => setArrearsPayForm({ ...arrearsPayForm, payment_method: e.target.value })}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xs text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                                >
                                    <option value="Cash">Cash (Counter Collection)</option>
                                    <option value="UPI">UPI / Digital QR</option>
                                    <option value="Bank Transfer">Bank Transfer / NEFT / IMPS</option>
                                    <option value="Cheque">Cheque</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                                    Reference / Txn No
                                </label>
                                <input
                                    type="text"
                                    value={arrearsPayForm.transaction_ref}
                                    onChange={(e) => setArrearsPayForm({ ...arrearsPayForm, transaction_ref: e.target.value })}
                                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                                    placeholder="e.g. CASH-ARR-101 / UPI-REF-998"
                                />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block mb-1">
                                    Remarks / Notes
                                </label>
                                <input
                                    type="text"
                                    value={arrearsPayForm.notes}
                                    onChange={(e) => setArrearsPayForm({ ...arrearsPayForm, notes: e.target.value })}
                                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-orange-500 outline-none"
                                    placeholder="Optional cashier notes"
                                />
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={isPayingArrears}
                                    className="w-full py-3.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg transition-transform active:scale-95 disabled:opacity-50"
                                >
                                    {isPayingArrears ? "Processing Payment..." : `Record Payment of ₹${arrearsPayForm.amount || 0} in Session ${selectedSession || '2027'}`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            , document.body)}

            {/* BULK FEE ADJUSTMENT MODAL */}
            {mounted && bulkConcessionModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[999999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
                        
                        <div className="bg-amber-500 p-4 sm:p-5 flex justify-between items-center text-white shrink-0">
                            <h3 className="font-black text-base sm:text-lg flex items-center gap-2"><FaEdit /> Bulk Adjust Fees</h3>
                            <button onClick={() => setBulkConcessionModal({isOpen: false, new_amount: '', remarks: ''})} className="w-9 h-9 bg-black/10 hover:bg-black/20 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center shrink-0"><FaTimes /></button>
                        </div>
                        
                        <form onSubmit={handleApplyBulkConcession} className="p-5 sm:p-6 md:p-8 space-y-5 overflow-y-auto custom-scrollbar">
                            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl shadow-sm">
                                <p className="text-xs font-bold text-amber-800 leading-relaxed text-center">
                                    This will apply the new flat amount to <b>ALL</b> currently pending academic fees for {cashStudent?.name}.
                                </p>
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">New Flat Amount (₹) Per Month</label>
                                <input required type="number" step="0.01" value={bulkConcessionModal.new_amount} onChange={e => setBulkConcessionModal({...bulkConcessionModal, new_amount: e.target.value})} className="w-full p-3.5 sm:p-4 bg-white border-2 border-amber-200 rounded-xl font-black text-amber-900 text-xl focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 outline-none" placeholder="e.g. 310" />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Official Remarks / Reason</label>
                                <input required type="text" value={bulkConcessionModal.remarks} onChange={e => setBulkConcessionModal({...bulkConcessionModal, remarks: e.target.value})} className="w-full p-3.5 sm:p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none focus:bg-white" placeholder="e.g. Special Flat Discount" />
                                <p className="text-[10px] text-slate-400 font-bold mt-2">These remarks will be visible to the student on their final receipts.</p>
                            </div>

                            <button type="submit" disabled={isBulkAdjusting} className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-black disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-black py-3.5 sm:py-4 rounded-xl shadow-lg transition-all active:scale-95">
                                <FaSave /> {isBulkAdjusting ? 'Processing...' : 'Save Bulk Adjustment'}
                            </button>
                        </form>

                    </div>
                </div>
            , document.body)}

            {/* ========================================================================= */}
            {/* WHATSAPP REMINDER & NOTICE MODAL (BOTTOM SHEET ON MOBILE)                 */}
            {/* ========================================================================= */}
            {mounted && whatsappModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[999999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300 font-sans">
                    <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
                        
                        {/* Header */}
                        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 sm:p-5 flex justify-between items-center text-white shrink-0 shadow-sm">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl sm:text-2xl shadow-inner shrink-0">
                                    <FaWhatsapp className="text-white" />
                                </div>
                                <div className="min-w-0">
                                    <h3 className="font-black text-base sm:text-lg leading-tight truncate">Send WhatsApp Message</h3>
                                    <p className="text-[11px] text-emerald-100 font-medium mt-0.5 truncate">Instant Notice & Fee Reminder Delivery</p>
                                </div>
                            </div>
                            <button 
                                onClick={() => setWhatsappModal(prev => ({ ...prev, isOpen: false }))} 
                                className="w-9 h-9 bg-black/15 hover:bg-black/25 rounded-full font-bold transition-all active:scale-95 flex items-center justify-center text-white shrink-0"
                            >
                                <FaTimes />
                            </button>
                        </div>

                        <div className="p-4 sm:p-6 overflow-y-auto custom-scrollbar space-y-4">
                            
                            {/* Student Info Card */}
                            {whatsappModal.student && (
                                <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                    <div className="min-w-0">
                                        <h4 className="font-extrabold text-slate-900 text-sm truncate">{whatsappModal.student.name}</h4>
                                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                            <span className="bg-white border border-slate-200 text-slate-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                                                {whatsappModal.student.registration_no || whatsappModal.student.reg_no || 'N/A'}
                                            </span>
                                            <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded uppercase">
                                                {whatsappModal.student.class_grade || whatsappModal.student.course || whatsappModal.student.stream || 'General'}
                                            </span>
                                        </div>
                                    </div>
                                    {whatsappModal.phone && (
                                        <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start border-t sm:border-t-0 border-slate-200/70 pt-2 sm:pt-0 shrink-0">
                                            <span className="text-[10px] font-bold text-slate-400 uppercase">Phone</span>
                                            <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                                                +91 {whatsappModal.phone}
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
                                        onClick={() => handleWhatsAppTypeChange('fee')}
                                        className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all border text-center active:scale-95 ${
                                            whatsappModal.messageType === 'fee'
                                                ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        💰 Fee Due
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleWhatsAppTypeChange('notice')}
                                        className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all border text-center active:scale-95 ${
                                            whatsappModal.messageType === 'notice'
                                                ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        📢 Notice
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleWhatsAppTypeChange('schedule')}
                                        className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-all border text-center active:scale-95 ${
                                            whatsappModal.messageType === 'schedule'
                                                ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-xs'
                                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                        }`}
                                    >
                                        📅 Exam / Class
                                    </button>
                                </div>
                            </div>

                            {/* Dynamic Fee & Late Fine Breakdown Card */}
                            {whatsappModal.messageType === 'fee' && (
                                whatsappModal.loadingInvoices ? (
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
                                    <div className="bg-gradient-to-br from-slate-50 to-slate-100/70 border border-slate-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-slate-500">Live Fee & Fine Calculation</span>
                                            {whatsappModal.feeBreakdown?.pendingCount > 0 ? (
                                                <span className="bg-red-50 text-red-600 border border-red-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                    {whatsappModal.feeBreakdown.pendingCount} Month(s) Pending
                                                </span>
                                            ) : (
                                                <span className="bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                                                    All Dues Cleared
                                                </span>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Total Payable</p>
                                                <p className="text-base sm:text-lg font-black text-slate-900">₹{(whatsappModal.feeBreakdown?.totalAmount || 0).toLocaleString('en-IN')}</p>
                                            </div>
                                            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Base Tuition</p>
                                                <p className="text-base sm:text-lg font-black text-slate-700">₹{(whatsappModal.feeBreakdown?.baseAmount || 0).toLocaleString('en-IN')}</p>
                                            </div>
                                            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
                                                <p className="text-[10px] font-bold text-slate-400 uppercase">Late Fine</p>
                                                <p className={`text-base sm:text-lg font-black ${(whatsappModal.feeBreakdown?.accruedLateFine || 0) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                                    {(whatsappModal.feeBreakdown?.accruedLateFine || 0) > 0 ? `+ ₹${whatsappModal.feeBreakdown.accruedLateFine.toLocaleString('en-IN')}` : '₹0.00'}
                                                </p>
                                            </div>
                                        </div>

                                        {(whatsappModal.feeBreakdown?.accruedLateFine || 0) > 0 && (
                                            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
                                                <FaExclamationTriangle className="text-red-500 shrink-0 mt-0.5" />
                                                <span>Late fine of ₹{whatsappModal.feeBreakdown.accruedLateFine.toLocaleString('en-IN')} has already been applied and is included in the total payable amount.</span>
                                            </div>
                                        )}
                                        {!(whatsappModal.feeBreakdown?.accruedLateFine > 0) && whatsappModal.feeBreakdown?.hasOverdue && (whatsappModal.feeBreakdown?.potentialLateFine || 0) > 0 && (
                                            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-start gap-2">
                                                <FaExclamationCircle className="text-amber-600 shrink-0 mt-0.5" />
                                                <span>Overdue Notice: Payment is past due. A late fine of ₹{whatsappModal.feeBreakdown.potentialLateFine.toLocaleString('en-IN')} will apply if not cleared immediately.</span>
                                            </div>
                                        )}
                                        {!(whatsappModal.feeBreakdown?.accruedLateFine > 0) && !whatsappModal.feeBreakdown?.hasOverdue && whatsappModal.feeBreakdown?.nearestDueDate && (
                                            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold flex items-start gap-2">
                                                <FaInfoCircle className="text-blue-500 shrink-0 mt-0.5" />
                                                <span>Due Date: Clear on or before <strong>{new Date(whatsappModal.feeBreakdown.nearestDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong> to avoid late fine charges.</span>
                                            </div>
                                        )}

                                        {whatsappModal.feeBreakdown?.pendingInvoices && whatsappModal.feeBreakdown.pendingInvoices.length > 0 && (
                                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase mr-1">Pending:</span>
                                                {whatsappModal.feeBreakdown.pendingInvoices.map((inv, i) => (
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
                                    <span className={`w-2.5 h-2.5 rounded-full ${whatsappModal.gatewayStatus?.isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`}></span>
                                    <span className="font-bold text-slate-700">Official Sender:</span>
                                    <span className="font-mono text-emerald-700 font-bold">
                                        {whatsappModal.gatewayStatus?.phone ? `+${whatsappModal.gatewayStatus.phone}` : (whatsappModal.gatewayStatus?.loaded ? 'Not Connected' : 'Checking line...')}
                                    </span>
                                </div>
                                <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-black text-slate-700 shadow-2xs">
                                    <span className="text-slate-400">Wallet:</span>
                                    <span className="text-emerald-600">₹{whatsappModal.gatewayStatus?.balance !== undefined ? Number(whatsappModal.gatewayStatus.balance).toFixed(2) : '0.00'}</span>
                                </div>
                            </div>

                            {/* Success / Delivery Confirmation Card */}
                            {whatsappModal.sendSuccess && (
                                <div className="p-3.5 bg-emerald-50 border-2 border-emerald-400 rounded-2xl text-emerald-900 text-xs font-bold space-y-1 animate-fade-in shadow-xs">
                                    <div className="flex items-center gap-2 text-sm text-emerald-700 font-black">
                                        <FaCheckCircle className="text-emerald-600 text-base shrink-0" />
                                        <span>WhatsApp Notice Delivered Successfully!</span>
                                    </div>
                                    <p className="text-[11px] text-emerald-800 font-medium pl-6">
                                        {whatsappModal.sendSuccess}
                                    </p>
                                    <div className="flex items-center justify-between pl-6 pt-1 text-[10px] text-emerald-700 font-mono">
                                        <span>Cost: ₹0.40 deducted</span>
                                        <span>Current Balance: ₹{whatsappModal.gatewayStatus?.balance !== undefined ? Number(whatsappModal.gatewayStatus.balance).toFixed(2) : '0.00'}</span>
                                    </div>
                                </div>
                            )}
                            {whatsappModal.sendError && (
                                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center gap-2 animate-fade-in">
                                    <FaExclamationCircle className="text-red-600 shrink-0 text-sm" />
                                    <span>{whatsappModal.sendError}</span>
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
                                            Dear Parent <span className="text-slate-900 font-black">{whatsappModal.student?.father || whatsappModal.student?.guardian_name || 'Parent'}</span>,
                                        </p>
                                        <p className="text-slate-600 text-[11px] leading-relaxed">
                                            This is an official communication regarding the pending tuition fee for student:
                                        </p>
                                        <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1 text-[11px]">
                                            <div className="flex justify-between">
                                                <span className="text-slate-500">Student:</span>
                                                <span className="font-bold text-slate-800">{whatsappModal.student?.name || whatsappModal.student?.student_name || 'Student'}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-500">Pending Amount:</span>
                                                <span className="font-black text-red-600">₹{(whatsappModal.feeBreakdown?.totalAmount || 0).toLocaleString('en-IN')}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-500">Due Date:</span>
                                                <span className="font-bold text-slate-700">
                                                    {whatsappModal.feeBreakdown?.nearestDueDate 
                                                        ? new Date(whatsappModal.feeBreakdown.nearestDueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) 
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
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Guardian / Student WhatsApp Number</label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">+91</span>
                                    <input 
                                        type="text"
                                        value={whatsappModal.phone}
                                        onChange={(e) => setWhatsappModal(prev => ({ ...prev, phone: e.target.value.replace(/\D/g, '') }))}
                                        placeholder="10-digit mobile number"
                                        className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                                    />
                                </div>
                            </div>

                            {/* Message Body */}
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Message Preview (Editable for Web Fallback)</label>
                                <textarea
                                    rows={4}
                                    value={whatsappModal.customMessage}
                                    onChange={(e) => setWhatsappModal(prev => ({ ...prev, customMessage: e.target.value }))}
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white leading-relaxed resize-none custom-scrollbar"
                                />
                            </div>

                        </div>

                        {/* Footer Actions */}
                        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center gap-2 shrink-0 pb-safe">
                            {whatsappModal.sendSuccess ? (
                                <button
                                    type="button"
                                    onClick={() => setWhatsappModal(prev => ({ ...prev, isOpen: false, sendSuccess: null }))}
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
                                            onClick={handleCopyWhatsAppText}
                                            className="flex-1 sm:flex-initial py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 active:scale-95"
                                        >
                                            {whatsappModal.copied ? "✅ Copied" : "📋 Copy"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSendDirectWhatsApp}
                                            title="Open directly in personal WhatsApp Web"
                                            className="flex-1 sm:flex-initial py-2.5 px-3 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                                        >
                                            <FaWhatsapp className="text-sm" />
                                            <span>Web Fallback</span>
                                        </button>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={whatsappModal.isSending || !whatsappModal.phone}
                                        onClick={handleSendOfficialWhatsApp}
                                        className={`flex-1 w-full py-3 px-4 rounded-xl text-white text-xs font-black shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                                            whatsappModal.isSending || !whatsappModal.phone
                                                ? 'bg-slate-400 cursor-not-allowed shadow-none'
                                                : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-800 shadow-emerald-600/25'
                                        }`}
                                    >
                                        {whatsappModal.isSending ? (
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

        </div>
    );
}