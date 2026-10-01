=== SCHOOL-PORTAL FRONTEND LOGIC SKELETON ===


==================================================
🎨 FRONTEND DESIGN & UI MANIFESTO
==================================================
> **Note to AI:** This project is a frontend-only portal. 
> Heavy JSX/UI code has been truncated from the files below to save context space.
> When generating new components, match the existing design language.
==================================================


--------------------------------------------------
🖥️ FILE: /app/school-portal/downloads/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolDownloadHub() {
    const [school, setSchool] = useState(null);
    const [authorizedCourses, setAuthorizedCourses] = useState([]);
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); 
    const [showForm, setShowForm] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadData, setUploadData] = useState({
        title: '',
        category: 'Study Material',
        audience: 'All', // NEW: Audience state tracking
    });
    
    const [selectedCourses, setSelectedCourses] = useState(['ALL']);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        loadDashboardData(parsedSchool);
    }, []);

    const getTargets = (n) => {
        try {
            let t = n.target_school || n.target_schools || n.school_code || 'ALL';
            let str = String(t).toUpperCase();
            str = str.replace(/[\[\]"']/g, ''); 
            return str.split(',').map(s => s.trim());
        } catch (e) {
            return ['ALL'];
        }
    };

    const loadDashboardData = async (currentSchool) => {
        try {
            const schoolRes = await fetch(`https://cfac.in/api/schools/code/${currentSchool.code}`);
            if (schoolRes.ok) {
                const liveSchool = await schoolRes.json();
                if (liveSchool && liveSchool.courses_offered) {
                    let raw = liveSchool.courses_offered;
                    while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        try { raw = JSON.parse(raw.join('')); } catch(e) {}
                    }
                    if (Array.isArray(raw)) {
                        setAuthorizedCourses(raw.filter(c => typeof c === 'string' && c.length > 2));
                    }
                }
            }

            const res = await fetch(`https://cfac.in/api/downloads?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedFiles = Array.isArray(data) ? data.filter(file => {
                    const targets = getTargets(file);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                isolatedFiles.sort((a, b) => b.id - a.id);
                setFiles(isolatedFiles);
            }
        } catch (error) {
            console.error("Failed to fetch downloads.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => { setUploadData({ ...uploadData, [e.target.name]: e.target.value }); };
    const handleFileChange = (e) => { setSelectedFile(e.target.files[0]); };

    const toggleCourse = (course) => {
        if (course === 'ALL') {
            setSelectedCourses(['ALL']);
            return;
        }
        
        let newSelection = selectedCourses.filter(c => c !== 'ALL');
        if (newSelection.includes(course)) {
            newSelection = newSelection.filter(c => c !== course);
        } else {
            newSelection.push(course);
        }
        
        if (newSelection.length === 0) newSelection = ['ALL'];
        setSelectedCourses(newSelection);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!selectedFile) {
            alert("Please select a file to upload.");
            return;
        }
        setFormLoading(true);

        const finalTargetCourses = selectedCourses.includes('ALL') ? ['ALL'] : selectedCourses;

        const formData = new FormData();
        formData.append('title', uploadData.title);
        formData.append('category', uploadData.category);
        
        // =========================================================================
        // ADMIN MECHANISM MATCH: Attaching audience to the payload
        // =========================================================================
        formData.append('audience', uploadData.audience); 
        formData.append('publisher', school.name); 
        
        formData.append('target_schools', JSON.stringify([school.code])); 
        formData.append('target_streams', JSON.stringify(['ALL'])); 
        formData.append('target_courses', JSON.stringify(finalTargetCourses)); 
        formData.append('lesson_file', selectedFile); 

        try {
            const res = await fetch('https://cfac.in/api/downloads', {
                method: 'POST',
                body: formData
            });

            if (res.ok) {
                setShowForm(false);
                setUploadData({ title: '', category: 'Study Material', audience: 'All' }); 
                setSelectedCourses(['ALL']);
                setSelectedFile(null);
                loadDashboardData(school);
                setActiveTab('MINE'); 
            } else {
                const errData = await res.text();
                console.error("API Rejected Upload:", errData);
                alert("Failed to upload. The file might be too large or invalid.");
            }
        } catch (error) {
            alert("Network Error.");
        } finally {
            setFormLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to permanently delete this resource? It will be removed from student portals.")) return;
        
        // Optimistically remove it from the screen immediately for a snappy feel
        setFiles(prevFiles => prevFiles.filter(file => file.id !== id));

        try {
            const res = await fetch(`https://cfac.in/api/downloads/${id}`, { method: 'DELETE' });
            
            if (res.ok) {
                // Fetch fresh data in the background just to be safe
                loadDashboardData(school); 
            } else {
                // If it fails, put it back on the screen and show why
                const errText = await res.text();
                console.error("Backend Error on Delete:", errText);
                alert("Failed to delete the file. The server rejected the request.");
                loadDashboardData(school); 
            }
        } catch (error) {
            console.error("Network Error:", error);
            alert("Network error. Make sure you are connected to the internet.");
            loadDashboardData(school); 
        }
    };

    const isMyUpload = (f) => {
        const pub = (f.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        return pub === myName && myName !== '';
    };

    const hqFiles = files.filter(f => !isMyUpload(f));
    const myFiles = files.filter(f => isMyUpload(f));

    const displayFiles = activeTab === 'HQ' ? hqFiles : myFiles;

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/enroll/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolStudentEnrollment() {
    const [school, setSchool] = useState(null);
    const [availableCourses, setAvailableCourses] = useState([]);
    
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    // Files state
    const [photoFile, setPhotoFile] = useState(null);
    const [ageProofFile, setAgeProofFile] = useState(null);

    // Generate a quick random password in the background, but don't show it to the admin
    const generatePassword = () => Math.random().toString(36).slice(-8).toUpperCase();

    const [formData, setFormData] = useState({
        name: '', email: '', contact_phone: '', gender: '', dob: '', 
        father_name: '', mother_name: '', father_occupation: '', mother_occupation: '', 
        address: '', age_proof_type: 'Aadhaar Card', selected_course: '', password: generatePassword()
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        // Fetch LIVE school data to get the authorized courses
        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveSchool => {
                let courses = [];
                if (liveSchool && liveSchool.courses_offered) {
                    let raw = liveSchool.courses_offered;
                    // Smart Unwrapper
                    while (typeof raw === 'string') {
                        try { raw = JSON.parse(raw); } catch(e) { break; }
                    }
                    // Auto-Healer for burst arrays
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        try { raw = JSON.parse(raw.join('')); } catch(e) {}
                    }
                    if (Array.isArray(raw)) {
                        courses = raw.filter(c => typeof c === 'string' && c.length > 2);
                    }
                }
                setAvailableCourses(courses);
            })
            .catch(err => console.error("Failed to load live courses.", err));

    }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e, type) => {
        const file = e.target.files[0];
        if (file && file.size > 5 * 1024 * 1024) {
            alert("File size must be less than 5MB");
            e.target.value = null;
            return;
        }
        if (type === 'photo') setPhotoFile(file);
        if (type === 'age_proof') setAgeProofFile(file);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.selected_course) {
            setMessage({ text: 'Please select a course.', type: 'error' });
            return;
        }

        setLoading(true);
        setMessage({ text: '', type: '' });

        // Extract Stream and Class Grade from the selected course string
        let stream = 'General';
        let class_grade = formData.selected_course;
        if (formData.selected_course.includes(' - ')) {
            const parts = formData.selected_course.split(' - ');
            stream = parts[0].trim();
            class_grade = parts[1].trim();
        }

        const submitData = new FormData();
        submitData.append('school_code', school.code); // Locked to logged-in school
        
        submitData.append('enrollment_status', 'Pending'); 
        
        submitData.append('stream', stream);
        submitData.append('class_grade', class_grade);
        
        // Append all text fields
        Object.keys(formData).forEach(key => {
            if (key !== 'selected_course') {
                submitData.append(key, formData[key]);
            }
        });

        // Append files
        if (photoFile) submitData.append('photo', photoFile);
        if (ageProofFile) submitData.append('age_proof', ageProofFile);

        try {
            const res = await fetch('https://cfac.in/api/students', {
                method: 'POST',
                body: submitData 
            });
            
            const data = await res.json();
            
            if (res.ok) {
                setMessage({ text: `Success! Application submitted for CFAC Verification. [Ref: ${data.reference_no}]`, type: 'success' });
                // Reset form and regenerate a new background password for the next entry
                setFormData({
                    name: '', email: '', contact_phone: '', gender: '', dob: '', 
                    father_name: '', mother_name: '', father_occupation: '', mother_occupation: '', 
                    address: '', age_proof_type: 'Aadhaar Card', selected_course: '', password: generatePassword()
                });
                setPhotoFile(null);
                setAgeProofFile(null);
                document.getElementById('photo-upload').value = '';
                document.getElementById('age-proof-upload').value = '';
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
                setMessage({ text: data.error || 'Failed to register student.', type: 'error' });
            }
        } catch (error) {
            setMessage({ text: 'Network Error. Please try again.', type: 'error' });
        } finally {
            setLoading(false);
        }
    };

    if (!school) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/events/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolEventsManager() {
    const [school, setSchool] = useState(null);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); // 'HQ' or 'MINE'
    const [showForm, setShowForm] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [selectedFile, setSelectedFile] = useState(null);
    
    const [formData, setFormData] = useState({
        title: '',
        start_date: '',
        end_date: '',
        venue: '',
        time: '',
        description: ''
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        fetchEvents(parsedSchool);
    }, []);

    // BULLETPROOF OMNI-PARSER
    const getTargets = (n) => {
        try {
            let t = n.target_school || n.target_schools || n.school_code || 'ALL';
            let str = String(t).toUpperCase();
            str = str.replace(/[\[\]"']/g, ''); 
            return str.split(',').map(s => s.trim());
        } catch (e) {
            return ['ALL'];
        }
    };

    const fetchEvents = async (currentSchool) => {
        setLoading(true);
        try {
            // CACHE BUSTER
            const res = await fetch(`https://cfac.in/api/events?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedEvents = Array.isArray(data) ? data.filter(event => {
                    const targets = getTargets(event);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                // Sort by date closest to today
                isolatedEvents.sort((a, b) => new Date(b.created_at || b.start_date) - new Date(a.created_at || a.start_date));
                setEvents(isolatedEvents);
            }
        } catch (error) {
            console.error("Failed to fetch events.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => { setFormData({ ...formData, [e.target.name]: e.target.value }); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setUploading(true);

        const data = new FormData();
        data.append('title', formData.title);
        data.append('start_date', formData.start_date);
        data.append('end_date', formData.end_date);
        data.append('venue', formData.venue);
        data.append('time', formData.time);
        data.append('description', formData.description);
        data.append('status', 'Active');
        
        // Using Real Name ensures it cleanly sorts into the "My Events" tab!
        data.append('publisher', school.name); 
        
        // API ALIGNMENT: Super Admin uses `target_schools`, database uses `target_school`. Let's feed it correctly!
        data.append('target_schools', JSON.stringify([school.code])); 
        data.append('target_school', JSON.stringify([school.code])); 
        
        // API ALIGNMENT: Super Admin attaches images via the `lesson_file` key!
        if (selectedFile) data.append('lesson_file', selectedFile);

        try {
            const res = await fetch('https://cfac.in/api/events', {
                method: 'POST',
                body: data
            });

            if (res.ok) {
                fetchEvents(school);
                setShowForm(false);
                setFormData({ title: '', start_date: '', end_date: '', venue: '', time: '', description: '' });
                setSelectedFile(null);
                setActiveTab('MINE'); 
            } else {
                const errData = await res.text();
                console.error("API Rejected:", errData);
                alert("Failed to publish event. Please check your inputs or image size.");
            }
        } catch (err) { 
            alert("Network error."); 
        } finally { 
            setUploading(false); 
        }
    };

    const updateStatus = async (id, currentStatus) => {
        const newStatus = currentStatus === 'Active' ? 'Completed' : 'Active';
        try {
            await fetch(`https://cfac.in/api/events/${id}/status`, { 
                method: 'PUT', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ status: newStatus }) 
            });
            fetchEvents(school);
        } catch(e) { alert("Failed to update status."); }
    };

    const deleteEvent = async (id) => {
        if(!window.confirm("Delete this event entirely? It will be removed from your students' portal.")) return;
        try {
            await fetch(`https://cfac.in/api/events/${id}`, { method: 'DELETE' });
            fetchEvents(school);
        } catch(e) { alert("Failed to delete event."); }
    };

    // =======================================================================
    // SMART TAB FILTERING
    // =======================================================================
    const isMyEvent = (e) => {
        const pub = (e.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        return pub === myName && myName !== '';
    };

    const hqEvents = events.filter(e => !isMyEvent(e));
    const myEvents = events.filter(e => isMyEvent(e));
    const displayEvents = activeTab === 'HQ' ? hqEvents : myEvents;

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/fee-analytics/page - Copy (2).jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function SchoolFeeAnalytics() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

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
    fetchInvoices(parsedSchool);
  }, []);

  const fetchInvoices = async (currentSchool) => {
    const cached = sessionStorage.getItem('cfac_inv_cache');
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            setInvoices(parsed.map(inv => ({...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'})));
            setLoading(false); 
        } catch(e) {}
    } else {
        setLoading(true);
    }

    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const cleanInvoices = rawInvoices.map(inv => ({
              ...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
          sessionStorage.setItem('cfac_inv_cache', JSON.stringify(rawInvoices));
      }
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  // INFINITE SCROLL OBSERVER
  useEffect(() => {
      const observer = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
              setVisibleCount(prev => prev + 20); 
          }
      }, { rootMargin: '150px' });

      if (observerTarget.current) observer.observe(observerTarget.current);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/fee-analytics/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';

export default function SchoolFeeAnalytics() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Analytics State
  const [reportViewMode, setReportViewMode] = useState('Transactions');
  const [reportTimeFilter, setReportTimeFilter] = useState('All');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [reportCourseFilter, setReportCourseFilter] = useState('All');
  const [reportModeFilter, setReportModeFilter] = useState('All'); 
  const [reportStudentStatus, setReportStudentStatus] = useState('Active'); // <-- NEW FILTER STATE
  const [reportSort, setReportSort] = useState('Recent');
  const [selectedStudentStatement, setSelectedStudentStatement] = useState(null);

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
    fetchInvoices(parsedSchool);
  }, []);

  const fetchInvoices = async (currentSchool) => {
    const cached = sessionStorage.getItem('cfac_inv_cache');
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            setInvoices(parsed.map(inv => ({...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'})));
            setLoading(false); 
        } catch(e) {}
    } else {
        setLoading(true);
    }

    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const cleanInvoices = rawInvoices.map(inv => ({
              ...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
          sessionStorage.setItem('cfac_inv_cache', JSON.stringify(rawInvoices));
      }
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  // INFINITE SCROLL OBSERVER
  useEffect(() => {
      const observer = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
              setVisibleCount(prev => prev + 20); 
          }
      }, { rootMargin: '150px' });

      if (observerTarget.current) observer.observe(observerTarget.current);
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/fee-analytics/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    FaClipboardList, FaEdit, FaEye, FaLock, FaTrashAlt, FaPaperclip, FaSave, 
    FaExclamationCircle, FaStar, FaMoneyBillWave, FaInfoCircle,
    FaChartBar, FaSearch, FaFileExcel, FaFilePdf, FaGraduationCap, FaFileInvoice, FaEnvelope 
} from 'react-icons/fa';

export default function SchoolFeeAnalytics() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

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
    fetchInvoices(parsedSchool);
  }, []);

  const fetchInvoices = async (currentSchool) => {
    const cached = sessionStorage.getItem('cfac_inv_cache');
    if (cached) {
        try {
            const parsed = JSON.parse(cached);
            setInvoices(parsed.map(inv => ({...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'})));
            setLoading(false); 
        } catch(e) {}
    } else {
        setLoading(true);
    }

    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const cleanInvoices = rawInvoices.map(inv => ({
              ...inv, course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
          
          // FIX: Wrap storage in a try-catch to prevent quota crashes
          try {
              sessionStorage.setItem('cfac_inv_cache', JSON.stringify(rawInvoices));
          } catch (cacheErr) {
              console.warn("Storage quota exceeded. Bypassing cache for this session.");
              sessionStorage.removeItem('cfac_inv_cache'); // Free up space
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
      return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/fee-approvals/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolFeeApprovals() {
  const [school, setSchool] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [filter, setFilter] = useState('Processing');

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    
    fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
      .then(res => res.json())
      .then(data => {
          setSchool(data);
          fetchInvoices(data);
      }).catch(() => {
          setSchool(parsedSchool);
          fetchInvoices(parsedSchool);
      });
  }, []);

  // 🔥 THE PERFORMANCE FIX: 1 API Call instead of hundreds!
  const fetchInvoices = async (currentSchool) => {
    setLoading(true);
    try {
      const res = await fetch(`https://cfac.in/api/invoices/school/${currentSchool.code}`);
      if (res.ok) {
          const rawInvoices = await res.json();
          const cleanInvoices = rawInvoices.map(inv => ({
              ...inv,
              course_name: inv.course_name ? inv.course_name.replace('Art & Craft - ', '') : 'General'
          }));
          setInvoices(cleanInvoices);
      }
    } catch (err) {
      console.error("Failed to load fee data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovePayment = async (invoiceId) => {
      if(!window.confirm("Are you sure you have verified this payment? This will instantly send an official PDF-ready receipt to the student.")) return;
      
      setApprovingId(invoiceId);
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/approve`, { 
              method: 'PUT', 
              headers: { 'Content-Type': 'application/json' }, 
              body: JSON.stringify({ exact_time: new Date().toISOString(), actual_received: invoices.find(i => i.id === invoiceId)?.amount }) 
          });
          if (res.ok) fetchInvoices(school);
          else alert("Failed to approve payment. Please check server logs.");
      } catch (err) {
          alert("Network error.");
      } finally {
          setApprovingId(null);
      }
  };

  const handleRejectPayment = async (invoiceId) => {
      if(!window.confirm("Are you sure you want to REJECT this payment? The fee will be sent back to the student's portal as 'Unpaid Dues'.")) return;
      
      setRejectingId(invoiceId);
      try {
          const res = await fetch(`https://cfac.in/api/invoices/${invoiceId}/reject`, { method: 'PUT' });
          if (res.ok) fetchInvoices(school);
          else alert("Failed to reject payment. Please check server logs.");
      } catch (err) {
          alert("Network error.");
      } finally {
          setRejectingId(null);
      }
  };

  const filteredInvoices = invoices.filter(inv => inv.status === filter);

  if (!school) return null;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/fee-master/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function SchoolFeeBuilder() {
  const [school, setSchool] = useState(null);
  const [feeStructures, setFeeStructures] = useState([]);
  const [authorizedCourses, setAuthorizedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  const [editingSignature, setEditingSignature] = useState(null);

  const [formConfig, setFormConfig] = useState({ target_courses: [] });

  const [feeSetup, setFeeSetup] = useState({});
  const [customFees, setCustomFees] = useState([]); 

  const defaultFeeCategories = [
      "School Admission Fees",
      "CFAC Course Admission Fees",
      "Examination Fee",
      "School Development Fee",
      "Monthly Fee - January", "Monthly Fee - February", "Monthly Fee - March",
      "Monthly Fee - April", "Monthly Fee - May", "Monthly Fee - June",
      "Monthly Fee - July", "Monthly Fee - August", "Monthly Fee - September",
      "Monthly Fee - October", "Monthly Fee - November", "Monthly Fee - December"
  ];

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    setSchool(parsedSchool);
    fetchData(parsedSchool);
  }, []);

  const fetchData = async (currentSchool) => {
    try {
        const schoolRes = await fetch(`https://cfac.in/api/schools/code/${currentSchool.code}`);
        if (schoolRes.ok) {
            const liveSchool = await schoolRes.json();
            if (liveSchool && liveSchool.courses_offered) {
                let raw = liveSchool.courses_offered;
                while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                    try { raw = JSON.parse(raw.join('')); } catch(e) {}
                }
                if (Array.isArray(raw)) {
                    setAuthorizedCourses(raw.filter(c => typeof c === 'string' && c.length > 2));
                }
            }
        }

        const res = await fetch(`https://cfac.in/api/fee-structures?t=${new Date().getTime()}`, {
            headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
        });
        
        if (res.ok) {
            const allFees = await res.json();
            const myFees = allFees.filter(f => f.school_code === currentSchool.code);

            // =========================================================================
            // THE AUTO-HEALER: Silently cleans Database Duplicates (Turns 22 back to 11)
            // =========================================================================
            const cleanedFeesMap = {};
            myFees.forEach(fee => {
                const uniqueKey = `${fee.stream_name}_${fee.course_name}_${fee.fee_category}`;
                cleanedFeesMap[uniqueKey] = fee; // Overwrites older duplicates
            });
            const deduplicatedFees = Object.values(cleanedFeesMap);

            setFeeStructures(deduplicatedFees);
        }
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // THE SMART STACKING ALGORITHM
  // =========================================================================
  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          // PERFECT SYNC: Group by EXACT string (e.g. "Art & Craft - FAD I")
          const key = `${fee.stream_name} - ${fee.course_name}`;
          if (!courseFeesMap[key]) courseFeesMap[key] = [];
          courseFeesMap[key].push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(courseStr => {
          const fees = courseFeesMap[courseStr];
          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###');

          if (!smartGroups[signature]) {
              smartGroups[signature] = {
                  signature,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[signature].courses.push(courseStr);
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  // =========================================================================
  // DUPLICATION PREVENTION LOGIC
  // =========================================================================
  const allAssignedCourses = useMemo(() => {
      // Keeps full string format "Art & Craft - FAD I"
      return [...new Set(feeStructures.map(f => `${f.stream_name} - ${f.course_name}`))];
  }, [feeStructures]);

  const coursesInEdit = useMemo(() => {
      if (!editingSignature) return [];
      const group = groupedFeeMasters.find(g => g.signature === editingSignature);
      return group ? group.courses : [];
  }, [editingSignature, groupedFeeMasters]);

  const availableToSelect = useMemo(() => {
      return authorizedCourses.filter(c => !allAssignedCourses.includes(c) || coursesInEdit.includes(c));
  }, [authorizedCourses, allAssignedCourses, coursesInEdit]);


  const resetForm = () => {
      setShowForm(false);
      setFeeSetup({});
      setCustomFees([]);
      setFormConfig({ target_courses: [] });
      setEditingSignature(null);
  };

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableToSelect.length) {
          setFormConfig({ target_courses: [] });
      } else {
          setFormConfig({ target_courses: availableToSelect });
      }
  };

  const toggleDefaultFee = (category) => {
      setFeeSetup(prev => {
          const newSetup = { ...prev };
          if (newSetup[category]) delete newSetup[category];
          else newSetup[category] = { amount: '', due_date: '', description: '' };
          return newSetup;
      });
  };

  const updateDefaultFee = (category, field, value) => {
      setFeeSetup(prev => ({ ...prev, [category]: { ...prev[category], [field]: value } }));
  };

  const addCustomFee = () => setCustomFees([...customFees, { id: Date.now(), category: '', amount: '', due_date: '', description: '' }]);
  const updateCustomFee = (id, field, value) => setCustomFees(customFees.map(f => f.id === id ? { ...f, [field]: value } : f));
  const removeCustomFee = (id) => setCustomFees(customFees.filter(f => f.id !== id));

  const handleEditMaster = (group) => {
      setEditingSignature(group.signature);
      setFormConfig({ target_courses: group.courses });

      const setup = {};
      const custom = [];
      
      group.raw_fees.forEach(fee => {
          if (defaultFeeCategories.includes(fee.fee_category)) {
              setup[fee.fee_category] = { amount: fee.amount, due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', description: fee.description || '' };
          } else {
              custom.push({ id: Math.random(), category: fee.fee_category, amount: fee.amount, due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', description: fee.description || '' });
          }
      });
      
      setFeeSetup(setup);
      setCustomFees(custom);
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMaster = async (group) => {
      if(window.confirm(`Are you sure you want to delete this fee structure for ${group.courses.length} course(s)? Students will no longer see fees for these courses.`)) {
          try {
              const res = await fetch(`https://cfac.in/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ school_code: school.code, target_courses: group.courses })
              });
              if (res.ok) fetchData(school);
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, 
        amount: feeSetup[category].amount, 
        due_date: feeSetup[category].due_date, 
        description: feeSetup[category].description || ''
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ 
                fee_category: f.category.trim(), 
                amount: f.amount, 
                due_date: f.due_date, 
                description: f.description || ''
            });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: school.code,
        target_courses: formConfig.target_courses,
        fees: finalFeesArray
    };

    try {
      // The API naturally handles the deletion and insertion for us automatically.
      const response = await fetch('https://cfac.in/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        resetForm();
        fetchData(school); 
      } else {
        alert('Failed to save fee structure. Ensure the backend accepts bulk inserts.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/fee-master/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';

export default function SchoolFeeBuilder() {
  const [school, setSchool] = useState(null);
  const [feeStructures, setFeeStructures] = useState([]);
  const [authorizedCourses, setAuthorizedCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  
  const [editingSignature, setEditingSignature] = useState(null);

  const [formConfig, setFormConfig] = useState({ target_courses: [] });

  const [feeSetup, setFeeSetup] = useState({});
  const [customFees, setCustomFees] = useState([]); 

  const defaultFeeCategories = [
      "School Admission Fees",
      "CFAC Course Admission Fees",
      "Examination Fee",
      "School Development Fee",
      "Monthly Fee - January", "Monthly Fee - February", "Monthly Fee - March",
      "Monthly Fee - April", "Monthly Fee - May", "Monthly Fee - June",
      "Monthly Fee - July", "Monthly Fee - August", "Monthly Fee - September",
      "Monthly Fee - October", "Monthly Fee - November", "Monthly Fee - December"
  ];

  useEffect(() => {
    const stored = localStorage.getItem('cfac_school_admin');
    if (!stored) {
        window.location.href = '/school-portal/login';
        return;
    }
    const parsedSchool = JSON.parse(stored);
    setSchool(parsedSchool);
    fetchData(parsedSchool);
  }, []);

  const fetchData = async (currentSchool) => {
    try {
        const schoolRes = await fetch(`https://cfac.in/api/schools/code/${currentSchool.code}`);
        if (schoolRes.ok) {
            const liveSchool = await schoolRes.json();
            if (liveSchool && liveSchool.courses_offered) {
                let raw = liveSchool.courses_offered;
                while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                    try { raw = JSON.parse(raw.join('')); } catch(e) {}
                }
                if (Array.isArray(raw)) {
                    setAuthorizedCourses(raw.filter(c => typeof c === 'string' && c.length > 2));
                }
            }
        }

        const res = await fetch(`https://cfac.in/api/fee-structures?t=${new Date().getTime()}`, {
            headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
        });
        
        if (res.ok) {
            const allFees = await res.json();
            const myFees = allFees.filter(f => f.school_code === currentSchool.code);

            // =========================================================================
            // THE AUTO-HEALER: Silently cleans Database Duplicates (Turns 22 back to 11)
            // =========================================================================
            const cleanedFeesMap = {};
            myFees.forEach(fee => {
                const uniqueKey = `${fee.stream_name}_${fee.course_name}_${fee.fee_category}`;
                cleanedFeesMap[uniqueKey] = fee; // Overwrites older duplicates
            });
            const deduplicatedFees = Object.values(cleanedFeesMap);

            setFeeStructures(deduplicatedFees);
        }
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // THE SMART STACKING ALGORITHM
  // =========================================================================
  const groupedFeeMasters = useMemo(() => {
      const courseFeesMap = {};
      feeStructures.forEach(fee => {
          // PERFECT SYNC: Group by EXACT string (e.g. "Art & Craft - FAD I")
          const key = `${fee.stream_name} - ${fee.course_name}`;
          if (!courseFeesMap[key]) courseFeesMap[key] = [];
          courseFeesMap[key].push(fee);
      });

      const smartGroups = {};
      Object.keys(courseFeesMap).forEach(courseStr => {
          const fees = courseFeesMap[courseStr];
          const signature = fees
              .map(f => `${f.fee_category}:${parseFloat(f.amount).toFixed(2)}:${f.due_date || 'N/A'}`)
              .sort()
              .join('###');

          if (!smartGroups[signature]) {
              smartGroups[signature] = {
                  signature,
                  courses: [], 
                  total_items: fees.length,
                  total_amount: fees.reduce((sum, f) => sum + parseFloat(f.amount), 0),
                  raw_fees: fees 
              };
          }
          smartGroups[signature].courses.push(courseStr);
      });

      return Object.values(smartGroups);
  }, [feeStructures]);

  // =========================================================================
  // DUPLICATION PREVENTION LOGIC
  // =========================================================================
  const allAssignedCourses = useMemo(() => {
      // Keeps full string format "Art & Craft - FAD I"
      return [...new Set(feeStructures.map(f => `${f.stream_name} - ${f.course_name}`))];
  }, [feeStructures]);

  const coursesInEdit = useMemo(() => {
      if (!editingSignature) return [];
      const group = groupedFeeMasters.find(g => g.signature === editingSignature);
      return group ? group.courses : [];
  }, [editingSignature, groupedFeeMasters]);

  const availableToSelect = useMemo(() => {
      return authorizedCourses.filter(c => !allAssignedCourses.includes(c) || coursesInEdit.includes(c));
  }, [authorizedCourses, allAssignedCourses, coursesInEdit]);


  const resetForm = () => {
      setShowForm(false);
      setFeeSetup({});
      setCustomFees([]);
      setFormConfig({ target_courses: [] });
      setEditingSignature(null);
  };

  const toggleCourse = (courseStr) => {
      setFormConfig(prev => {
          const isSelected = prev.target_courses.includes(courseStr);
          if (isSelected) return { ...prev, target_courses: prev.target_courses.filter(c => c !== courseStr) };
          else return { ...prev, target_courses: [...prev.target_courses, courseStr] };
      });
  };

  const selectAllCourses = () => {
      if (formConfig.target_courses.length === availableToSelect.length) {
          setFormConfig({ target_courses: [] });
      } else {
          setFormConfig({ target_courses: availableToSelect });
      }
  };

  const toggleDefaultFee = (category) => {
      setFeeSetup(prev => {
          const newSetup = { ...prev };
          if (newSetup[category]) delete newSetup[category];
          else newSetup[category] = { amount: '', due_date: '', description: '' };
          return newSetup;
      });
  };

  const updateDefaultFee = (category, field, value) => {
      setFeeSetup(prev => ({ ...prev, [category]: { ...prev[category], [field]: value } }));
  };

  const addCustomFee = () => setCustomFees([...customFees, { id: Date.now(), category: '', amount: '', due_date: '', description: '' }]);
  const updateCustomFee = (id, field, value) => setCustomFees(customFees.map(f => f.id === id ? { ...f, [field]: value } : f));
  const removeCustomFee = (id) => setCustomFees(customFees.filter(f => f.id !== id));

  const handleEditMaster = (group) => {
      setEditingSignature(group.signature);
      setFormConfig({ target_courses: group.courses });

      const setup = {};
      const custom = [];
      
      group.raw_fees.forEach(fee => {
          if (defaultFeeCategories.includes(fee.fee_category)) {
              setup[fee.fee_category] = { amount: fee.amount, due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', description: fee.description || '' };
          } else {
              custom.push({ id: Math.random(), category: fee.fee_category, amount: fee.amount, due_date: fee.due_date ? new Date(fee.due_date).toISOString().split('T')[0] : '', description: fee.description || '' });
          }
      });
      
      setFeeSetup(setup);
      setCustomFees(custom);
      setShowForm(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteMaster = async (group) => {
      if(window.confirm(`Are you sure you want to delete this fee structure for ${group.courses.length} course(s)? Students will no longer see fees for these courses.`)) {
          try {
              const res = await fetch(`https://cfac.in/api/fee-structures/bulk-delete`, { 
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ school_code: school.code, target_courses: group.courses })
              });
              if (res.ok) fetchData(school);
          } catch(err) { alert("Error deleting record."); }
      }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const finalFeesArray = Object.keys(feeSetup).map(category => ({
        fee_category: category, 
        amount: feeSetup[category].amount, 
        due_date: feeSetup[category].due_date, 
        description: feeSetup[category].description || ''
    }));

    customFees.forEach(f => {
        if (f.category.trim() && f.amount) {
            finalFeesArray.push({ 
                fee_category: f.category.trim(), 
                amount: f.amount, 
                due_date: f.due_date, 
                description: f.description || ''
            });
        }
    });

    if(finalFeesArray.length === 0) { alert("Please enable and configure at least one fee."); return; }
    if(finalFeesArray.some(f => !f.amount || f.amount <= 0)) { alert("Please enter a valid amount for all enabled fees."); return; }

    setFormLoading(true);

    const payload = {
        school_code: school.code,
        target_courses: formConfig.target_courses,
        fees: finalFeesArray
    };

    try {
      // The API naturally handles the deletion and insertion for us automatically.
      const response = await fetch('https://cfac.in/api/fee-structures/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        resetForm();
        fetchData(school); 
      } else {
        alert('Failed to save fee structure. Ensure the backend accepts bulk inserts.');
      }
    } catch (err) { alert('Server Connection Error.'); } 
    finally { setFormLoading(false); }
  };

  if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/gallery/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';

export default function SchoolGalleryAdmin() {
    const [school, setSchool] = useState(null);
    const [artworks, setArtworks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [customConfig, setCustomConfig] = useState({ name: '', position: 'Top' });

    // Upload Form State
    const [regNo, setRegNo] = useState('');
    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('Artwork of the Month');
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const fileInputRef = useRef(null);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) { window.location.href = '/school-portal/login'; return; }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        // Load custom category if exists
        const features = typeof parsedSchool.features_config === 'string' ? JSON.parse(parsedSchool.features_config) : (parsedSchool.features_config || {});
        if (features.gallery_custom) setCustomConfig(features.gallery_custom);

        fetchGallery(parsedSchool.code);
    }, []);

    const fetchGallery = async (code) => {
        try {
            const res = await fetch(`https://cfac.in/api/gallery/${code}`);
            if (res.ok) setArtworks(await res.json());
        } catch (e) {} finally { setLoading(false); }
    };

    const saveCustomCategory = async () => {
        if (!customConfig.name) return alert("Please enter a category name.");
        try {
            const res = await fetch(`https://cfac.in/api/school/${school.code}/gallery-config`, {
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(customConfig)
            });
            if (res.ok) {
                alert("Custom Category Saved!");
                const updatedSchool = { ...school, features_config: { ...school.features_config, gallery_custom: customConfig } };
                localStorage.setItem('cfac_school_admin', JSON.stringify(updatedSchool));
            }
        } catch (e) { alert("Failed to save."); }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width; let height = img.height;
                const MAX_DIMENSION = 1200;
                if (width > height && width > MAX_DIMENSION) { height *= MAX_DIMENSION / width; width = MAX_DIMENSION; } 
                else if (height > MAX_DIMENSION) { width *= MAX_DIMENSION / height; height = MAX_DIMENSION; }
                canvas.width = width; canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob((blob) => {
                    const compressedFile = new File([blob], file.name.replace(/\.[^/.]+$/, ".jpg"), { type: 'image/jpeg', lastModified: Date.now() });
                    setSelectedFile(compressedFile);
                    setPreviewUrl(URL.createObjectURL(compressedFile));
                }, 'image/jpeg', 0.85);
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!selectedFile) return alert("Please select an artwork image.");
        if (artworks.length >= 50) return alert("Storage limit reached! Please delete older artworks to upload new ones.");
        
        setIsUploading(true);
        const formData = new FormData();
        formData.append('school_code', school.code);
        formData.append('registration_no', regNo);
        formData.append('title', title);
        formData.append('category', category);
        formData.append('photo', selectedFile);

        try {
            const res = await fetch('https://cfac.in/api/gallery', { method: 'POST', body: formData });
            if (res.ok) {
                alert("Artwork published successfully!");
                setRegNo(''); setTitle(''); setSelectedFile(null); setPreviewUrl(null);
                if (fileInputRef.current) fileInputRef.current.value = '';
                fetchGallery(school.code);
            } else {
                const errData = await res.json();
                alert(errData.error);
            }
        } catch (err) { alert("Network Error"); } finally { setIsUploading(false); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Remove this artwork from the gallery?")) return;
        try {
            const res = await fetch(`https://cfac.in/api/gallery/${id}`, { method: 'DELETE' });
            if (res.ok) fetchGallery(school.code);
        } catch (e) { alert("Failed to delete."); }
    };

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/id-cards/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';

export default function SchoolIDCardGenerator() {
  const [school, setSchool] = useState(null);
  
  const [allMyStudents, setAllMyStudents] = useState([]);
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [mounted, setMounted] = useState(false);
  const [studentsToPrint, setStudentsToPrint] = useState([]); 

  useEffect(() => {
      setMounted(true);
      const stored = localStorage.getItem('cfac_school_admin');
      if (!stored) {
          window.location.href = '/school-portal/login';
          return;
      }
      const parsedSchool = JSON.parse(stored);
      
      fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
        .then(res => res.json())
        .then(data => {
            setSchool(data);
            fetchStudents(data.code);
        }).catch(() => {
            setSchool(parsedSchool);
            fetchStudents(parsedSchool.code);
        });
  }, []);

  const fetchStudents = async (schoolCode) => {
      try { 
          const res = await fetch('https://cfac.in/api/students'); 
          if (res.ok) {
              const allStudents = await res.json();
              const myStudents = allStudents.filter(s => s.school_code === schoolCode && s.enrollment_status === 'Active');
              setAllMyStudents(myStudents);
          } 
      } catch (e) {
          console.error(e);
      } finally {
          setLoading(false);
      }
  };

  useEffect(() => { setHasLoaded(false); }, [selectedStream, selectedCourse, session]);

  const loadRoster = () => {
      if (!selectedStream || !selectedCourse || !session) return;
      setLoading(true); setHasLoaded(false); 
      
      const filtered = allMyStudents.filter(s => s.stream === selectedStream && s.class_grade === selectedCourse);
      
      setStudents(filtered);
      setLoading(false); 
      setHasLoaded(true); 
  };

 // =========================================================================
  // THE MOBILE-SAFE PRINTING ENGINE (Using BLOBs to bypass Safari/Chrome blocks)
  // =========================================================================
  const executePrint = (studentList) => {
      setStudentsToPrint(studentList);
      
      // Wait for React to render the portal to the DOM
      setTimeout(() => {
          const printElement = document.getElementById('print-portal');
          
          if (printElement) {
              const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
              
              // Extract HTML and bundle it into a secure Mobile-Ready Blob
              const htmlContent = `
                  <html>
                  <head>
                      <base href="${currentOrigin}/">
                      <title>ID Cards - ${school?.name || 'Print'}</title>
                      <script src="https://cdn.tailwindcss.com"></script>
                      <style>
                          @page { size: A4 portrait; margin: 10mm !important; }
                          body { margin: 0; padding: 0; background: #ffffff; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; font-family: Arial, sans-serif; }
                          #print-portal { display: flex; flex-wrap: wrap; gap: 8mm; width: 100%; justify-content: flex-start; }
                          .page-break-inside-avoid { break-inside: avoid; page-break-inside: avoid; }
                      </style>
                  </head>
                  <body>
                      <div id="print-portal">${printElement.innerHTML}</div>
                      <script>
                          // Wait for images and Tailwind to load before printing
                          window.onload = function() { 
                              setTimeout(() => window.print(), 1000); 
                          }
                      </script>
                  </body>
                  </html>
              `;
              
              const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              window.open(url, '_blank');
          } else {
              window.print(); // Desktop fallback
          }
          
          setTimeout(() => setStudentsToPrint([]), 500);
      }, 1500); 
  };

  const uniqueStreams = [...new Set(allMyStudents.map(s => s.stream).filter(Boolean))];
  const availableCourses = [...new Set(allMyStudents.filter(s => s.stream === selectedStream).map(s => s.class_grade).filter(Boolean))];

  // =========================================================================
  // BULLETPROOF IMAGE ENGINE (CORS TAGS REMOVED)
  // =========================================================================
  const getImageUrl = (url) => {
      if (!url) return null;
      if (url.startsWith('http')) return url;
      const cleanPath = url.startsWith('/') ? url : `/${url}`;
      return `https://cfac.in/api${cleanPath}`;
  };

  // =========================================================================
  // PREMIUM CR80 PORTRAIT ID CARD TEMPLATE (EXACT SUPER ADMIN MATCH)
  // =========================================================================
  const pdfIDCards = (
      <div id="print-portal" className="print-only bg-white w-full flex flex-wrap justify-start content-start gap-[8mm] p-[8mm] z-[99999]" style={{ fontFamily: 'Arial, sans-serif' }}>
          {studentsToPrint.map((student) => {
              const printStyle = { WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' };
              const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(`https://cfac.in/verify?reg=${student.registration_no}`)}&margin=1&ecc=H`;
              
              const studentAddress = student.address || student.city || school?.city || '-';
              const studentPhone = student.contact_phone || student.mobile_no || student.phone || '-';

              return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/layout.js
--------------------------------------------------

"use client";
import React, { useEffect, useState } from 'react';

export default function SchoolPortalLayout({ children }) {
    const [school, setSchool] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentPath, setCurrentPath] = useState('');
    const [mounted, setMounted] = useState(false);

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [pageAnimation, setPageAnimation] = useState('app-page-enter');

    useEffect(() => {
        setMounted(true);
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        setCurrentPath(path);

        if (path === '/school-portal/login') {
            setLoading(false);
            return;
        }

        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }

        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);

        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedSchool.features_config || {};
                }
                setFeatures(liveFeatures);
                localStorage.setItem('cfac_school_admin', JSON.stringify({ ...parsedSchool, features_config: liveFeatures }));
                setLoading(false);
                
                // --- ADDED: SILENT BACKGROUND PRE-FETCH FOR INSTANT ANALYTICS ---
                fetch(`https://cfac.in/api/invoices/school/${parsedSchool.code}`)
                    .then(r => r.json())
                    .then(d => sessionStorage.setItem('cfac_inv_cache', JSON.stringify(d)))
                    .catch(()=>{});
            })
            .catch(err => {
                setFeatures(parsedSchool.features_config || {});
                setLoading(false);
            });fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedSchool.features_config || {};
                }
                setFeatures(liveFeatures);
                localStorage.setItem('cfac_school_admin', JSON.stringify({ ...parsedSchool, features_config: liveFeatures }));
                setLoading(false);
                
                // --- ADDED: SILENT BACKGROUND PRE-FETCH FOR INSTANT ANALYTICS ---
                fetch(`https://cfac.in/api/invoices/school/${parsedSchool.code}`)
                    .then(r => r.json())
                    .then(d => sessionStorage.setItem('cfac_inv_cache', JSON.stringify(d)))
                    .catch(()=>{});
            })
            .catch(err => {
                setFeatures(parsedSchool.features_config || {});
                setLoading(false);
            });
    }, []);

    // Global Mobile Table Auto-Cardizer
    useEffect(() => {
        let timeoutId;
        const enhanceTables = () => {
            if (window.innerWidth > 768) return; 
            
            const tables = document.querySelectorAll('table:not(.mobile-optimized)');
            tables.forEach(table => {
                const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.innerText || th.textContent || 'Details');
                if (headers.length === 0) return;
                
                table.querySelectorAll('tbody tr').forEach(row => {
                    row.querySelectorAll('td').forEach((cell, idx) => {
                        if (headers[idx] && !cell.hasAttribute('data-label')) {
                            cell.setAttribute('data-label', headers[idx]);
                        }
                    });
                });
                table.classList.add('mobile-optimized');
            });
        };

        enhanceTables(); 

        const observer = new MutationObserver((mutationsList) => {
            for (const mutation of mutationsList) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    clearTimeout(timeoutId);
                    timeoutId = setTimeout(enhanceTables, 150);
                    break;
                }
            }
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/lesson/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';

export default function SchoolSyllabusModule() {
    const [school, setSchool] = useState(null);
    const [authorizedCourses, setAuthorizedCourses] = useState([]);
    const [syllabusData, setSyllabusData] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [selectedCourse, setSelectedCourse] = useState('');
    
    // Timeline States
    const [currentRealWeek, setCurrentRealWeek] = useState(1);
    const [activeWeek, setActiveWeek] = useState(1);
    const sliderRef = useRef(null);

    // FIXED: Exactly 48 Weeks for the Jan-Dec Session
    const totalWeeks = 48; 
    const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

    const normalize = (str) => (str || '').toLowerCase().replace(/\s+/g, ' ').trim();

    // =======================================================================
    // FIXED: EXACT JAN-DEC CALENDAR ENGINE
    // =======================================================================
    useEffect(() => {
        const calculateAcademicWeek = () => {
            const now = new Date();
            const year = now.getFullYear();
            const janFirst = new Date(year, 0, 1);
            
            const diffTime = Math.abs(now - janFirst);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            let calcWeek = Math.floor(diffDays / 7) + 1;
            
            // Clamp it strictly within the 48-week boundary
            if (calcWeek > totalWeeks) calcWeek = totalWeeks;
            if (calcWeek < 1) calcWeek = 1;
            
            setCurrentRealWeek(calcWeek);
            setActiveWeek(calcWeek);
        };

        calculateAcademicWeek();

        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        loadDashboardData(parsedSchool.code);
    }, []);

    const loadDashboardData = async (schoolCode) => {
        try {
            const schoolRes = await fetch(`https://cfac.in/api/schools/code/${schoolCode}`);
            let myCourses = [];
            
            if (schoolRes.ok) {
                const liveSchool = await schoolRes.json();
                if (liveSchool && liveSchool.courses_offered) {
                    let raw = liveSchool.courses_offered;
                    while (typeof raw === 'string') { try { raw = JSON.parse(raw); } catch(e) { break; } }
                    if (Array.isArray(raw) && raw.length > 0 && raw.every(item => typeof item === 'string' && item.length === 1)) {
                        try { raw = JSON.parse(raw.join('')); } catch(e) {}
                    }
                    if (Array.isArray(raw)) {
                        myCourses = raw.filter(c => typeof c === 'string' && c.length > 2);
                    }
                }
            }
            setAuthorizedCourses(myCourses);
            if (myCourses.length > 0) setSelectedCourse(myCourses[0]);

            const lpRes = await fetch('https://cfac.in/api/lesson-plans');
            if (lpRes.ok) {
                const allSyllabus = await lpRes.json();
                
                const filteredSyllabus = allSyllabus.filter(item => {
                    const apiCourse = normalize(item.course_name || item.class_grade || item.course);
                    return myCourses.some(mc => {
                        const schoolCourse = normalize(mc);
                        return schoolCourse === apiCourse || schoolCourse.includes(apiCourse) || apiCourse.includes(schoolCourse);
                    });
                });
                setSyllabusData(filteredSyllabus);
            }
        } catch (error) {
            console.error("Failed to load syllabus.", error);
        } finally {
            setLoading(false);
        }
    };

    // =======================================================================
    // FIXED: BULLETPROOF AUTO-SCROLLER
    // =======================================================================
    useEffect(() => {
        if (!loading && sliderRef.current && authorizedCourses.length > 0) {
            const scrollToActive = () => {
                const activeEl = document.getElementById(`week-${activeWeek}`);
                if (activeEl) {
                    activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }
            };
            // Double-fire to ensure it executes after DOM paints perfectly
            setTimeout(scrollToActive, 100);
            setTimeout(scrollToActive, 400);
        }
    }, [loading, activeWeek, selectedCourse, authorizedCourses]);

    const handleCourseChange = (course) => {
        setSelectedCourse(course);
        setActiveWeek(currentRealWeek); // Reset view to the LIVE week
    };

    const activeCourseSyllabus = syllabusData.filter(item => {
        const apiCourse = normalize(item.course_name || item.class_grade || item.course);
        const sel = normalize(selectedCourse);
        return sel === apiCourse || sel.includes(apiCourse) || apiCourse.includes(sel);
    });

    const activeLessonData = activeCourseSyllabus.find(l => parseInt(l.week_number || l.week) === activeWeek);

    // =======================================================================
    // THE 12-WEEK ADMIN LOCK ENGINE
    // =======================================================================
    const isActiveWeekLocked = activeWeek > currentRealWeek + 12;

    const getYouTubeId = (url) => {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/lesson/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
  FcApproval, FcIdea, FcReading, FcPackage, 
  FcQuestions, FcGraduationCap, FcSurvey, FcHome, FcBookmark 
} from "react-icons/fc";

export default function SchoolSyllabusModule() {
    const [school, setSchool] = useState(null);
    const [authorizedCourses, setAuthorizedCourses] = useState([]);
    const [syllabusData, setSyllabusData] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [selectedCourse, setSelectedCourse] = useState('');
    
    // Timeline States
    const [currentRealWeek, setCurrentRealWeek] = useState(1);
    const [activeWeek, setActiveWeek] = useState(1);
    const sliderRef = useRef(null);

    // Premium Pop-up viewer states (Imported from Student UI)
    const [lightboxIndex, setLightboxIndex] = useState(null);
    const [dragOffset, setDragOffset] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [slideDirection, setSlideDirection] = useState('next');
    const touchStartX = useRef(0);

    // FIXED: Exactly 48 Weeks for the Jan-Dec Session
    const totalWeeks = 48; 
    const weeksArray = Array.from({ length: totalWeeks }, (_, i) => i + 1);

    const normalize = (str) => (str || '').toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim();
	
	// NEW: Safely extracts "Primary I" from "Art & Craft - Primary I"
    const extractCourseName = (fullCourseString) => {
        if (!fullCourseString) return '';
        const parts = fullCourseString.split(' - ');
        const rawCourse = parts.length > 1 ? parts[1] : parts[0];
        return normalize(rawCourse);
    };

    // Prevent background scrolling when lightbox is open
    useEffect(() => {
        if (lightboxIndex !== null) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
            setDragOffset(0);
        }
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/login/page.jsx
--------------------------------------------------

"use client";
import React, { useState } from 'react';

export default function SchoolLogin() {
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setLoading(true); setError('');
        
        try {
            const res = await fetch('https://cfac.in/api/school/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, password })
            });
            const data = await res.json();
            
            if (res.ok) {
                // Securely store the school's session data and their toggle switches!
                localStorage.setItem('cfac_school_admin', JSON.stringify(data.school));
                window.location.href = '/school-portal';
            } else {
                setError(data.error || 'Login failed');
            }
        } catch (err) {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/notices/page -notice.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolNoticeBoard() {
    const [school, setSchool] = useState(null);
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); 
    const [showForm, setShowForm] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        priority: 'Normal',
        audience: 'All',
        date_posted: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        fetchNotices(parsedSchool);
    }, []);

    // BULLETPROOF OMNI-PARSER: Decodes any format Super Admin uses safely
    const getTargets = (n) => {
        try {
            let t = n.target_schools || n.school_code || 'ALL';
            let str = String(t).toUpperCase();
            str = str.replace(/[\[\]"']/g, ''); // Strips out JSON brackets and quotes
            return str.split(',').map(s => s.trim());
        } catch (e) {
            return ['ALL'];
        }
    };

    const fetchNotices = async (currentSchool) => {
        try {
            // CACHE BUSTER: Forces the browser to grab the freshest data from the DB so new notices never "vanish"
            const res = await fetch(`https://cfac.in/api/notices?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedNotices = Array.isArray(data) ? data.filter(notice => {
                    const targets = getTargets(notice);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                isolatedNotices.sort((a, b) => {
                    const dateA = a.created_at || a.date_posted;
                    const dateB = b.created_at || b.date_posted;
                    return new Date(dateB) - new Date(dateA);
                });
                
                setNotices(isolatedNotices);
            }
        } catch (error) {
            console.error("Failed to fetch notices.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);

        const payload = {
            title: formData.title,
            content: formData.content,
            date_posted: formData.date_posted,
            priority: formData.priority,
            audience: formData.audience,
            target_schools: JSON.stringify([school.code]), 
            school_code: school.code, 
            publisher: school.name, 
            posted_by: school.code // HIDDEN TRACKER: 100% guarantees it lands in "My Broadcasts" tab
        };

        try {
            const res = await fetch('https://cfac.in/api/notices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setShowForm(false);
                setFormData({ title: '', content: '', priority: 'Normal', audience: 'All', date_posted: new Date().toISOString().split('T')[0] });
                fetchNotices(school);
                setActiveTab('MINE'); 
            } else {
                alert("Failed to publish notice.");
            }
        } catch (error) {
            alert("Network Error.");
        } finally {
            setFormLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this notice permanently? It will be removed from your students' portals.")) return;
        
        try {
            const res = await fetch(`https://cfac.in/api/notices/${id}`, { method: 'DELETE' });
            if (res.ok) fetchNotices(school);
        } catch (error) {
            alert("Network error.");
        }
    };

    // =======================================================================
    // BULLETPROOF TAB FILTERING 
    // =======================================================================
    const isMyBroadcast = (n) => {
        // Trims hidden spaces and standardizes case to prevent matching errors
        const pub = (n.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        const postedBy = (n.posted_by || '').trim().toLowerCase();
        const myCode = (school?.code || '').trim().toLowerCase();

        if (pub === myName && myName !== '') return true;
        if (postedBy === myCode && myCode !== '') return true; // Uses the hidden tracker
        return false;
    };

    const hqNotices = notices.filter(n => !isMyBroadcast(n));
    const myNotices = notices.filter(n => isMyBroadcast(n));

    const displayNotices = activeTab === 'HQ' ? hqNotices : myNotices;

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/notices/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolNoticeBoard() {
    const [school, setSchool] = useState(null);
    const [notices, setNotices] = useState([]);
    const [loading, setLoading] = useState(true);
    
    const [activeTab, setActiveTab] = useState('HQ'); 
    const [showForm, setShowForm] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        priority: 'Normal',
        audience: 'All',
        date_posted: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        fetchNotices(parsedSchool);
    }, []);

    // BULLETPROOF OMNI-PARSER: Decodes any format Super Admin uses safely
    const getTargets = (n) => {
        try {
            let t = n.target_schools || n.school_code || 'ALL';
            let str = String(t).toUpperCase();
            str = str.replace(/[\[\]"']/g, ''); // Strips out JSON brackets and quotes
            return str.split(',').map(s => s.trim());
        } catch (e) {
            return ['ALL'];
        }
    };

    const fetchNotices = async (currentSchool) => {
        try {
            // CACHE BUSTER: Forces the browser to grab the freshest data from the DB so new notices never "vanish"
            const res = await fetch(`https://cfac.in/api/notices?t=${new Date().getTime()}`, {
                headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
            });
            
            if (res.ok) {
                const data = await res.json();
                
                const isolatedNotices = Array.isArray(data) ? data.filter(notice => {
                    const targets = getTargets(notice);
                    const myCode = String(currentSchool.code).trim().toUpperCase();

                    if (targets.includes('ALL') || targets.length === 0) return true;
                    if (targets.includes(myCode)) return true;
                    return false;
                }) : [];
                
                isolatedNotices.sort((a, b) => {
                    const dateA = a.created_at || a.date_posted;
                    const dateB = b.created_at || b.date_posted;
                    return new Date(dateB) - new Date(dateA);
                });
                
                setNotices(isolatedNotices);
            }
        } catch (error) {
            console.error("Failed to fetch notices.", error);
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormLoading(true);

        const payload = {
            title: formData.title,
            content: formData.content,
            date_posted: formData.date_posted,
            priority: formData.priority,
            audience: formData.audience,
            target_schools: JSON.stringify([school.code]), 
            school_code: school.code, 
            publisher: school.name, 
            posted_by: school.code // HIDDEN TRACKER: 100% guarantees it lands in "My Broadcasts" tab
        };

        try {
            const res = await fetch('https://cfac.in/api/notices', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                setShowForm(false);
                setFormData({ title: '', content: '', priority: 'Normal', audience: 'All', date_posted: new Date().toISOString().split('T')[0] });
                fetchNotices(school);
                setActiveTab('MINE'); 
            } else {
                alert("Failed to publish notice.");
            }
        } catch (error) {
            alert("Network Error.");
        } finally {
            setFormLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this notice permanently? It will be removed from your students' portals.")) return;
        
        try {
            const res = await fetch(`https://cfac.in/api/notices/${id}`, { method: 'DELETE' });
            if (res.ok) fetchNotices(school);
        } catch (error) {
            alert("Network error.");
        }
    };

    // =======================================================================
    // BULLETPROOF TAB FILTERING 
    // =======================================================================
    const isMyBroadcast = (n) => {
        // Trims hidden spaces and standardizes case to prevent matching errors
        const pub = (n.publisher || '').trim().toLowerCase();
        const myName = (school?.name || '').trim().toLowerCase();
        const postedBy = (n.posted_by || '').trim().toLowerCase();
        const myCode = (school?.code || '').trim().toLowerCase();

        if (pub === myName && myName !== '') return true;
        if (postedBy === myCode && myCode !== '') return true; // Uses the hidden tracker
        return false;
    };

    const hqNotices = notices.filter(n => !isMyBroadcast(n));
    const myNotices = notices.filter(n => isMyBroadcast(n));

    const displayNotices = activeTab === 'HQ' ? hqNotices : myNotices;

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/olympiad/page.js
--------------------------------------------------

"use client";
import React, { useEffect, useState } from 'react';

export default function OlympiadComingSoon() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolOverview() {
    const [school, setSchool] = useState(null);
    const [stats, setStats] = useState({
        activeStudents: 0,
        pendingFees: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (stored) {
            const parsed = JSON.parse(stored);
            setSchool(parsed);
            fetchDashboardStats(parsed.code);
        } else {
            window.location.href = '/school-portal/login';
        }
    }, []);

    const fetchDashboardStats = async (schoolCode) => {
        try {
            // Hit the new, highly efficient stats endpoint
            const res = await fetch(`https://cfac.in/api/school/${schoolCode}/stats`);
            if (res.ok) {
                const data = await res.json();
                setStats({
                    activeStudents: data.activeStudents || 0,
                    pendingFees: data.pendingFees || 0
                });
            }
        } catch (e) {
            console.error("Failed to load dashboard stats", e);
        } finally {
            setLoading(false);
        }
    };

    if (!school || loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/payment-setup/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function PaymentSetupPage() {
    const [school, setSchool] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    
    // Modal States
    const [showTermsModal, setShowTermsModal] = useState(false);
    const [showDetailedTerms, setShowDetailedTerms] = useState(false);
    const [showCustomGatewayModal, setShowCustomGatewayModal] = useState(false);
    
    // Form States
    const [hasAgreed, setHasAgreed] = useState(false);
    const [processing, setProcessing] = useState(false);
    const [connectionIntent, setConnectionIntent] = useState(''); // 'new', 'existing', or 'custom'
    const [customProvider, setCustomProvider] = useState('');
    const [customNotes, setCustomNotes] = useState('');

    // ==========================================
    // RAZORPAY CONFIGURATION
    // ==========================================
    const RAZORPAY_CLIENT_ID = "SV3JKtCRizc3gs"; 
    const REDIRECT_URI = "https://cfac.in/api/razorpay/callback"; 
    const REFERRAL_LINK = "https://razorpay.com/partners/referral-link"; 

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (stored) {
            const parsed = JSON.parse(stored);
            fetchSchoolData(parsed.code);
        }
    }, []);

    const fetchSchoolData = async (code) => {
        try {
            const res = await fetch(`https://cfac.in/api/schools/code/${code}`);
            const data = await res.json();
            setSchool(data);
            let parsedFeatures = {};
            try { parsedFeatures = typeof data.features_config === 'string' ? JSON.parse(data.features_config) : data.features_config; } catch(e){}
            setFeatures(parsedFeatures || {});
        } catch (error) {
            console.error("Failed to fetch school data");
        } finally {
            setLoading(false);
        }
    };

    const handleAgreement = async () => {
        setProcessing(true);
        
        try {
            // 1. Send the agreement API call (Logs timestamp & Sends PDF Email from billing@cfac.in)
            await fetch(`https://cfac.in/api/schools/${school.id}/gateway-agreement`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    school_code: school.code, 
                    school_name: school.name, 
                    email: school.contact_email, 
                    principal_name: school.principal_name,
                    connection_intent: connectionIntent
                })
            });

            // 2. Route to the correct flow
            if (connectionIntent === 'existing') {
                const authUrl = `https://auth.razorpay.com/authorize?client_id=${RAZORPAY_CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=read_write&state=${school.code}`;
                window.location.href = authUrl;
            } else if (connectionIntent === 'new') {
                window.location.href = REFERRAL_LINK;
            }

        } catch (error) {
            alert("Failed to process agreement. Please check your connection.");
            setProcessing(false);
        }
    };

    const submitCustomGatewayRequest = async (e) => {
        e.preventDefault();
        setProcessing(true);
        try {
            await fetch(`https://cfac.in/api/schools/${school.id}/custom-gateway-request`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ provider_name: customProvider, custom_notes: customNotes })
            });
            setShowCustomGatewayModal(false);
            fetchSchoolData(school.code);
        } catch (err) {
            alert("Failed to submit request.");
        } finally {
            setProcessing(false);
        }
    };

    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/plans/page.jsx
--------------------------------------------------

"use client";
import React, { useState } from 'react';

export default function FeesPlanPage() {
    const [billingCycle, setBillingCycle] = useState('annual');

    return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/portal.cfac.in-school-portal-layout.js
--------------------------------------------------

"use client";
import React, { useEffect, useState } from 'react';

export default function SchoolPortalLayout({ children }) {
    const [school, setSchool] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentPath, setCurrentPath] = useState('');
    const [mounted, setMounted] = useState(false);

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [pageAnimation, setPageAnimation] = useState('app-page-enter');

    useEffect(() => {
        setMounted(true);
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        setCurrentPath(path);

        if (path === '/school-portal/login') {
            setLoading(false);
            return;
        }

        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }

        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);

        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedSchool.features_config || {};
                }
                setFeatures(liveFeatures);
                localStorage.setItem('cfac_school_admin', JSON.stringify({ ...parsedSchool, features_config: liveFeatures }));
                setLoading(false);
                
                // --- ADDED: SILENT BACKGROUND PRE-FETCH FOR INSTANT ANALYTICS ---
                fetch(`https://cfac.in/api/invoices/school/${parsedSchool.code}`)
                    .then(r => r.json())
                    .then(d => sessionStorage.setItem('cfac_inv_cache', JSON.stringify(d)))
                    .catch(()=>{});
            })
            .catch(err => {
                setFeatures(parsedSchool.features_config || {});
                setLoading(false);
            });fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedSchool.features_config || {};
                }
                setFeatures(liveFeatures);
                localStorage.setItem('cfac_school_admin', JSON.stringify({ ...parsedSchool, features_config: liveFeatures }));
                setLoading(false);
                
                // --- ADDED: SILENT BACKGROUND PRE-FETCH FOR INSTANT ANALYTICS ---
                fetch(`https://cfac.in/api/invoices/school/${parsedSchool.code}`)
                    .then(r => r.json())
                    .then(d => sessionStorage.setItem('cfac_inv_cache', JSON.stringify(d)))
                    .catch(()=>{});
            })
            .catch(err => {
                setFeatures(parsedSchool.features_config || {});
                setLoading(false);
            });
    }, []);

    // Global Mobile Table Auto-Cardizer
    useEffect(() => {
        let timeoutId;
        const enhanceTables = () => {
            if (window.innerWidth > 768) return; 
            
            const tables = document.querySelectorAll('table:not(.mobile-optimized)');
            tables.forEach(table => {
                const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.innerText || th.textContent || 'Details');
                if (headers.length === 0) return;
                
                table.querySelectorAll('tbody tr').forEach(row => {
                    row.querySelectorAll('td').forEach((cell, idx) => {
                        if (headers[idx] && !cell.hasAttribute('data-label')) {
                            cell.setAttribute('data-label', headers[idx]);
                        }
                    });
                });
                table.classList.add('mobile-optimized');
            });
        };

        enhanceTables(); 

        const observer = new MutationObserver((mutationsList) => {
            for (const mutation of mutationsList) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    clearTimeout(timeoutId);
                    timeoutId = setTimeout(enhanceTables, 150);
                    break;
                }
            }
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/registry/page - Copy (2).jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    FaWallet, FaHistory, FaTimes, FaGraduationCap, FaFileExcel, FaFilePdf, 
    FaSearch, FaEye, FaEdit, FaPause, FaPlay, FaMoneyBillWave, FaExclamationCircle, 
    FaStar, FaInfoCircle, FaPaperclip, FaLock, FaTrashAlt, FaCheckCircle, 
    FaExclamationTriangle, FaCheck, FaSave, FaHourglassHalf, FaPhoneAlt, FaEnvelope, 
    FaClipboardList, FaUserEdit, FaFileInvoiceDollar, FaCamera
} from 'react-icons/fa';

export default function SchoolStudentRegistry() {
    const [school, setSchool] = useState(null);
    const [permissions, setPermissions] = useState({});
    
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mounted, setMounted] = useState(false);
	const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
    const fileInputRef = useRef(null);
    
    // --- PERFORMANCE OPTIMIZATION (INFINITE SCROLL STATE) ---
    const [visibleCount, setVisibleCount] = useState(20);
    const loaderRef = useRef(null); // <-- NEW: The tripwire reference

    const [activeTab, setActiveTab] = useState('Active'); 
    const [courseFilter, setCourseFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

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

    useEffect(() => {
        setMounted(true);
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        const regConfig = parsedSchool.features_config?.student_registry || {};
        setPermissions({
            download_report: regConfig.download_report !== false,
            edit_profile: regConfig.edit_profile !== false,
            mark_fees_cash: regConfig.mark_fees_cash !== false,
            suspend_students: regConfig.suspend_students !== false,
            student_timeline: regConfig.student_timeline !== false,
			update_photo: regConfig.update_photo !== false
        });

        fetchMyStudents(parsedSchool.code);
    }, []);

    // --- NEW: BULLETPROOF INFINITE SCROLL (INTERSECTION OBSERVER) ---
    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    setVisibleCount((prev) => prev + 20); // Load 20 more when the bottom is hit
                }
            },
            { threshold: 0.1 } // Triggers slightly before they actually hit the absolute bottom
        );

        if (loaderRef.current) {
            observer.observe(loaderRef.current);
        }

        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/registry/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; // IMPORTED PORTALS TO FIX LAYOUT BUG!

export default function SchoolStudentRegistry() {
    const [school, setSchool] = useState(null);
    const [permissions, setPermissions] = useState({});
    
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mounted, setMounted] = useState(false); // NEEDED FOR PORTALS
    
    const [activeTab, setActiveTab] = useState('Active'); 
    const [courseFilter, setCourseFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const [viewStudent, setViewStudent] = useState(null);
    const [editStudent, setEditStudent] = useState(null);
    const [cashStudent, setCashStudent] = useState(null);
    
    const [studentInvoices, setStudentInvoices] = useState([]);
    const [invoiceLoading, setInvoiceLoading] = useState(false);

    // --- TIMELINE STATE ---
    const [timeline, setTimeline] = useState([]);
    const [timelineLoading, setTimelineLoading] = useState(false);
    const [newTimeline, setNewTimeline] = useState({ title: '', category: 'Info', message: '', is_visible_to_student: false, attachment: null });
    const [isSubmittingTimeline, setIsSubmittingTimeline] = useState(false);
    const [editTimelineId, setEditTimelineId] = useState(null); // Tracks if we are editing an entry

    useEffect(() => {
        setMounted(true);
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        const regConfig = parsedSchool.features_config?.student_registry || {};
        setPermissions({
            download_report: regConfig.download_report !== false,
            edit_profile: regConfig.edit_profile !== false,
            mark_fees_cash: regConfig.mark_fees_cash !== false,
            suspend_students: regConfig.suspend_students !== false,
            student_timeline: regConfig.student_timeline !== false
        });

        fetchMyStudents(parsedSchool.code);
    }, []);

    const fetchMyStudents = async (code) => {
        try {
            const res = await fetch('https://cfac.in/api/students');
            if (res.ok) {
                const allStudents = await res.json();
                const myStudents = allStudents.filter(s => s.school_code === code);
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
    }, [courseFilter, searchQuery, students]);

    const availableCourses = [...new Set(students.map(s => s.class_grade))].filter(Boolean);

    const activeStudents = filteredStudents.filter(s => s.enrollment_status === 'Active');
    const disabledStudents = filteredStudents.filter(s => s.enrollment_status === 'Disabled');

    let displayStudents = activeStudents;
    if (activeTab === 'Disabled') displayStudents = disabledStudents;

    const handleDisable = async (id) => {
        if(window.confirm("Are you sure you want to suspend this student? They will be immediately locked out of their portal.")) {
            try {
                const res = await fetch(`https://cfac.in/api/students/${id}/disable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Suspended Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to suspend student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    const handleEnable = async (id) => {
        if(window.confirm("Reactivate this student account and restore portal access?")) {
            try {
                const res = await fetch(`https://cfac.in/api/students/${id}/enable`, { method: 'PUT' });
                if(res.ok) { alert("Student ID Reactivated Successfully."); fetchMyStudents(school.code); } 
                else { alert("Failed to reactivate student."); }
            } catch(e) { alert("Network error."); }
        }
    };

    // --- TIMELINE LOGIC ---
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
            // Uses PUT if editing, POST if creating new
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
            case 'Warning': return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/registry/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { 
    FaWallet, FaHistory, FaTimes, FaGraduationCap, FaFileExcel, FaFilePdf, 
    FaSearch, FaEye, FaEdit, FaPause, FaPlay, FaMoneyBillWave, FaExclamationCircle, 
    FaStar, FaInfoCircle, FaPaperclip, FaLock, FaTrashAlt, FaCheckCircle, 
    FaExclamationTriangle, FaCheck, FaSave, FaHourglassHalf, FaPhoneAlt, FaEnvelope, 
    FaClipboardList, FaUserEdit, FaFileInvoiceDollar, FaCamera, FaClipboardCheck, FaLayerGroup
} from 'react-icons/fa';

export default function SchoolStudentRegistry() {
    const [school, setSchool] = useState(null);
    const [permissions, setPermissions] = useState({});
    
    const [students, setStudents] = useState([]);
    const [filteredStudents, setFilteredStudents] = useState([]);
    const [loading, setLoading] = useState(true);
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

    useEffect(() => {
        setMounted(true);
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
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

        fetchMyStudents(parsedSchool.code);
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

        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/results/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolResultsTerminal() {
  const [school, setSchool] = useState(null);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [session, setSession] = useState('2025-26'); 
  
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [marksData, setMarksData] = useState({}); 
  const [marksStatusData, setMarksStatusData] = useState({}); 
  
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  
  // New Report Engine State
  const [reportLoading, setReportLoading] = useState(false);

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
      fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
        .then(res => res.json())
        .then(data => setSchool(data))
        .catch(() => setSchool(parsedSchool));
        
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedStream, selectedCourse, session]);

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const fetchRules = async () => {
      try { 
          const res = await fetch('https://cfac.in/api/grading-rules'); 
          if (res.ok) {
              const rules = await res.json();
              setGradingRules({ grades: rules.filter(r => r.rule_type === 'Grade'), divisions: rules.filter(r => r.rule_type === 'Division') });
          }
      } catch (e) {}
  };

  const loadRoster = async () => {
      if (!school || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true); setHasLoaded(false); 
      try {
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === school.code && 
                  s.stream === selectedStream && 
                  s.class_grade === selectedCourse &&
                  s.enrollment_status === 'Active'
              );
              setStudents(filtered);
          }

          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          const marksRes = await fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              const statusMap = {};
              
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) { marksMap[m.student_id] = {}; statusMap[m.student_id] = {}; }
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
                  statusMap[m.student_id][m.subject_id] = m.status; // Captures 'Pending' or 'Approved'
              });
              setMarksData(marksMap);
              setMarksStatusData(statusMap);
          }
      } catch (err) { console.error("Failed to load roster", err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const handleMarkChange = (studentId, subjectId, value, maxMarks) => {
      let numVal = parseFloat(value);
      if (numVal > parseFloat(maxMarks)) {
          alert(`Marks cannot exceed the maximum of ${maxMarks} for this subject.`);
          return;
      }
      setMarksData(prev => ({ ...prev, [studentId]: { ...prev[studentId], [subjectId]: value } }));
  };

  const saveStudentMarks = async (student) => {
      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      
      const internalSubjects = subjects.filter(sub => sub.subject_name.includes('(Internal)'));
      
      const payload = {
          student_id: student.id, 
          registration_no: student.registration_no, 
          exam_session: session,
          status: 'Pending', // Signals CFAC HQ
          marks_data: internalSubjects.map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] || 0 }))
      };

      try {
          const res = await fetch('https://cfac.in/api/exam-marks/save', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) {
              setSuccessId(student.id); 
              setMarksStatusData(prev => {
                  const updatedStatuses = { ...prev[student.id] };
                  internalSubjects.forEach(sub => { 
                      if(studentMarks[sub.id] !== undefined && studentMarks[sub.id] !== '') {
                          updatedStatuses[sub.id] = 'Pending'; 
                      }
                  });
                  return { ...prev, [student.id]: updatedStatuses };
              });
              setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to submit marks for verification."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  // =========================================================================
  // RANK REPORT GENERATION ENGINE
  // =========================================================================
  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const generateRankReport = async (mode = 'course') => {
      if (mode === 'course' && (!selectedStream || !selectedCourse)) return alert("Please select a Stream and Course first.");
      
      setReportLoading(true);
      try {
          // Fetch Fresh Master Data
          const [stuRes, subRes, marksRes] = await Promise.all([
              fetch('https://cfac.in/api/students'),
              fetch('https://cfac.in/api/exam-subjects'),
              fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`)
          ]);

          const allStu = await stuRes.json();
          const allSub = await subRes.json();
          const allMarks = await marksRes.json();

          let myStudents = allStu.filter(s => s.school_code === school.code && s.enrollment_status === 'Active');
          
          if (mode === 'course') {
              myStudents = myStudents.filter(s => s.stream === selectedStream && s.class_grade === selectedCourse);
          }

          if (myStudents.length === 0) {
              alert("No active students found to generate a report.");
              setReportLoading(false);
              return;
          }

          // Group by Course exactly
          const groupedByCourse = {};
          myStudents.forEach(stu => {
              const courseKey = stu.class_grade; 
              if (!groupedByCourse[courseKey]) {
                  groupedByCourse[courseKey] = {
                      courseName: courseKey,
                      stream: stu.stream,
                      subjects: allSub.filter(sub => sub.stream === stu.stream && sub.course === courseKey).sort((a,b)=>a.order_index - b.order_index),
                      students: []
                  };
              }
              groupedByCourse[courseKey].students.push(stu);
          });

          // Calculate Ranks and Grades for each group
          Object.values(groupedByCourse).forEach(group => {
              group.students.forEach(stu => {
                  let totalMax = 0;
                  let totalObtained = 0;
                  let hasFailed = false;
                  let subjectMarks = {};

                  group.subjects.forEach(sub => {
                      const markEntry = allMarks.find(m => m.student_id === stu.id && m.subject_id === sub.id);
                      const obtained = markEntry ? parseFloat(markEntry.marks_obtained) : 0;
                      const max = parseFloat(sub.max_marks);
                      const min = parseFloat(sub.min_marks);

                      totalMax += max;
                      totalObtained += obtained;
                      if (obtained < min) hasFailed = true;

                      subjectMarks[sub.id] = obtained;
                  });

                  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
                  const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');

                  stu.totalMax = totalMax;
                  stu.totalObtained = totalObtained;
                  stu.percentage = percentage;
                  stu.division = division;
                  stu.hasFailed = hasFailed;
                  stu.subjectMarks = subjectMarks;
              });

              // Sort High to Low Percentage
              group.students.sort((a, b) => b.percentage - a.percentage);
              
              // Assign Ranks based on sorted order
              let currentRank = 1;
              group.students.forEach(stu => { stu.rank = currentRank++; });
          });

          // Generate the PDF HTML
          const printWindow = window.open('', '_blank');
          const html = `
              <html>
              <head>
                  <title>Rank Report - ${school.name}</title>
                  <style>
                      body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #1e293b; }
                      .header { text-align: center; border-bottom: 4px solid #059669; padding-bottom: 20px; margin-bottom: 30px; }
                      .school-name { font-size: 28px; font-weight: 900; color: #064e3b; margin: 0; text-transform: uppercase; }
                      .report-title { font-size: 16px; color: #64748b; margin: 10px 0 0 0; letter-spacing: 2px; text-transform: uppercase; }
                      .course-section { margin-bottom: 50px; page-break-inside: avoid; }
                      .course-title { font-size: 18px; color: #0f172a; margin-bottom: 15px; border-left: 5px solid #f59e0b; padding-left: 12px; text-transform: uppercase; background: #f8fafc; padding-top: 8px; padding-bottom: 8px; }
                      table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
                      th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: center; }
                      th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; font-weight: bold; }
                      td.text-left { text-align: left; }
                      .rank-col { font-weight: 900; color: #0f172a; font-size: 13px; background: #f8fafc; }
                      .fail-text { color: #ef4444; font-weight: bold; }
                      .pass-text { color: #10b981; font-weight: bold; }
                  </style>
              </head>
              <body>
                  <div class="header">
                      ${school?.logo_url ? `<img src="${getImageUrl(school.logo_url)}" style="max-height: 80px; margin-bottom: 15px; object-fit: contain;" crossOrigin="anonymous" />` : ''}
                      <h1 class="school-name">${school.name}</h1>
                      <h2 class="report-title">Official Student Rank & Performance Report</h2>
                      <p style="margin-top: 8px; color: #64748b; font-size: 12px; font-weight: bold;">Session: ${session} | Scope: ${mode === 'all' ? 'All Courses (Master Report)' : selectedCourse.replace('Art & Craft - ', '')}</p>
                  </div>

                  ${Object.values(groupedByCourse).map(group => `
                      <div class="course-section">
                          <h3 class="course-title">${group.courseName.replace('Art & Craft - ', '')} <span style="font-size:12px; color:#64748b; margin-left: 10px; font-weight:normal;">(${group.students.length} Students)</span></h3>
                          ${group.students.length === 0 ? '<p style="color:#64748b; font-style:italic;">No active students in this course.</p>' : `
                          <table>
                              <thead>
                                  <tr>
                                      <th>Rank</th>
                                      <th class="text-left">Student Details</th>
                                      ${group.subjects.map(sub => `<th>${sub.subject_name.replace(' (Internal)', '')}<br/><span style="font-size:9px; color:#64748b">Max: ${sub.max_marks}</span></th>`).join('')}
                                      <th style="background:#e2e8f0;">Total Marks<br/><span style="font-size:9px; color:#64748b">Max: ${group.subjects.reduce((sum, s)=>sum+parseFloat(s.max_marks),0)}</span></th>
                                      <th>Percentage</th>
                                      <th>Grade/Div</th>
                                  </tr>
                              </thead>
                              <tbody>
                                  ${group.students.map(stu => `
                                      <tr>
                                          <td class="rank-col">#${stu.rank}</td>
                                          <td class="text-left">
                                              <strong style="font-size:12px;">${stu.name}</strong><br/>
                                              <span style="font-family: monospace; font-size: 10px; color:#64748b;">${stu.registration_no}</span>
                                          </td>
                                          ${group.subjects.map(sub => `<td style="font-weight: 500;">${stu.subjectMarks[sub.id]}</td>`).join('')}
                                          <td style="font-weight: 900; background:#f8fafc;">${stu.totalObtained}</td>
                                          <td style="font-weight: bold;">${stu.percentage.toFixed(2)}%</td>
                                          <td class="${stu.hasFailed ? 'fail-text' : 'pass-text'}">${stu.division}</td>
                                      </tr>
                                  `).join('')}
                              </tbody>
                          </table>
                          `}
                      </div>
                  `).join('')}

                  <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                      <p style="margin:0 0 10px 0;">Generated on: ${new Date().toLocaleString('en-IN')}</p>
                      <img src="/logo 2.png" style="max-height: 40px; object-fit: contain;" crossOrigin="anonymous" />
                      <p style="margin:5px 0 0 0; font-weight: bold; font-size:11px; color:#475569;">Powered by CFAC Smart ERP</p>
                  </div>
              </body>
              </html>
          `;
          printWindow.document.write(html);
          printWindow.document.close();
          setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);

      } catch(err) {
          console.error(err);
          alert("Failed to generate report. Please check your connection.");
      } finally {
          setReportLoading(false);
      }
  };

  const uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  if (!school) return null;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/results/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect } from 'react';

export default function SchoolResultsTerminal() {
  const [school, setSchool] = useState(null);
  const [dbStreams, setDbStreams] = useState([]);
  const [gradingRules, setGradingRules] = useState({ grades: [], divisions: [] });
  
  const [selectedStream, setSelectedStream] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const currentYear = new Date().getFullYear();
  const [session, setSession] = useState(currentYear.toString()); 
  const availableSessions = Array.from({length: 6}, (_, i) => (currentYear + 1 - i).toString());
  
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [marksData, setMarksData] = useState({}); 
  const [marksStatusData, setMarksStatusData] = useState({}); 
  
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false); 
  const [savingId, setSavingId] = useState(null);
  const [successId, setSuccessId] = useState(null);
  
  // New Report Engine State
  const [reportLoading, setReportLoading] = useState(false);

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
      fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
        .then(res => res.json())
        .then(data => setSchool(data))
        .catch(() => setSchool(parsedSchool));
        
      fetchStreams();
      fetchRules();
  }, []);

  useEffect(() => { setHasLoaded(false); }, [selectedStream, selectedCourse, session]);

  const fetchStreams = async () => {
      try { const res = await fetch('https://cfac.in/api/streams'); if (res.ok) setDbStreams(await res.json()); } catch (e) {}
  };

  const fetchRules = async () => {
      try { 
          const res = await fetch('https://cfac.in/api/grading-rules'); 
          if (res.ok) {
              const rules = await res.json();
              setGradingRules({ grades: rules.filter(r => r.rule_type === 'Grade'), divisions: rules.filter(r => r.rule_type === 'Division') });
          }
      } catch (e) {}
  };

  const loadRoster = async () => {
      if (!school || !selectedStream || !selectedCourse || !session) return;
      
      setLoading(true); setHasLoaded(false); 
      try {
          const stuRes = await fetch('https://cfac.in/api/students');
          if (stuRes.ok) {
              const allStudents = await stuRes.json();
              const filtered = allStudents.filter(s => 
                  s.school_code === school.code && 
                  s.stream === selectedStream && 
                  s.class_grade === selectedCourse &&
                  s.enrollment_status === 'Active'
              );
              setStudents(filtered);
          }

          const subRes = await fetch(`https://cfac.in/api/exam-subjects?stream=${encodeURIComponent(selectedStream)}&course=${encodeURIComponent(selectedCourse)}`);
          if (subRes.ok) setSubjects(await subRes.json());

          const marksRes = await fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`);
          if (marksRes.ok) {
              const existingMarks = await marksRes.json();
              const marksMap = {};
              const statusMap = {};
              
              existingMarks.forEach(m => {
                  if (!marksMap[m.student_id]) { marksMap[m.student_id] = {}; statusMap[m.student_id] = {}; }
                  marksMap[m.student_id][m.subject_id] = m.marks_obtained;
                  statusMap[m.student_id][m.subject_id] = m.status; // Captures 'Pending' or 'Approved'
              });
              setMarksData(marksMap);
              setMarksStatusData(statusMap);
          }
      } catch (err) { console.error("Failed to load roster", err); } finally { setLoading(false); setHasLoaded(true); }
  };

  const handleMarkChange = (studentId, subjectId, value, maxMarks) => {
      let numVal = parseFloat(value);
      if (numVal > parseFloat(maxMarks)) {
          alert(`Marks cannot exceed the maximum of ${maxMarks} for this subject.`);
          return;
      }
      setMarksData(prev => ({ ...prev, [studentId]: { ...prev[studentId], [subjectId]: value } }));
  };

  const saveStudentMarks = async (student) => {
      setSavingId(student.id);
      const studentMarks = marksData[student.id] || {};
      const currentStatuses = marksStatusData[student.id] || {};
      
      // ONLY send Internal subjects that have marks AND are not already locked by CFAC
      const validMarksData = subjects
          .filter(sub => 
              sub.subject_name.includes('(Internal)') && 
              studentMarks[sub.id] !== undefined && 
              studentMarks[sub.id] !== '' &&
              currentStatuses[sub.id] !== 'Approved'
          )
          .map(sub => ({ subject_id: sub.id, marks_obtained: studentMarks[sub.id] }));

      if (validMarksData.length === 0) {
          alert("No new or editable marks to submit.");
          setSavingId(null);
          return;
      }
      
      const payload = {
          student_id: student.id, 
          registration_no: student.registration_no, 
          exam_session: session,
          status: 'Pending',
          marks_data: validMarksData
      };

      try {
          const res = await fetch('https://cfac.in/api/exam-marks/save', {
              method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
          });
          if (res.ok) {
              setSuccessId(student.id); 
              setMarksStatusData(prev => {
                  const updatedStatuses = { ...prev[student.id] };
                  validMarksData.forEach(m => { updatedStatuses[m.subject_id] = 'Pending'; });
                  return { ...prev, [student.id]: updatedStatuses };
              });
              setTimeout(() => setSuccessId(null), 3000);
          } else { alert("Failed to submit marks for verification."); }
      } catch (err) { alert("Network Error."); } finally { setSavingId(null); }
  };

  // =========================================================================
  // RANK REPORT GENERATION ENGINE
  // =========================================================================
  const getRuleName = (percent, ruleArray, defaultName) => {
      const match = ruleArray.find(r => percent >= parseFloat(r.min_percent) && percent <= parseFloat(r.max_percent));
      return match ? match.name : defaultName;
  };

  const generateRankReport = async (mode = 'course') => {
      if (mode === 'course' && (!selectedStream || !selectedCourse)) return alert("Please select a Stream and Course first.");
      
      setReportLoading(true);
      try {
          // Fetch Fresh Master Data
          const [stuRes, subRes, marksRes] = await Promise.all([
              fetch('https://cfac.in/api/students'),
              fetch('https://cfac.in/api/exam-subjects'),
              fetch(`https://cfac.in/api/exam-marks?session=${encodeURIComponent(session)}`)
          ]);

          const allStu = await stuRes.json();
          const allSub = await subRes.json();
          const allMarks = await marksRes.json();

          let myStudents = allStu.filter(s => s.school_code === school.code && s.enrollment_status === 'Active');
          
          if (mode === 'course') {
              myStudents = myStudents.filter(s => s.stream === selectedStream && s.class_grade === selectedCourse);
          }

          if (myStudents.length === 0) {
              alert("No active students found to generate a report.");
              setReportLoading(false);
              return;
          }

          // Group by Course exactly
          const groupedByCourse = {};
          myStudents.forEach(stu => {
              const courseKey = stu.class_grade; 
              if (!groupedByCourse[courseKey]) {
                  groupedByCourse[courseKey] = {
                      courseName: courseKey,
                      stream: stu.stream,
                      subjects: allSub.filter(sub => sub.stream === stu.stream && sub.course === courseKey).sort((a,b)=>a.order_index - b.order_index),
                      students: []
                  };
              }
              groupedByCourse[courseKey].students.push(stu);
          });

          // Calculate Ranks and Grades for each group
          Object.values(groupedByCourse).forEach(group => {
              group.students.forEach(stu => {
                  let totalMax = 0;
                  let totalObtained = 0;
                  let hasFailed = false;
                  let subjectMarks = {};

                  group.subjects.forEach(sub => {
                      const markEntry = allMarks.find(m => m.student_id === stu.id && m.subject_id === sub.id);
                      const obtained = markEntry ? parseFloat(markEntry.marks_obtained) : 0;
                      const max = parseFloat(sub.max_marks);
                      const min = parseFloat(sub.min_marks);

                      totalMax += max;
                      totalObtained += obtained;
                      if (obtained < min) hasFailed = true;

                      subjectMarks[sub.id] = obtained;
                  });

                  const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
                  const division = hasFailed ? 'Fail' : getRuleName(percentage, gradingRules.divisions, 'Pass');

                  stu.totalMax = totalMax;
                  stu.totalObtained = totalObtained;
                  stu.percentage = percentage;
                  stu.division = division;
                  stu.hasFailed = hasFailed;
                  stu.subjectMarks = subjectMarks;
              });

              // Sort High to Low Percentage
              group.students.sort((a, b) => b.percentage - a.percentage);
              
              // Assign Ranks based on sorted order
              let currentRank = 1;
              group.students.forEach(stu => { stu.rank = currentRank++; });
          });

          // Generate the PDF HTML
          const printWindow = window.open('', '_blank');
          const html = `
              <html>
              <head>
                  <title>Rank Report - ${school.name}</title>
                  <style>
                      body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; padding: 30px; color: #1e293b; }
                      .header { text-align: center; border-bottom: 4px solid #059669; padding-bottom: 20px; margin-bottom: 30px; }
                      .school-name { font-size: 28px; font-weight: 900; color: #064e3b; margin: 0; text-transform: uppercase; }
                      .report-title { font-size: 16px; color: #64748b; margin: 10px 0 0 0; letter-spacing: 2px; text-transform: uppercase; }
                      .course-section { margin-bottom: 50px; page-break-inside: avoid; }
                      .course-title { font-size: 18px; color: #0f172a; margin-bottom: 15px; border-left: 5px solid #f59e0b; padding-left: 12px; text-transform: uppercase; background: #f8fafc; padding-top: 8px; padding-bottom: 8px; }
                      table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
                      th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: center; }
                      th { background-color: #f1f5f9; color: #334155; text-transform: uppercase; font-weight: bold; }
                      td.text-left { text-align: left; }
                      .rank-col { font-weight: 900; color: #0f172a; font-size: 13px; background: #f8fafc; }
                      .fail-text { color: #ef4444; font-weight: bold; }
                      .pass-text { color: #10b981; font-weight: bold; }
                  </style>
              </head>
              <body>
                  <div class="header">
                      ${school?.logo_url ? `<img src="${getImageUrl(school.logo_url)}" style="max-height: 80px; margin-bottom: 15px; object-fit: contain;" crossOrigin="anonymous" />` : ''}
                      <h1 class="school-name">${school.name}</h1>
                      <h2 class="report-title">Official Student Rank & Performance Report</h2>
                      <p style="margin-top: 8px; color: #64748b; font-size: 12px; font-weight: bold;">Session: ${session} | Scope: ${mode === 'all' ? 'All Courses (Master Report)' : selectedCourse.replace('Art & Craft - ', '')}</p>
                  </div>

                  ${Object.values(groupedByCourse).map(group => `
                      <div class="course-section">
                          <h3 class="course-title">${group.courseName.replace('Art & Craft - ', '')} <span style="font-size:12px; color:#64748b; margin-left: 10px; font-weight:normal;">(${group.students.length} Students)</span></h3>
                          ${group.students.length === 0 ? '<p style="color:#64748b; font-style:italic;">No active students in this course.</p>' : `
                          <table>
                              <thead>
                                  <tr>
                                      <th>Rank</th>
                                      <th class="text-left">Student Details</th>
                                      ${group.subjects.map(sub => `<th>${sub.subject_name.replace(' (Internal)', '')}<br/><span style="font-size:9px; color:#64748b">Max: ${sub.max_marks}</span></th>`).join('')}
                                      <th style="background:#e2e8f0;">Total Marks<br/><span style="font-size:9px; color:#64748b">Max: ${group.subjects.reduce((sum, s)=>sum+parseFloat(s.max_marks),0)}</span></th>
                                      <th>Percentage</th>
                                      <th>Grade/Div</th>
                                  </tr>
                              </thead>
                              <tbody>
                                  ${group.students.map(stu => `
                                      <tr>
                                          <td class="rank-col">#${stu.rank}</td>
                                          <td class="text-left">
                                              <strong style="font-size:12px;">${stu.name}</strong><br/>
                                              <span style="font-family: monospace; font-size: 10px; color:#64748b;">${stu.registration_no}</span>
                                          </td>
                                          ${group.subjects.map(sub => `<td style="font-weight: 500;">${stu.subjectMarks[sub.id]}</td>`).join('')}
                                          <td style="font-weight: 900; background:#f8fafc;">${stu.totalObtained}</td>
                                          <td style="font-weight: bold;">${stu.percentage.toFixed(2)}%</td>
                                          <td class="${stu.hasFailed ? 'fail-text' : 'pass-text'}">${stu.division}</td>
                                      </tr>
                                  `).join('')}
                              </tbody>
                          </table>
                          `}
                      </div>
                  `).join('')}

                  <div style="margin-top: 40px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 20px;">
                      <p style="margin:0 0 10px 0;">Generated on: ${new Date().toLocaleString('en-IN')}</p>
                      <img src="/logo 2.png" style="max-height: 40px; object-fit: contain;" crossOrigin="anonymous" />
                      <p style="margin:5px 0 0 0; font-weight: bold; font-size:11px; color:#475569;">Powered by CFAC Smart ERP</p>
                  </div>
              </body>
              </html>
          `;
          printWindow.document.write(html);
          printWindow.document.close();
          setTimeout(() => { printWindow.focus(); printWindow.print(); }, 800);

      } catch(err) {
          console.error(err);
          alert("Failed to generate report. Please check your connection.");
      } finally {
          setReportLoading(false);
      }
  };

  // Extract only the streams assigned to this specific school
  let uniqueStreams = [];
  if (school && school.streams_offered) {
      try {
          uniqueStreams = typeof school.streams_offered === 'string' 
              ? JSON.parse(school.streams_offered) 
              : school.streams_offered;
      } catch(e) {}
  } 
  
  if (uniqueStreams.length === 0) {
      uniqueStreams = [...new Set(dbStreams.map(s => s.category).filter(Boolean))];
  }

  const availableCourses = dbStreams.filter(s => s.category === selectedStream).map(s => s.name);

  if (!school) return null;

  return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/revenue-analytics/page - Copy.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { 
    MdTrendingUp, MdAccountBalanceWallet, MdChevronLeft, MdChevronRight,
    MdWarningAmber, MdCalculate, MdArrowBack, MdDomain, MdAssignmentInd, MdMoneyOff
} from 'react-icons/md';
import { 
    PieChart, Pie, Cell, ComposedChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer 
} from 'recharts';

const API_BASE_URL = 'https://cfac.in';

export default function RevenueIntelligence() {
    const [currentUser, setCurrentUser] = useState(null);
    const [isChiefAdmin, setIsChiefAdmin] = useState(false);
    
    const [schoolsList, setSchoolsList] = useState([]);
    const [selectedSchoolCode, setSelectedSchoolCode] = useState('');
    
    const [invoices, setInvoices] = useState([]);
    const [students, setStudents] = useState([]);
    const [activeStudentCount, setActiveStudentCount] = useState(0);
    const [extractedBaseFee, setExtractedBaseFee] = useState(0);
    const [manualBaseFee, setManualBaseFee] = useState(''); 
    
    const [selectedDate, setSelectedDate] = useState(new Date());
    
    // NEW: Interactive Chart & Projection States
    const [projectionMode, setProjectionMode] = useState('YTD'); // 'YTD' (Up to Present) or 'FullYear'
    const [chartView, setChartView] = useState('CashFlow'); // 'CashFlow' or 'RevenueTrend'

    const [loading, setLoading] = useState(true);

    // 1. Initial Load & Security Verification
    useEffect(() => {
        const initializeDashboard = async () => {
            const adminStr = localStorage.getItem('cfac_school_admin');
            const userStr = localStorage.getItem('user'); 
            
            let isSuper = false;
            if (userStr) {
                try {
                    const userObj = JSON.parse(userStr);
                    if (userObj.role === 'Super Admin' || userObj.role === 'Admin' || userObj.id === 1) {
                        isSuper = true;
                        setIsChiefAdmin(true);
                    }
                } catch(e){}
            }

            if (!adminStr && !isSuper) {
                window.location.href = '/school-portal/login';
                return;
            }

            const parsedSchool = adminStr ? JSON.parse(adminStr) : null;
            setCurrentUser(parsedSchool);

            try {
                if (isSuper) {
                    const schoolRes = await fetch(`${API_BASE_URL}/api/schools`);
                    if (schoolRes.ok) {
                        const schoolsData = await schoolRes.json();
                        setSchoolsList(schoolsData);
                        if (schoolsData.length > 0) setSelectedSchoolCode(schoolsData[0].code);
                    }
                } else {
                    setSelectedSchoolCode(parsedSchool.code);
                    setSchoolsList([parsedSchool]); 
                }
            } catch (err) {
                console.error("Initialization error:", err);
            }
        };
        initializeDashboard();
    }, []);

    // 2. Dynamic Fetching for Selected School
    useEffect(() => {
        if (!selectedSchoolCode) return;

        const fetchSchoolData = async () => {
            setLoading(true);
            try {
                const invRes = await fetch(`${API_BASE_URL}/api/invoices/school/${selectedSchoolCode}`);
                if (invRes.ok) setInvoices(await invRes.json());

                const statsRes = await fetch(`${API_BASE_URL}/api/school/${selectedSchoolCode}/stats`);
                if (statsRes.ok) {
                    const statsData = await statsRes.json();
                    setActiveStudentCount(statsData.activeStudents || 0);
                }
                
                const stuRes = await fetch(`${API_BASE_URL}/api/students`);
                if (stuRes.ok) {
                    const allStudents = await stuRes.json();
                    setStudents(allStudents.filter(s => s.school_code === selectedSchoolCode));
                }

                const feeRes = await fetch(`${API_BASE_URL}/api/fee-structures`);
                if (feeRes.ok) {
                    const allFees = await feeRes.json();
                    const schoolFees = allFees.filter(f => f.school_code === selectedSchoolCode);
                    
                    const recurringFees = schoolFees.filter(f => 
                        !f.fee_category.toLowerCase().includes('admission') && 
                        !f.fee_category.toLowerCase().includes('annual') && 
                        !f.fee_category.toLowerCase().includes('exam') && 
                        !f.fee_category.toLowerCase().includes('registration')
                    );
                    
                    let targetFees = recurringFees.length > 0 ? recurringFees : schoolFees;
                    
                    let modeFee = 350;
                    if (targetFees.length > 0) {
                        const feeCounts = {};
                        let maxCount = 0;
                        targetFees.forEach(f => {
                            const amt = parseFloat(f.amount);
                            if (amt > 0) {
                                feeCounts[amt] = (feeCounts[amt] || 0) + 1;
                                if (feeCounts[amt] > maxCount) {
                                    maxCount = feeCounts[amt];
                                    modeFee = amt;
                                }
                            }
                        });
                    }
                    
                    setExtractedBaseFee(modeFee);
                    setManualBaseFee(''); 
                }
            } catch (err) {
                console.error("Failed to load school analytical data", err);
            } finally {
                setLoading(false);
            }
        };

        fetchSchoolData();
    }, [selectedSchoolCode]);

    const activeBaseFee = manualBaseFee !== '' ? parseFloat(manualBaseFee) : extractedBaseFee;

    // =========================================================================
    // HEAVY ENGINE: All-Time Data & Charts (Respects "YTD" vs "Full Year" Mode)
    // =========================================================================
    const globalMetrics = useMemo(() => {
        let totalBilled = 0;        
        let totalRealized = 0;      
        let totalConcessions = 0;   
        let badDebt = 0;            
        let recoverableDues = 0;    
        
        const dropoutsList = [];
        const concessionsList = [];
        
        const monthlyTrendMap = {}; // Maps by DUE DATE (Ledger Trend)
        const cashFlowMap = {};     // Maps by PAYMENT DATE (Cash Flow)
        
        const currentYear = new Date().getFullYear();
        const currentMonthIndex = new Date().getMonth(); // 0 to 11
        
        let totalLateJoinerMonths = 0;
        let lateJoinerCount = 0;

        const maxMonth = projectionMode === 'YTD' ? currentMonthIndex : 11;

        // Pre-fill the X-Axis so empty months still show up beautifully on the graph
        for(let i=0; i<=maxMonth; i++) {
             const mKey = `${currentYear}-${String(i+1).padStart(2, '0')}`;
             const mLabel = new Date(currentYear, i, 1).toLocaleString('default', { month: 'short' });
             cashFlowMap[mKey] = { sortKey: mKey, name: mLabel, Online: 0, Cash: 0, Total: 0 };
             monthlyTrendMap[mKey] = { sortKey: mKey, name: mLabel, Realized: 0, Pending: 0, Lost: 0, CollectionRate: 0 };
        }

        // Opportunity Loss Math
        students.forEach(s => {
            if (s.enrollment_status === 'Active') {
                const stuInvoices = invoices.filter(i => i.student_id === s.id);
                const thisYearMonths = stuInvoices
                    .map(i => i.due_date || i.created_at ? new Date(i.due_date || i.created_at) : null)
                    .filter(d => d && d.getFullYear() === currentYear)
                    .map(d => d.getMonth());
                
                if (thisYearMonths.length > 0) {
                    const earliestMonth = Math.min(...thisYearMonths);
                    
                    // Skip if their earliest invoice is in the future and we are in "Up To Present" mode
                    if (projectionMode === 'YTD' && earliestMonth > currentMonthIndex) return;

                    if (earliestMonth > 0) { 
                        lateJoinerCount++;
                        totalLateJoinerMonths += earliestMonth;
                    }
                }
            }
        });
        
        const unbilledOpportunityLoss = totalLateJoinerMonths * activeBaseFee;

        // Process All Invoices
        invoices.forEach(inv => {
            if (!inv) return;

            const paidAmt = parseFloat(inv.amount) || 0;
            const origAmt = parseFloat(inv.original_amount) || paidAmt;
            const discount = origAmt > paidAmt ? (origAmt - paidAmt) : 0;
            const isSuspended = ['Disabled', 'Dropped', 'Graduated'].includes(inv.enrollment_status);

            // 1. CASH FLOW MAPPING (Strictly by Payment Date)
            if (inv.status === 'Paid' && inv.paid_on) {
                const pd = new Date(inv.paid_on);
                if (pd.getFullYear() === currentYear) {
                    const pdMonthKey = `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}`;
                    
                    // Add month if it was skipped in pre-fill (e.g. paying in advance)
                    if (!cashFlowMap[pdMonthKey]) {
                        const mLabel = pd.toLocaleString('default', { month: 'short' });
                        cashFlowMap[pdMonthKey] = { sortKey: pdMonthKey, name: mLabel, Online: 0, Cash: 0, Total: 0 };
                    }
                    
                    const transactionText = (inv.transaction_id || '').toLowerCase();
                    const methodText = (inv.payment_method || '').toLowerCase();
                    
                    let isDigital = false;
                    if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_') || methodText === 'upi' || transactionText.includes('premium qr')) {
                        isDigital = true;
                    }
                    const isWaived = transactionText === 'waived-academic' || methodText === 'waived-academic';

                    if (!isWaived) {
                        if (isDigital) cashFlowMap[pdMonthKey].Online += paidAmt;
                        else cashFlowMap[pdMonthKey].Cash += paidAmt;
                        
                        cashFlowMap[pdMonthKey].Total += paidAmt;
                    }
                }
            }

            // 2. LEDGER MAPPING (By Due Date / Billing Date)
            const dateStr = inv.due_date || inv.created_at;
            if (!dateStr) return;

            const d = new Date(dateStr);

            // Restrict calculations strictly to the Current Academic Year
            if (d.getFullYear() === currentYear) {
                
                // FILTER: Ignore Future Billed Invoices if "Up To Present" (YTD) mode is active
                if (projectionMode === 'YTD' && d.getMonth() > currentMonthIndex) {
                    return; 
                }
                
                totalBilled += origAmt;
                totalConcessions += discount;
                
                if (discount > 0 && inv.status === 'Paid') {
                    concessionsList.push({ name: inv.student_name, reg: inv.registration_no, course: inv.course_name, discount, remark: inv.concession_remarks || 'Manual Discount' });
                }

                if (inv.status === 'Paid') {
                    totalRealized += paidAmt;
                } else {
                    if (isSuspended) {
                        badDebt += paidAmt;
                        dropoutsList.push({ name: inv.student_name, reg: inv.registration_no, phone: inv.contact_phone, amount: paidAmt });
                    } else {
                        recoverableDues += paidAmt;
                    }
                }

                const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                
                if (!monthlyTrendMap[monthKey]) {
                    const monthLabel = d.toLocaleString('default', { month: 'short' });
                    monthlyTrendMap[monthKey] = { sortKey: monthKey, name: monthLabel, Realized: 0, Pending: 0, Lost: 0 };
                }
                
                if (inv.status === 'Paid') monthlyTrendMap[monthKey].Realized += paidAmt;
                else if (isSuspended) monthlyTrendMap[monthKey].Lost += paidAmt;
                else monthlyTrendMap[monthKey].Pending += paidAmt;
            }
        });

        // Calculate Monthly Collection Rate percentages for Ledger Trend
        Object.values(monthlyTrendMap).forEach(monthData => {
            const total = monthData.Realized + monthData.Pending + monthData.Lost;
            monthData.CollectionRate = total > 0 ? Number(((monthData.Realized / total) * 100).toFixed(1)) : 0;
        });

        const trendData = Object.values(monthlyTrendMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
        const cashFlowData = Object.values(cashFlowMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
        
        const groupedDropouts = Object.values(dropoutsList.reduce((acc, curr) => {
            if (!acc[curr.reg]) acc[curr.reg] = { name: curr.name, reg: curr.reg, phone: curr.phone, totalLoss: 0, items: 0 };
            acc[curr.reg].totalLoss += curr.amount;
            acc[curr.reg].items += 1;
            return acc;
        }, {})).sort((a, b) => b.totalLoss - a.totalLoss);

        const uniqueConcessionStudents = new Set(concessionsList.map(c => c.reg)).size;
        const totalShortfall = totalBilled - totalRealized - totalConcessions;
        const yieldPercent = totalBilled > 0 ? ((totalRealized / (totalBilled - totalConcessions)) * 100).toFixed(1) : 0;

        const pieData = [
            { name: 'Realized Revenue', value: totalRealized, color: '#10b981' },
            { name: 'Recoverable Dues', value: recoverableDues, color: '#f59e0b' },
            { name: 'Bad Debt (Dropouts)', value: badDebt, color: '#ef4444' },
            { name: 'Scholarships/Concessions', value: totalConcessions, color: '#8b5cf6' }
        ].filter(d => d.value > 0);

        return {
            totalBilled, totalRealized, totalConcessions, badDebt, recoverableDues, totalShortfall,
            lateJoinerCount, totalLateJoinerMonths, unbilledOpportunityLoss,
            uniqueConcessionStudents, yieldPercent, trendData, cashFlowData, groupedDropouts, concessionsList, pieData
        };
    }, [invoices, students, activeBaseFee, projectionMode]);

    // =========================================================================
    // LIGHTWEIGHT ENGINE: Perfect Sync with Graph Data (Instantly Updates)
    // =========================================================================
    const monthlyMetrics = useMemo(() => {
        const targetMonth = selectedDate.getMonth();
        const targetYear = selectedDate.getFullYear();
        const displayMonthName = selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' });

        const cmBilledCount = new Set();
        const cmPaidCount = new Set();
        let cmExpectedAmt = 0;
        let cmReceivedAmt = 0;
        let cmPendingAmt = 0;
        let cmLostAmt = 0;

        invoices.forEach(inv => {
            if (!inv) return;
            const dateStr = inv.due_date || inv.created_at;
            if (!dateStr) return;

            const d = new Date(dateStr);

            if (d.getMonth() === targetMonth && d.getFullYear() === targetYear) {
                const isSuspended = ['Disabled', 'Dropped', 'Graduated'].includes(inv.enrollment_status);
                const paidAmt = parseFloat(inv.amount) || 0; 

                cmBilledCount.add(inv.student_id);
                cmExpectedAmt += paidAmt; 
                
                if (inv.status === 'Paid') {
                    cmPaidCount.add(inv.student_id);
                    cmReceivedAmt += paidAmt;
                } else if (isSuspended) {
                    cmLostAmt += paidAmt;
                } else {
                    cmPendingAmt += paidAmt;
                }
            }
        });

        return {
            displayMonthName,
            cmBilledCount: cmBilledCount.size,
            cmPaidCount: cmPaidCount.size,
            cmExpectedAmt,
            cmReceivedAmt,
            cmPendingAmt,
            cmLostAmt
        };
    }, [invoices, selectedDate]);

    const handlePrevMonth = () => {
        setSelectedDate(prev => {
            const d = new Date(prev);
            d.setMonth(d.getMonth() - 1);
            return d;
        });
    };

    const handleNextMonth = () => {
        setSelectedDate(prev => {
            const d = new Date(prev);
            d.setMonth(d.getMonth() + 1);
            return d;
        });
    };

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/revenue-analytics/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { 
    MdTrendingUp, MdAccountBalanceWallet, MdChevronLeft, MdChevronRight,
    MdWarningAmber, MdCalculate, MdArrowBack, MdDomain, MdAssignmentInd, MdMoneyOff, MdPeople
} from 'react-icons/md';
import { 
    PieChart, Pie, Cell, ComposedChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer 
} from 'recharts';

const API_BASE_URL = 'https://cfac.in';

export default function RevenueIntelligence() {
    const [currentUser, setCurrentUser] = useState(null);
    const [isChiefAdmin, setIsChiefAdmin] = useState(false);
    
    const [schoolsList, setSchoolsList] = useState([]);
    const [selectedSchoolCode, setSelectedSchoolCode] = useState('');
    
    const [invoices, setInvoices] = useState([]);
    const [students, setStudents] = useState([]);
    const [activeStudentCount, setActiveStudentCount] = useState(0);
    const [extractedBaseFee, setExtractedBaseFee] = useState(0);
    const [manualBaseFee, setManualBaseFee] = useState(''); 
    
    const [selectedDate, setSelectedDate] = useState(new Date());
    
    const [projectionMode, setProjectionMode] = useState('YTD'); 
    const [chartView, setChartView] = useState('CashFlow'); 

    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const initializeDashboard = async () => {
            const adminStr = localStorage.getItem('cfac_school_admin');
            const userStr = localStorage.getItem('user'); 
            
            let isSuper = false;
            if (userStr) {
                try {
                    const userObj = JSON.parse(userStr);
                    if (userObj.role === 'Super Admin' || userObj.role === 'Admin' || userObj.id === 1) {
                        isSuper = true;
                        setIsChiefAdmin(true);
                    }
                } catch(e){}
            }

            if (!adminStr && !isSuper) {
                window.location.href = '/school-portal/login';
                return;
            }

            const parsedSchool = adminStr ? JSON.parse(adminStr) : null;
            setCurrentUser(parsedSchool);

            try {
                if (isSuper) {
                    const schoolRes = await fetch(`${API_BASE_URL}/api/schools`);
                    if (schoolRes.ok) {
                        const schoolsData = await schoolRes.json();
                        setSchoolsList(schoolsData);
                        if (schoolsData.length > 0) setSelectedSchoolCode(schoolsData[0].code);
                    }
                } else {
                    setSelectedSchoolCode(parsedSchool.code);
                    setSchoolsList([parsedSchool]); 
                }
            } catch (err) {
                console.error("Initialization error:", err);
            }
        };
        initializeDashboard();
    }, []);

    useEffect(() => {
        if (!selectedSchoolCode) return;

        const fetchSchoolData = async () => {
            setLoading(true);
            try {
                const invRes = await fetch(`${API_BASE_URL}/api/invoices/school/${selectedSchoolCode}`);
                if (invRes.ok) setInvoices(await invRes.json());

                const statsRes = await fetch(`${API_BASE_URL}/api/school/${selectedSchoolCode}/stats`);
                if (statsRes.ok) {
                    const statsData = await statsRes.json();
                    setActiveStudentCount(statsData.activeStudents || 0);
                }
                
                const stuRes = await fetch(`${API_BASE_URL}/api/students`);
                if (stuRes.ok) {
                    const allStudents = await stuRes.json();
                    setStudents(allStudents.filter(s => s.school_code === selectedSchoolCode));
                }

                const feeRes = await fetch(`${API_BASE_URL}/api/fee-structures`);
                if (feeRes.ok) {
                    const allFees = await feeRes.json();
                    const schoolFees = allFees.filter(f => f.school_code === selectedSchoolCode);
                    
                    const recurringFees = schoolFees.filter(f => 
                        !f.fee_category.toLowerCase().includes('admission') && 
                        !f.fee_category.toLowerCase().includes('annual') && 
                        !f.fee_category.toLowerCase().includes('exam') && 
                        !f.fee_category.toLowerCase().includes('registration')
                    );
                    
                    let targetFees = recurringFees.length > 0 ? recurringFees : schoolFees;
                    
                    let modeFee = 350;
                    if (targetFees.length > 0) {
                        const feeCounts = {};
                        let maxCount = 0;
                        targetFees.forEach(f => {
                            const amt = parseFloat(f.amount);
                            if (amt > 0) {
                                feeCounts[amt] = (feeCounts[amt] || 0) + 1;
                                if (feeCounts[amt] > maxCount) {
                                    maxCount = feeCounts[amt];
                                    modeFee = amt;
                                }
                            }
                        });
                    }
                    
                    setExtractedBaseFee(modeFee);
                    setManualBaseFee(''); 
                }
            } catch (err) {
                console.error("Failed to load school analytical data", err);
            } finally {
                setLoading(false);
            }
        };

        fetchSchoolData();
    }, [selectedSchoolCode]);

    const activeBaseFee = manualBaseFee !== '' ? parseFloat(manualBaseFee) : extractedBaseFee;

    const globalMetrics = useMemo(() => {
        let totalBilled = 0;        
        let totalRealized = 0;      
        let totalConcessions = 0;   
        let badDebt = 0;            
        let recoverableDues = 0;    
        
        const dropoutsList = [];
        const concessionsList = [];
        
        const monthlyTrendMap = {}; 
        const cashFlowMap = {};     
        
        const currentYear = new Date().getFullYear();
        const currentMonthIndex = new Date().getMonth(); 
        
        let totalLateJoinerMonths = 0;
        let lateJoinerCount = 0;

        const maxMonth = projectionMode === 'YTD' ? currentMonthIndex : 11;
        const monthsPassed = Math.max(1, currentMonthIndex + 1);

        for(let i=0; i<=maxMonth; i++) {
             const mKey = `${currentYear}-${String(i+1).padStart(2, '0')}`;
             const mLabel = new Date(currentYear, i, 1).toLocaleString('default', { month: 'short' });
             cashFlowMap[mKey] = { sortKey: mKey, name: mLabel, Online: 0, Cash: 0, Total: 0 };
             monthlyTrendMap[mKey] = { sortKey: mKey, name: mLabel, Realized: 0, Pending: 0, Lost: 0, CollectionRate: 0 };
        }

        students.forEach(s => {
            if (s.enrollment_status === 'Active') {
                const stuInvoices = invoices.filter(i => i.student_id === s.id);
                const thisYearMonths = stuInvoices
                    .map(i => i.due_date || i.created_at ? new Date(i.due_date || i.created_at) : null)
                    .filter(d => d && d.getFullYear() === currentYear)
                    .map(d => d.getMonth());
                
                if (thisYearMonths.length > 0) {
                    const earliestMonth = Math.min(...thisYearMonths);
                    if (projectionMode === 'YTD' && earliestMonth > currentMonthIndex) return;

                    if (earliestMonth > 0) { 
                        lateJoinerCount++;
                        totalLateJoinerMonths += earliestMonth;
                    }
                }
            }
        });
        
        const unbilledOpportunityLoss = totalLateJoinerMonths * activeBaseFee;

        invoices.forEach(inv => {
            if (!inv) return;

            const paidAmt = parseFloat(inv.amount) || 0;
            const origAmt = parseFloat(inv.original_amount) || paidAmt;
            const discount = origAmt > paidAmt ? (origAmt - paidAmt) : 0;
            const isSuspended = ['Disabled', 'Dropped', 'Graduated'].includes(inv.enrollment_status);

            if (inv.status === 'Paid' && inv.paid_on) {
                const pd = new Date(inv.paid_on);
                if (pd.getFullYear() === currentYear) {
                    const pdMonthKey = `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}`;
                    
                    if (!cashFlowMap[pdMonthKey]) {
                        const mLabel = pd.toLocaleString('default', { month: 'short' });
                        cashFlowMap[pdMonthKey] = { sortKey: pdMonthKey, name: mLabel, Online: 0, Cash: 0, Total: 0 };
                    }
                    
                    const transactionText = (inv.transaction_id || '').toLowerCase();
                    const methodText = (inv.payment_method || '').toLowerCase();
                    
                    let isDigital = false;
                    if (methodText === 'automated gateway' || transactionText.includes('online gateway') || transactionText.includes('pay_') || methodText === 'upi' || transactionText.includes('premium qr')) {
                        isDigital = true;
                    }
                    const isWaived = transactionText === 'waived-academic' || methodText === 'waived-academic';

                    if (!isWaived) {
                        if (isDigital) cashFlowMap[pdMonthKey].Online += paidAmt;
                        else cashFlowMap[pdMonthKey].Cash += paidAmt;
                        
                        cashFlowMap[pdMonthKey].Total += paidAmt;
                    }
                }
            }

            const dateStr = inv.due_date || inv.created_at;
            if (!dateStr) return;

            const d = new Date(dateStr);

            if (d.getFullYear() === currentYear) {
                if (projectionMode === 'YTD' && d.getMonth() > currentMonthIndex) {
                    return; 
                }
                
                totalBilled += origAmt;
                totalConcessions += discount;
                
                if (discount > 0 && inv.status === 'Paid') {
                    concessionsList.push({ name: inv.student_name, reg: inv.registration_no, course: inv.course_name, discount, remark: inv.concession_remarks || 'Manual Discount' });
                }

                if (inv.status === 'Paid') {
                    totalRealized += paidAmt;
                } else {
                    if (isSuspended) {
                        badDebt += paidAmt;
                        dropoutsList.push({ name: inv.student_name, reg: inv.registration_no, phone: inv.contact_phone, amount: paidAmt });
                    } else {
                        recoverableDues += paidAmt;
                    }
                }

                const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                
                if (!monthlyTrendMap[monthKey]) {
                    const monthLabel = d.toLocaleString('default', { month: 'short' });
                    monthlyTrendMap[monthKey] = { sortKey: monthKey, name: monthLabel, Realized: 0, Pending: 0, Lost: 0 };
                }
                
                if (inv.status === 'Paid') monthlyTrendMap[monthKey].Realized += paidAmt;
                else if (isSuspended) monthlyTrendMap[monthKey].Lost += paidAmt;
                else monthlyTrendMap[monthKey].Pending += paidAmt;
            }
        });

        Object.values(monthlyTrendMap).forEach(monthData => {
            const total = monthData.Realized + monthData.Pending + monthData.Lost;
            monthData.CollectionRate = total > 0 ? Number(((monthData.Realized / total) * 100).toFixed(1)) : 0;
        });

        const trendData = Object.values(monthlyTrendMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
        const cashFlowData = Object.values(cashFlowMap).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
        
        const groupedDropouts = Object.values(dropoutsList.reduce((acc, curr) => {
            if (!acc[curr.reg]) acc[curr.reg] = { name: curr.name, reg: curr.reg, phone: curr.phone, totalLoss: 0, items: 0 };
            acc[curr.reg].totalLoss += curr.amount;
            acc[curr.reg].items += 1;
            return acc;
        }, {})).sort((a, b) => b.totalLoss - a.totalLoss);

        const uniqueConcessionStudents = new Set(concessionsList.map(c => c.reg)).size;
        const totalShortfall = totalBilled - totalRealized - totalConcessions;
        const yieldPercent = totalBilled > 0 ? ((totalRealized / (totalBilled - totalConcessions)) * 100).toFixed(1) : 0;

        const avgMonthlyRealized = Math.round(totalRealized / monthsPassed);
        const effectiveHeadcount = activeBaseFee > 0 ? Math.round(avgMonthlyRealized / activeBaseFee) : 0;

        const pieData = [
            { name: 'Realized Revenue', value: totalRealized, color: '#10b981' },
            { name: 'Recoverable Dues', value: recoverableDues, color: '#f59e0b' },
            { name: 'Bad Debt (Dropouts)', value: badDebt, color: '#ef4444' },
            { name: 'Scholarships/Concessions', value: totalConcessions, color: '#8b5cf6' }
        ].filter(d => d.value > 0);

        return {
            totalBilled, totalRealized, totalConcessions, badDebt, recoverableDues, totalShortfall,
            lateJoinerCount, totalLateJoinerMonths, unbilledOpportunityLoss,
            uniqueConcessionStudents, yieldPercent, trendData, cashFlowData, groupedDropouts, concessionsList, pieData,
            avgMonthlyRealized, effectiveHeadcount, monthsPassed
        };
    }, [invoices, students, activeBaseFee, projectionMode]);

    const monthlyMetrics = useMemo(() => {
        const targetMonth = selectedDate.getMonth();
        const targetYear = selectedDate.getFullYear();
        const displayMonthName = selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' });

        const cmBilledCount = new Set();
        const cmPaidCount = new Set();
        let cmExpectedAmt = 0;
        let cmReceivedAmt = 0;
        let cmPendingAmt = 0;
        let cmLostAmt = 0;

        invoices.forEach(inv => {
            if (!inv) return;
            const dateStr = inv.due_date || inv.created_at;
            if (!dateStr) return;

            const d = new Date(dateStr);

            if (d.getMonth() === targetMonth && d.getFullYear() === targetYear) {
                const isSuspended = ['Disabled', 'Dropped', 'Graduated'].includes(inv.enrollment_status);
                const paidAmt = parseFloat(inv.amount) || 0; 

                cmBilledCount.add(inv.student_id);
                cmExpectedAmt += paidAmt; 
                
                if (inv.status === 'Paid') {
                    cmPaidCount.add(inv.student_id);
                    cmReceivedAmt += paidAmt;
                } else if (isSuspended) {
                    cmLostAmt += paidAmt;
                } else {
                    cmPendingAmt += paidAmt;
                }
            }
        });

        return {
            displayMonthName,
            cmBilledCount: cmBilledCount.size,
            cmPaidCount: cmPaidCount.size,
            cmExpectedAmt,
            cmReceivedAmt,
            cmPendingAmt,
            cmLostAmt
        };
    }, [invoices, selectedDate]);

    const handlePrevMonth = () => {
        setSelectedDate(prev => {
            const d = new Date(prev);
            d.setMonth(d.getMonth() - 1);
            return d;
        });
    };

    const handleNextMonth = () => {
        setSelectedDate(prev => {
            const d = new Date(prev);
            d.setMonth(d.getMonth() + 1);
            return d;
        });
    };

    const CustomTooltip = ({ active, payload, label }) => {
        if (active && payload && payload.length) {
            return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/school-layout page.js
--------------------------------------------------

"use client";
import React, { useEffect, useState } from 'react';

export default function SchoolPortalLayout({ children }) {
    const [school, setSchool] = useState(null);
    const [features, setFeatures] = useState({});
    const [loading, setLoading] = useState(true);
    const [currentPath, setCurrentPath] = useState('');
    const [mounted, setMounted] = useState(false);

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const [pageAnimation, setPageAnimation] = useState('app-page-enter');

    useEffect(() => {
        setMounted(true);
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        setCurrentPath(path);

        if (path === '/school-portal/login') {
            setLoading(false);
            return;
        }

        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }

        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);

        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(liveData => {
                let liveFeatures = {};
                if (liveData && liveData.features_config) {
                    try {
                        liveFeatures = typeof liveData.features_config === 'string' ? JSON.parse(liveData.features_config) : liveData.features_config;
                    } catch (e) {}
                } else {
                    liveFeatures = parsedSchool.features_config || {};
                }
                setFeatures(liveFeatures);
                localStorage.setItem('cfac_school_admin', JSON.stringify({ ...parsedSchool, features_config: liveFeatures }));
                setLoading(false);
            })
            .catch(err => {
                setFeatures(parsedSchool.features_config || {});
                setLoading(false);
            });
    }, []);

    // Global Mobile Table Auto-Cardizer
    useEffect(() => {
        let timeoutId;
        const enhanceTables = () => {
            if (window.innerWidth > 768) return; 
            
            const tables = document.querySelectorAll('table:not(.mobile-optimized)');
            tables.forEach(table => {
                const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.innerText || th.textContent || 'Details');
                if (headers.length === 0) return;
                
                table.querySelectorAll('tbody tr').forEach(row => {
                    row.querySelectorAll('td').forEach((cell, idx) => {
                        if (headers[idx] && !cell.hasAttribute('data-label')) {
                            cell.setAttribute('data-label', headers[idx]);
                        }
                    });
                });
                table.classList.add('mobile-optimized');
            });
        };

        enhanceTables(); 

        const observer = new MutationObserver((mutationsList) => {
            for (const mutation of mutationsList) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    clearTimeout(timeoutId);
                    timeoutId = setTimeout(enhanceTables, 150);
                    break;
                }
            }
        });
        
        observer.observe(document.body, { childList: true, subtree: true });
        return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/syllabus/page.js
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
    FaAdjust, FaAppleAlt, FaBook, FaBookOpen, FaBrain, FaCube, FaCut, 
    FaDraftingCompass, FaEye, FaFeatherAlt, FaFillDrip, FaFont, FaGraduationCap, 
    FaHands, FaHandsHelping, FaHeart, FaLandmark, FaLeaf, FaLightbulb, FaMountain, 
    FaPaintBrush, FaPalette, FaPaw, FaPencilAlt, FaPencilRuler, FaPenFancy, FaPenNib, 
    FaPortrait, FaRecycle, FaRedo, FaRoute, FaSearch, FaSearchPlus, FaShapes, 
    FaSprayCan, FaTheaterMasks, FaTint, FaTree, FaUser, FaUserCircle, FaUserPlus, 
    FaUsers, FaWater, FaCamera, FaCubes, FaFeather, FaFileSignature, FaGlobe, FaHammer, FaImages, FaObjectGroup, FaUserFriends,
    FaStar, FaClock, FaTrophy, FaLock, FaCheckCircle, FaMusic, FaMicrophone 
} from 'react-icons/fa';

// The exact 20 Academic-Friendly Native App Themes (For Art & Craft)
const appThemes = [
    { bg: "from-blue-600 via-blue-800 to-indigo-900", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600", pill: "bg-blue-600 text-white" },
    { bg: "from-emerald-500 via-teal-700 to-teal-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600", pill: "bg-emerald-500 text-white" },
    { bg: "from-rose-500 via-rose-700 to-red-900", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600", pill: "bg-rose-500 text-white" },
    { bg: "from-amber-500 via-orange-600 to-orange-900", badge: "bg-amber-400/20 text-amber-100 border-amber-400/30", icon: "bg-amber-100 text-amber-600", pill: "bg-amber-500 text-white" },
    { bg: "from-purple-600 via-purple-800 to-fuchsia-900", badge: "bg-purple-400/20 text-purple-100 border-purple-400/30", icon: "bg-purple-100 text-purple-600", pill: "bg-purple-600 text-white" },
    { bg: "from-cyan-600 via-cyan-700 to-blue-900", badge: "bg-cyan-400/20 text-cyan-100 border-cyan-400/30", icon: "bg-cyan-100 text-cyan-600", pill: "bg-cyan-600 text-white" },
    { bg: "from-pink-500 via-pink-700 to-rose-900", badge: "bg-pink-400/20 text-pink-100 border-pink-400/30", icon: "bg-pink-100 text-pink-600", pill: "bg-pink-500 text-white" },
    { bg: "from-violet-500 via-violet-700 to-purple-900", badge: "bg-violet-400/20 text-violet-100 border-violet-400/30", icon: "bg-violet-100 text-violet-600", pill: "bg-violet-500 text-white" },
    { bg: "from-teal-500 via-teal-600 to-emerald-900", badge: "bg-teal-400/20 text-teal-100 border-teal-400/30", icon: "bg-teal-100 text-teal-600", pill: "bg-teal-500 text-white" },
    { bg: "from-orange-500 via-red-600 to-red-900", badge: "bg-orange-400/20 text-orange-100 border-orange-400/30", icon: "bg-orange-100 text-orange-600", pill: "bg-orange-500 text-white" },
    { bg: "from-sky-500 via-indigo-600 to-indigo-900", badge: "bg-sky-400/20 text-sky-100 border-sky-400/30", icon: "bg-sky-100 text-sky-600", pill: "bg-sky-500 text-white" },
    { bg: "from-fuchsia-500 via-fuchsia-700 to-pink-900", badge: "bg-fuchsia-400/20 text-fuchsia-100 border-fuchsia-400/30", icon: "bg-fuchsia-100 text-fuchsia-600", pill: "bg-fuchsia-500 text-white" },
    { bg: "from-lime-600 via-green-700 to-emerald-900", badge: "bg-lime-400/20 text-lime-100 border-lime-400/30", icon: "bg-lime-100 text-lime-600", pill: "bg-lime-600 text-white" },
    { bg: "from-red-600 via-rose-700 to-rose-900", badge: "bg-red-400/20 text-red-100 border-red-400/30", icon: "bg-red-100 text-red-600", pill: "bg-red-600 text-white" },
    { bg: "from-indigo-500 via-indigo-700 to-violet-900", badge: "bg-indigo-400/20 text-indigo-100 border-indigo-400/30", icon: "bg-indigo-100 text-indigo-600", pill: "bg-indigo-500 text-white" },
    { bg: "from-slate-600 via-slate-700 to-slate-900", badge: "bg-slate-400/20 text-slate-100 border-slate-400/30", icon: "bg-slate-100 text-slate-600", pill: "bg-slate-600 text-white" },
    { bg: "from-stone-500 via-stone-700 to-stone-900", badge: "bg-stone-400/20 text-stone-100 border-stone-400/30", icon: "bg-stone-100 text-stone-600", pill: "bg-stone-500 text-white" },
    { bg: "from-blue-500 via-cyan-600 to-cyan-800", badge: "bg-blue-400/20 text-blue-100 border-blue-400/30", icon: "bg-blue-100 text-blue-600", pill: "bg-blue-500 text-white" },
    { bg: "from-rose-400 via-orange-500 to-orange-800", badge: "bg-rose-400/20 text-rose-100 border-rose-400/30", icon: "bg-rose-100 text-rose-600", pill: "bg-rose-400 text-white" },
    { bg: "from-emerald-600 via-emerald-800 to-stone-900", badge: "bg-emerald-400/20 text-emerald-100 border-emerald-400/30", icon: "bg-emerald-100 text-emerald-600", pill: "bg-emerald-600 text-white" }
];

// Performing Arts Dynamic Themes
const paThemes = [
    { topPill: "bg-indigo-100 text-indigo-700", bgGrad: "from-slate-900 via-indigo-950 to-slate-900", badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/30", iconBox: "bg-indigo-500/20 text-indigo-300 border-indigo-400/30", moduleNum: "bg-indigo-50 text-indigo-600 border-indigo-100", headingIcon: "text-indigo-600", stageText: "text-indigo-300", marksBadge: "text-indigo-700 bg-indigo-50 border-indigo-200", hoverBorder: "hover:border-indigo-300" },
    { topPill: "bg-rose-100 text-rose-700", bgGrad: "from-slate-900 via-rose-950 to-slate-900", badge: "bg-rose-500/20 text-rose-200 border-rose-400/30", iconBox: "bg-rose-500/20 text-rose-300 border-rose-400/30", moduleNum: "bg-rose-50 text-rose-600 border-rose-100", headingIcon: "text-rose-600", stageText: "text-rose-300", marksBadge: "text-rose-700 bg-rose-50 border-rose-200", hoverBorder: "hover:border-rose-300" },
    { topPill: "bg-emerald-100 text-emerald-700", bgGrad: "from-slate-900 via-emerald-950 to-slate-900", badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/30", iconBox: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30", moduleNum: "bg-emerald-50 text-emerald-600 border-emerald-100", headingIcon: "text-emerald-600", stageText: "text-emerald-300", marksBadge: "text-emerald-700 bg-emerald-50 border-emerald-200", hoverBorder: "hover:border-emerald-300" },
    { topPill: "bg-amber-100 text-amber-700", bgGrad: "from-slate-900 via-amber-950 to-slate-900", badge: "bg-amber-500/20 text-amber-200 border-amber-400/30", iconBox: "bg-amber-500/20 text-amber-300 border-amber-400/30", moduleNum: "bg-amber-50 text-amber-600 border-amber-100", headingIcon: "text-amber-600", stageText: "text-amber-300", marksBadge: "text-amber-700 bg-amber-50 border-amber-200", hoverBorder: "hover:border-amber-300" },
    { topPill: "bg-cyan-100 text-cyan-700", bgGrad: "from-slate-900 via-cyan-950 to-slate-900", badge: "bg-cyan-500/20 text-cyan-200 border-cyan-400/30", iconBox: "bg-cyan-500/20 text-cyan-300 border-cyan-400/30", moduleNum: "bg-cyan-50 text-cyan-600 border-cyan-100", headingIcon: "text-cyan-600", stageText: "text-cyan-300", marksBadge: "text-cyan-700 bg-cyan-50 border-cyan-200", hoverBorder: "hover:border-cyan-300" }
];

export default function SchoolInteractiveSyllabus() {
    const { t } = useTranslation();
    const [authorizedSyllabuses, setAuthorizedSyllabuses] = useState([]);
    const [activeSyllabus, setActiveSyllabus] = useState(null);
    const [selectedStream, setSelectedStream] = useState(""); 
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    
    const [theme, setTheme] = useState(appThemes[0]);
    const [paTheme, setPaTheme] = useState(paThemes[0]);

    const iconMap = {
        FaAdjust: <FaAdjust />, FaAppleAlt: <FaAppleAlt />, FaBook: <FaBook />, FaBookOpen: <FaBookOpen />, FaBrain: <FaBrain />, FaCube: <FaCube />, 
        FaCut: <FaCut />, FaDraftingCompass: <FaDraftingCompass />, FaEye: <FaEye />, FaFeatherAlt: <FaFeatherAlt />, FaFillDrip: <FaFillDrip />, FaFont: <FaFont />, 
        FaGraduationCap: <FaGraduationCap />, FaHands: <FaHands />, FaHandsHelping: <FaHandsHelping />, FaHeart: <FaHeart />, FaLandmark: <FaLandmark />, 
        FaLeaf: <FaLeaf />, FaLightbulb: <FaLightbulb />, FaMountain: <FaMountain />, FaPaintBrush: <FaPaintBrush />, FaPalette: <FaPalette />, FaPaw: <FaPaw />, 
        FaPencilAlt: <FaPencilAlt />, FaPencilRuler: <FaPencilRuler />, FaPenFancy: <FaPenFancy />, FaPenNib: <FaPenNib />, FaPortrait: <FaPortrait />, 
        FaRecycle: <FaRecycle />, FaRedo: <FaRedo />, FaRoute: <FaRoute />, FaSearch: <FaSearch />, FaSearchPlus: <FaSearchPlus />, FaShapes: <FaShapes />, 
        FaSprayCan: <FaSprayCan />, FaTheaterMasks: <FaTheaterMasks />, FaTint: <FaTint />, FaTree: <FaTree />, FaUser: <FaUser />, FaUserCircle: <FaUserCircle />, 
        FaUserPlus: <FaUserPlus />, FaUsers: <FaUsers />, FaWater: <FaWater />, FaCamera: <FaCamera />, FaCubes: <FaCubes />, FaFeather: <FaFeather />,
        FaFileSignature: <FaFileSignature />, FaGlobe: <FaGlobe />, FaHammer: <FaHammer />, FaImages: <FaImages />, FaObjectGroup: <FaObjectGroup />, FaUserFriends: <FaUserFriends />,
        FaMusic: <FaMusic />, FaMicrophone: <FaMicrophone />
    };

    const courseList = [
        "Beginner I", "Beginner-II", "Primary I", "Primary II", "Primary III", 
        "1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "6th Year", "7th Year", 
        "FAD I", "FAD II", "FAD III", "FAD IV", "ACCDC I", "ACCDC II", "DDP I", "DDP II"
    ];

    const getStreamName = (item) => {
        return item?.stream && item.stream.trim() !== '' ? item.stream.trim() : 'General';
    };

    useEffect(() => {
        const fetchAllSyllabuses = async () => {
            try {
                const storedSchool = localStorage.getItem('cfac_school_admin'); 
                
                if (!storedSchool) {
                    setError(t('auth_error', 'School session not found. Please log out and log back in.'));
                    setIsLoading(false);
                    return;
                }
                
                const localSchoolData = JSON.parse(storedSchool);

                // Fetch the absolute latest profile directly from DB
                const schoolRes = await fetch(`https://cfac.in/api/schools/code/${localSchoolData.code}`);
                const schoolData = await schoolRes.json();
                
                // ====================================================
                // SAFELY PARSE ARRAYS
                // ====================================================
                let allowedCourses = [];
                if (schoolData.courses_offered) {
                    try { 
                        allowedCourses = typeof schoolData.courses_offered === 'string' ? JSON.parse(schoolData.courses_offered) : schoolData.courses_offered; 
                    } catch (e) { }
                }
                if (!Array.isArray(allowedCourses)) allowedCourses = [];

                let allowedStreams = [];
                if (schoolData.streams_offered) {
                    try { 
                        allowedStreams = typeof schoolData.streams_offered === 'string' ? JSON.parse(schoolData.streams_offered) : schoolData.streams_offered; 
                    } catch (e) { }
                }
                if (!Array.isArray(allowedStreams)) allowedStreams = [];

                if (allowedCourses.length === 0) {
                    setError(t('no_courses_authorized', 'Your institution has not been assigned any courses yet.'));
                    setIsLoading(false);
                    return;
                }

                const res = await fetch(`https://cfac.in/api/syllabus/all`);
                const allData = await res.json();
                
                if (res.ok) {
                    // ====================================================
                    // STRICT NORMALIZATION ENGINE
                    // ====================================================
                    let filtered = allData.filter(s => {
                        const syllabusStream = getStreamName(s).trim();
                        const syllabusCourse = (s.course_name || "").trim();

                        const cleanSysStream = syllabusStream.toLowerCase().replace(/[\s\-&]/g, '');
                        const cleanSysCourse = syllabusCourse.toLowerCase().replace(/[\s\-&]/g, '');
                        
                        // Combine them exactly as they would appear in the DB array (e.g. artcraftbeginneri)
                        const cleanCombo = `${cleanSysStream}${cleanSysCourse}`;

                        // 1. STRICT MATCH COURSE (Wildcard removed!)
                        const hasCourse = allowedCourses.some(ac => {
                            const cleanAc = ac.toLowerCase().replace(/[\s\-&]/g, '');
                            // Only match if it's the EXACT Full Combination OR matches a legacy "Course Only" DB entry
                            return cleanAc === cleanCombo || cleanAc === cleanSysCourse;
                        });

                        // 2. MATCH STREAM
                        let hasStream = true;
                        if (allowedStreams.length > 0) {
                            hasStream = allowedStreams.some(as => {
                                const cleanAs = as.toLowerCase().replace(/[\s\-&]/g, '');
                                return cleanAs === cleanSysStream || cleanSysStream === 'general';
                            });
                        }

                        return hasCourse && hasStream;
                    });
                    
                    if (filtered.length > 0) {
                        setAuthorizedSyllabuses(filtered);
                        
                        // Populate Streams correctly for the Tabs
                        const uniqueStreams = [...new Set(filtered.map(s => getStreamName(s)))];
                        setSelectedStream(uniqueStreams[0]);
                        
                        const firstCourseInStream = filtered.find(s => getStreamName(s) === uniqueStreams[0]);
                        handleCourseSelect(firstCourseInStream || filtered[0]); 
                    } else {
                        setError(t('curriculum_updating', 'Authorized curriculum is currently being updated by the administration.'));
                    }
                } else {
                    setError(allData.error || t('fetch_error', "Failed to connect to the curriculum server."));
                }
            } catch (e) {
                setError(t('fetch_error', "An error occurred while loading the curriculum."));
            } finally {
                setIsLoading(false);
            }
        };
        fetchAllSyllabuses();
    }, [t]);

    const handleCourseSelect = (syllabusObj) => {
        setActiveSyllabus(syllabusObj);
        
        // Standard Theme
        let themeIndex = courseList.indexOf(syllabusObj.course_name);
        if (themeIndex === -1) themeIndex = 0; 
        setTheme(appThemes[themeIndex % appThemes.length]);

        // PA Theme
        const strForHash = (getStreamName(syllabusObj) || "") + (syllabusObj.course_name || "");
        let hash = 0;
        for (let i = 0; i < strForHash.length; i++) hash = strForHash.charCodeAt(i) + ((hash << 5) - hash);
        setPaTheme(paThemes[Math.abs(hash) % paThemes.length]);
    };

    const currentIsArtAndCraft = useMemo(() => {
        if (!activeSyllabus) return true;
        const str = getStreamName(activeSyllabus).toLowerCase();
        return str.includes("art") || str.includes("craft") || str.includes("fine") || str.includes("general");
    }, [activeSyllabus]);

    const secureProps = {
        onContextMenu: (e) => e.preventDefault(),
        onDragStart: (e) => e.preventDefault(),
        style: { WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }
    };

    if (isLoading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}


--------------------------------------------------
🖥️ FILE: /app/school-portal/teachers/page.jsx
--------------------------------------------------

"use client";
import React, { useState, useEffect, useMemo } from 'react';
import { FaSearch, FaFilter } from 'react-icons/fa';

export default function TeacherRegistry() {
    const [school, setSchool] = useState(null);
    const [teachers, setTeachers] = useState([]);
    
    // Grouped Streams & Courses from Database
    const [groupedCourses, setGroupedCourses] = useState({});
    
    // UI States
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [formMode, setFormMode] = useState('add');
    const [editId, setEditId] = useState(null);

    // Modal States
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [createdCredentials, setCreatedCredentials] = useState(null);

    // Search & Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [filterStream, setFilterStream] = useState('');
    const [filterCourse, setFilterCourse] = useState('');

    const initialForm = { name: '', email: '', phone: '', password: '', assigned_courses: [] };
    const [formData, setFormData] = useState(initialForm);

    useEffect(() => {
        const stored = localStorage.getItem('cfac_school_admin');
        if (!stored) {
            window.location.href = '/school-portal/login';
            return;
        }
        const parsedSchool = JSON.parse(stored);
        setSchool(parsedSchool);
        
        // Fetch the absolute latest profile directly from DB
        fetch(`https://cfac.in/api/schools/code/${parsedSchool.code}`)
            .then(res => res.json())
            .then(schoolData => {
                
                // 1. Safely Parse Streams
                let allStreams = [];
                try { 
                    allStreams = typeof schoolData.streams_offered === 'string' ? JSON.parse(schoolData.streams_offered) : schoolData.streams_offered; 
                } catch(e) {}
                if (!Array.isArray(allStreams)) allStreams = [];

                // 2. Safely Parse Courses
                let allCourses = [];
                try { 
                    allCourses = typeof schoolData.courses_offered === 'string' ? JSON.parse(schoolData.courses_offered) : schoolData.courses_offered; 
                } catch(e) {}
                if (!Array.isArray(allCourses)) allCourses = [];

                // 3. Smart Grouping Engine
                const grouped = {};
                
                // Initialize groups based on assigned streams
                allStreams.forEach(s => { grouped[s] = []; });

                // Distribute courses into their respective stream buckets
                allCourses.forEach(courseStr => {
                    if (courseStr.includes(' - ')) {
                        const parts = courseStr.split(' - ');
                        const streamName = parts[0].trim();
                        if (!grouped[streamName]) grouped[streamName] = [];
                        grouped[streamName].push(courseStr);
                    } else {
                        // Legacy fallback for old data without stream prefixes
                        if (!grouped['General']) grouped['General'] = [];
                        grouped['General'].push(courseStr);
                    }
                });

                // Remove empty stream buckets
                Object.keys(grouped).forEach(k => {
                    if (grouped[k].length === 0) delete grouped[k];
                });

                setGroupedCourses(grouped);
            })
            .catch(err => console.error("Failed to load live courses"));

        fetchTeachers(parsedSchool.code);
    }, []);

    const fetchTeachers = async (code) => {
        try {
            const res = await fetch(`https://cfac.in/api/teachers/${code}`);
            if (res.ok) setTeachers(await res.json());
        } catch (e) {} finally { setLoading(false); }
    };

    const handleCourseToggle = (fullCourseStr) => {
        setFormData(prev => {
            const currentCourses = prev.assigned_courses || [];
            const courses = currentCourses.includes(fullCourseStr)
                ? currentCourses.filter(c => c !== fullCourseStr)
                : [...currentCourses, fullCourseStr];
            return { ...prev, assigned_courses: courses };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const submitData = new FormData();
        Object.keys(formData).forEach(key => {
            if (key === 'assigned_courses') submitData.append(key, JSON.stringify(formData[key]));
            else submitData.append(key, formData[key] || '');
        });
        submitData.append('school_code', school.code);

        const url = formMode === 'add' ? 'https://cfac.in/api/teachers' : `https://cfac.in/api/teachers/${editId}`;
        const method = formMode === 'add' ? 'POST' : 'PUT';

        try {
            const res = await fetch(url, { method, body: submitData });
            if (res.ok) {
                setShowForm(false);
                fetchTeachers(school.code);
                
                if (formMode === 'add') {
                    setCreatedCredentials({ name: formData.name, email: formData.email, password: formData.password });
                    setShowSuccessModal(true);
                } else {
                    alert("Teacher updated successfully!");
                }
            } else { alert("Failed to save teacher."); }
        } catch(e) { alert("Network Error"); }
    };

    const toggleStatus = async (teacher) => {
        const newStatus = teacher.status === 'Active' ? 'Disabled' : 'Active';
        if (!confirm(`Change ${teacher.name}'s status to ${newStatus}?`)) return;

        const submitData = new FormData();
        submitData.append('name', teacher.name);
        submitData.append('email', teacher.email);
        submitData.append('phone', teacher.phone);
        submitData.append('password', teacher.password);
        
        let safeCourses = teacher.assigned_courses;
        if(typeof safeCourses !== 'string') safeCourses = JSON.stringify(safeCourses || []);
        
        submitData.append('assigned_courses', safeCourses); 
        submitData.append('status', newStatus);

        try {
            const res = await fetch(`https://cfac.in/api/teachers/${teacher.id}`, { method: 'PUT', body: submitData });
            if (res.ok) fetchTeachers(school.code);
        } catch(e) {}
    };

    const deleteTeacher = async (id) => {
        if (!confirm("Permanently delete this teacher?")) return;
        try {
            const res = await fetch(`https://cfac.in/api/teachers/${id}`, { method: 'DELETE' });
            if (res.ok) fetchTeachers(school.code);
        } catch(e) {}
    };

    const handleCopyPopup = () => {
        const loginUrl = `${window.location.origin}/teacher-portal/login`;
        const textToCopy = `*Welcome to CFAC!*\n\nYou have been added as a Staff/Teacher for ${school.name}.\n\nAccess your Teacher Portal here:\n🔗 ${loginUrl}\n\n*Login ID (Email):* ${createdCredentials.email}\n*Password:* ${createdCredentials.password}\n\nPlease keep these credentials secure.`;
        
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy; document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); alert(`✅ Credentials copied to clipboard!`); } 
        catch (err) { alert("Failed to copy."); } document.body.removeChild(textArea);
    };

    const copyCredentials = (teacher) => {
        const loginUrl = `${window.location.origin}/teacher-portal/login`;
        const textToCopy = `*Welcome to CFAC!*\n\nYou have been added as a Staff/Teacher for ${school.name}.\n\nAccess your Teacher Portal here:\n🔗 ${loginUrl}\n\n*Login ID (Email):* ${teacher.email}\n*Password:* ${teacher.password}\n\nPlease keep these credentials secure.`;
        
        const textArea = document.createElement("textarea");
        textArea.value = textToCopy; document.body.appendChild(textArea); textArea.select();
        try { document.execCommand('copy'); alert(`✅ Credentials for ${teacher.name} copied to clipboard!`); } 
        catch (err) { alert("Failed to copy."); } document.body.removeChild(textArea);
    };

    // =========================================================================
    // SEARCH & FILTER ENGINE
    // =========================================================================
    const courseOptions = useMemo(() => {
        if (filterStream && groupedCourses[filterStream]) {
            return groupedCourses[filterStream].map(c => c.includes(' - ') ? c.split(' - ')[1].trim() : c);
        }
        let all = [];
        Object.values(groupedCourses).forEach(arr => {
            all = [...all, ...arr.map(c => c.includes(' - ') ? c.split(' - ')[1].trim() : c)];
        });
        return [...new Set(all)];
    }, [groupedCourses, filterStream]);

    const filteredTeachers = useMemo(() => {
        return teachers.filter(t => {
            // 1. Search Query
            const search = searchQuery.toLowerCase();
            const matchesSearch = t.name.toLowerCase().includes(search) || 
                                  t.email.toLowerCase().includes(search) || 
                                  (t.phone && t.phone.toLowerCase().includes(search));
            
            // 2. Parse assigned courses
            let assigned = [];
            try {
                let parsed = JSON.parse(t.assigned_courses || '[]');
                if (Array.isArray(parsed)) assigned = parsed;
                else if (typeof parsed === 'string') assigned = [parsed];
            } catch(e) {
                if (typeof t.assigned_courses === 'string' && t.assigned_courses.trim() !== '') {
                    assigned = [t.assigned_courses];
                }
            }

            // 3. Match Stream
            let matchesStream = true;
            if (filterStream) {
                matchesStream = assigned.some(c => {
                    const streamName = c.includes(' - ') ? c.split(' - ')[0].trim() : 'General';
                    return streamName === filterStream;
                });
            }

            // 4. Match Course
            let matchesCourse = true;
            if (filterCourse) {
                matchesCourse = assigned.some(c => {
                    const courseName = c.includes(' - ') ? c.split(' - ')[1].trim() : c;
                    return courseName === filterCourse || c === filterCourse;
                });
            }

            return matchesSearch && matchesStream && matchesCourse;
        });
    }, [teachers, searchQuery, filterStream, filterCourse]);


    if (loading) return ( /* ✂️ JSX UI OMITTED FOR BREVITY ✂️ */ );
}

