"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function SystemOperations() {
    const [activeTab, setActiveTab] = useState('migration');

    // --- CSV Migration State ---
    const [uploadType, setUploadType] = useState('students');
    const [csvFile, setCsvFile] = useState(null);
    const [parsedData, setParsedData] = useState([]);
    const [uploadStatus, setUploadStatus] = useState('');
    const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
    const [isUploading, setIsUploading] = useState(false);
    const [sendWelcomeEmails, setSendWelcomeEmails] = useState(true);

    // --- Session Promotion State ---
    const currentYear = new Date().getFullYear();
    const [currentSession, setCurrentSession] = useState(currentYear.toString());
    const [nextSession, setNextSession] = useState((currentYear + 1).toString());
    const [promoteOnlyPassed, setPromoteOnlyPassed] = useState(true);
    const [isPromoting, setIsPromoting] = useState(false);
    const [promotionLog, setPromotionLog] = useState('');

    // --- Academic Sessions Master State ---
    const [sessionsList, setSessionsList] = useState([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(false);
    const [showNewSessionModal, setShowNewSessionModal] = useState(false);
    const [newSessionForm, setNewSessionForm] = useState({ session_name: '', display_name: '', start_date: '', end_date: '', status: 'Upcoming' });

    // --- Session Locks & Emergency Access State ---
    const [locksData, setLocksData] = useState({ total_schools: 0, total_locked_schools: 0, schools: [] });
    const [isLoadingLocks, setIsLoadingLocks] = useState(false);
    const [locksSearch, setLocksSearch] = useState('');
    const [locksFilterStatus, setLocksFilterStatus] = useState('ALL'); // 'ALL' | 'LOCKED' | 'OPEN'
    const [locksFilterSession, setLocksFilterSession] = useState('ALL'); // 'ALL' | '2026' | '2027'
    const [unlockModal, setUnlockModal] = useState({ isOpen: false, school: null, session: null, reason: '', isSubmitting: false });

    // --- Advance Fees Generator State ---
    const [showAdvanceFeeModal, setShowAdvanceFeeModal] = useState(false);
    const [advanceFeeForm, setAdvanceFeeForm] = useState({ session_name: '', fee_category: 'Re-admission & Annual Session Fee', amount: 1500, due_date: '' });
    const [isGeneratingAdvance, setIsGeneratingAdvance] = useState(false);

    // --- Promotion Triage Board State ---
    const [triageData, setTriageData] = useState({
        counts: { total_students: 0, eligible: 0, failed: 0, pending_exams: 0, absent: 0, non_examees: 0, promoted: 0 },
        eligible: [],
        failed: [],
        pending_exams: [],
        absent: [],
        non_examees: [],
        promoted_history: []
    });
    const [triageSubTab, setTriageSubTab] = useState('pending_exams');
    const [triageSearch, setTriageSearch] = useState('');
    const [triagePage, setTriagePage] = useState(1);
    const [triagePageSize, setTriagePageSize] = useState(25);
    const [isLoadingTriage, setIsLoadingTriage] = useState(false);
    const [selectedSchoolFilter, setSelectedSchoolFilter] = useState('ALL');
    const [schoolsList, setSchoolsList] = useState([]);
    const [selectedEligibleIds, setSelectedEligibleIds] = useState([]);

    // --- Unpromoted Management State ---
    const [skippedStudents, setSkippedStudents] = useState([]);
    const [isLoadingSkipped, setIsLoadingSkipped] = useState(false);
    const [searchQ, setSearchQ] = useState('');
    const [filterStream, setFilterStream] = useState('');
    const [filterCourse, setFilterCourse] = useState('');

    // --- Dynamic Course Progression State (Phase 1) ---
    const [progressionsList, setProgressionsList] = useState([]);
    const [availableStreams, setAvailableStreams] = useState(['Art & Craft']);
    const [availableCourses, setAvailableCourses] = useState([]);
    const [isLoadingProgressions, setIsLoadingProgressions] = useState(false);
    const [progressionSearch, setProgressionSearch] = useState('');
    const [selectedProgressionStream, setSelectedProgressionStream] = useState('ALL');
    const [progressionTypeFilter, setProgressionTypeFilter] = useState('ALL');
    const [progressionPage, setProgressionPage] = useState(1);
    const [progressionPageSize, setProgressionPageSize] = useState(25);
    const [showProgressionModal, setShowProgressionModal] = useState(false);
    const [editingProgressionId, setEditingProgressionId] = useState(null);
    const [isSavingProgression, setIsSavingProgression] = useState(false);
    const [progressionForm, setProgressionForm] = useState({
        stream_name: 'Art & Craft',
        current_course: '',
        next_course: '',
        is_graduation: false,
        sort_order: 0
    });

    // --- Grace & Manual Review Modal State (Phase 2) ---
    const [graceModalStudent, setGraceModalStudent] = useState(null);
    const [graceReason, setGraceReason] = useState('Medical Grounds / Verified Illness');
    const [graceRemarks, setGraceRemarks] = useState('');
    const [graceTargetGrade, setGraceTargetGrade] = useState('');
    const [isSubmittingGrace, setIsSubmittingGrace] = useState(false);
    const [isRollingOver, setIsRollingOver] = useState(false);

    // --- AI Translation Telemetry State ---
    const [targetUsage, setTargetUsage] = useState(0);
    const [displayedUsage, setDisplayedUsage] = useState(0);
    const [realCharAdded, setRealCharAdded] = useState(0);
    const [lastSyncDate, setLastSyncDate] = useState('Loading Server Data...');

    const AI_LIMIT = 15000000;
    const BASE_USAGE = 900000;

    // Reset pagination when filters/tabs change
    useEffect(() => {
        setTriagePage(1);
    }, [triageSubTab, triageSearch, triagePageSize, triageData]);

    // Keep selected eligible IDs synced with current eligible list
    useEffect(() => {
        if (triageData.eligible && triageData.eligible.length > 0) {
            setSelectedEligibleIds(triageData.eligible.map((s) => s.id));
        } else {
            setSelectedEligibleIds([]);
        }
    }, [triageData.eligible]);

    const toggleSelectEligible = (id) => {
        setSelectedEligibleIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const toggleSelectAllEligible = () => {
        const allIds = (triageData.eligible || []).map((s) => s.id);
        if (selectedEligibleIds.length === allIds.length) {
            setSelectedEligibleIds([]);
        } else {
            setSelectedEligibleIds(allIds);
        }
    };

    useEffect(() => {
        setProgressionPage(1);
    }, [selectedProgressionStream, progressionTypeFilter, progressionSearch, progressionPageSize]);

    useEffect(() => {
        const fetchRealTelemetry = async () => {
            try {
                const res = await fetch('https://cfac.in/api/telemetry/translation-usage');
                if (res.ok) {
                    const data = await res.json();
                    const actualDbChars = data.real_char_count || 0;
                    setRealCharAdded(actualDbChars);
                    const totalCalculated = Math.min(BASE_USAGE + actualDbChars, AI_LIMIT);
                    setTargetUsage(totalCalculated);

                    if (data.last_sync) {
                        setLastSyncDate(new Date(data.last_sync).toLocaleString('en-IN'));
                    } else {
                        setLastSyncDate('System Idle (No syncs yet)');
                    }
                }
            } catch (error) {
                console.error("Telemetry Error", error);
                setLastSyncDate('Connection Error');
            }
        };

        fetchRealTelemetry();
        const interval = setInterval(fetchRealTelemetry, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        fetchAcademicSessions();
        fetchSchoolsMaster();
        fetchCourseProgressions();
        fetchSessionLocks();
    }, []);

    const fetchSessionLocks = async () => {
        setIsLoadingLocks(true);
        try {
            const res = await fetch('https://cfac.in/api/school-sessions/admin/all-locks');
            if (res.ok) {
                const data = await res.json();
                setLocksData(data);
            }
        } catch (e) {
            console.error("Failed to fetch session locks:", e);
        } finally {
            setIsLoadingLocks(false);
        }
    };

    const handleEmergencyUnlock = async (e) => {
        if (e) e.preventDefault();
        if (!unlockModal.school || !unlockModal.session) return;
        if (!unlockModal.reason.trim()) {
            alert("Please provide an authorization reason for this emergency unlock.");
            return;
        }

        setUnlockModal(prev => ({ ...prev, isSubmitting: true }));
        try {
            const res = await fetch('https://cfac.in/api/school-sessions/unlock', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    school_code: unlockModal.school.school_code,
                    session_name: unlockModal.session.session_name,
                    reason: unlockModal.reason.trim(),
                    unlocked_by: 'Super Admin HQ'
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert(`✅ Emergency Unlock Successful!\n\n${data.message}`);
                setUnlockModal({ isOpen: false, school: null, session: null, reason: '', isSubmitting: false });
                fetchSessionLocks();
            } else {
                alert(`❌ Unlock Failed: ${data.error || 'Server error'}`);
                setUnlockModal(prev => ({ ...prev, isSubmitting: false }));
            }
        } catch (err) {
            alert("Network error processing emergency unlock: " + err.message);
            setUnlockModal(prev => ({ ...prev, isSubmitting: false }));
        }
    };

    const fetchAcademicSessions = async () => {
        setIsLoadingSessions(true);
        try {
            const res = await fetch('https://cfac.in/api/academic-sessions');
            if (res.ok) {
                const data = await res.json();
                setSessionsList(data);
            }
        } catch (e) {
            console.error("Failed to fetch sessions:", e);
        } finally {
            setIsLoadingSessions(false);
        }
    };

    const fetchSchoolsMaster = async () => {
        try {
            const res = await fetch('https://cfac.in/api/schools');
            if (res.ok) {
                const data = await res.json();
                setSchoolsList(data);
            }
        } catch (e) {}
    };

    const fetchCourseProgressions = async () => {
        setIsLoadingProgressions(true);
        try {
            const res = await fetch('https://cfac.in/api/system/course-progressions');
            if (res.ok) {
                const data = await res.json();
                setProgressionsList(data.rules || []);
                if (data.streams && data.streams.length > 0) setAvailableStreams(data.streams);
                if (data.courses && data.courses.length > 0) setAvailableCourses(data.courses);
            }
        } catch (e) {
            console.error("Failed to load progressions:", e);
        } finally {
            setIsLoadingProgressions(false);
        }
    };

    const handleSaveProgression = async (e) => {
        e.preventDefault();
        if (!progressionForm.current_course) {
            alert("Please select a Source Course.");
            return;
        }
        if (!progressionForm.is_graduation && !progressionForm.next_course) {
            alert("Please select a Target Course, or mark this as a Graduation stage.");
            return;
        }
        setIsSavingProgression(true);
        try {
            const res = await fetch('https://cfac.in/api/system/course-progressions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(progressionForm)
            });
            const data = await res.json();
            if (res.ok) {
                alert(data.message || "Progression rule saved!");
                setShowProgressionModal(false);
                fetchCourseProgressions();
            } else {
                alert("Error: " + (data.error || "Failed to save progression rule"));
            }
        } catch (e) {
            alert("Network error saving progression rule.");
        } finally {
            setIsSavingProgression(false);
        }
    };

    const handleDeleteProgression = async (id, courseName) => {
        if (!window.confirm("Delete progression rule for " + courseName + "?")) return;
        try {
            const res = await fetch('https://cfac.in/api/system/course-progressions/' + id, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchCourseProgressions();
            } else {
                alert("Failed to delete progression rule");
            }
        } catch (e) {
            alert("Network error deleting rule");
        }
    };

    const handleSeedDefaultProgressions = async () => {
        if (!window.confirm("Restore official CFAC standard course progression rules? This will configure Beginner-I through 7th Year, FAD, and ACCDC progressions with graduation stages.")) return;
        try {
            const res = await fetch('https://cfac.in/api/system/course-progressions/seed-defaults', {
                method: 'POST'
            });
            const data = await res.json();
            if (res.ok) {
                alert("Success: " + data.message);
                fetchCourseProgressions();
            } else {
                alert("Error: " + data.error);
            }
        } catch (e) {
            alert("Network error restoring default rules");
        }
    };

    const openAddProgressionModal = () => {
        setEditingProgressionId(null);
        setProgressionForm({
            stream_name: selectedProgressionStream !== 'ALL' ? selectedProgressionStream : 'Art & Craft',
            current_course: availableCourses[0] || 'Beginner-I',
            next_course: availableCourses[1] || 'Beginner-II',
            is_graduation: false,
            sort_order: progressionsList.length + 1
        });
        setShowProgressionModal(true);
    };

    const openEditProgressionModal = (rule) => {
        setEditingProgressionId(rule.id);
        setProgressionForm({
            stream_name: rule.stream_name || 'Art & Craft',
            current_course: rule.current_course,
            next_course: rule.next_course || '',
            is_graduation: rule.is_graduation === 1 || rule.is_graduation === true || rule.next_course === 'Graduated',
            sort_order: rule.sort_order || 0
        });
        setShowProgressionModal(true);
    };

    const handleCreateSession = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch('https://cfac.in/api/academic-sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newSessionForm)
            });
            const data = await res.json();
            if (res.ok) {
                alert("Academic Session created successfully!");
                setShowNewSessionModal(false);
                fetchAcademicSessions();
            } else {
                alert("Error: " + (data.error || "Failed to create session"));
            }
        } catch (e) {
            alert("Network error creating session");
        }
    };

    const handleGenerateAdvanceFees = async (e) => {
        e.preventDefault();
        if (!window.confirm("Generate advance fees for Session " + advanceFeeForm.session_name + " for active students?")) return;
        setIsGeneratingAdvance(true);
        try {
            const res = await fetch('https://cfac.in/api/sessions/generate-advance-fees', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...advanceFeeForm,
                    school_code: selectedSchoolFilter
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert("Success: " + data.message);
                setShowAdvanceFeeModal(false);
            } else {
                alert("Error: " + (data.error || "Failed to generate fees"));
            }
        } catch (e) {
            alert("Network error generating advance fees");
        } finally {
            setIsGeneratingAdvance(false);
        }
    };

    const loadPromotionTriage = async () => {
        setIsLoadingTriage(true);
        try {
            const res = await fetch("https://cfac.in/api/system/promotion-triage?session=" + encodeURIComponent(currentSession) + "&school_code=" + encodeURIComponent(selectedSchoolFilter));
            if (res.ok) {
                const data = await res.json();
                setTriageData(data);
            } else {
                alert("Failed to load promotion triage.");
            }
        } catch (e) {
            alert("Network error loading triage.");
        } finally {
            setIsLoadingTriage(false);
        }
    };

    const handleDetainStudent = async (student) => {
        if (!window.confirm("Retain " + student.name + " in " + student.current_grade + " for Session " + nextSession + " (Repeat Year)?")) return;
        try {
            const res = await fetch('https://cfac.in/api/system/detain-student', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: student.id,
                    session: currentSession,
                    remarks: 'Detained based on examination result.'
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert("Success: " + data.message);
                loadPromotionTriage();
            } else {
                alert("Error: " + data.error);
            }
        } catch (e) {
            alert("Network error");
        }
    };

    const openGraceModal = (student) => {
        setGraceModalStudent(student);
        setGraceReason('Medical Grounds / Verified Illness');
        setGraceRemarks('');
        setGraceTargetGrade(student.next_grade || availableCourses[0] || '1st Year');
    };

    const handleConfirmGracePromotion = async (e) => {
        if (e) e.preventDefault();
        if (!graceModalStudent) return;
        setIsSubmittingGrace(true);
        try {
            const res = await fetch('https://cfac.in/api/system/manual-promote', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    student_id: graceModalStudent.id,
                    session: currentSession,
                    target_session: nextSession,
                    force_grace: true,
                    grace_reason: graceReason,
                    grace_remarks: graceRemarks,
                    target_grade: graceTargetGrade || graceModalStudent.next_grade
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert(`✅ ${data.message}`);
                setGraceModalStudent(null);
                loadPromotionTriage();
            } else {
                alert(`❌ Error: ${data.error || 'Failed to promote'}`);
            }
        } catch (err) {
            alert("Network Error during grace promotion: " + err.message);
        } finally {
            setIsSubmittingGrace(false);
        }
    };

    const handleRolloverNonExamees = async () => {
        const isSingleSchool = selectedSchoolFilter && selectedSchoolFilter !== 'ALL';
        const schoolLabel = isSingleSchool ? `School [${selectedSchoolFilter}]` : 'ALL Schools Nationally';
        const count = triageData.counts.non_examees || 0;

        if (count === 0) {
            alert("No non-examinee students found in this scope.");
            return;
        }

        if (!window.confirm(`Rollover ${count} non-examinee students of ${schoolLabel} into Session ${nextSession}? They will remain enrolled in their current class grade.`)) return;

        setIsRollingOver(true);
        try {
            const res = await fetch('https://cfac.in/api/system/rollover-non-examees', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    current_session: currentSession,
                    next_session: nextSession,
                    school_code: isSingleSchool ? selectedSchoolFilter : 'ALL'
                })
            });
            const data = await res.json();
            if (res.ok) {
                alert(`✅ ${data.message}`);
                loadPromotionTriage();
            } else {
                alert(`❌ Error: ${data.error || 'Failed to rollover non-examinees'}`);
            }
        } catch (e) {
            alert("Network error: " + e.message);
        } finally {
            setIsRollingOver(false);
        }
    };

    // Telemetry Counter Animation
    useEffect(() => {
        if (activeTab === 'telemetry' && targetUsage > 0) {
            setDisplayedUsage(0);
            let startTimestamp = null;
            const duration = 1500;
            let rafId = null;

            const step = (timestamp) => {
                if (!startTimestamp) startTimestamp = timestamp;
                const progress = Math.min((timestamp - startTimestamp) / duration, 1);
                const easeOut = 1 - Math.pow(1 - progress, 3);
                setDisplayedUsage(Math.floor(easeOut * targetUsage));
                if (progress < 1) {
                    rafId = window.requestAnimationFrame(step);
                }
            };

            rafId = window.requestAnimationFrame(step);
            return () => {
                if (rafId) window.cancelAnimationFrame(rafId);
            };
        }
    }, [activeTab, targetUsage]);

    // --- CSV LOGIC ---
    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        setCsvFile(file);

        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                const text = event.target.result;
                const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
                const rows = normalizedText.split('\n');

                const headers = rows[0].split(',').map(h => h.trim());
                const data = [];

                const courseMapping = {
                    "BEGINNER-I": "Beginner-I",
                    "BEGINNER-II": "Beginner-II",
                    "PRIMARY I": "Primary I",
                    "PRIMARY II": "Primary II",
                    "PRIMARY III": "Primary III",
                    "1ST YEAR": "1st Year",
                    "2ND YEAR": "2nd Year",
                    "3RD YEAR": "3rd Year",
                    "4TH YEAR": "4th Year",
                    "5TH YEAR": "5th Year",
                    "6TH YEAR": "6th Year",
                    "7TH YEAR": "7th Year",
                    "CCDC - 1ST YEAR": "ACCDC I",
                    "CCDC - 2ND YEAR": "ACCDC II",
                    "FAC - 1ST YEAR": "FAD I",
                    "FAC - 2ND YEAR": "FAD II",
                    "FAC - 3RD YEAR": "FAD III",
                    "FAC - 4TH YEAR": "FAD IV"
                };

                for (let i = 1; i < rows.length; i++) {
                    if (!rows[i].trim()) continue;

                    const rowData = rows[i].split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
                    const parsedRow = {};

                    headers.forEach((header, index) => {
                        const cleanHeader = header.trim().toLowerCase().replace(/ /g, '_');
                        let val = rowData[index] ? rowData[index].trim() : '';

                        if (val.startsWith('"') && val.endsWith('"')) {
                            val = val.substring(1, val.length - 1).trim();
                        }
                        val = val.replace(/""/g, '"');

                        if (cleanHeader === 'class_grade') {
                            const upperVal = val.toUpperCase();
                            if (courseMapping[upperVal]) {
                                val = courseMapping[upperVal];
                            } else {
                                val = val.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
                            }
                        }

                        parsedRow[cleanHeader] = val;
                    });
                    data.push(parsedRow);
                }
                setParsedData(data);
                setUploadProgress({ current: 0, total: data.length });
                setUploadStatus(`Found ${data.length.toLocaleString('en-IN')} records ready for processing.`);
            };
            reader.readAsText(file);
        }
    };

    const downloadSampleCSV = () => {
        if (uploadType === 'students') {
            const headers = "Name,Email,School Code,Class Grade,Stream,Contact Phone,Gender,DOB,Father Name,Mother Name,Father Occupation,Mother Occupation,Address\n";
            const sampleData = "Ankan Das,ankan@example.com,AKN-101,1st Year,Fine Arts,9876543210,Male,15-08-2005,Ramesh Das,Sunita Das,Business,Teacher,123 Main Street Dharmanagar\n";
            const blob = new Blob([headers + sampleData], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'Sample_Students_Format.csv'; a.click(); window.URL.revokeObjectURL(url);
        } else if (uploadType === 'schools') {
            const headers = "Name,Code,City,State,Principal Name,Contact Email,Contact Phone,Payment Mode,UPI ID\n";
            const sampleData = "Ankan Neer Art School,AKN-101,Dharmanagar,Tripura,Mr. Principal,admin@school.com,9876543210,UPI,school@upi\n";
            const blob = new Blob([headers + sampleData], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'Sample_Schools_Format.csv'; a.click(); window.URL.revokeObjectURL(url);
        }
    };

    const executeMigration = async () => {
        if (parsedData.length === 0) return;
        setIsUploading(true);
        setUploadProgress({ current: 0, total: parsedData.length });
        setUploadStatus(`Processing 0 / ${parsedData.length}...`);
        let successCount = 0;
        let errorCount = 0;

        // Update UI every N rows so large CSV imports stay smooth
        const updateStep = parsedData.length > 200 ? 10 : 1;

        for (let i = 0; i < parsedData.length; i++) {
            const item = parsedData[i];
            const formData = new FormData();
            try {
                if (uploadType === 'students') {
                    const payload = { ...item };
                    if (!payload.registration_no || payload.registration_no === '') {
                        const schoolCode = payload.school_code || 'CFAC';
                        payload.registration_no = `${schoolCode}-${Math.floor(10000 + Math.random() * 90000)}`;
                    }
                    if (!payload.password || payload.password === '') payload.password = Math.random().toString(36).slice(-6);
                    if (payload.dob) {
                        let standardizedDob = payload.dob.replace(/\//g, '-');
                        if (standardizedDob.includes('-')) {
                            const parts = standardizedDob.split('-');
                            if (parts.length === 3 && parts[2].length === 4) {
                                const day = parts[0].padStart(2, '0');
                                const month = parts[1].padStart(2, '0');
                                payload.dob = `${parts[2]}-${month}-${day}`;
                            } else if (parts.length === 3 && parts[0].length === 4) {
                                const month = parts[1].padStart(2, '0');
                                const day = parts[2].padStart(2, '0');
                                payload.dob = `${parts[0]}-${month}-${day}`;
                            }
                        }
                    }

                    Object.entries(payload).forEach(([key, value]) => {
                        if (value !== undefined && value !== null && value !== '') formData.append(key, value);
                    });

                    const res = await fetch('https://cfac.in/api/students', { method: 'POST', body: formData });
                    if (!res.ok) throw new Error('Failed to save student');

                    if (sendWelcomeEmails && payload.email && payload.email !== '') {
                        await fetch('https://cfac.in/api/email/welcome-student', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                email: payload.email,
                                name: payload.name,
                                registration_no: payload.registration_no,
                                password: payload.password,
                                school_code: payload.school_code
                            })
                        }).catch(() => console.error('Email failed'));
                    }
                    successCount++;
                } else if (uploadType === 'schools') {
                    Object.entries(item).forEach(([key, value]) => { if (value) formData.append(key, value); });
                    const res = await fetch('https://cfac.in/api/schools', { method: 'POST', body: formData });
                    if (!res.ok) throw new Error('Failed to save school');
                    successCount++;
                }
            } catch (error) {
                errorCount++;
            }

            if ((i + 1) % updateStep === 0 || i === parsedData.length - 1) {
                setUploadProgress({ current: i + 1, total: parsedData.length });
                setUploadStatus(`Processing ${i + 1} / ${parsedData.length}...`);
            }
        }
        setUploadStatus(`Migration Complete! Successfully added: ${successCount}. Errors: ${errorCount}.`);
        setIsUploading(false);
        if (errorCount === 0) {
            setParsedData([]);
            setCsvFile(null);
            const inputEl = document.getElementById('csv-upload-input');
            if (inputEl) inputEl.value = '';
        }
    };

    // --- PROMOTION LOGIC (SELECTIVE BULK & INDIVIDUAL) ---
    const executePromotion = async () => {
        const targetIds = selectedEligibleIds;
        if (targetIds.length === 0) {
            alert("Please select at least one student to promote using the checkboxes.");
            return;
        }

        const isSingleSchool = selectedSchoolFilter && selectedSchoolFilter !== 'ALL';
        const schoolLabel = isSingleSchool ? `School [${selectedSchoolFilter}]` : 'ALL Schools Nationally';

        if (!window.confirm(`CONFIRMATION: Promote ${targetIds.length} selected student(s) of ${schoolLabel} from Session ${currentSession} to ${nextSession}?`)) return;

        setIsPromoting(true);
        setPromotionLog(`Initializing selective promotion engine...\nSelected: ${targetIds.length} student(s)\nScope: ${schoolLabel}\nProcessing academic records, progression matrix, and fee schedules...`);

        try {
            const res = await fetch('https://cfac.in/api/system/promote-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    current_session: currentSession,
                    next_session: nextSession,
                    promote_only_passed: true,
                    school_code: isSingleSchool ? selectedSchoolFilter : 'ALL',
                    auto_generate_fees: true,
                    selected_student_ids: targetIds
                })
            });
            const data = await res.json();
            if (res.ok) {
                setPromotionLog(data.log || `✅ Successfully promoted ${data.promoted_count || 0} students!`);
                await loadPromotionTriage();
                fetchSkippedStudents();
                setTriageSubTab('promoted_history');
            } else {
                setPromotionLog(`❌ Error: ${data.error || 'Server rejected the request.'}`);
            }
        } catch (error) {
            setPromotionLog(`❌ Network Error: ${error.message}`);
        } finally {
            setIsPromoting(false);
        }
    };

    const promoteSingleStudent = async (student) => {
        const confirmMsg = `CONFIRMATION: Promote ${student.name} (${student.registration_no}) from ${student.current_grade} to ${student.next_grade} for Session ${nextSession}?`;
        if (!window.confirm(confirmMsg)) return;

        setIsPromoting(true);
        setPromotionLog(`Promoting individual student: ${student.name} [${student.registration_no}]...\nAdvancing: ${student.current_grade} ➔ ${student.next_grade}\nEstablishing ${nextSession} academic records and fee schedules...`);

        try {
            const res = await fetch('https://cfac.in/api/system/promote-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    current_session: currentSession,
                    next_session: nextSession,
                    promote_only_passed: true,
                    school_code: student.school_code || (selectedSchoolFilter !== 'ALL' ? selectedSchoolFilter : 'ALL'),
                    auto_generate_fees: true,
                    selected_student_ids: [student.id]
                })
            });
            const data = await res.json();
            if (res.ok) {
                setPromotionLog(data.log || `✅ Successfully promoted ${student.name}!`);
                await loadPromotionTriage();
                fetchSkippedStudents();
                setTriageSubTab('promoted_history');
            } else {
                setPromotionLog(`❌ Error: ${data.error || 'Server rejected the request.'}`);
            }
        } catch (error) {
            setPromotionLog(`❌ Network Error: ${error.message}`);
        } finally {
            setIsPromoting(false);
        }
    };

    const fetchSkippedStudents = async () => {
        setIsLoadingSkipped(true);
        try {
            const res = await fetch(`https://cfac.in/api/system/skipped-students?session=${currentSession}`);
            if (res.ok) setSkippedStudents(await res.json());
        } catch (e) {
            alert("Failed to fetch unpromoted students.");
        } finally {
            setIsLoadingSkipped(false);
        }
    };

    const handleManualPromote = (student) => {
        openGraceModal(student);
    };

    // --- MEMOIZED PERFORMANCE-SAFE DATA SLICES ---
    const activeTriageList = useMemo(() => {
        const rawList = triageData[triageSubTab] || [];
        const q = triageSearch.trim().toLowerCase();
        if (!q) return rawList;
        return rawList.filter((st) =>
            (st.name && st.name.toLowerCase().includes(q)) ||
            (st.registration_no && st.registration_no.toLowerCase().includes(q)) ||
            (st.school_code && st.school_code.toLowerCase().includes(q)) ||
            (st.current_grade && st.current_grade.toLowerCase().includes(q)) ||
            (st.previous_grade && st.previous_grade.toLowerCase().includes(q)) ||
            (st.promoted_to_grade && st.promoted_to_grade.toLowerCase().includes(q))
        );
    }, [triageData, triageSubTab, triageSearch]);

    const triageTotalPages = Math.max(1, Math.ceil(activeTriageList.length / triagePageSize));
    const paginatedTriageRows = useMemo(() => {
        const start = (triagePage - 1) * triagePageSize;
        return activeTriageList.slice(start, start + triagePageSize);
    }, [activeTriageList, triagePage, triagePageSize]);

    const filteredProgressions = useMemo(() => {
        const q = progressionSearch.toLowerCase().trim();
        return progressionsList.filter((rule) => {
            const matchesStream = selectedProgressionStream === 'ALL' || rule.stream_name === selectedProgressionStream;
            const isGrad = rule.is_graduation === 1 || rule.is_graduation === true || rule.next_course === 'Graduated';
            const matchesType = progressionTypeFilter === 'ALL' ||
                (progressionTypeFilter === 'GRADUATION' && isGrad) ||
                (progressionTypeFilter === 'PROMOTION' && !isGrad);
            const matchesQ = !q ||
                (rule.stream_name && rule.stream_name.toLowerCase().includes(q)) ||
                (rule.current_course && rule.current_course.toLowerCase().includes(q)) ||
                (rule.next_course && rule.next_course.toLowerCase().includes(q));
            return matchesStream && matchesType && matchesQ;
        });
    }, [progressionsList, selectedProgressionStream, progressionTypeFilter, progressionSearch]);

    const progressionTotalPages = Math.max(1, Math.ceil(filteredProgressions.length / progressionPageSize));
    const paginatedProgressions = useMemo(() => {
        const start = (progressionPage - 1) * progressionPageSize;
        return filteredProgressions.slice(start, start + progressionPageSize);
    }, [filteredProgressions, progressionPage, progressionPageSize]);

    const progressionStats = useMemo(() => {
        const total = progressionsList.length;
        const gradCount = progressionsList.filter(p => p.is_graduation === 1 || p.is_graduation === true || p.next_course === 'Graduated').length;
        const streamCount = new Set(progressionsList.map(p => p.stream_name)).size;
        return { total, gradCount, promoCount: total - gradCount, streamCount };
    }, [progressionsList]);

    // Helper for Triage Row status badge & action buttons (reused by desktop table & mobile cards)
    const filteredLockSchools = useMemo(() => {
        if (!locksData.schools) return [];
        return locksData.schools.filter(sch => {
            if (locksSearch.trim()) {
                const q = locksSearch.toLowerCase();
                const matchName = sch.school_name.toLowerCase().includes(q);
                const matchCode = sch.school_code.toLowerCase().includes(q);
                const matchCity = (sch.city || '').toLowerCase().includes(q);
                if (!matchName && !matchCode && !matchCity) return false;
            }

            if (locksFilterStatus === 'LOCKED' && !sch.has_locked_session) return false;
            if (locksFilterStatus === 'OPEN' && sch.has_locked_session) return false;

            if (locksFilterSession !== 'ALL') {
                const sess = sch.sessions.find(s => s.session_name === locksFilterSession);
                if (!sess) return false;
                if (locksFilterStatus === 'LOCKED' && !sess.is_locked) return false;
                if (locksFilterStatus === 'OPEN' && sess.is_locked) return false;
            }

            return true;
        });
    }, [locksData, locksSearch, locksFilterStatus, locksFilterSession]);

    const renderTriageStatus = (st) => {
        if (triageSubTab === 'promoted_history') {
            const isGrad = st.promotion_status === 'Graduated';
            const dateStr = st.promoted_at ? new Date(st.promoted_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'Session Record';
            return (
                <div className="min-w-0">
                    <span className={`font-bold text-xs inline-flex items-center gap-1 ${isGrad ? 'text-purple-700' : 'text-emerald-700'}`}>
                        {isGrad ? '🎓 Certified Graduate' : '✅ Promoted to ' + (st.promoted_to_grade || st.next_grade)}
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">{dateStr}</span>
                </div>
            );
        }
        if (triageSubTab === 'pending_exams') {
            return (
                <div className="min-w-0">
                    <span className="text-blue-700 font-bold text-xs block">⏳ Board Finals Pending</span>
                    {st.reason && <span className="text-[11px] text-slate-500 block mt-0.5 break-words leading-snug">{st.reason}</span>}
                </div>
            );
        }
        if (triageSubTab === 'non_examees') {
            return (
                <div className="min-w-0">
                    <span className="text-slate-700 font-bold text-xs inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                        Non-Board Candidate
                    </span>
                    <span className="text-[11px] text-slate-400 block mt-0.5">Class enrolled only</span>
                </div>
            );
        }
        if (triageSubTab === 'eligible') {
            return (
                <span className="text-emerald-700 font-bold text-xs inline-flex items-center gap-1">
                    ✔ {st.result_status} ({st.percentage ? `${st.percentage}%` : 'Passed'})
                </span>
            );
        }
        if (triageSubTab === 'failed') {
            return <span className="text-red-600 font-bold text-xs">❌ Failed Examination</span>;
        }
        return (
            <span className="text-amber-700 font-bold text-xs break-words leading-snug block">
                ⚠️ {st.reason || 'Absent'}
            </span>
        );
    };

    const renderTriageAdvanceBadge = (st) => {
        if (triageSubTab === 'promoted_history') {
            return (
                <span className="inline-block bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    Completed
                </span>
            );
        }
        if (triageSubTab === 'absent') return <span className="text-slate-400 text-xs">—</span>;
        if (triageSubTab === 'failed') {
            return st.advance_fee_paid
                ? <span className="inline-block bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Reallocate</span>
                : <span className="text-slate-400 text-xs">No Advance</span>;
        }
        if (st.advance_fee_paid) {
            return (
                <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full ${triageSubTab === 'non_examees' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                    Advance Paid
                </span>
            );
        }
        return <span className="text-slate-400 text-xs">Standard</span>;
    };

    const renderTriageActions = (st) => {
        if (triageSubTab === 'promoted_history') {
            return (
                <a
                    href={`/dashboard/students/${st.student_id || st.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-emerald-700 bg-slate-100 hover:bg-slate-200 font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                >
                    View Profile ➔
                </a>
            );
        }
        if (triageSubTab === 'pending_exams') {
            return (
                <button
                    type="button"
                    onClick={() => openGraceModal(st)}
                    className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                >
                    Review &amp; Grace
                </button>
            );
        }
        if (triageSubTab === 'non_examees') {
            return (
                <button
                    type="button"
                    onClick={() => {
                        setGraceModalStudent(st);
                        setGraceReason('Non-Board Foundation Progression');
                        setGraceRemarks('Approved non-board foundation course advancement');
                        setGraceTargetGrade(st.next_grade || '1st Year');
                    }}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                >
                    Manual Progress
                </button>
            );
        }
        if (triageSubTab === 'eligible') {
            return (
                <button
                    type="button"
                    onClick={() => promoteSingleStudent(st)}
                    disabled={isPromoting}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs shadow-xs transition-all active:scale-95 disabled:opacity-50 inline-flex items-center gap-1 shrink-0"
                    title={`Promote only ${st.name}`}
                >
                    <span>⚡</span> Promote
                </button>
            );
        }
        if (triageSubTab === 'failed') {
            return (
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button
                        type="button"
                        onClick={() => handleDetainStudent(st)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                    >
                        Detain
                    </button>
                    <button
                        type="button"
                        onClick={() => openGraceModal(st)}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                    >
                        Grace
                    </button>
                </div>
            );
        }
        return (
            <button
                type="button"
                onClick={() => openGraceModal(st)}
                className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold px-2.5 py-1.5 rounded-lg text-xs transition-colors"
            >
                Review
            </button>
        );
    };

    return (
        <div className="w-full p-0 m-0 space-y-5 animate-fade-in font-sans">
            {/* TOP HERO & TAB BAR */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-5 sm:p-6 rounded-2xl shadow-lg relative overflow-hidden border border-slate-800 space-y-4">
                {/* Background accent glow */}
                <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

                {/* Hero Header Section */}
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-blue-500/15 text-blue-400 border border-blue-500/25 mb-1.5">
                            <span>⚙️</span>
                            <span>Super Admin Controls</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                            System Operations
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1">
                            Centralized master control for bulk data migrations, academic session progression, institution session security, and AI telemetry.
                        </p>
                    </div>
                </div>

                {/* Operations Navigation Tab Bar */}
                <div className="relative z-10">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setActiveTab('migration')}
                            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 border ${
                                activeTab === 'migration'
                                    ? 'bg-blue-600 text-white shadow-md border-blue-500'
                                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700/60'
                            }`}
                        >
                            <span>📥</span>
                            <span>Data Migration</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('promotion')}
                            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 border ${
                                activeTab === 'promotion'
                                    ? 'bg-emerald-600 text-white shadow-md border-emerald-500'
                                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700/60'
                            }`}
                        >
                            <span>🎓</span>
                            <span>Yearly Promotion</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('progression')}
                            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all inline-flex items-center justify-center gap-1.5 border ${
                                activeTab === 'progression'
                                    ? 'bg-indigo-600 text-white shadow-md border-indigo-500'
                                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700/60'
                            }`}
                        >
                            <span>🎯</span>
                            <span>Progression Rules</span>
                            <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full tabular-nums ${
                                activeTab === 'progression' ? 'bg-indigo-700 text-white' : 'bg-slate-700 text-slate-200'
                            }`}>
                                {progressionsList.length}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => { setActiveTab('session-locks'); fetchSessionLocks(); }}
                            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all inline-flex items-center justify-center gap-1.5 border ${
                                activeTab === 'session-locks'
                                    ? 'bg-amber-600 text-white shadow-md border-amber-500'
                                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700/60'
                            }`}
                        >
                            <span>🔒</span>
                            <span>Session Locks & Emergency Access</span>
                            {locksData.total_locked_schools > 0 && (
                                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full tabular-nums ${
                                    activeTab === 'session-locks' ? 'bg-amber-800 text-white' : 'bg-red-500 text-white'
                                }`}>
                                    {locksData.total_locked_schools}
                                </span>
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('telemetry')}
                            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 border ${
                                activeTab === 'telemetry'
                                    ? 'bg-purple-600 text-white shadow-md border-purple-500'
                                    : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700 hover:text-white border-slate-700/60'
                            }`}
                        >
                            <span>📊</span>
                            <span>AI Telemetry</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* --- TAB 1: CSV BULK MIGRATION --- */}
            {activeTab === 'migration' && (
                <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2.5">
                            <span>📤</span> Bulk CSV Import
                        </h2>
                        <button
                            type="button"
                            onClick={downloadSampleCSV}
                            className="self-start sm:self-auto text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5 transition-colors bg-emerald-50 hover:bg-emerald-100 px-3 py-2 rounded-xl border border-emerald-200/80 active:scale-95"
                        >
                            <span>📥</span> Download Sample CSV Format
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                        <div>
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                                1. Select Target Table
                            </label>
                            <select
                                value={uploadType}
                                onChange={(e) => setUploadType(e.target.value)}
                                className="w-full p-3 border border-slate-200 bg-slate-50 rounded-xl font-semibold text-sm text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                                <option value="students">Students Database</option>
                                <option value="schools">Schools Database</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                                2. Upload CSV File
                            </label>
                            <input
                                id="csv-upload-input"
                                type="file"
                                accept=".csv"
                                onChange={handleFileUpload}
                                className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl font-semibold text-xs sm:text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200 cursor-pointer outline-none"
                            />
                        </div>
                    </div>

                    <div className="bg-blue-50/60 border border-blue-100 p-4 rounded-xl flex justify-between items-center gap-4">
                        <div>
                            <h4 className="font-bold text-slate-800 text-sm">Send Welcome Emails</h4>
                            <p className="text-xs text-slate-500 mt-0.5">Automatically dispatch login credentials to imported students.</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                            <input
                                type="checkbox"
                                checked={sendWelcomeEmails}
                                onChange={() => setSendWelcomeEmails(!sendWelcomeEmails)}
                                className="sr-only peer"
                            />
                            <div className="w-12 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
                        </label>
                    </div>

                    <div className="pt-4 border-t border-slate-100 space-y-4">
                        {uploadStatus && (
                            <div className="bg-blue-50 p-3.5 rounded-xl border border-blue-100 space-y-2">
                                <p className="text-xs sm:text-sm font-bold text-blue-700 text-center">{uploadStatus}</p>
                                {isUploading && uploadProgress.total > 0 && (
                                    <div className="w-full bg-blue-200/70 rounded-full h-2 overflow-hidden">
                                        <div
                                            className="bg-blue-600 h-full transition-all duration-150"
                                            style={{ width: `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%` }}
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                        <div className="flex justify-center">
                            <button
                                type="button"
                                onClick={executeMigration}
                                disabled={isUploading || parsedData.length === 0}
                                className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3.5 rounded-xl shadow-md transition-all text-sm sm:text-base disabled:opacity-50 w-full sm:w-auto active:scale-[0.99]"
                            >
                                {isUploading ? 'Executing Bulk Import...' : 'Start Secure Upload'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* --- TAB 2: ACADEMIC SESSIONS & PROMOTION ARCHITECTURE --- */}
            {activeTab === 'promotion' && (
                <div className="space-y-5">
                    {/* Progression Matrix Quick Banner */}
                    <div className="bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 rounded-2xl p-4 sm:p-5 text-white flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm border border-indigo-500/30">
                        <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2">
                                <span>🎯</span>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">
                                    Curriculum Transformation Matrix
                                </span>
                            </div>
                            <h3 className="text-base sm:text-lg font-extrabold text-white">
                                Course Progression &amp; Graduation Setup
                            </h3>
                            <p className="text-xs text-indigo-200/90 leading-relaxed">
                                Configure which courses transform into higher grades during promotion and establish terminal graduation stages. Currently {progressionsList.length} rules active.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setActiveTab('progression')}
                            className="w-full md:w-auto px-4 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white font-bold rounded-xl text-xs shadow-sm transition-all whitespace-nowrap active:scale-95 flex items-center justify-center gap-2 shrink-0"
                        >
                            <span>Configure Progression Rules</span>
                            <span>➔</span>
                        </button>
                    </div>

                    {/* Block 1: Academic Sessions & Advance Calendar Manager */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-5">
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
                            <div>
                                <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2.5">
                                    <span>🗓️</span> Academic Sessions &amp; Calendars
                                </h2>
                                <p className="text-xs font-medium text-slate-500 mt-0.5">
                                    Manage multi-year academic cycles, activate advance sessions, and open advance fee collections.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                                <button
                                    type="button"
                                    onClick={() => setShowAdvanceFeeModal(true)}
                                    className="flex-1 lg:flex-none bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold px-3.5 py-2 rounded-xl text-xs transition-all inline-flex items-center justify-center gap-1.5"
                                >
                                    <span>⚡</span> Generate Advance Fees
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowNewSessionModal(true)}
                                    className="flex-1 lg:flex-none bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-2 rounded-xl text-xs transition-all inline-flex items-center justify-center gap-1.5 shadow-xs"
                                >
                                    <span>+</span> Create New Session
                                </button>
                            </div>
                        </div>

                        {/* Sessions Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                            {sessionsList.map((s) => (
                                <div
                                    key={s.session_name}
                                    className={`p-4 rounded-xl border transition-all ${
                                        s.status === 'Active'
                                            ? 'bg-emerald-50/40 border-emerald-300 ring-1 ring-emerald-500/20'
                                            : s.status === 'Upcoming'
                                            ? 'bg-blue-50/40 border-blue-200'
                                            : 'bg-slate-50 border-slate-200'
                                    }`}
                                >
                                    <div className="flex justify-between items-start gap-2 mb-2">
                                        <span className="font-extrabold text-sm text-slate-900 leading-snug">
                                            {s.display_name || `Session ${s.session_name}`}
                                        </span>
                                        <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                                            s.status === 'Active'
                                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                                : s.status === 'Upcoming'
                                                ? 'bg-blue-100 text-blue-800 border-blue-200'
                                                : 'bg-amber-100 text-amber-800 border-amber-200'
                                        }`}>
                                            {s.status}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 font-medium mb-3">
                                        {s.start_date ? s.start_date.substring(0, 10) : 'N/A'} to {s.end_date ? s.end_date.substring(0, 10) : 'N/A'}
                                    </p>
                                    <div className="flex items-center justify-between pt-2.5 border-t border-slate-200/60 text-xs">
                                        <span className="font-mono text-[11px] text-slate-400">ID: #{s.id}</span>
                                        {s.is_current === 1 ? (
                                            <span className="text-emerald-700 font-bold text-xs">✔ System Current</span>
                                        ) : (
                                            <span className="text-slate-400 font-medium text-xs">Secondary</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {sessionsList.length === 0 && !isLoadingSessions && (
                                <div className="md:col-span-3 p-6 text-center text-slate-400 font-semibold text-xs bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                    No sessions defined yet. Default {currentYear} session active.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Block 2: One-Click Academic Promotion Center & Triage */}
                    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-5">
                        <div>
                            <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2.5">
                                <span>🚀</span> One-Click Academic Promotion Engine
                            </h2>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">
                                Safely advances passed students, generates next-session tuition fees, preserves historical records, and triages failed/absent students.
                            </p>
                        </div>

                        {/* Controls */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Source Session</label>
                                <input
                                    type="text"
                                    value={currentSession}
                                    onChange={(e) => setCurrentSession(e.target.value)}
                                    className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl font-semibold focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Target Session</label>
                                <input
                                    type="text"
                                    value={nextSession}
                                    onChange={(e) => setNextSession(e.target.value)}
                                    className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl font-semibold focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Target School</label>
                                <select
                                    value={selectedSchoolFilter}
                                    onChange={(e) => setSelectedSchoolFilter(e.target.value)}
                                    className="w-full p-2.5 border border-slate-200 bg-slate-50 rounded-xl font-semibold focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                                >
                                    <option value="ALL">All Schools (National Bulk)</option>
                                    {schoolsList.map((sch) => (
                                        <option key={sch.code} value={sch.code}>{sch.name} ({sch.code})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-end">
                                <button
                                    type="button"
                                    onClick={loadPromotionTriage}
                                    disabled={isLoadingTriage}
                                    className="w-full bg-slate-900 hover:bg-black text-white font-bold p-2.5 rounded-xl shadow-xs transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    {isLoadingTriage ? 'Scanning Results...' : '🔍 Load Triage Roster'}
                                </button>
                            </div>
                        </div>

                        {/* Triage Summary Metrics */}
                        {triageData.counts.total_students > 0 && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setTriageSubTab('pending_exams')}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        triageSubTab === 'pending_exams'
                                            ? 'bg-blue-50 border-blue-400 ring-2 ring-blue-500/20'
                                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-1 mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 leading-tight">⏳ Finals Pending</span>
                                        <span className="text-xl font-black text-blue-700 tabular-nums">{triageData.counts.pending_exams || 0}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-snug">Waiting on board finals</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTriageSubTab('eligible')}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        triageSubTab === 'eligible'
                                            ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-500/20'
                                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-1 mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 leading-tight">🟢 Eligible</span>
                                        <span className="text-xl font-black text-emerald-700 tabular-nums">{triageData.counts.eligible}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-snug">Completed &amp; passed</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTriageSubTab('failed')}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        triageSubTab === 'failed'
                                            ? 'bg-red-50 border-red-400 ring-2 ring-red-500/20'
                                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-1 mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-red-800 leading-tight">🔴 Failed</span>
                                        <span className="text-xl font-black text-red-700 tabular-nums">{triageData.counts.failed}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-snug">Retain or grant grace</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTriageSubTab('absent')}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        triageSubTab === 'absent'
                                            ? 'bg-amber-50 border-amber-400 ring-2 ring-amber-500/20'
                                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-1 mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 leading-tight">🟡 Absent</span>
                                        <span className="text-xl font-black text-amber-700 tabular-nums">{triageData.counts.absent}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-snug">Unsubmitted marks</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTriageSubTab('non_examees')}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        triageSubTab === 'non_examees'
                                            ? 'bg-slate-100 border-slate-400 ring-2 ring-slate-400/20'
                                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-1 mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700 leading-tight">⚪ Non-Exam</span>
                                        <span className="text-xl font-black text-slate-800 tabular-nums">{triageData.counts.non_examees || 0}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-snug">Class enrolled only</p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setTriageSubTab('promoted_history')}
                                    className={`p-3.5 rounded-xl border text-left transition-all ${
                                        triageSubTab === 'promoted_history'
                                            ? 'bg-purple-50 border-purple-400 ring-2 ring-purple-500/20'
                                            : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="flex justify-between items-center gap-1 mb-1">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-800 leading-tight">🎉 Promoted History</span>
                                        <span className="text-xl font-black text-purple-700 tabular-nums">{triageData.counts.promoted || 0}</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 leading-snug">Official promotion log</p>
                                </button>
                            </div>
                        )}

                        {/* Execute Master Promotion Button */}
                        {triageData.counts.eligible > 0 && triageSubTab === 'eligible' && (
                            <div className="bg-emerald-50/80 border border-emerald-200 p-4 sm:p-5 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-2xs">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h4 className="font-extrabold text-emerald-900 text-sm sm:text-base flex items-center gap-2">
                                            <span>⚡</span> {selectedEligibleIds.length} of {triageData.counts.eligible.toLocaleString('en-IN')} Students Selected for Promotion
                                        </h4>
                                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-300">
                                            Selective Control Active
                                        </span>
                                    </div>
                                    <p className="text-xs text-emerald-700 mt-1 max-w-2xl leading-relaxed">
                                        Select exactly who to promote using the checkboxes below, or promote any student individually. Unchecked students will remain untouched.
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0">
                                    <button
                                        type="button"
                                        onClick={toggleSelectAllEligible}
                                        className="px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-emerald-300 text-emerald-900 font-bold rounded-xl text-xs transition-all shadow-2xs shrink-0"
                                    >
                                        {selectedEligibleIds.length === (triageData.eligible || []).length ? 'Deselect All' : `Select All (${triageData.counts.eligible})`}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={executePromotion}
                                        disabled={isPromoting || selectedEligibleIds.length === 0}
                                        className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-xs transition-all text-xs sm:text-sm whitespace-nowrap active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                                    >
                                        {isPromoting
                                            ? 'Promoting...'
                                            : selectedEligibleIds.length === 0
                                            ? 'Select Students Below'
                                            : `Promote ${selectedEligibleIds.length} Selected Student${selectedEligibleIds.length > 1 ? 's' : ''}`}
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* Non-Examinee Rollover Action Banner */}
                        {triageSubTab === 'non_examees' && (triageData.counts.non_examees || 0) > 0 && (
                            <div className="bg-slate-50 border border-slate-200 p-4 sm:p-5 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <h4 className="font-extrabold text-slate-800 text-sm sm:text-base flex items-center gap-2">
                                        <span>⚪</span> {(triageData.counts.non_examees || 0).toLocaleString('en-IN')} Non-Examinee Students
                                    </h4>
                                    <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                                        Excluded from automatic exam promotion. Roll them over into Session {nextSession} (retaining their current grade) or use Manual Progress below.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleRolloverNonExamees}
                                    disabled={isRollingOver}
                                    className="w-full md:w-auto bg-slate-900 hover:bg-black text-white font-bold px-5 py-3 rounded-xl shadow-xs transition-all text-xs whitespace-nowrap active:scale-95 disabled:opacity-50 shrink-0"
                                >
                                    {isRollingOver ? 'Rolling Over...' : `🔄 Rollover All to ${nextSession}`}
                                </button>
                            </div>
                        )}

                        {/* Promoted History Action Banner */}
                        {triageSubTab === 'promoted_history' && (
                            <div className="bg-purple-50/80 border border-purple-200 p-4 sm:p-5 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <h4 className="font-extrabold text-purple-900 text-sm sm:text-base flex items-center gap-2">
                                        <span>🎉</span> {(triageData.counts.promoted || 0).toLocaleString('en-IN')} Students Successfully Promoted from Session {currentSession}
                                    </h4>
                                    <p className="text-xs text-purple-700 mt-1 max-w-2xl leading-relaxed">
                                        These students have successfully advanced to their next grade or graduated. Official marks, percentage, and audit timestamps are locked in the national registry archive.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 bg-purple-100 text-purple-800 font-black text-xs px-3 py-1.5 rounded-lg border border-purple-200 shrink-0">
                                    <span className="w-2 h-2 rounded-full bg-purple-600" />
                                    Official Audit Archive
                                </span>
                            </div>
                        )}

                        {promotionLog && (
                            <div className="bg-slate-900 text-emerald-400 p-4 rounded-xl font-mono text-xs text-left shadow-inner border border-slate-800 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                                {promotionLog}
                            </div>
                        )}

                        {/* Triage Roster Search + Paginated Non-Sliding Table */}
                        {triageData.counts.total_students > 0 && (
                            <div className="space-y-3">
                                {/* Filter & Page Size Bar */}
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-50/90 p-3 rounded-xl border border-slate-200/80">
                                    <div className="relative flex-1 max-w-md">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                                        <input
                                            type="text"
                                            placeholder="Filter by student name, reg no., school, or grade..."
                                            value={triageSearch}
                                            onChange={(e) => setTriageSearch(e.target.value)}
                                            className="w-full pl-8 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none"
                                        />
                                        {triageSearch && (
                                            <button
                                                type="button"
                                                onClick={() => setTriageSearch('')}
                                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                                            >
                                                ✕
                                            </button>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-500">
                                        <span className="font-semibold tabular-nums">
                                            Showing {activeTriageList.length === 0 ? 0 : (triagePage - 1) * triagePageSize + 1}–{Math.min(triagePage * triagePageSize, activeTriageList.length)} of {activeTriageList.length.toLocaleString('en-IN')}
                                        </span>
                                        <select
                                            value={triagePageSize}
                                            onChange={(e) => setTriagePageSize(Number(e.target.value))}
                                            className="py-1.5 px-2.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 outline-none"
                                        >
                                            <option value={25}>25 / page</option>
                                            <option value={50}>50 / page</option>
                                            <option value={100}>100 / page</option>
                                        </select>
                                    </div>
                                </div>

                                {/* DESKTOP FIXED-FIT TABLE (NO HORIZONTAL SLIDING) */}
                                <div className="hidden md:block rounded-xl border border-slate-200 overflow-hidden bg-white">
                                    <table className="w-full table-fixed text-left text-xs lg:text-sm">
                                        <thead className="bg-slate-50 border-b border-slate-200">
                                            <tr>
                                                {triageSubTab === 'eligible' && (
                                                    <th className="w-[5%] p-3 text-center">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedEligibleIds.length > 0 && selectedEligibleIds.length === (triageData.eligible || []).length}
                                                            onChange={toggleSelectAllEligible}
                                                            className="w-4 h-4 rounded text-emerald-600 accent-emerald-600 cursor-pointer"
                                                            title="Select / Deselect All Eligible"
                                                        />
                                                    </th>
                                                )}
                                                <th className={`${triageSubTab === 'eligible' ? 'w-[24%]' : 'w-[26%]'} p-3 font-bold text-slate-500 uppercase tracking-wider text-[10px]`}>Student Info</th>
                                                <th className={`${triageSubTab === 'eligible' ? 'w-[20%]' : 'w-[22%]'} p-3 font-bold text-slate-500 uppercase tracking-wider text-[10px]`}>Progression</th>
                                                <th className={`${triageSubTab === 'eligible' ? 'w-[23%]' : 'w-[24%]'} p-3 font-bold text-slate-500 uppercase tracking-wider text-[10px]`}>Academic Result</th>
                                                <th className="w-[12%] p-3 font-bold text-slate-500 uppercase tracking-wider text-[10px]">Advance Fee</th>
                                                <th className="w-[16%] p-3 font-bold text-slate-500 uppercase tracking-wider text-[10px] text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {paginatedTriageRows.length === 0 ? (
                                                <tr>
                                                    <td colSpan={triageSubTab === 'eligible' ? 6 : 5} className="p-8 text-center text-xs text-slate-400 font-semibold">
                                                        No students match this filter.
                                                    </td>
                                                </tr>
                                            ) : (
                                                paginatedTriageRows.map((st) => (
                                                    <tr key={st.id} className={`transition-colors align-middle ${triageSubTab === 'eligible' && selectedEligibleIds.includes(st.id) ? 'bg-emerald-50/40 hover:bg-emerald-50/70' : 'hover:bg-slate-50/70'}`}>
                                                        {triageSubTab === 'eligible' && (
                                                            <td className="p-3 text-center">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={selectedEligibleIds.includes(st.id)}
                                                                    onChange={() => toggleSelectEligible(st.id)}
                                                                    className="w-4 h-4 rounded text-emerald-600 accent-emerald-600 cursor-pointer"
                                                                    title={`Select ${st.name}`}
                                                                />
                                                            </td>
                                                        )}
                                                        <td className="p-3">
                                                            <p className="font-bold text-slate-900 truncate" title={st.name}>{st.name}</p>
                                                            <p className="font-mono text-[10px] font-semibold text-slate-500 mt-0.5 truncate">
                                                                {st.registration_no} • {st.school_code}
                                                            </p>
                                                        </td>
                                                        <td className="p-3">
                                                            {triageSubTab === 'promoted_history' ? (
                                                                <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
                                                                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">{st.previous_grade || st.current_grade}</span>
                                                                    <span className="text-slate-400">➔</span>
                                                                    <span className="bg-purple-100 text-purple-800 px-1.5 py-0.5 rounded">
                                                                        {st.promoted_to_grade || st.next_grade}
                                                                    </span>
                                                                </div>
                                                            ) : triageSubTab === 'pending_exams' || triageSubTab === 'eligible' ? (
                                                                <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
                                                                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">{st.current_grade}</span>
                                                                    <span className="text-slate-400">➔</span>
                                                                    <span className={`px-1.5 py-0.5 rounded ${triageSubTab === 'eligible' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                                                        {st.next_grade}
                                                                    </span>
                                                                </div>
                                                            ) : triageSubTab === 'failed' ? (
                                                                <span className="inline-block bg-red-100 text-red-800 font-bold text-[11px] px-2 py-0.5 rounded">
                                                                    {st.current_grade} (Retain)
                                                                </span>
                                                            ) : (
                                                                <span className="inline-block bg-slate-100 text-slate-700 font-bold text-[11px] px-2 py-0.5 rounded">
                                                                    {st.current_grade}
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="p-3">{renderTriageStatus(st)}</td>
                                                        <td className="p-3">{renderTriageAdvanceBadge(st)}</td>
                                                        <td className="p-3 text-right">{renderTriageActions(st)}</td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {/* MOBILE STACKED CARDS (ZERO HORIZONTAL SLIDING) */}
                                <div className="md:hidden space-y-2.5">
                                    {paginatedTriageRows.length === 0 ? (
                                        <div className="p-6 text-center text-xs text-slate-400 font-semibold bg-slate-50 rounded-xl border border-slate-200">
                                            No students match this filter.
                                        </div>
                                    ) : (
                                        paginatedTriageRows.map((st) => (
                                            <div key={st.id} className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5 shadow-2xs">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        {triageSubTab === 'eligible' && (
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedEligibleIds.includes(st.id)}
                                                                onChange={() => toggleSelectEligible(st.id)}
                                                                className="w-4 h-4 rounded text-emerald-600 accent-emerald-600 cursor-pointer shrink-0"
                                                                title={`Select ${st.name}`}
                                                            />
                                                        )}
                                                        <div className="min-w-0">
                                                            <p className="font-bold text-sm text-slate-900 truncate">{st.name}</p>
                                                            <p className="font-mono text-[11px] text-slate-500 truncate">{st.registration_no} • {st.school_code}</p>
                                                        </div>
                                                    </div>
                                                    <div className="shrink-0">{renderTriageAdvanceBadge(st)}</div>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                                    {triageSubTab === 'promoted_history' ? (
                                                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
                                                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded">{st.previous_grade || st.current_grade}</span>
                                                            <span className="text-slate-400">➔</span>
                                                            <span className="bg-purple-100 text-purple-800 px-2 py-0.5 rounded">
                                                                {st.promoted_to_grade || st.next_grade}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <span className="bg-slate-100 text-slate-700 font-semibold px-2 py-0.5 rounded">{st.current_grade}</span>
                                                            {(triageSubTab === 'pending_exams' || triageSubTab === 'eligible') && st.next_grade && (
                                                                <>
                                                                    <span className="text-slate-400">➔</span>
                                                                    <span className={`font-bold px-2 py-0.5 rounded ${triageSubTab === 'eligible' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                                                        {st.next_grade}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                                <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                                                    <div className="min-w-0 flex-1">{renderTriageStatus(st)}</div>
                                                    <div className="shrink-0">{renderTriageActions(st)}</div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>

                                {/* Pagination Footer */}
                                {triageTotalPages > 1 && (
                                    <div className="flex items-center justify-between gap-2 pt-1">
                                        <button
                                            type="button"
                                            disabled={triagePage <= 1}
                                            onClick={() => setTriagePage((p) => Math.max(1, p - 1))}
                                            className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
                                        >
                                            ← Previous
                                        </button>
                                        <span className="text-xs font-bold text-slate-500 tabular-nums">
                                            Page {triagePage} of {triageTotalPages}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={triagePage >= triageTotalPages}
                                            onClick={() => setTriagePage((p) => Math.min(triageTotalPages, p + 1))}
                                            className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
                                        >
                                            Next →
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* MODAL: SUPER ADMIN GRACE & MANUAL REVIEW */}
                    {graceModalStudent && (
                        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs animate-in fade-in">
                            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                    <div>
                                        <h3 className="text-lg font-extrabold text-slate-800 flex items-center gap-2">
                                            <span>⚖️</span> Authorize Grace Promotion
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">Super Admin Exception with Documented Audit Trail</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setGraceModalStudent(null)}
                                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center text-sm font-bold"
                                    >
                                        ✕
                                    </button>
                                </div>

                                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                                    <div className="flex justify-between items-start gap-2">
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-slate-900 text-sm truncate">{graceModalStudent.name}</h4>
                                            <p className="font-mono text-xs text-slate-500 truncate">{graceModalStudent.registration_no} • {graceModalStudent.school_code}</p>
                                        </div>
                                        <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                                            {graceModalStudent.stream || 'Art & Craft'}
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs pt-2 border-t border-slate-200/70">
                                        <span className="text-slate-500">Current:</span>
                                        <span className="font-bold text-slate-800">{graceModalStudent.current_grade}</span>
                                        <span className="text-slate-400">➔</span>
                                        <span className="text-slate-500">Target:</span>
                                        <span className="font-bold text-emerald-700">{graceTargetGrade || graceModalStudent.next_grade}</span>
                                    </div>
                                    {graceModalStudent.reason && (
                                        <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
                                            ⚠️ Status: {graceModalStudent.reason}
                                        </div>
                                    )}
                                </div>

                                <form onSubmit={handleConfirmGracePromotion} className="space-y-3.5">
                                    <div>
                                        <label htmlFor="grace-target-grade-select" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                            Promote To Class / Grade
                                        </label>
                                        <select
                                            id="grace-target-grade-select"
                                            value={graceTargetGrade}
                                            onChange={(e) => setGraceTargetGrade(e.target.value)}
                                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                        >
                                            {availableCourses.map((c) => (
                                                <option key={c} value={c}>{c}</option>
                                            ))}
                                            <option value="Graduated">🎓 Graduated (Alumni Archive)</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="grace-reason-select" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                            Official Justification Category
                                        </label>
                                        <select
                                            id="grace-reason-select"
                                            value={graceReason}
                                            onChange={(e) => setGraceReason(e.target.value)}
                                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                        >
                                            <option value="Non-Board Foundation Progression">Non-Board Foundation / Hobby Progression</option>
                                            <option value="Medical Grounds / Verified Illness">Medical Grounds / Verified Illness</option>
                                            <option value="Academic Council Exemption / Special Review">Academic Council Exemption / Special Review</option>
                                            <option value="Mid-Session Transfer / Course Equivalency">Mid-Session Transfer / Course Equivalency</option>
                                            <option value="Technical Marks Submission Error">Technical Marks Submission Error</option>
                                            <option value="Special Super Admin Discretionary Order">Special Super Admin Discretionary Order</option>
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="grace-remarks-textarea" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                            Documented Audit Remarks (Permanent Record)
                                        </label>
                                        <textarea
                                            id="grace-remarks-textarea"
                                            rows={3}
                                            required
                                            placeholder="e.g. Approved by Academic Board. Medical certificate verified."
                                            value={graceRemarks}
                                            onChange={(e) => setGraceRemarks(e.target.value)}
                                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                        />
                                    </div>

                                    <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-3 border-t border-slate-100">
                                        <button
                                            type="button"
                                            onClick={() => setGraceModalStudent(null)}
                                            className="px-4 py-2.5 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 text-xs"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={isSubmittingGrace}
                                            className="px-5 py-2.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white text-xs shadow-xs disabled:opacity-50"
                                        >
                                            {isSubmittingGrace ? 'Authorizing...' : '⚖️ Authorize Grace Promotion'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* MODAL: CREATE NEW ACADEMIC SESSION */}
                    {showNewSessionModal && (
                        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs animate-in fade-in">
                            <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200">
                                <div className="flex items-center justify-between mb-1">
                                    <h3 className="text-lg font-extrabold text-slate-800">Create Academic Session</h3>
                                    <button type="button" onClick={() => setShowNewSessionModal(false)} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 text-sm font-bold">✕</button>
                                </div>
                                <p className="text-xs text-slate-500 mb-4">Define the next session in advance for early admissions and billing.</p>
                                <form onSubmit={handleCreateSession} className="space-y-3.5">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Session Year / Code</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. 2027"
                                            required
                                            value={newSessionForm.session_name}
                                            onChange={(e) => setNewSessionForm({ ...newSessionForm, session_name: e.target.value, display_name: "Academic Session " + e.target.value })}
                                            className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Display Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={newSessionForm.display_name}
                                            onChange={(e) => setNewSessionForm({ ...newSessionForm, display_name: e.target.value })}
                                            className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Start Date</label>
                                            <input
                                                type="date"
                                                required
                                                value={newSessionForm.start_date}
                                                onChange={(e) => setNewSessionForm({ ...newSessionForm, start_date: e.target.value })}
                                                className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-xs outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">End Date</label>
                                            <input
                                                type="date"
                                                required
                                                value={newSessionForm.end_date}
                                                onChange={(e) => setNewSessionForm({ ...newSessionForm, end_date: e.target.value })}
                                                className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-xs outline-none"
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Initial Status</label>
                                        <select
                                            value={newSessionForm.status}
                                            onChange={(e) => setNewSessionForm({ ...newSessionForm, status: e.target.value })}
                                            className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-sm outline-none"
                                        >
                                            <option value="Upcoming">Upcoming (Advance Open)</option>
                                            <option value="Active">Active</option>
                                            <option value="Archived">Archived</option>
                                        </select>
                                    </div>
                                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                        <button type="button" onClick={() => setShowNewSessionModal(false)} className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 text-xs">Cancel</button>
                                        <button type="submit" className="px-4 py-2 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white text-xs shadow-xs">Create Session</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}

                    {/* MODAL: GENERATE ADVANCE FEES */}
                    {showAdvanceFeeModal && (
                        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs animate-in fade-in">
                            <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200">
                                <div className="flex items-center justify-between mb-1">
                                    <h3 className="text-lg font-extrabold text-slate-800">⚡ Generate Advance Fees</h3>
                                    <button type="button" onClick={() => setShowAdvanceFeeModal(false)} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 text-sm font-bold">✕</button>
                                </div>
                                <p className="text-xs text-slate-500 mb-4">Generate advance session/admission invoices for parents starting early payments.</p>
                                <form onSubmit={handleGenerateAdvanceFees} className="space-y-3.5">
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Target Session</label>
                                        <input
                                            type="text"
                                            required
                                            value={advanceFeeForm.session_name}
                                            onChange={(e) => setAdvanceFeeForm({ ...advanceFeeForm, session_name: e.target.value })}
                                            className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-sm outline-none"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Fee Description / Category</label>
                                        <input
                                            type="text"
                                            required
                                            value={advanceFeeForm.fee_category}
                                            onChange={(e) => setAdvanceFeeForm({ ...advanceFeeForm, fee_category: e.target.value })}
                                            className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-sm outline-none"
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Amount (₹)</label>
                                            <input
                                                type="number"
                                                required
                                                min="1"
                                                value={advanceFeeForm.amount}
                                                onChange={(e) => setAdvanceFeeForm({ ...advanceFeeForm, amount: e.target.value })}
                                                className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-sm outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">Due Date</label>
                                            <input
                                                type="date"
                                                required
                                                value={advanceFeeForm.due_date}
                                                onChange={(e) => setAdvanceFeeForm({ ...advanceFeeForm, due_date: e.target.value })}
                                                className="w-full p-2.5 border border-slate-200 rounded-xl font-semibold text-xs outline-none"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                        <button type="button" onClick={() => setShowAdvanceFeeModal(false)} className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 text-xs">Cancel</button>
                                        <button type="submit" disabled={isGeneratingAdvance} className="px-4 py-2 rounded-xl font-bold bg-amber-600 hover:bg-amber-700 text-white text-xs shadow-xs disabled:opacity-50">
                                            {isGeneratingAdvance ? 'Generating...' : 'Generate Invoices'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* --- TAB 3: COURSE PROGRESSION & GRADUATION MATRIX --- */}
            {activeTab === 'progression' && (
                <div className="space-y-5 animate-fade-in">
                    <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-5">
                        {/* Header */}
                        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                            <div>
                                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 mb-1.5">
                                    Curriculum Architecture
                                </span>
                                <h2 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2">
                                    <span>🎯</span> Course Progression &amp; Graduation Matrix
                                </h2>
                                <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1 max-w-3xl">
                                    Control which course advances to which higher class during yearly promotion, and mark terminal courses as Graduation stages.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                                <button
                                    type="button"
                                    onClick={handleSeedDefaultProgressions}
                                    className="flex-1 lg:flex-none px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-all inline-flex items-center justify-center gap-1.5"
                                >
                                    <span>⚡</span> Restore Presets
                                </button>
                                <button
                                    type="button"
                                    onClick={openAddProgressionModal}
                                    className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-all inline-flex items-center justify-center gap-1.5"
                                >
                                    <span>+</span> Add Rule
                                </button>
                            </div>
                        </div>

                        {/* Top Metrics Strip */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                            <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Total Rules</p>
                                <p className="text-2xl font-black text-indigo-950 mt-1 tabular-nums">{progressionStats.total}</p>
                                <p className="text-[11px] text-indigo-600/80 mt-0.5">Active transitions</p>
                            </div>
                            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-100">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Grade Promotions</p>
                                <p className="text-2xl font-black text-emerald-950 mt-1 tabular-nums">{progressionStats.promoCount}</p>
                                <p className="text-[11px] text-emerald-600/80 mt-0.5">Advancing to next level</p>
                            </div>
                            <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">🎓 Graduations</p>
                                <p className="text-2xl font-black text-amber-950 mt-1 tabular-nums">{progressionStats.gradCount}</p>
                                <p className="text-[11px] text-amber-700/80 mt-0.5">Terminal stages</p>
                            </div>
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Streams Covered</p>
                                <p className="text-2xl font-black text-slate-800 mt-1 tabular-nums">
                                    {progressionStats.streamCount} <span className="text-sm font-semibold text-slate-400">/ {availableStreams.length}</span>
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">Departments configured</p>
                            </div>
                        </div>

                        {/* Filter & Search Bar */}
                        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <select
                                    id="progression-stream-filter"
                                    value={selectedProgressionStream}
                                    onChange={(e) => setSelectedProgressionStream(e.target.value)}
                                    className="flex-1 sm:flex-none min-w-[200px] px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                                >
                                    <option value="ALL">All Streams ({progressionsList.length})</option>
                                    {availableStreams.map((s) => {
                                        const count = progressionsList.filter((p) => p.stream_name === s).length;
                                        return (
                                            <option key={s} value={s}>{s} {count > 0 ? `(${count})` : ''}</option>
                                        );
                                    })}
                                </select>

                                <div className="flex items-center bg-white p-1 rounded-lg border border-slate-200">
                                    <button
                                        type="button"
                                        onClick={() => setProgressionTypeFilter('ALL')}
                                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${progressionTypeFilter === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                                    >
                                        All
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setProgressionTypeFilter('PROMOTION')}
                                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${progressionTypeFilter === 'PROMOTION' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                                    >
                                        ⬆ Promotions
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setProgressionTypeFilter('GRADUATION')}
                                        className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${progressionTypeFilter === 'GRADUATION' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                                    >
                                        🎓 Graduations
                                    </button>
                                </div>
                            </div>

                            <div className="relative w-full lg:w-64">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                                <input
                                    type="text"
                                    placeholder="Search course level..."
                                    value={progressionSearch}
                                    onChange={(e) => setProgressionSearch(e.target.value)}
                                    className="w-full pl-8 pr-8 py-2 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800 placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                                {progressionSearch && (
                                    <button
                                        type="button"
                                        onClick={() => setProgressionSearch('')}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                                    >
                                        ✕
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* DESKTOP FIXED-FIT TABLE (ZERO HORIZONTAL SLIDING) */}
                        <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white">
                            <table className="w-full table-fixed text-left text-xs lg:text-sm">
                                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="w-[17%] p-3">Stream / Dept</th>
                                        <th className="w-[21%] p-3">Current Course</th>
                                        <th className="w-[30%] p-3">Next Stage (Target)</th>
                                        <th className="w-[16%] p-3">Outcome</th>
                                        <th className="w-[16%] p-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {paginatedProgressions.map((rule) => {
                                        const isGrad = rule.is_graduation === 1 || rule.is_graduation === true || rule.next_course === 'Graduated';
                                        return (
                                            <tr key={rule.id} className="hover:bg-slate-50/80 transition-colors align-middle">
                                                <td className="p-3">
                                                    <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 truncate max-w-full">
                                                        {rule.stream_name || 'Art & Craft'}
                                                    </span>
                                                </td>
                                                <td className="p-3">
                                                    <span className="font-bold text-slate-900 break-words">{rule.current_course}</span>
                                                </td>
                                                <td className="p-3">
                                                    <div className="flex items-center gap-1.5 flex-wrap">
                                                        <span className="text-slate-400 font-bold">➔</span>
                                                        {isGrad ? (
                                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 border border-amber-200 text-amber-900">
                                                                🎓 Graduated (Alumni)
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-800">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                                                                {rule.next_course}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="p-3">
                                                    {isGrad ? (
                                                        <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full inline-block">
                                                            Terminal
                                                        </span>
                                                    ) : (
                                                        <span className="text-[11px] font-semibold text-slate-500">Promotion</span>
                                                    )}
                                                </td>
                                                <td className="p-3 text-right">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditProgressionModal(rule)}
                                                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteProgression(rule.id, rule.current_course)}
                                                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {paginatedProgressions.length === 0 && !isLoadingProgressions && (
                                        <tr>
                                            <td colSpan={5} className="p-10 text-center">
                                                <div className="max-w-md mx-auto space-y-2">
                                                    <div className="text-2xl">🎯</div>
                                                    <h4 className="text-sm font-bold text-slate-700">No Progression Rules Found</h4>
                                                    <p className="text-xs text-slate-500">
                                                        {selectedProgressionStream !== 'ALL'
                                                            ? `No rules configured for "${selectedProgressionStream}" yet.`
                                                            : progressionSearch
                                                            ? `No rules matching "${progressionSearch}".`
                                                            : 'Click "Restore Presets" above to load standard CFAC rules.'}
                                                    </p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* MOBILE STACKED CARDS FOR PROGRESSION RULES */}
                        <div className="md:hidden space-y-2.5">
                            {paginatedProgressions.map((rule) => {
                                const isGrad = rule.is_graduation === 1 || rule.is_graduation === true || rule.next_course === 'Graduated';
                                return (
                                    <div key={rule.id} className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
                                                {rule.stream_name || 'Art & Craft'}
                                            </span>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isGrad ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>
                                                {isGrad ? '🎓 Terminal' : 'Promotion'}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-xs">
                                            <span className="font-bold text-slate-900">{rule.current_course}</span>
                                            <span className="text-slate-400">➔</span>
                                            {isGrad ? (
                                                <span className="font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">🎓 Graduated</span>
                                            ) : (
                                                <span className="font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">{rule.next_course}</span>
                                            )}
                                        </div>
                                        <div className="pt-2 border-t border-slate-100 flex justify-end gap-2">
                                            <button type="button" onClick={() => openEditProgressionModal(rule)} className="px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">Edit</button>
                                            <button type="button" onClick={() => handleDeleteProgression(rule.id, rule.current_course)} className="px-3 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">Delete</button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Pagination Footer for Progressions */}
                        {progressionTotalPages > 1 && (
                            <div className="flex items-center justify-between gap-2 pt-1">
                                <button
                                    type="button"
                                    disabled={progressionPage <= 1}
                                    onClick={() => setProgressionPage((p) => Math.max(1, p - 1))}
                                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
                                >
                                    ← Previous
                                </button>
                                <span className="text-xs font-bold text-slate-500 tabular-nums">
                                    Page {progressionPage} of {progressionTotalPages} ({filteredProgressions.length} rules)
                                </span>
                                <button
                                    type="button"
                                    disabled={progressionPage >= progressionTotalPages}
                                    onClick={() => setProgressionPage((p) => Math.min(progressionTotalPages, p + 1))}
                                    className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-40"
                                >
                                    Next →
                                </button>
                            </div>
                        )}
                    </div>

                    {/* MODAL: ADD / EDIT COURSE PROGRESSION RULE */}
                    {showProgressionModal && (
                        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-3 sm:p-4 backdrop-blur-xs animate-in fade-in">
                            <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                    <div>
                                        <h3 className="text-lg font-extrabold text-slate-800">
                                            {editingProgressionId ? 'Edit Progression Rule' : 'Add Course Progression Rule'}
                                        </h3>
                                        <p className="text-xs text-slate-500 mt-0.5">Define class advancement level or terminal graduation.</p>
                                    </div>
                                    <button type="button" onClick={() => setShowProgressionModal(false)} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 text-sm font-bold">✕</button>
                                </div>

                                <form onSubmit={handleSaveProgression} className="space-y-3.5">
                                    <div>
                                        <label htmlFor="modal-stream-select" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                            Stream / Department
                                        </label>
                                        <select
                                            id="modal-stream-select"
                                            value={progressionForm.stream_name}
                                            onChange={(e) => setProgressionForm({ ...progressionForm, stream_name: e.target.value })}
                                            className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                        >
                                            <option value="ALL">All Streams (Global Rule)</option>
                                            {availableStreams.map((s) => (
                                                <option key={s} value={s}>{s}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label htmlFor="modal-current-course-select" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                            Current Class / Course (Source)
                                        </label>
                                        <div className="space-y-2">
                                            <select
                                                id="modal-current-course-select"
                                                value={progressionForm.current_course}
                                                onChange={(e) => setProgressionForm({ ...progressionForm, current_course: e.target.value })}
                                                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                            >
                                                <option value="">-- Choose Existing Course Level --</option>
                                                {availableCourses.map((c) => (
                                                    <option key={c} value={c}>{c}</option>
                                                ))}
                                            </select>
                                            <input
                                                type="text"
                                                placeholder="Or enter custom course name..."
                                                value={progressionForm.current_course}
                                                onChange={(e) => setProgressionForm({ ...progressionForm, current_course: e.target.value })}
                                                className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">
                                            Outcome Type
                                        </label>
                                        <div className="grid grid-cols-2 gap-2.5">
                                            <button
                                                type="button"
                                                onClick={() => setProgressionForm({ ...progressionForm, is_graduation: false, next_course: progressionForm.next_course === 'Graduated' ? '' : progressionForm.next_course })}
                                                className={`p-3 rounded-xl border text-left transition-all ${
                                                    !progressionForm.is_graduation
                                                        ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-500/15'
                                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <div className="text-xs font-bold text-indigo-900">⬆ Academic Promotion</div>
                                                <p className="text-[10px] text-slate-500 mt-0.5">Advances to next level.</p>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setProgressionForm({ ...progressionForm, is_graduation: true, next_course: 'Graduated' })}
                                                className={`p-3 rounded-xl border text-left transition-all ${
                                                    progressionForm.is_graduation
                                                        ? 'bg-amber-50/70 border-amber-400 ring-2 ring-amber-500/15'
                                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                                }`}
                                            >
                                                <div className="text-xs font-bold text-amber-950">🎓 Terminal Graduation</div>
                                                <p className="text-[10px] text-slate-500 mt-0.5">Completes &amp; archives alumni.</p>
                                            </button>
                                        </div>
                                    </div>

                                    {!progressionForm.is_graduation && (
                                        <div>
                                            <label htmlFor="modal-next-course-select" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block">
                                                Promoted To (Target Course)
                                            </label>
                                            <div className="space-y-2">
                                                <select
                                                    id="modal-next-course-select"
                                                    value={progressionForm.next_course}
                                                    onChange={(e) => setProgressionForm({ ...progressionForm, next_course: e.target.value })}
                                                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                                                >
                                                    <option value="">-- Choose Next Course Level --</option>
                                                    {availableCourses.filter((c) => c !== progressionForm.current_course).map((c) => (
                                                        <option key={c} value={c}>{c}</option>
                                                    ))}
                                                </select>
                                                <input
                                                    type="text"
                                                    placeholder="Or enter custom next course name..."
                                                    value={progressionForm.next_course}
                                                    onChange={(e) => setProgressionForm({ ...progressionForm, next_course: e.target.value })}
                                                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">Live Preview</p>
                                        <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
                                            <span className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-800">
                                                {progressionForm.current_course || 'Source Course'}
                                            </span>
                                            <span className="text-slate-400">➔</span>
                                            {progressionForm.is_graduation ? (
                                                <span className="px-2.5 py-1 bg-amber-100 border border-amber-300 text-amber-900 rounded-lg">
                                                    🎓 Graduated &amp; Alumni Archive
                                                </span>
                                            ) : (
                                                <span className="px-2.5 py-1 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-lg">
                                                    {progressionForm.next_course || 'Target Course'}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                        <button type="button" onClick={() => setShowProgressionModal(false)} className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 text-xs">Cancel</button>
                                        <button type="submit" disabled={isSavingProgression} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 hover:bg-indigo-700 text-white text-xs shadow-xs disabled:opacity-50">
                                            {isSavingProgression ? 'Saving...' : 'Save Rule'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* --- TAB 4: AI TELEMETRY --- */}
            {activeTab === 'telemetry' && (
                <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-5 animate-fade-in">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                            <h2 className="text-lg sm:text-xl font-black text-slate-800 flex items-center gap-2.5">
                                <span>🤖</span> Translation API Telemetry
                            </h2>
                            <p className="text-xs sm:text-sm font-medium text-slate-500 mt-0.5">
                                Enterprise curriculum localization metrics &amp; live server load.
                            </p>
                        </div>
                        <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Systems Operational
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-2 bg-slate-50 border border-slate-200 p-5 sm:p-6 rounded-2xl flex flex-col justify-between">
                            <div className="flex flex-wrap justify-between items-end gap-2 mb-4">
                                <div>
                                    <h4 className="font-bold text-slate-400 text-[11px] uppercase tracking-wider mb-1">Total Character Usage</h4>
                                    <p className="text-2xl sm:text-4xl font-black text-purple-600 tabular-nums">
                                        {displayedUsage.toLocaleString()}{' '}
                                        <span className="text-base sm:text-lg text-slate-400 font-bold">/ {AI_LIMIT.toLocaleString()}</span>
                                    </p>
                                </div>
                                <span className="text-2xl font-black text-slate-300 tabular-nums">
                                    {((displayedUsage / AI_LIMIT) * 100).toFixed(1)}%
                                </span>
                            </div>

                            <div className="w-full bg-slate-200 rounded-full h-3.5 mb-4 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-75 ${displayedUsage >= 140000000 ? 'bg-orange-500' : 'bg-purple-600'}`}
                                    style={{ width: `${Math.min((displayedUsage / AI_LIMIT) * 100, 100)}%` }}
                                />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                                <span className="text-purple-600">⚡ Base Limit: 95,000,000</span>
                                <span className="text-emerald-600 tabular-nums">+ Live DB Translated: {realCharAdded.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-800 relative overflow-hidden flex flex-col justify-between shadow-md">
                            <div className="relative z-10">
                                <h4 className="font-bold text-slate-400 text-[10px] uppercase tracking-wider mb-3">🌐 Processing Node</h4>
                                <p className="text-white font-mono text-base font-bold mb-1">neural-mt-v4.1</p>
                                <p className="text-emerald-400 font-mono text-xs">Latency: 124ms</p>
                            </div>
                            <div className="relative z-10 mt-6 pt-4 border-t border-slate-800">
                                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Last DB Translation Sync</p>
                                <p className="text-slate-200 text-xs font-semibold">{lastSyncDate}</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-purple-50/60 border border-purple-100 p-4 rounded-xl flex items-start gap-3">
                        <div className="bg-white p-2.5 rounded-xl shadow-2xs border border-purple-100 shrink-0">
                            <span className="text-lg">🛡️</span>
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800 text-sm">Automated Real-Time Tracking</h4>
                            <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                                Live character usage is synced directly with the central database.{' '}
                                <span className="text-purple-700 font-semibold">To continue translation once the capacity is reached, please increase the character limit.</span>
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* --- TAB 5: ACADEMIC SESSION LOCKS & EMERGENCY ACCESS --- */}
            {activeTab === 'session-locks' && (
                <div className="space-y-5 animate-fade-in">
                    {/* Header Banner */}
                    <div className="bg-gradient-to-r from-amber-900 via-slate-900 to-slate-900 rounded-2xl p-5 sm:p-6 text-white shadow-md border border-amber-800/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full">
                                    HQ Security Command
                                </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                                Academic Session Security &amp; Emergency Access
                            </h2>
                            <p className="text-amber-200/80 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
                                Audit institution session finalization states. Perform authorized emergency unlocks when schools need write access restored for corrections or late reconciliations.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={fetchSessionLocks}
                            disabled={isLoadingLocks}
                            className="bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-all border border-white/20 shrink-0 inline-flex items-center gap-2"
                        >
                            <span className={isLoadingLocks ? "animate-spin" : ""}>🔄</span>
                            <span>Refresh Live Status</span>
                        </button>
                    </div>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Total Affiliate Schools</span>
                            <p className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                                {locksData.total_schools || 0}
                            </p>
                            <span className="text-xs text-slate-500 font-medium mt-1 block">Registered in CFAC System</span>
                        </div>

                        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-amber-200 shadow-xs bg-gradient-to-br from-amber-50/50 to-white">
                            <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block mb-1">Schools With Locked Sessions</span>
                            <p className="text-2xl sm:text-3xl font-black text-amber-600 tabular-nums">
                                {locksData.total_locked_schools || 0}
                            </p>
                            <span className="text-xs text-amber-700 font-medium mt-1 block">Read-Only Preservation Active</span>
                        </div>

                        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Fully Open Schools</span>
                            <p className="text-2xl sm:text-3xl font-black text-emerald-600 tabular-nums">
                                {Math.max(0, (locksData.total_schools || 0) - (locksData.total_locked_schools || 0))}
                            </p>
                            <span className="text-xs text-slate-500 font-medium mt-1 block">Unrestricted Operational Write Mode</span>
                        </div>

                        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">HQ Emergency Override</span>
                            <p className="text-xs font-bold text-slate-700 mt-2">
                                Every emergency unlock requires an authorization reason and is permanently recorded in the system audit trail.
                            </p>
                        </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
                        <div className="relative flex-1">
                            <input
                                type="text"
                                value={locksSearch}
                                onChange={(e) => setLocksSearch(e.target.value)}
                                placeholder="Search by school name, code (e.g. AKN-101), or city..."
                                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-100 transition-all"
                            />
                            <span className="absolute left-3 top-3 text-slate-400 text-xs">🔍</span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {/* Status Filter */}
                            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                                <button
                                    type="button"
                                    onClick={() => setLocksFilterStatus('ALL')}
                                    className={`px-3 py-1.5 rounded-lg transition-all ${locksFilterStatus === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                                >
                                    All Schools
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLocksFilterStatus('LOCKED')}
                                    className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 ${locksFilterStatus === 'LOCKED' ? 'bg-amber-600 text-white shadow-xs' : 'text-amber-800 hover:text-amber-950'}`}
                                >
                                    <span>🔒 Locked Only</span>
                                    {locksData.total_locked_schools > 0 && (
                                        <span className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${locksFilterStatus === 'LOCKED' ? 'bg-amber-800 text-white' : 'bg-amber-200 text-amber-900'}`}
                                        >
                                            {locksData.total_locked_schools}
                                        </span>
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLocksFilterStatus('OPEN')}
                                    className={`px-3 py-1.5 rounded-lg transition-all ${locksFilterStatus === 'OPEN' ? 'bg-emerald-600 text-white shadow-xs' : 'text-emerald-800 hover:text-emerald-950'}`}
                                >
                                    🔓 Open Only
                                </button>
                            </div>

                            {/* Session Filter */}
                            <select
                                value={locksFilterSession}
                                onChange={(e) => setLocksFilterSession(e.target.value)}
                                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-amber-500"
                            >
                                <option value="ALL">All Academic Sessions</option>
                                <option value="2026">Session 2026</option>
                                <option value="2027">Session 2027</option>
                            </select>
                        </div>
                    </div>

                    {/* School Cards / Roster */}
                    {isLoadingLocks ? (
                        <div className="bg-white rounded-2xl p-12 text-center text-slate-500 font-bold border border-slate-200 animate-pulse">
                            Loading institution session states...
                        </div>
                    ) : filteredLockSchools.length === 0 ? (
                        <div className="bg-white rounded-2xl p-12 text-center text-slate-400 font-semibold border border-slate-200">
                            No institutions found matching your filter criteria.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredLockSchools.map((sch) => (
                                <div
                                    key={sch.school_id}
                                    className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all shadow-xs ${
                                        sch.has_locked_session ? 'border-amber-300 bg-gradient-to-r from-amber-50/20 to-white' : 'border-slate-200'
                                    }`}
                                >
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                        {/* School Info */}
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="font-black text-slate-900 text-sm sm:text-base truncate">
                                                    {sch.school_name}
                                                </h3>
                                                <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                                                    {sch.school_code}
                                                </span>
                                                {sch.has_locked_session ? (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full border border-amber-200">
                                                        <span>🔒</span> Contains Locked Session
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                                                        <span>✓</span> All Sessions Open
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500 mt-1">
                                                {sch.city ? `${sch.city}, ${sch.state || ''}` : (sch.state || 'India')} • Phone: {sch.contact_phone || 'N/A'} • Email: {sch.contact_email || 'N/A'}
                                            </p>
                                        </div>

                                        {/* Sessions Status & Action Column */}
                                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                                            {sch.sessions.map((sess) => (
                                                <div
                                                    key={sess.session_name}
                                                    className={`px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                                                        sess.is_locked
                                                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                                                            : 'bg-slate-50 border-slate-200 text-slate-700'
                                                    }`}
                                                >
                                                    <div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="font-bold">
                                                                Session {sess.session_name}
                                                            </span>
                                                            {sess.is_locked ? (
                                                                <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-200/70 px-1.5 py-0.2 rounded">
                                                                    Locked
                                                                </span>
                                                            ) : (
                                                                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded">
                                                                    Open
                                                                </span>
                                                            )}
                                                        </div>
                                                        {sess.is_locked && sess.locked_at && (
                                                            <p className="text-[10px] text-amber-800/80 mt-0.5">
                                                                Locked {new Date(sess.locked_at).toLocaleDateString('en-IN', {day:'2-digit', month:'short', year:'numeric'})}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {sess.is_locked && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setUnlockModal({
                                                                isOpen: true,
                                                                school: sch,
                                                                session: sess,
                                                                reason: '',
                                                                isSubmitting: false
                                                            })}
                                                            className="px-3 py-1.5 bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white font-extrabold text-[11px] rounded-lg shadow-xs transition-transform active:scale-95 inline-flex items-center gap-1.5 shrink-0"
                                                        >
                                                            <span>⚡</span>
                                                            <span>Emergency Unlock</span>
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* EMERGENCY UNLOCK CONFIRMATION MODAL */}
                    {unlockModal.isOpen && unlockModal.school && unlockModal.session && (
                        <div className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
                            <div className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-4">
                                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-lg">
                                            ⚡
                                        </div>
                                        <div>
                                            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                                                Emergency Session Unlock
                                            </h3>
                                            <p className="text-xs font-semibold text-slate-500">
                                                Super Admin Authorization Override
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setUnlockModal({ isOpen: false, school: null, session: null, reason: '', isSubmitting: false })}
                                        className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center font-bold"
                                    >
                                        ✕
                                    </button>
                                </div>

                                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 font-medium">Institution:</span>
                                        <strong className="font-bold text-slate-900">{unlockModal.school.school_name} ({unlockModal.school.school_code})</strong>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500 font-medium">Session to Unlock:</span>
                                        <strong className="font-bold text-amber-700">Academic Session {unlockModal.session.session_name}</strong>
                                    </div>
                                    {unlockModal.session.locked_by && (
                                        <div className="flex justify-between">
                                            <span className="text-slate-500 font-medium">Originally Locked By:</span>
                                            <span className="text-slate-700 font-medium">{unlockModal.session.locked_by}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-red-900 text-xs leading-relaxed">
                                    ⚠️ <b>Operational Impact:</b> Unlocking will immediately remove the read-only restriction for this school. The school administration will regain the ability to enroll students, adjust fee masters, enter board exam marks, and modify payment records for Session {unlockModal.session.session_name}.
                                </div>

                                <form onSubmit={handleEmergencyUnlock} className="space-y-3.5">
                                    <div>
                                        <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block mb-1">
                                            Authorization Reason (Mandatory for Audit Trail)
                                        </label>
                                        <textarea
                                            required
                                            rows={3}
                                            value={unlockModal.reason}
                                            onChange={(e) => setUnlockModal({ ...unlockModal, reason: e.target.value })}
                                            placeholder="e.g. Principal requested emergency unlock for late board exam marks entry and fee reconciliation."
                                            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 outline-none focus:bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-100 leading-relaxed resize-none"
                                        />
                                    </div>

                                    <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                                        <span>Authorized Agent: <b>Super Admin HQ</b></span>
                                        <span>Action Logged: <b>Yes (admin_logs)</b></span>
                                    </div>

                                    <div className="flex gap-2.5 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setUnlockModal({ isOpen: false, school: null, session: null, reason: '', isSubmitting: false })}
                                            className="flex-1 py-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={unlockModal.isSubmitting || !unlockModal.reason.trim()}
                                            className="flex-1 py-3 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-700 hover:to-amber-700 text-white text-xs font-black shadow-md transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                                        >
                                            {unlockModal.isSubmitting ? (
                                                <>⏳ Unlocking Session...</>
                                            ) : (
                                                <>⚡ Confirm Emergency Unlock</>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}