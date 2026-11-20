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
        copied: false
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

        fetch(`http://localhost:5000/api/schools/code/${parsedSchool.code}`)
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
                const sRes = await fetch(`http://localhost:5000/api/school-sessions/${parsedSchool.code}`);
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
            const res = await fetch(`http://localhost:5000/api/students?school_code=${encodeURIComponent(code)}&session=${encodeURIComponent(sessionToFetch)}&t=${Date.now()}`);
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
	// 1. ADD THIS LINE to filter out examees
    const exameeStudents = filteredStudents.filter(s => s.is_examee === 1 || s.is_examee === true);
    const graduatedStudents = filteredStudents.filter(s => s.enrollment_status === 'Graduated' || s.promotion_status === 'Graduated' || s.class_grade === 'Graduated');

    let displayStudents = activeStudents;
    if (activeTab === 'Disabled') displayStudents = disabledStudents;
	// 2. ADD THIS LINE to update the display list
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
        const ids = Array.from(selectedStudents);
        if (ids.length === 0) return;

        setIsBulkUpdating(true);
        try {
            const res = await fetch(`http://localhost:5000/api/students/bulk-examee`, {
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
        const newStatus = !student.is_examee;
        try {
            const res = await fetch(`http://localhost:5000/api/students/${student.id}/examee`, {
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
        if(window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
            try {
                const res = await fetch(`http://localhost:5000/api/students/${id}/disable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Suspended Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to suspend student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    const handleEnable = async (id) => {
        if(window.confirm("Reactivate this student account and restore portal access?")) {
            try {
                const res = await fetch(`http://localhost:5000/api/students/${id}/enable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Reactivated Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to reactivate student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    const fetchTimeline = async (registration_no) => {
        setTimelineLoading(true);
        try {
            const res = await fetch(`http://localhost:5000/api/timeline/${registration_no}`);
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
        
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            return;
        }

        setIsUploadingPhoto(true);
        try {
            const compressedFile = await compressImage(file);
            const formData = new FormData();
            formData.append('photo', compressedFile);

            const response = await fetch(`http://localhost:5000/api/students/${viewStudent.id}/photo`, {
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
            const url = editTimelineId ? `http://localhost:5000/api/timeline/${editTimelineId}` : 'http://localhost:5000/api/timeline';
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
        if (student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled') {
            alert(`Cannot assign fees to a ${student.enrollment_status} student.`);
            return;
        }
        setManualFeeModal({ isOpen: true, student, availableFees: [], selectedFeeId: '', loading: true });
        try {
            const res = await fetch(`http://localhost:5000/api/fee-structures?session=${encodeURIComponent(selectedSession)}`);
            const allFees = await res.json();

            const invRes = await fetch(`http://localhost:5000/api/invoices/${student.registration_no}?session=${encodeURIComponent(selectedSession)}`);
            const existingInvoices = await invRes.json();
            const existingCategories = existingInvoices.map(inv => inv.fee_category);

            // --- THE FIX: STRICT BATCH MATCHING ---
            const studentBatch = student.batch_name || null;

            const studentFees = allFees.filter(f => {
                const feeBatch = f.batch_name || null;
                return (
                    f.school_code === student.school_code && 
                    f.stream_name === student.stream && 
                    f.course_name === student.class_grade &&
                    feeBatch === studentBatch && // ONLY show fees meant for their specific batch (or global if null)
                    !existingCategories.includes(f.fee_category) 
                );
            });
            
            // Remove any accidental duplicates sent by the database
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
            const res = await fetch('http://localhost:5000/api/invoices/manual-assign', {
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
        if (student.enrollment_status === 'Pending' || student.enrollment_status === 'Disabled') {
            alert(`Cannot assign Fee Master to a ${student.enrollment_status} student.`);
            return;
        }
        setMasterAssignModal({ isOpen: true, student, availableMasters: [], selectedBatch: student.batch_name || 'GLOBAL', loading: true });
        
        try {
            const res = await fetch(`http://localhost:5000/api/fee-structures?session=${encodeURIComponent(selectedSession)}&t=${Date.now()}`);
            if (res.ok) {
                const allFees = await res.json();
                
                // Filter fees meant ONLY for this student's specific course
                const studentFees = allFees.filter(f => f.school_code === student.school_code && f.course_name === student.class_grade);
                
                // Extract unique Master names (Global vs specific Batches)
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
            openCashModal(cashStudent); // Refresh ledger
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
        setIsAssigningMaster(true);
        
        // If 'GLOBAL' is selected, send a blank batch name to the backend
        const finalBatch = masterAssignModal.selectedBatch === 'GLOBAL' ? '' : masterAssignModal.selectedBatch;

        try {
            const res = await fetch(`http://localhost:5000/api/students/${masterAssignModal.student.id}/assign-batch`, {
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
                fetchMyStudents(school.code); // Silently refresh registry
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
            const res = await fetch(`http://localhost:5000/api/timeline/${id}/visibility`, { 
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_visible_to_student: !currentStatus })
            });
            if (res.ok) fetchTimeline(viewStudent.registration_no);
        } catch (e) { alert("Failed to update visibility"); }
    };

    const deleteTimelineEntry = async (id) => {
        if (!window.confirm("Delete this timeline entry completely?")) return;
        try {
            const res = await fetch(`http://localhost:5000/api/timeline/${id}`, { method: 'DELETE' });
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
            case 'Warning': return <div className="text-red-500 bg-red-100 p-2 rounded-full"><FaExclamationCircle className="text-lg" /></div>;
            case 'Appreciation': return <div className="text-emerald-500 bg-emerald-100 p-2 rounded-full"><FaStar className="text-lg" /></div>;
            case 'Fee Reminder': return <div className="text-orange-500 bg-orange-100 p-2 rounded-full"><FaMoneyBillWave className="text-lg" /></div>;
            default: return <div className="text-blue-500 bg-blue-100 p-2 rounded-full"><FaInfoCircle className="text-lg" /></div>;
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
            const res = await fetch(`http://localhost:5000/api/invoices/${student.registration_no}?session=${encodeURIComponent(selectedSession)}`);
            if (res.ok) setStudentInvoices(await res.json());

            const histRes = await fetch(`http://localhost:5000/api/wallet-history/${student.id}`);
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

// --- LIVE OVERDUE & LATE FEE CALCULATOR ---
    const getLateFeeStatus = (inv) => {
        if (inv.status !== 'Pending' || !inv.due_date) return null;

        const dueDate = new Date(inv.due_date);
        dueDate.setHours(0, 0, 0, 0);
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Calculate exact days overdue
        const overdueDays = Math.floor((today - dueDate) / (1000 * 60 * 60 * 24));
        const hasPenaltyConfigured = parseFloat(inv.late_fee_amount) > 0;
        const isApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;

        // 1. Penalty is already attached to the total
        if (isApplied) {
            return { type: 'applied', amount: inv.late_fee_amount, text: `Overdue by ${overdueDays} days` };
        }

        // 2. Invoice is past the due date
        if (overdueDays > 0) {
            if (!hasPenaltyConfigured) {
                return { type: 'overdue_no_fine', text: `Overdue by ${overdueDays} days` };
            }
            
            // Calculate buffer days remaining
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
            const res = await fetch(`http://localhost:5000/api/invoices/${invoiceId}/approve`, { 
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
            const res = await fetch(`http://localhost:5000/api/invoices/${invoiceId}/void`, { method: 'PUT' });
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
        try {
            const res = await fetch(`http://localhost:5000/api/students/${editStudent.id}`, {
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
        const remarks = window.prompt("Enter official remarks for this waiver (e.g., '100% Academic Waiver'):", "100% Institutional Academic Waiver");
        if (remarks === null) return; 

        try {
            const res = await fetch(`http://localhost:5000/api/students/${studentId}/waive-pending`, {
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
        try {
            const res = await fetch(`http://localhost:5000/api/invoices/${concessionModal.invoice.id}/concession`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    new_amount: concessionModal.new_amount, 
                    remarks: concessionModal.remarks,
                    // Smart trigger: If the remark contains our exact waive text, tell backend to clear the flags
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
        try {
            const res = await fetch(`http://localhost:5000/api/students/${viewStudent.id}/concession-setup`, {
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
            const res = await fetch(`http://localhost:5000/api/invoices/${invId}/reject`, { method: 'PUT' });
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

        // Set initial modal open with loading status
        setWhatsappModal({
            isOpen: true,
            student,
            phone,
            messageType: 'fee',
            customMessage: 'Loading fee breakdown and calculating dues...',
            loadingInvoices: true,
            pendingInvoices: [],
            feeBreakdown: { totalAmount: 0, baseAmount: 0, accruedLateFine: 0, potentialLateFine: 0, hasOverdue: false, nearestDueDate: '', overdueMonths: [], pendingCount: 0 },
            copied: false
        });

        try {
            let invList = [];
            const cached = sessionStorage.getItem('cfac_inv_cache');
            if (cached) {
                try {
                    const parsed = JSON.parse(cached);
                    invList = parsed.filter(i => (i.registration_no === (student.registration_no || student.reg_no)));
                } catch(e) {}
            }

            // Fresh live fetch to guarantee 100% accuracy
            const res = await fetch(`http://localhost:5000/api/invoices/${student.registration_no || student.reg_no}?session=${encodeURIComponent(selectedSession)}`);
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

    const handleCopyWhatsAppText = () => {
        navigator.clipboard.writeText(whatsappModal.customMessage);
        setWhatsappModal(prev => ({ ...prev, copied: true }));
        setTimeout(() => setWhatsappModal(prev => ({ ...prev, copied: false })), 2500);
    };

    if (loading) return <div className="py-20 text-center text-blue-600 font-bold animate-pulse transition-all duration-300">Loading Student Registry...</div>;

    const isAllVisibleSelected = displayStudents.length > 0 && displayStudents.every(s => selectedStudents.has(s.id));

    const isWhatsAppEnabled = Boolean(
        school?.whatsapp_status === 'active' ||
        school?.features_config?.whatsapp_status === 'active' ||
        school?.features_config?.whatsapp_crm?.enabled === true
    );

    return (
        <div className="max-w-7xl mx-auto space-y-6 animate-fade-in font-sans pb-12 relative transition-all duration-300">
            
            <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 transition-all duration-300 hover:shadow-md">
                <div>
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-3 flex-wrap">
                        <FaGraduationCap className="text-blue-600 text-3xl" /> Student Registry
                        <span className="text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-300">
                            Academic Session {selectedSession}
                        </span>
                    </h2>
                    <p className="text-slate-500 font-medium mt-1">Manage enrollments, passwords, and fee collections for your school.</p>
                </div>
                
                {permissions.download_report && (
                    <div className="flex gap-3 w-full md:w-auto">
                        <button onClick={exportToPremiumExcel} className="flex-1 md:flex-none bg-emerald-50 hover:bg-emerald-100 hover:-translate-y-0.5 text-emerald-700 font-bold px-5 py-2.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 border border-emerald-200 shadow-sm active:scale-95">
                            <FaFileExcel className="text-emerald-600 text-lg" /> Export Excel
                        </button>
                        <button onClick={handlePrintPDF} className="flex-1 md:flex-none bg-red-50 hover:bg-red-100 hover:-translate-y-0.5 text-red-700 font-bold px-5 py-2.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 border border-red-200 shadow-sm active:scale-95">
                            <FaFilePdf className="text-red-600 text-lg" /> Print PDF
                        </button>
                    </div>
                )}
            </div>

            <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 transition-all duration-300">
                <div className="flex-1 relative">
                    <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input 
                        type="text" placeholder="Search by Name, Reg No, or Phone..." 
                        value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium transition-all duration-300"
                    />
                </div>
                <div className="w-full md:w-64 shrink-0">
                    <select 
                        value={courseFilter} onChange={e => setCourseFilter(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-slate-700 transition-all duration-300 cursor-pointer"
                    >
                        <option value="">All Courses</option>
                        {availableCourses.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
            </div>

            {/* --- BULK ACTION BAR --- */}
            {selectedStudents.size > 0 && permissions.mark_examee && (
                <div className="bg-blue-600 text-white p-4 rounded-2xl shadow-lg border border-blue-700 flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in mb-4 relative">
                    <div className="flex items-center gap-3 font-bold">
                        <span className="bg-white text-blue-700 px-3 py-1 rounded-full text-sm">{selectedStudents.size}</span>
                        <span>Students Selected</span>
                    </div>
                    <div className="flex gap-3 w-full sm:w-auto">
                        <button 
                            disabled={isBulkUpdating}
                            onClick={() => handleBulkExameeUpdate(true)} 
                            className="flex-1 sm:flex-none bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-sm transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <FaClipboardCheck /> Mark as Examee
                        </button>
                        <button 
                            disabled={isBulkUpdating}
                            onClick={() => handleBulkExameeUpdate(false)} 
                            className="flex-1 sm:flex-none bg-white/20 hover:bg-white/30 text-white font-black text-xs px-4 py-2.5 rounded-xl transition-all hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            <FaTimes /> Remove Examee
                        </button>
                    </div>
                </div>
            )}

            <div className="flex border-b border-slate-200 mb-4 overflow-x-auto custom-scrollbar relative">
                <button onClick={() => setActiveTab('Active')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-black text-sm transition-all duration-300 ${activeTab === 'Active' ? 'text-blue-700 border-b-4 border-blue-600' : 'text-slate-400 hover:text-slate-700'}`}>
                    Active Students ({activeStudents.length})
                </button>
                <button onClick={() => setActiveTab('Disabled')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-black text-sm transition-all duration-300 flex items-center gap-2 ${activeTab === 'Disabled' ? 'text-red-600 border-b-4 border-red-600' : 'text-slate-400 hover:text-slate-700'}`}>
                    Suspended IDs
                    {disabledStudents.length > 0 && <span className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full shadow-sm">{disabledStudents.length}</span>}
                </button>
				{/* ADD THIS NEW BUTTON FOR EXAMEES */}
        <button onClick={() => setActiveTab('Examee')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-black text-sm transition-all duration-300 flex items-center gap-2 ${activeTab === 'Examee' ? 'text-indigo-600 border-b-4 border-indigo-600' : 'text-slate-400 hover:text-slate-700'}`}>
            Examee Students
            {exameeStudents.length > 0 && <span className={`${activeTab === 'Examee' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'} text-[10px] px-2 py-0.5 rounded-full shadow-sm transition-colors duration-300`}>{exameeStudents.length}</span>}
        </button>
        <button onClick={() => setActiveTab('Graduated')} className={`whitespace-nowrap py-4 px-6 md:px-8 font-black text-sm transition-all duration-300 flex items-center gap-2 ${activeTab === 'Graduated' ? 'text-purple-600 border-b-4 border-purple-600' : 'text-slate-400 hover:text-slate-700'}`}>
            🎓 Alumni / Graduated
            {graduatedStudents.length > 0 && <span className={`${activeTab === 'Graduated' ? 'bg-purple-600 text-white' : 'bg-purple-100 text-purple-700'} text-[10px] px-2 py-0.5 rounded-full shadow-sm transition-colors duration-300`}>{graduatedStudents.length}</span>}
        </button>
            </div>

            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden transition-all duration-300">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-full whitespace-nowrap xl:whitespace-normal">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-widest">
                                {/* WRAPPED HEADER CHECKBOX */}
                                {permissions.mark_examee && (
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
                                    {/* DYNAMIC COLSPAN */}
                                    <td colSpan={permissions.mark_examee ? "6" : "5"} className="p-8 text-center text-slate-400 font-bold animate-pulse">
                                        No students found matching your criteria in this tab.
                                    </td>
                                </tr>
                            ) : (
                                displayStudents.slice(0, visibleCount).map(student => (
                                    <tr key={student.id} className={`transition-all duration-300 ease-in-out hover:shadow-md hover:-translate-y-0.5 ${student.enrollment_status === 'Disabled' ? 'bg-red-50/30' : selectedStudents.has(student.id) ? 'bg-blue-50/50' : 'hover:bg-blue-50/20'}`}>
                                        
                                        {/* WRAPPED ROW CHECKBOX */}
                                        {permissions.mark_examee && (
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
                                                    {student.photo_url ? <img src={`http://localhost:5000/api${student.photo_url}`} className="w-full h-full object-cover" /> : <span className="w-full h-full flex items-center justify-center text-slate-400 font-black text-xs">{student.name.charAt(0)}</span>}
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-900">{student.name}</p>
                                                    <p className="text-[10px] font-bold text-blue-600 font-mono mt-0.5">{student.registration_no}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <span className="bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-lg border border-slate-200 shadow-sm">{student.class_grade}</span>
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
                                                
                                                {/* RESTORED EXAMEE BADGE */}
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
                                                {/* RESTORED SINGLE TOGGLE BUTTON */}
                                                {permissions.mark_examee && ( // <--- ADD THIS WRAPPER
                                                    <button onClick={() => toggleExameeStatus(student)} className={`p-2 rounded-lg transition-all duration-300 hover:scale-105 active:scale-95 text-sm shadow-sm ${student.is_examee ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`} title={student.is_examee ? "Remove Examee Mark" : "Mark as Examee"}>
                                                        <FaClipboardCheck />
                                                    </button>
                                                )} {/* <--- ADD THIS CLOSING BRACE */}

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
                    <div ref={loaderRef} className="p-6 text-center text-slate-400 font-bold text-xs uppercase tracking-widest animate-pulse bg-slate-50 border-t border-slate-100">
                        Loading more records...
                    </div>
                )}
            </div>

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
            {/* VIEW PROFILE MODAL (DIGITAL DOSSIER)                                                    */}
            {/* ======================================================================================= */}
            {mounted && typeof document !== 'undefined' && viewStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-2 sm:p-4 transition-all duration-300">
                    <div className={`bg-white rounded-3xl shadow-2xl w-full ${permissions.student_timeline ? 'max-w-6xl' : 'max-w-lg'} overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[95vh] sm:max-h-[90vh]`}>
                        
                        <div className={`bg-gradient-to-r shrink-0 ${viewStudent.enrollment_status === 'Disabled' ? 'from-red-600 to-red-800' : 'from-blue-600 to-indigo-600'} p-5 sm:p-6 text-white flex justify-between items-center`}>
                            <div className="flex items-center gap-4">
                                <div className="relative shrink-0">
                                    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white/20 border-2 border-white/50 overflow-hidden p-0.5 relative">
                                        {viewStudent.photo_url ? (
                                            <img 
                                                src={`http://localhost:5000/api${viewStudent.photo_url}?t=${new Date().getTime()}`} 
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

                                    {permissions.update_photo && (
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

                                <div>
                                    <h3 className="text-lg sm:text-xl font-black">{viewStudent.name}</h3>
                                    <p className="text-white/80 font-mono text-xs sm:text-sm">{viewStudent.registration_no}</p>
                                </div>
                            </div>
                            <button onClick={() => { setViewStudent(null); setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="w-8 h-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/30 text-white font-bold text-xl transition-all duration-300 hover:scale-110 active:scale-95"><FaTimes /></button>
                        </div>

                        <div className={`flex flex-col ${permissions.student_timeline ? 'lg:flex-row' : ''} overflow-y-auto custom-scrollbar flex-1 bg-slate-50`}>
                            
                            <div className={`p-5 sm:p-6 space-y-4 ${permissions.student_timeline ? 'lg:w-[35%] lg:border-r border-slate-200 bg-white' : 'w-full bg-white'}`}>
                                {viewStudent.enrollment_status === 'Pending' && (
                                    <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-bold text-center flex items-center justify-center gap-2">
                                        <FaHourglassHalf className="text-amber-600" /> Application is pending verification from CFAC HQ.
                                    </div>
                                )}
                                {viewStudent.enrollment_status === 'Disabled' && (
                                    <div className="bg-red-50 p-3 rounded-xl border border-red-200 text-red-700 text-xs font-bold text-center flex flex-col items-center">
                                        <div className="flex items-center gap-2"><FaExclamationTriangle className="text-red-600" /> <span>ACCOUNT SUSPENDED</span></div>
                                        <span className="text-[10px] mt-0.5">They currently have no access to the Student Portal.</span>
                                    </div>
                                )}

                                <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-xl border border-amber-200 shadow-sm mb-4 transition-all duration-300 hover:shadow-md">
                                    <div className="flex justify-between items-start mb-2">
                                        <h4 className="font-black text-amber-900 text-[10px] uppercase tracking-widest flex items-center gap-2"><FaGraduationCap className="text-amber-600 text-sm"/> Lifetime Scholarship</h4>
                                        <button onClick={() => setLifetimeModal({ isOpen: true, percent: viewStudent.concession_percent || '', reason: viewStudent.concession_reason || '' })} className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-2 py-1 rounded text-[9px] uppercase tracking-widest transition-all duration-300 shadow-sm hover:-translate-y-0.5 active:scale-95">
                                            Update
                                        </button>
                                    </div>
                                    {viewStudent.concession_percent > 0 ? (
                                        <p className="text-xs font-bold text-amber-800 leading-tight mt-1">
                                            Active: <span className="bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded">{viewStudent.concession_percent}% Discount</span><br/>
                                            <span className="text-[10px] text-amber-600 font-medium block mt-1">Reason: {viewStudent.concession_reason || 'N/A'}</span>
                                        </p>
                                    ) : (
                                        <p className="text-[10px] font-medium text-amber-700 mt-1">No active lifetime concessions.</p>
                                    )}
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:gap-4 text-sm mb-4">
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 transition-all duration-300 hover:shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Stream</p>
                                        <p className="font-bold text-slate-800">{viewStudent.stream || '-'}</p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 transition-all duration-300 hover:shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Course</p>
                                        <p className="font-bold text-slate-800">{viewStudent.class_grade || '-'}</p>
                                    </div>
                                    
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 transition-all duration-300 hover:shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Father's Name</p>
                                        <p className="font-bold text-slate-800">{viewStudent.father_name || '-'}</p>
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 transition-all duration-300 hover:shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Mother's Name</p>
                                        <p className="font-bold text-slate-800">{viewStudent.mother_name || '-'}</p>
                                    </div>
                                    
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 transition-all duration-300 hover:shadow-sm flex items-center justify-between">
                                        <div>
                                            <p className="text-[10px] font-bold text-slate-400 uppercase">Phone Number</p>
                                            <p className="font-bold text-slate-800">{viewStudent.contact_phone || '-'}</p>
                                        </div>
                                        {isWhatsAppEnabled && viewStudent.contact_phone && (
                                            <button
                                                type="button"
                                                onClick={() => handleOpenWhatsAppReminder(viewStudent)}
                                                className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                                                title="Send WhatsApp Message"
                                            >
                                                <FaWhatsapp className="text-sm text-emerald-600" />
                                                <span>WhatsApp</span>
                                            </button>
                                        )}
                                    </div>
                                    <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 transition-all duration-300 hover:shadow-sm">
                                        <p className="text-[10px] font-bold text-slate-400 uppercase">Portal Password</p>
                                        <p className={`font-mono font-bold flex items-center gap-1.5 ${viewStudent.enrollment_status === 'Pending' ? 'text-amber-500 text-xs' : 'text-blue-600'}`}>
                                            {viewStudent.enrollment_status === 'Pending' ? <><FaLock className="text-amber-500"/> Hidden (Pending)</> : viewStudent.password}
                                        </p>
                                    </div>
                                </div>

                                <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-sm transition-all duration-300 hover:shadow-sm">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase">Full Address</p>
                                    <p className="font-bold text-slate-800">{viewStudent.address || '-'}</p>
                                </div>
                            </div>

                            {permissions.student_timeline && (
                                <div className="flex-1 p-5 sm:p-6 flex flex-col gap-6 lg:w-[65%]">
                                    
                                    <div className={`bg-white rounded-2xl border shadow-sm overflow-hidden shrink-0 transition-all duration-300 ${editTimelineId ? 'border-amber-400 shadow-amber-100' : 'border-blue-100'}`}>
                                        <div className={`p-3 border-b px-4 flex justify-between items-center ${editTimelineId ? 'bg-amber-50 border-amber-200' : 'bg-blue-50/50 border-blue-100'}`}>
                                            <h4 className={`text-sm font-black uppercase tracking-widest flex items-center gap-2 ${editTimelineId ? 'text-amber-700' : 'text-blue-900'}`}>
                                                {editTimelineId ? <><FaEdit /> Edit Timeline Entry</> : <><FaClipboardList /> Add Timeline Entry</>}
                                            </h4>
                                            {editTimelineId && (
                                                <button onClick={() => { setEditTimelineId(null); setNewTimeline({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null }); }} className="text-xs font-bold text-amber-800 hover:underline transition-all duration-300">
                                                    Cancel Edit
                                                </button>
                                            )}
                                        </div>
                                        <form onSubmit={submitTimelineEntry} className="p-4 space-y-3">
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                                <div className="sm:col-span-2">
                                                    <input type="text" placeholder="Title (e.g., Warning Letter, Top Performer)" value={newTimeline.title} onChange={e => setNewTimeline({...newTimeline, title: e.target.value})} required className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 font-bold transition-all duration-300 focus:bg-white" />
                                                </div>
                                                <div>
                                                    <select value={newTimeline.category} onChange={e => setNewTimeline({...newTimeline, category: e.target.value})} className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 font-bold text-slate-700 transition-all duration-300 focus:bg-white cursor-pointer">
                                                        <option value="Info">📘 Info</option>
                                                        <option value="Warning">🔴 Warning</option>
                                                        <option value="Appreciation">⭐ Appreciation</option>
                                                        <option value="Fee Reminder">💰 Fee Reminder</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <textarea placeholder="Write your official remarks here..." value={newTimeline.message} onChange={e => setNewTimeline({...newTimeline, message: e.target.value})} required className="w-full text-sm p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:border-blue-500 font-medium transition-all duration-300 focus:bg-white" rows="2"></textarea>
                                            
                                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                                                <div className="flex items-center gap-3 w-full sm:w-auto overflow-hidden">
                                                    <label className="shrink-0 bg-white border border-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 cursor-pointer hover:bg-slate-100 shadow-sm flex items-center gap-2 transition-all duration-300 hover:shadow-md active:scale-95">
                                                        <FaPaperclip className="text-slate-500" /> {editTimelineId ? 'Replace File' : 'Attach File'}
                                                        <input type="file" className="hidden" onChange={e => setNewTimeline({...newTimeline, attachment: e.target.files[0]})} />
                                                    </label>
                                                    {newTimeline.attachment && <span className="text-[10px] text-emerald-600 font-bold truncate pr-2">{newTimeline.attachment.name}</span>}
                                                </div>

                                                <label className="flex items-center gap-2 cursor-pointer group bg-white border border-slate-200 px-3 py-1.5 rounded-lg w-full sm:w-auto justify-center shadow-sm transition-all duration-300 hover:shadow-md">
                                                    <input type="checkbox" checked={newTimeline.is_visible_to_student} onChange={e => setNewTimeline({...newTimeline, is_visible_to_student: e.target.checked})} className="w-3.5 h-3.5 accent-blue-600" />
                                                    <span className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors duration-300 ${newTimeline.is_visible_to_student ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`}>
                                                        {newTimeline.is_visible_to_student ? <><FaEye className="text-blue-600"/> Visible to Student</> : <><FaLock className="text-slate-400"/> Hidden (Admin Only)</>}
                                                    </span>
                                                </label>
                                                
                                                <button type="submit" disabled={isSubmittingTimeline} className={`text-white font-bold text-xs px-5 py-2 rounded-lg transition-all duration-300 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 w-full sm:w-auto shadow-sm flex items-center justify-center gap-2 ${editTimelineId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-black'}`}>
                                                    <FaSave /> {isSubmittingTimeline ? 'Saving...' : (editTimelineId ? 'Update Entry' : 'Post Entry')}
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex-1 flex flex-col min-h-[300px]">
                                        <h4 className="text-sm font-black text-slate-800 uppercase tracking-widest border-b border-slate-100 pb-3 mb-4">Historical Records</h4>
                                        
                                        {timelineLoading ? (
                                            <div className="flex-1 flex items-center justify-center text-slate-400 font-bold animate-pulse text-sm">Loading records...</div>
                                        ) : timeline.length === 0 ? (
                                            <div className="flex-1 flex items-center justify-center text-slate-400 font-medium text-sm">No timeline entries found for this student.</div>
                                        ) : (
                                            <div className="space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                                                {timeline.map(entry => (
                                                    <div key={entry.id} className="relative pl-8 pb-4 group">
                                                        <div className="absolute left-0 top-0 h-full w-px bg-slate-200 ml-3.5 group-last:bg-transparent transition-all duration-300"></div>
                                                        <div className="absolute left-0 top-0 border-[3px] border-white shadow-sm rounded-full bg-white z-10 transition-transform duration-300 group-hover:scale-110">
                                                            {getTimelineIcon(entry.category)}
                                                        </div>
                                                        <div className={`bg-slate-50 border ${entry.id === editTimelineId ? 'border-amber-300 ring-2 ring-amber-100' : (entry.category==='Warning'?'border-red-100':entry.category==='Appreciation'?'border-emerald-100':entry.category==='Fee Reminder'?'border-orange-100':'border-slate-200')} p-3.5 rounded-2xl shadow-sm transition-all duration-300 hover:shadow-md`}>
                                                            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 mb-2">
                                                                <div>
                                                                    <h5 className="font-bold text-slate-900 text-sm leading-tight">{entry.title}</h5>
                                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{new Date(entry.created_at).toLocaleString('en-IN', {day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'})}</p>
                                                                </div>
                                                                <div className="flex items-center gap-2 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity duration-300">
                                                                    <button onClick={() => toggleTimelineVisibility(entry.id, entry.is_visible_to_student)} title="Toggle Student Visibility" className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider border transition-all duration-300 hover:scale-105 active:scale-95 ${entry.is_visible_to_student ? 'bg-blue-50 text-blue-600 border-blue-200' : 'bg-slate-200 text-slate-500 border-slate-300'}`}>
                                                                        {entry.is_visible_to_student ? <><FaEye /> Visible</> : <><FaLock /> Hidden</>}
                                                                    </button>
                                                                    <button onClick={() => handleEditTimelineClick(entry)} className="text-blue-500 hover:text-blue-700 bg-white border border-slate-200 rounded p-1.5 shadow-sm transition-all duration-300 hover:scale-110 active:scale-95" title="Edit"><FaEdit /></button>
                                                                    <button onClick={() => deleteTimelineEntry(entry.id)} className="text-red-400 hover:text-red-600 bg-white border border-slate-200 rounded p-1.5 shadow-sm transition-all duration-300 hover:scale-110 active:scale-95" title="Delete"><FaTrashAlt /></button>
                                                                </div>
                                                            </div>
                                                            <p className="text-slate-700 text-xs sm:text-sm font-medium leading-relaxed bg-white p-3 rounded-xl border border-slate-100 whitespace-pre-wrap">{entry.message}</p>
                                                            {entry.attachment_url && (
                                                                <div className="mt-3">
                                                                    <a href={`http://localhost:5000/api${entry.attachment_url}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 border border-blue-100 px-3 py-1.5 rounded-lg hover:bg-blue-100 transition-all duration-300 shadow-sm hover:shadow-md active:scale-95">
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
            {/* CASH & LEDGER MODAL                                                                     */}
            {/* ======================================================================================= */}
            {mounted && typeof document !== 'undefined' && cashStudent && createPortal(
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 transition-all duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[90vh]">
                        
                        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b border-indigo-100 px-6 py-5 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-white rounded-full shadow-sm flex items-center justify-center text-indigo-600 text-xl shrink-0">
                                    <FaWallet />
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Student Wallet Balance</p>
                                    {liveWalletBalance === 0 ? (
                                        <p className="text-slate-700 font-bold text-lg leading-tight">₹0.00 <span className="text-xs font-medium text-slate-500">(Cleared)</span></p>
                                    ) : liveWalletBalance > 0 ? (
                                        <p className="text-emerald-600 font-black text-xl leading-tight">+ ₹{liveWalletBalance.toLocaleString('en-IN')} <span className="text-[10px] bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded text-emerald-700 uppercase tracking-widest ml-1 align-middle">Advance</span></p>
                                    ) : (
                                        <p className="text-red-600 font-black text-xl leading-tight">- ₹{Math.abs(liveWalletBalance).toLocaleString('en-IN')} <span className="text-[10px] bg-red-100 border border-red-200 px-2 py-0.5 rounded text-red-700 uppercase tracking-widest ml-1 align-middle">Shortfall</span></p>
                                    )}
                                </div>
                            </div>
                            
                            <button onClick={() => setShowHistoryModal(true)} className="flex items-center gap-2 bg-white border border-indigo-200 hover:border-indigo-300 hover:bg-indigo-50 text-indigo-700 text-xs font-bold px-4 py-2.5 rounded-xl transition-all duration-300 shadow-sm hover:shadow-md active:scale-95 shrink-0">
                                <FaHistory /> Wallet History
                            </button>
                        </div>

                        <div className="p-6 border-b border-slate-100 bg-white flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="text-xl font-black text-slate-800">Cash & Ledger Management</h3>
                                <p className="text-sm font-medium text-slate-500 mt-1">Managing fees for <span className="font-bold text-blue-600">{cashStudent.name}</span></p>
                            </div>
                            <div className="flex items-center gap-3">
    {/* NEW BULK ADJUST BUTTON */}
    <button 
    onClick={() => setBulkConcessionModal({ isOpen: true, new_amount: '', remarks: '' })}
    className="bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-200 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all duration-300 hover:shadow-sm active:scale-95 shadow-sm hidden sm:block"
>
    Bulk Adjust
</button>

    <button onClick={() => handleWaivePending(cashStudent.id)} className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg transition-all duration-300 hover:shadow-sm active:scale-95 shadow-sm hidden sm:block">
        Waive All Pending
    </button>
    <button onClick={() => setCashStudent(null)} className="w-8 h-8 bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center text-lg">
        <FaTimes />
    </button>
</div>
                        </div>

                        <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between shrink-0 flex-wrap shadow-inner transition-all duration-300">
                            <div className="flex items-center shrink-0">
                                <label className="relative inline-flex items-center cursor-pointer group">
                                    <input type="checkbox" className="sr-only peer" checked={isLiveEntryMode} onChange={() => setIsLiveEntryMode(!isLiveEntryMode)} />
                                    <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all duration-300 peer-checked:bg-emerald-500 group-hover:shadow-md"></div>
                                    <span className={`ml-3 text-sm font-black uppercase tracking-widest transition-colors duration-300 ${isLiveEntryMode ? 'text-emerald-600' : 'text-slate-400'}`}>Live Entry</span>
                                </label>
                            </div>

                            {!isLiveEntryMode && (
                                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full lg:w-auto animate-fade-in flex-wrap">
                                    <span className="shrink-0 text-[10px] font-black text-amber-600 uppercase tracking-widest bg-amber-50 px-2.5 py-1.5 rounded-md border border-amber-200">
                                        Backdated Entry
                                    </span>
                                    <input 
                                        type="date" 
                                        value={manualPaidDate}
                                        onChange={(e) => setManualPaidDate(e.target.value)}
                                        className="shrink-0 p-2 border-2 border-amber-300 rounded-lg text-sm font-bold text-amber-900 outline-none focus:ring-2 focus:ring-amber-500 w-full sm:w-auto bg-white transition-all duration-300"
                                    />
                                    <span className="text-[10px] text-slate-400 font-bold leading-tight flex-1 min-w-[200px]">
                                        *Time will be logged automatically based on when you click 'Mark as Paid'
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="p-6 overflow-y-auto bg-slate-50/50 flex-1 custom-scrollbar">
                            {invoiceLoading ? (
                                <p className="text-center text-slate-400 font-bold py-10 animate-pulse">Syncing Ledger Database...</p>
                            ) : (
                                <div className="space-y-4">
                                    {studentInvoices.length === 0 ? (
                                        <div className="text-center p-8 bg-white border border-slate-200 rounded-2xl shadow-sm text-slate-500 transition-all duration-300 hover:shadow-md">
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
                                            <div key={inv.id} className={`bg-white border rounded-2xl p-5 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 ${inv.status === 'Pending' ? 'border-red-200 bg-red-50/10' : inv.status === 'Processing' ? 'border-amber-200 bg-amber-50/30' : 'border-emerald-200 opacity-90'}`}>
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                                            <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md border ${inv.status === 'Pending' ? 'bg-red-50 text-red-600 border-red-200' : inv.status === 'Processing' ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}`}>
                                                                {inv.status}
                                                            </span>
                                                            {inv.payment_method && <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded-md">{inv.payment_method}</span>}
                                                            
                                                            {/* LATE FEE BADGE */}
                                                            {lateStatus?.type === 'applied' && (
                                                                <span className="text-[9px] font-black text-red-600 uppercase tracking-widest bg-red-100 px-2 py-0.5 rounded-md border border-red-200 flex items-center gap-1 shadow-sm">
                                                                    <FaExclamationCircle /> Penalty Included
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="font-bold text-slate-900">{inv.fee_category}</p>
                                                        <p className="text-[10px] font-black text-slate-500 mt-1 uppercase tracking-widest">
                                                            Due: {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'}) : 'Immediate'}
                                                        </p>
                                                        
                                                        {/* REAL-TIME OVERDUE & LATE FEE COUNTDOWN */}
                                                        {lateStatus?.type === 'applied' && <p className="text-[10px] font-bold text-red-600 mt-1 flex items-center gap-1"><FaExclamationTriangle /> {lateStatus.text}</p>}
                                                        {lateStatus?.type === 'danger' && <p className="text-[10px] font-bold text-red-600 mt-1 flex items-center gap-1 animate-pulse"><FaExclamationTriangle /> {lateStatus.text}</p>}
                                                        {lateStatus?.type === 'warning' && <p className="text-[10px] font-bold text-amber-600 mt-1 flex items-center gap-1"><FaHourglassHalf /> {lateStatus.text}</p>}
                                                        {lateStatus?.type === 'overdue_no_fine' && <p className="text-[10px] font-bold text-orange-500 mt-1 flex items-center gap-1"><FaExclamationCircle /> {lateStatus.text}</p>}

                                                        {inv.transaction_id && <p className="text-[10px] font-mono text-slate-500 mt-1">Ref: {inv.transaction_id}</p>}
                                                    </div>
                                                    
                                                    <div className="text-right">
    {inv.original_amount && parseFloat(inv.original_amount) !== parseFloat(inv.amount) ? (
        <div className="flex flex-col items-end">
            {/* NEW: Explicit breakdown for Late Fees */}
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
                /* Standard layout for normal discounts/scholarships */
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
                                                    <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-100/80">
                                                        <button onClick={() => markAsCashPaid(inv.id)} className="flex-1 flex items-center justify-center gap-2 bg-emerald-50 hover:bg-emerald-500 text-emerald-600 hover:text-white font-bold py-2.5 rounded-xl transition-all duration-300 hover:shadow-md active:scale-95 text-xs shadow-sm">
                                                            <FaCheck /> Collect Cash
                                                        </button>
                                                        <button onClick={() => setConcessionModal({ isOpen: true, invoice: inv, new_amount: inv.amount, remarks: '' })} className="flex-1 flex items-center justify-center gap-2 bg-amber-50 hover:bg-amber-500 text-amber-600 hover:text-white font-bold py-2.5 rounded-xl transition-all duration-300 hover:shadow-md active:scale-95 text-xs shadow-sm">
                                                            <FaEdit /> Adjust / Penalty
                                                        </button>
                                                    </div>
                                                )}
                                                {inv.status === 'Processing' && (
                                                    <div className="flex gap-2 pt-4 border-t border-slate-100/80">
                                                        <button onClick={() => markAsCashPaid(inv.id)} className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-xl transition-all duration-300 hover:shadow-md active:scale-95 text-xs shadow-md">
                                                            <FaCheck /> Verify & Approve
                                                        </button>
                                                        <button onClick={() => handleManualReject(inv.id)} className="flex-1 flex items-center justify-center gap-2 bg-red-50 hover:bg-red-500 text-red-600 hover:text-white font-bold py-2.5 rounded-xl transition-all duration-300 hover:shadow-md active:scale-95 text-xs shadow-sm">
                                                            <FaTimes /> Reject Fraud
                                                        </button>
                                                    </div>
                                                )}
                                                
                                                {inv.status === 'Paid' && (
                                                    <div className="flex justify-end pt-4 border-t border-slate-100/80 mt-4">
                                                        <button onClick={() => handleVoidPayment(inv.id)} className="bg-red-50 hover:bg-red-500 text-red-600 hover:text-white font-bold px-4 py-2 rounded-lg transition-all duration-300 hover:shadow-md active:scale-95 text-[10px] uppercase tracking-widest shadow-sm flex items-center gap-2">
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
                <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200 flex flex-col max-h-[85vh]">
                        <div className="bg-indigo-600 p-5 flex justify-between items-center text-white shrink-0">
                            <div>
                                <h3 className="font-black text-lg flex items-center gap-2"><FaHistory /> Wallet History</h3>
                                <p className="text-[10px] text-indigo-200 uppercase tracking-widest mt-0.5">{cashStudent?.name}</p>
                            </div>
                            <button onClick={() => setShowHistoryModal(false)} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
                        </div>
                        
                        <div className="p-0 overflow-y-auto custom-scrollbar bg-slate-50 flex-1">
                            {walletHistory.length === 0 ? (
                                <div className="p-8 text-center text-slate-400 font-medium text-sm">
                                    No wallet transactions recorded yet.
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {walletHistory.map(log => (
                                        <div key={log.id} className="p-4 bg-white hover:bg-slate-50 transition-colors duration-300">
                                            <div className="flex justify-between items-start mb-1">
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
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 transition-all duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out animate-fade-in flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
                            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2"><FaUserEdit className="text-blue-600"/> Edit Student Profile</h3>
                            <button onClick={() => setEditStudent(null)} className="w-8 h-8 bg-slate-200 hover:bg-red-500 hover:text-white rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
                        </div>
                        <form onSubmit={handleEditSubmit} className="overflow-y-auto flex-1 p-6 space-y-4 custom-scrollbar">
                            {editStudent.enrollment_status === 'Pending' && (
                                <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-700 text-xs font-bold text-center mb-4 flex items-center justify-center gap-2">
                                    <FaHourglassHalf className="text-amber-600" /> Editing a Pending application. CFAC HQ will review these changes during verification.
                                </div>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Student Name</label><input type="text" value={editStudent.name} onChange={e => setEditStudent({...editStudent, name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" required /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Phone Number</label><input type="text" value={editStudent.contact_phone || ''} onChange={e => setEditStudent({...editStudent, contact_phone: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Email Address</label><input type="email" value={editStudent.email || ''} onChange={e => setEditStudent({...editStudent, email: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" /></div>
                                <div>
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Portal Password</label>
                                    {editStudent.enrollment_status === 'Pending' ? (
                                        <div className="w-full p-3 bg-slate-100 border border-slate-200 rounded-xl mt-1 font-mono font-bold text-slate-400 cursor-not-allowed text-sm flex items-center justify-center gap-2"><FaLock /> Hidden until Verification</div>
                                    ) : (
                                        <input type="text" value={editStudent.password || ''} onChange={e => setEditStudent({...editStudent, password: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-mono font-bold text-blue-600 outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" required />
                                    )}
                                </div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Father's Name</label><input type="text" value={editStudent.father_name || ''} onChange={e => setEditStudent({...editStudent, father_name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" /></div>
                                <div><label className="text-[10px] font-black text-slate-400 uppercase">Date of Birth</label><input type="date" value={editStudent.dob ? editStudent.dob.split('T')[0] : ''} onChange={e => setEditStudent({...editStudent, dob: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" /></div>
                                <div className="md:col-span-2"><label className="text-[10px] font-black text-slate-400 uppercase">Full Address</label><textarea value={editStudent.address || ''} onChange={e => setEditStudent({...editStudent, address: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl mt-1 font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 focus:bg-white" rows="2"></textarea></div>
                            </div>
                            <div className="pt-4 border-t border-slate-100 flex justify-end">
                                <button type="submit" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-3 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"><FaSave /> Save Profile</button>
                            </div>
                        </form>
                    </div>
                </div>
            , document.body)}

            {/* SPECIFIC INVOICE ADJUSTMENT MODAL */}
            {mounted && concessionModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200 flex flex-col max-h-[90vh]">
                        
                        {/* Modal Header */}
                        <div className="bg-amber-500 p-5 flex justify-between items-center text-white shrink-0">
                            <h3 className="font-black text-lg flex items-center gap-2"><FaEdit /> Adjust Fee (Discount / Penalty)</h3>
                            <button onClick={() => setConcessionModal({isOpen: false, invoice: null, new_amount: '', remarks: ''})} className="w-8 h-8 bg-black/10 hover:bg-black/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
                        </div>
                        
                        {/* Scrollable Form Body */}
                        <form onSubmit={handleApplyConcession} className="p-6 md:p-8 space-y-6 overflow-y-auto custom-scrollbar">
                            
                            {/* --- NEW: PROPER BREAKDOWN CARD --- */}
                            <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl transition-all duration-300 hover:shadow-sm">
                                <p className="text-xs font-black text-slate-500 uppercase tracking-widest text-center mb-4">{concessionModal.invoice?.fee_category}</p>
                                
                                {(() => {
                                    const inv = concessionModal.invoice || {};
                                    // The true, unmodified base fee
                                    const baseFee = parseFloat(inv.original_amount || inv.amount);
                                    // The total amount currently due
                                    const currentTotal = parseFloat(inv.amount);
                                    
                                    const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
                                    
                                    // Calculate the true penalty mathematically accrued
                                    const penaltyUnit = parseFloat(inv.late_fee_amount) || 0;
                                    const penaltyCycles = parseInt(inv.penalty_count) || 1;
                                    const totalPenalty = isLateFeeApplied ? (penaltyUnit * penaltyCycles) : 0;
                                    
                                    // Back-calculate the base fee after any manual scholarships/discounts but BEFORE penalties
                                    const baseAfterConcession = currentTotal - totalPenalty;
                                    
                                    // Calculate if a discount was applied
                                    const discountAmount = baseFee - baseAfterConcession;

                                    return (
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center text-sm font-bold text-slate-600">
                                                <span>Base Fee:</span>
                                                <span>₹{baseFee.toLocaleString('en-IN')}</span>
                                            </div>

                                            {discountAmount > 0 && (
                                                <div className="flex justify-between items-center text-sm font-bold text-emerald-600">
                                                    <span>Concession / Discount:</span>
                                                    <span>- ₹{discountAmount.toLocaleString('en-IN')}</span>
                                                </div>
                                            )}
                                            
                                            {isLateFeeApplied && (
                                                <div className="flex justify-between items-center text-sm font-bold text-red-500">
                                                    <span>Late Fine ({inv.late_fee_type || 'Flat'} - {penaltyCycles}x):</span>
                                                    <span>+ ₹{totalPenalty.toLocaleString('en-IN')}</span>
                                                </div>
                                            )}

                                            <div className="flex justify-between items-center text-lg font-black text-slate-900 mt-3 pt-3 border-t border-slate-200">
                                                <span>Total Current:</span>
                                                <span>₹{currentTotal.toLocaleString('en-IN')}</span>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>

                            {/* --- SMART WAIVE BUTTONS --- */}
                            {(() => {
                                const inv = concessionModal.invoice || {};
                                const isLateFeeApplied = inv.is_late_fee_applied === 1 || inv.is_late_fee_applied === true;
                                
                                if (!isLateFeeApplied) return null;

                                const penaltyUnit = parseFloat(inv.late_fee_amount) || 0;
                                const penaltyCycles = parseInt(inv.penalty_count) || 1;
                                const totalPenalty = penaltyUnit * penaltyCycles;
                                const currentTotal = parseFloat(inv.amount);
                                
                                // This acts as our "floor". The user cannot waive past the discounted base fee.
                                const baseAfterConcession = currentTotal - totalPenalty; 

                                return (
                                    <div className="flex gap-2">
                                        {penaltyUnit > 0 && (
                                            <button 
                                                type="button" 
                                                onClick={() => {
                                                    const currentInput = parseFloat(concessionModal.new_amount) || currentTotal;
                                                    
                                                    // Ensure we don't accidentally subtract into their base/discounted fee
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
                                                className="flex-1 flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 font-bold text-[10px] uppercase tracking-wider py-2.5 rounded-xl transition-all shadow-sm active:scale-95"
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
                                            className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[10px] uppercase tracking-wider py-2.5 rounded-xl transition-all shadow-sm active:scale-95"
                                        >
                                            ✨ Waive All Fines
                                        </button>
                                    </div>
                                );
                            })()}
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">New Adjusted Amount (₹)</label>
                                <input required type="number" step="0.01" value={concessionModal.new_amount} onChange={e => setConcessionModal({...concessionModal, new_amount: e.target.value})} className="w-full p-4 bg-white border-2 border-amber-200 rounded-xl font-black text-amber-900 text-xl focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 outline-none transition-all duration-300" placeholder="Enter new amount" />
                            </div>

                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Official Remarks / Reason</label>
                                <input required type="text" value={concessionModal.remarks} onChange={e => setConcessionModal({...concessionModal, remarks: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all duration-300 focus:bg-white" placeholder="e.g. Late Fine applied OR Scholarship applied" />
                                <p className="text-[10px] text-slate-400 font-bold mt-2">These remarks will be visible to the student on their final receipt.</p>
                            </div>

                            {/* Modal Footer Button */}
                            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-black text-white font-black py-4 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95 shrink-0 mt-4">
                                <FaSave /> Save Official Adjustment
                            </button>
                        </form>
                    </div>
                </div>
            , document.body)}

            {/* LIFETIME SCHOLARSHIP SETUP MODAL */}
{mounted && lifetimeModal.isOpen && typeof document !== 'undefined' && createPortal(
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200">
                        <div className="bg-slate-900 p-5 flex justify-between items-center text-white">
                            <div>
                                <h3 className="font-black text-lg flex items-center gap-2"><FaGraduationCap /> Lifetime Scholarship Setup</h3>
                                <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">{viewStudent?.name}</p>
                            </div>
                            <button onClick={() => setLifetimeModal({isOpen: false, percent: '', reason: ''})} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
                        </div>
                        <form onSubmit={handleApplyLifetime} className="p-6 md:p-8 space-y-6">
                            <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl transition-all duration-300 hover:shadow-sm">
                                <p className="text-xs font-bold text-amber-800 leading-relaxed">
                                    Setting a lifetime scholarship automatically reduces the cost of <b>ALL FUTURE FEES</b> generated for this student. It does not affect already generated invoices.
                                </p>
                            </div>
                            
                            <div>
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Scholarship / Concession Percentage (%)</label>
                                <select required value={lifetimeModal.percent} onChange={e => setLifetimeModal({...lifetimeModal, percent: e.target.value})} className="w-full p-4 bg-white border-2 border-slate-200 rounded-xl font-black text-slate-800 text-lg focus:border-blue-500 outline-none transition-all duration-300 cursor-pointer">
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
                                <input required type="text" value={lifetimeModal.reason} onChange={e => setLifetimeModal({...lifetimeModal, reason: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:border-blue-500 outline-none transition-all duration-300 focus:bg-white" placeholder="e.g. Economically Weaker Section (EWS)" />
                            </div>

                            <button type="submit" className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95">
                                <FaSave /> Update Lifetime Profile
                            </button>
                        </form>
                    </div>
                </div>
            , document.body)}
			
			{/* MANUAL FEE ASSIGNMENT MODAL (OVERRIDES CUTOFF) */}
            {mounted && manualFeeModal.isOpen && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200">
                        <div className="bg-purple-600 p-5 flex justify-between items-center text-white">
                            <div>
                                <h3 className="font-black text-lg flex items-center gap-2"><FaFileInvoiceDollar /> Assign Manual Fee</h3>
                                <p className="text-[10px] text-purple-200 uppercase tracking-widest mt-0.5">{manualFeeModal.student?.name}</p>
                            </div>
                            <button onClick={() => setManualFeeModal({isOpen: false, student: null, availableFees: [], selectedFeeId: '', loading: false})} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
                        </div>
                        <form onSubmit={handleAssignManualFee} className="p-6 md:p-8 space-y-6">
                            <div className="bg-purple-50 border border-purple-200 p-4 rounded-xl transition-all duration-300 hover:shadow-sm">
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
                                    <select required value={manualFeeModal.selectedFeeId} onChange={e => setManualFeeModal({...manualFeeModal, selectedFeeId: e.target.value})} className="w-full p-4 bg-white border-2 border-slate-200 rounded-xl font-black text-slate-800 text-sm focus:border-purple-500 outline-none transition-all duration-300 cursor-pointer">
                                        <option value="" disabled>-- Select a Fee to Assign --</option>
                                        {manualFeeModal.availableFees.map(fee => (
                                            <option key={fee.id} value={fee.id}>{fee.fee_category} (₹{fee.amount})</option>
                                        ))}
                                    </select>
                                )}
                            </div>

                            <button type="submit" disabled={isAssigningFee || !manualFeeModal.selectedFeeId} className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95">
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
                
                {/* Header */}
                <div className="bg-indigo-600 p-5 flex justify-between items-center text-white shrink-0">
                    <div>
                        <h3 className="font-black text-lg flex items-center gap-2"><FaLayerGroup /> Assign Fee Master</h3>
                        <p className="text-[10px] text-indigo-200 uppercase tracking-widest mt-0.5">{masterAssignModal.student?.name} • {masterAssignModal.student?.class_grade}</p>
                    </div>
                    <button onClick={() => setMasterAssignModal({isOpen: false, student: null, availableMasters: [], selectedBatch: '', loading: false})} className="w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
                </div>

                <form onSubmit={handleAssignMasterSubmit} className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50 custom-scrollbar">
                    
                    {/* Warning Box */}
                    <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl transition-all duration-300 shadow-sm flex items-start gap-3">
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
                                            <div className="flex-1">
                                                <p className={`font-black text-sm ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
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

                {/* Sticky Footer for Mobile */}
                <div className="p-4 bg-white border-t border-slate-200 shrink-0 pb-safe">
                    <button 
                        type="button"
                        onClick={handleAssignMasterSubmit}
                        disabled={isAssigningMaster || masterAssignModal.availableMasters.length === 0} 
                        className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95"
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
	
	{/* BULK FEE ADJUSTMENT MODAL */}
{mounted && bulkConcessionModal.isOpen && typeof document !== 'undefined' && createPortal(
    <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300">
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200">
            
            <div className="bg-amber-500 p-5 flex justify-between items-center text-white">
                <h3 className="font-black text-lg flex items-center gap-2"><FaEdit /> Bulk Adjust Fees</h3>
                <button onClick={() => setBulkConcessionModal({isOpen: false, new_amount: '', remarks: ''})} className="w-8 h-8 bg-black/10 hover:bg-black/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center"><FaTimes /></button>
            </div>
            
            <form onSubmit={handleApplyBulkConcession} className="p-6 md:p-8 space-y-6">
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl transition-all duration-300 shadow-sm">
                    <p className="text-xs font-bold text-amber-800 leading-relaxed text-center">
                        This will apply the new flat amount to <b>ALL</b> currently pending academic fees for {cashStudent?.name}.
                    </p>
                </div>

                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">New Flat Amount (₹) Per Month</label>
                    <input required type="number" step="0.01" value={bulkConcessionModal.new_amount} onChange={e => setBulkConcessionModal({...bulkConcessionModal, new_amount: e.target.value})} className="w-full p-4 bg-white border-2 border-amber-200 rounded-xl font-black text-amber-900 text-xl focus:border-amber-500 focus:ring-4 focus:ring-amber-500/20 outline-none transition-all duration-300" placeholder="e.g. 310" />
                </div>

                <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Official Remarks / Reason</label>
                    <input required type="text" value={bulkConcessionModal.remarks} onChange={e => setBulkConcessionModal({...bulkConcessionModal, remarks: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all duration-300 focus:bg-white" placeholder="e.g. Special Flat Discount" />
                    <p className="text-[10px] text-slate-400 font-bold mt-2">These remarks will be visible to the student on their final receipts.</p>
                </div>

                <button type="submit" disabled={isBulkAdjusting} className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-black disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-black py-4 rounded-xl shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl active:scale-95">
                    <FaSave /> {isBulkAdjusting ? 'Processing...' : 'Save Bulk Adjustment'}
                </button>
            </form>

        </div>
    </div>
, document.body)}

    {/* ========================================================================= */}
    {/* WHATSAPP REMINDER & NOTICE MODAL                                          */}
    {/* ========================================================================= */}
    {mounted && whatsappModal.isOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in transition-all duration-300 font-sans">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden transform scale-95 sm:scale-100 transition-transform duration-300 ease-out border border-slate-200 flex flex-col max-h-[92vh]">
                
                {/* Header */}
                <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-5 flex justify-between items-center text-white shrink-0 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-2xl shadow-inner">
                            <FaWhatsapp className="text-white" />
                        </div>
                        <div>
                            <h3 className="font-black text-lg leading-tight">Send WhatsApp Message</h3>
                            <p className="text-[11px] text-emerald-100 font-medium mt-0.5">Instant Notice & Fee Reminder Delivery</p>
                        </div>
                    </div>
                    <button 
                        onClick={() => setWhatsappModal(prev => ({ ...prev, isOpen: false }))} 
                        className="w-8 h-8 bg-black/10 hover:bg-black/20 rounded-full font-bold transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center text-white"
                    >
                        <FaTimes />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar space-y-4">
                    
                    {/* Student Info Card */}
                    {whatsappModal.student && (
                        <div className="bg-slate-50 border border-slate-200/80 p-3.5 rounded-2xl flex items-center justify-between">
                            <div>
                                <h4 className="font-extrabold text-slate-900 text-sm">{whatsappModal.student.name}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="bg-white border border-slate-200 text-slate-700 text-[10px] font-mono font-bold px-2 py-0.5 rounded">
                                        {whatsappModal.student.registration_no || whatsappModal.student.reg_no || 'N/A'}
                                    </span>
                                    <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded uppercase">
                                        {whatsappModal.student.class_grade || whatsappModal.student.course || whatsappModal.student.stream || 'General'}
                                    </span>
                                </div>
                            </div>
                            {whatsappModal.phone && (
                                <div className="text-right">
                                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Phone</span>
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
                                className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center ${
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
                                className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center ${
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
                                className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border text-center ${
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
                            <div className="bg-gradient-to-br from-slate-50 to-slate-100/70 border border-slate-200 rounded-2xl p-4 space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">Live Fee & Fine Calculation</span>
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

                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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

                                {/* Smart Fine & Overdue Notice Alerts */}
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

                                {/* Pending Invoices Badges */}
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
                                className="w-full pl-12 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                            />
                        </div>
                    </div>

                    {/* Message Body */}
                    <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">Message Preview (Editable)</label>
                        <textarea
                            rows={5}
                            value={whatsappModal.customMessage}
                            onChange={(e) => setWhatsappModal(prev => ({ ...prev, customMessage: e.target.value }))}
                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white leading-relaxed resize-none custom-scrollbar"
                        />
                    </div>

                </div>

                {/* Footer Actions */}
                <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={handleCopyWhatsAppText}
                        className="py-2.5 px-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                        {whatsappModal.copied ? "✅ Copied" : "📋 Copy"}
                    </button>

                    <button
                        type="button"
                        onClick={handleSendDirectWhatsApp}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                    >
                        <FaWhatsapp className="text-base" />
                        <span>Send via WhatsApp</span>
                    </button>
                </div>

            </div>
        </div>
    , document.body)}

        </div>
    );
}